"""ElevenLabs call audio. The bridge owns credentials, never the human or a life."""
import base64
import json
import os
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request

API = "https://api.elevenlabs.io"
MODELS = ("eleven_flash_v2_5", "eleven_multilingual_v2", "eleven_v3")
MAX_BYTES = 12 * 1024 * 1024
MP3 = "?output_format=mp3_44100_128"


class VoiceError(Exception):
    """Only show messages we generated locally. Provider errors can echo private text."""

    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def _request(bridge, key, path, payload=None, *, audio=False, content_type='application/json'):
    req = urllib.request.Request(API + path,
        data=payload if isinstance(payload, bytes) else json.dumps(payload).encode() if payload is not None else None,
        headers={"Content-Type": content_type, "xi-api-key": key,
                 "Accept": "audio/mpeg" if audio else "application/json"})
    try:
        opener = urllib.request.build_opener(NoRedirect(),
            urllib.request.HTTPSHandler(context=bridge.bridge_tls_context()))
        with opener.open(req, timeout=40 if audio else 75) as response:
            raw = response.read(MAX_BYTES + 1)
        if not raw or len(raw) > MAX_BYTES:
            raise VoiceError("ElevenLabs returned an empty or oversized response.", 502)
        if audio:
            if not _mp3(raw):
                raise VoiceError("ElevenLabs did not return MP3 audio.", 502)
            return raw
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError()
        return data
    except urllib.error.HTTPError as error:
        with error:
            messages = {
                400: "Check the voice, model and text or your available voice slots.",
                401: "Check the API key, permissions and remaining credits.",
                402: "Check the credits and plan for this key.",
                403: "Check API permissions and access to this voice or feature.",
                404: "Voice unavailable. Refresh the list or check the voice ID.",
                422: "Check the voice description, text and model.",
                429: "Rate limit reached. Try again later."
            }
            raise VoiceError(f"ElevenLabs ({error.code}). " + messages.get(
                error.code, "The request failed. Check the account before retrying."), 502) from None
    except (OSError, RuntimeError, ValueError, urllib.error.URLError):
        raise VoiceError("Could not reach ElevenLabs or read its response. Check the connection.", 502) from None


def _text(value, label, minimum, maximum):
    value = value.strip() if isinstance(value, str) else ""
    if not minimum <= len(value) <= maximum:
        raise VoiceError(f"{label} must be {minimum}–{maximum} characters.")
    return value


def _identifier(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", value):
        raise VoiceError("Choose a valid ElevenLabs voice ID.")
    return value


def _mp3(raw):
    return raw.startswith(b"ID3") or (len(raw) > 2 and raw[0] == 255 and raw[1] & 224 == 224)


def _voice(row):
    if not isinstance(row, dict):
        raise VoiceError("Unexpected voice data from ElevenLabs.", 502)
    ident = _identifier(row.get("voice_id"))
    return {"id": ident, "name": str(row.get("name") or ident)[:160]}


def _previews(data):
    candidates = []
    for item in data.get("previews") or []:
        if not isinstance(item, dict):
            continue
        try:
            ident = _identifier(item.get("generated_voice_id"))
            raw = base64.b64decode(item.get("audio_base_64"), validate=True)
        except (VoiceError, ValueError, TypeError):
            continue
        if _mp3(raw):
            candidates.append({"id": ident, "audio": item["audio_base_64"]})
    if not candidates:
        raise VoiceError("No playable previews returned. Check the voice description.", 502)
    return {"previews": candidates}


def _transcribe(bridge, key, body):
    # Recordings are short, memory-only uploads. Never accept a path, URL or caller-supplied filename.
    try:
        raw = base64.b64decode(body.get("audio"), validate=True)
    except (ValueError, TypeError):
        raise VoiceError("Could not read the recording.") from None
    if not 64 <= len(raw) <= 2 * 1024 * 1024:
        raise VoiceError("Record up to one minute of speech (2 MB maximum).")
    if raw.startswith(b"\x1a\x45\xdf\xa3"):
        extension = "webm"
    elif raw[4:8] == b"ftyp":
        extension = "mp4"
    elif raw.startswith(b"OggS"):
        extension = "ogg"
    else:
        raise VoiceError("Choose a browser that records WebM, Ogg or MP4 audio.")
    boundary = secrets.token_hex(24)
    data = (
        f'--{boundary}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v2\r\n'
        f'--{boundary}\r\nContent-Disposition: form-data; name="tag_audio_events"\r\n\r\nfalse\r\n'
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="line.{extension}"\r\n'
        f'Content-Type: audio/{extension}\r\n\r\n'
    ).encode() + raw + f"\r\n--{boundary}--\r\n".encode()
    result = _request(bridge, key, "/v1/speech-to-text", data,
                      content_type="multipart/form-data; boundary=" + boundary)
    text = result.get("text")
    if not isinstance(text, str) or not text.strip():
        raise VoiceError("No speech detected. Try again or type your line.")
    return {"text": text.strip()}


def handle(bridge, body):
    action = body.get("action")
    with bridge.store_lock:
        store = bridge.load_store()
        if action == "saveKey":
            key = _text(body.get("apiKey"), "API key", 1, 512)
            if not re.fullmatch(r"[A-Za-z0-9_.=+/-]+", key):
                raise VoiceError("Invalid API key format.")
            store["elevenlabsKey"] = key
            bridge.save_store(store)
        elif action == "forgetKey":
            store.pop("elevenlabsKey", None)
            bridge.save_store(store)
        saved = store.get("elevenlabsKey")
    key = saved or os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if action in ("status", "saveKey", "forgetKey"):
        return {"source": "device" if saved else "environment" if key else "none"}
    if not key:
        raise VoiceError("Add your ElevenLabs key in Call voice.")
    if action == "transcribe":
        return _transcribe(bridge, key, body)
    if action == "voices":
        query = {"page_size": 100}
        if body.get("next"):
            query["next_page_token"] = _text(body["next"], "Page token", 1, 2048)
        data = _request(bridge, key, "/v2/voices?" + urllib.parse.urlencode(query))
        voices = data.get("voices")
        if not isinstance(voices, list):
            raise VoiceError("Could not read this voice list.", 502)
        return {"voices": [_voice(row) for row in voices],
                "next": data.get("next_page_token") if data.get("has_more") else None}
    if action == "speech":
        ident = _identifier(body.get("voiceId"))
        model = body.get("model")
        if model not in MODELS:
            raise VoiceError("Choose a supported call model.")
        return _request(bridge, key, "/v1/text-to-speech/" + ident + MP3,
                        {"text": _text(body.get("text"), "Spoken line", 1, 5000),
                         "model_id": model}, audio=True)
    if action in ("design", "create"):
        description = _text(body.get("description"), "Voice description", 20, 1000)
        if action == "design":
            prompt = {"voice_description": description, "model_id": "eleven_ttv_v3"}
            if body.get("script"):
                prompt["text"] = _text(body["script"], "Preview script", 100, 1000)
            else:
                prompt["auto_generate_text"] = True
            return _previews(_request(bridge, key, "/v1/text-to-voice/design" + MP3, prompt))
        return _voice(_request(bridge, key, "/v1/text-to-voice", {
            "voice_name": _text(body.get("name"), "Voice name", 1, 80),
            "voice_description": description,
            "generated_voice_id": _identifier(body.get("previewId"))}))
    raise VoiceError("Unknown ElevenLabs action.")
