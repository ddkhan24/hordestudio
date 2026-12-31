"""No network or account required. Replace only the ElevenLabs transport."""
import base64
import os
from virtual_humans.backend import elevenlabs

# Twelve silent 128 kbps MPEG frames at 44.1 kHz. Exercise the browser decoder.
SAMPLE = (bytes.fromhex("fffb9000") + bytes(413)) * 12


def respond(bridge, key, path, payload=None, *, audio=False, content_type=None):
    assert key == "fixture-only"
    if path == "/v1/speech-to-text":
        assert content_type.startswith("multipart/form-data; boundary=")
        assert b"scribe_v2" in payload and b'filename="line.webm"' in payload
        return {"text": "Test microphone transcript."}
    if path == "/v2/voices?page_size=100":
        return {"voices": [{"voice_id": "A1", "name": "Avery"}], "has_more": True,
                "next_page_token": "page&2"}
    if path == "/v2/voices?page_size=100&next_page_token=page%262":
        return {"voices": [{"voice_id": "B2", "name": "Ben"}]}
    if path == "/v1/text-to-voice/design?output_format=mp3_44100_128":
        assert payload["model_id"] == "eleven_ttv_v3" and payload["auto_generate_text"]
        return {"previews": [{"generated_voice_id": "sample" + str(i), "media_type": "audio/mpeg",
                "audio_base_64": base64.b64encode(SAMPLE).decode()} for i in range(3)]}
    if path == "/v1/text-to-voice":
        assert payload["generated_voice_id"] == "sample1"
        return {"voice_id": "saved03", "name": payload["voice_name"]}
    assert audio and path == "/v1/text-to-speech/saved03?output_format=mp3_44100_128"
    assert payload["model_id"] == "eleven_multilingual_v2"
    return SAMPLE


def install():
    os.environ.pop("ELEVENLABS_API_KEY", None)
    elevenlabs._request = respond
