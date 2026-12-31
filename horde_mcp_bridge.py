#!/usr/bin/env python3
"""Local MCP client bridge for Horde Studio.

The browser app never receives provider OAuth tokens. This process binds to a
configurable interface, performs MCP/OAuth on the user's behalf, discovers tool
schemas, and converts returned image URLs/content into stable data URLs.

Environment variables (also loaded from .env if present):
  HORDE_SERVER_LISTEN_HOST — interface to bind (default: 127.0.0.1)
  HORDE_SERVER_HOST        — URL used by Horde Studio / OAuth (default: 127.0.0.1)
  HORDE_SERVER_PORT        — listening port (default: 43127)
"""

from __future__ import annotations

import base64
import copy
from datetime import datetime
import errno
from functools import lru_cache
import hashlib
import ipaddress
import json
import math
from virtual_humans.backend import vh_maps_budget
import platform
import mimetypes
import os
import re
import secrets
import socket
import ssl
import shutil
import subprocess
import stat
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from virtual_humans.backend.vh2_runtime import WorldService, Conflict as VH2Conflict
from virtual_humans.backend.vh2_migration import inspect_archive
from virtual_humans.backend.vh2_provider import RejectedOutput, UnknownOutcome
import tts_management
from living_world_storage import LivingWorldStore, MAX_ARCHIVE as LIVING_WORLD_MAX_ARCHIVE

try:
    from virtual_humans.backend.kokoro_service import (
        list_voices as kokoro_list_voices,
        synthesize_from_tags as kokoro_synthesize_from_tags,
        synthesize_wav_bytes as kokoro_synthesize_wav_bytes,
        tags_to_formula as kokoro_tags_to_formula,
    )
    from virtual_humans.backend.kokoro_text2voice import parse_free_text_with_rules as kokoro_text_to_profile
    KOKORO_AVAILABLE = True
except ImportError as error:
    KOKORO_AVAILABLE = False
    KOKORO_IMPORT_ERROR = str(error)

KOKORO_SYNTH_LOCK = threading.Lock()

# ── Load .env if present ────────────────────────────────────
APP_DIR = Path(__file__).resolve().parent
LIVING_WORLD_STORE = LivingWorldStore(APP_DIR / "worlds")
ENV_FILE = APP_DIR / ".env"


def _horde_studio_version() -> str:
    try:
        source = (APP_DIR / "app.js").read_text(encoding="utf-8")
    except OSError:
        return "unknown"
    version = re.search(r"^const HORDE_STUDIO_VERSION = '([0-9]+\.[0-9]+\.[0-9]+)';$", source, re.MULTILINE)
    return version[1] if version else "unknown"


def _load_env(path: Path) -> None:
    if not path.exists():
        return
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            key = key.strip()
            value = value.strip()
            if (value.startswith('"') and value.endswith('"')) or (value.startswith("'") and value.endswith("'")):
                value = value[1:-1]
            os.environ.setdefault(key, value)


_load_env(ENV_FILE)


@lru_cache(maxsize=16)
def _supported_node(candidate: str) -> bool:
    """Reject stale or broken Node installs without probing on every status poll."""
    path = Path(candidate)
    if not path.is_file() or not os.access(path, os.X_OK):
        return False
    try:
        result = subprocess.run([candidate, "--version"], capture_output=True, text=True,
                                timeout=3, check=False)
    except (OSError, subprocess.TimeoutExpired):
        return False
    match = re.fullmatch(r"v(\d+)\.\d+\.\d+", result.stdout.strip())
    return result.returncode == 0 and bool(match) and int(match.group(1)) >= 18

# ── Network configuration ───────────────────────────────────
LISTEN_HOST = os.environ.get("HORDE_SERVER_LISTEN_HOST", "127.0.0.1")
HOST = os.environ.get("HORDE_SERVER_HOST", "127.0.0.1")
PORT = int(os.environ.get("HORDE_SERVER_PORT", "43127"))
REMOTE_VH2_MODE = os.environ.get("HORDE_VH2_REMOTE_MODE", "").strip().lower() in {"1", "true", "yes", "on"}
REMOTE_VH2_ACCESS_TOKEN = os.environ.get("HORDE_VH2_ACCESS_TOKEN", "").strip()
REMOTE_VH2_ALLOWED_ORIGINS = {
    item.strip().rstrip("/") for item in os.environ.get("HORDE_VH2_ALLOWED_ORIGINS", "").split(",")
    if item.strip()
}
KOKORO_TTS_PROCESS: subprocess.Popen[Any] | None = None
TTS_SELECTION_FILE = APP_DIR / ".tts" / "selection.json"
TTS_SELECTION_LOCK = threading.RLock()


def selected_tts_provider() -> str:
    """The server owns the runtime switch so stale browser tabs cannot synthesize."""
    try:
        value = json.loads(TTS_SELECTION_FILE.read_text(encoding="utf-8")).get("provider")
        return value if value in {"none", "kokoro", "ming", "local"} else "kokoro"
    except (OSError, ValueError, TypeError):
        # Existing installations used Kokoro with no provider switch.
        return "kokoro"


def selected_tts_model() -> str:
    try:
        model = json.loads(TTS_SELECTION_FILE.read_text(encoding="utf-8")).get("model")
        return model if model in {"0.5b", "tiny"} else "0.5b"
    except (OSError, ValueError, TypeError):
        return "0.5b"


def set_tts_provider(provider: str, model: str | None = None) -> None:
    if provider not in {"none", "kokoro", "ming", "local"}:
        raise ValueError("Unknown TTS provider.")
    if model is not None and model not in {"0.5b", "tiny"}:
        raise ValueError("Unknown Ming model.")
    with TTS_SELECTION_LOCK:
        previous_provider = selected_tts_provider()
        previous_model = selected_tts_model()
        model = model or previous_model
        TTS_SELECTION_FILE.parent.mkdir(parents=True, exist_ok=True)
        temporary = TTS_SELECTION_FILE.with_suffix(".tmp")
        temporary.write_text(json.dumps({"provider": provider, "model": model}), encoding="utf-8")
        temporary.replace(TTS_SELECTION_FILE)
        if provider != previous_provider or (provider == "ming" and model != previous_model):
            tts_management.stop_speech()
        if provider != "kokoro":
            stop_optional_kokoro_tts()
        else:
            start_optional_kokoro_tts()
CALLBACK_URL = f"http://{HOST}:{PORT}/oauth/callback"
CLIENT_NAME = "Horde Studio Local MCP Bridge"
BRIDGE_BUILD = "20260908-mcp-" + hashlib.sha256(Path(__file__).read_bytes()).hexdigest()[:12]
APP_INSTANCE_ID = hashlib.sha256(str(APP_DIR).encode("utf-8")).hexdigest()[:16]
MAX_RESPONSE_BYTES = 40 * 1024 * 1024
MAX_VIDEO_BYTES = 160 * 1024 * 1024
FAL_VIDEO_JOBS: dict[str, dict[str, Any]] = {}
FAL_VIDEO_JOBS_LOCK = threading.Lock()
HOTAPI_VIDEO_JOBS: dict[str, dict[str, Any]] = {}
HOTAPI_VIDEO_JOBS_LOCK = threading.Lock()
REMOTE_MEDIA_TICKETS: dict[str, tuple[str, str, int]] = {}
REMOTE_MEDIA_TICKETS_LOCK = threading.Lock()

def allowed_origins(port: int) -> set[str]:
    origins = {
        "http://localhost:4173", "http://127.0.0.1:4173",
        "http://localhost:8000", "http://127.0.0.1:8000",
        f"http://{HOST}:{port}",
    }
    for net in ("10.", "172.16.", "172.17.", "172.18.", "172.19.", "172.20.",
                "172.21.", "172.22.", "172.23.", "172.24.", "172.25.", "172.26.",
                "172.27.", "172.28.", "172.29.", "172.30.", "172.31.",
                "192.168."):
        origins.add(f"http://{net}0.1:{port}")
    origins.add(f"http://10.0.0.1:{port}")
    return origins


ALLOWED_ORIGINS = allowed_origins(PORT)


def select_runtime_port(port: int) -> None:
    """Keep URLs and origin checks aligned when a stale release owns 43127."""
    global PORT, CALLBACK_URL, ALLOWED_ORIGINS
    PORT = port
    CALLBACK_URL = f"http://{HOST}:{PORT}/oauth/callback"
    ALLOWED_ORIGINS = allowed_origins(PORT)


def _find_kokoro_install() -> tuple[Path, Path] | None:
    """Return Kokoro's home and interpreter when the optional install exists."""
    configured = os.environ.get("HORDE_KOKORO_HOME", "").strip()
    candidates = [Path(configured)] if configured else []
    if os.name == "nt":
        candidates.append(Path("N:/krokoro"))
    candidates.append(APP_DIR.parent / "krokoro")
    for home in candidates:
        if not home:
            continue
        interpreter = home / (".venv/Scripts/python.exe" if os.name == "nt" else ".venv/bin/python")
        if home.is_dir() and interpreter.is_file():
            return home, interpreter
    return None


def start_optional_kokoro_tts() -> None:
    """Start the idle local adapter only when a Kokoro install is present."""
    global KOKORO_TTS_PROCESS
    if selected_tts_provider() != "kokoro":
        return
    if tts_management.status("kokoro")["installed"]:
        return
    if os.environ.get("HORDE_KOKORO_TTS_DISABLED", "").strip().lower() in {"1", "true", "yes", "on"}:
        return
    install = _find_kokoro_install()
    adapter = APP_DIR / "kokoro_tts_adapter.py"
    if not install or not adapter.is_file():
        return
    home, interpreter = install
    port = int(os.environ.get("HORDE_KOKORO_TTS_PORT", "8000"))
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.25):
            print(f"Kokoro TTS adapter already available on 127.0.0.1:{port}")
            return
    except OSError:
        pass
    environment = os.environ.copy()
    cache = home / ".cache" / "huggingface"
    environment.setdefault("HF_HOME", str(cache))
    environment.setdefault("TRANSFORMERS_CACHE", str(cache / "hub"))
    environment.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
    log_path = APP_DIR / ".tts" / "kokoro_adapter.log"
    log_path.parent.mkdir(parents=True, exist_ok=True)
    log = log_path.open("a", encoding="utf-8")
    creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    try:
        KOKORO_TTS_PROCESS = subprocess.Popen(
            [str(interpreter), str(adapter)], cwd=str(home), env=environment,
            stdout=log, stderr=subprocess.STDOUT, creationflags=creationflags,
        )
    except OSError:
        log.close()
        raise
    print(f"Kokoro TTS adapter started on 127.0.0.1:{port} (lazy model loading)")


def stop_optional_kokoro_tts() -> None:
    global KOKORO_TTS_PROCESS
    process, KOKORO_TTS_PROCESS = KOKORO_TTS_PROCESS, None
    if process is None or process.poll() is not None:
        return
    process.terminate()
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()
PROVIDERS = {
    "higgsfield": {
        "label": "Higgsfield",
        "endpoint": "https://mcp.higgsfield.ai/mcp",
        "docs": "https://higgsfield.ai/mcp",
    },
    "magnific": {
        "label": "Magnific",
        "endpoint": "https://mcp.magnific.com",
        "docs": "https://www.magnific.com/ai/docs/magnific-mcp",
    },
}
STATIC_FILES = {
    "/horde-handbook.js": ("horde-handbook.js", "text/javascript"),
    "/horde-manual.js": ("horde-manual.js", "text/javascript"),
    "/pip-knowledge.js": ("pip-knowledge.js", "text/javascript"),
    "/pip-assistant.js": ("pip-assistant.js", "text/javascript"),
    "/horde-support.css": ("horde-support.css", "text/css"),
    "/vh2.html": ("virtual_humans/frontend/vh2.html", "text/html"),
    "/vh2-dashboard.js": ("virtual_humans/frontend/vh2-dashboard.js", "text/javascript"),
    "/": ("index.html", "text/html"),
    "/index.html": ("index.html", "text/html"),
    "/style.css": ("style.css", "text/css"),
    "/worlds/swimming.js": ("worlds/swimming.js", "text/javascript"),
    "/worlds/transport.js": ("worlds/transport.js", "text/javascript"),
    "/worlds/app/travel.js": ("worlds/app/travel.js", "text/javascript"),
    "/worlds/app/weather.js": ("worlds/app/weather.js", "text/javascript"),
    "/worlds/app/economy.js": ("worlds/app/economy.js", "text/javascript"),
    "/worlds/app/quests.js": ("worlds/app/quests.js", "text/javascript"),
    "/worlds/app/society.js": ("worlds/app/society.js", "text/javascript"),
    "/worlds/app/npc-simulation.js": ("worlds/app/npc-simulation.js", "text/javascript"),
    "/worlds/app/world-agent.js": ("worlds/app/world-agent.js", "text/javascript"),
    "/worlds/app/session-state.js": ("worlds/app/session-state.js", "text/javascript"),
    "/worlds/app/state-projection.js": ("worlds/app/state-projection.js", "text/javascript"),
    "/worlds/app/rules/runtime-config.js": ("worlds/app/rules/runtime-config.js", "text/javascript"),
    "/worlds/app/turn/context-adapter.js": ("worlds/app/turn/context-adapter.js", "text/javascript"),
    "/worlds/app/turn/intent-direct.js": ("worlds/app/turn/intent-direct.js", "text/javascript"),
    "/worlds/app/turn/resolved-intent-drafts.js": ("worlds/app/turn/resolved-intent-drafts.js", "text/javascript"),
    "/worlds/app/turn/perception-adapter.js": ("worlds/app/turn/perception-adapter.js", "text/javascript"),
    "/worlds/app/play-ui.js": ("worlds/app/play-ui.js", "text/javascript"),
    "/worlds/app/director-ui.js": ("worlds/app/director-ui.js", "text/javascript"),
    "/worlds/app/session-controller.js": ("worlds/app/session-controller.js", "text/javascript"),
    "/worlds/app/rules/check-ui.js": ("worlds/app/rules/check-ui.js", "text/javascript"),
    "/worlds/app/messages-ui.js": ("worlds/app/messages-ui.js", "text/javascript"),
    "/worlds/app/speech-ui.js": ("worlds/app/speech-ui.js", "text/javascript"),
    "/worlds/app/history.js": ("worlds/app/history.js", "text/javascript"),
    "/worlds/app/ledger.js": ("worlds/app/ledger.js", "text/javascript"),
    "/worlds/app/world-media.js": ("worlds/app/world-media.js", "text/javascript"),
    "/worlds/memory/episodic.js": ("worlds/memory/episodic.js", "text/javascript"),
    "/virtual_humans/frontend/companion-video.js": ("virtual_humans/frontend/companion-video.js", "text/javascript"),
    "/virtual_humans/engine/companion-model.js": ("virtual_humans/engine/companion-model.js", "text/javascript"),
    "/virtual_humans/frontend/companion-transfer.js": ("virtual_humans/frontend/companion-transfer.js", "text/javascript"),
    "/virtual_humans/frontend/companion-storage.js": ("virtual_humans/frontend/companion-storage.js", "text/javascript"),
    "/virtual_humans/engine/companion-context.js": ("virtual_humans/engine/companion-context.js", "text/javascript"),
    "/virtual_humans/engine/companion-agency.js": ("virtual_humans/engine/companion-agency.js", "text/javascript"),
    "/virtual_humans/engine/companion-memory.js": ("virtual_humans/engine/companion-memory.js", "text/javascript"),
    "/virtual_humans/engine/companion-tool-contract.js": ("virtual_humans/engine/companion-tool-contract.js", "text/javascript"),
    "/virtual_humans/engine/companion-conversation.js": ("virtual_humans/engine/companion-conversation.js", "text/javascript"),
    "/virtual_humans/engine/companion-turn.js": ("virtual_humans/engine/companion-turn.js", "text/javascript"),
    "/virtual_humans/frontend/companion-image-provider.js": ("virtual_humans/frontend/companion-image-provider.js", "text/javascript"),
    "/virtual_humans/frontend/companion-photo-service.js": ("virtual_humans/frontend/companion-photo-service.js", "text/javascript"),
    "/virtual_humans/frontend/companion-studio.js": ("virtual_humans/frontend/companion-studio.js", "text/javascript"),
    "/virtual_humans/frontend/companion-model-settings.js": ("virtual_humans/frontend/companion-model-settings.js", "text/javascript"),
    "/virtual_humans/frontend/companion-audio.js": ("virtual_humans/frontend/companion-audio.js", "text/javascript"),
    "/virtual_humans/frontend/call-voice.js": ("virtual_humans/frontend/call-voice.js", "text/javascript"),
    "/virtual_humans/frontend/companion-calls.js": ("virtual_humans/frontend/companion-calls.js", "text/javascript"),
    "/virtual_humans/frontend/companion-library.js": ("virtual_humans/frontend/companion-library.js", "text/javascript"),
    "/virtual_humans/frontend/companion-builder.js": ("virtual_humans/frontend/companion-builder.js", "text/javascript"),
    "/virtual_humans/frontend/companion-studio-controller.js": ("virtual_humans/frontend/companion-studio-controller.js", "text/javascript"),
    "/virtual_humans/frontend/companion-thread.js": ("virtual_humans/frontend/companion-thread.js", "text/javascript"),
    "/virtual_humans/frontend/companion-social.js": ("virtual_humans/frontend/companion-social.js", "text/javascript"),
    "/virtual_humans/frontend/companion-always-on.js": ("virtual_humans/frontend/companion-always-on.js", "text/javascript"),
    "/virtual_humans/frontend/companion-composer.js": ("virtual_humans/frontend/companion-composer.js", "text/javascript"),
    "/worlds/app/turn/model-transport.js": ("worlds/app/turn/model-transport.js", "text/javascript"),
    "/worlds/app/turn/context-builder.js": ("worlds/app/turn/context-builder.js", "text/javascript"),
    "/worlds/app/turn/receipt-validation.js": ("worlds/app/turn/receipt-validation.js", "text/javascript"),
    "/worlds/app/turn/commit.js": ("worlds/app/turn/commit.js", "text/javascript"),
    "/worlds/app/turn/narration-guard.js": ("worlds/app/turn/narration-guard.js", "text/javascript"),
    "/worlds/app/turn/controller.js": ("worlds/app/turn/controller.js", "text/javascript"),
    "/worlds/app/scene-controls.js": ("worlds/app/scene-controls.js", "text/javascript"),
    "/chat/presentation/hud.js": ("chat/presentation/hud.js", "text/javascript"),
    "/chat/memory/continuity.js": ("chat/memory/continuity.js", "text/javascript"),
    "/chat/application/capabilities.js": ("chat/application/capabilities.js", "text/javascript"),
    "/chat/presentation/thread-ui.js": ("chat/presentation/thread-ui.js", "text/javascript"),
    "/chat/presentation/macros-regex.js": ("chat/presentation/macros-regex.js", "text/javascript"),
    "/chat/memory/episodic.js": ("chat/memory/episodic.js", "text/javascript"),
    "/chat/application/impersonation.js": ("chat/application/impersonation.js", "text/javascript"),
    "/infrastructure/multiplayer/application.js": ("infrastructure/multiplayer/application.js", "text/javascript"),
    "/worlds/app/persistence.js": ("worlds/app/persistence.js", "text/javascript"),
    "/infrastructure/persistence/state.js": ("infrastructure/persistence/state.js", "text/javascript"),
    "/infrastructure/transfer/full-backup.js": ("infrastructure/transfer/full-backup.js", "text/javascript"),
    "/ui/storage-recovery.js": ("ui/storage-recovery.js", "text/javascript"),
    "/ui/memory-viewer.js": ("ui/memory-viewer.js", "text/javascript"),
    "/worlds/app/turn/error-ui.js": ("worlds/app/turn/error-ui.js", "text/javascript"),
    "/chat/application/attachment-transfer.js": ("chat/application/attachment-transfer.js", "text/javascript"),
    "/virtual_humans/frontend/companion-archive-media.js": ("virtual_humans/frontend/companion-archive-media.js", "text/javascript"),
    "/chat/builder/ai-builder.js": ("chat/builder/ai-builder.js", "text/javascript"),
    "/infrastructure/labs/application.js": ("infrastructure/labs/application.js", "text/javascript"),
    "/chat/presentation/narration.js": ("chat/presentation/narration.js", "text/javascript"),
    "/ui/story-summary.js": ("ui/story-summary.js", "text/javascript"),
    "/infrastructure/providers/comfy-settings.js": ("infrastructure/providers/comfy-settings.js", "text/javascript"),
    "/infrastructure/providers/video.js": ("infrastructure/providers/video.js", "text/javascript"),
    "/infrastructure/providers/image-models.js": ("infrastructure/providers/image-models.js", "text/javascript"),
    "/infrastructure/providers/speech.js": ("infrastructure/providers/speech.js", "text/javascript"),
    "/infrastructure/providers/catalog.js": ("infrastructure/providers/catalog.js", "text/javascript"),
    "/infrastructure/persistence/embedding.js": ("infrastructure/persistence/embedding.js", "text/javascript"),
    "/chat/data/defaults.js": ("chat/data/defaults.js", "text/javascript"),
    "/worlds/app/defaults.js": ("worlds/app/defaults.js", "text/javascript"),
    "/virtual_humans/engine/companion-defaults.js": ("virtual_humans/engine/companion-defaults.js", "text/javascript"),
    "/infrastructure/providers/video-defaults.js": ("infrastructure/providers/video-defaults.js", "text/javascript"),
    "/chat/data/narration-substitutions.js": ("chat/data/narration-substitutions.js", "text/javascript"),
    "/virtual_humans/engine/companion-tool-data.js": ("virtual_humans/engine/companion-tool-data.js", "text/javascript"),
    "/infrastructure/composition/chat.js": ("infrastructure/composition/chat.js", "text/javascript"),
    "/virtual_humans/composition/ui.js": ("virtual_humans/composition/ui.js", "text/javascript"),
    "/infrastructure/composition/shared.js": ("infrastructure/composition/shared.js", "text/javascript"),
    "/infrastructure/composition/providers.js": ("infrastructure/composition/providers.js", "text/javascript"),
    "/infrastructure/composition/persistence.js": ("infrastructure/composition/persistence.js", "text/javascript"),
    "/worlds/composition/runtime.js": ("worlds/composition/runtime.js", "text/javascript"),
    "/worlds/composition/turn.js": ("worlds/composition/turn.js", "text/javascript"),
    "/virtual_humans/composition/engine.js": ("virtual_humans/composition/engine.js", "text/javascript"),
    "/worlds/composition/editor.js": ("worlds/composition/editor.js", "text/javascript"),
    "/app.js": ("app.js", "text/javascript"),
    "/ui/context-controls.js": ("ui/context-controls.js", "text/javascript"),
    "/ui/notifications.js": ("ui/notifications.js", "text/javascript"),
    "/ui/dialogs.js": ("ui/dialogs.js", "text/javascript"),
    "/ui/theme.js": ("ui/theme.js", "text/javascript"),
    "/ui/accessibility.js": ("ui/accessibility.js", "text/javascript"),
    "/ui/formatting.js": ("ui/formatting.js", "text/javascript"),
    "/chat/presentation/markdown.js": ("chat/presentation/markdown.js", "text/javascript"),
    "/infrastructure/transfer/shape-validation.js": ("infrastructure/transfer/shape-validation.js", "text/javascript"),
    "/infrastructure/utilities/value-shapes.js": ("infrastructure/utilities/value-shapes.js", "text/javascript"),
    "/chat/transfer/validation.js": ("chat/transfer/validation.js", "text/javascript"),
    "/chat/transfer/archive.js": ("chat/transfer/archive.js", "text/javascript"),
    "/chat/library/library-ui.js": ("chat/library/library-ui.js", "text/javascript"),
    "/chat/personas/personas.js": ("chat/personas/personas.js", "text/javascript"),
    "/chat/rooms/rooms.js": ("chat/rooms/rooms.js", "text/javascript"),
    "/chat/application/sessions.js": ("chat/application/sessions.js", "text/javascript"),
    "/chat/application/runtime.js": ("chat/application/runtime.js", "text/javascript"),
    "/chat/presets/preset-model.js": ("chat/presets/preset-model.js", "text/javascript"),
    "/chat/characters/editor-ui.js": ("chat/characters/editor-ui.js", "text/javascript"),
    "/ui/appearance.css": ("ui/appearance.css", "text/css"),
    "/ui/art/places.webp": ("ui/art/places.webp", "image/webp"),
    "/ui/art/places-2.webp": ("ui/art/places-2.webp", "image/webp"),
    "/ui/art/places-3.webp": ("ui/art/places-3.webp", "image/webp"),
    "/ui/art/travellers.webp": ("ui/art/travellers.webp", "image/webp"),
    "/ui/studio.css": ("ui/studio.css", "text/css"),
    "/ui/studio.js": ("ui/studio.js", "text/javascript"),
    "/ui/art/horde-covers.png": ("ui/art/horde-covers.png", "image/png"),
    "/worlds/app/editor/world-guide.js": ("worlds/app/editor/world-guide.js", "text/javascript"),
    "/virtual_humans/frontend/human-guide.js": ("virtual_humans/frontend/human-guide.js", "text/javascript"),
    "/ui/settings-ui.js": ("ui/settings-ui.js", "text/javascript"),
    "/docs/version.json": ("docs/version.json", "application/json"),
    "/worlds/model-client.js": ("worlds/model-client.js", "text/javascript"),
    "/worlds/resolved-intent.js": ("worlds/resolved-intent.js", "text/javascript"),
    "/worlds/working-state.js": ("worlds/working-state.js", "text/javascript"),
    "/worlds/effect-registry.js": ("worlds/effect-registry.js", "text/javascript"),
    "/worlds/universal-checks.js": ("worlds/universal-checks.js", "text/javascript"),
    "/worlds/dynamic-object-discovery.js": ("worlds/dynamic-object-discovery.js", "text/javascript"),
    "/worlds/contextual-object-resolution.js": ("worlds/contextual-object-resolution.js", "text/javascript"),
    "/worlds/rpg-simulation.js": ("worlds/rpg-simulation.js", "text/javascript"),
    "/worlds/bundled/social.js": ("worlds/bundled/social.js", "text/javascript"),
    "/worlds/npc-beliefs.js": ("worlds/npc-beliefs.js", "text/javascript"),
    "/worlds/npc-social.js": ("worlds/npc-social.js", "text/javascript"),
    "/worlds/linked-world-actions.js": ("worlds/linked-world-actions.js", "text/javascript"),
    "/worlds/perception.js": ("worlds/perception.js", "text/javascript"),
    "/worlds/npc-goal-actions.js": ("worlds/npc-goal-actions.js", "text/javascript"),
    "/worlds/npc-needs.js": ("worlds/npc-needs.js", "text/javascript"),
    "/worlds/npc-health.js": ("worlds/npc-health.js", "text/javascript"),
    "/worlds/npc-personality.js": ("worlds/npc-personality.js", "text/javascript"),
    "/worlds/npc-needs-environment.js": ("worlds/npc-needs-environment.js", "text/javascript"),
    "/worlds/scene-draft.js": ("worlds/scene-draft.js", "text/javascript"),
    "/worlds/turn-binding.js": ("worlds/turn-binding.js", "text/javascript"),
    "/worlds/bundled/writing.js": ("worlds/bundled/writing.js", "text/javascript"),
    "/worlds/narration.js": ("worlds/narration.js", "text/javascript"),
    "/worlds/turn-context.js": ("worlds/turn-context.js", "text/javascript"),
    "/worlds/horde-client.js": ("worlds/horde-client.js", "text/javascript"),
    "/worlds/world-time.js": ("worlds/world-time.js", "text/javascript"),
    "/worlds/player-view.js": ("worlds/player-view.js", "text/javascript"),
    "/worlds/encounters.js": ("worlds/encounters.js", "text/javascript"),
    "/worlds/background-sim.js": ("worlds/background-sim.js", "text/javascript"),
    "/worlds/bundled/bellwether-2005.js": ("worlds/bundled/bellwether-2005.js", "text/javascript"),
    "/worlds/bundled/vaelora.js": ("worlds/bundled/vaelora.js", "text/javascript"),
    "/worlds/bundled/aldenmere.js": ("worlds/bundled/aldenmere.js", "text/javascript"),
    "/worlds/bundled/cedar-station.js": ("worlds/bundled/cedar-station.js", "text/javascript"),
    "/worlds/bundled/linnet-reach.js": ("worlds/bundled/linnet-reach.js", "text/javascript"),
    "/worlds/bundled/heron-lake.js": ("worlds/bundled/heron-lake.js", "text/javascript"),
    "/worlds/bundled/stillwater.js": ("worlds/bundled/stillwater.js", "text/javascript"),
    "/worlds/app/editor/controller.js": ("worlds/app/editor/controller.js", "text/javascript"),
    "/worlds/app/editor/definition.js": ("worlds/app/editor/definition.js", "text/javascript"),
    "/worlds/app/editor/locations-ui.js": ("worlds/app/editor/locations-ui.js", "text/javascript"),
    "/worlds/app/editor/entities-ui.js": ("worlds/app/editor/entities-ui.js", "text/javascript"),
    "/worlds/app/editor/map-ui.js": ("worlds/app/editor/map-ui.js", "text/javascript"),
    "/worlds/app/editor/society-ui.js": ("worlds/app/editor/society-ui.js", "text/javascript"),
    "/worlds/app/editor/lore-ui.js": ("worlds/app/editor/lore-ui.js", "text/javascript"),
    "/worlds/app/editor/rules-ui.js": ("worlds/app/editor/rules-ui.js", "text/javascript"),
    "/worlds/app/architect.js": ("worlds/app/architect.js", "text/javascript"),
    "/worlds/app/calibration.js": ("worlds/app/calibration.js", "text/javascript"),
    "/worlds/app/calibration-ui.js": ("worlds/app/calibration-ui.js", "text/javascript"),
    "/worlds/app/editor/migration-ui.js": ("worlds/app/editor/migration-ui.js", "text/javascript"),
    "/worlds/app/editor/builder-ui.js": ("worlds/app/editor/builder-ui.js", "text/javascript"),
    "/worlds/bgm-player.js": ("worlds/bgm-player.js", "text/javascript"),
    "/large-archive.js": ("large-archive.js", "text/javascript"),
    "/bundled-humans.js": ("bundled-humans.js", "text/javascript"),
    "/human-package.js": ("human-package.js", "text/javascript"),
    "/vh-life-schema.js": ("virtual_humans/engine/vh-life-schema.js", "text/javascript"),
    "/vh-workspace.js": ("virtual_humans/frontend/vh-workspace.js", "text/javascript"),
    "/virtual_humans/frontend/kokoro-voice-designer.js": ("virtual_humans/frontend/kokoro-voice-designer.js", "text/javascript"),
    "/virtual_humans/frontend/kokoro-world-bridge.js": ("virtual_humans/frontend/kokoro-world-bridge.js", "text/javascript"),
    "/virtual_humans/frontend/ming-world-bridge.js": ("virtual_humans/frontend/ming-world-bridge.js", "text/javascript"),
    "/vh-assistant-ui.js": ("virtual_humans/frontend/vh-assistant-ui.js", "text/javascript"),
    "/vh-setup-ui.js": ("virtual_humans/frontend/vh-setup-ui.js", "text/javascript"),
    "/vh-page-builder.js": ("virtual_humans/frontend/vh-page-builder.js", "text/javascript"),
    "/vh-workspace.css": ("virtual_humans/frontend/vh-workspace.css", "text/css"),
    "/vh2-horde-integration.js": ("virtual_humans/frontend/vh2-horde-integration.js", "text/javascript"),
    "/video-worlds.js": ("video-worlds.js", "text/javascript"),
    "/presets.js": ("presets.js", "text/javascript"),
    "/boot-diagnostics.js": ("boot-diagnostics.js", "text/javascript"),
    "/policy-panic-world.js": ("policy-panic-world.js", "text/javascript"),
    "/labs-embedded.js": ("labs-embedded.js", "text/javascript"),
    "/labs-embedded-worker.js": ("labs-embedded-worker.js", "text/javascript"),
    "/labs-needle.js": ("labs-needle.js", "text/javascript"),
    "/labs-needle-worker.js": ("labs-needle-worker.js", "text/javascript"),
    "/worlds/action-binding.js": ("worlds/action-binding.js", "text/javascript"),
    "/infrastructure/labs/tinybrain/service.js": ("infrastructure/labs/tinybrain/service.js", "text/javascript"),
    "/infrastructure/labs/tinybrain/engine.js": ("infrastructure/labs/tinybrain/engine.js", "text/javascript"),
    "/infrastructure/labs/tinybrain/worker.js": ("infrastructure/labs/tinybrain/worker.js", "text/javascript"),
    "/infrastructure/labs/tinybrain/model.bin": ("infrastructure/labs/tinybrain/model.bin", "application/octet-stream"),
    "/labs-core.js": ("labs-core.js", "text/javascript"),
    "/labs-tasks.js": ("labs-tasks.js", "text/javascript"),
    "/labs-ui.js": ("labs-ui.js", "text/javascript"),
    "/labs-guide.js": ("labs-guide.js", "text/javascript"),
    "/help-system.js": ("help-system.js", "text/javascript"),
    "/multiplayer.js": ("multiplayer.js", "text/javascript"),
    "/multiplayer-engine.js": ("multiplayer-engine.js", "text/javascript"),
    "/rpg-mechanics.js": ("rpg-mechanics.js", "text/javascript"),
    "/vh-world-engine.js": ("virtual_humans/engine/vh-world-engine.js", "application/javascript"),
    "/vh-simulation-core.js": ("virtual_humans/engine/vh-simulation-core.js", "application/javascript"),
    "/vh-conversation-engine.js": ("virtual_humans/engine/vh-conversation-engine.js", "application/javascript"),
    "/vh-activity-engine.js": ("virtual_humans/engine/vh-activity-engine.js", "text/javascript"),
    "/favicon.svg": ("favicon.svg", "image/svg+xml"),
    "/worlds/policy-panic.horde_world": ("Policy Panic at Bramble and Pike.horde_world", "application/json"),
    "/Start%20Horde%20Studio.command": ("Start Horde Studio.command", "application/octet-stream"),
    "/Start%20Horde%20Studio.bat": ("Start Horde Studio.bat", "application/octet-stream"),
    "/start-horde-studio.sh": ("start-horde-studio.sh", "application/octet-stream"),
}

# Public Virtual Humans assets; legacy URLs route to the same relocated files.
STATIC_FILES.update({
    '/virtual_humans/engine/vh-activity-engine.js': ('virtual_humans/engine/vh-activity-engine.js', 'text/javascript'),
    '/vh-activity-engine.js': ('virtual_humans/engine/vh-activity-engine.js', 'text/javascript'),
    '/virtual_humans/frontend/vh-assistant-ui.js': ('virtual_humans/frontend/vh-assistant-ui.js', 'text/javascript'),
    '/vh-assistant-ui.js': ('virtual_humans/frontend/vh-assistant-ui.js', 'text/javascript'),
    '/virtual_humans/engine/vh-conversation-engine.js': ('virtual_humans/engine/vh-conversation-engine.js', 'text/javascript'),
    '/vh-conversation-engine.js': ('virtual_humans/engine/vh-conversation-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh-host-worker.js': ('virtual_humans/engine/vh-host-worker.js', 'text/javascript'),
    '/vh-host-worker.js': ('virtual_humans/engine/vh-host-worker.js', 'text/javascript'),
    '/virtual_humans/engine/vh-life-schema.js': ('virtual_humans/engine/vh-life-schema.js', 'text/javascript'),
    '/vh-life-schema.js': ('virtual_humans/engine/vh-life-schema.js', 'text/javascript'),
    '/virtual_humans/frontend/vh-page-builder.js': ('virtual_humans/frontend/vh-page-builder.js', 'text/javascript'),
    '/vh-page-builder.js': ('virtual_humans/frontend/vh-page-builder.js', 'text/javascript'),
    '/virtual_humans/frontend/vh-setup-ui.js': ('virtual_humans/frontend/vh-setup-ui.js', 'text/javascript'),
    '/vh-setup-ui.js': ('virtual_humans/frontend/vh-setup-ui.js', 'text/javascript'),
    '/virtual_humans/engine/vh-simulation-core.js': ('virtual_humans/engine/vh-simulation-core.js', 'text/javascript'),
    '/virtual_humans/engine/vh-embodiment-library.js': ('virtual_humans/engine/vh-embodiment-library.js', 'text/javascript'),
    '/vh-embodiment-library.js': ('virtual_humans/engine/vh-embodiment-library.js', 'text/javascript'),
    '/virtual_humans/engine/vh-embodiment-engine.js': ('virtual_humans/engine/vh-embodiment-engine.js', 'text/javascript'),
    '/vh-embodiment-engine.js': ('virtual_humans/engine/vh-embodiment-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh-cognition-engine.js': ('virtual_humans/engine/vh-cognition-engine.js', 'text/javascript'),
    '/vh-cognition-engine.js': ('virtual_humans/engine/vh-cognition-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh-mind-library.js': ('virtual_humans/engine/vh-mind-library.js', 'text/javascript'),
    '/vh-mind-library.js': ('virtual_humans/engine/vh-mind-library.js', 'text/javascript'),
    '/virtual_humans/engine/vh-mind-engine.js': ('virtual_humans/engine/vh-mind-engine.js', 'text/javascript'),
    '/vh-mind-engine.js': ('virtual_humans/engine/vh-mind-engine.js', 'text/javascript'),
    '/vh-simulation-core.js': ('virtual_humans/engine/vh-simulation-core.js', 'text/javascript'),
    '/virtual_humans/frontend/vh-workspace.css': ('virtual_humans/frontend/vh-workspace.css', 'text/css'),
    '/vh-workspace.css': ('virtual_humans/frontend/vh-workspace.css', 'text/css'),
    '/virtual_humans/frontend/vh-workspace.js': ('virtual_humans/frontend/vh-workspace.js', 'text/javascript'),
    '/vh-workspace.js': ('virtual_humans/frontend/vh-workspace.js', 'text/javascript'),
    '/virtual_humans/engine/vh-world-engine.js': ('virtual_humans/engine/vh-world-engine.js', 'text/javascript'),
    '/vh-world-engine.js': ('virtual_humans/engine/vh-world-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-agency-engine.js': ('virtual_humans/engine/vh2-agency-engine.js', 'text/javascript'),
    '/vh2-agency-engine.js': ('virtual_humans/engine/vh2-agency-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-communication-engine.js': ('virtual_humans/engine/vh2-communication-engine.js', 'text/javascript'),
    '/vh2-communication-engine.js': ('virtual_humans/engine/vh2-communication-engine.js', 'text/javascript'),
    '/virtual_humans/frontend/vh2-dashboard.js': ('virtual_humans/frontend/vh2-dashboard.js', 'text/javascript'),
    '/vh2-dashboard.js': ('virtual_humans/frontend/vh2-dashboard.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-decision-engine.js': ('virtual_humans/engine/vh2-decision-engine.js', 'text/javascript'),
    '/vh2-decision-engine.js': ('virtual_humans/engine/vh2-decision-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-episodes-engine.js': ('virtual_humans/engine/vh2-episodes-engine.js', 'text/javascript'),
    '/vh2-episodes-engine.js': ('virtual_humans/engine/vh2-episodes-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-exploration-engine.js': ('virtual_humans/engine/vh2-exploration-engine.js', 'text/javascript'),
    '/vh2-exploration-engine.js': ('virtual_humans/engine/vh2-exploration-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-followthrough-engine.js': ('virtual_humans/engine/vh2-followthrough-engine.js', 'text/javascript'),
    '/vh2-followthrough-engine.js': ('virtual_humans/engine/vh2-followthrough-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-geography-engine.js': ('virtual_humans/engine/vh2-geography-engine.js', 'text/javascript'),
    '/vh2-geography-engine.js': ('virtual_humans/engine/vh2-geography-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-health-engine.js': ('virtual_humans/engine/vh2-health-engine.js', 'text/javascript'),
    '/vh2-health-engine.js': ('virtual_humans/engine/vh2-health-engine.js', 'text/javascript'),
    '/virtual_humans/frontend/vh2-horde-integration.js': ('virtual_humans/frontend/vh2-horde-integration.js', 'text/javascript'),
    '/vh2-horde-integration.js': ('virtual_humans/frontend/vh2-horde-integration.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-institutions-engine.js': ('virtual_humans/engine/vh2-institutions-engine.js', 'text/javascript'),
    '/vh2-institutions-engine.js': ('virtual_humans/engine/vh2-institutions-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-kernel-worker.js': ('virtual_humans/engine/vh2-kernel-worker.js', 'text/javascript'),
    '/vh2-kernel-worker.js': ('virtual_humans/engine/vh2-kernel-worker.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-lifestyle-engine.js': ('virtual_humans/engine/vh2-lifestyle-engine.js', 'text/javascript'),
    '/vh2-lifestyle-engine.js': ('virtual_humans/engine/vh2-lifestyle-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-network-engine.js': ('virtual_humans/engine/vh2-network-engine.js', 'text/javascript'),
    '/vh2-network-engine.js': ('virtual_humans/engine/vh2-network-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-npc-travel.js': ('virtual_humans/engine/vh2-npc-travel.js', 'text/javascript'),
    '/vh2-npc-travel.js': ('virtual_humans/engine/vh2-npc-travel.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-people-engine.js': ('virtual_humans/engine/vh2-people-engine.js', 'text/javascript'),
    '/vh2-people-engine.js': ('virtual_humans/engine/vh2-people-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-plans-engine.js': ('virtual_humans/engine/vh2-plans-engine.js', 'text/javascript'),
    '/vh2-plans-engine.js': ('virtual_humans/engine/vh2-plans-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-population-engine.js': ('virtual_humans/engine/vh2-population-engine.js', 'text/javascript'),
    '/vh2-population-engine.js': ('virtual_humans/engine/vh2-population-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-presence-engine.js': ('virtual_humans/engine/vh2-presence-engine.js', 'text/javascript'),
    '/vh2-presence-engine.js': ('virtual_humans/engine/vh2-presence-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-profile-fields.json': ('virtual_humans/engine/vh2-profile-fields.json', 'application/json'),
    '/vh2-profile-fields.json': ('virtual_humans/engine/vh2-profile-fields.json', 'application/json'),
    '/virtual_humans/engine/vh2-psychology-engine.js': ('virtual_humans/engine/vh2-psychology-engine.js', 'text/javascript'),
    '/vh2-psychology-engine.js': ('virtual_humans/engine/vh2-psychology-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-relationship-lifecycle.js': ('virtual_humans/engine/vh2-relationship-lifecycle.js', 'text/javascript'),
    '/vh2-relationship-lifecycle.js': ('virtual_humans/engine/vh2-relationship-lifecycle.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-social-bonds.js': ('virtual_humans/engine/vh2-social-bonds.js', 'text/javascript'),
    '/vh2-social-bonds.js': ('virtual_humans/engine/vh2-social-bonds.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-story-engine.js': ('virtual_humans/engine/vh2-story-engine.js', 'text/javascript'),
    '/vh2-story-engine.js': ('virtual_humans/engine/vh2-story-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-story-policy.json': ('virtual_humans/engine/vh2-story-policy.json', 'application/json'),
    '/vh2-story-policy.json': ('virtual_humans/engine/vh2-story-policy.json', 'application/json'),
    '/virtual_humans/engine/vh2-transport-engine.js': ('virtual_humans/engine/vh2-transport-engine.js', 'text/javascript'),
    '/vh2-transport-engine.js': ('virtual_humans/engine/vh2-transport-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-travel-engine.js': ('virtual_humans/engine/vh2-travel-engine.js', 'text/javascript'),
    '/vh2-travel-engine.js': ('virtual_humans/engine/vh2-travel-engine.js', 'text/javascript'),
    '/virtual_humans/engine/vh2-vh1-fields.json': ('virtual_humans/engine/vh2-vh1-fields.json', 'application/json'),
    '/vh2-vh1-fields.json': ('virtual_humans/engine/vh2-vh1-fields.json', 'application/json'),
    '/virtual_humans/frontend/vh2.html': ('virtual_humans/frontend/vh2.html', 'text/html'),
    '/vh2.html': ('virtual_humans/frontend/vh2.html', 'text/html'),
})

# Portable builds keep authored showcase media outside the single-file app.
# Serve only these explicit public trees; never expose arbitrary files from the
# application directory through the localhost bridge.
STATIC_MEDIA_ROOTS = (
    ("/world-packs/", APP_DIR / "world-packs"),
    ("/assets/manual/", APP_DIR / "assets" / "manual"),
    ("/assets/bundled/", APP_DIR / "assets" / "bundled"),
    ("/assets/worlds/", APP_DIR / "assets" / "worlds"),
    ("/assets/bgm/", APP_DIR / "assets" / "bgm"),
)

BGM_ASSET_DIR = APP_DIR / "assets" / "bgm"


def bgm_asset_name(path: str, prefix: str) -> str:
    name = urllib.parse.unquote(path.removeprefix(prefix))
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,180}\.(?:ogg|mp3|wav|flac)", name, re.I):
        raise ValueError("Choose an .ogg, .mp3, .wav or .flac file with a safe filename.")
    return name

if os.environ.get("HORDE_CONFIG_DIR"):
    CONFIG_DIR = Path(os.environ["HORDE_CONFIG_DIR"]).resolve()
elif os.name == "nt":
    CONFIG_DIR = Path(os.environ.get("APPDATA", Path.home())) / "Horde Studio"
elif os.uname().sysname == "Darwin":
    CONFIG_DIR = Path.home() / "Library" / "Application Support" / "Horde Studio"
else:
    CONFIG_DIR = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config")) / "horde-studio"
AUTH_FILE = CONFIG_DIR / "mcp-auth.json"
ALWAYS_ON_QUEUE_FILE = CONFIG_DIR / "always-on-queue.json"
VIDEO_WORLD_MEDIA_DIR = CONFIG_DIR / "video-world-media"
VH2_MIRROR_DIR = CONFIG_DIR / "vh2-mirrors"

def vh2_mirror_paths(world_id: str) -> tuple[Path, Path]:
    key = hashlib.sha256(world_id.encode("utf-8")).hexdigest()
    return VH2_MIRROR_DIR / (key + ".vh2.gz"), VH2_MIRROR_DIR / (key + ".json")

def vh2_mirror_status(world_id: str) -> dict[str, Any]:
    archive_path, metadata_path = vh2_mirror_paths(world_id)
    if not archive_path.exists() or not metadata_path.exists():
        return {"available": False, "worldId": world_id}
    try:
        metadata = json.loads(metadata_path.read_text("utf-8"))
        if metadata.get("worldId") != world_id or metadata.get("bytes") != archive_path.stat().st_size:
            raise ValueError()
        return {"available": True, **metadata}
    except (OSError, ValueError, TypeError, json.JSONDecodeError):
        return {"available": False, "worldId": world_id, "error": "The saved local mirror is incomplete or damaged."}

def store_vh2_mirror(world_id: str, data: bytes) -> dict[str, Any]:
    from virtual_humans.backend import vh2_backup
    info = vh2_backup.inspect_world_archive(data)
    if info["worldId"] != world_id:
        raise ValueError("The archive does not belong to the selected life.")
    service = get_vh2_service()
    with service.connect() as db:
        local_revision, local_state = service.read(db, world_id)
    if local_state.get("running") is True:
        raise VH2Conflict("Pause the local life before updating its cloud mirror.")
    if info["revision"] < local_revision:
        raise VH2Conflict("The cloud archive is older than the local life and cannot replace its mirror.")
    VH2_MIRROR_DIR.mkdir(parents=True, exist_ok=True)
    archive_path, metadata_path = vh2_mirror_paths(world_id)
    nonce = secrets.token_hex(8)
    archive_temp = archive_path.with_name(archive_path.name + "." + nonce + ".tmp")
    metadata_temp = metadata_path.with_name(metadata_path.name + "." + nonce + ".tmp")
    metadata = {**info, "savedAt": int(time.time() * 1000), "bytes": len(data)}
    try:
        archive_temp.write_bytes(data)
        os.chmod(archive_temp, 0o600)
        metadata_temp.write_text(json.dumps(metadata, separators=(",", ":")), "utf-8")
        os.chmod(metadata_temp, 0o600)
        os.replace(archive_temp, archive_path)
        os.replace(metadata_temp, metadata_path)
    finally:
        archive_temp.unlink(missing_ok=True)
        metadata_temp.unlink(missing_ok=True)
    return {"available": True, **metadata}

store_lock = threading.RLock()
provider_token_locks = {provider_id: threading.RLock() for provider_id in PROVIDERS}
pending_auth: dict[str, dict[str, Any]] = {}
mcp_sessions: dict[str, dict[str, str]] = {}


class AlwaysOnRuntime:
    """Opt-in Virtual Human handoff for when the browser is closed.

    IndexedDB remains canonical. The browser sends a deliberately small
    snapshot and a lease heartbeat; this worker only acts after that lease has
    expired. Generated events use a crash-safe queue until the browser imports
    and acknowledges them. Provider credentials and request headers are never
    written to that queue.
    """

    def __init__(self, queue_file: Path | None = None, start_thread: bool = True) -> None:
        self.lock = threading.RLock()
        self.queue_file = queue_file or ALWAYS_ON_QUEUE_FILE
        self.enabled = False
        self.paused = False
        self.pause_reason = ""
        self.client_id = ""
        self.last_heartbeat = 0.0
        self.handoff_seconds = 90
        self.daily_limit = 6
        self.minimum_minutes = 120
        self.humans: dict[str, dict[str, Any]] = {}
        self.events: dict[str, dict[str, Any]] = {}
        self.usage_day = ""
        self.usage_count = 0
        self.in_flight: set[str] = set()
        self.lease_generation = 0
        self.last_error = ""
        self.consecutive_failures = 0
        self._restore_queue()
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._run, name="horde-always-on", daemon=True)
        if start_thread:
            self._thread.start()

    def _restore_queue(self) -> None:
        try:
            value = json.loads(self.queue_file.read_text("utf-8"))
            if not isinstance(value, dict):
                return
            events = value.get("events") if isinstance(value.get("events"), list) else []
            self.events = {str(item.get("id")): item for item in events if isinstance(item, dict) and item.get("id")}
            self.usage_day = str(value.get("usageDay") or "")[:20]
            self.usage_count = max(0, int(value.get("usageCount") or 0))
            self.paused = value.get("paused") is True
            self.pause_reason = str(value.get("pauseReason") or "")[:300]
            self.consecutive_failures = max(0, int(value.get("consecutiveFailures") or 0))
        except (OSError, ValueError, TypeError):
            pass

    def _persist_queue(self) -> None:
        # Only generated event payloads and circuit-breaker counters are
        # durable. `humans`, provider headers and credentials remain RAM-only.
        try:
            self.queue_file.parent.mkdir(parents=True, exist_ok=True)
            temporary = self.queue_file.with_suffix(".tmp")
            temporary.write_text(json.dumps({
                "version": 1, "events": list(self.events.values()),
                "usageDay": self.usage_day, "usageCount": self.usage_count,
                "paused": self.paused, "pauseReason": self.pause_reason,
                "consecutiveFailures": self.consecutive_failures
            }, indent=2), "utf-8")
            try:
                os.chmod(temporary, stat.S_IRUSR | stat.S_IWUSR)
            except OSError:
                pass
            temporary.replace(self.queue_file)
        except OSError as error:
            self.last_error = f"Could not persist background queue: {error}"[:500]

    def _today(self) -> str:
        return time.strftime("%Y-%m-%d", time.localtime())

    def _roll_day(self) -> None:
        today = self._today()
        if self.usage_day != today:
            self.usage_day, self.usage_count = today, 0
            self.consecutive_failures = 0
            if self.pause_reason == "provider circuit breaker":
                self.paused, self.pause_reason = False, ""
            self._persist_queue()

    def sync(self, body: dict[str, Any]) -> dict[str, Any]:
        humans = body.get("humans") if isinstance(body.get("humans"), list) else []
        cleaned: dict[str, dict[str, Any]] = {}
        for raw in humans[:100]:
            if not isinstance(raw, dict):
                continue
            human_id = str(raw.get("id") or "")[:100]
            provider = raw.get("provider") if isinstance(raw.get("provider"), dict) else {}
            base_url = str(provider.get("baseUrl") or "").rstrip("/")[:1000]
            parsed = urllib.parse.urlparse(base_url)
            if not human_id or parsed.scheme not in {"http", "https"} or not parsed.hostname:
                continue
            headers = provider.get("headers") if isinstance(provider.get("headers"), dict) else {}
            safe_headers = {str(k)[:100]: str(v)[:4000] for k, v in list(headers.items())[:30]}
            cleaned[human_id] = {
                "id": human_id,
                "simulation": raw.get("simulation") if isinstance(raw.get("simulation"), dict) else None,
                "snapshotId": str(raw.get("snapshotId") or "")[:100],
                "baseMessageIds": raw.get("baseMessageIds") if isinstance(raw.get("baseMessageIds"), list) else [],
                "contextSize": max(1024, int(raw.get("contextSize") or 8192)),
                "name": str(raw.get("name") or "Virtual Human")[:160],
                "timelineId": str(raw.get("timelineId") or "")[:100],
                "messagesEnabled": raw.get("messagesEnabled") is True,
                "socialEnabled": raw.get("socialEnabled") is True,
                "messageDueAt": max(0, int(raw.get("messageDueAt") or 0)),
                "plannedMessageDueAt": max(0, int(raw.get("messageDueAt") or 0)),
                "socialDueAt": max(0, int(raw.get("socialDueAt") or 0)),
                "hasSpoken": raw.get("hasSpoken") is True,
                "stateRevision": max(0, int(raw.get("stateRevision") or 0)),
                "initiativeReason": str(raw.get("initiativeReason") or "")[:1000],
                "context": str(raw.get("context") or "")[:18000],
                "recentMessages": raw.get("recentMessages") if isinstance(raw.get("recentMessages"), list) else [],
                "provider": {
                    "baseUrl": base_url,
                    "headers": safe_headers,
                    "model": str(provider.get("model") or "")[:500],
                    "temperature": max(0.0, min(2.0, float(provider.get("temperature") or 0.75))),
                    "maxTokens": max(64, min(2000, int(provider.get("maxTokens") or 500))),
                },
                "nextAllowedAt": max(0, int(raw.get("nextAllowedAt") or 0)),
            }
        with self.lock:
            self.lease_generation += 1
            self.enabled = body.get("enabled") is True
            self.paused = body.get("paused") is True
            self.pause_reason = "paused by user" if self.paused else ""
            self.client_id = str(body.get("clientId") or self.client_id)[:120]
            self.last_heartbeat = time.time()
            self.handoff_seconds = max(45, min(900, int(body.get("handoffSeconds") or 90)))
            self.daily_limit = max(1, min(100, int(body.get("dailyLimit") or 6)))
            self.minimum_minutes = max(15, min(1440, int(body.get("minimumMinutes") or 120)))
            self.humans = cleaned if self.enabled else {}
            self._roll_day()
            self._persist_queue()
        return self.status()

    def status(self) -> dict[str, Any]:
        with self.lock:
            self._roll_day()
            return {
                "enabled": self.enabled,
                "paused": self.paused,
                "pauseReason": self.pause_reason,
                "armed": self.enabled and not self.paused and bool(self.humans),
                "humanCount": len(self.humans),
                "queuedEvents": len(self.events),
                "browserLeaseActive": (time.time() - self.last_heartbeat) < self.handoff_seconds,
                "dailyLimit": self.daily_limit,
                "usedToday": self.usage_count,
                "lastError": self.last_error,
                "consecutiveFailures": self.consecutive_failures,
                "queuePersistent": True,
                "credentialsPersistent": False,
                "sharedSimulation": bool(self._node_path()),
                "simulationError": "" if self._node_path() else "Install Node.js 18+ or set HORDE_NODE_EXECUTABLE to enable closed-browser simulation.",
            }

    def pending_events(self, client_id: str) -> list[dict[str, Any]]:
        with self.lock:
            if self.client_id and client_id and client_id != self.client_id:
                return []
            return list(self.events.values())

    def acknowledge(self, event_ids: list[Any]) -> dict[str, Any]:
        with self.lock:
            for event_id in event_ids[:500]:
                self.events.pop(str(event_id), None)
            self._persist_queue()
        return self.status()

    def pause(self, reason: str = "paused by user") -> dict[str, Any]:
        with self.lock:
            self.paused = True
            self.pause_reason = str(reason or "paused by user")[:300]
            self.in_flight.clear()
            self._persist_queue()
        return self.status()

    def stop(self) -> dict[str, Any]:
        with self.lock:
            self.enabled = False
            self.humans = {}
            self.in_flight.clear()
            self.last_error = ""
            self.paused = False
            self.pause_reason = ""
            self._persist_queue()
        return self.status()

    def _run(self) -> None:
        while not self._stop.wait(10):
            try:
                self._tick()
            except Exception as error:
                with self.lock:
                    self.last_error = str(error)[:500]

    def _node_path(self) -> str | None:
        configured = os.environ.get("HORDE_NODE_EXECUTABLE")
        bundled = APP_DIR / "runtime" / f"{platform.system().lower()}-{platform.machine().lower()}" / ("node.exe" if os.name == "nt" else "node")
        candidates = [configured, str(bundled), shutil.which("node")]
        if platform.system() == "Darwin":
            # Finder-launched .command files do not always inherit Homebrew's
            # interactive-shell PATH, even when Node is already installed.
            candidates.extend(("/opt/homebrew/bin/node", "/usr/local/bin/node",
                               str(Path.home() / ".volta/bin/node")))
        for candidate in candidates:
            if candidate and _supported_node(candidate):
                return str(candidate)
        return None

    def _simulation(self, human: dict[str, Any], now_ms: int, commit: dict | None = None) -> dict | None:
        snapshot = human.get("simulation")
        if not isinstance(snapshot, dict):
            return None
        node = self._node_path()
        if not node:
            raise RuntimeError("Shared VH simulation needs Node.js 18+ (PATH or HORDE_NODE_EXECUTABLE).")
        payload = {**snapshot, "now": now_ms, "commit": commit}
        result = subprocess.run([node, str(APP_DIR / "virtual_humans/engine/vh-host-worker.js")],
                                input=json.dumps(payload), text=True, encoding="utf-8", errors="replace", capture_output=True, timeout=30, cwd=APP_DIR)
        if result.returncode:
            raise RuntimeError("Simulation failed: " + result.stderr[:300])
        state = json.loads(result.stdout)
        route = state.get("routeRequest")
        if route and not commit:
            try:
                route_result = maps_request("route", route)
            except Exception:
                route_result = {}
            # The shared worker validates journey identity and applies the
            # fresh estimate; only the journey outcome is persisted, not a
            # reusable provider route cache.
            followup = {"companion": state["companion"], "messages": state["messages"],
                        "experience": snapshot.get("experience", {}), "now": now_ms,
                        "routeResult": {"id": route["id"], "result": route_result}}
            routed = subprocess.run([node, str(APP_DIR / "virtual_humans/engine/vh-host-worker.js")],
                                    input=json.dumps(followup), text=True, encoding="utf-8", errors="replace", capture_output=True, timeout=30, cwd=APP_DIR)
            if routed.returncode:
                raise RuntimeError("Route application failed in shared simulation.")
            state = json.loads(routed.stdout)

        human["simulation"] = {"companion": state["companion"], "messages": state["messages"],
                               "experience": snapshot.get("experience", {})}
        human["allowOpening"] = bool(state.get("openingDueAt"))
        human["handoff"] = state.get("handoff")
        human["pendingIds"] = state["pendingIds"]
        human["replyIds"] = state["replyIds"]
        human["present"] = state["present"]
        human["dialogueGuidance"] = state.get("dialogueGuidance", "")
        human["feeling"] = state["feeling"]
        if state["pendingIds"]:
            human["messageDueAt"] = now_ms if state["due"] else 0
            human["hasSpoken"] = True
        elif not state["available"]:
            human["messageDueAt"] = 0
        elif state.get("handoff"):
            human["messageDueAt"] = now_ms
        elif state.get("openingDueAt"):
            human["messageDueAt"] = state["openingDueAt"]
        elif state.get("followupDueAt"):
            human["messageDueAt"] = state["followupDueAt"]
        elif not human.get("messageDueAt"):
            human["messageDueAt"] = human.get("plannedMessageDueAt", 0)
        return state

    def _tick(self) -> None:
        now_ms = int(time.time() * 1000)
        candidate: tuple[str, str, dict[str, Any]] | None = None
        with self.lock:
            self._roll_day()
            if (not self.enabled or self.paused or time.time() - self.last_heartbeat < self.handoff_seconds
                    or self.usage_count >= self.daily_limit):
                return
            for human_id, human in self.humans.items():
                if human_id in self.in_flight or now_ms < int(human.get("nextAllowedAt") or 0):
                    continue
                if human.get("simulation"):
                    self._simulation(human, now_ms)
                if human.get("messagesEnabled") and (human.get("hasSpoken") or human.get("allowOpening")) and 0 < human.get("messageDueAt", 0) <= now_ms:
                    candidate = (human_id, "message", dict(human)); break
                if human.get("socialEnabled") and (not human.get("simulation") or human.get("present", {}).get("availability") == "available") and 0 < human.get("socialDueAt", 0) <= now_ms:
                    candidate = (human_id, "social_status", dict(human)); break
            if not candidate:
                return
            generation = self.lease_generation
            self.in_flight.add(candidate[0])
        human_id, kind, human = candidate
        try:
            result = self._generate(human, kind)
            next_minutes = max(self.minimum_minutes, min(1440, int(result.get("next_check_minutes") or self.minimum_minutes)))
            with self.lock:
                lease_reclaimed = generation != self.lease_generation or (time.time() - self.last_heartbeat) < self.handoff_seconds
                agency_paused = self.paused
                live = self.humans.get(human_id)
                if live and not lease_reclaimed:
                    live["nextAllowedAt"] = now_ms + next_minutes * 60000
                    live["messageDueAt" if kind == "message" else "socialDueAt"] = now_ms + next_minutes * 60000
                self.usage_count += 1
                self.consecutive_failures = 0
                self.last_error = ""
                decision = str(result.get("decision") or "none")
                text = str(result.get("text") or "").strip()[:4000]
                # The user may reopen Horde Studio while a provider request is
                # already in flight. The browser immediately regains authority;
                # discarding this late result prevents a duplicated reply.
                handoff_expired = bool(kind == "message" and human.get("handoff") and int(time.time()*1000) >= human["handoff"]["at"])
                if not lease_reclaimed and not agency_paused and not handoff_expired and self.enabled and live is not None and decision == kind and text:
                    event_id = f"always_{secrets.token_hex(12)}"
                    consumed = list(human.get("replyIds") or []) if kind == "message" else []
                    snapshot = self._simulation(human, now_ms, {"state": result.get("state") or {}, "text": text, "handoffKey": (human.get("handoff") or {}).get("key", "")} if kind == "message" else None) if human.get("simulation") else None
                    if snapshot:
                        for message in human["simulation"]["messages"]:
                            if message.get("id") in consumed:
                                message.update({"awaitingReply": False, "replyDueAt": 0, "readAt": now_ms, "deliveryState": "read"})
                        if kind == "message":
                            human["simulation"]["messages"].append({"id": event_id, "role": "companion", "type": "text", "text": text, "timestamp": now_ms})
                        live["simulation"] = human["simulation"]
                        # At most one outstanding transaction per snapshot.
                        live["messagesEnabled"] = False
                        live["socialEnabled"] = False
                    self.events[event_id] = {
                        "id": event_id, "kind": kind, "humanId": human_id,
                        "timelineId": human.get("timelineId", ""), "text": text,
                        "createdAt": now_ms, "reason": str(result.get("reason") or "")[:500],
                        "stateRevision": human.get("stateRevision", 0),
                        "snapshotId": human.get("snapshotId", ""),
                        "baseMessageIds": human.get("baseMessageIds", []),
                        "consumedMessageIds": consumed,
                        "affectCommitted": bool(snapshot and snapshot.get("affectCommitted")),
                        "simulation": human.get("simulation") if snapshot else None
                    }
                self._persist_queue()
        except Exception as error:
            with self.lock:
                self.last_error = f"{human.get('name', 'Virtual Human')}: {error}"[:500]
                self.consecutive_failures += 1
                live = self.humans.get(human_id)
                if live:
                    delay_minutes = min(12 * 60, 15 * (2 ** min(6, self.consecutive_failures - 1)))
                    live["nextAllowedAt"] = now_ms + delay_minutes * 60000
                if self.consecutive_failures >= 5:
                    self.paused = True
                    self.pause_reason = "provider circuit breaker"
                self._persist_queue()
        finally:
            with self.lock:
                self.in_flight.discard(human_id)

    def _generate(self, human: dict[str, Any], kind: str) -> dict[str, Any]:
        provider = human["provider"]
        if not provider.get("model"):
            raise RuntimeError("No text model was selected.")
        purpose = ("Reply naturally to the pending player messages. Continue the actual conversation; do not merely comment on it." if kind == "message" and human.get("pendingIds") else "Decide whether to send one natural autonomous text message now."
                   if kind == "message" else
                   "Decide whether to publish one short text-only social status now.")
        system = (
            "You are Horde Studio's bounded background agency worker. " + purpose +
            " Stay fully in character and grounded in the supplied facts. Do not invent a major event. "
            " The only valid reason for acting now is: " + str(human.get("initiativeReason") or "none supplied") + ". "
            "Return JSON only: {\"decision\":\"" + kind + "|none\",\"text\":\"...\","
            "\"reason\":\"brief private reason\",\"next_check_minutes\":120}. "
            "For a real pending reply, answer it unless your boundaries require taking space. Choosing none is correct when autonomous contact would feel forced. "
            "Also return state with evidence-backed valence_change, arousal_change, mood_label, relationship_change, and optional conversation (topic, openQuestion, status, intention, optional reaction with summary, exact evidence quote from the current player message, lingerMinutes 5-360, and optional engagement 0-100 reflecting interest in continuing this exchange, not affection or agreement). A reaction is a temporary subjective impression, never a new fact or a second emotional adjustment. Zero affect is valid.\n\n" + human.get("context", "")
            + ("\n\n" + human.get("dialogueGuidance", "") if kind == "message" else "")
            + "\n\nCURRENT SIMULATION (supersedes earlier time/activity): " + json.dumps({"present": human.get("present"), "feeling": human.get("feeling")})
        )
        recent = []
        source = human.get("simulation", {}).get("messages", human.get("recentMessages", []))
        for item in source[-24:]:
            if not isinstance(item, dict):
                continue
            if item.get("invalidated") or item.get("role") not in ("user", "companion"):
                continue
            if human.get("simulation") and item.get("role") == "user" and item.get("awaitingReply") and item.get("id") not in human.get("replyIds", []):
                continue
            role = "assistant" if item.get("role") == "companion" else "user"
            text = str(item.get("text") or "")[:1000]
            if text:
                recent.append({"role": role, "content": text})
        if not recent:
            recent.append({"role": "user", "content": "Evaluate whether any background action is natural now."})
        payload = {
            "model": provider["model"], "messages": [{"role": "system", "content": system}, *recent],
            "temperature": provider["temperature"], "max_tokens": provider["maxTokens"]
        }
        if human.get("simulation"):
            fitted = subprocess.run([self._node_path(), str(APP_DIR / "virtual_humans/engine/vh-host-worker.js")],
                                    input=json.dumps({"request": payload, "contextSize": human.get("contextSize", 8192)}),
                                    text=True, encoding="utf-8", errors="replace", capture_output=True, timeout=30, cwd=APP_DIR)
            if fitted.returncode:
                raise RuntimeError(fitted.stderr[:500])
            payload = json.loads(fitted.stdout)["body"]
        status, _, data = json_request(provider["baseUrl"] + "/chat/completions", method="POST",
                                       headers={"Content-Type": "application/json", **provider["headers"]},
                                       payload=payload, timeout=120)
        if status < 200 or status >= 300:
            message = data.get("error", {}).get("message") if isinstance(data, dict) else ""
            raise RuntimeError(message or f"Provider returned HTTP {status}.")
        content = (((data.get("choices") or [{}])[0].get("message") or {}).get("content")
                   if isinstance(data, dict) else "")
        if isinstance(content, list):
            content = "".join(str(part.get("text") or "") for part in content if isinstance(part, dict))
        value = str(content or "").strip()
        if value.startswith("```") and value.endswith("```"):
            value = value.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        parsed = json.loads(value)
        return parsed if isinstance(parsed, dict) else {"decision": "none"}


always_on_runtime = AlwaysOnRuntime()

# Lazy creation keeps ordinary VH1 launches free of a new writable database.
vh2_service = None
vh2_service_lock = threading.Lock()

def vh2_note_image_acceptance(config, result):
    """Report acceptance only when the tool returns identifiable provider jobs."""
    callback = config.get('_on_provider_accepted')
    if not callable(callback) or result.get('isError'):
        return
    data = mcp_result_data(result)
    if data.get('error') or data.get('unlim_choice'):
        return
    provider = config.get('provider')
    if provider == 'magnific':
        jobs = data.get('creations') or ([data['creation']] if isinstance(data.get('creation'), dict) else [])
        field = 'identifier'
    elif provider == 'higgsfield':
        jobs = data.get('results') or data.get('jobs') or []
        field = 'id'
    else:
        return
    if not isinstance(jobs, list):
        return
    ids = []
    failed = {'failed', 'error', 'cancelled', 'canceled', 'rejected', 'nsfw', 'ip_detected'}
    for job in jobs:
        if not isinstance(job, dict) or job.get('error') or str(job.get('status', '')).lower() in failed:
            continue
        ident = job.get(field)
        if type(ident) not in (str, int, float):
            continue
        if isinstance(ident, float) and not math.isfinite(ident):
            continue
        ident = str(ident).strip()
        if not ident or len(ident) > 300 or re.search(r'\s|://|^data:', ident, re.I):
            continue
        if ident not in ids:
            ids.append(ident)
        if len(ids) >= 20:
            break
    if ids:
        try:
            callback(ids)
        except Exception:
            # Acceptance telemetry is auxiliary. Its failure must never lose
            # the paid result or trigger a second generation submission.
            pass


def vh2_background_image(config, key, body):
    from virtual_humans.backend import vh2_workers; from virtual_humans.backend import vh2_image_adapters
    provider = config.get('provider', 'openrouter')
    if provider not in ('magnific', 'higgsfield'):
        return vh2_workers.image_transport(config, key, body)
    # Nothing in this phase submits image generation. Preserve an actionable
    # failure rather than claiming that the paid submission is uncertain.
    stage = 'loading the provider tool catalog'
    try:
        tool = next((t for t in list_tools(provider) if t['name'] == config['tool']), None)
        if not tool:
            raise RejectedOutput('Configured MCP image tool is no longer available. Choose another image tool.')
        stage = 'validating image settings'
        arguments = vh2_image_adapters.mcp_arguments(config, body, tool)
        stage = 'uploading and registering reference images'
        prepare = prepare_magnific_references if provider == 'magnific' else prepare_higgsfield_references
        progress = config.get('_on_reference_progress')
        arguments = prepare(arguments, on_progress=progress) if callable(progress) else prepare(arguments)
    except Exception as error:
        raise RejectedOutput('Image not submitted while '+stage+': ' + vh2_image_adapters.safe_error_detail(error, (key,))) from None
    try:
        result = call_tool(provider, config['tool'], arguments)
        vh2_note_image_acceptance(config, result)
        result = wait_magnific_image(result) if provider == 'magnific' else wait_higgsfield_image(result)
        return result_image(result)[0]
    except RejectedOutput as error:
        raise RejectedOutput(vh2_image_adapters.safe_error_detail(error, (key,))) from None
    except Exception as error:
        raise UnknownOutcome('Image result not confirmed: ' + vh2_image_adapters.safe_error_detail(error, (key,)) + ' No automatic resubmission.') from None


def vh2_photo_preview(service, world_id, photo_id):
    """Compile the service's current image request without changing or sending it."""
    from virtual_humans.backend import vh2_workers
    with service.connect() as db:
        db.execute('BEGIN')
        revision, state = service.read(db, world_id)
        provider = vh2_workers.current(db, state.get('integration', {}).get('providerScope'))
        if not provider:
            raise ValueError('Choose an image provider and model in image settings first.')
        config = json.loads(provider['config'])
        capture = db.execute('SELECT snapshot FROM photo_jobs WHERE id=? AND world_id=?', (photo_id, world_id)).fetchone()
        if not capture:
            raise ValueError('Unknown photo capture.')
        photo = next((p for p in state.get('photos', []) if p['id'] == photo_id), None) or __import__('virtual_humans.backend.vh2_library',fromlist=['*']).get(db, world_id, 'photo', photo_id)
        request, _, references = vh2_workers.compile_image(db, world_id, state, json.loads(capture['snapshot']), config, photo)
        model = config['model']
        if model == 'provider default':
            arguments = config.get('arguments', {})
            arguments = arguments.get('params', arguments)
            if isinstance(arguments, dict):
                model = next((arguments[k] for k in ('model', 'model_id', 'modelId', 'model_name', 'mode') if isinstance(arguments.get(k), str) and arguments[k]), model)
        # Never expose provider keys, input bytes or arbitrary native arguments.
        return {'provider': config.get('provider', 'openrouter'), 'model': model,
                'prompt': request['prompt'], 'referenceAssetIds': references,
                'providerVersion': provider['id'], 'revision': revision}


def get_vh2_service():
    global vh2_service
    with vh2_service_lock:
        if vh2_service is None:
            service = WorldService(CONFIG_DIR / "vh2-worlds.sqlite", always_on_runtime._node_path(), APP_DIR)
            service.image_executor=vh2_background_image
            service.route_executor=lambda body:maps_request("route",body)
            try:
                service.start()
            except Exception:
                service.close()
                raise
            # Publish only a fully started service. If database migration or
            # worker startup fails, the next VH2 request can retry cleanly
            # instead of receiving a half-initialized singleton.
            vh2_service = service
        return vh2_service


def warm_vh2_service() -> None:
    """Warm an existing VH2 database without delaying the app web server."""
    try:
        get_vh2_service()
    except Exception as error:
        # Static Studio screens and ordinary Chat/World features still work.
        # A later VH2 request retries and returns its own actionable error.
        print(f"Virtual Human service warm-up deferred after an error: {error}", file=sys.stderr)



class MultiplayerRuntime:
    """Ephemeral LAN rooms for host-authoritative, turn-based shared play.

    This deliberately does not proxy provider requests. Guests submit intent to
    the host; the host browser performs the one model call using its existing
    settings and publishes a sanitized transcript snapshot back to the room.
    API keys, hidden world state and provider responses never enter this store.
    """

    def __init__(self) -> None:
        self.lock = threading.RLock()
        self.rooms: dict[str, dict[str, Any]] = {}
        self.server: ThreadingHTTPServer | None = None
        self.thread: threading.Thread | None = None
        self.port = 0

    @staticmethod
    def _now() -> int:
        return int(time.time() * 1000)

    @staticmethod
    def _room_code() -> str:
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        return "".join(secrets.choice(alphabet) for _ in range(6))

    @staticmethod
    def _clean_name(value: Any, fallback: str = "Player") -> str:
        text = re.sub(r"\s+", " ", str(value or "")).strip()
        return text[:48] or fallback

    @staticmethod
    def _clean_public_value(value: Any, depth: int = 0) -> Any:
        """Bound JSON sent through a room without flattening authored RPG state."""
        if depth > 7:
            return None
        if value is None or isinstance(value, bool):
            return value
        if isinstance(value, (int, float)):
            return value if math.isfinite(float(value)) else 0
        if isinstance(value, str):
            return value[:12000]
        if isinstance(value, list):
            return [MultiplayerRuntime._clean_public_value(item, depth + 1) for item in value[:500]]
        if isinstance(value, dict):
            blocked = {"apikey", "api_key", "token", "playertoken", "invitetoken", "authorization", "password", "secret"}
            return {str(key)[:100]: MultiplayerRuntime._clean_public_value(item, depth + 1)
                    for key, item in list(value.items())[:500]
                    if str(key).lower().replace("-", "_") not in blocked}
        return str(value)[:1000]

    @staticmethod
    def _clean_sheet(value: Any) -> dict[str, Any]:
        source = value if isinstance(value, dict) else {}
        allowed = {"schemaVersion", "characterId", "name", "pronouns", "archetype", "ancestry", "background", "portrait", "publicIdentity",
                   "reputation", "appearance", "level", "xp", "advancement", "attributes", "skills",
                   "resources", "defenses", "conditions", "effects", "inventory", "equipment", "abilities",
                   "perks", "currencies", "notes", "location", "status", "revision"}
        cleaned = {key: MultiplayerRuntime._clean_public_value(source.get(key)) for key in allowed if key in source}
        cleaned["name"] = MultiplayerRuntime._clean_name(source.get("name"), "Adventurer")
        # Portraits are public party media, but cap them so a room cannot become a media archive.
        cleaned["portrait"] = str(source.get("portrait") or "")[:750000]
        return cleaned

    @staticmethod
    def _clean_game_state(value: Any) -> dict[str, Any]:
        source = value if isinstance(value, dict) else {}
        allowed = {"schemaVersion", "revision", "phase", "scene", "rules", "npcs", "encounters", "quests",
                   "clocks", "sharedInventory", "journal", "rolls", "transactions", "lastReceiptId", "updatedAt"}
        cleaned = {key: MultiplayerRuntime._clean_public_value(source.get(key)) for key in allowed if key in source}
        raw_characters = source.get("characters") if isinstance(source.get("characters"), dict) else {}
        cleaned["characters"] = {str(player_id)[:100]: MultiplayerRuntime._clean_sheet(sheet)
                                 for player_id, sheet in list(raw_characters.items())[:40]}
        cleaned["rolls"] = (cleaned.get("rolls") or [])[-200:]
        cleaned["transactions"] = (cleaned.get("transactions") or [])[-500:]
        return cleaned

    @staticmethod
    def _clean_snapshot(value: Any) -> dict[str, Any]:
        """Allow only the visible transcript fields guests are meant to see."""
        if not isinstance(value, dict):
            return {}
        history: list[dict[str, str]] = []
        rows = value.get("history") if isinstance(value.get("history"), list) else []
        for item in rows[-120:]:
            if not isinstance(item, dict):
                continue
            role = str(item.get("role") or "system")
            if role not in {"dm", "user", "system"}:
                role = "system"
            text = str(item.get("text") or "").strip()[:12000]
            if text:
                history.append({"role": role, "text": text,
                                "name": MultiplayerRuntime._clean_name(item.get("name"), "") if item.get("name") else "",
                                **({"rollId": str(item.get("rollId"))[:100]} if item.get("rollId") else {})})
        experience_type = str(value.get("experienceType") or "world").strip().lower()
        if experience_type not in {"world", "chat"}:
            experience_type = "world"
        experience_name = str(value.get("experienceName") or value.get("worldName") or "Shared Session")[:120]
        source_hud = value.get("hud") if isinstance(value.get("hud"), dict) else {}
        source_location = source_hud.get("location") if isinstance(source_hud.get("location"), dict) else {}
        def clean_number(raw: Any) -> float:
            try:
                number = float(raw or 0)
                return number if math.isfinite(number) else 0.0
            except (TypeError, ValueError):
                return 0.0
        stats = []
        for stat in (source_hud.get("stats") if isinstance(source_hud.get("stats"), list) else [])[:30]:
            if not isinstance(stat, dict):
                continue
            stats.append({
                "id": str(stat.get("id") or stat.get("name") or "")[:80],
                "name": str(stat.get("name") or stat.get("id") or "Stat")[:80],
                "value": clean_number(stat.get("value")),
                "min": clean_number(stat.get("min")),
                "max": clean_number(stat.get("max")),
                "color": str(stat.get("color") or "#E63946")[:24],
            })
        quests = []
        for quest in (source_hud.get("quests") if isinstance(source_hud.get("quests"), list) else [])[:20]:
            if isinstance(quest, dict):
                quests.append({"title": str(quest.get("title") or "Quest")[:160],
                               "status": str(quest.get("status") or "active")[:40]})
        hud = {
            "location": {"name": str(source_location.get("name") or value.get("location") or "Unknown")[:160],
                         "description": str(source_location.get("description") or "")[:1200]},
            "clock": str(source_hud.get("clock") or "")[:160],
            "period": str(source_hud.get("period") or "")[:80],
            "weather": str(source_hud.get("weather") or "")[:160],
            "stats": stats,
            "outfit": str(source_hud.get("outfit") or "")[:1200],
            "inventory": [str(item)[:160] for item in
                          (source_hud.get("inventory") if isinstance(source_hud.get("inventory"), list) else [])[:80]],
            "ledger": str(source_hud.get("ledger") or "")[:6000],
            "quests": quests,
            "present": [str(item)[:160] for item in
                        (source_hud.get("present") if isinstance(source_hud.get("present"), list) else [])[:40]],
        }
        source_meta = value.get("campaignMeta") if isinstance(value.get("campaignMeta"), dict) else {}
        source_system = source_meta.get("system") if isinstance(source_meta.get("system"), dict) else {}
        campaign_meta = {
            "id": str(source_meta.get("id") or "")[:100],
            "name": str(source_meta.get("name") or experience_name)[:120],
            "system": {
                "id": str(source_system.get("id") or "custom")[:60],
                "name": str(source_system.get("name") or "Custom / system agnostic")[:120],
                "resolution": str(source_system.get("resolution") or "Host adjudication")[:500],
                "initiative": str(source_system.get("initiative") or "Round robin")[:120],
                "die": str(source_system.get("die") or source_system.get("dice") or "")[:120],
                "mode": str(source_system.get("mode") or "roll-over")[:40],
                "target": float(source_system.get("target") or 10),
                "explode": bool(source_system.get("explode")),
                "progression": ({
                    "kind": str(source_system.get("progression", {}).get("kind") or "xp")[:40],
                    "maxLevel": max(1, min(1000, int(source_system.get("progression", {}).get("maxLevel") or 20))),
                    "base": max(1, float(source_system.get("progression", {}).get("base") or 100)),
                    "curve": max(.1, min(10, float(source_system.get("progression", {}).get("curve") or 1.4))),
                } if isinstance(source_system.get("progression"), dict) else {
                    "kind": str(source_system.get("progression") or "xp")[:40], "maxLevel": 20, "base": 100, "curve": 1.4
                }),
                "attributes": [(str(row)[:80] if isinstance(row, str) else {"id": str(row.get("id") or row.get("name") or "")[:60], "name": str(row.get("name") or row.get("id") or "")[:80], "base": float(row.get("base") or 0)}) for row in (source_system.get("attributes") if isinstance(source_system.get("attributes"), list) else [])[:40] if isinstance(row, (str, dict))],
                "skills": [(str(row)[:80] if isinstance(row, str) else {"id": str(row.get("id") or row.get("name") or "")[:60], "name": str(row.get("name") or row.get("id") or "")[:80], "attribute": str(row.get("attribute") or "")[:60], "base": float(row.get("base") or 0)}) for row in (source_system.get("skills") if isinstance(source_system.get("skills"), list) else [])[:100] if isinstance(row, (str, dict))],
                "resources": [{"id": str(row.get("id") or "")[:60], "name": str(row.get("name") or row.get("id") or "")[:80], "min": float(row.get("min") or 0), "max": float(row.get("max") or 0)} for row in (source_system.get("resources") if isinstance(source_system.get("resources"), list) else [])[:40] if isinstance(row, dict)],
                "slots": [str(value)[:60] for value in (source_system.get("slots") if isinstance(source_system.get("slots"), list) else [])[:30]],
                "rulesText": str(source_system.get("rulesText") or "")[:4000],
            },
        }
        result = {
            "experienceType": experience_type,
            "experienceName": experience_name,
            "worldName": experience_name,
            "sessionName": str(value.get("sessionName") or "Shared Timeline")[:120],
            "location": str(value.get("location") or "Unknown")[:160],
            "turn": max(0, min(int(value.get("turn") or 0), 1_000_000_000)),
            "hud": hud,
            "campaignMeta": campaign_meta,
            "gameState": MultiplayerRuntime._clean_game_state(value.get("gameState")),
            "history": history,
        }
        for field in ("campaignStart", "turnCheckpoint"):
            checkpoint = value.get(field)
            if not isinstance(checkpoint, dict) or not isinstance(checkpoint.get("gameState"), dict):
                continue
            # Whitelist an ordinary snapshot before recursing, so checkpoints
            # never contain other checkpoints or arbitrary host-only metadata.
            core = MultiplayerRuntime._clean_snapshot({key: checkpoint[key] for key in (
                "history", "hud", "location", "turn", "gameState") if key in checkpoint})
            cleaned = {key: core[key] for key in ("history", "turn", "gameState")}
            cleaned.update({key: core[key] for key in ("hud", "location") if key in checkpoint})
            if field == "turnCheckpoint":
                cleaned["historyLength"] = max(0, min(int(checkpoint.get("historyLength") or 0), 120))
                cleaned["roomRoundNumber"] = max(1, min(int(checkpoint.get("roomRoundNumber") or 1), 1_000_000_000))
                rows = checkpoint.get("submissions") if isinstance(checkpoint.get("submissions"), list) else []
                cleaned["submissions"] = [{"playerId": str(row.get("playerId") or "")[:100],
                    "name": MultiplayerRuntime._clean_name(row.get("name"), ""), "submitted": True,
                    "text": str(row.get("text") or "")[:2000]} for row in rows[:12]
                    if isinstance(row, dict) and row.get("submitted") and row.get("text")]
            result[field] = cleaned
        return result

    @staticmethod
    def _clean_persona(value: Any) -> dict[str, str]:
        """Keep only the public player identity shared with other participants."""
        source = value if isinstance(value, dict) else {}
        limits = {"name": 48, "pronouns": 60, "appearance": 500,
                  "publicIdentity": 500, "reputation": 500, "color": 24}
        return {key: re.sub(r"\s+", " ", str(source.get(key) or "")).strip()[:limit]
                for key, limit in limits.items()}

    def _lan_ip(self) -> str:
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
                probe.connect(("8.8.8.8", 80))
                return probe.getsockname()[0]
        except OSError:
            try:
                return socket.gethostbyname(socket.gethostname())
            except OSError:
                return "127.0.0.1"

    def ensure_server(self) -> None:
        with self.lock:
            if self.server and self.thread and self.thread.is_alive():
                return
            start = int(os.environ.get("HORDE_MULTIPLAYER_PORT", str(PORT + 1)))
            server = None
            for candidate in range(start, start + 20):
                try:
                    server = ThreadingHTTPServer(("0.0.0.0", candidate), MultiplayerHandler)
                    self.port = candidate
                    break
                except OSError as error:
                    if error.errno not in {errno.EADDRINUSE, 48, 98, 10048}:
                        raise
            if server is None:
                raise RuntimeError("No free LAN multiplayer port was available.")
            self.server = server
            self.thread = threading.Thread(target=server.serve_forever,
                                           name="horde-multiplayer", daemon=True)
            self.thread.start()

    def shutdown(self) -> None:
        with self.lock:
            server, self.server, self.thread = self.server, None, None
            self.rooms.clear()
            self.port = 0
        if server:
            threading.Thread(target=server.shutdown, daemon=True).start()

    def create_room(self, body: dict[str, Any]) -> dict[str, Any]:
        self.ensure_server()
        now = self._now()
        with self.lock:
            room_code = self._room_code()
            while room_code in self.rooms:
                room_code = self._room_code()
            invite_token = secrets.token_urlsafe(24)
            host_id = "player_" + secrets.token_hex(8)
            host_token = secrets.token_urlsafe(24)
            experience_type = str(body.get("experienceType") or "world").strip().lower()
            if experience_type not in {"world", "chat"}:
                experience_type = "world"
            experience_name = self._clean_name(body.get("experienceName") or body.get("worldName"),
                                               "Shared Chat" if experience_type == "chat" else "Shared World")
            session_name = self._clean_name(body.get("sessionName"), "Shared Timeline")
            host_name = self._clean_name(body.get("displayName"), "Host")
            self.rooms[room_code] = {
                "code": room_code, "inviteToken": invite_token,
                "experienceType": experience_type, "experienceName": experience_name,
                "worldName": experience_name, "sessionName": session_name,
                "createdAt": now, "updatedAt": now, "revision": 1,
                "hostPlayerId": host_id,
                "players": {host_id: {"id": host_id, "name": host_name,
                                        "token": host_token, "joinedAt": now,
                                        "lastSeen": now, "isHost": True,
                                        "persona": self._clean_persona(body.get("persona")),
                                        "sheet": self._clean_sheet(body.get("sheet"))}},
                "round": {"number": 1, "status": "collecting", "submissions": {},
                           "activePlayerId": host_id},
                "proposal": None,
                "snapshot": self._clean_snapshot(body.get("snapshot")),
            }
            self.rooms[room_code]["snapshot"].setdefault("gameState", {}).setdefault("characters", {})[host_id] = \
                self.rooms[room_code]["players"][host_id]["sheet"]
            resumed_id = str(body.get("resumeCharacterId") or "")[:100]
            if resumed_id and resumed_id != host_id:
                self.rooms[room_code]["snapshot"] = self._remap_actor(self.rooms[room_code]["snapshot"], resumed_id, host_id)
                self.rooms[room_code]["snapshot"]["gameState"]["characters"][host_id] = copy.deepcopy(self.rooms[room_code]["players"][host_id]["sheet"])
            self._prune_initiative(self.rooms[room_code]["snapshot"], {host_id})
            baseline = self.rooms[room_code]["snapshot"].get("campaignStart")
            if baseline:
                baseline["gameState"].setdefault("characters", {}).setdefault(host_id, copy.deepcopy(self.rooms[room_code]["players"][host_id]["sheet"]))
            lan_url = f"http://{self._lan_ip()}:{self.port}/"
            invite_url = (f"{lan_url}?multiplayer={room_code}"
                          f"#invite={urllib.parse.quote(invite_token)}")
            return {"ok": True, "roomCode": room_code, "inviteToken": invite_token,
                    "inviteUrl": invite_url, "hostPlayerId": host_id,
                    "playerToken": host_token, "serverPort": self.port}

    @staticmethod
    def _remap_actor(value: Any, previous: str, current: str) -> Any:
        """Reconnect a saved host's stable character to its new room identity."""
        if isinstance(value, dict):
            return {current if key == previous else key: MultiplayerRuntime._remap_actor(item, previous, current)
                    for key, item in value.items()}
        if isinstance(value, list):
            return [MultiplayerRuntime._remap_actor(item, previous, current) for item in value]
        return current if isinstance(value, str) and value == previous else value

    @staticmethod
    def _prune_initiative(snapshot: dict[str, Any], players: set[str]) -> None:
        game = snapshot.get("gameState", {})
        npcs = game.get("npcs") if isinstance(game.get("npcs"), dict) else {}
        valid = players | set(npcs)
        for encounter in game.get("encounters", []) if isinstance(game.get("encounters"), list) else []:
            if not isinstance(encounter, dict) or not isinstance(encounter.get("initiative"), list):
                continue
            old = encounter["initiative"]
            turn = max(0, int(encounter.get("turn") or 0))
            actor = old[turn] if turn < len(old) else None
            encounter["initiative"] = [actor_id for actor_id in old if actor_id in valid]
            encounter["turn"] = encounter["initiative"].index(actor) if actor in encounter["initiative"] else min(turn, max(0, len(encounter["initiative"]) - 1))

    def _room(self, body: dict[str, Any]) -> dict[str, Any]:
        code = str(body.get("roomCode") or "").strip().upper()
        room = self.rooms.get(code)
        if not room or not secrets.compare_digest(str(body.get("inviteToken") or ""), room["inviteToken"]):
            raise PermissionError("That multiplayer room or invite has expired.")
        return room

    def _player(self, room: dict[str, Any], body: dict[str, Any]) -> dict[str, Any]:
        player = room["players"].get(str(body.get("playerId") or ""))
        if not player or not secrets.compare_digest(str(body.get("playerToken") or ""), player["token"]):
            raise PermissionError("Player authentication failed. Rejoin the room.")
        player["lastSeen"] = self._now()
        return player

    def _active_players(self, room: dict[str, Any]) -> list[dict[str, Any]]:
        # A short disconnect does not invalidate a round. Players remain in the
        # order they joined until the host closes the room.
        return sorted(room["players"].values(), key=lambda player: player["joinedAt"])

    def _advance_turn(self, room: dict[str, Any]) -> None:
        round_state = room["round"]
        players = self._active_players(room)
        submitted = round_state["submissions"]
        next_player = next((player for player in players if player["id"] not in submitted), None)
        round_state["activePlayerId"] = next_player["id"] if next_player else ""
        round_state["status"] = "collecting" if next_player else "ready"

    def _publish_snapshot(self, room: dict[str, Any], value: dict[str, Any]) -> None:
        """Keep sheets and canonical state consistent after a host publication."""
        snapshot = self._clean_snapshot(value)
        for field in ("campaignStart", "turnCheckpoint"):
            if field in room["snapshot"]:
                snapshot[field] = copy.deepcopy(room["snapshot"][field])
            else:
                snapshot.pop(field, None)
        characters = snapshot.setdefault("gameState", {}).setdefault("characters", {})
        for player_id, player in room["players"].items():
            if player_id in characters:
                player["sheet"] = self._clean_sheet(characters[player_id])
            characters[player_id] = copy.deepcopy(player["sheet"])
        self._prune_initiative(snapshot, set(room["players"]))
        room["snapshot"] = snapshot

    @staticmethod
    def _visible_sheet(sheet: dict[str, Any], player_id: str, viewer: dict[str, Any]) -> dict[str, Any]:
        visible = copy.deepcopy(sheet)
        if not viewer["isHost"] and player_id != viewer["id"]:
            visible.pop("notes", None)
        return visible

    @staticmethod
    def _visible_game_state(game: dict[str, Any], viewer: dict[str, Any]) -> dict[str, Any]:
        visible = copy.deepcopy(game)
        for player_id, sheet in visible.get("characters", {}).items():
            visible["characters"][player_id] = MultiplayerRuntime._visible_sheet(sheet, player_id, viewer)
        if not viewer["isHost"]:
            for field in ("journal", "clocks", "rolls"):
                rows = visible.get(field)
                if isinstance(rows, list):
                    visible[field] = [row for row in rows if not isinstance(row, dict) or row.get("visibility", "public") == "public"]
            # Transaction narration, checks and operations retain host-only
            # details even when the resulting public state is innocuous.
            visible["transactions"] = []
            npcs = visible.get("npcs") if isinstance(visible.get("npcs"), dict) else {}
            for npc in npcs.values():
                if isinstance(npc, dict):
                    npc.pop("notes", None)
        return visible

    def join(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            if len(room["players"]) >= 12:
                raise ValueError("This room already has the 12-player maximum.")
            now = self._now()
            player_id = "player_" + secrets.token_hex(8)
            player_token = secrets.token_urlsafe(24)
            room["players"][player_id] = {
                "id": player_id, "name": self._clean_name(body.get("displayName")),
                "token": player_token, "joinedAt": now, "lastSeen": now, "isHost": False,
                "persona": self._clean_persona(body.get("persona")),
                "sheet": self._clean_sheet(body.get("sheet"))
            }
            room.setdefault("snapshot", {}).setdefault("gameState", {}).setdefault("characters", {})[player_id] = \
                room["players"][player_id]["sheet"]
            baseline = room["snapshot"].get("campaignStart")
            if baseline and room["round"]["number"] == 1 and "turnCheckpoint" not in room["snapshot"]:
                baseline["gameState"].setdefault("characters", {})[player_id] = copy.deepcopy(room["players"][player_id]["sheet"])
            self._advance_turn(room)
            room["updatedAt"] = now
            room["revision"] += 1
            return {"ok": True, "roomCode": room["code"], "playerId": player_id,
                    "playerToken": player_token}

    def state(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            viewer = self._player(room, body)
            players = self._active_players(room)
            round_state = room["round"]
            submissions = round_state["submissions"]
            public_submissions = []
            for player in players:
                submitted = submissions.get(player["id"])
                row = {"playerId": player["id"], "name": player["name"],
                       "submitted": submitted is not None}
                if viewer["isHost"] and submitted is not None:
                    row["text"] = submitted["text"]
                public_submissions.append(row)
            proposal = room.get("proposal")
            if proposal:
                proposal = {"id": proposal["id"], "type": proposal["type"],
                            "label": proposal["label"], "status": proposal["status"],
                            "yes": sum(1 for vote in proposal["votes"].values() if vote),
                            "no": sum(1 for vote in proposal["votes"].values() if not vote),
                            "myVote": proposal["votes"].get(viewer["id"])}
            snapshot = copy.deepcopy(room.get("snapshot") or {})
            snapshot["gameState"] = self._visible_game_state(snapshot.get("gameState", {}), viewer)
            for field in ("campaignStart", "turnCheckpoint"):
                if field in snapshot:
                    snapshot[field]["gameState"] = self._visible_game_state(snapshot[field].get("gameState", {}), viewer)
            return {"ok": True, "roomCode": room["code"],
                    "experienceType": room.get("experienceType", "world"),
                    "experienceName": room.get("experienceName", room["worldName"]),
                    "worldName": room["worldName"],
                    "sessionName": room["sessionName"], "revision": room["revision"],
                    "isHost": viewer["isHost"], "hostPlayerId": room["hostPlayerId"],
                    "permissions": (["submit", "vote", "commit", "resolve", "close", "sheet", "roll", "gm"]
                                    if viewer["isHost"] else ["submit", "vote", "sheet", "roll"]),
                    "players": [{"id": p["id"], "name": p["name"],
                                 "persona": p.get("persona", {}), "isHost": p["isHost"],
                                 "sheet": self._visible_sheet(p.get("sheet", {}), p["id"], viewer),
                                 "online": self._now() - p["lastSeen"] < 45000} for p in players],
                    "round": {"number": round_state["number"], "status": round_state["status"],
                              "activePlayerId": round_state["activePlayerId"],
                              "submissions": public_submissions},
                    "proposal": proposal, "snapshot": snapshot}

    def submit(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            player = self._player(room, body)
            round_state = room["round"]
            if round_state["status"] != "collecting":
                raise ValueError("This round is already ready for the host to commit.")
            if round_state["activePlayerId"] != player["id"]:
                raise ValueError("Wait for your turn before submitting.")
            text = re.sub(r"\s+", " ", str(body.get("text") or "")).strip()[:2000]
            if not text:
                raise ValueError("Enter an action for this turn.")
            round_state["submissions"][player["id"]] = {"text": text, "at": self._now()}
            self._advance_turn(room)
            room["updatedAt"] = self._now()
            room["revision"] += 1
            return {"ok": True, "roundStatus": round_state["status"],
                    "activePlayerId": round_state["activePlayerId"]}

    def update_sheet(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            actor = self._player(room, body)
            target_id = str(body.get("targetPlayerId") or actor["id"])
            if target_id != actor["id"] and not actor["isHost"]:
                raise PermissionError("Only the host can edit another party member's sheet.")
            target = room["players"].get(target_id)
            if not target:
                raise ValueError("That party member is no longer in the room.")
            target["sheet"] = self._clean_sheet(body.get("sheet"))
            snapshot = room.setdefault("snapshot", {})
            game = snapshot.setdefault("gameState", {})
            game.setdefault("characters", {})[target_id] = target["sheet"]
            game["revision"] = max(1, int(game.get("revision") or 0) + 1)
            room["updatedAt"] = self._now(); room["revision"] += 1
            return {"ok": True, "playerId": target_id, "revision": room["revision"]}

    @staticmethod
    def _roll_dice(expression: str) -> tuple[str, list[int], int, int]:
        match = re.fullmatch(r"\s*(\d{0,2})d(\d{1,4})(?:\s*([+-])\s*(\d+))?\s*", expression.lower())
        if not match:
            raise ValueError("Use dice notation such as d20, 2d6+3, or 4d10-1.")
        count = max(1, min(int(match.group(1) or 1), 40)); sides = max(2, min(int(match.group(2)), 1000))
        modifier = (-1 if match.group(3) == "-" else 1) * int(match.group(4) or 0)
        dice = [1 + secrets.randbelow(sides) for _ in range(count)]
        normalized = f"{count}d{sides}{'+' if modifier > 0 else ''}{modifier if modifier else ''}"
        return normalized, dice, modifier, sum(dice) + modifier

    def roll(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body); player = self._player(room, body)
            snapshot = room.setdefault("snapshot", {}); game = snapshot.setdefault("gameState", {})
            rules = game.get("rules") if isinstance(game.get("rules"), dict) else {}
            sheet = player.get("sheet") if isinstance(player.get("sheet"), dict) else {}
            attribute = str(body.get("attribute") or ""); skill = str(body.get("skill") or "")
            bonus = float(body.get("bonus") or 0)
            bonus += float((sheet.get("attributes") or {}).get(attribute) or 0)
            bonus += float((sheet.get("skills") or {}).get(skill) or 0)
            active = list(sheet.get("effects") or []) + [entry for entry in (sheet.get("conditions") or []) if isinstance(entry, dict)]
            for entry in active:
                modifiers = entry.get("modifiers") if isinstance(entry.get("modifiers"), dict) else {}
                bonus += float(modifiers.get("checks") or 0)
                bonus += float((modifiers.get("attributes") or {}).get(attribute) or 0)
                bonus += float((modifiers.get("skills") or {}).get(skill) or 0)
            inventory = sheet.get("inventory") if isinstance(sheet.get("inventory"), list) else []
            for item_id in (sheet.get("equipment") or {}).values():
                item = next((entry for entry in inventory if isinstance(entry, dict) and entry.get("id") == item_id), None)
                if not item:
                    continue
                modifiers = item.get("modifiers") if isinstance(item.get("modifiers"), dict) else {}
                bonus += float(modifiers.get("checks") or 0)
                bonus += float((modifiers.get("attributes") or {}).get(attribute) or 0)
                bonus += float((modifiers.get("skills") or {}).get(skill) or 0)
            requested_dice = body.get("dice")
            dice_expression = str(requested_dice or rules.get("die") or "d20")
            if rules.get("mode") == "success-pool" and not requested_dice:
                die_match = re.fullmatch(r"\s*(?:1)?d(\d{1,4})\s*", str(rules.get("die") or "d6").lower())
                sides = max(2, min(int(die_match.group(1)) if die_match else 6, 1000))
                dice_expression = f"{max(1, min(int(bonus), 40))}d{sides}"
            expression, dice, modifier, total = self._roll_dice(dice_expression)
            explosions = 0
            parsed = re.fullmatch(r"(\d+)d(\d+)(?:[+-]\d+)?", expression)
            if rules.get("explode") and parsed and int(parsed.group(1)) == 1:
                sides = int(parsed.group(2)); last = dice[-1]
                while last == sides and explosions < 10:
                    last = 1 + secrets.randbelow(sides); dice.append(last); total += last; explosions += 1
            total += bonus; difficulty = float(body.get("difficulty") or rules.get("target") or 10)
            result = {"id": "roll_" + secrets.token_hex(8), "at": self._now(), "expression": expression,
                      "dice": dice, "modifier": modifier, "bonus": bonus, "total": total,
                      "difficulty": difficulty,
                      "label": str(body.get("label") or "Check")[:120], "playerId": player["id"],
                      "attribute": attribute[:80], "skill": skill[:80], "visibility": "public"}
            if explosions:
                result["explosions"] = explosions
            if rules.get("mode") == "success-pool":
                result["poolSize"] = len(dice); result["total"] = sum(dice)
                result["successes"] = len([value for value in dice if value >= difficulty])
                result["success"] = result["successes"] >= max(1, int(body.get("required") or 1))
            elif rules.get("mode") == "bands":
                result["outcome"] = "strong" if total >= 10 else "mixed" if total >= 7 else "complication"
            else:
                result["success"] = total >= difficulty
                if parsed and int(parsed.group(1)) == 1 and int(parsed.group(2)) == 20:
                    result["critical"] = dice[0] == 20; result["fumble"] = dice[0] == 1
                    if result["critical"]: result["success"] = True
                    if result["fumble"]: result["success"] = False
            game.setdefault("rolls", []).append(result); game["rolls"] = game["rolls"][-200:]
            if rules.get("mode") == "success-pool":
                roll_text = f"{player['name']} — {result['label']}: {result['poolSize']} dice {dice} · {result['successes']} successes · {'SUCCESS' if result.get('success') else 'FAILURE'}"
            else:
                roll_text = f"{player['name']} — {result['label']}: {expression} {dice} + {bonus:g} = {total:g} · {result.get('outcome') or ('SUCCESS' if result.get('success') else 'FAILURE')}"
            snapshot.setdefault("history", []).append({"role": "system", "name": "DICE", "rollId": result["id"], "text": roll_text})
            snapshot["history"] = snapshot["history"][-120:]
            room["updatedAt"] = self._now(); room["revision"] += 1
            return {"ok": True, "roll": result, "revision": room["revision"]}

    def gm_update(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body); player = self._player(room, body)
            if not player["isHost"]:
                raise PermissionError("Only the host can publish authoritative campaign state.")
            if "expectedRevision" in body and body["expectedRevision"] != room["revision"]:
                raise ValueError("The party changed while editing. Refresh the room before retrying.")
            snapshot = body.get("snapshot")
            if not isinstance(snapshot, dict):
                raise ValueError("A complete campaign snapshot is required.")
            self._publish_snapshot(room, snapshot)
            room["updatedAt"] = self._now(); room["revision"] += 1
            return {"ok": True, "revision": room["revision"]}

    def commit(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            player = self._player(room, body)
            if not player["isHost"]:
                raise PermissionError("Only the host can commit the party turn.")
            if ("expectedRevision" in body and body["expectedRevision"] != room["revision"]) or (
                "expectedRoundNumber" in body and body["expectedRoundNumber"] != room["round"]["number"]
            ):
                raise ValueError("The party changed while this turn was resolving. Refresh the room before retrying.")
            if room["round"]["status"] != "ready":
                raise ValueError("Every player must submit before the host can commit.")
            snapshot = body.get("snapshot")
            if isinstance(snapshot, dict):
                previous = room["snapshot"]
                checkpoint = {"history": copy.deepcopy(previous.get("history", [])),
                    "historyLength": len(previous.get("history", [])), "turn": previous.get("turn", 0),
                    "gameState": copy.deepcopy(previous.get("gameState", {})),
                    "roomRoundNumber": room["round"]["number"],
                    "submissions": [{"playerId": player_id, "name": room["players"][player_id]["name"],
                        "submitted": True, "text": action["text"]} for player_id, action in room["round"]["submissions"].items()]}
                checkpoint.update({key: copy.deepcopy(previous[key]) for key in ("hud", "location") if key in previous})
                self._publish_snapshot(room, snapshot)
                room["snapshot"]["turnCheckpoint"] = checkpoint
            room["round"] = {"number": room["round"]["number"] + 1,
                             "status": "collecting", "submissions": {},
                             "activePlayerId": self._active_players(room)[0]["id"]}
            room["proposal"] = None
            room["updatedAt"] = self._now()
            room["revision"] += 1
            return {"ok": True, "roundNumber": room["round"]["number"]}

    def propose(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            player = self._player(room, body)
            kind = str(body.get("type") or "").strip().lower()
            if kind not in {"reroll", "reset"}:
                raise ValueError("Only reroll and timeline reset votes are supported in this first release.")
            if room.get("proposal") and room["proposal"]["status"] == "open":
                raise ValueError("Finish the current vote first.")
            proposal = {"id": "vote_" + secrets.token_hex(8), "type": kind,
                        "label": str(body.get("label") or kind.title())[:120],
                        "status": "open", "votes": {player["id"]: True}}
            room["proposal"] = proposal
            self._tally(room)
            room["revision"] += 1
            return {"ok": True, "proposalId": proposal["id"]}

    def _tally(self, room: dict[str, Any]) -> None:
        proposal = room.get("proposal")
        if not proposal or proposal["status"] != "open":
            return
        total = len(self._active_players(room))
        yes = sum(1 for vote in proposal["votes"].values() if vote)
        no = sum(1 for vote in proposal["votes"].values() if not vote)
        majority = total // 2 + 1
        if yes >= majority:
            proposal["status"] = "approved"
        elif no >= majority or len(proposal["votes"]) >= total:
            proposal["status"] = "rejected"

    def vote(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            player = self._player(room, body)
            proposal = room.get("proposal")
            if not proposal or proposal["id"] != str(body.get("proposalId") or ""):
                raise ValueError("That vote is no longer active.")
            if proposal["status"] != "open":
                raise ValueError("Voting has already closed.")
            proposal["votes"][player["id"]] = body.get("approve") is True
            self._tally(room)
            room["revision"] += 1
            return {"ok": True, "status": proposal["status"]}

    def resolve_proposal(self, body: dict[str, Any], snapshot: dict[str, Any] | None = None) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            player = self._player(room, body)
            if not player["isHost"]:
                raise PermissionError("Only the host can apply an approved decision.")
            proposal = room.get("proposal")
            if not proposal or proposal["status"] != "approved":
                raise ValueError("The decision has not been approved.")
            if ("expectedRevision" in body and body["expectedRevision"] != room["revision"]) or (
                "proposalId" in body and body["proposalId"] != proposal["id"]
            ):
                raise ValueError("The party or vote changed. Refresh the room before applying this decision.")
            field = "turnCheckpoint" if proposal["type"] == "reroll" else "campaignStart"
            checkpoint = room["snapshot"].get(field)
            if not isinstance(checkpoint, dict) or not isinstance(checkpoint.get("gameState"), dict):
                raise ValueError("This campaign has no saved checkpoint for that decision. Start a new campaign to enable it.")
            restored = {**room["snapshot"], **copy.deepcopy(checkpoint)}
            for key in ("historyLength", "roomRoundNumber", "submissions"):
                restored.pop(key, None)
            self._publish_snapshot(room, restored)
            room["snapshot"].pop("turnCheckpoint", None)
            if proposal["type"] == "reroll":
                submissions = {row["playerId"]: {"text": row["text"], "at": self._now()}
                    for row in checkpoint.get("submissions", []) if row["playerId"] in room["players"]}
                room["round"] = {"number": checkpoint["roomRoundNumber"], "status": "ready",
                    "submissions": submissions, "activePlayerId": ""}
                self._advance_turn(room)
            else:
                room["round"] = {"number": 1, "status": "collecting", "submissions": {},
                    "activePlayerId": self._active_players(room)[0]["id"]}
                for key in ("hud", "location"):
                    if key not in checkpoint:
                        room["snapshot"].pop(key, None)
            proposal["status"] = "applied"
            room["revision"] += 1
            return {"ok": True}

    def close_room(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock:
            room = self._room(body)
            player = self._player(room, body)
            if not player["isHost"]:
                raise PermissionError("Only the host can close the room.")
            self.rooms.pop(room["code"], None)
            return {"ok": True}


multiplayer_runtime = MultiplayerRuntime()


def load_store() -> dict[str, Any]:
    with store_lock:
        try:
            value = json.loads(AUTH_FILE.read_text("utf-8"))
            return value if isinstance(value, dict) else {"providers": {}}
        except (OSError, ValueError):
            return {"providers": {}}


def save_store(value: dict[str, Any]) -> None:
    with store_lock:
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        temporary = AUTH_FILE.with_suffix(".tmp")
        try:
            temporary.write_text(json.dumps(value, indent=2), "utf-8")
            if os.name == "nt":
                identity = subprocess.run(["whoami", "/user", "/fo", "csv", "/nh"],
                                          capture_output=True, text=True, check=True)
                sid = re.search(r"S-1-\d+(?:-\d+)+", identity.stdout)
                if not sid:
                    raise OSError("Could not identify the Windows account for the credential store")
                subprocess.run(["icacls", str(temporary), "/inheritance:r", "/grant:r",
                                f"*{sid.group()}:F", "*S-1-5-18:F", "*S-1-5-32-544:F"],
                               capture_output=True, check=True)
            else:
                os.chmod(temporary, stat.S_IRUSR | stat.S_IWUSR)
            temporary.replace(AUTH_FILE)
        finally:
            temporary.unlink(missing_ok=True)


def provider_record(provider_id: str) -> dict[str, Any]:
    return load_store().get("providers", {}).get(provider_id, {})


def update_provider_record(provider_id: str, patch: dict[str, Any] | None) -> None:
    # Protect the whole read/modify/write, including concurrent OAuth callbacks
    # and map settings saves, rather than locking each disk operation alone.
    with store_lock:
        value = load_store()
        providers = value.setdefault("providers", {})
        if patch is None:
            providers.pop(provider_id, None)
        else:
            providers[provider_id] = {**providers.get(provider_id, {}), **patch}
        save_store(value)


def read_limited(response: Any) -> bytes:
    length = response.headers.get("Content-Length")
    if length and int(length) > MAX_RESPONSE_BYTES:
        raise RuntimeError("Provider response exceeded the 40 MB safety limit.")
    data = response.read(MAX_RESPONSE_BYTES + 1)
    if len(data) > MAX_RESPONSE_BYTES:
        raise RuntimeError("Provider response exceeded the 40 MB safety limit.")
    return data


def bridge_tls_context():
    """Use OS trust plus an explicit bundle or the installed certifi roots."""
    context = ssl.create_default_context()
    bundle = os.environ.get("HORDE_CA_BUNDLE", "").strip()
    if not bundle:
        try:
            import certifi
            bundle = certifi.where()
        except ImportError:
            pass
    if bundle:
        try:
            context.load_verify_locations(cafile=bundle)
        except (OSError, ssl.SSLError) as error:
            raise RuntimeError("Could not load the HTTPS certificate bundle. Check HORDE_CA_BUNDLE or reinstall certifi using the Python interpreter that launches Horde Studio.") from error
    return context


def bridge_urlopen(request, timeout=120):
    url = request.full_url if isinstance(request, urllib.request.Request) else str(request)
    try:
        if urllib.parse.urlsplit(url).scheme.lower() == 'https':
            return urllib.request.urlopen(request, timeout=timeout, context=bridge_tls_context())
        return urllib.request.urlopen(request, timeout=timeout)
    except (urllib.error.URLError, ssl.SSLCertVerificationError) as error:
        reason = error.reason if isinstance(error, urllib.error.URLError) else error
        if isinstance(reason, ssl.SSLCertVerificationError):
            host = urllib.parse.urlsplit(url).hostname or 'the provider'
            expired = getattr(reason, 'verify_code', None) == 10 or 'expired' in str(reason).lower()
            detail = ('A certificate in its HTTPS chain has expired. If your date/time is correct, the provider or an HTTPS proxy must renew that certificate; updating certifi cannot renew it.'
                      if expired else 'Its HTTPS certificate could not be verified. Update certifi in the Python interpreter used by the launcher, or set HORDE_CA_BUNDLE to your trusted organization CA bundle if you use an HTTPS proxy.')
            raise RuntimeError('Secure connection to '+host+' failed. '+detail+' Certificate verification remains enabled.') from None
        raise


def http_request(
    url: str, method: str = "GET", headers: dict[str, str] | None = None,
    body: bytes | None = None, timeout: int = 120
) -> tuple[int, dict[str, str], bytes]:
    request = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with bridge_urlopen(request, timeout=timeout) as response:
            return response.status, dict(response.headers.items()), read_limited(response)
    except urllib.error.HTTPError as error:
        return error.code, dict(error.headers.items()), read_limited(error)


def json_request(
    url: str, method: str = "GET", headers: dict[str, str] | None = None,
    payload: Any = None, timeout: int = 120
) -> tuple[int, dict[str, str], Any]:
    request_headers = {"Accept": "application/json", **(headers or {})}
    body = None
    if payload is not None:
        body = json.dumps(payload).encode()
        request_headers["Content-Type"] = "application/json"
    status, response_headers, raw = http_request(url, method, request_headers, body, timeout)
    try:
        return status, response_headers, json.loads(raw.decode("utf-8")) if raw else {}
    except (UnicodeDecodeError, ValueError):
        return status, response_headers, {"raw": raw.decode("utf-8", "replace")}


def maps_key(provider="google"):
    settings = load_store().get("maps", {})
    field, env = ("orsKey", "OPENROUTESERVICE_API_KEY") if provider == "openrouteservice" else ("googleKey", "GOOGLE_MAPS_API_KEY")
    return str(settings.get(field, "") or os.environ.get(env, "")).strip()


def maps_settings_status():
    settings = load_store().get("maps", {})
    saved = bool(settings.get("googleKey"))
    ors_saved = bool(settings.get("orsKey"))
    return {"configured": bool(maps_key()), "source": "settings" if saved else "environment" if maps_key() else "none",
            "provider": settings.get("provider", "google"), "orsConfigured": bool(maps_key("openrouteservice")),
            "orsSource": "settings" if ors_saved else "environment" if maps_key("openrouteservice") else "none",
            "usage": vh_maps_budget.usage(CONFIG_DIR)}


def update_maps_settings(body):
    with store_lock:
        value = load_store()
        settings = value.setdefault("maps", {})
        if "provider" in body:
            if body["provider"] not in {"google", "openrouteservice"}:
                raise ValueError("Unknown maps provider.")
            settings["provider"] = body["provider"]
        for field, remove in (("googleKey", "remove"), ("orsKey", "removeOrs")):
            if body.get(remove) is True:
                settings.pop(field, None)
            elif field in body:
                key = str(body[field]).strip()
                if key:
                    if len(key) > 1000 or not re.fullmatch(r"[A-Za-z0-9_.=+/-]+", key):
                        raise ValueError("Invalid API key format.")
                    settings[field] = key
        save_store(value)
    return maps_settings_status()


def maps_request(action, body):
    provider = body.get("provider") or load_store().get("maps", {}).get("provider", "google")
    if provider == "openrouteservice":
        return openroute_request(action, body)
    if provider != "google":
        raise ValueError("Unknown maps provider.")
    return {**google_maps_request(action, body), "provider": "google", "attribution": "Google Maps"}


def maps_coordinates(value):
    if not isinstance(value, list) or len(value) != 2 or any(isinstance(v, bool) or not isinstance(v, (float, int)) for v in value):
        raise ValueError("Select coordinates for both places using openrouteservice search, or enter longitude and latitude.")
    lon, lat = value
    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
        raise ValueError("Coordinates are outside the supported range.")
    return [lon, lat]


def openroute_request(action, body):
    key = maps_key("openrouteservice")
    if not key:
        raise ValueError("Add an openrouteservice key in Settings → Connections → Maps & places.")
    headers = {"Authorization": key}
    attribution = "openrouteservice / © OpenStreetMap contributors"
    if action == "search":
        query = str(body.get("query", "")).strip()
        if not query or len(query) > 300:
            raise ValueError("Enter a place and city (maximum 300 characters).")
        url = "https://api.heigit.org/pelias/v1/search?" + urllib.parse.urlencode({"text": query, "size": 5})
        status, _, result = vh_maps_budget.request(CONFIG_DIR, "openrouteservice", action, lambda: json_request(url, "GET", headers, timeout=12))
    elif action == "route":
        profiles = {"WALK": "foot-walking", "BICYCLE": "cycling-regular", "DRIVE": "driving-car", "RIDESHARE": "driving-car"}
        mode = body.get("mode", "WALK")
        if mode not in profiles:
            raise ValueError("openrouteservice does not support transit here. Use authored transit times or select Google explicitly.")
        coords = [maps_coordinates(body.get("originCoordinates")), maps_coordinates(body.get("destinationCoordinates"))]
        url = "https://api.heigit.org/openrouteservice/v2/directions/" + profiles[mode] + "/json"
        status, _, result = vh_maps_budget.request(CONFIG_DIR, "openrouteservice", action, lambda: json_request(url, "POST", headers, {"coordinates": coords, "instructions": False, "geometry": True}, timeout=12))
    else:
        raise ValueError("Unknown maps operation.")
    if status >= 400:
        raise ValueError(f"openrouteservice request failed ({status}). Check the key, service access and quota.")
    if action == "search":
        places = []
        for feature in result.get("features", [])[:5]:
            try:
                coords = maps_coordinates(feature.get("geometry", {}).get("coordinates"))
            except ValueError:
                continue
            props = feature.get("properties", {})
            places.append({"id": str(props.get("gid", "")), "displayName": {"text": str(props.get("name", props.get("label", "Place")))[:300]},
                           "formattedAddress": str(props.get("label", ""))[:500], "coordinates": coords})
        return {"provider": "openrouteservice", "attribution": attribution, "places": places}
    routes = []
    for route in result.get("routes", [])[:1]:
        summary = route.get("summary", {})
        duration, distance = summary.get("duration"), summary.get("distance")
        if isinstance(duration, (int, float)) and 0 < duration <= 86400 and isinstance(distance, (int, float)) and distance >= 0:
            routes.append({"duration": f"{duration}s", "distanceMeters": distance, "geometry": route.get("geometry")})
    return {"provider": "openrouteservice", "attribution": attribution, "routes": routes}


def google_route_endpoint(body, side):
    coordinates = maps_coordinates(body[side + "Coordinates"]) if body.get(side + "Coordinates") is not None else None
    if coordinates is not None:
        return {"location": {"latLng": {"latitude": coordinates[1], "longitude": coordinates[0]}}}
    place_id = body.get(side)
    if not isinstance(place_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,300}", place_id):
        raise ValueError("Choose a place or enter valid coordinates for each route endpoint.")
    return {"placeId": place_id}


def google_maps_request(action, body):
    """Explicit, read-only Maps calls. Key stays in the launcher's environment."""
    key = maps_key()
    if not key:
        raise ValueError("Add a Google Maps key in Settings → Connections → Maps & places. Enable Places API (New) and Routes API.")
    if action == "search":
        query = str(body.get("query", "")).strip()
        if not query or len(query) > 300:
            raise ValueError("Enter a place and city (maximum 300 characters).")
        url = "https://places.googleapis.com/v1/places:searchText"
        payload = {"textQuery": query, "pageSize": 5}
        fields = "places.id,places.displayName,places.formattedAddress,places.location"
    elif action == "route":
        origin, destination = google_route_endpoint(body, "origin"), google_route_endpoint(body, "destination")
        mode = body.get("mode", "WALK")
        if mode not in {"WALK", "DRIVE", "BICYCLE", "TRANSIT"}:
            raise ValueError("Unsupported travel mode.")
        url = "https://routes.googleapis.com/directions/v2:computeRoutes"
        payload = {"origin": origin, "destination": destination, "travelMode": mode}
        fields = "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline"
    else:
        raise ValueError("Unknown Maps operation.")
    status, _, result = vh_maps_budget.request(CONFIG_DIR, "google", action, lambda: json_request(url, "POST", {"X-Goog-Api-Key": key, "X-Goog-FieldMask": fields}, payload, timeout=12))
    if status == 429:
        raise ValueError("Google Maps rate limit reached (429). Calls are paused for at least 60 seconds. Use saved travel estimates or check the provider quota.")
    if status >= 400:
        raise ValueError(f"Google Maps request failed ({status}). Check API enablement, billing and key restrictions.")
    return result


def parse_www_authenticate(value: str) -> str:
    match = re.search(r'(?:resource_metadata|resource_metadata_url)="([^"]+)"', value or "", re.I)
    return match.group(1) if match else ""


def well_known_candidates(base: str, kind: str) -> list[str]:
    parsed = urllib.parse.urlparse(base)
    origin = f"{parsed.scheme}://{parsed.netloc}"
    path = parsed.path.rstrip("/")
    return list(dict.fromkeys([
        f"{origin}/.well-known/{kind}{path}",
        f"{origin}/.well-known/{kind}",
        f"{base.rstrip('/')}/.well-known/{kind}",
    ]))


def fetch_first_json(urls: list[str]) -> tuple[str, dict[str, Any]]:
    for url in urls:
        status, _, data = json_request(url)
        if 200 <= status < 300 and isinstance(data, dict):
            return url, data
    raise RuntimeError(f"Could not discover OAuth metadata from {urls[0]}.")


def discover_oauth(provider_id: str) -> dict[str, Any]:
    endpoint = PROVIDERS[provider_id]["endpoint"]
    probe_payload = {
        "jsonrpc": "2.0", "id": 1, "method": "initialize",
        "params": {
            "protocolVersion": "2025-11-25", "capabilities": {},
            "clientInfo": {"name": CLIENT_NAME, "version": "1.0"},
        },
    }
    status, headers, _ = json_request(endpoint, "POST", {
        "Accept": "application/json, text/event-stream",
    }, probe_payload)
    auth_header = next((value for key, value in headers.items() if key.lower() == "www-authenticate"), "")
    resource_url = parse_www_authenticate(auth_header)
    if resource_url:
        _, resource = fetch_first_json([resource_url])
    else:
        _, resource = fetch_first_json(well_known_candidates(endpoint, "oauth-protected-resource"))
    servers = resource.get("authorization_servers") or resource.get("authorizationServers") or []
    if not servers:
        raise RuntimeError("The MCP server did not advertise an OAuth authorization server.")
    authorization_server = str(servers[0]).rstrip("/")
    _, metadata = fetch_first_json(well_known_candidates(authorization_server, "oauth-authorization-server"))
    if not metadata.get("authorization_endpoint") or not metadata.get("token_endpoint"):
        raise RuntimeError("OAuth metadata is missing its authorization or token endpoint.")
    return {
        "resource": resource.get("resource", endpoint),
        "authorizationServer": authorization_server,
        "metadata": metadata,
    }


def register_client(metadata: dict[str, Any]) -> dict[str, Any]:
    endpoint = metadata.get("registration_endpoint")
    if not endpoint:
        raise RuntimeError("This provider does not support automatic MCP client registration.")
    status, _, result = json_request(endpoint, "POST", payload={
        "client_name": CLIENT_NAME,
        "client_uri": f"http://{LISTEN_HOST}:{PORT}",
        "redirect_uris": [CALLBACK_URL],
        "grant_types": ["authorization_code", "refresh_token"],
        "response_types": ["code"],
        "token_endpoint_auth_method": "none",
    })
    if not 200 <= status < 300 or not result.get("client_id"):
        message = result.get("error_description") or result.get("error") or f"registration failed ({status})"
        raise RuntimeError(f"OAuth client registration failed: {message}")
    return result


def begin_oauth(provider_id: str) -> str:
    with provider_token_locks[provider_id]:
        return _begin_oauth(provider_id)


def _begin_oauth(provider_id: str) -> str:
    discovery = discover_oauth(provider_id)
    existing = provider_record(provider_id)
    client = existing.get("client") if isinstance(existing.get("client"), dict) else {}
    if not client.get("client_id"):
        client = register_client(discovery["metadata"])
    state_token = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(72)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    pending_auth[state_token] = {
        "provider": provider_id, "verifier": verifier, "created": time.time(),
        "discovery": discovery, "client": client,
    }
    update_provider_record(provider_id, {
        "client": client,
        "authorizationServer": discovery["authorizationServer"],
        "resource": discovery["resource"],
        "oauthMetadata": discovery["metadata"],
    })
    scope = discovery["metadata"].get("scopes_supported") or []
    params = {
        "response_type": "code",
        "client_id": client["client_id"],
        "redirect_uri": CALLBACK_URL,
        "state": state_token,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "resource": discovery["resource"],
    }
    if scope:
        params["scope"] = " ".join(scope)
    return discovery["metadata"]["authorization_endpoint"] + "?" + urllib.parse.urlencode(params)


def exchange_code(state_token: str, code: str) -> str:
    pending = pending_auth.pop(state_token, None)
    if not pending or time.time() - pending["created"] > 900:
        raise RuntimeError("This authorization attempt expired. Return to Horde Studio and connect again.")
    client = pending["client"]
    metadata = pending["discovery"]["metadata"]
    form = {
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": CALLBACK_URL,
        "client_id": client["client_id"],
        "code_verifier": pending["verifier"],
        "resource": pending["discovery"]["resource"],
    }
    if client.get("client_secret"):
        form["client_secret"] = client["client_secret"]
    status, _, raw = http_request(
        metadata["token_endpoint"], "POST",
        {"Accept": "application/json", "Content-Type": "application/x-www-form-urlencoded"},
        urllib.parse.urlencode(form).encode(), 60,
    )
    try:
        tokens = json.loads(raw.decode())
    except (UnicodeDecodeError, ValueError):
        tokens = {}
    if not 200 <= status < 300 or not tokens.get("access_token"):
        message = tokens.get("error_description") or tokens.get("error") or f"token exchange failed ({status})"
        raise RuntimeError(f"Provider authorization failed: {message}")
    expires_in = int(tokens.get("expires_in") or 3600)
    update_provider_record(pending["provider"], {
        "tokens": {**tokens, "expires_at": int(time.time()) + expires_in - 30},
        "connectedAt": int(time.time()),
    })
    mcp_sessions.pop(pending["provider"], None)
    return pending["provider"]


def refresh_access_token(provider_id: str) -> str:
    # Refresh tokens may rotate after each use. Parallel image requests must
    # share one completed refresh instead of spending the same token twice.
    with provider_token_locks[provider_id]:
        return _refresh_access_token(provider_id)


def _refresh_access_token(provider_id: str) -> str:
    record = provider_record(provider_id)
    tokens = record.get("tokens") or {}
    if tokens.get("access_token") and int(tokens.get("expires_at") or 0) > time.time():
        return tokens["access_token"]
    refresh_token = tokens.get("refresh_token")
    metadata = record.get("oauthMetadata") or {}
    client = record.get("client") or {}
    if not tokens.get("access_token") and not refresh_token:
        raise PermissionError("Provider is not connected. Connect it in Settings.")
    if not refresh_token or not metadata.get("token_endpoint"):
        raise PermissionError("Provider connection expired. Connect it again in Settings.")
    form = {
        "grant_type": "refresh_token",
        "refresh_token": refresh_token,
        "client_id": client.get("client_id", ""),
        "resource": record.get("resource", PROVIDERS[provider_id]["endpoint"]),
    }
    if client.get("client_secret"):
        form["client_secret"] = client["client_secret"]
    status, _, raw = http_request(
        metadata["token_endpoint"], "POST",
        {"Accept": "application/json", "Content-Type": "application/x-www-form-urlencoded"},
        urllib.parse.urlencode(form).encode(), 60,
    )
    try:
        fresh = json.loads(raw.decode())
    except (UnicodeDecodeError, ValueError):
        fresh = {}
    if not 200 <= status < 300 or not fresh.get("access_token"):
        raise PermissionError("Provider connection expired. Connect it again in Settings.")
    merged = {**tokens, **fresh, "expires_at": int(time.time()) + int(fresh.get("expires_in") or 3600) - 30}
    with store_lock:
        if provider_record(provider_id).get("tokens") != tokens:
            raise PermissionError("Provider connection changed while refreshing. Reconnect before retrying.")
        update_provider_record(provider_id, {"tokens": merged})
    return merged["access_token"]


def parse_mcp_body(headers: dict[str, str], raw: bytes, request_id: int | str | None) -> dict[str, Any]:
    content_type = next((value for key, value in headers.items() if key.lower() == "content-type"), "")
    text = raw.decode("utf-8", "replace")
    candidates: list[dict[str, Any]] = []
    if "text/event-stream" in content_type:
        for line in text.splitlines():
            if not line.startswith("data:"):
                continue
            try:
                value = json.loads(line[5:].strip())
                if isinstance(value, dict):
                    candidates.append(value)
            except ValueError:
                continue
    else:
        try:
            value = json.loads(text) if text else {}
            if isinstance(value, dict):
                candidates.append(value)
        except ValueError:
            pass
    result = next((item for item in candidates if request_id is None or item.get("id") == request_id), None)
    if not result:
        raise RuntimeError("The MCP provider returned no usable JSON-RPC response.")
    if result.get("error"):
        error = result["error"]
        raise RuntimeError(error.get("message") if isinstance(error, dict) else str(error))
    return result.get("result") or {}


def mcp_post(provider_id: str, payload: dict[str, Any], timeout: int = 180) -> tuple[dict[str, Any], dict[str, str]]:
    token = refresh_access_token(provider_id)
    endpoint = PROVIDERS[provider_id]["endpoint"]
    session = mcp_sessions.get(provider_id, {})
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json, text/event-stream",
        "Content-Type": "application/json",
    }
    if session.get("id"):
        headers["Mcp-Session-Id"] = session["id"]
    status, response_headers, raw = http_request(
        endpoint, "POST", headers, json.dumps(payload).encode(), timeout
    )
    if status == 401:
        record = provider_record(provider_id)
        tokens = record.get("tokens") or {}
        tokens["expires_at"] = 0
        update_provider_record(provider_id, {"tokens": tokens})
        token = refresh_access_token(provider_id)
        headers["Authorization"] = f"Bearer {token}"
        status, response_headers, raw = http_request(
            endpoint, "POST", headers, json.dumps(payload).encode(), timeout
        )
    if not 200 <= status < 300:
        detail = raw.decode("utf-8", "replace")[:2000]
        raise RuntimeError(f"MCP request failed ({status}): {detail}")
    session_id = next((value for key, value in response_headers.items() if key.lower() == "mcp-session-id"), "")
    if session_id:
        mcp_sessions.setdefault(provider_id, {})["id"] = session_id
    if payload.get("id") is None:
        return {}, response_headers
    return parse_mcp_body(response_headers, raw, payload.get("id")), response_headers


def ensure_mcp(provider_id: str) -> None:
    if mcp_sessions.get(provider_id, {}).get("initialized"):
        return
    result, _ = mcp_post(provider_id, {
        "jsonrpc": "2.0", "id": secrets.randbelow(1_000_000), "method": "initialize",
        "params": {
            "protocolVersion": "2025-11-25",
            "capabilities": {},
            "clientInfo": {"name": CLIENT_NAME, "version": "1.0"},
        },
    }, 60)
    if not result.get("serverInfo"):
        raise RuntimeError("The remote endpoint did not complete the MCP handshake.")
    mcp_post(provider_id, {
        "jsonrpc": "2.0", "method": "notifications/initialized", "params": {}
    }, 30)
    mcp_sessions.setdefault(provider_id, {})["initialized"] = "yes"


def list_tools(provider_id: str) -> list[dict[str, Any]]:
    ensure_mcp(provider_id)
    tools = []
    cursor = None
    seen = set()
    for _ in range(100):
        result, _ = mcp_post(provider_id, {
            "jsonrpc": "2.0", "id": secrets.randbelow(1_000_000),
            "method": "tools/list", "params": {"cursor": cursor} if cursor else {},
        }, 60)
        page = result.get("tools") or []
        if not isinstance(page, list):
            raise RuntimeError("The MCP server returned an invalid tool catalog.")
        tools.extend(page)
        cursor = result.get("nextCursor")
        if not cursor:
            return list({tool["name"]: tool for tool in tools if isinstance(tool, dict) and tool.get("name")}.values())
        if cursor in seen:
            raise RuntimeError("The MCP tool catalog repeated its pagination cursor.")
        seen.add(cursor)
    raise RuntimeError("The MCP tool catalog exceeded the pagination limit.")


def call_tool(provider_id: str, name: str, arguments: dict[str, Any], timeout: int = 300) -> dict[str, Any]:
    ensure_mcp(provider_id)
    result, _ = mcp_post(provider_id, {
        "jsonrpc": "2.0", "id": secrets.randbelow(1_000_000),
        "method": "tools/call", "params": {"name": name, "arguments": arguments},
    }, timeout)
    if result.get("isError"):
        text = " ".join(str(item.get("text", "")) for item in result.get("content", []) if isinstance(item, dict))
        raise RejectedOutput(text or "The MCP tool reported a failure.")
    return result


def mcp_result_data(result: dict[str, Any]) -> dict[str, Any]:
    if isinstance(result.get("structuredContent"), dict):
        return result["structuredContent"]
    for item in result.get("content", []):
        if isinstance(item, dict) and item.get("type") == "text":
            try:
                data = json.loads(item.get("text", ""))
                if isinstance(data, dict):
                    return data
            except (ValueError, TypeError):
                pass
    return result


def mcp_generated_values(value: Any):
    # Request echoes contain source images, thumbnails and documentation links.
    # They must never be mistaken for the paid output.
    if isinstance(value, dict):
        yield value
        for key, child in value.items():
            if key not in {"params", "arguments", "input", "inputs", "references", "medias", "reference_images", "input_images"}:
                yield from mcp_generated_values(child)
    elif isinstance(value, list):
        for child in value:
            yield from mcp_generated_values(child)


REFERENCE_UPLOAD_TIMEOUT = 30


def reference_upload_progress(callback, provider, index, total, stage, attempt=1, detail=''):
    if not callable(callback):
        return
    label = provider.title() + ' reference ' + str(index) + ' of ' + str(total)
    messages = {'requesting_upload': 'Requesting an upload slot', 'uploading_reference': 'Uploading',
                'retrying_reference': 'Retrying upload with a fresh slot', 'confirming_reference': 'Registering',
                'reference_ready': 'Ready'}
    try:
        callback({'stage': stage, 'index': index, 'total': total, 'attempt': attempt,
                  'message': messages.get(stage, stage) + ': ' + label + ('. ' + detail if detail else '')})
    except Exception:
        pass  # Progress reporting cannot change upload/submission semantics.


def upload_reference_bytes(provider, content, mime, index, total, create_slot, confirm, on_progress=None):
    """Retry only a transient binary upload, once, using an entirely new slot."""
    from virtual_humans.backend.vh2_image_adapters import safe_error_detail
    used_urls = set()
    label = provider.title() + ' reference ' + str(index) + ' of ' + str(total)
    for attempt in (1, 2):
        stage = 'requesting an upload slot'
        try:
            reference_upload_progress(on_progress, provider, index, total, 'requesting_upload', attempt)
            url, ident = create_slot()
            if not isinstance(url, str) or not url.startswith('https://') or not ident:
                raise ValueError('Provider returned an invalid reference upload slot.')
            if url in used_urls:
                raise ValueError('Provider returned the same upload URL; it will not be reused. Try again later.')
            used_urls.add(url)
            stage = 'uploading image bytes'
            reference_upload_progress(on_progress, provider, index, total, 'uploading_reference', attempt,
                                      str(max(1, round(len(content) / 1024))) + ' KB')
            transient = False
            try:
                status, _, _ = http_request(url, method='PUT', headers={'Content-Type': mime}, body=content,
                                            timeout=REFERENCE_UPLOAD_TIMEOUT)
                if 200 <= status < 300:
                    failure = None
                else:
                    failure = RuntimeError('HTTP ' + str(status))
                    transient = status in {408, 429, 500, 502, 503, 504}
            except (TimeoutError, ConnectionError, urllib.error.URLError, OSError) as error:
                failure = error
                transient = True
            if failure is not None:
                if transient and attempt == 1:
                    reference_upload_progress(on_progress, provider, index, total, 'retrying_reference', 2,
                                              'No image generation has been submitted.')
                    continue
                if isinstance(failure, TimeoutError) or isinstance(failure, urllib.error.URLError) and isinstance(failure.reason, TimeoutError):
                    raise RuntimeError('Timed out after ' + str(REFERENCE_UPLOAD_TIMEOUT) + ' seconds on attempt ' + str(attempt) + '.')
                raise failure
            stage = 'registering the uploaded reference'
            reference_upload_progress(on_progress, provider, index, total, 'confirming_reference', attempt)
            result = confirm(ident)
            reference_upload_progress(on_progress, provider, index, total, 'reference_ready', attempt)
            return result
        except Exception as error:
            raise RuntimeError(label + ' upload failed while ' + stage + ': ' + safe_error_detail(error)
                               + ' No image generation was submitted.') from None


def prepare_higgsfield_references(arguments: dict[str, Any], on_progress=None) -> dict[str, Any]:
    arguments = json.loads(json.dumps(arguments))
    params = arguments.get("params", arguments)
    medias = params.get("medias", [])
    available = None
    for index, media in enumerate(medias, 1):
        value = media.get("value", "")
        if not isinstance(value, str) or not value.startswith("data:"):
            continue
        match = re.fullmatch(r"data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)", value)
        if not match:
            raise ValueError("Reference must be a PNG, JPEG or WebP data image.")
        content = base64.b64decode(match[2], validate=True)
        if not content or len(content) > 20 * 1024 * 1024:
            raise ValueError("Reference must be between 1 byte and 20 MiB.")
        if available is None:
            available = {tool["name"] for tool in list_tools("higgsfield")}
        def operation(name):
            return next((key for key in (name, "higgsfield_" + name) if key in available), None)
        upload, confirm = operation("media_upload"), operation("media_confirm")
        if not upload or not confirm:
            raise RuntimeError("This Higgsfield connection does not advertise local reference upload. No generation was submitted.")
        def create_slot():
            slot = mcp_result_data(call_tool("higgsfield", upload, {
                "filename": "reference-" + str(index) + "." + match[1].split("/")[1], "content_type": match[1], "method": "upload_url"
            }, timeout=REFERENCE_UPLOAD_TIMEOUT))
            entries = slot.get("uploads") or []
            if not entries or slot.get("error"):
                raise RuntimeError("Higgsfield did not provide a reference upload slot.")
            return entries[0].get("upload_url", ""), entries[0].get("media_id", "")
        def register(media_id):
            confirmed = mcp_result_data(call_tool("higgsfield", confirm, {"media_id": media_id, "type": "image"}, timeout=REFERENCE_UPLOAD_TIMEOUT))
            if confirmed.get("error") or not any(item.get("media_id") == media_id and not item.get('error') and str(item.get('status', '')).lower() not in {'failed','error','rejected','canceled','cancelled'} for item in confirmed.get("results", [])):
                raise RuntimeError("Higgsfield did not confirm the uploaded reference.")
            return media_id
        media["value"] = upload_reference_bytes('higgsfield', content, match[1], index, len(medias), create_slot, register, on_progress)
    return arguments


def prepare_magnific_references(arguments: dict[str, Any], on_progress=None) -> dict[str, Any]:
    arguments = json.loads(json.dumps(arguments))
    references = arguments.get("references", [])
    for index, reference in enumerate(references, 1):
        value = reference.get("identifier", "")
        if reference.get("type") != "image" or not isinstance(value, str):
            continue
        if value.startswith("https://"):
            reference_upload_progress(on_progress, 'magnific', index, len(references), 'uploading_reference')
            try:
                uploaded = mcp_result_data(call_tool("magnific", "creations_upload_image", {"url": value}, timeout=REFERENCE_UPLOAD_TIMEOUT))
            except Exception as error:
                from virtual_humans.backend.vh2_image_adapters import safe_error_detail
                raise RuntimeError('Magnific reference '+str(index)+' of '+str(len(references))+' upload failed while importing its URL: '+safe_error_detail(error)+'. No image generation was submitted.') from None
        elif value.startswith("data:"):
            match = re.fullmatch(r"data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)", value)
            if not match:
                raise ValueError("Magnific references must be PNG, JPEG or WebP images.")
            content = base64.b64decode(match[2], validate=True)
            if not content or len(content) > 25 * 1024 * 1024:
                raise ValueError("Magnific references must be between 1 byte and 25 MiB.")
            def create_slot():
                slot = mcp_result_data(call_tool("magnific", "creations_request_upload", {"mimeType": match[1]}, timeout=REFERENCE_UPLOAD_TIMEOUT))
                if slot.get("error"):
                    raise RuntimeError("Magnific did not return a reference upload slot.")
                if slot.get("uploads"):
                    slot = slot["uploads"][0]
                return slot.get("proxyUploadUrl", ""), slot.get("path", "")
            def register(path):
                uploaded = mcp_result_data(call_tool("magnific", "creations_finalize_upload", {"path": path, "visible": False}, timeout=REFERENCE_UPLOAD_TIMEOUT))
                if not uploaded.get('identifier') or uploaded.get('error') or uploaded.get('errorCount'):
                    raise RuntimeError('Magnific did not register the uploaded reference.')
                return uploaded
            uploaded = upload_reference_bytes('magnific', content, match[1], index, len(references), create_slot, register, on_progress)
        else:
            continue  # Already a provider creation identifier.
        identifier = uploaded.get("identifier")
        if not identifier or uploaded.get("error") or uploaded.get("errorCount"):
            raise RuntimeError("Magnific did not finalize the reference; generation was not submitted.")
        reference["identifier"] = identifier
    return arguments


def magnific_creation_fields(result: dict[str, Any]) -> dict[str, Any]:
    data = mcp_result_data(result)
    if isinstance(data.get("creation"), dict):
        return data["creation"]
    if data.get("url") or data.get("status") or data.get("error"):
        return data
    # creations_get can return the same lean text format as the model catalog.
    fields = {}
    for item in result.get("content", []):
        if item.get("type") != "text":
            continue
        for line in item.get("text", "").splitlines():
            match = re.fullmatch(r'\s*(url|status|identifier): (.+)', line)
            if match:
                try:
                    fields[match[1]] = json.loads(match[2])
                except ValueError:
                    fields[match[1]] = match[2]
    return fields


def wait_magnific_image(result: dict[str, Any]) -> dict[str, Any]:
    data = mcp_result_data(result)
    if data.get("error"):
        raise RejectedOutput(str(data["error"]))
    creations = data.get("creations") or ([data["creation"]] if data.get("creation") else [])
    identifiers = [item["identifier"] for item in creations if isinstance(item, dict) and item.get("identifier")]
    if not identifiers:
        raise RuntimeError("Magnific returned no creation identifier. Check the provider before retrying.")
    # The VH photo slot displays one image. Keep all submitted IDs in errors.
    deadline = time.monotonic() + 270
    while time.monotonic() < deadline:
        creation = magnific_creation_fields(call_tool("magnific", "creations_get", {"creationIdentifier": identifiers[0]}))
        status = str(creation.get("status", "")).lower()
        if creation.get("error") or status in {"failed", "error", "cancelled", "canceled", "rejected"}:
            detail = creation.get("error") or status
            raise RejectedOutput(f"Magnific creation {identifiers[0]} failed: {detail}")
        url = creation.get("url")
        if isinstance(url, str) and url.startswith("https://") and status not in {"pending", "queued", "processing", "in_progress", "generating"}:
            return {"url": url}
        time.sleep(2)
    raise RuntimeError("Magnific generation is still pending: " + ", ".join(identifiers) + ". Check the provider before resubmitting.")


def wait_higgsfield_image(result: dict[str, Any]) -> dict[str, Any]:
    def reject_failed_jobs(data):
        jobs = data.get("results") or data.get("jobs") or []
        failed = {"failed", "error", "canceled", "cancelled", "rejected", "nsfw", "ip_detected"}
        if jobs and all(isinstance(job, dict) and str(job.get("status", "")).lower() in failed for job in jobs):
            details = "; ".join(str(job.get("error") or job.get("message") or job["status"]) for job in jobs[:3])
            raise RejectedOutput("Higgsfield image failed: " + details)

    data = mcp_result_data(result)
    if data.get("error") or data.get("unlim_choice"):
        raise RejectedOutput(str(data.get("error") or data["unlim_choice"].get("message") or "Choose a billing balance in the tool settings."))
    reject_failed_jobs(data)
    jobs = data.get("results") or []
    pending = [job for job in jobs if isinstance(job, dict) and job.get("id") and job.get("status") not in {"completed", "failed", "canceled", "nsfw", "ip_detected"}]
    if not pending:
        return data
    names = {tool["name"] for tool in list_tools("higgsfield")}
    waiter = next((name for name in ("jobs_wait", "higgsfield_jobs_wait") if name in names), None)
    if not waiter:
        raise RuntimeError("Generation was submitted but is still pending. This connection has no supported job-status tool; do not resubmit blindly.")
    for _ in range(18):
        data = mcp_result_data(call_tool("higgsfield", waiter, {
            "jobs": [{"index": index, "job_id": job["id"]} for index, job in enumerate(pending[:8])], "timeout_seconds": 15
        }))
        if data.get("error"):
            raise RejectedOutput(str(data["error"]))
        if data.get("all_terminal"):
            reject_failed_jobs(data)
            return data
        time.sleep(min(2, max(0.25, float(data.get("poll_after_seconds") or 1))))
    raise RuntimeError("Generation is still pending at Higgsfield. Check the provider before resubmitting.")


def walk_values(value: Any):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from walk_values(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk_values(child)


def result_image(result: dict[str, Any]) -> tuple[str, str]:
    download_candidates: list[str] = []
    result = mcp_result_data(result)
    for item in mcp_generated_values(result):
        item_type = str(item.get("type", "")).lower()
        data = item.get("data")
        mime = str(item.get("mimeType") or item.get("mime_type") or "")
        if item_type == "image" and isinstance(data, str) and data:
            return f"data:{mime or 'image/png'};base64,{data}", "embedded"
        for key in ("rawUrl", "result_url", "url", "uri", "image_url", "imageUrl", "download_url", "downloadUrl"):
            candidate = item.get(key)
            if isinstance(candidate, str) and re.match(r"^https?://", candidate):
                download_candidates.append(candidate)
        text = item.get("text")
        if isinstance(text, str):
            data_match = re.search(r"data:image/[^;\s]+;base64,[A-Za-z0-9+/=\s]+", text)
            if data_match:
                return re.sub(r"\s+", "", data_match.group(0)), "embedded-text"
            download_candidates.extend(
                match.rstrip(".,]") for match in re.findall(r"https?://[^\s<>()\"']+", text)
            )
    errors: list[str] = []
    for candidate in dict.fromkeys(download_candidates):
        try:
            return download_image(candidate), candidate
        except RuntimeError as error:
            errors.append(str(error))
    if errors:
        raise RuntimeError(
            "The MCP tool returned links, but none were downloadable images. "
            + errors[-1]
        )
    raise RuntimeError("The MCP tool completed without returning an image or downloadable image URL.")


def download_image(url: str) -> str:
    status, headers, data = http_request(url, headers={
        "Accept": "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.2",
        "User-Agent": "Mozilla/5.0 HordeStudio/12.0",
    }, timeout=120)
    if not 200 <= status < 300:
        raise RuntimeError(f"Could not download the generated image ({status}).")
    content_type = next((value for key, value in headers.items() if key.lower() == "content-type"), "")
    mime = content_type.split(";")[0].strip()
    if not mime.startswith("image/"):
        guessed = mimetypes.guess_type(urllib.parse.urlparse(url).path)[0]
        if not guessed or not guessed.startswith("image/"):
            raise RuntimeError(f"The returned URL was not an image (content type: {mime or 'unknown'}).")
        mime = guessed
    return f"data:{mime};base64,{base64.b64encode(data).decode()}"


def safe_remote_image_url(value: Any) -> str:
    """Validate browser-inaccessible provider media before proxying it.

    This endpoint is deliberately narrower than a general URL fetcher. It only
    accepts HTTPS assets from providers Horde Studio already talks to and
    refuses credentials, fragments, localhost and private/reserved addresses.
    """
    url = str(value or "").strip()
    parsed = urllib.parse.urlparse(url)
    hostname = (parsed.hostname or "").lower().rstrip(".")
    trusted_suffixes = ("gptproto.com", "openrouter.ai")
    if parsed.scheme != "https" or not hostname or parsed.username or parsed.password:
        raise ValueError("Generated image URLs must be credential-free HTTPS URLs.")
    if not any(hostname == suffix or hostname.endswith("." + suffix) for suffix in trusted_suffixes):
        raise ValueError("That generated image host is not on Horde Studio's provider allowlist.")
    try:
        addresses = {entry[4][0] for entry in socket.getaddrinfo(hostname, 443, type=socket.SOCK_STREAM)}
    except OSError as error:
        raise ValueError("The generated image host could not be resolved.") from error
    if not addresses or any(not ipaddress.ip_address(address).is_global for address in addresses):
        raise ValueError("Generated image URLs may not resolve to a private or reserved address.")
    return url


def safe_fal_url(value: Any, *, media: bool = False) -> str:
    """Allow only credential-free HTTPS URLs owned by fal.

    Queue URLs and generated-media URLs come back in provider responses, so
    every redirect target is validated before the bridge follows it. This keeps
    the Video Adventures endpoint from becoming a general-purpose URL fetcher.
    """
    url = str(value or "").strip()
    parsed = urllib.parse.urlparse(url)
    hostname = (parsed.hostname or "").lower().rstrip(".")
    allowed = ("fal.media",) if media else ("fal.run", "fal.ai")
    if parsed.scheme != "https" or not hostname or parsed.username or parsed.password or parsed.fragment:
        raise ValueError("Fal URLs must be credential-free HTTPS URLs.")
    if not any(hostname == suffix or hostname.endswith("." + suffix) for suffix in allowed):
        raise ValueError("The Fal response referenced an unexpected host.")
    try:
        addresses = {entry[4][0] for entry in socket.getaddrinfo(hostname, 443, type=socket.SOCK_STREAM)}
    except OSError as error:
        raise ValueError("The Fal host could not be resolved.") from error
    if not addresses or any(not ipaddress.ip_address(address).is_global for address in addresses):
        raise ValueError("Fal URLs may not resolve to a private or reserved address.")
    return url


def fal_key(value: Any) -> str:
    key = str(value or os.environ.get("FAL_KEY") or "").strip()
    if not key:
        raise ValueError("Add a Fal API key in Horde Studio Settings first.")
    if len(key) > 1000 or any(char in key for char in "\r\n"):
        raise ValueError("The Fal API key is invalid.")
    return key


class FalRequestError(RuntimeError):
    def __init__(self, message: str, *, status: int = 0, error_type: str = "", fields: Any = None):
        super().__init__(message)
        self.status = status
        self.error_type = error_type
        self.fields = fields or []


def fal_json_request(url: str, key: str, *, method: str = "GET", payload: Any = None,
                     timeout: int = 120) -> dict[str, Any]:
    safe_fal_url(url)
    status, _, data = json_request(url, method=method, headers={
        "Authorization": f"Key {key}",
        "User-Agent": "HordeStudio/17.0 VideoAdventures/1",
    }, payload=payload, timeout=timeout)
    if not 200 <= status < 300:
        if isinstance(data, dict):
            detail = data.get("detail") or data.get("error") or data.get("message") or data.get("raw")
        else:
            detail = data
        typed = detail if isinstance(detail, list) else []
        error_types = [str(item.get("type") or "") for item in typed if isinstance(item, dict)]
        fields = sorted({str(item.get("loc", [])[-1]) for item in typed
                         if isinstance(item, dict) and isinstance(item.get("loc"), list) and item.get("loc")})
        if "content_policy_violation" in error_types:
            labels = ", ".join(fields) if fields else "submitted content"
            raise FalRequestError(
                f"Fal's content checker rejected: {labels}. Horde can restage the scene safely, but cannot bypass the provider's filter.",
                status=status, error_type="content_policy_violation", fields=fields)
        safe_detail = str(detail or "unknown provider error")
        if len(safe_detail) > 1200:
            safe_detail = safe_detail[:1200] + "…"
        raise FalRequestError(f"Fal request failed ({status}): {safe_detail}", status=status,
                              error_type=error_types[0] if error_types else "", fields=fields)
    if not isinstance(data, dict):
        raise RuntimeError("Fal returned an invalid JSON response.")
    return data


FAL_IMAGE_MODELS = {
    "fal-ai/flux/schnell",
    "fal-ai/flux/dev",
    "fal-ai/flux/dev/image-to-image",
    "fal-ai/wan-25-preview/image-to-image",
    "fal-ai/nano-banana-2/edit",
}


def generate_fal_image(body: dict[str, Any]) -> dict[str, Any]:
    """Generate a portable image through a small curated Fal model surface."""
    key = fal_key(body.get("apiKey"))
    prompt = str(body.get("prompt") or "").strip()
    if not prompt:
        raise ValueError("An image prompt is required.")
    if len(prompt) > 12000:
        raise ValueError("The image prompt exceeds the 12,000 character limit.")
    requested_model = str(body.get("model") or "fal-ai/flux/schnell").strip()
    if requested_model not in FAL_IMAGE_MODELS:
        raise ValueError("That Fal image model is not supported by this Horde Studio build.")
    image_url = str(body.get("imageDataUrl") or "").strip()
    image_urls = body.get("imageDataUrls") if isinstance(body.get("imageDataUrls"), list) else []
    image_urls = [str(value or "").strip() for value in image_urls[:14] if str(value or "").strip()]
    if image_url and not image_urls:
        image_urls = [image_url]
    if sum(len(value) for value in image_urls) > 24 * 1024 * 1024:
        raise ValueError("The combined image references exceed the 24 MB request limit.")
    for value in image_urls:
        if not re.match(r"^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$", value, re.I):
            raise ValueError("Each image reference must be a JPEG, PNG or WebP data URL.")
    if image_url:
        if not re.match(r"^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$", image_url, re.I):
            raise ValueError("The image reference must be a JPEG, PNG or WebP data URL.")
        if len(image_url) > 12 * 1024 * 1024:
            raise ValueError("The image reference exceeds the 12 MB safety limit.")
    model = requested_model
    if image_url and model in {"fal-ai/flux/schnell", "fal-ai/flux/dev"}:
        model = "fal-ai/flux/dev/image-to-image"
    if not image_url and model.endswith("/image-to-image"):
        model = "fal-ai/flux/schnell"
    aspect = str(body.get("aspectRatio") or "1:1")
    image_size = {
        "16:9": "landscape_16_9", "4:3": "landscape_4_3", "9:16": "portrait_16_9",
        "3:4": "portrait_4_3", "1:1": "square_hd",
    }.get(aspect, "square_hd")
    payload: dict[str, Any] = {
        "prompt": prompt, "num_images": 1, "output_format": "jpeg",
        "enable_safety_checker": body.get("enableSafetyChecker") is not False,
    }
    if model == "fal-ai/nano-banana-2/edit":
        if not image_urls:
            raise ValueError("Nano Banana reference composition requires at least one image.")
        payload = {
            "prompt": prompt, "image_urls": image_urls, "aspect_ratio": aspect,
            "resolution": "1K", "num_images": 1, "output_format": "jpeg",
            "safety_tolerance": "4" if body.get("enableSafetyChecker") is not False else "6",
        }
    elif model == "fal-ai/wan-25-preview/image-to-image":
        payload["image_urls"] = [image_url]
        payload["aspect_ratio"] = aspect if aspect in {"16:9", "9:16", "1:1"} else "auto"
    else:
        payload["image_size"] = image_size
        if image_url:
            payload["image_url"] = image_url
            payload["strength"] = float(body.get("strength") or 0.35)
    result = fal_json_request(f"https://fal.run/{model}", key, method="POST", payload=payload, timeout=180)
    images = result.get("images") if isinstance(result.get("images"), list) else []
    first = images[0] if images and isinstance(images[0], dict) else {}
    single_image = result.get("image") if isinstance(result.get("image"), dict) else {}
    output_url = str(first.get("url") or single_image.get("url") or "")
    if not output_url:
        raise RuntimeError("Fal completed the request without an image URL.")
    safe_fal_url(output_url, media=True)
    return {"ok": True, "provider": "fal", "model": model, "image": download_image(output_url)}


def download_fal_video(url: str, media_id: str) -> tuple[Path, int]:
    safe_fal_url(url, media=True)
    VIDEO_WORLD_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    target = VIDEO_WORLD_MEDIA_DIR / f"{media_id}.mp4"
    temporary = VIDEO_WORLD_MEDIA_DIR / f"{media_id}.partial"
    request = urllib.request.Request(url, headers={
        "Accept": "video/mp4,video/*;q=0.9,*/*;q=0.1",
        "User-Agent": "Mozilla/5.0 HordeStudio/17.0",
    })
    total = 0
    try:
        with bridge_urlopen(request, timeout=180) as response, temporary.open("wb") as output:
            safe_fal_url(response.geturl(), media=True)
            content_type = str(response.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            if content_type and not content_type.startswith("video/") and content_type != "application/octet-stream":
                raise RuntimeError(f"Fal returned a non-video asset ({content_type}).")
            declared = int(response.headers.get("Content-Length") or 0)
            if declared > MAX_VIDEO_BYTES:
                raise RuntimeError("Generated video exceeds Horde Studio's 160 MB safety limit.")
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_VIDEO_BYTES:
                    raise RuntimeError("Generated video exceeds Horde Studio's 160 MB safety limit.")
                output.write(chunk)
        if total < 1024:
            raise RuntimeError("Fal returned an empty or incomplete video.")
        temporary.replace(target)
        return target, total
    finally:
        if temporary.exists():
            try:
                temporary.unlink()
            except OSError:
                pass


FAL_VIDEO_RENDERERS = {
    "minimax/h3-max",
    "alibaba/wan-3.0",
    "alibaba/wan-3.0-prime",
    "fal-ai/ltx-2.3/fast",
}


def _fal_video_request(model: str, body: dict[str, Any], prompt: str, image_url: str,
                       reference_image_urls: list[str],
                       duration: int, resolution: str, aspect_ratio: str,
                       seed: int) -> tuple[str, dict[str, Any], int, str]:
    """Translate Horde's stable video contract to one documented Fal model schema."""
    if reference_image_urls and model not in {"minimax/h3-max", "alibaba/wan-3.0"}:
        raise ValueError("This renderer cannot accept multiple reference assets; choose a reference-to-video model.")
    if len(reference_image_urls) > (12 if model == "minimax/h3-max" else 10):
        raise ValueError("Too many reference images for this video model.")
    if model == "minimax/h3-max":
        if reference_image_urls:
            endpoint = f"{model}/reference-to-video"
            h3_resolution = "768P" if resolution in {"768P", "1080P"} else "480P"
            payload = {
                "prompt": prompt, "reference_image_urls": reference_image_urls,
                "duration": duration, "resolution": h3_resolution,
                "aspect_ratio": aspect_ratio, "seed": seed,
                "enable_safety_checker": body.get("enableSafetyChecker") is not False,
                "prompt_expansion_mode": "disabled",
            }
            return endpoint, payload, duration, h3_resolution
        endpoint = f"{model}/{'image-to-video' if image_url else 'text-to-video'}"
        h3_resolution = "768P" if resolution in {"768P", "1080P"} else "480P"
        payload: dict[str, Any] = {
            "prompt": prompt, "duration": duration, "resolution": h3_resolution, "seed": seed,
            "enable_safety_checker": body.get("enableSafetyChecker") is not False,
            "prompt_expansion_mode": "disabled" if image_url else "balanced",
        }
        if image_url:
            payload["image_url"] = image_url
        else:
            payload["aspect_ratio"] = aspect_ratio
        return endpoint, payload, duration, h3_resolution

    if model == "alibaba/wan-3.0" and reference_image_urls:
        endpoint = f"{model}/reference-to-video"
        wan_resolution = "1080p" if resolution == "1080P" else "720p" if resolution == "768P" else "480p"
        payload = {
            "prompt": prompt, "reference_image_urls": reference_image_urls,
            "duration": duration, "resolution": wan_resolution, "aspect_ratio": aspect_ratio,
            "audio": True, "enable_thinking": False, "enable_prompt_expansion": False,
            "enable_safety_checker": body.get("enableSafetyChecker") is not False, "seed": seed,
        }
        return endpoint, payload, duration, wan_resolution

    if model.startswith("alibaba/wan-3.0"):
        endpoint = f"{model}/{'image-to-video' if image_url else 'text-to-video'}"
        wan_resolution = "1080p" if resolution == "1080P" else "720p" if resolution == "768P" else "480p"
        wan_aspect = aspect_ratio if aspect_ratio in {"16:9", "9:16"} else "adaptive"
        payload = {
            "prompt": prompt, "duration": duration, "resolution": wan_resolution,
            "aspect_ratio": "adaptive" if image_url else wan_aspect,
            "audio": True, "enable_thinking": False, "enable_prompt_expansion": False,
            "enable_safety_checker": body.get("enableSafetyChecker") is not False,
            "seed": seed,
        }
        if image_url:
            payload["start_image_url"] = image_url
        return endpoint, payload, duration, wan_resolution

    if model == "fal-ai/ltx-2.3/fast":
        endpoint = f"fal-ai/ltx-2.3/{'image-to-video' if image_url else 'text-to-video'}/fast"
        supported_durations = (6, 8, 10, 12, 14, 16, 18, 20)
        ltx_duration = min(supported_durations, key=lambda value: abs(value - duration))
        payload = {
            "prompt": prompt, "duration": str(ltx_duration), "resolution": "1080p",
            "aspect_ratio": "auto" if image_url else (aspect_ratio if aspect_ratio in {"16:9", "9:16"} else "16:9"),
            "fps": "25", "generate_audio": True,
        }
        if image_url:
            payload["image_url"] = image_url
        return endpoint, payload, ltx_duration, "1080p"
    raise ValueError("That Fal video renderer is not supported by this Horde Studio build.")


def generate_fal_video(body: dict[str, Any], on_model: Any = None) -> dict[str, Any]:
    """Generate one shot with an ordered, model-aware Fal fallback chain."""
    key = fal_key(body.get("apiKey"))
    prompt = str(body.get("prompt") or "").strip()
    if not prompt:
        raise ValueError("A shot prompt is required.")
    if len(prompt) > 12000:
        raise ValueError("The shot prompt exceeds the 12,000 character limit.")
    duration = int(body.get("duration") or 5)
    if duration < 5 or duration > 15:
        raise ValueError("Video duration must be between 5 and 15 seconds.")
    resolution = str(body.get("resolution") or "480P").upper()
    if resolution not in {"480P", "768P", "1080P"}:
        raise ValueError("Video resolution must be 480P, 768P or 1080P.")
    aspect_ratio = str(body.get("aspectRatio") or "16:9")
    if aspect_ratio not in {"21:9", "16:9", "4:3", "1:1", "3:4", "9:16"}:
        raise ValueError("Unsupported Video Adventure aspect ratio.")
    seed = int(body.get("seed") or secrets.randbelow(2_000_000_000))
    image_url = str(body.get("imageDataUrl") or "").strip()
    if image_url:
        if not re.match(r"^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$", image_url, re.I):
            raise ValueError("The continuity frame must be a JPEG, PNG or WebP data URL.")
        if len(image_url) > 12 * 1024 * 1024:
            raise ValueError("The continuity frame exceeds the 12 MB safety limit.")
    reference_image_urls = body.get("referenceImageDataUrls") if isinstance(body.get("referenceImageDataUrls"), list) else []
    reference_image_urls = [str(value or "").strip() for value in reference_image_urls if str(value or "").strip()]
    if sum(len(value) for value in reference_image_urls) > 24 * 1024 * 1024:
        raise ValueError("The combined video references exceed the 24 MB request limit.")
    for value in reference_image_urls:
        if not re.match(r"^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$", value, re.I):
            raise ValueError("Each video reference must be a JPEG, PNG or WebP data URL.")

    requested_models = body.get("models") if isinstance(body.get("models"), list) else []
    models = []
    for raw in requested_models[:4] or [body.get("model") or "minimax/h3-max"]:
        model = str(raw or "").strip()
        if model in FAL_VIDEO_RENDERERS and model not in models:
            models.append(model)
    if not models:
        raise ValueError("Choose at least one supported Fal video renderer.")
    latency_mode = str(body.get("latencyMode") or "queue").lower()
    attempts: list[dict[str, str]] = []
    last_error: Any = None
    result: dict[str, Any] = {}
    request_id = ""
    endpoint = ""
    actual_duration = duration
    actual_resolution = resolution
    for model in models:
        if callable(on_model):
            on_model(model)
        try:
            endpoint, payload, actual_duration, actual_resolution = _fal_video_request(
                model, body, prompt, image_url, reference_image_urls, duration, resolution, aspect_ratio, seed)
            if latency_mode != "queue":
                result = fal_json_request(f"https://fal.run/{endpoint}", key,
                                          method="POST", payload=payload, timeout=240)
                request_id = str(result.get("request_id") or result.get("requestId") or "")
            else:
                submitted = fal_json_request(f"https://queue.fal.run/{endpoint}", key,
                                             method="POST", payload=payload, timeout=60)
                request_id = str(submitted.get("request_id") or submitted.get("requestId") or "")
                status_url = submitted.get("status_url") or submitted.get("statusUrl")
                response_url = submitted.get("response_url") or submitted.get("responseUrl")
                if not request_id or not status_url:
                    raise RuntimeError("Fal did not return a queue request ID and status URL.")
                deadline = time.monotonic() + 360
                while time.monotonic() < deadline:
                    status_data = fal_json_request(str(status_url), key, timeout=45)
                    status_name = str(status_data.get("status") or "").upper()
                    if status_name == "COMPLETED":
                        response_url = status_data.get("response_url") or status_data.get("responseUrl") or response_url
                        break
                    if status_name in {"FAILED", "CANCELLED", "CANCELED"}:
                        detail = status_data.get("error") or status_data.get("detail") or status_name.lower()
                        raise RuntimeError(f"Fal video generation {status_name.lower()}: {detail}")
                    time.sleep(0.5)
                else:
                    raise RuntimeError("Fal video generation timed out after six minutes.")
                if not response_url:
                    raise RuntimeError("Fal completed the shot without a result URL.")
                result = fal_json_request(str(response_url), key, timeout=60)
            video = result.get("video") if isinstance(result.get("video"), dict) else {}
            if not str(video.get("url") or ""):
                raise RuntimeError("Fal completed the request without a video URL.")
            attempts.append({"model": model, "status": "completed"})
            break
        except Exception as error:
            last_error = error
            attempts.append({"model": model, "status": "failed", "error": str(error)[:300]})
            continue
    else:
        if isinstance(last_error, FalRequestError):
            raise FalRequestError(
                "All configured Fal renderers failed. " + " | ".join(
                    f"{attempt['model']}: {attempt.get('error', 'failed')}" for attempt in attempts),
                status=last_error.status, error_type=last_error.error_type, fields=last_error.fields)
        raise RuntimeError("All configured Fal renderers failed. " + " | ".join(
            f"{attempt['model']}: {attempt.get('error', 'failed')}" for attempt in attempts)) from last_error
    video = result.get("video") if isinstance(result.get("video"), dict) else {}
    video_url = str(video.get("url") or "")
    if not video_url:
        raise RuntimeError("Fal completed the request without a video URL.")
    media_id = secrets.token_hex(16)
    _, size = download_fal_video(video_url, media_id)
    timings = result.get("timings") if isinstance(result.get("timings"), dict) else {}
    return {
        "ok": True,
        "provider": "fal",
        "model": endpoint,
        "requestId": request_id,
        "mediaId": media_id,
        "mediaUrl": f"/video-world-media/{media_id}.mp4",
        "bytes": size,
        "duration": actual_duration,
        "resolution": actual_resolution,
        "seed": seed,
        "attempts": attempts,
        "expandedPrompt": str(result.get("expanded_prompt") or "")[:30000],
        "inferenceSeconds": float(timings.get("inference") or 0),
    }


def _fal_video_job_public(job: dict[str, Any]) -> dict[str, Any]:
    return {key: job.get(key) for key in ("jobId", "status", "createdAt", "updatedAt", "result", "error",
                                           "errorCode", "errorFields", "currentModel")}


def submit_fal_video_job(body: dict[str, Any]) -> dict[str, Any]:
    """Run Fal independently of the browser request so refreshes cannot orphan UI state."""
    fal_key(body.get("apiKey"))
    job_id = secrets.token_hex(16)
    now = int(time.time() * 1000)
    job = {"jobId": job_id, "status": "queued", "createdAt": now, "updatedAt": now,
           "result": None, "error": "", "errorCode": "", "errorFields": [], "currentModel": ""}
    with FAL_VIDEO_JOBS_LOCK:
        cutoff = now - (24 * 60 * 60 * 1000)
        for stale_id in [key for key, value in FAL_VIDEO_JOBS.items() if int(value.get("updatedAt") or 0) < cutoff]:
            FAL_VIDEO_JOBS.pop(stale_id, None)
        FAL_VIDEO_JOBS[job_id] = job

    def run() -> None:
        with FAL_VIDEO_JOBS_LOCK:
            if job["status"] == "cancelled":
                return
            job.update(status="running", updatedAt=int(time.time() * 1000))
        try:
            durable_body = dict(body)
            durable_body["latencyMode"] = "queue"
            def update_model(model: str) -> None:
                with FAL_VIDEO_JOBS_LOCK:
                    job.update(currentModel=model, updatedAt=int(time.time() * 1000))

            result = generate_fal_video(durable_body, on_model=update_model)
            with FAL_VIDEO_JOBS_LOCK:
                if job["status"] == "cancelled":
                    media_id = str(result.get("mediaId") or "")
                    if re.fullmatch(r"[a-f0-9]{32}", media_id):
                        try:
                            (VIDEO_WORLD_MEDIA_DIR / f"{media_id}.mp4").unlink(missing_ok=True)
                        except OSError:
                            pass
                    return
                job.update(status="completed", result=result, updatedAt=int(time.time() * 1000))
        except Exception as error:
            with FAL_VIDEO_JOBS_LOCK:
                if job["status"] != "cancelled":
                    job.update(status="failed", error=str(error),
                               errorCode=str(getattr(error, "error_type", "") or ""),
                               errorFields=list(getattr(error, "fields", []) or []),
                               updatedAt=int(time.time() * 1000))

    threading.Thread(target=run, name=f"fal-video-{job_id[:8]}", daemon=True).start()
    return _fal_video_job_public(job)


def get_fal_video_job(job_id: str) -> dict[str, Any]:
    with FAL_VIDEO_JOBS_LOCK:
        job = FAL_VIDEO_JOBS.get(job_id)
        if not job:
            raise KeyError("Video generation job was not found. The local bridge may have restarted.")
        return _fal_video_job_public(job)


def cancel_fal_video_job(job_id: str) -> dict[str, Any]:
    with FAL_VIDEO_JOBS_LOCK:
        job = FAL_VIDEO_JOBS.get(job_id)
        if not job:
            raise KeyError("Video generation job was not found.")
        if job["status"] in {"queued", "running"}:
            job.update(status="cancelled", updatedAt=int(time.time() * 1000),
                       error="Cancelled locally; upstream work already accepted by Fal may still finish and bill.")
        return _fal_video_job_public(job)


def test_fal_connection(body: dict[str, Any]) -> dict[str, Any]:
    """Verify a Fal API-scope key without starting a billable generation."""
    key = fal_key(body.get("apiKey"))
    data = fal_json_request("https://api.fal.ai/v1/models?limit=1", key, timeout=25)
    models = data.get("models") if isinstance(data.get("models"), list) else data.get("data")
    return {
        "ok": True,
        "provider": "fal",
        "modelsVisible": len(models) if isinstance(models, list) else 0,
    }


def delete_fal_videos(body: dict[str, Any]) -> dict[str, Any]:
    values = body.get("mediaIds") if isinstance(body.get("mediaIds"), list) else []
    removed = 0
    for raw in values[:5000]:
        media_id = str(raw or "")
        if not re.fullmatch(r"[a-f0-9]{32}", media_id):
            continue
        target = VIDEO_WORLD_MEDIA_DIR / f"{media_id}.mp4"
        try:
            target.unlink()
            removed += 1
        except FileNotFoundError:
            pass
    return {"ok": True, "removed": removed}


HOTAPI_VIDEO_RENDERERS = {
    "minimax-h3-spicy",
    "seedance-2.0-mini-spicy",
    "seedance-2.0-fast-spicy",
    "seedance-2.0-spicy",
    "seedance-2.5-spicy",
    "berry-1.0-spicy",
    "berry-1.0-turbo-spicy",
    "berry-1.0-pro-spicy",
    "berry-1.0-pro-turbo-spicy",
    "wan-2.7-spicy",
    "wan-2.2-spicy",
}

HOTAPI_REFERENCE_LIMITS = {model: (30 if model == "seedance-2.5-spicy" else 9 if model.startswith("seedance-") else 10) for model in HOTAPI_VIDEO_RENDERERS if model.startswith(("seedance-", "berry-"))}


def safe_hotapi_url(value: Any, *, api: bool = False) -> str:
    """Validate HotAPI control URLs and provider-returned public media URLs."""
    url = str(value or "").strip()
    parsed = urllib.parse.urlparse(url)
    hostname = (parsed.hostname or "").lower().rstrip(".")
    if parsed.scheme != "https" or not hostname or parsed.username or parsed.password or parsed.fragment:
        raise ValueError("HotAPI URLs must be credential-free HTTPS URLs.")
    if api and hostname != "api.hotapi.ai":
        raise ValueError("HotAPI requests must use api.hotapi.ai.")
    try:
        addresses = {entry[4][0] for entry in socket.getaddrinfo(hostname, 443, type=socket.SOCK_STREAM)}
    except OSError as error:
        raise ValueError("The HotAPI host could not be resolved.") from error
    if not addresses or any(not ipaddress.ip_address(address).is_global for address in addresses):
        raise ValueError("HotAPI URLs may not resolve to a private or reserved address.")
    return url


def hotapi_key(value: Any) -> str:
    key = str(value or os.environ.get("HOTAPI_KEY") or "").strip()
    if not key:
        raise ValueError("Add a HotAPI key in Horde Studio Settings first.")
    if len(key) > 1000 or any(char in key for char in "\r\n"):
        raise ValueError("The HotAPI key is invalid.")
    return key


def hotapi_json_request(url: str, key: str, *, method: str = "GET", payload: Any = None,
                        timeout: int = 120) -> dict[str, Any]:
    safe_hotapi_url(url, api=True)
    status, _, data = json_request(url, method=method, headers={
        "Authorization": f"Bearer {key}",
        "User-Agent": "HordeStudio/17.0 VideoAdventures/2",
    }, payload=payload, timeout=timeout)
    if not 200 <= status < 300:
        detail = data.get("error") or data.get("message") or data.get("raw") if isinstance(data, dict) else data
        if isinstance(detail, dict):
            detail = detail.get("message") or detail.get("code") or detail
        safe_detail = str(detail or "unknown provider error")[:1200]
        raise RuntimeError(f"HotAPI request failed ({status}): {safe_detail}")
    if not isinstance(data, dict):
        raise RuntimeError("HotAPI returned an invalid JSON response.")
    return data


def hotapi_upload_image(data_url: str, key: str) -> str:
    match = re.fullmatch(r"data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)", data_url, re.I)
    if not match:
        raise ValueError("The HotAPI continuity frame must be a JPEG, PNG or WebP data URL.")
    raw = base64.b64decode(match.group(2), validate=True)
    if len(raw) > 10 * 1024 * 1024:
        raise ValueError("The HotAPI continuity frame exceeds the 10 MB upload limit.")
    subtype = match.group(1).lower()
    extension = "jpg" if subtype == "jpeg" else subtype
    boundary = "----HordeStudio" + secrets.token_hex(16)
    prefix = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"continuity.{extension}\"\r\n"
              f"Content-Type: image/{subtype}\r\n\r\n").encode()
    body = prefix + raw + f"\r\n--{boundary}--\r\n".encode()
    status, _, response = http_request("https://api.hotapi.ai/v1/uploads", method="POST", headers={
        "Authorization": f"Bearer {key}",
        "Content-Type": f"multipart/form-data; boundary={boundary}",
        "Accept": "application/json",
        "User-Agent": "HordeStudio/17.0 VideoAdventures/2",
    }, body=body, timeout=90)
    try:
        data = json.loads(response.decode("utf-8")) if response else {}
    except (UnicodeDecodeError, ValueError):
        data = {}
    if not 200 <= status < 300:
        raise RuntimeError(f"HotAPI image upload failed ({status}): {str(data.get('error') or data.get('message') or 'unknown error')[:800]}")
    url = str(data.get("url") or "")
    safe_hotapi_url(url)
    return url


def hotapi_output_video_url(output: Any) -> str:
    """Accept documented and model-specific HotAPI output envelopes."""
    preferred = ("video_url", "videoUrl", "url", "mp4_url", "mp4Url")
    if isinstance(output, dict):
        for key in preferred:
            value = output.get(key)
            if isinstance(value, str) and value.startswith("https://"):
                return value
            if isinstance(value, dict):
                nested = hotapi_output_video_url(value)
                if nested:
                    return nested
        for value in output.values():
            nested = hotapi_output_video_url(value)
            if nested:
                return nested
    elif isinstance(output, list):
        for value in output:
            nested = hotapi_output_video_url(value)
            if nested:
                return nested
    return ""


def download_hotapi_video(url: str, media_id: str) -> tuple[Path, int]:
    safe_hotapi_url(url)
    VIDEO_WORLD_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    target = VIDEO_WORLD_MEDIA_DIR / f"{media_id}.mp4"
    temporary = VIDEO_WORLD_MEDIA_DIR / f"{media_id}.partial"
    request = urllib.request.Request(url, headers={
        "Accept": "video/mp4,video/*;q=0.9,*/*;q=0.1",
        "User-Agent": "Mozilla/5.0 HordeStudio/17.0",
    })
    total = 0
    try:
        with bridge_urlopen(request, timeout=240) as response, temporary.open("wb") as output:
            safe_hotapi_url(response.geturl())
            content_type = str(response.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            if content_type and not content_type.startswith("video/") and content_type != "application/octet-stream":
                raise RuntimeError(f"HotAPI returned a non-video asset ({content_type}).")
            declared = int(response.headers.get("Content-Length") or 0)
            if declared > MAX_VIDEO_BYTES:
                raise RuntimeError("Generated video exceeds Horde Studio's 160 MB safety limit.")
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_VIDEO_BYTES:
                    raise RuntimeError("Generated video exceeds Horde Studio's 160 MB safety limit.")
                output.write(chunk)
        if total < 1024:
            raise RuntimeError("HotAPI returned an empty or incomplete video.")
        temporary.replace(target)
        return target, total
    finally:
        if temporary.exists():
            try:
                temporary.unlink()
            except OSError:
                pass


def _hotapi_video_request(model: str, prompt: str, image_url: str, duration: int,
                          resolution: str, aspect_ratio: str, seed: int,
                          uploaded_image_url: str = "", reference_image_urls: list[str] | None = None) -> tuple[str, dict[str, Any], int, str]:
    if model not in HOTAPI_VIDEO_RENDERERS:
        raise ValueError("Unsupported HotAPI video model.")
    refs = reference_image_urls or []
    if refs and (model not in HOTAPI_REFERENCE_LIMITS or len(refs)>HOTAPI_REFERENCE_LIMITS[model]):
        raise ValueError("This HotAPI model cannot accept that many references.")
    quality = {"480P":"480p", "768P":"720p", "720P":"720p", "1080P":"1080p", "2K":"2k", "4K":"4k"}.get(resolution, "480p")
    if model.startswith("wan-"):
        if not image_url:raise ValueError("Wan requires a starting image; this is an image-to-video model.")
        actual_duration = (5 if duration<=6 else 8) if model=='wan-2.2-spicy' else max(2,min(15,duration))
        quality = ("720p" if quality!='480p' else '480p') if model=='wan-2.2-spicy' else ('1080p' if quality=='1080p' else '720p')
        payload={"prompt":prompt,"image_url":image_url,"duration_seconds":actual_duration,"resolution":quality,"seed":seed}
        if model=='wan-2.7-spicy':payload['prompt_extend']=False
        return f"https://api.hotapi.ai/v1/{model}",payload,actual_duration,quality
    if model == "minimax-h3-spicy":
        quality='768p' if quality=='720p' else quality if quality in ('480p','1080p') else '1080p'
        payload={"prompt":prompt[:2000],"duration_seconds":max(5,min(15,duration)),"resolution":quality,"ratio":aspect_ratio if aspect_ratio in ('16:9','9:16','1:1') else '16:9',"seed":seed}
        if image_url:payload['image_url']=image_url
        return f"https://api.hotapi.ai/v1/{model}",payload,payload['duration_seconds'],quality
    berry=model.startswith('berry-');pro=berry and '-pro-' in model
    maximum=30 if berry or model=='seedance-2.5-spicy' else 15
    actual_duration=max(2 if berry else 4,min(maximum,duration))
    if pro:quality=quality if quality in ('1080p','2k','4k') else '1080p'
    elif berry or model=='seedance-2.0-spicy':quality=quality if quality in ('480p','720p','1080p') else '1080p'
    else:quality='480p' if quality=='480p' else '720p'
    mode='reference-to-video' if refs else 'image-to-video' if image_url else 'text-to-video'
    payload={"prompt":prompt[:12000],"duration_seconds":actual_duration,"resolution":quality,"generate_audio":True}
    if model!='seedance-2.5-spicy':payload['seed']=seed
    if refs:payload['reference_image_urls']=refs
    elif image_url:payload['image_url']=uploaded_image_url or image_url
    if berry:
        payload['ratio']=aspect_ratio if aspect_ratio in ('16:9','4:3','1:1','3:4','9:16') else 'adaptive'
        payload['prompt_extend']=False
    elif model=='seedance-2.5-spicy':payload['ratio']=aspect_ratio
    return f"https://api.hotapi.ai/v1/{model}/{mode}",payload,actual_duration,quality
    raise ValueError("That HotAPI spicy renderer is not supported by this Horde Studio build.")


def generate_hotapi_video(body: dict[str, Any], on_model: Any = None, on_task: Any = None,
                          is_cancelled: Any = None) -> dict[str, Any]:
    key = hotapi_key(body.get("apiKey"))
    prompt = str(body.get("prompt") or "").strip()
    if not prompt:
        raise ValueError("A spicy shot prompt is required.")
    duration = max(2, min(30, int(body.get("duration") or 5)))
    resolution = str(body.get("resolution") or "480P").upper()
    if resolution not in {"480P", "720P", "768P", "1080P", "2K", "4K"}:
        raise ValueError("Video resolution must be 480P, 768P or 1080P.")
    aspect_ratio = str(body.get("aspectRatio") or "16:9")
    if aspect_ratio not in {"21:9", "16:9", "4:3", "1:1", "3:4", "9:16"}:
        raise ValueError("Unsupported Video Adventure aspect ratio.")
    seed = int(body.get("seed") or secrets.randbelow(2_000_000_000))
    image_data_url = str(body.get("imageDataUrl") or "").strip()
    if image_data_url and (len(image_data_url) > 12 * 1024 * 1024 or not re.match(
            r"^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$", image_data_url, re.I)):
        raise ValueError("The HotAPI continuity frame is invalid or exceeds 12 MB.")
    models: list[str] = []
    requested = body.get("models") if isinstance(body.get("models"), list) else [body.get("model") or "minimax-h3-spicy"]
    for raw in requested[:4]:
        model = str(raw or "").strip()
        if model in HOTAPI_VIDEO_RENDERERS and model not in models:
            models.append(model)
    if not models:
        raise ValueError("This bridge does not support the selected HotAPI renderer: " + ", ".join(str(value)[:100] for value in requested[:4]) + ". Restart Horde Studio to load adapter updates, then select a model from Video & Clips.")
    references = body.get("referenceImageDataUrls", [])
    if not isinstance(references, list) or len(references) > 30 or any(not isinstance(value, str) or not re.fullmatch(r"data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+", value, re.I) for value in references):
        raise ValueError("HotAPI references must be up to thirty JPEG, PNG or WebP data URLs.")
    if sum(map(len, references)) > 24 * 1024 * 1024:
        raise ValueError("The combined video references exceed 24 MB.")
    if references and any(model not in HOTAPI_REFERENCE_LIMITS or len(references)>HOTAPI_REFERENCE_LIMITS[model] for model in models):
        raise ValueError("The selected HotAPI model cannot accept this reference count.")
    uploaded_image_url = ""
    uploaded_references = []
    attempts: list[dict[str, str]] = []
    last_error: Any = None
    for model in models:
        if callable(is_cancelled) and is_cancelled():
            raise RuntimeError("HotAPI generation was cancelled.")
        if callable(on_model):
            on_model(model)
        try:
            if image_data_url and model.startswith(("seedance-", "berry-")) and not uploaded_image_url:
                uploaded_image_url = hotapi_upload_image(image_data_url, key)
            if references and not uploaded_references:
                uploaded_references = [hotapi_upload_image(ref, key) for ref in references]
            endpoint, payload, actual_duration, actual_resolution = _hotapi_video_request(
                model, prompt, image_data_url, duration, resolution, aspect_ratio, seed, uploaded_image_url, uploaded_references)
            if "generate_audio" in payload:payload["generate_audio"] = body.get("generateAudio") is not False
            task = hotapi_json_request(endpoint, key, method="POST", payload=payload, timeout=90)
            task_id = str(task.get("id") or "")
            if not task_id:
                raise RuntimeError("HotAPI did not return a task ID.")
            if callable(on_task):
                on_task(task_id)
            deadline = time.monotonic() + 15 * 60
            while time.monotonic() < deadline:
                if callable(is_cancelled) and is_cancelled():
                    try:
                        hotapi_json_request(f"https://api.hotapi.ai/v1/tasks/{urllib.parse.quote(task_id)}", key,
                                            method="DELETE", timeout=30)
                    except Exception:
                        pass
                    raise RuntimeError("HotAPI generation was cancelled.")
                task = hotapi_json_request(f"https://api.hotapi.ai/v1/tasks/{urllib.parse.quote(task_id)}",
                                           key, timeout=45)
                status = str(task.get("status") or "").lower()
                if status == "succeeded":
                    break
                if status in {"failed", "cancelled"}:
                    error = task.get("error") if isinstance(task.get("error"), dict) else {}
                    raise RuntimeError(str(error.get("message") or error.get("code") or f"task {status}"))
                time.sleep(1.2)
            else:
                raise RuntimeError("HotAPI video generation timed out after fifteen minutes.")
            video_url = hotapi_output_video_url(task.get("output"))
            if not video_url:
                raise RuntimeError("HotAPI completed the request without a video URL.")
            media_id = secrets.token_hex(16)
            _, size = download_hotapi_video(video_url, media_id)
            attempts.append({"model": model, "status": "completed"})
            credits = int(task.get("actual_credits_cost") or task.get("estimated_credits_cost") or 0)
            return {
                "ok": True, "provider": "hotapi", "model": model, "requestId": task_id,
                "mediaId": media_id, "mediaUrl": f"/video-world-media/{media_id}.mp4",
                "bytes": size, "duration": actual_duration, "resolution": actual_resolution,
                "seed": seed, "attempts": attempts, "actualCost": credits / 1000,
                "inferenceSeconds": max(0, int(task.get("completed_at") or 0) - int(task.get("started_at") or 0)),
            }
        except Exception as error:
            last_error = error
            attempts.append({"model": model, "status": "failed", "error": str(error)[:300]})
    raise RuntimeError("All configured HotAPI spicy renderers failed. " + " | ".join(
        f"{attempt['model']}: {attempt.get('error', 'failed')}" for attempt in attempts)) from last_error


def _hotapi_video_job_public(job: dict[str, Any]) -> dict[str, Any]:
    return {key: job.get(key) for key in ("jobId", "status", "createdAt", "updatedAt", "result", "error",
                                           "currentModel", "remoteTaskId")}


def submit_hotapi_video_job(body: dict[str, Any]) -> dict[str, Any]:
    key = hotapi_key(body.get("apiKey"))
    job_id = secrets.token_hex(16)
    now = int(time.time() * 1000)
    job = {"jobId": job_id, "status": "queued", "createdAt": now, "updatedAt": now,
           "result": None, "error": "", "currentModel": "", "remoteTaskId": "", "_apiKey": key}
    with HOTAPI_VIDEO_JOBS_LOCK:
        cutoff = now - (24 * 60 * 60 * 1000)
        for stale_id in [key_id for key_id, value in HOTAPI_VIDEO_JOBS.items()
                         if int(value.get("updatedAt") or 0) < cutoff]:
            HOTAPI_VIDEO_JOBS.pop(stale_id, None)
        HOTAPI_VIDEO_JOBS[job_id] = job

    def cancelled() -> bool:
        with HOTAPI_VIDEO_JOBS_LOCK:
            return job["status"] == "cancelled"

    def run() -> None:
        with HOTAPI_VIDEO_JOBS_LOCK:
            if job["status"] == "cancelled":
                return
            job.update(status="running", updatedAt=int(time.time() * 1000))
        try:
            result = generate_hotapi_video(
                body,
                on_model=lambda model: _update_hotapi_job(job, currentModel=model),
                on_task=lambda task_id: _update_hotapi_job(job, remoteTaskId=task_id),
                is_cancelled=cancelled,
            )
            with HOTAPI_VIDEO_JOBS_LOCK:
                if job["status"] == "cancelled":
                    media_id = str(result.get("mediaId") or "")
                    if re.fullmatch(r"[a-f0-9]{32}", media_id):
                        (VIDEO_WORLD_MEDIA_DIR / f"{media_id}.mp4").unlink(missing_ok=True)
                    return
                job.update(status="completed", result=result, updatedAt=int(time.time() * 1000))
        except Exception as error:
            with HOTAPI_VIDEO_JOBS_LOCK:
                if job["status"] != "cancelled":
                    job.update(status="failed", error=str(error), updatedAt=int(time.time() * 1000))

    threading.Thread(target=run, name=f"hotapi-video-{job_id[:8]}", daemon=True).start()
    return _hotapi_video_job_public(job)


def _update_hotapi_job(job: dict[str, Any], **values: Any) -> None:
    with HOTAPI_VIDEO_JOBS_LOCK:
        job.update(**values, updatedAt=int(time.time() * 1000))


def get_hotapi_video_job(job_id: str) -> dict[str, Any]:
    with HOTAPI_VIDEO_JOBS_LOCK:
        job = HOTAPI_VIDEO_JOBS.get(job_id)
        if not job:
            raise KeyError("Spicy video job was not found. The local bridge may have restarted.")
        return _hotapi_video_job_public(job)


def cancel_hotapi_video_job(job_id: str) -> dict[str, Any]:
    remote_task_id = ""
    key = ""
    with HOTAPI_VIDEO_JOBS_LOCK:
        job = HOTAPI_VIDEO_JOBS.get(job_id)
        if not job:
            raise KeyError("Spicy video job was not found.")
        if job["status"] in {"queued", "running"}:
            remote_task_id = str(job.get("remoteTaskId") or "")
            key = str(job.get("_apiKey") or "")
            job.update(status="cancelled", updatedAt=int(time.time() * 1000),
                       error="Cancelled locally. HotAPI refunds only if upstream work has not started.")
        result = _hotapi_video_job_public(job)
    if remote_task_id and key:
        try:
            hotapi_json_request(f"https://api.hotapi.ai/v1/tasks/{urllib.parse.quote(remote_task_id)}",
                                key, method="DELETE", timeout=30)
        except Exception:
            pass
    return result


def test_hotapi_connection(body: dict[str, Any]) -> dict[str, Any]:
    key = hotapi_key(body.get("apiKey"))
    data = hotapi_json_request("https://api.hotapi.ai/v1/models?limit=100", key, timeout=25)
    models = data.get("data") if isinstance(data.get("data"), list) else data.get("models")
    return {"ok": True, "provider": "hotapi", "modelsVisible": len(models) if isinstance(models, list) else 0}


def loopback_base_url(value: Any, default_port: int) -> str:
    """Validate a user-configured image server on this device or its private LAN.

    The bridge deliberately refuses public hosts so these endpoints cannot turn it
    into a general-purpose server-side request proxy.  Private address literals
    are allowed because ComfyUI is commonly hosted on a second machine on the
    user's home network.
    """
    candidate = str(value or f"http://127.0.0.1:{default_port}").strip().rstrip("/")
    parsed = urllib.parse.urlparse(candidate)
    hostname = (parsed.hostname or "").lower().rstrip(".")
    if (
        parsed.scheme not in {"http", "https"}
        or not hostname
        or parsed.username
        or parsed.password
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError("Local image endpoints must be credential-free HTTP(S) URLs without a query or fragment.")
    if hostname != "localhost":
        try:
            address = ipaddress.ip_address(hostname)
        except ValueError as error:
            raise ValueError(
                "Local image endpoints must use localhost or a literal private LAN IP address."
            ) from error
        local_networks = (
            ipaddress.ip_network("10.0.0.0/8"),
            ipaddress.ip_network("172.16.0.0/12"),
            ipaddress.ip_network("192.168.0.0/16"),
            ipaddress.ip_network("127.0.0.0/8"),
            ipaddress.ip_network("fc00::/7"),
            ipaddress.ip_network("::1/128"),
        )
        if not any(address.version == network.version and address in network for network in local_networks):
            raise ValueError(
                "Local image endpoints must use localhost or a private LAN IP such as 192.168.x.x."
            )
        if address.is_unspecified or address.is_multicast:
            raise ValueError("Local image endpoints cannot use an unspecified or multicast address.")
    return candidate


def multipart_image(data_url: str, filename: str = "horde-reference.png", *, overwrite: bool = True, subfolder: str = "") -> tuple[bytes, str]:
    match = re.match(r"^data:([^;,]+);base64,([\s\S]+)$", str(data_url or ""), re.I)
    if not match:
        raise ValueError("ComfyUI references must be base64 data images.")
    image = base64.b64decode(match.group(2), validate=False)
    boundary = "----HordeStudio" + secrets.token_hex(12)
    parts = [
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{filename}\"\r\n"
        f"Content-Type: {match.group(1)}\r\n\r\n".encode() + image,
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"type\"\r\n\r\ninput".encode(),
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\n{'true' if overwrite else 'false'}".encode(),
        *([f"--{boundary}\r\nContent-Disposition: form-data; name=\"subfolder\"\r\n\r\n{subfolder}".encode()] if subfolder else []),
        f"--{boundary}--".encode(),
    ]
    return b"\r\n".join(parts) + b"\r\n", boundary


def set_workflow_input(workflow: dict[str, Any], node_id: str, input_name: str, value: Any) -> bool:
    node = workflow.get(str(node_id))
    if not isinstance(node, dict) or not isinstance(node.get("inputs"), dict):
        return False
    node["inputs"][input_name] = value
    return True


def detect_workflow_input(workflow: dict[str, Any], class_names: set[str], input_names: list[str]) -> tuple[str, str]:
    for allow_negative in (False, True):
        for node_id, node in workflow.items():
            if not isinstance(node, dict) or str(node.get("class_type", "")) not in class_names:
                continue
            title = str((node.get("_meta") or {}).get("title", "")).lower()
            if not allow_negative and "negative" in title:
                continue
            inputs = node.get("inputs")
            if not isinstance(inputs, dict):
                continue
            for name in input_names:
                if name in inputs:
                    return str(node_id), name
    return "", ""


def log_comfy_submission(workflow: dict[str, Any]) -> None:
    """Best-effort human-readable record of the exact graph sent to ComfyUI."""
    try:
        configured_dir = os.environ.get("HORDE_COMFY_PROMPT_LOG_DIR", "").strip()
        if not configured_dir:
            return
        output_dir = Path(configured_dir).expanduser()
        output_dir.mkdir(parents=True, exist_ok=True)
        now = datetime.now().astimezone()
        base = now.strftime("%Y-%m-%d_%H-%M-%S-%f")[:-3]
        encoders: list[tuple[str, str, str]] = []
        checkpoint = "Not available"
        for node_id, node in workflow.items():
            if not isinstance(node, dict):
                continue
            class_type = str(node.get("class_type") or "")
            inputs = node.get("inputs") if isinstance(node.get("inputs"), dict) else {}
            if class_type in {"CheckpointLoaderSimple", "CheckpointLoader"}:
                value = inputs.get("ckpt_name") or inputs.get("checkpoint")
                if value:
                    checkpoint = str(value)
            if class_type in {"CLIPTextEncode", "CLIPTextEncodeSDXL"}:
                text = inputs.get("text")
                if isinstance(text, str):
                    title = str((node.get("_meta") or {}).get("title") or "")
                    encoders.append((str(node_id), title, text))

        def node_type(node_id: Any) -> str:
            node = workflow.get(str(node_id))
            return str(node.get("class_type") or "Unknown node") if isinstance(node, dict) else "Unknown node"

        def links(value: Any) -> list[str]:
            """Return API-format links only; never infer edges from node order."""
            if isinstance(value, list) and len(value) >= 2 and isinstance(value[0], (str, int)):
                return [str(value[0])] if str(value[0]) in workflow else [f"{value[0]} (missing node)"]
            return []

        def upstream(node_id: str, input_name: str) -> list[str]:
            node = workflow.get(str(node_id))
            inputs = node.get("inputs") if isinstance(node, dict) else None
            return links(inputs.get(input_name)) if isinstance(inputs, dict) else []

        def describe_node(node_id: str) -> str:
            node = workflow.get(str(node_id))
            title = (node.get("_meta") or {}).get("title") if isinstance(node, dict) else ""
            return f"Node {node_id} ({node_type(node_id)}{f' — {title}' if title else ''})"

        def trace_input(node_id: str, input_name: str) -> tuple[list[str], list[str]]:
            """Trace a linked branch upstream; return readable nodes and missing IDs."""
            immediate = upstream(node_id, input_name)
            if not immediate:
                node = workflow.get(str(node_id), {})
                inputs = node.get("inputs", {}) if isinstance(node, dict) else {}
                return ([f"Node {node_id}.{input_name} is not connected"], []) if input_name not in inputs else ([f"Node {node_id}.{input_name} has no node link"], [])
            ordered: list[str] = []
            missing: list[str] = []
            visited: set[str] = set()
            stack = list(reversed(immediate))
            while stack:
                current = stack.pop()
                if current.endswith(" (missing node)"):
                    missing.append(current)
                    continue
                if current in visited:
                    continue
                visited.add(current)
                ordered.append(current)
                current_node = workflow.get(current)
                current_inputs = current_node.get("inputs") if isinstance(current_node, dict) else None
                if not isinstance(current_inputs, dict):
                    continue
                for value in current_inputs.values():
                    stack.extend(reversed(links(value)))
            return [describe_node(value) for value in ordered], missing

        def display_trace(node_id: str, input_name: str) -> str:
            path, missing = trace_input(node_id, input_name)
            result = " → ".join(path)
            if missing:
                result += "; unresolved link(s): " + ", ".join(missing)
            return result

        def display_model_trace(node_id: str) -> str:
            """Follow model-bearing sockets only, excluding image/CLIP side branches."""
            result: list[str] = []
            missing: list[str] = []
            visited: set[str] = set()

            def walk(current: str) -> None:
                if current.endswith(" (missing node)"):
                    missing.append(current)
                    return
                if current in visited:
                    return
                visited.add(current)
                result.append(describe_node(current))
                node = workflow.get(current)
                inputs = node.get("inputs") if isinstance(node, dict) else None
                if not isinstance(inputs, dict):
                    return
                # `model` is the actual sampler/model chain; include linked IPAdapter
                # model inputs while avoiding image and vision side branches.
                for input_name in ("model", "ipadapter"):
                    for source in upstream(current, input_name):
                        walk(source)

            for source in upstream(node_id, "model"):
                walk(source)
            if not result:
                result.append(f"Node {node_id}.model has no node link")
            if missing:
                result.append("unresolved link(s): " + ", ".join(missing))
            return " → ".join(result)

        def is_sampler(node: Any) -> bool:
            if not isinstance(node, dict):
                return False
            inputs = node.get("inputs") if isinstance(node.get("inputs"), dict) else {}
            return "positive" in inputs and "negative" in inputs and "model" in inputs and (
                "seed" in inputs or "noise_seed" in inputs or "steps" in inputs
            )

        samplers = [(str(i), n) for i, n in workflow.items() if is_sampler(n)]
        model_path_nodes: set[str] = set()
        relevant_adapter_nodes: set[str] = set()
        ref_path_lines: list[str] = []
        for sampler_id, sampler in samplers:
            stack = list(upstream(sampler_id, "model"))
            visited: set[str] = set()
            while stack:
                current = stack.pop()
                if current in visited or current.endswith(" (missing node)"):
                    continue
                visited.add(current)
                model_path_nodes.add(current)
                if any(tag in node_type(current).lower() for tag in ("ipadapter", "faceid", "face_id", "lora")):
                    relevant_adapter_nodes.add(current)
                current_node = workflow.get(current)
                inputs = current_node.get("inputs") if isinstance(current_node, dict) else None
                if isinstance(inputs, dict):
                    stack.extend(source for name, value in inputs.items() if name.lower() in {"model", "ipadapter", "lora", "clip_vision", "insightface"} for source in links(value))
            # Include both direct and chained image inputs on adapter/FaceID nodes.
            for adapter_id in list(model_path_nodes):
                adapter = workflow.get(adapter_id)
                inputs = adapter.get("inputs") if isinstance(adapter, dict) else None
                if not isinstance(inputs, dict) or not any(tag in node_type(adapter_id).lower() for tag in ("ipadapter", "faceid", "face_id")):
                    continue
                for input_name, value in inputs.items():
                    if any(key in input_name.lower() for key in ("image", "face", "attn_mask", "mask")):
                        sources = links(value)
                        if sources:
                            path, missing = trace_input(adapter_id, input_name)
                            ref_path_lines.append(f"{describe_node(adapter_id)} input `{input_name}`: " + " → ".join(path) + ("; unresolved: " + ", ".join(missing) if missing else ""))
                            image_sources: set[str] = set()
                            pending = list(sources)
                            seen_images: set[str] = set()
                            while pending:
                                current = pending.pop()
                                if current.endswith(" (missing node)") or current in seen_images:
                                    continue
                                seen_images.add(current)
                                if "loadimage" in node_type(current).lower():
                                    image_sources.add(current)
                                current_node = workflow.get(current)
                                current_inputs = current_node.get("inputs") if isinstance(current_node, dict) else None
                                if isinstance(current_inputs, dict):
                                    pending.extend(source for key, linked in current_inputs.items() if any(tag in key.lower() for tag in ("image", "face", "mask")) for source in links(linked))
                            if image_sources:
                                ref_path_lines.append(f"{describe_node(adapter_id)} reference-image count: {len(image_sources)} linked LoadImage node(s).")

        checkpoint_nodes = [node_id for node_id in model_path_nodes if any(tag in node_type(node_id).lower() for tag in ("checkpointloader", "checkpoint_loader"))]

        def safe_value(value: Any) -> str:
            if isinstance(value, list) and len(value) >= 2 and isinstance(value[0], (str, int)) and isinstance(value[1], int):
                return f"connection to node {value[0]} (output {value[1]})"
            def redact(item: Any) -> Any:
                if isinstance(item, str) and item.startswith("data:") and ";base64," in item:
                    return "[image data omitted]"
                if isinstance(item, dict):
                    return {str(key): ("[omitted]" if any(secret in str(key).lower() for secret in ("token", "password", "credential", "api_key", "apikey")) else redact(child)) for key, child in item.items()}
                if isinstance(item, (list, tuple)):
                    return [redact(child) for child in item]
                return item
            cleaned = redact(value)
            if isinstance(cleaned, (dict, list, tuple)):
                return json.dumps(cleaned, ensure_ascii=False, default=str)
            return str(cleaned)

        def node_parameters(node_id: str, include_all: bool = False) -> list[str]:
            node = workflow.get(node_id)
            inputs = node.get("inputs") if isinstance(node, dict) else None
            if not isinstance(inputs, dict):
                return []
            params: list[str] = []
            for key, value in inputs.items():
                if any(secret_word in key.lower() for secret_word in ("token", "password", "credential", "api_key", "apikey")):
                    params.append(f"`{key}`: [omitted]")
                    continue
                if not include_all and isinstance(value, list) and len(value) >= 2 and isinstance(value[0], (str, int)) and isinstance(value[1], int):
                    continue
                params.append(f"`{key}`: {safe_value(value)}")
            return params

        def is_negative(item: tuple[str, str, str]) -> bool:
            return "negative" in item[1].lower()

        def conditioning_text_nodes(sampler_id: str, socket: str) -> list[str]:
            found: list[str] = []
            visited: set[str] = set()
            stack = list(upstream(sampler_id, socket))
            while stack:
                current = stack.pop()
                if current.endswith(" (missing node)") or current in visited:
                    continue
                visited.add(current)
                kind = node_type(current).lower()
                if "cliptextencode" in kind or kind == "primitivestring":
                    found.append(current)
                node = workflow.get(current)
                inputs = node.get("inputs") if isinstance(node, dict) else None
                if isinstance(inputs, dict):
                    for value in inputs.values():
                        stack.extend(links(value))
            return found

        # Resolve the prompt headings from sampler socket ancestry where possible;
        # retain the historical title/order fallback for graphs without samplers.
        positive_ids: set[str] = set()
        negative_ids: set[str] = set()
        for sampler_id, sampler in workflow.items():
            sampler_inputs = sampler.get("inputs") if isinstance(sampler, dict) else None
            if isinstance(sampler_inputs, dict) and {"positive", "negative", "model"}.issubset(sampler_inputs):
                positive_ids.update(conditioning_text_nodes(str(sampler_id), "positive"))
                negative_ids.update(conditioning_text_nodes(str(sampler_id), "negative"))
        positive = next((item for item in encoders if item[0] in positive_ids), None)
        negative = next((item for item in encoders if item[0] in negative_ids and item != positive), None)
        positive = positive or next((item for item in encoders if not is_negative(item)), None)
        negative = negative or next((item for item in encoders if is_negative(item)), None)
        # Preserve all encoder text even when the graph has no useful titles.
        if positive is None and encoders:
            positive = encoders[0]
        if negative is None and len(encoders) > 1:
            negative = next((item for item in encoders[1:] if item != positive), None)

        lines = [
            "# HORDE STUDIO — COMFYUI PROMPT INTERCEPTOR",
            "",
            f"Timestamp: {now.strftime('%Y-%m-%d %H:%M:%S.%f')[:-3]} {now.strftime('%Z')}",
            "",
            f"Checkpoint: {checkpoint}",
            "",
            "## POSITIVE PROMPT" + (f" (node {positive[0]})" if positive else ""),
            positive[2] if positive else "Not available",
            "",
            "## NEGATIVE PROMPT" + (f" (node {negative[0]})" if negative else ""),
            negative[2] if negative else "Not available",
            "",
            "## ADDITIONAL TEXT-CONDITIONING NODES",
        ]
        additional = [item for item in encoders if item != positive and item != negative]
        if additional:
            for node_id, title, text in additional:
                lines.extend([f"### Node {node_id}" + (f" — {title}" if title else ""), text, ""])
        else:
            lines.append("None")
        lines.extend(["", "### WORKFLOW CONNECTION TRACE", "", "**Positive conditioning:**"])
        if samplers:
            for sampler_id, _ in samplers:
                lines.append(f"- Sampler {sampler_id}: {display_trace(sampler_id, 'positive')}")
        else:
            lines.append("Could not resolve: no sampler node with positive, negative, and model inputs was found.")
        lines.extend(["", "**Negative conditioning:**"])
        if samplers:
            for sampler_id, _ in samplers:
                lines.append(f"- Sampler {sampler_id}: {display_trace(sampler_id, 'negative')}")
        else:
            lines.append("Could not resolve: no sampler node was found.")
        lines.extend(["", "**Model path:**"])
        if samplers:
            for sampler_id, _ in samplers:
                lines.append(f"- Sampler {sampler_id}: {display_model_trace(sampler_id)}")
        else:
            lines.append("Could not resolve: no sampler node was found.")
        lines.extend(["", "**Reference-image path:**"])
        lines.extend(f"- {line}" for line in dict.fromkeys(ref_path_lines))
        if not ref_path_lines:
            lines.append("No linked image or mask input was found on a FaceID/IPAdapter node on a sampler model path.")
        lines.extend(["", "### FACEID / IPADAPTER SETTINGS", ""])
        if relevant_adapter_nodes:
            for node_id in sorted(relevant_adapter_nodes, key=lambda value: (not value.isdigit(), int(value) if value.isdigit() else value)):
                lines.append(f"- {describe_node(node_id)}")
                params = node_parameters(node_id, include_all=True)
                lines.extend(f"  - {param}" for param in params)
                if not params:
                    lines.append("  - No submitted inputs available.")
        else:
            lines.append("No FaceID or IPAdapter nodes were found on a sampler model path.")
        lines.extend(["", "### SAMPLER SETTINGS", ""])
        if samplers:
            for sampler_id, sampler in samplers:
                inputs = sampler.get("inputs", {})
                lines.append(f"#### {describe_node(sampler_id)}")
                aliases = [("Seed", ("seed", "noise_seed")), ("Steps", ("steps",)), ("CFG", ("cfg", "cfg_scale")), ("Sampler name", ("sampler_name",)), ("Scheduler", ("scheduler",)), ("Denoise", ("denoise",))]
                for label, names in aliases:
                    found = next((name for name in names if name in inputs), None)
                    if found:
                        lines.append(f"- {label}: {safe_value(inputs[found])}")
                for input_name in ("positive", "negative", "model"):
                    source_trace = display_model_trace(sampler_id) if input_name == "model" else display_trace(sampler_id, input_name)
                    lines.append(f"- {input_name.title()} source: {source_trace}")
                for input_name in ("latent_image", "samples"):
                    if input_name in inputs:
                        lines.append(f"- Image dimensions source: {display_trace(sampler_id, input_name)}")
                        latent_sources = upstream(sampler_id, input_name)
                        for source in latent_sources:
                            source_node = workflow.get(source)
                            source_inputs = source_node.get("inputs", {}) if isinstance(source_node, dict) else {}
                            for dim in ("width", "height", "batch_size"):
                                if dim in source_inputs:
                                    lines.append(f"- {dim.title()}: {safe_value(source_inputs[dim])} (node {source})")
                lines.append("")
        else:
            lines.append("Could not resolve sampler settings: no sampler node found.")
        lines.extend(["### DIAGNOSTIC OBSERVATIONS", ""])
        if samplers:
            for sampler_id, _ in samplers:
                lines.append(f"- Sampler {sampler_id} positive conditioning is {'connected' if upstream(sampler_id, 'positive') else 'not connected'}.")
                lines.append(f"- Sampler {sampler_id} negative conditioning is {'connected' if upstream(sampler_id, 'negative') else 'not connected'}.")
                if "has no node link" in display_model_trace(sampler_id) or "unresolved link(s)" in display_model_trace(sampler_id):
                    lines.append(f"- Sampler {sampler_id} model path could not be resolved.")
            if any("faceid" in node_type(node_id).lower() or "face_id" in node_type(node_id).lower() for node_id in relevant_adapter_nodes):
                lines.append("- FaceID is present on a sampler model path.")
            if any("ipadapter" in node_type(node_id).lower() for node_id in relevant_adapter_nodes):
                lines.append("- IPAdapter is present on a sampler model path.")
            if any("lora" in node_type(node_id).lower() for node_id in model_path_nodes):
                lines.append("- LoRA is present on a sampler model path.")
        else:
            lines.append("- Sampler connections could not be resolved because no sampler node was found.")
        if checkpoint_nodes:
            lines.append("- Checkpoint loader is present on the sampler model path.")
        elif samplers:
            lines.append("- Checkpoint loader could not be resolved on the sampler model path.")
        content = "\n".join(lines).rstrip() + "\n"
        path = output_dir / f"{base}_ComfyUI.md"
        suffix = 1
        while path.exists():
            path = output_dir / f"{base}-{suffix}_ComfyUI.md"
            suffix += 1
        with path.open("w", encoding="utf-8", newline="\n") as output:
            output.write(content)
    except Exception:
        # Prompt logging must never block image generation.
        pass


def comfy_generate(body: dict[str, Any]) -> str:
    base = loopback_base_url(body.get("baseUrl"), 8188)
    workflow = body.get("workflow")
    if not isinstance(workflow, dict) or not workflow:
        raise ValueError("Paste a ComfyUI workflow saved in API format.")
    workflow = json.loads(json.dumps(workflow))
    prompt = str(body.get("prompt") or "").strip()
    mapping = body.get("mapping") if isinstance(body.get("mapping"), dict) else {}
    prompt_node = str(mapping.get("promptNode") or "")
    prompt_input = str(mapping.get("promptInput") or "text")
    if not prompt_node:
        prompt_node, prompt_input = detect_workflow_input(
            workflow, {"CLIPTextEncode", "CLIPTextEncodeSDXL", "PrimitiveString"}, ["text", "value"]
        )
    if not prompt_node or not set_workflow_input(workflow, prompt_node, prompt_input, prompt):
        raise ValueError("Could not find the positive-prompt input. Configure its node ID and input name.")

    seed_node = str(mapping.get("seedNode") or "")
    seed_input = str(mapping.get("seedInput") or "seed")
    if not seed_node:
        seed_node, seed_input = detect_workflow_input(
            workflow, {"KSampler", "KSamplerAdvanced", "RandomNoise"}, ["seed", "noise_seed"]
        )
    if seed_node:
        set_workflow_input(workflow, seed_node, seed_input, int(body.get("seed") or secrets.randbelow(2**31)))

    references = body.get("references", [body["reference"]] if body.get("reference") else [])
    if not isinstance(references, list) or len(references)>20:
        raise ValueError("ComfyUI accepts up to 20 reference images.")
    nodes = [str(v).strip() for v in str(mapping.get("referenceNode") or "").split(",") if str(v).strip()]
    if not nodes:
        nodes = [str(k) for k,v in workflow.items() if isinstance(v,dict) and v.get("class_type")=="LoadImage"]
    if references and len(nodes)<len(references):
        supplied = body.get("referenceSources")
        labels = supplied if isinstance(supplied, list) and len(supplied) == len(references) else []
        sources = []
        for index in range(len(references)):
            label = labels[index] if labels and isinstance(labels[index], str) else ""
            label = " ".join(label.split())[:120]
            if not label or label.lower().startswith(("data:", "http:", "https:")):
                label = "source not recorded"
            sources.append(f"{index + 1}. {label}")
        raise ValueError(
            f"This ComfyUI workflow needs {len(references)} LoadImage inputs for these references, but has {len(nodes)}. "
            f"Selected references: {'; '.join(sources)}. "
            "Add connected LoadImage nodes or map their comma-separated IDs in reference order."
        )
    reference_input = str(mapping.get("referenceInput") or "image")
    if any(not isinstance(workflow.get(node,{}).get('inputs'),dict) or reference_input not in workflow[node]['inputs'] for node in nodes[:len(references)]):
        raise ValueError("A configured ComfyUI reference node/input does not exist.")
    # Guarded jobs use distinct files so a later upload cannot replace a queued reference.
    reference_guard = body.get("referenceGuard") is True
    job_token = secrets.token_hex(16) if reference_guard else ""
    uploads = [multipart_image(
        reference,
        f"horde-guard-{job_token}-{i}.png" if reference_guard else f"horde-reference-{i}.png",
        overwrite=not reference_guard,
        subfolder="horde_reference_guard" if reference_guard else "",
    ) for i, reference in enumerate(references)]
    for node,(upload,boundary) in zip(nodes,uploads):
        status, _, raw = http_request(base + "/upload/image", "POST",
            {"Accept":"application/json","Content-Type":f"multipart/form-data; boundary={boundary}"},upload,120)
        uploaded=json.loads(raw.decode("utf-8")) if raw else {}
        if not 200<=status<300 or not uploaded.get("name"):
            raise RuntimeError(f"ComfyUI reference upload failed ({status}).")
        filename='/'.join(part for part in [uploaded.get('subfolder',''),uploaded['name']] if part)
        set_workflow_input(workflow,node,reference_input,filename)

    log_comfy_submission(workflow)
    status, _, result = json_request(base + "/prompt", "POST", payload={"prompt": workflow}, timeout=60)
    if not 200 <= status < 300 or not result.get("prompt_id"):
        detail = result.get("error") or result.get("node_errors") or result
        raise RuntimeError(f"ComfyUI rejected the workflow: {detail}")
    prompt_id = str(result["prompt_id"])
    deadline = time.time() + 330
    while time.time() < deadline:
        time.sleep(0.75)
        history_status, _, history = json_request(
            base + "/history/" + urllib.parse.quote(prompt_id), timeout=30
        )
        if not 200 <= history_status < 300:
            continue
        job = history.get(prompt_id) if isinstance(history, dict) else None
        outputs = job.get("outputs") if isinstance(job, dict) else None
        if not isinstance(outputs, dict):
            continue
        for output in outputs.values():
            for image in (output.get("images") if isinstance(output, dict) else []) or []:
                if not isinstance(image, dict) or not image.get("filename"):
                    continue
                query = urllib.parse.urlencode({
                    "filename": image["filename"],
                    "subfolder": image.get("subfolder", ""),
                    "type": image.get("type", "output"),
                })
                return download_image(base + "/view?" + query)
        status_info = job.get("status") if isinstance(job, dict) else {}
        if isinstance(status_info, dict) and status_info.get("status_str") == "error":
            raise RuntimeError("ComfyUI workflow execution failed. Check its terminal for the failing node.")
    raise TimeoutError("ComfyUI generation timed out after 330 seconds.")


def openai_local_generate(body: dict[str, Any]) -> str:
    base = loopback_base_url(body.get("baseUrl"), 7860)
    path = "/" + str(body.get("path") or "images/generations").strip().lstrip("/")
    payload = body.get("payload")
    if not isinstance(payload, dict):
        raise ValueError("Local image request payload is missing.")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    key = str(body.get("apiKey") or "").strip()
    if key:
        headers["Authorization"] = f"Bearer {key}"
    status, _, result = json_request(base + path, "POST", headers, payload, 330)
    if not 200 <= status < 300:
        message = result.get("error") or result.get("message") or result
        raise RuntimeError(f"Local image server rejected the request ({status}): {message}")
    item = (result.get("data") or [{}])[0] if isinstance(result.get("data"), list) else {}
    url = item.get("url") if isinstance(item, dict) else ""
    encoded = item.get("b64_json") if isinstance(item, dict) else ""
    if encoded:
        return f"data:image/png;base64,{encoded}"
    if isinstance(url, str) and url.startswith("data:image/"):
        return url
    if isinstance(url, str) and re.match(r"^https?://", url):
        return download_image(url)
    raise RuntimeError("The local image server returned no image.")


def provider_status(provider_id: str, verify: bool = False) -> dict[str, Any]:
    record = provider_record(provider_id)
    connected = bool((record.get("tokens") or {}).get("access_token"))
    status = {
        "id": provider_id,
        "label": PROVIDERS[provider_id]["label"],
        "endpoint": PROVIDERS[provider_id]["endpoint"],
        "docs": PROVIDERS[provider_id]["docs"],
        "connected": connected,
        "connectedAt": record.get("connectedAt", 0),
    }
    if verify and connected:
        tools = list_tools(provider_id)
        status["toolCount"] = len(tools)
    return status


class MultiplayerHandler(BaseHTTPRequestHandler):
    """Restricted LAN surface: app assets plus authenticated room messages."""

    server_version = "HordeMultiplayer/1.0"

    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"[party] {self.address_string()} {fmt % args}")

    def respond(self, status: int, payload: Any, content_type: str = "application/json") -> None:
        raw = payload.encode() if isinstance(payload, str) else json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", f"{content_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self) -> dict[str, Any]:
        declared = int(self.headers.get("Content-Length", "0") or 0)
        if declared < 0:
            raise ValueError("Content-Length must not be negative.")
        if declared > 30 * 1024 * 1024:
            raise ValueError("Multiplayer request exceeds the 30 MB safety limit.")
        raw = self.rfile.read(declared)
        value = json.loads(raw.decode()) if raw else {}
        if not isinstance(value, dict):
            raise ValueError("Request body must be a JSON object.")
        return value

    def serve_app_file(self, path: str) -> bool:
        entry = STATIC_FILES.get(path) or STATIC_FILES.get(
            urllib.parse.quote(urllib.parse.unquote(path), safe="/"))
        if entry:
            filename, content_type = entry
            target = APP_DIR / filename
        else:
            decoded = urllib.parse.unquote(path)
            target, content_type = None, "application/octet-stream"
            for url_prefix, root in STATIC_MEDIA_ROOTS:
                if not decoded.startswith(url_prefix):
                    continue
                candidate = (root / decoded[len(url_prefix):].lstrip("/")).resolve()
                try:
                    candidate.relative_to(root.resolve())
                except ValueError:
                    self.respond(403, {"error": "Invalid public asset path."})
                    return True
                target = candidate
                content_type = mimetypes.guess_type(candidate.name)[0] or content_type
                break
            if target is None:
                return False
        try:
            raw = target.read_bytes()
        except OSError:
            self.respond(404, {"error": "Application asset not found."})
            return True
        self.send_response(200)
        self.send_header("Content-Type", content_type if content_type == "application/zip"
                         else f"{content_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(raw)
        return True

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        try:
            if parsed.path == "/multiplayer/health":
                return self.respond(200, {"ok": True, "service": "Horde Studio Multiplayer",
                                          "rooms": len(multiplayer_runtime.rooms)})
            if parsed.path == "/multiplayer/state":
                query = urllib.parse.parse_qs(parsed.query)
                body = {key: values[0] for key, values in query.items() if values}
                return self.respond(200, multiplayer_runtime.state(body))
            if self.serve_app_file(parsed.path):
                return
            return self.respond(404, {"error": "Unknown multiplayer endpoint."})
        except PermissionError as error:
            self.respond(401, {"error": str(error)})
        except (KeyError, ValueError) as error:
            self.respond(400, {"error": str(error)})
        except Exception as error:
            self.respond(500, {"error": str(error)})

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        try:
            body = self.read_json()
            routes = {
                "/multiplayer/join": multiplayer_runtime.join,
                "/multiplayer/state": multiplayer_runtime.state,
                "/multiplayer/submit": multiplayer_runtime.submit,
                "/multiplayer/propose": multiplayer_runtime.propose,
                "/multiplayer/vote": multiplayer_runtime.vote,
                "/multiplayer/sheet": multiplayer_runtime.update_sheet,
                "/multiplayer/roll": multiplayer_runtime.roll,
            }
            if parsed.path in routes:
                return self.respond(200, routes[parsed.path](body))
            return self.respond(404, {"error": "This LAN endpoint is not available to guests."})
        except PermissionError as error:
            self.respond(401, {"error": str(error)})
        except (KeyError, ValueError) as error:
            self.respond(400, {"error": str(error)})
        except Exception as error:
            self.respond(500, {"error": str(error)})


class BridgeHandler(BaseHTTPRequestHandler):
    server_version = "HordeMCPBridge/1.0"

    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"[bridge] {self.address_string()} {fmt % args}")

    def origin_allowed(self) -> bool:
        origin = self.headers.get("Origin", "")
        if not origin:
            return True
        if REMOTE_VH2_MODE:
            return origin.rstrip("/") in REMOTE_VH2_ALLOWED_ORIGINS
        try:
            parsed = urllib.parse.urlparse(origin)
            if parsed.scheme not in {"http", "https"} or parsed.username or parsed.password or parsed.query or parsed.fragment:
                return False
            hostname = parsed.hostname or ""
            if hostname in {"localhost", "127.0.0.1", "::1"}:
                return True
            address = ipaddress.ip_address(hostname)
            return any(address in network for network in (
                ipaddress.ip_network("10.0.0.0/8"), ipaddress.ip_network("172.16.0.0/12"),
                ipaddress.ip_network("192.168.0.0/16")))
        except ValueError:
            return False

    def client_is_loopback(self) -> bool:
        try:
            return ipaddress.ip_address(self.client_address[0]).is_loopback
        except ValueError:
            return False

    def kokoro_local_allowed(self) -> bool:
        if REMOTE_VH2_MODE or not self.client_is_loopback():
            return False
        origin = self.headers.get("Origin", "")
        return not origin or urllib.parse.urlparse(origin).netloc == self.headers.get("Host", "")

    def remote_media_ticket_valid(self) -> bool:
        if urllib.parse.urlparse(self.path).path != "/vh2/photo-asset":
            return False
        query = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        ticket = query.get("ticket", [""])[0]
        if not ticket:
            return False
        now = int(time.time())
        with REMOTE_MEDIA_TICKETS_LOCK:
            for key, (_, _, expires_at) in list(REMOTE_MEDIA_TICKETS.items()):
                if expires_at <= now:
                    REMOTE_MEDIA_TICKETS.pop(key, None)
            binding = REMOTE_MEDIA_TICKETS.get(ticket)
        return bool(binding and binding[0] == query.get("worldId", [""])[0]
                    and binding[1] == query.get("id", [""])[0] and binding[2] > now)

    def remote_vh2_authorized(self) -> bool:
        if self.remote_media_ticket_valid():
            return True
        scheme, _, credential = self.headers.get("Authorization", "").partition(" ")
        return bool(scheme.lower() == "bearer" and credential and REMOTE_VH2_ACCESS_TOKEN
                    and secrets.compare_digest(credential, REMOTE_VH2_ACCESS_TOKEN))

    def vh2_access_allowed(self) -> bool:
        return self.remote_vh2_authorized() if REMOTE_VH2_MODE else self.client_is_loopback()

    def remote_surface_allowed(self, path: str) -> bool:
        if not REMOTE_VH2_MODE:
            return True
        if path != "/health" and not path.startswith("/vh2/"):
            self.respond(404, {"error": "This self-host exposes only the private VH2 API."})
            return False
        if not self.remote_vh2_authorized():
            self.respond(401, {"error": "A valid self-host access token is required.", "needsAuth": True})
            return False
        return True

    def cors(self) -> None:
        origin = self.headers.get("Origin", "")
        if origin and self.origin_allowed():
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")

    def respond(self, status: int, payload: Any, content_type: str = "application/json") -> None:
        raw = payload.encode() if isinstance(payload, str) else json.dumps(payload).encode()
        self.respond_bytes(status, raw, content_type)

    def respond_bytes(self, status: int, raw: bytes, content_type: str) -> None:
        self.send_response(status)
        self.cors()
        self.send_header("Content-Type", f"{content_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        # Reloading a World can cancel an in-flight GET. The connection
        # is gone, so the outer handler must not attempt a second response.
        try:
            self.end_headers()
            self.wfile.write(raw)
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True

    def respond_stream(self, status: int, source, size: int, content_type: str) -> None:
        """Send a seekable binary artifact without materializing it in RAM."""
        self.send_response(status)
        self.cors()
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(size))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        source.seek(0)
        try:
            while True:
                chunk = source.read(1024 * 1024)
                if not chunk:
                    break
                self.wfile.write(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def serve_video_file(self, target: Path, content_type: str = "video/mp4") -> None:
        try:
            size = target.stat().st_size
        except OSError:
            self.respond(404, {"error": "Video clip not found."})
            return
        start, end, status = 0, max(0, size - 1), 200
        requested = str(self.headers.get("Range") or "")
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", requested.strip()) if requested else None
        if match:
            if match.group(1):
                start = int(match.group(1))
                end = min(end, int(match.group(2))) if match.group(2) else end
            elif match.group(2):
                suffix = min(size, int(match.group(2)))
                start = size - suffix
            if start >= size or end < start:
                self.send_response(416)
                self.cors()
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return
            status = 206
        length = max(0, end - start + 1)
        self.send_response(status)
        self.cors()
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "private, max-age=3600")
        self.send_header("X-Content-Type-Options", "nosniff")
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        try:
            with target.open("rb") as source:
                source.seek(start)
                remaining = length
                while remaining:
                    chunk = source.read(min(1024 * 1024, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def serve_cached_app_file(self, target: Path, content_type: str) -> None:
        """Serve local app assets with cheap validation instead of no-store.

        Release files still update immediately because the ETag includes the
        nanosecond mtime and byte length. An unchanged reload returns 304 and
        avoids rereading/retransmitting the multi-megabyte application bundle.
        """
        try:
            metadata = target.stat()
        except OSError:
            self.respond(404, {"error": "Application asset not found."})
            return
        etag = f'"{metadata.st_mtime_ns:x}-{metadata.st_size:x}"'
        not_modified = self.headers.get("If-None-Match", "").strip() == etag
        self.send_response(304 if not_modified else 200)
        self.cors()
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", "private, max-age=0, must-revalidate")
        self.send_header("X-Content-Type-Options", "nosniff")
        if not_modified:
            self.end_headers()
            return
        self.send_header("Content-Type", content_type if content_type == "application/zip"
                         else f"{content_type}; charset=utf-8")
        self.send_header("Content-Length", str(metadata.st_size))
        self.end_headers()
        try:
            with target.open("rb") as source:
                while True:
                    chunk = source.read(1024 * 1024)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def serve_app_file(self, path: str) -> bool:
        entry = STATIC_FILES.get(path) or STATIC_FILES.get(urllib.parse.quote(urllib.parse.unquote(path), safe="/"))
        if entry:
            filename, content_type = entry
            target = APP_DIR / filename
        else:
            decoded = urllib.parse.unquote(path)
            target = None
            content_type = "application/octet-stream"
            if decoded.startswith("/video-world-media/"):
                filename = decoded[len("/video-world-media/"):]
                if not re.fullmatch(r"[a-f0-9]{32}\.mp4", filename):
                    self.respond(403, {"error": "Invalid Video Adventure media path."})
                    return True
                target = VIDEO_WORLD_MEDIA_DIR / filename
                content_type = "video/mp4"
            for url_prefix, root in STATIC_MEDIA_ROOTS:
                if target is not None:
                    break
                if not decoded.startswith(url_prefix):
                    continue
                relative = decoded[len(url_prefix):].lstrip("/")
                candidate = (root / relative).resolve()
                try:
                    candidate.relative_to(root.resolve())
                except ValueError:
                    self.respond(403, {"error": "Static media path is outside the public asset tree."})
                    return True
                target = candidate
                content_type = mimetypes.guess_type(candidate.name)[0] or content_type
                break
            if target is None:
                return False
        if content_type in ("video/mp4", "video/webm"):
            self.serve_video_file(target, content_type)
            return True
        self.serve_cached_app_file(target, content_type)
        return True

    def read_json(self) -> dict[str, Any]:
        declared = int(self.headers.get("Content-Length", "0") or 0)
        if declared < 0:
            raise ValueError("Content-Length must not be negative.")
        if declared > 30 * 1024 * 1024:
            raise ValueError("Request body exceeds the 30 MB safety limit.")
        length = min(declared, 30 * 1024 * 1024)
        raw = self.rfile.read(length)
        value = json.loads(raw.decode()) if raw else {}
        if not isinstance(value, dict):
            raise ValueError("Request body must be a JSON object.")
        return value

    def provider_from_path(self) -> tuple[str, str]:
        match = re.match(r"^/providers/([^/]+)(?:/(.*))?$", urllib.parse.urlparse(self.path).path)
        if not match or match.group(1) not in PROVIDERS:
            raise KeyError("Unknown MCP provider.")
        return match.group(1), match.group(2) or ""

    def do_OPTIONS(self) -> None:
        if not self.origin_allowed():
            return self.respond(403, {"error": "Origin not allowed."})
        path = urllib.parse.urlparse(self.path).path
        if REMOTE_VH2_MODE and path != "/health" and not path.startswith("/vh2/"):
            return self.respond(404, {"error": "This self-host exposes only the private VH2 API."})
        self.respond(204, {})

    def do_GET(self) -> None:
        if not self.origin_allowed():
            return self.respond(403, {"error": "Origin not allowed."})
        parsed = urllib.parse.urlparse(self.path)
        try:
            if not self.remote_surface_allowed(parsed.path):
                return
            if parsed.path.startswith("/living-worlds/"):
                if not self.kokoro_local_allowed():
                    return self.respond(403, {"error": "Living World files are local-only."})
                query = urllib.parse.parse_qs(parsed.query)
                world_id = query.get("worldId", [""])[0]
                timeline_id = query.get("timelineId", [""])[0]
                if parsed.path == "/living-worlds/list":
                    return self.respond(200, {"timelines": LIVING_WORLD_STORE.list()})
                if parsed.path == "/living-worlds/load":
                    return self.respond(200, LIVING_WORLD_STORE.load(world_id, timeline_id))
                if parsed.path == "/living-worlds/export":
                    raw = LIVING_WORLD_STORE.export(world_id, timeline_id, _horde_studio_version())
                    return self.respond_bytes(200, raw, "application/zip")
                return self.respond(404, {"error": "Unknown Living World endpoint."})
            if parsed.path == "/api/tts/status":
                if not self.kokoro_local_allowed():
                    return self.respond(403, {"error": "TTS management is local-only."})
                if tts_management.status("kokoro")["installed"]:
                    stop_optional_kokoro_tts()
                model, voices = (None, None)
                if KOKORO_AVAILABLE:
                    from virtual_humans.backend.kokoro_service import find_model
                    model, voices = find_model()
                return self.respond(200, {"provider": selected_tts_provider(), "model": selected_tts_model(), "kokoro": {
                    "installed": bool(KOKORO_AVAILABLE and model and voices) or tts_management.status("kokoro")["installed"],
                    "managed": tts_management.status("kokoro")["installed"],
                    "job": tts_management.status("kokoro"),
                    "adapter_running": bool(KOKORO_TTS_PROCESS and KOKORO_TTS_PROCESS.poll() is None),
                    "model": model, "error": None if KOKORO_AVAILABLE else KOKORO_IMPORT_ERROR},
                    "ming": {"models": {name: tts_management.status("ming", name)
                                         for name in ("0.5b", "tiny")},
                             "synthesis_running": tts_management.speech_running()}})
            if parsed.path == "/api/tts/kokoro/voices":
                if not self.kokoro_local_allowed():
                    return self.respond(403, {"error": "Kokoro TTS is local-only."})
                if tts_management.status("kokoro")["installed"]:
                    return self.respond(200, tts_management.kokoro_voices())
                if not KOKORO_AVAILABLE:
                    return self.respond(200, {"available": False, "providers": [], "error": KOKORO_IMPORT_ERROR})
                return self.respond(200, kokoro_list_voices())
            if self.serve_app_file(parsed.path):
                return
            if parsed.path.startswith("/vh2/"):
                if not self.vh2_access_allowed():
                    return self.respond(403, {"error": "VH2 world access is not authorized."})
                service = get_vh2_service()
                query = urllib.parse.parse_qs(parsed.query)
                world_id = query.get("worldId", [""])[0]
                if parsed.path == "/vh2/mirror":
                    if REMOTE_VH2_MODE or not self.client_is_loopback():
                        return self.respond(403, {"error": "Local mirror metadata is available only on this device."})
                    return self.respond(200, vh2_mirror_status(world_id))
                if parsed.path == "/vh2/media-ticket":
                    asset_id = query.get("id", [""])[0]
                    with service.connect() as db:
                        service.read(db, world_id)
                        if not db.execute("SELECT 1 FROM photo_assets WHERE id=? AND world_id=?", (asset_id, world_id)).fetchone():
                            return self.respond(404, {"error": "Unknown photo asset."})
                    ticket = secrets.token_urlsafe(32)
                    expires_at = int(time.time()) + 600
                    with REMOTE_MEDIA_TICKETS_LOCK:
                        now = int(time.time())
                        for key, (_, _, expiry) in list(REMOTE_MEDIA_TICKETS.items()):
                            if expiry <= now:
                                REMOTE_MEDIA_TICKETS.pop(key, None)
                        if len(REMOTE_MEDIA_TICKETS) >= 10000:
                            REMOTE_MEDIA_TICKETS.pop(min(REMOTE_MEDIA_TICKETS, key=lambda key: REMOTE_MEDIA_TICKETS[key][2]), None)
                        REMOTE_MEDIA_TICKETS[ticket] = (world_id, asset_id, expires_at)
                    path = "/vh2/photo-asset?" + urllib.parse.urlencode({"worldId": world_id, "id": asset_id, "ticket": ticket})
                    return self.respond(200, {"path": path, "expiresAt": expires_at * 1000})
                if parsed.path == '/vh2/photo-preview':
                    return self.respond(200, vh2_photo_preview(service, world_id, query.get('id', [''])[0]))
                if parsed.path in ('/vh2/photo-job','/vh2/photo-asset'):
                    with service.connect() as db:
                        service.read(db,world_id)
                        ident=query.get('id',[''])[0]
                        if parsed.path=='/vh2/photo-job':
                            row=db.execute('SELECT snapshot FROM photo_jobs WHERE id=? AND world_id=?',(ident,world_id)).fetchone()
                            if not row:return self.respond(404,{'error':'Unknown photo capture.'})
                            return self.respond(200,json.loads(row['snapshot']))
                        row=db.execute('SELECT mime,bytes FROM photo_assets WHERE id=? AND world_id=?',(ident,world_id)).fetchone()
                        if not row:return self.respond(404,{'error':'Unknown photo asset.'})
                        return self.respond_bytes(200,row['bytes'],row['mime'])
                if parsed.path == "/vh2/backup":
                    from virtual_humans.backend import vh2_backup
                    return self.respond_bytes(200,vh2_backup.export(service,world_id),"application/gzip")
                if parsed.path == "/vh2/transfer-checkpoint":
                    from virtual_humans.backend import vh2_backup
                    import tempfile
                    # The compact handoff omits the raw replay ledger but keeps
                    # current canonical state, transcript, memory and media.
                    # Spooling avoids a second in-memory copy of large media.
                    with tempfile.TemporaryFile() as archive:
                        vh2_backup.export_checkpoint(service,world_id,archive)
                        size=archive.tell()
                        if size>vh2_backup.MAX_TRANSFER_ARCHIVE:
                            raise ValueError("This life exceeds the 2 GB transfer checkpoint limit.")
                        return self.respond_stream(200,archive,size,"application/vnd.horde.vh2-transfer+zip")
                if parsed.path == "/vh2/library":
                    from virtual_humans.backend import vh2_library
                    from virtual_humans.backend import vh2_social
                    kind=query.get("kind",["photo"])[0]
                    if kind not in ("photo","post"):raise ValueError("Invalid media kind.")
                    if query.get("id"):
                        with service.connect() as db:
                            _,snapshot=service.read(db,world_id)
                            item=vh2_library.get(db,world_id,kind,query["id"][0])
                            if kind=='post' and item:item=vh2_social.persona_post(item,snapshot,query.get('personaId',[None])[0])
                            return self.respond(200,{"item":item})
                    result=vh2_library.page(service,world_id,kind,int(query.get("before",["0"])[0]))
                    if kind=='post':
                        with service.connect() as db:_,snapshot=service.read(db,world_id)
                        result['items']=[vh2_social.persona_post(p,snapshot,query.get('personaId',[None])[0]) for p in result['items']]
                    return self.respond(200,result)
                if parsed.path == "/vh2/transcript":
                    from virtual_humans.backend import vh2_transcript
                    return self.respond(200, vh2_transcript.page(service,world_id,int(query.get("before",["0"])[0]),persona_id=query.get('personaId',[None])[0]))
                if parsed.path == "/vh2/agency-pause":
                    from virtual_humans.backend import vh2_controls
                    return self.respond(200,vh2_controls.settings(service))
                if parsed.path == "/vh2/status":
                    return self.respond(200, service.status())
                if parsed.path == "/vh2/storage":
                    return self.respond(200, service.storage_status(world_id))
                if parsed.path == "/vh2/landmarks":
                    before=max(0,int(query.get("before",["0"])[0]))
                    priority=int(query.get("minimumPriority",["1"])[0])
                    return self.respond(200,{"landmarks":service.landmarks(world_id,before,priority)})
                if parsed.path == "/vh2/world-packs":
                    from virtual_humans.backend import vh2_world_packs
                    ident=query.get("id",[""])[0]
                    return self.respond(200,vh2_world_packs.detail(service,ident) if ident else vh2_world_packs.library(service))
                if parsed.path == "/vh2/projection":
                    return self.respond(200, service.projection(world_id,query.get('personaId',[None])[0]))
                if parsed.path == "/vh2/kernel-checkpoint":
                    return self.respond(200, service.kernel_checkpoint(query.get("id", [""])[0]))
                if parsed.path == "/vh2/entities":
                    return self.respond(200, service.entity_projection(world_id))
                if parsed.path == "/vh2/checkpoints":
                    return self.respond(200, {"checkpoints": service.checkpoints()})
                if parsed.path == "/vh2/checkpoint/source":
                    source = service.checkpoint_source(query.get("id", [""])[0])
                    return self.respond_bytes(200, source.encode("utf-8"), "application/json")
                if parsed.path == "/vh2/provider-jobs":
                    from virtual_humans.backend import vh2_workers
                    return self.respond(200,{"jobs":vh2_workers.status(service,world_id)})
                if parsed.path == "/vh2/transfer-readiness":
                    # Read after the browser has paused the world. These are
                    # every provider-owned state that could still settle and
                    # make a just-exported source diverge from its copy.
                    checks = {
                        "dialogue": ("dialogue_jobs", ("queued", "leased", "submitted")),
                        "media": ("vh2_provider_jobs", ("queued", "submitted", "rendered")),
                        "social": ("vh2_social_jobs", ("submitted",)),
                        "lifeReview": ("vh2_story_jobs", ("submitted",)),
                    }
                    active = []
                    with service.connect() as db:
                        service.read(db, world_id)
                        for kind, (table, statuses) in checks.items():
                            marks = ",".join("?" for _ in statuses)
                            rows = db.execute(
                                f"SELECT id,status FROM {table} WHERE world_id=? AND status IN ({marks}) ORDER BY id",
                                (world_id, *statuses),
                            ).fetchall()
                            active.extend({"kind": kind, "id": row["id"], "status": row["status"]} for row in rows)
                    return self.respond(200, {"ready": not active, "active": active})
                if parsed.path == "/vh2/ticketmaster-provider":
                    from virtual_humans.backend import vh2_ticketmaster
                    return self.respond(200,vh2_ticketmaster.settings(service,scope=query.get("scope",[None])[0]))
                if parsed.path == "/vh2/flight-provider":
                    from virtual_humans.backend import vh2_flights
                    return self.respond(200,vh2_flights.settings(service,scope=query.get("scope",[None])[0]))
                if parsed.path == "/vh2/image-provider":
                    from virtual_humans.backend import vh2_workers
                    return self.respond(200,vh2_workers.settings(service,scope=query.get("scope",[None])[0]))
                if parsed.path == "/vh2/dialogue-provider":
                    return self.respond(200, service.dialogue_provider.status(query.get("scope",[None])[0]))
                if parsed.path == "/vh2/dialogue-jobs":
                    return self.respond(200, {"jobs": service.dialogue.list(world_id)})
                if parsed.path == "/vh2/context":
                    return self.respond(200, service.context(world_id,query.get('personaId',[None])[0]))
                if parsed.path == "/vh2/events":
                    return self.respond(200, {"events": service.events(world_id, max(0,int(query.get("after", ["0"])[0])))})
                return self.respond(404, {"error": "Unknown VH2 endpoint."})
            if parsed.path == "/maps/settings":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Maps settings are loopback-only."})
                return self.respond(200, maps_settings_status())
            if parsed.path == "/health":
                return self.respond(200, {"ok": True, "service": "Horde Studio MCP Bridge", "version": 2,
                                          "build": BRIDGE_BUILD, "appInstance": APP_INSTANCE_ID,
                                          "capabilities": {"magnificReferenceImport": 1, "hotapiVideoModels": sorted(HOTAPI_VIDEO_RENDERERS), "hotapiVideoReferences": HOTAPI_REFERENCE_LIMITS, "hotapiReferenceUpload": 1,
                                                           "privateVh2Host": REMOTE_VH2_MODE, "vh2SelfHostProtocol": 1},
                                          "alwaysOn": always_on_runtime.status(),
                                          "multiplayer": {"running": bool(multiplayer_runtime.server),
                                                          "port": multiplayer_runtime.port,
                                                          "rooms": len(multiplayer_runtime.rooms)}})
            if parsed.path == "/multiplayer/state":
                query = urllib.parse.parse_qs(parsed.query)
                body = {key: values[0] for key, values in query.items() if values}
                return self.respond(200, multiplayer_runtime.state(body))
            if parsed.path == "/always-on/status":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Always-on control is loopback-only."})
                return self.respond(200, always_on_runtime.status())
            job_match = re.fullmatch(r"/fal/video/jobs/([a-f0-9]{32})", parsed.path)
            if job_match:
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Video Adventure generation is loopback-only."})
                return self.respond(200, get_fal_video_job(job_match.group(1)))
            hotapi_job_match = re.fullmatch(r"/hotapi/video/jobs/([a-f0-9]{32})", parsed.path)
            if hotapi_job_match:
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Spicy Video Adventure generation is loopback-only."})
                return self.respond(200, get_hotapi_video_job(hotapi_job_match.group(1)))
            if parsed.path == "/providers":
                return self.respond(200, {"providers": [provider_status(key) for key in PROVIDERS]})
            if parsed.path == "/oauth/callback":
                params = urllib.parse.parse_qs(parsed.query)
                if params.get("error"):
                    raise RuntimeError(params.get("error_description", params["error"])[0])
                provider_id = exchange_code(params.get("state", [""])[0], params.get("code", [""])[0])
                html = f"""<!doctype html><meta charset="utf-8"><title>Connected</title>
                <style>body{{font:16px system-ui;background:#0d0d14;color:#eee;display:grid;place-items:center;height:100vh;margin:0}}
                div{{max-width:520px;padding:32px;border:1px solid #343445;border-radius:16px;background:#171722}}b{{color:#49d17d}}</style>
                <div><b>{PROVIDERS[provider_id]['label']} connected.</b><p>You can close this window and return to Horde Studio.</p></div>"""
                return self.respond(200, html, "text/html")
            provider_id, action = self.provider_from_path()
            if action == "status":
                return self.respond(200, provider_status(provider_id, verify=False))
            if action == "tools":
                tools = list_tools(provider_id)
                return self.respond(200, {"provider": provider_id, "tools": tools})
            return self.respond(404, {"error": "Unknown bridge endpoint."})
        except PermissionError as error:
            self.respond(401, {"error": str(error), "needsAuth": True})
        except VH2Conflict as error:
            self.respond(409, {"error": str(error)})
        except (KeyError, ValueError) as error:
            self.respond(400, {"error": str(error)})
        except Exception as error:
            self.respond(500, {"error": str(error)})

    def do_POST(self) -> None:
        if not self.origin_allowed():
            return self.respond(403, {"error": "Origin not allowed."})
        try:
            parsed_path = urllib.parse.urlparse(self.path).path
            if not self.remote_surface_allowed(parsed_path):
                return
            if parsed_path.startswith("/living-worlds/"):
                if not self.kokoro_local_allowed():
                    return self.respond(403, {"error": "Living World files are local-only."})
                length = int(self.headers.get("Content-Length", "0") or 0)
                if length < 1 or length > LIVING_WORLD_MAX_ARCHIVE:
                    return self.respond(413, {"error": "Living World request exceeds its size limit."})
                raw = self.rfile.read(length)
                if len(raw) != length:
                    return self.respond(400, {"error": "Incomplete Living World request."})
                if parsed_path == "/living-worlds/save":
                    data = json.loads(raw)
                    if not isinstance(data, dict):
                        raise ValueError("Living World request must be an object.")
                    return self.respond(200, LIVING_WORLD_STORE.save(data.get("world"), data.get("timeline")))
                if parsed_path == "/living-worlds/import-preview":
                    return self.respond(200, LIVING_WORLD_STORE.preview_import(raw))
                if parsed_path == "/living-worlds/delete":
                    data = json.loads(raw)
                    if not isinstance(data, dict):
                        raise ValueError("Living World request must be an object.")
                    return self.respond(200, {"deleted": LIVING_WORLD_STORE.delete(
                        data.get("worldId"), data.get("timelineId"))})
                return self.respond(404, {"error": "Unknown Living World endpoint."})
            if parsed_path == "/api/tts/elevenlabs":
                from virtual_humans.backend import elevenlabs
                host = urllib.parse.urlsplit("//" + self.headers.get("Host", "")).hostname
                if not self.kokoro_local_allowed() or host not in {"127.0.0.1", "localhost", "::1"}:
                    return self.respond(403, {"error": "Open Horde Studio on localhost to use ElevenLabs."})
                if self.headers.get_content_type() != "application/json":
                    return self.respond(415, {"error": "Expected a JSON request."})
                if int(self.headers.get("Content-Length", "0") or 0) > 3 * 1024 * 1024:
                    return self.respond(413, {"error": "Voice request is too large."})
                try:
                    result = elevenlabs.handle(sys.modules[__name__], self.read_json())
                except elevenlabs.VoiceError as error:
                    return self.respond(error.status, {"error": str(error)})
                except Exception:
                    return self.respond(500, {"error": "Could not process this voice request. Check the local bridge."})
                if isinstance(result, bytes):
                    return self.respond_bytes(200, result, "audio/mpeg")
                return self.respond(200, result)
            if parsed_path == "/api/tts/select":
                if not self.kokoro_local_allowed():
                    return self.respond(403, {"error": "TTS management is local-only."})
                selection = self.read_json()
                provider = selection.get("provider")
                set_tts_provider(provider, selection.get("model"))
                return self.respond(200, {"provider": provider, "model": selected_tts_model()})
            if parsed_path in {"/api/tts/install", "/api/tts/uninstall", "/api/tts/ming/synthesize", "/api/tts/ming/reference", "/api/tts/ming/purge-references", "/api/tts/world-audio/delete"}:
                if not self.kokoro_local_allowed():
                    return self.respond(403, {"error": "TTS management is local-only."})
                limit = 12 * 1024 * 1024 if parsed_path.endswith("/reference") else 16384
                if int(self.headers.get("Content-Length", "0") or 0) > limit:
                    return self.respond(413, {"error": "TTS request is too large."})
                data = self.read_json()
                if parsed_path == "/api/tts/world-audio/delete":
                    return self.respond(200, {"deleted": tts_management.purge_world_audio(data.get("worldId"))})
                if parsed_path.endswith("/purge-references"):
                    return self.respond(200, {"deleted": tts_management.purge_references()})
                if parsed_path.endswith("/reference"):
                    return self.respond(200, {"referenceId": tts_management.save_reference(data.get("wav"))})
                if parsed_path == "/api/tts/ming/synthesize":
                    if selected_tts_provider() != "ming":
                        return self.respond(409, {"error": "Ming is not the active TTS provider."})
                    model = data.get("model", "0.5b")
                    if model != selected_tts_model():
                        return self.respond(409, {"error": "The requested Ming model is not selected."})
                    if not tts_management.status("ming", model)["installed"]:
                        return self.respond(503, {"error": f"Ming {model} is not installed and audio tested."})
                    wav = tts_management.synthesize_ming(data.get("text"), data.get("profile"),
                                                         model, data.get("worldId"))
                    self.send_response(200)
                    self.cors()
                    self.send_header("Content-Type", "audio/wav")
                    self.send_header("Content-Length", str(len(wav)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    self.wfile.write(wav)
                    return
                provider, model = data.get("provider"), data.get("model", "0.5b")
                if parsed_path == "/api/tts/install":
                    return self.respond(200, tts_management.install(provider, model))
                active_target = (selected_tts_provider() == provider
                                 and (provider != "ming" or model == selected_tts_model()))
                if active_target:
                    set_tts_provider("none")
                return self.respond(200, tts_management.uninstall(provider, model,
                                                                 stop_active=active_target))
            if parsed_path == "/worlds/bind-turn":
                if int(self.headers.get("Content-Length", "0") or 0) > 2 * 1024 * 1024:
                    return self.respond(413, {"error": "World turn binding exceeds 2 MB."})
                node = always_on_runtime._node_path()
                if not node:
                    return self.respond(503, {"error": "World turn binding requires Node.js 18+."})
                result = subprocess.run(
                    [node, str(APP_DIR / "worlds/turn-binding-worker.js")],
                    input=json.dumps(self.read_json()), text=True, encoding="utf-8",
                    capture_output=True, timeout=15, cwd=APP_DIR,
                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                if not result.stdout:
                    raise RuntimeError("World turn binding worker did not return a result.")
                return self.respond(200, json.loads(result.stdout))
            if parsed_path in {"/api/tts/kokoro/tags_to_formula", "/api/tts/kokoro/text_to_profile",
                               "/api/tts/kokoro/synthesize"}:
                if not self.kokoro_local_allowed():
                    return self.respond(403, {"error": "Kokoro TTS is local-only."})
                if not KOKORO_AVAILABLE and not tts_management.status("kokoro")["installed"]:
                    return self.respond(503, {"error": KOKORO_IMPORT_ERROR})
                if int(self.headers.get("Content-Length", "0") or 0) > 16384:
                    return self.respond(413, {"error": "Kokoro request is too large."})
                data = self.read_json()
                tags = data.get("tags", [])
                if not isinstance(tags, list) or len(tags) > 20:
                    raise ValueError("tags must be an array of at most 20 values")
                if parsed_path.endswith("tags_to_formula"):
                    return self.respond(200, kokoro_tags_to_formula(tags))
                if parsed_path.endswith("text_to_profile"):
                    profile = kokoro_text_to_profile(data.get("text", ""))
                    character_id = data.get("character_id")
                    if character_id is not None:
                        if not isinstance(character_id, str) or not character_id.strip() or len(character_id) > 160:
                            raise ValueError("character_id must be a non-empty string of at most 160 characters")
                        profile["character_id"] = character_id
                    return self.respond(200, profile)
                if selected_tts_provider() != "kokoro":
                    return self.respond(409, {"error": "Kokoro TTS is not the active provider."})
                text = data.get("text", "")
                if not isinstance(text, str) or not text.strip() or len(text) > 1000:
                    raise ValueError("text must be 1–1000 characters")
                gpu = data.get("gpu", False)
                if not isinstance(gpu, bool):
                    raise ValueError("gpu must be a boolean")
                character_id = data.get("character_id")
                if not isinstance(character_id, str) or not character_id.strip() or len(character_id) > 160:
                    raise ValueError("character_id must be a non-empty string of at most 160 characters")
                try:
                    with KOKORO_SYNTH_LOCK:
                        if tts_management.status("kokoro")["installed"]:
                            if tags:
                                from virtual_humans.backend.kokoro_text2voice import tags_to_formula
                                data = {**data, **tags_to_formula(tags)}
                            wav = tts_management.synthesize_kokoro(data)
                        elif tags:
                            wav, _ = kokoro_synthesize_from_tags(
                                text, tags, data.get("speed"), data.get("lang", "a"),
                                gpu=gpu, pitch=data.get("pitch"),
                                effects=data.get("effects"), character_id=character_id)
                        else:
                            wav = kokoro_synthesize_wav_bytes(
                                text, data.get("formula", "af_heart:100"),
                                data.get("speed", 1.0), data.get("lang", "a"),
                                gpu=gpu, pitch=data.get("pitch", 0),
                                effects=data.get("effects"), character_id=character_id)
                except RuntimeError as error:
                    return self.respond(503, {"error": str(error), "gpu_requested": gpu})
                self.send_response(200)
                self.cors()
                self.send_header("Content-Type", "audio/wav")
                self.send_header("Content-Length", str(len(wav)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(wav)
                return
            if parsed_path.startswith("/world-bgm/assets/") or parsed_path.startswith("/world-bgm/delete/"):
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "BGM files can be changed only on this device."})
                origin = self.headers.get("Origin", "")
                if origin and urllib.parse.urlparse(origin).netloc != self.headers.get("Host", ""):
                    return self.respond(403, {"error": "BGM changes require the local app origin."})
                saving = parsed_path.startswith("/world-bgm/assets/")
                prefix = "/world-bgm/assets/" if saving else "/world-bgm/delete/"
                name = bgm_asset_name(parsed_path, prefix)
                target = BGM_ASSET_DIR / name
                if saving:
                    length = int(self.headers.get("Content-Length", "0"))
                    if not 0 < length <= 100 * 1024 * 1024:
                        raise ValueError("Choose an audio file smaller than 100 MB.")
                    audio = self.rfile.read(length)
                    if len(audio) != length:
                        raise ValueError("The audio upload was incomplete.")
                    BGM_ASSET_DIR.mkdir(parents=True, exist_ok=True)
                    try:
                        with target.open("xb") as output:
                            output.write(audio)
                    except FileExistsError:
                        return self.respond(409, {"error": "A BGM file with this name already exists."})
                    except Exception:
                        target.unlink(missing_ok=True)
                        raise
                    return self.respond(201, {"src": f"assets/bgm/{name}"})
                try:
                    target.unlink()
                except FileNotFoundError:
                    return self.respond(404, {"error": "BGM file not found."})
                return self.respond(200, {"deleted": f"assets/bgm/{name}"})
            if parsed_path == "/vh2/mirror":
                if REMOTE_VH2_MODE or not self.client_is_loopback():
                    return self.respond(403,{"error":"Local mirrors can be updated only on this device."})
                length=int(self.headers.get("Content-Length","0"))
                if not 0<length<=256*1024*1024:raise ValueError("Choose a world archive smaller than 256 MB.")
                query=urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                world_id=query.get("worldId",[""])[0]
                try:return self.respond(200,store_vh2_mirror(world_id,self.rfile.read(length)))
                except VH2Conflict as error:return self.respond(409,{"error":str(error)})
            if parsed_path == "/vh2/mirror/promote":
                if REMOTE_VH2_MODE or not self.client_is_loopback():
                    return self.respond(403,{"error":"Local mirrors can be promoted only on this device."})
                query=urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                world_id=query.get("worldId",[""])[0];companion_id=query.get("companionId",[""])[0];import_id=query.get("importId",[""])[0]
                status=vh2_mirror_status(world_id)
                if not status.get("available"):return self.respond(404,{"error":status.get("error") or "No local mirror is available for this life."})
                archive_path,_=vh2_mirror_paths(world_id)
                from virtual_humans.backend import vh2_backup
                try:return self.respond(200,vh2_backup.restore_character(get_vh2_service(),{"archives":[{"worldId":world_id,"data":archive_path.read_bytes()}],"companionId":companion_id,"importId":import_id}))
                except VH2Conflict as error:return self.respond(409,{"error":str(error)})
            if parsed_path in {"/vh2/migration/preview", "/vh2/migration/checkpoint"}:
                if not self.vh2_access_allowed():
                    return self.respond(403, {"error": "VH2 migration is not authorized."})
                body = self.read_json()
                if parsed_path.endswith("preview"):
                    return self.respond(200, inspect_archive(body.get("sourceText")))
                try:
                    return self.respond(200, get_vh2_service().checkpoint(body.get("sourceText"), body.get("expectedDigest")))
                except VH2Conflict as error:
                    return self.respond(409, {"error": str(error)})
            if parsed_path == "/vh2/agency-pause":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"Agency control is not authorized."})
                from virtual_humans.backend import vh2_controls
                return self.respond(200,vh2_controls.settings(get_vh2_service(),self.read_json().get('paused')))
            if parsed_path == "/vh2/workspace/restore":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"Workspace restore is not authorized."})
                length=int(self.headers.get("Content-Length","0"))
                if not 0<length<=256*1024*1024:raise ValueError("Workspace timeline data exceeds 256 MB.")
                from virtual_humans.backend import vh2_backup
                try:return self.respond(200,vh2_backup.restore_workspace(get_vh2_service(),json.loads(self.rfile.read(length))))
                except VH2Conflict as error:return self.respond(409,{"error":str(error)})
            if parsed_path == "/vh2/workspace/restore-checkpoints":
                # A full local installation restore may span several gigabytes
                # of media. Never expose the batch endpoint through a private
                # host's reverse proxy, and never buffer the upload in RAM.
                if REMOTE_VH2_MODE or not self.client_is_loopback():return self.respond(403,{"error":"Workspace checkpoint restore is local-only."})
                from virtual_humans.backend import vh2_backup
                length=int(self.headers.get("Content-Length","0"))
                media_type=self.headers.get("Content-Type","").split(";",1)[0].strip().lower()
                if media_type!="application/zip" or not 0<length<=vh2_backup.MAX_WORKSPACE_CHECKPOINT_UPLOAD:
                    raise ValueError("The workspace checkpoint package is missing or exceeds the 4 GB limit.")
                import tempfile
                with tempfile.TemporaryFile() as upload:
                    remaining=length
                    while remaining:
                        chunk=self.rfile.read(min(1024*1024,remaining))
                        if not chunk:raise ValueError("Incomplete workspace checkpoint upload.")
                        upload.write(chunk);remaining-=len(chunk)
                    upload.seek(0)
                    try:return self.respond(200,vh2_backup.restore_checkpoint_workspace(get_vh2_service(),upload))
                    except VH2Conflict as error:return self.respond(409,{"error":str(error)})
            if parsed_path == "/vh2/character/restore":
                if not self.vh2_access_allowed():return self.respond(403,{'error':'Character restore is not authorized.'})
                from virtual_humans.backend import vh2_backup
                length=int(self.headers.get('Content-Length','0'));binary=self.headers.get('Content-Type','').split(';',1)[0].strip().lower()=='application/zip'
                limit=vh2_backup.MAX_CHARACTER_UPLOAD if binary else 256*1024*1024
                if not 0<length<=limit:raise ValueError('Character life upload exceeds the supported limit.')
                try:
                    if binary:
                        import tempfile
                        # A real temporary file supports ZIP's seekable API on
                        # Python 3.9 as well as newer runtimes, without buffering
                        # the complete binary upload in memory.
                        with tempfile.TemporaryFile() as upload:
                            remaining=length
                            while remaining:
                                chunk=self.rfile.read(min(1024*1024,remaining))
                                if not chunk:raise ValueError('Incomplete character life upload.')
                                upload.write(chunk);remaining-=len(chunk)
                            upload.seek(0);body=vh2_backup.read_character_package(upload)
                    else:body=json.loads(self.rfile.read(length))
                    return self.respond(200,vh2_backup.restore_character(get_vh2_service(),body))
                except VH2Conflict as error:return self.respond(409,{'error':str(error)})
            if parsed_path == "/vh2/restore":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"VH2 restore is not authorized."})
                length=int(self.headers.get("Content-Length","0"))
                from virtual_humans.backend import vh2_backup
                media_type=self.headers.get('Content-Type','').split(';',1)[0].strip().lower()
                checkpoint=media_type=='application/vnd.horde.vh2-transfer+zip'
                limit=vh2_backup.MAX_TRANSFER_ARCHIVE if checkpoint else vh2_backup.MAX_COMPRESSED
                if not 0<length<=limit:raise ValueError("The life archive exceeds the supported transfer limit.")
                try:
                    if checkpoint:
                        import tempfile
                        # Receive to a seekable temporary file. Neither the
                        # request body nor the restored media collection is
                        # held as one giant Python bytes object.
                        with tempfile.TemporaryFile() as upload:
                            remaining=length
                            while remaining:
                                chunk=self.rfile.read(min(1024*1024,remaining))
                                if not chunk:raise ValueError('Incomplete VH2 transfer checkpoint.')
                                upload.write(chunk);remaining-=len(chunk)
                            upload.seek(0)
                            return self.respond(200,vh2_backup.restore(get_vh2_service(),upload))
                    return self.respond(200,vh2_backup.restore(get_vh2_service(),self.rfile.read(length)))
                except VH2Conflict as error:return self.respond(409,{"error":str(error)})
            if parsed_path == "/vh2/restore-copy":
                # This endpoint deliberately creates a new local identity. It
                # must never become reachable through a reverse proxy, whose
                # upstream socket would otherwise appear to be loopback.
                if REMOTE_VH2_MODE or not self.client_is_loopback():return self.respond(403,{"error":"Copy restore is available only on the receiving device."})
                length=int(self.headers.get("Content-Length","0"))
                if not 0<length<=256*1024*1024:raise ValueError("Choose a world archive smaller than 256 MB.")
                query=urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                world_id=query.get("worldId",[""])[0];companion_id=query.get("companionId",[""])[0];import_id=query.get("importId",[""])[0]
                from virtual_humans.backend import vh2_backup
                try:return self.respond(200,vh2_backup.restore_character(get_vh2_service(),{"archives":[{"worldId":world_id,"data":self.rfile.read(length)}],"companionId":companion_id,"importId":import_id}))
                except VH2Conflict as error:return self.respond(409,{"error":str(error)})
            if parsed_path == "/vh2/open-flight-route":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"Travel setup is not authorized."})
                from virtual_humans.backend import vh2_open_airports
                return self.respond(200,vh2_open_airports.route(get_vh2_service(),self.read_json()))
            if parsed_path == "/vh2/feed-preview":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"Feed preview is not authorized."})
                from virtual_humans.backend import vh2_feed_discovery
                return self.respond(200,vh2_feed_discovery.preview(self.read_json()))
            if parsed_path == "/vh2/feed-discovery":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"Feed discovery is not authorized."})
                from virtual_humans.backend import vh2_feed_discovery
                return self.respond(200,vh2_feed_discovery.discover(self.read_json()))
            if parsed_path == "/vh2/ticketmaster-provider":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"VH2 settings are not authorized."})
                from virtual_humans.backend import vh2_ticketmaster
                return self.respond(200,vh2_ticketmaster.settings(get_vh2_service(),self.read_json()))
            if parsed_path == "/vh2/flight-provider":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"VH2 settings are not authorized."})
                from virtual_humans.backend import vh2_flights
                return self.respond(200,vh2_flights.settings(get_vh2_service(),self.read_json()))
            if parsed_path == "/vh2/image-provider":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"VH2 settings are not authorized."})
                from virtual_humans.backend import vh2_workers
                return self.respond(200,vh2_workers.settings(get_vh2_service(),self.read_json()))
            if parsed_path == "/vh2/dialogue-provider":
                if not self.vh2_access_allowed():
                    return self.respond(403, {"error": "VH2 settings are not authorized."})
                body=self.read_json()
                provider=get_vh2_service().dialogue_provider
                return self.respond(200, provider.disable(body['disableScope']) if 'disableScope' in body else provider.save(body))
            if parsed_path == "/vh2/world-packs":
                if not self.vh2_access_allowed():return self.respond(403,{"error":"World library is not authorized."})
                from virtual_humans.backend import vh2_world_packs
                return self.respond(200,vh2_world_packs.library(get_vh2_service(),self.read_json()))
            if parsed_path == "/vh2/command":
                if not self.vh2_access_allowed():
                    return self.respond(403, {"error": "VH2 world access is not authorized."})
                try:
                    return self.respond(200, get_vh2_service().command(self.read_json()))
                except VH2Conflict as error:
                    return self.respond(409, {"error": str(error)})
            if parsed_path == "/vh2/storage/optimize":
                if not self.vh2_access_allowed():
                    return self.respond(403,{"error":"VH2 storage maintenance is not authorized."})
                query=urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                world_id=query.get("worldId",[""])[0]
                try:return self.respond(200,get_vh2_service().optimize_storage(world_id))
                except VH2Conflict as error:return self.respond(409,{"error":str(error)})
            if parsed_path == "/maps/settings":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Maps settings are loopback-only."})
                return self.respond(200, update_maps_settings(self.read_json()))
            if parsed_path in {"/maps/search", "/maps/route"}:
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Maps access is loopback-only."})
                return self.respond(200, maps_request(parsed_path.rsplit("/", 1)[-1], self.read_json()))
            if parsed_path == "/shutdown":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Server shutdown is loopback-only."})
                always_on_runtime.stop()
                multiplayer_runtime.shutdown()
                self.respond(200, {"ok": True, "stopping": True})
                # Finish the HTTP response before ending serve_forever so the
                # browser can show an intentional stopped state, not a network
                # failure. This does not delete settings, saves or model caches.
                threading.Thread(target=self.server.shutdown, daemon=True).start()
                return
            if parsed_path == "/multiplayer/rooms":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Only the host device can create a room."})
                return self.respond(200, multiplayer_runtime.create_room(self.read_json()))
            if parsed_path in {"/multiplayer/join", "/multiplayer/state", "/multiplayer/submit", "/multiplayer/propose",
                               "/multiplayer/vote", "/multiplayer/commit", "/multiplayer/resolve",
                               "/multiplayer/close", "/multiplayer/sheet", "/multiplayer/roll", "/multiplayer/gm"}:
                body = self.read_json()
                host_only = parsed_path in {"/multiplayer/commit", "/multiplayer/resolve", "/multiplayer/close", "/multiplayer/gm"}
                if host_only and not self.client_is_loopback():
                    return self.respond(403, {"error": "Host control is loopback-only."})
                if parsed_path == "/multiplayer/join":
                    result = multiplayer_runtime.join(body)
                elif parsed_path == "/multiplayer/state":
                    result = multiplayer_runtime.state(body)
                elif parsed_path == "/multiplayer/submit":
                    result = multiplayer_runtime.submit(body)
                elif parsed_path == "/multiplayer/propose":
                    result = multiplayer_runtime.propose(body)
                elif parsed_path == "/multiplayer/vote":
                    result = multiplayer_runtime.vote(body)
                elif parsed_path == "/multiplayer/sheet":
                    result = multiplayer_runtime.update_sheet(body)
                elif parsed_path == "/multiplayer/roll":
                    result = multiplayer_runtime.roll(body)
                elif parsed_path == "/multiplayer/gm":
                    result = multiplayer_runtime.gm_update(body)
                elif parsed_path == "/multiplayer/commit":
                    result = multiplayer_runtime.commit(body)
                elif parsed_path == "/multiplayer/resolve":
                    result = multiplayer_runtime.resolve_proposal(body, body.get("snapshot"))
                else:
                    result = multiplayer_runtime.close_room(body)
                return self.respond(200, result)
            if parsed_path.startswith("/always-on/") and not self.client_is_loopback():
                return self.respond(403, {"error": "Always-on control is loopback-only."})
            if parsed_path == "/always-on/sync":
                return self.respond(200, always_on_runtime.sync(self.read_json()))
            if parsed_path == "/always-on/events":
                body = self.read_json()
                return self.respond(200, {"events": always_on_runtime.pending_events(str(body.get("clientId") or ""))})
            if parsed_path == "/always-on/ack":
                body = self.read_json()
                ids = body.get("eventIds") if isinstance(body.get("eventIds"), list) else []
                return self.respond(200, always_on_runtime.acknowledge(ids))
            if parsed_path == "/always-on/pause":
                body = self.read_json()
                return self.respond(200, always_on_runtime.pause(str(body.get("reason") or "paused by user")))
            if parsed_path == "/always-on/stop":
                return self.respond(200, always_on_runtime.stop())
            if parsed_path == "/google-image/generate":
                if not self.client_is_loopback():return self.respond(403,{"error":"Image generation is loopback-only."})
                body=self.read_json();service=get_vh2_service()
                from virtual_humans.backend import vh2_workers; from virtual_humans.backend import vh2_image_adapters
                with service.connect() as db:row=vh2_workers.current(db,body.get('scope'))
                if not row:raise ValueError("Save a Google image connection first.")
                config=json.loads(row['config'])
                if config.get('provider')!='gemini' or not row['api_key']:raise ValueError("Save your Google API key in the photo settings first.")
                refs=body.get('references',[])
                if not isinstance(refs,list) or len(refs)>config.get('maxReferences',14) or any(not isinstance(r,str) or not re.fullmatch(r'data:image/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+',r) for r in refs):raise ValueError("Google references must be supported base64 images within the model reference limit.")
                prompt=body.get('prompt')
                if not isinstance(prompt,str) or not 1<=len(prompt)<=32000:raise ValueError("Enter an image prompt up to 32,000 characters.")
                model=body.get('model') or config['model']
                if not isinstance(model,str) or not 1<=len(model)<=200:raise ValueError("Choose a Google image model.")
                return self.respond(200,{"image":vh2_image_adapters.gemini({**config,'model':model},row['api_key'],{'prompt':prompt,'input_references':[{'image_url':{'url':r}} for r in refs]})})
            if parsed_path == "/local-image/comfy/generate":
                body = self.read_json()
                return self.respond(200, {"image": comfy_generate(body)})
            if parsed_path == "/local-image/openai/generate":
                body = self.read_json()
                return self.respond(200, {"image": openai_local_generate(body)})
            if parsed_path == "/fal/video/generate":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Video Adventure generation is loopback-only."})
                return self.respond(200, generate_fal_video(self.read_json()))
            if parsed_path == "/fal/image/generate":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Fal image generation is loopback-only."})
                return self.respond(200, generate_fal_image(self.read_json()))
            if parsed_path == "/fal/video/jobs":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Video Adventure generation is loopback-only."})
                return self.respond(202, submit_fal_video_job(self.read_json()))
            cancel_match = re.fullmatch(r"/fal/video/jobs/([a-f0-9]{32})/cancel", parsed_path)
            if cancel_match:
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Video Adventure generation is loopback-only."})
                return self.respond(200, cancel_fal_video_job(cancel_match.group(1)))
            if parsed_path == "/fal/video/test":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Fal connection testing is loopback-only."})
                return self.respond(200, test_fal_connection(self.read_json()))
            if parsed_path == "/fal/video/delete":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Video Adventure media deletion is loopback-only."})
                return self.respond(200, delete_fal_videos(self.read_json()))
            if parsed_path == "/hotapi/video/jobs":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Spicy Video Adventure generation is loopback-only."})
                return self.respond(202, submit_hotapi_video_job(self.read_json()))
            hotapi_cancel_match = re.fullmatch(r"/hotapi/video/jobs/([a-f0-9]{32})/cancel", parsed_path)
            if hotapi_cancel_match:
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "Spicy Video Adventure generation is loopback-only."})
                return self.respond(200, cancel_hotapi_video_job(hotapi_cancel_match.group(1)))
            if parsed_path == "/hotapi/video/test":
                if not self.client_is_loopback():
                    return self.respond(403, {"error": "HotAPI connection testing is loopback-only."})
                return self.respond(200, test_hotapi_connection(self.read_json()))
            if parsed_path == "/media/fetch":
                body = self.read_json()
                return self.respond(200, {"image": download_image(safe_remote_image_url(body.get("url")))})
            if parsed_path == "/local-image/status":
                body = self.read_json()
                comfy_base = loopback_base_url(body.get("comfyBaseUrl"), 8188)
                image_base = loopback_base_url(body.get("imageBaseUrl"), 7860)
                try:
                    comfy_status, _, _ = http_request(comfy_base + "/system_stats", timeout=8)
                    comfy_error = ""
                except Exception as error:
                    comfy_status, comfy_error = 0, str(error)
                image_headers = {"Accept": "application/json"}
                if str(body.get("imageApiKey") or "").strip():
                    image_headers["Authorization"] = f"Bearer {str(body['imageApiKey']).strip()}"
                try:
                    image_status, _, _ = http_request(image_base + "/models", headers=image_headers, timeout=8)
                    image_error = ""
                except Exception as error:
                    image_status, image_error = 0, str(error)
                return self.respond(200, {
                    "comfy": 200 <= comfy_status < 300,
                    "comfyStatus": comfy_status,
                    "comfyError": comfy_error,
                    "openaiImage": 200 <= image_status < 300,
                    "openaiImageStatus": image_status,
                    "openaiImageError": image_error,
                })
            provider_id, action = self.provider_from_path()
            body = self.read_json()
            if action == "connect":
                if provider_status(provider_id)["connected"]:
                    try:
                        tools = list_tools(provider_id)
                        return self.respond(200, {"connected": True, "toolCount": len(tools)})
                    except Exception:
                        update_provider_record(provider_id, {"tokens": {}})
                        mcp_sessions.pop(provider_id, None)
                return self.respond(200, {"connected": False, "authUrl": begin_oauth(provider_id)})
            if action == "disconnect":
                update_provider_record(provider_id, None)
                mcp_sessions.pop(provider_id, None)
                return self.respond(200, {"connected": False})
            if action in {"call", "generate"}:
                tool = str(body.get("tool") or "").strip()
                arguments = body.get("arguments")
                if not tool or not isinstance(arguments, dict):
                    return self.respond(400, {"error": "tool and arguments are required."})
                if action == "generate" and provider_id == "higgsfield":
                    arguments = prepare_higgsfield_references(arguments)
                if action == "generate" and provider_id == "magnific":
                    arguments = prepare_magnific_references(arguments)
                result = call_tool(provider_id, tool, arguments)
                if action == "generate":
                    if provider_id == "magnific":
                        result = wait_magnific_image(result)
                    if provider_id == "higgsfield":
                        result = wait_higgsfield_image(result)
                    image, source = result_image(result)
                    return self.respond(200, {"image": image, "source": source})
                return self.respond(200, {"result": result})
            return self.respond(404, {"error": "Unknown bridge endpoint."})
        except PermissionError as error:
            self.respond(401, {"error": str(error), "needsAuth": True})
        except (KeyError, ValueError) as error:
            self.respond(400, {"error": str(error)})
        except Exception as error:
            self.respond(500, {"error": str(error)})


def main() -> None:
    if REMOTE_VH2_MODE:
        if len(REMOTE_VH2_ACCESS_TOKEN) < 32:
            raise RuntimeError("HORDE_VH2_ACCESS_TOKEN must contain at least 32 characters in remote mode.")
        if not REMOTE_VH2_ALLOWED_ORIGINS:
            raise RuntimeError("HORDE_VH2_ALLOWED_ORIGINS must list the exact Horde Studio browser origin in remote mode.")
    configured_port = PORT
    select_runtime_port(configured_port)
    app_url = f"http://{HOST}:{PORT}/"
    try:
        server = ThreadingHTTPServer((LISTEN_HOST, PORT), BridgeHandler)
    except OSError as error:
        if REMOTE_VH2_MODE:
            raise
        if error.errno not in {errno.EADDRINUSE, 48, 98, 10048}:
            raise
        try:
            status, _, raw = http_request(app_url + "health", timeout=3)
            health = json.loads(raw.decode("utf-8")) if raw else {}
        except Exception:
            health, status = {}, 0
        is_horde_bridge = status == 200 and health.get("service") == "Horde Studio MCP Bridge"
        same_release = is_horde_bridge \
            and health.get("appInstance") == APP_INSTANCE_ID \
            and health.get("build") == BRIDGE_BUILD
        if same_release:
            print(f"This Horde Studio release is already running on {app_url}")
            if "--open" in sys.argv:
                import webbrowser
                webbrowser.open(app_url)
            return
        if not is_horde_bridge:
            raise RuntimeError(
                f"Horde Studio must use its stable storage address {app_url}, but another application owns that port. "
                "Close that application or set HORDE_SERVER_PORT to one fixed alternative port."
            ) from error
        # Portable releases used to move to the next free port when an older
        # copy was running. Browser databases are origin-scoped, so that looked
        # exactly like every World had reset. Replace the old local bridge and
        # keep the stable origin instead.
        status, _, _ = http_request(app_url + "shutdown", method="POST", body=b"{}", timeout=3)
        if status != 200:
            raise RuntimeError(f"Could not stop the older Horde Studio process on {app_url}.") from error
        deadline = time.time() + 5
        while True:
            try:
                server = ThreadingHTTPServer((LISTEN_HOST, PORT), BridgeHandler)
                break
            except OSError as retry_error:
                if time.time() >= deadline:
                    raise RuntimeError(
                        f"The older Horde Studio process did not release {app_url}. Close it and launch again."
                    ) from retry_error
                time.sleep(0.1)
    app_url = f"http://{HOST}:{PORT}/"
    start_optional_kokoro_tts()
    listen_info = f"{LISTEN_HOST}:{PORT}" if LISTEN_HOST != HOST else str(PORT)
    print(f"Horde Studio {'private VH2 self-host' if REMOTE_VH2_MODE else 'bridge'} listening on {listen_info}")
    vh2_warmup_timer = None
    if (CONFIG_DIR / "vh2-worlds.sqlite").exists():
        # The HTTP socket is already bound. Enter serve_forever first so the
        # browser can receive index.html immediately; migrations and worker
        # startup happen just behind it. get_vh2_service() is locked, so an
        # unusually fast first VH2 request safely joins this same warm-up.
        # Local databases can hold years of append-only events and many GB of
        # photo assets. Give the browser time to receive, parse and paint the
        # shell before SQLite initialization competes for CPU/disk. Remote mode
        # has no browser launch, so it can warm almost immediately.
        warmup_delay = 0.1 if REMOTE_VH2_MODE else 1.5
        vh2_warmup_timer = threading.Timer(warmup_delay, warm_vh2_service)
        vh2_warmup_timer.daemon = True
        vh2_warmup_timer.start()
    if REMOTE_VH2_MODE:
        print("Remote mode exposes authenticated VH2 routes only; put this service behind HTTPS.")
    else:
        print(f"Open in browser: {app_url}")
        print(f"OAuth callback: {CALLBACK_URL}")
        print(f"Credentials: {AUTH_FILE} (owner-only)")
    if "--open" in sys.argv:
        import webbrowser
        threading.Timer(0.45, lambda: webbrowser.open(app_url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Horde Studio…")
    finally:
        if vh2_warmup_timer is not None:
            vh2_warmup_timer.cancel()
        always_on_runtime.stop()
        if vh2_service is not None:
            vh2_service.close()
        multiplayer_runtime.shutdown()
        stop_optional_kokoro_tts()
        server.server_close()


if __name__ == "__main__":
    main()
