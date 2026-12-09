"""Versioned, atomic, per-timeline Living World files and portable ZIPs.

The browser's IndexedDB transaction remains the gameplay commit boundary. This
module mirrors only committed states; all file writes are atomic and media is
content-addressed across timelines.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import io
import json
import os
from pathlib import Path
import re
import tempfile
import threading
from datetime import datetime, timezone
import zipfile

FORMAT = "horde-living-world"
VERSION = 1
ARCHIVE_FORMAT = "horde-living-world-export"
MAX_ARCHIVE = 512 * 1024 * 1024
MAX_ENTRY = 256 * 1024 * 1024
MAX_FILES = 10000
MAX_DEPTH = 128
DATA_URL = re.compile(r"^data:([a-z0-9.+-]+/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]*={0,2})$", re.I | re.S)
SAFE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,159}$")
MEDIA_REF = "$livMedia"
_LOCK = threading.RLock()
LOCAL_BGM = re.compile(r"^/?assets/bgm/([A-Za-z0-9][A-Za-z0-9._-]*\.(?:ogg|mp3|wav|flac))$", re.I)
BG_MIME = {"ogg": "audio/ogg", "mp3": "audio/mpeg", "wav": "audio/wav", "flac": "audio/flac"}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _require_id(value: object, label: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value) or value in {".", ".."}:
        raise ValueError(f"Invalid {label}.")
    return value


def _filename(world_id: str, timeline_id: str) -> str:
    digest = hashlib.sha256(f"{world_id}\0{timeline_id}".encode()).hexdigest()
    return f"{digest}.liv_world"


def _media_path(raw: bytes, mime: str) -> str:
    kind = "images" if mime.startswith("image/") else "audio" if mime.startswith("audio/") else "other"
    return f"media/{kind}/{hashlib.sha256(raw).hexdigest()}.bin"


def _atomic_write(target: Path, raw: bytes) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=".liv-", suffix=".tmp", dir=target.parent)
    try:
        with os.fdopen(fd, "wb") as output:
            output.write(raw)
            output.flush()
            os.fsync(output.fileno())
        os.replace(name, target)
    finally:
        if os.path.exists(name):
            os.unlink(name)


def _walk_media(value: object, media: dict[str, tuple[bytes, str]], depth: int = 0) -> object:
    if depth > MAX_DEPTH:
        raise ValueError("Living World data is nested too deeply.")
    if isinstance(value, str):
        if not value.startswith("data:"):
            return value
        match = DATA_URL.fullmatch(value)
        if not match:
            raise ValueError("Invalid embedded media data URL.")
        mime = match.group(1).lower()
        try:
            raw = base64.b64decode(match.group(2), validate=True)
        except binascii.Error as error:
            raise ValueError("Invalid embedded media encoding.") from error
        if len(raw) > MAX_ENTRY:
            raise ValueError("One media asset exceeds the 256 MB limit.")
        path = _media_path(raw, mime)
        media[path] = (raw, mime)
        return {MEDIA_REF: path, "mime": mime}
    if isinstance(value, list):
        return [_walk_media(child, media, depth + 1) for child in value]
    if isinstance(value, dict):
        if any(key in {"__proto__", "prototype", "constructor", MEDIA_REF} for key in value):
            raise ValueError("Unsafe or reserved Living World field.")
        return {key: _walk_media(child, media, depth + 1) for key, child in value.items()}
    if value is None or isinstance(value, (bool, int, float)):
        return value
    raise ValueError("Unsupported Living World value.")


def _validate_state(world: object, timeline: object) -> tuple[str, str]:
    if not isinstance(world, dict) or not isinstance(timeline, dict):
        raise ValueError("World and timeline must be objects.")
    world_id = _require_id(world.get("id"), "world id")
    timeline_id = _require_id(timeline.get("id"), "timeline id")
    if not isinstance(world.get("name"), str) or not world["name"]:
        raise ValueError("World name is missing.")
    if not isinstance(timeline.get("history"), list):
        raise ValueError("Timeline history is missing.")
    return world_id, timeline_id


def _embed_local_bgm(value: object, bgm_root: Path, depth: int = 0) -> object:
    if depth > MAX_DEPTH:
        raise ValueError("Living World data is nested too deeply.")
    if isinstance(value, list):
        return [_embed_local_bgm(child, bgm_root, depth + 1) for child in value]
    if isinstance(value, dict):
        result = {key: _embed_local_bgm(child, bgm_root, depth + 1) for key, child in value.items()}
        for key in ("bgm", "default_bgm"):
            bgm = result.get(key)
            if not isinstance(bgm, dict) or not isinstance(bgm.get("src"), str) or not bgm["src"]:
                continue
            source = bgm["src"]
            if source.startswith("data:"):
                continue
            match = LOCAL_BGM.fullmatch(source)
            if not match:
                raise ValueError(f"BGM source is not portable: {source[:160]}")
            target = (bgm_root / match.group(1)).resolve()
            if not target.is_relative_to(bgm_root.resolve()):
                raise ValueError("Unsafe BGM file path.")
            if target.stat().st_size > 100 * 1024 * 1024:
                raise ValueError("BGM file exceeds the 100 MB limit.")
            content = target.read_bytes()
            mime = BG_MIME[match.group(1).rsplit(".", 1)[-1].lower()]
            bgm["src"] = f"data:{mime};base64," + base64.b64encode(content).decode("ascii")
        return result
    return value


def _document(world: dict, timeline: dict, bgm_root: Path) -> tuple[dict, dict[str, tuple[bytes, str]]]:
    world_id, timeline_id = _validate_state(world, timeline)
    media: dict[str, tuple[bytes, str]] = {}
    encoded_world = _walk_media(_embed_local_bgm(world, bgm_root), media)
    encoded_timeline = _walk_media(_embed_local_bgm(timeline, bgm_root), media)
    if len(media) > MAX_FILES - 2:
        raise ValueError("Too many Living World media files.")
    document = {
        "format": FORMAT, "version": VERSION, "updatedAt": _now(),
        "worldId": world_id, "timelineId": timeline_id,
        "world": encoded_world, "timeline": encoded_timeline,
        "media": [{"path": path, "sha256": hashlib.sha256(raw).hexdigest(), "mime": mime,
                   "bytes": len(raw)} for path, (raw, mime) in sorted(media.items())],
    }
    return document, media


def _check_document(document: object) -> dict:
    if not isinstance(document, dict) or document.get("format") != FORMAT or document.get("version") != VERSION:
        raise ValueError("Unsupported .liv_world format or version.")
    world_id, timeline_id = _validate_state(document.get("world"), document.get("timeline"))
    if (document.get("worldId"), document.get("timelineId")) != (world_id, timeline_id):
        raise ValueError("Living World identity does not match its contents.")
    entries = document.get("media")
    if not isinstance(entries, list) or len(entries) > MAX_FILES - 2:
        raise ValueError("Invalid Living World media manifest.")
    paths = set()
    for entry in entries:
        if not isinstance(entry, dict) or not isinstance(entry.get("path"), str):
            raise ValueError("Invalid Living World media entry.")
        path = entry["path"]
        if not re.fullmatch(r"media/(images|audio|other)/[a-f0-9]{64}\.bin", path) or path in paths:
            raise ValueError("Unsafe or duplicate Living World media path.")
        paths.add(path)
        if entry.get("sha256") != path.rsplit("/", 1)[-1][:-4] or not isinstance(entry.get("mime"), str):
            raise ValueError("Invalid Living World media hash or type.")
        if not isinstance(entry.get("bytes"), int) or not 0 <= entry["bytes"] <= MAX_ENTRY:
            raise ValueError("Invalid Living World media length.")
    return document


def _hydrate(value: object, media: dict[str, tuple[bytes, str]], depth: int = 0) -> object:
    if depth > MAX_DEPTH:
        raise ValueError("Living World data is nested too deeply.")
    if isinstance(value, list):
        return [_hydrate(child, media, depth + 1) for child in value]
    if isinstance(value, dict):
        if MEDIA_REF in value:
            path, mime = value.get(MEDIA_REF), value.get("mime")
            if (set(value) != {MEDIA_REF, "mime"} or path not in media
                    or not isinstance(mime, str)
                    or not re.fullmatch(r"[a-z0-9.+-]+/[a-z0-9.+-]+", mime, re.I)):
                raise ValueError("Living World media reference is missing or invalid.")
            return f"data:{mime};base64," + base64.b64encode(media[path][0]).decode("ascii")
        if any(key in {"__proto__", "prototype", "constructor"} for key in value):
            raise ValueError("Unsafe Living World field.")
        return {key: _hydrate(child, media, depth + 1) for key, child in value.items()}
    return value


def _hydrate_document(document: dict, media: dict[str, tuple[bytes, str]]) -> dict:
    _check_document(document)
    expected = {entry["path"] for entry in document["media"]}
    if set(media) != expected:
        raise ValueError("Living World media manifest does not match the files.")
    for entry in document["media"]:
        raw, mime = media[entry["path"]]
        if mime != entry["mime"] or len(raw) != entry["bytes"] or hashlib.sha256(raw).hexdigest() != entry["sha256"]:
            raise ValueError(f"Damaged or missing media: {entry['path']}")
    return {"world": _hydrate(document["world"], media),
            "timeline": _hydrate(document["timeline"], media), "updatedAt": document.get("updatedAt")}


class LivingWorldStore:
    def __init__(self, root: Path, bgm_root: Path | None = None):
        self.root = Path(root)
        self.bgm_root = Path(bgm_root) if bgm_root else self.root.parent / "assets" / "bgm"

    def save(self, world: dict, timeline: dict) -> dict:
        document, media = _document(world, timeline, self.bgm_root)
        raw = json.dumps(document, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")
        if len(raw) > MAX_ENTRY:
            raise ValueError("Living World state exceeds the 256 MB file limit.")
        name = _filename(document["worldId"], document["timelineId"])
        with _LOCK:
            for path, (content, _) in media.items():
                target = self.root / path
                if not target.exists() or target.stat().st_size != len(content) or hashlib.sha256(target.read_bytes()).digest() != hashlib.sha256(content).digest():
                    _atomic_write(target, content)
            _atomic_write(self.root / name, raw)
        return {"file": name, "worldId": document["worldId"], "timelineId": document["timelineId"],
                "updatedAt": document["updatedAt"], "mediaCount": len(media)}

    def _read(self, world_id: str, timeline_id: str) -> tuple[dict, dict[str, tuple[bytes, str]]]:
        name = _filename(_require_id(world_id, "world id"), _require_id(timeline_id, "timeline id"))
        path = self.root / name
        if path.stat().st_size > MAX_ENTRY:
            raise ValueError("Living World file is too large.")
        raw = path.read_bytes()
        document = _check_document(json.loads(raw))
        if (document["worldId"], document["timelineId"]) != (world_id, timeline_id):
            raise ValueError("Living World file identity mismatch.")
        media = {}
        for entry in document["media"]:
            asset = self.root / entry["path"]
            if asset.stat().st_size > MAX_ENTRY:
                raise ValueError(f"Living World media file is too large: {entry['path']}")
            content = asset.read_bytes()
            media[entry["path"]] = (content, entry["mime"])
        _hydrate_document(document, media)
        return document, media

    def load(self, world_id: str, timeline_id: str) -> dict:
        with _LOCK:
            document, media = self._read(world_id, timeline_id)
        return _hydrate_document(document, media)

    def list(self) -> list[dict]:
        result = []
        with _LOCK:
            for path in sorted(self.root.glob("*.liv_world")) if self.root.exists() else []:
                try:
                    if path.stat().st_size > MAX_ENTRY:
                        raise ValueError("File exceeds size limit.")
                    data = _check_document(json.loads(path.read_text(encoding="utf-8")))
                    result.append({"worldId": data["worldId"], "timelineId": data["timelineId"],
                                   "worldName": data["world"]["name"],
                                   "timelineName": data["timeline"].get("name", ""),
                                   "updatedAt": data.get("updatedAt"), "file": path.name,
                                   "missingMedia": [entry["path"] for entry in data["media"]
                                                    if not (self.root / entry["path"]).is_file()]})
                except (OSError, ValueError, KeyError, TypeError, json.JSONDecodeError) as error:
                    result.append({"file": path.name, "error": str(error)})
        return result

    def delete(self, world_id: str, timeline_id: str) -> bool:
        """Remove one timeline file; shared media remains available to other files."""
        name = _filename(_require_id(world_id, "world id"), _require_id(timeline_id, "timeline id"))
        with _LOCK:
            target = self.root / name
            if not target.exists():
                return False
            target.unlink()
            return True

    def export(self, world_id: str, timeline_id: str, app_version: str) -> bytes:
        with _LOCK:
            document, media = self._read(world_id, timeline_id)
        name = _filename(world_id, timeline_id)
        document_raw = json.dumps(document, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        files = {f"worlds/{name}": document_raw, **{path: value[0] for path, value in media.items()}}
        if len(files) + 1 > MAX_FILES or sum(len(content) for content in files.values()) > MAX_ARCHIVE - 1024 * 1024:
            raise ValueError("This timeline exceeds the portable ZIP limits.")
        manifest = [{"path": path, "sha256": hashlib.sha256(content).hexdigest(), "bytes": len(content)}
                    for path, content in sorted(files.items())]
        meta = {"format": ARCHIVE_FORMAT, "version": VERSION, "hordeStudioVersion": app_version,
                "exportedAt": _now(), "worldId": world_id, "worldName": document["world"]["name"],
                "timelineId": timeline_id, "timelineName": document["timeline"].get("name", ""),
                "worldFile": f"worlds/{name}", "files": manifest,
                "dependencies": [item["path"] for item in document["media"]]}
        output = io.BytesIO()
        with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_STORED, allowZip64=False) as archive:
            archive.writestr("meta.json", json.dumps(meta, ensure_ascii=False, separators=(",", ":")))
            for path, content in sorted(files.items()):
                archive.writestr(path, content)
        result = output.getvalue()
        if len(result) > MAX_ARCHIVE:
            raise ValueError("This timeline exceeds the 512 MB portable ZIP limit.")
        return result

    @staticmethod
    def preview_import(raw: bytes) -> dict:
        if len(raw) > MAX_ARCHIVE:
            raise ValueError("Archive exceeds the 512 MB limit.")
        try:
            archive = zipfile.ZipFile(io.BytesIO(raw))
        except (zipfile.BadZipFile, OSError) as error:
            raise ValueError("Invalid Living World ZIP archive.") from error
        with archive:
            infos = archive.infolist()
            if len(infos) > MAX_FILES or sum(item.file_size for item in infos) > MAX_ARCHIVE:
                raise ValueError("Living World archive exceeds file limits.")
            names = set()
            for info in infos:
                path = info.filename
                if (path in names or info.is_dir() or path.startswith("/") or "\\" in path or ":" in path
                        or any(part in {"", ".", ".."} for part in path.split("/"))
                        or info.flag_bits & 1 or info.file_size > MAX_ENTRY
                        or info.compress_size and info.file_size > info.compress_size * 200):
                    raise ValueError("Unsafe or oversized Living World archive entry.")
                names.add(path)
            if "meta.json" not in names or archive.getinfo("meta.json").file_size > 1024 * 1024:
                raise ValueError("Living World archive metadata is missing or oversized.")
            meta = json.loads(archive.read("meta.json"))
            if not isinstance(meta, dict) or meta.get("format") != ARCHIVE_FORMAT or meta.get("version") != VERSION:
                raise ValueError("Unsupported Living World archive format or version.")
            files = meta.get("files")
            if not isinstance(files, list) or len(files) != len(names) - 1:
                raise ValueError("Living World file manifest does not match the archive.")
            verified = {}
            for entry in files:
                path = entry.get("path") if isinstance(entry, dict) else None
                if not isinstance(path, str) or path not in names - {"meta.json"} or path in verified:
                    raise ValueError("Invalid or duplicate manifest entry.")
                content = archive.read(path)
                if len(content) != entry.get("bytes") or hashlib.sha256(content).hexdigest() != entry.get("sha256"):
                    raise ValueError(f"Damaged archive file: {path}")
                verified[path] = content
            if set(verified) != names - {"meta.json"}:
                raise ValueError("Unlisted archive file.")
            world_file = meta.get("worldFile")
            if not isinstance(world_file, str) or not re.fullmatch(r"worlds/[a-f0-9]{64}\.liv_world", world_file):
                raise ValueError("Invalid Living World file path.")
            document = _check_document(json.loads(verified[world_file]))
            if (meta.get("worldId"), meta.get("timelineId")) != (document["worldId"], document["timelineId"]):
                raise ValueError("Archive identity mismatch.")
            expected_media = {entry["path"] for entry in document["media"]}
            dependencies = meta.get("dependencies")
            if (not isinstance(dependencies, list) or any(not isinstance(path, str) for path in dependencies)
                    or len(dependencies) != len(expected_media)
                    or set(verified) != expected_media | {world_file}
                    or set(dependencies) != expected_media):
                raise ValueError("Archive dependencies do not match the timeline.")
            media = {entry["path"]: (verified[entry["path"]], entry["mime"]) for entry in document["media"]}
            return _hydrate_document(document, media)
