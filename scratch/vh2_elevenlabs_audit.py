"""Exercise the real ElevenLabs wire format against an in-memory HTTPS response."""
import io
import json
import os
from pathlib import Path
import sys
import threading
import unittest
import urllib.error
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from virtual_humans.backend import elevenlabs as el
from vh_call_fixture import SAMPLE


class Bridge:
    store_lock = threading.RLock()

    def __init__(self):
        self.store = {"providers": {"untouched": True}}

    def load_store(self):
        return self.store.copy()

    def save_store(self, value):
        self.store = value

    def bridge_tls_context(self):
        return None


class Voice(unittest.TestCase):
    def setUp(self):
        self.bridge = Bridge()
        self.enter = patch.dict(os.environ, ELEVENLABS_API_KEY="environment-key")
        self.enter.start()
        self.addCleanup(self.enter.stop)
        fake = patch.object(el.urllib.request, "build_opener")
        self.https = fake.start()
        self.addCleanup(fake.stop)
        self.open = self.https.return_value.open

    def run_action(self, action, **body):
        return el.handle(self.bridge, dict(action=action, **body))

    def reply(self, obj):
        self.open.return_value = io.BytesIO(obj if isinstance(obj,bytes) else json.dumps(obj).encode())

    def test_key_is_local_only_and_environment_fallback(self):
        self.assertEqual(self.run_action("status"), {"source": "environment"})
        self.assertEqual(self.run_action("saveKey", apiKey="device-test"), {"source": "device"})
        self.reply({"voices": [{"name": "A", "voice_id": "abc", "unrelated": "private"}]})
        self.assertEqual(self.run_action("voices"), {"voices": [{"id": "abc", "name": "A"}], "next": None})
        request = self.open.call_args[0][0]
        self.assertEqual(request.full_url, el.API + "/v2/voices?page_size=100")
        self.assertEqual(request.get_method(), "GET")
        self.assertEqual(request.get_header("Xi-api-key"), "device-test")
        self.assertEqual(self.run_action("forgetKey"), {"source": "environment"})
        self.assertEqual(self.bridge.store, {"providers": {"untouched": True}})
        os.environ.pop("ELEVENLABS_API_KEY")
        with self.assertRaises(el.VoiceError):
            self.run_action("voices")
        self.open.assert_called_once()

    def test_reject_untrusted_fields_before_network(self):
        for fields in (dict(voiceId="../bad",model=el.MODELS[0],text="a"),
                       dict(voiceId="a",model="unknown",text="a"),
                       dict(voiceId="a",model=el.MODELS[0],text="")):
            with self.assertRaises(el.VoiceError):
                self.run_action("speech", **fields)
        for fields in (dict(description="too short"), dict(description="A"*20,script="x"*99)):
            with self.assertRaises(el.VoiceError):
                self.run_action("design", **fields)
        with self.assertRaises(el.VoiceError):
            self.run_action("transcribe", audio="url://example.invalid")
        with self.assertRaises(el.VoiceError):
            self.run_action("saveKey",apiKey="bad\nvalue")
        self.open.assert_not_called()

    def test_confirm_design_then_synthesize_saved_voice(self):
        import base64
        description = "An adult voice with quiet, measured delivery."
        preview = base64.b64encode(SAMPLE).decode()
        self.reply({"previews": [{"generated_voice_id": "bad", "audio_base_64": "!"}, {
            "generated_voice_id": "preview123", "audio_base_64": preview}]})
        data = self.run_action("design", description=description, script="a"*100)
        self.assertEqual(data["previews"], [{"id": "preview123","audio":preview}])
        self.open.assert_called_once()
        self.assertEqual(json.loads(self.open.call_args[0][0].data),
                         {"voice_description":description,"model_id":"eleven_ttv_v3","text":"a"*100})
        self.reply({"voice_id": "saved123", "name": "My Voice"})
        voice = self.run_action("create", description=description, name="My Voice", previewId="preview123")
        req = self.open.call_args[0][0]
        self.assertEqual(req.full_url, el.API+"/v1/text-to-voice")
        self.assertEqual(json.loads(req.data)["generated_voice_id"], "preview123")
        self.reply(SAMPLE)
        self.assertEqual(self.run_action("speech", voiceId=voice["id"], model=el.MODELS[0],
                         text="Hello.", apiKey="ignored", url="https://example.invalid/"), SAMPLE)
        req = self.open.call_args[0][0]
        self.assertEqual(req.full_url, el.API+"/v1/text-to-speech/saved123"+el.MP3)
        self.assertEqual(json.loads(req.data), {"text":"Hello.", "model_id":"eleven_flash_v2_5"})
        self.assertEqual(req.get_header("Xi-api-key"), "environment-key")
        self.assertTrue(any(isinstance(arg,el.NoRedirect) for arg in self.https.call_args[0]))

    def test_errors_are_private_and_never_retried(self):
        self.open.side_effect=urllib.error.HTTPError(el.API,401,"credential details",{},io.BytesIO(b"private"))
        with self.assertRaisesRegex(el.VoiceError, "401") as caught:
            self.run_action("voices")
        self.assertNotIn("credential",str(caught.exception))
        self.assertNotIn("private",str(caught.exception))
        self.open.assert_called_once()

    def test_mislabeled_audio(self):
        self.reply(b'{"error":"bad audio"}')
        with self.assertRaisesRegex(el.VoiceError, "MP3"):
            self.run_action("speech", voiceId="A2", model="eleven_v3", text="Hello.")


if __name__ == "__main__":
    unittest.main()
