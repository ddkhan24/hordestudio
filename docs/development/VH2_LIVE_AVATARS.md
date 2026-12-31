# Video calls for Virtual Humans 2

## Which approach fits Horde Studio?

A live call needs to start moving with the first words of a reply and stop on hang-up. A renderer that finishes an eight-second clip in eight seconds can still leave the caller waiting for the whole clip. Measure the delay to the first usable frame with sound.

**For the existing profile photo**, prototype [Ampixa/talkinghead](https://github.com/Ampixa/talkinghead) as an optional local Python worker on Apple silicon. It can animate one photo and generate an idle loop. The public examples write a complete MP4. Test whether the decoder can yield synchronized frames early before promising a live webcam effect.

**For a low-latency option across laptops**, pair [TalkingHead](https://github.com/met4citizen/TalkingHead) with [HeadAudio](https://github.com/met4citizen/HeadAudio). Both use the browser. The tradeoff is appearance. A rigged 3D avatar needs to be supplied or created for each person. An existing headshot alone will not work here.

The following are upstream measurements and requirements. No renderer was installed, benchmarked or bundled in the voice playtest.

| Option | How it would use an existing call | Main constraint |
| --- | --- | --- |
| [Ampixa](https://github.com/Ampixa/talkinghead) | Start with an approved portrait, a local idle loop and the exact synthesized reply. Keep a native worker warm. | The [model card](https://huggingface.co/ampixa/talkinghead) reports about 27 fps on M4 Pro and 25 fps on M3 Pro with Core ML. The browser demo took about 245 ms per frame on M4 Pro. The [repository](https://github.com/Ampixa/talkinghead) reports about 7.5 seconds for a warm render of an 8.5-second example. These are separate measurements. |
| [TalkingHead](https://github.com/met4citizen/TalkingHead) and [HeadAudio](https://github.com/met4citizen/HeadAudio) | A browser audio processor maps the same speech signal to mouth poses. The avatar can blink, turn and listen between replies. No second speech model or word timestamps are needed. | TalkingHead expects a compatible skeleton and facial shapes. HeadAudio estimates mouth shapes and suggests compensating for about 50–100 ms of processing. Test accents and languages. |
| [LiveTalking](https://github.com/lipku/LiveTalking) with [MuseTalk](https://github.com/TMElyralab/MuseTalk) | Supply the final audio through [the audio endpoint](https://github.com/lipku/LiveTalking/blob/main/docs/api.md) and display the resulting WebRTC stream. Keep the character model and memory in VH2. | Higher installation cost and a separate GPU service. LiveTalking recommends an RTX 3080 Ti or better for MuseTalk. Check final stream fps, including video encoding. |

## Distribution and cost

* The [Ampixa code](https://github.com/Ampixa/talkinghead/blob/main/LICENSE) and [model card](https://huggingface.co/ampixa/talkinghead) specify Apache 2.0. Pin exact versions and review the upstream [notices](https://github.com/Ampixa/talkinghead/blob/main/NOTICE) for each redistributed model.
* TalkingHead and HeadAudio are MIT licensed. Keep the notices and check the separate license for each avatar, texture and rig. Bundle a local model only when its redistribution terms allow it.
* [LiveTalking](https://github.com/lipku/LiveTalking/blob/main/LICENSE) uses Apache 2.0. [MuseTalk’s commercial FAQ](https://github.com/TMElyralab/MuseTalk#commercial-use-faq) separates the MIT code from the weights and asks users to confirm the HDTF terms. The original [Wav2Lip](https://github.com/Rudrabha/Wav2Lip#non-commercial-open-source-version) restricts commercial use. Omit those weights from general distribution pending review.
* Local rendering can avoid an avatar subscription. Compute, storage, the dialogue provider and ElevenLabs usage have separate costs. Local generated speech can feed the same renderer when the provider makes the audio accessible.

## Implementation experiment

1. Offer **Audio only**, **3D avatar** or **Photo preview** per human on this device. Label the picture as simulated. Use a fictional or permitted portrait. Switch on no camera. Never imply the human can see the caller.
2. Let VH2 commit a reply once. Pass only its audio and an opaque call and line ID to the renderer. Keep the ElevenLabs key, recorded microphone input, history, notes and provider settings outside it. Play one audio track. A returned WebRTC stream with audio replaces the local player for that turn.
3. In a browser prototype, attach one Web Audio source to the call player and send analysis to HeadAudio. Keep facial animation, breathing and gaze separate from speech. For a native portrait prototype, load the identity once and benchmark first-frame output from short PCM segments. Discard late frames. If a whole clip is required, offer generated video messages instead of delaying calls.
4. Keep text visible and start audio on time when the renderer falls behind. Stop pending generation, idle animation, media tracks and audio on skip, disconnect or a change of human. Delete temporary frames and files when the call closes.
5. Measure cold and warm results with 20 short and long lines, pauses, accents and consecutive interruptions. Compare against audio-only playback on a base Apple silicon Mac, an integrated-graphics Windows laptop and an NVIDIA PC. Proposed targets are less than 250 ms of extra startup delay, less than 100 ms of drift, at least 24 displayed fps and no frames or audio from a previous turn. Test 20 minutes continuously for memory growth and thermal slowdown.

## Current voice path

The [call setup guide](../user/11-virtual-humans-2.md#call-a-virtual-human) covers the audio release. The browser factory in `virtual_humans/frontend/call-voice.js` plugs into the existing call controller through `virtual_humans/composition/ui.js`. It keeps the per-human choice in the local browser. The local launcher owns `/api/tts/elevenlabs`. Its [backend adapter](../../virtual_humans/backend/elevenlabs.py) talks to the [voice list](https://elevenlabs.io/docs/api-reference/voices/search), [design](https://elevenlabs.io/docs/api-reference/text-to-voice/design), [creation](https://elevenlabs.io/docs/api-reference/text-to-voice/create), [speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) and [transcription](https://elevenlabs.io/docs/api-reference/speech-to-text/convert) endpoints. A private VH2 host never receives the speech key. A submitted transcript goes to the configured conversation provider like any typed line.

Run `python3 scratch/vh2_elevenlabs_audit.py`, `python3 scratch/vh2_calls_audit.py` and `node scratch/vh_call_voice_browser_audit.js` to check the offline contract. The browser test uses a temporary life, synthetic audio, a local conversation fixture and a replaced ElevenLabs transport. A real account test is still required to judge voice quality, billing, quota and end-to-end latency.
