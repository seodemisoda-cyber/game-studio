"""Inspect, validate, intake and package studio assets without engine dependencies."""

from __future__ import annotations

import base64
import binascii
import hashlib
import json
import os
import posixpath
import re
import shutil
import struct
import tempfile
import zipfile
import zlib
from pathlib import Path
from urllib.parse import unquote, urlsplit

from .studio_contracts import (
    StudioError, check_record, checked_path, decode, file_at, read_json, records_by_id,
)


PACKAGES = Path("studios/asset-studio/packages")
SOURCES = Path("studios/asset-studio/sources.json")
CLIPS = Path("studios/asset-studio/clips")
CHUNK = 1024 * 1024
WEIGHT_SUFFIXES = {".npz", ".pkl", ".pt", ".pth", ".ckpt", ".safetensors"}


def png_size(header, file):
    if (len(header) < 33 or header[:8] != b"\x89PNG\r\n\x1a\n"
            or header[8:16] != b"\0\0\0\rIHDR"
            or zlib.crc32(header[12:29]) != int.from_bytes(header[29:33], "big")):
        raise StudioError(f"{file}: invalid PNG header")
    return struct.unpack(">II", header[16:24])


def webp_size(header, length, file):
    if (len(header) < 30 or header[:4] != b"RIFF" or header[8:12] != b"WEBP"
            or int.from_bytes(header[4:8], "little") + 8 != length):
        raise StudioError(f"{file}: invalid WebP container")
    subtype = header[12:16]
    if subtype == b"VP8X":
        return int.from_bytes(header[24:27], "little") + 1, int.from_bytes(header[27:30], "little") + 1
    if subtype == b"VP8L" and header[20] == 0x2F:
        packed = int.from_bytes(header[21:25], "little")
        return (packed & 0x3FFF) + 1, ((packed >> 14) & 0x3FFF) + 1
    if subtype == b"VP8 " and header[23:26] == b"\x9d\x01\x2a":
        width, height = struct.unpack("<HH", header[26:30])
        return width & 0x3FFF, height & 0x3FFF
    raise StudioError(f"{file}: unsupported WebP image header")


def inspect_file(file):
    with file.open("rb") as stream:
        header = stream.read(64)
        stream.seek(0)
        sha256 = hashlib.file_digest(stream, "sha256").hexdigest()
        length = os.fstat(stream.fileno()).st_size
    if not length:
        raise StudioError(f"{file}: empty payload")
    info = {"bytes": length, "sha256": sha256}
    suffix = file.suffix.lower()
    if suffix in (".png", ".webp"):
        width, height = png_size(header, file) if suffix == ".png" else webp_size(header, length, file)
        if min(width, height) < 1:
            raise StudioError(f"{file}: invalid image dimensions")
        info["image"] = {"width": width, "height": height}
    return info


def verify_source_bytes(file, source):
    measured = inspect_file(file)
    if any(value != source.get(field) for field, value in measured.items()) or (
            "image" in source and "image" not in measured):
        raise StudioError(f"{source['id']}: archived source bytes differ from the intake record")


def source_lineage(ids, sources):
    """Return every upstream source once, rejecting dangling links and cycles."""
    done, visiting = set(), set()

    def visit(key):
        if key not in sources:
            raise StudioError(f"unknown origin source {key!r}")
        if key in visiting:
            raise StudioError(f"cycle in source lineage at {key!r}")
        if key in done:
            return
        visiting.add(key)
        for parent in sources[key].get("inputs", []):
            visit(parent)
        for reference in sources[key].get("design_references", []):
            visit(reference)
        visiting.remove(key)
        done.add(key)

    for key in ids:
        visit(key)
    return sorted(done)


def validate_rights(rights, label, root):
    if rights["status"] == "cleared":
        for key in ("uses", "evidence", "reviewer", "reviewed_on"):
            if not rights.get(key):
                raise StudioError(f"{label}: cleared rights require {key}")
        evidence = rights["evidence"]
        url = urlsplit(evidence)
        if url.scheme or url.netloc:
            if url.scheme != "https" or not url.netloc:
                raise StudioError(f"{label}: expected HTTPS evidence or a project file")
        else:
            file_at(root, evidence)


def rights_problem(rights, purpose, *, modified=False):
    if rights["status"] == "blocked":
        return "rights are blocked"
    if purpose == "internal-review":
        return None if purpose in rights["uses"] else "internal review has no recorded permission"
    if rights["status"] != "cleared":
        return "release clearance is pending"
    required = {"distribution", "commercial"}
    if modified:
        required.add("modification")
    missing = required - set(rights["uses"])
    if missing:
        return "missing permission for " + ", ".join(sorted(missing))
    return None


def gltf_document(file):
    """Return the JSON document and the length of a GLB's optional BIN chunk."""
    if file.suffix.lower() == ".gltf":
        return read_json(file), None
    with file.open("rb") as stream:
        header = stream.read(20)
        if len(header) != 20:
            raise StudioError(f"{file}: truncated GLB header")
        magic, version, total, count, kind = struct.unpack("<4sIII4s", header)
        if (magic != b"glTF" or version != 2 or total != file.stat().st_size
                or kind != b"JSON" or count < 2 or count > total - 20 or count % 4):
            raise StudioError(f"{file}: malformed glTF 2.0 binary container")
        doc = decode(stream.read(count), file)
        binary = None
        while stream.tell() < total:
            header = stream.read(8)
            if len(header) != 8:
                raise StudioError(f"{file}: truncated GLB chunk header")
            length, kind = struct.unpack("<I4s", header)
            if length % 4 or length > total - stream.tell() or kind == b"JSON":
                raise StudioError(f"{file}: invalid GLB chunk")
            if kind == b"BIN\0":
                if stream.tell() != 28 + count:
                    raise StudioError(f"{file}: BIN must be the second GLB chunk")
                binary = length
            stream.seek(length, os.SEEK_CUR)
        return doc, binary


def check_gltf(file, mount, registered):
    doc, binary = gltf_document(file)
    if not isinstance(doc, dict) or not isinstance(doc.get("asset"), dict) or doc["asset"].get("version") != "2.0":
        raise StudioError(f"{file}: requires glTF asset.version 2.0")
    for key in ("buffers", "images"):
        items = doc.get(key, [])
        if not isinstance(items, list):
            raise StudioError(f"{file}: expected an array of {key}")
        for index, item in enumerate(items):
            if not isinstance(item, dict):
                raise StudioError(f"{file}: invalid {key} entry")
            length = item.get("byteLength")
            if key == "buffers" and (type(length) is not int or length < 1):
                raise StudioError(f"{file}: invalid buffer byteLength")
            uri = item.get("uri")
            if uri is None:
                if key == "buffers" and (index != 0 or binary is None or not length <= binary <= length + 3):
                    raise StudioError(f"{file}: buffer has no matching GLB BIN chunk")
                if key == "images" and "bufferView" not in item and not item.get("extensions"):
                    raise StudioError(f"{file}: image has neither a URI nor a bufferView")
                continue
            if not isinstance(uri, str):
                raise StudioError(f"{file}: malformed resource URI")
            if uri.startswith("data:"):
                metadata, sep, data = uri.partition(",")
                if not sep or not metadata.endswith(";base64"):
                    raise StudioError(f"{file}: expected a base64 data URI")
                try:
                    size = len(base64.b64decode(data, validate=True))
                except (ValueError, binascii.Error) as exc:
                    raise StudioError(f"{file}: malformed embedded data") from exc
            else:
                parsed = urlsplit(uri)
                if parsed.scheme or parsed.netloc or parsed.query or parsed.fragment:
                    raise StudioError(f"{file}: external resource URI {uri!r}")
                raw = unquote(parsed.path)
                if not raw or raw.startswith("/") or "\\" in raw or ":" in raw or "\0" in raw:
                    raise StudioError(f"{file}: expected a relative resource path")
                base = file.parent.relative_to(mount).as_posix()
                resource = posixpath.normpath(posixpath.join(base, raw))
                resource_file = file_at(mount, resource)
                if resource not in registered:
                    raise StudioError(f"{file}: resource {resource} is absent from the package")
                size = resource_file.stat().st_size
            if key == "buffers" and size < length:
                raise StudioError(f"{file}: buffer resource is shorter than declared")


def check_package(root, package, sources):
    check_record(package, "asset-package", package.get("id", "asset package"))
    mount = checked_path(root, package["mount"])
    if not mount.is_dir():
        raise StudioError(f"{package['id']}: missing mount {mount}")
    records_by_id(package["assets"], package["id"])
    registered = {a["path"] for a in package["assets"]}
    if len({p.casefold() for p in registered}) != len(package["assets"]):
        raise StudioError(f"{package['id']}: duplicate or case-colliding file paths")
    if package.get("exclusive_mount"):
        actual = {p.relative_to(mount).as_posix() for p in mount.rglob("*") if p.is_file() or p.is_symlink()}
        extras = actual - registered
        if extras:
            raise StudioError(f"{package['id']}: unregistered payload: {', '.join(sorted(extras))}")

    for item in package["assets"]:
        label = f"{package['id']}/{item['id']}"
        file = file_at(mount, item["path"])
        measured = inspect_file(file)
        if any(measured[k] != item.get(k) for k in measured) or ("image" in item and "image" not in measured):
            raise StudioError(f"{label}: file size, SHA-256 or image dimensions changed")
        origin = item["origin"]
        validate_rights(item["rights"], label, root)
        source_lineage(origin["sources"], sources)
        if origin["method"] == "derived" and not origin["sources"]:
            raise StudioError(f"{label}: derived assets require parent source IDs")
        if origin["method"] == "generated" and not origin["tools"]:
            raise StudioError(f"{label}: generated assets require tool, version and operation")
        if file.suffix.lower() in (".gltf", ".glb"):
            check_gltf(file, mount, registered)
    return mount


def package_issues(package, sources, purpose):
    issues = []
    for item in package["assets"]:
        label = f"{package['id']}/{item['id']}"
        issue = rights_problem(item["rights"], purpose)
        if issue:
            issues.append(f"{label}: {issue}")
        if purpose == "release" and Path(item["path"]).suffix.lower() in WEIGHT_SUFFIXES:
            issues.append(f"{label}: raw model weights have no runtime payload profile in v1")
        for source_id in source_lineage(item["origin"]["sources"], sources):
            issue = rights_problem(sources[source_id]["rights"], purpose, modified=item["origin"]["method"] == "derived")
            if issue:
                issues.append(f"{label} <- {source_id}: {issue}")
    return issues


def check_clip(clip, packages, label):
    package = packages.get(clip["package"])
    if not package:
        raise StudioError(f"{label}: unknown package {clip['package']}")
    asset = records_by_id(package["assets"], package["id"]).get(clip["asset"])
    if not asset or "image" not in asset:
        raise StudioError(f"{label}: clip requires an image with verified dimensions")
    image = asset["image"]
    for index, f in enumerate(clip["frames"]):
        if (f["x"] + f["w"] > image["width"] or f["y"] + f["h"] > image["height"]
                or f["pivot_x"] > f["w"] or f["pivot_y"] > f["h"]):
            raise StudioError(f"{label}: frame {index} has a rectangle or pivot outside its bounds")


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()


def fresh_review(note):
    return {
        "status": "review", "uses": ["internal-review"], "basis": note,
        "attribution": "Credit pending identification of the rightsholder.",
    }


def intake_files(paths):
    """A single directory keeps its relative layout, including texture subdirectories."""
    if len(paths) == 1 and not paths[0].is_symlink() and paths[0].is_dir():
        folder = paths[0]
        for path in sorted(folder.rglob("*")):
            if path.is_symlink():
                raise StudioError(f"expected regular input: {path}")
            if path.is_file():
                yield path, path.relative_to(folder).as_posix()
        return
    for path in paths:
        if path.is_symlink() or not path.is_file():
            raise StudioError(f"provide regular files or one complete directory: {path}")
        yield path, path.name


def make_package(root, package_id, files, source, creator, basis, version, title):
    from .studio_contracts import validate, schema_file

    common = schema_file("common.v1.json")["$defs"]
    validate(package_id, common["slug"], "package id", "common.v1.json")
    validate(version, common["version"], "package version", "common.v1.json")
    dest = root / PACKAGES / package_id
    if dest.exists():
        raise StudioError(f"{dest}: package already exists")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".intake-", dir=dest.parent) as temp:
        staging = Path(temp) / package_id
        (staging / "files").mkdir(parents=True)
        assets = []
        # A stable positional ID lets non-Latin source filenames retain their spelling.
        for index, (path, relative) in enumerate(intake_files(files), start=1):
            destination = checked_path(staging / "files", relative)
            if destination.exists():
                raise StudioError(f"duplicate input name: {relative!r}")
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, destination)
            measured = inspect_file(destination)
            suffix = destination.suffix.lower()
            if "image" in measured or suffix in {".jpg", ".jpeg", ".svg", ".avif"}:
                kind = "image"
            elif suffix in {".glb", ".gltf", ".fbx", ".blend"}:
                kind = "model"
            elif suffix in {".wav", ".ogg", ".mp3", ".flac"}:
                kind = "audio"
            elif suffix in {".otf", ".ttf", ".woff", ".woff2"}:
                kind = "font"
            else:
                kind = "data"
            assets.append({
                "id": f"item-{index:03d}", "kind": kind, "path": relative, **measured,
                "origin": {"method": "supplied", "creator": creator,
                           "description": source, "sources": [], "tools": []},
                "rights": fresh_review(basis),
            })
        manifest = {"schema_version": 1, "id": package_id, "title": title or package_id,
                    "version": version, "mount": "files", "exclusive_mount": True, "assets": assets}
        # Validate from the staging root before atomically making the new bundle visible.
        check_package(staging, manifest, {})
        manifest["mount"] = (PACKAGES / package_id / "files").as_posix()
        (staging / "manifest.json").write_bytes(json_bytes(manifest))
        try:
            staging.rename(dest)
        except OSError as exc:
            if dest.exists():
                raise StudioError(f"{dest}: package already exists") from exc
            raise
    return dest / "manifest.json"


def _zip_info(name):
    entry = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
    entry.create_system = 3
    entry.external_attr = 0o100644 << 16
    # Stored members give identical bytes across zlib versions and avoid
    # recompressing textures and already-compressed engine payloads.
    entry.compress_type = zipfile.ZIP_STORED
    return entry


def pack(root, package, sources, clips, purpose, destination):
    mount = check_package(root, package, sources)
    issues = package_issues(package, sources, purpose)
    if issues:
        raise StudioError("\n".join(issues))
    destination = destination.resolve()
    if destination.is_relative_to(mount) or destination.suffix.lower() != ".zip":
        raise StudioError("write the .zip outside the payload mount")
    destination.parent.mkdir(parents=True, exist_ok=True)
    output = tempfile.NamedTemporaryFile(prefix=".pack-", dir=destination.parent, delete=False)
    temp = Path(output.name)
    output.close()
    try:
        with zipfile.ZipFile(temp, "w", allowZip64=True) as archive:
            items, credits = [], []
            for asset in sorted(package["assets"], key=lambda a: a["path"]):
                name = "files/" + asset["path"]
                sha = hashlib.sha256()
                with (mount / asset["path"]).open("rb") as src, archive.open(_zip_info(name), "w", force_zip64=True) as out:
                    while block := src.read(CHUNK):
                        out.write(block)
                        sha.update(block)
                if sha.hexdigest() != asset["sha256"]:
                    raise StudioError(f"{name}: content changed while packing")
                items.append({"id": asset["id"], "kind": asset["kind"], "path": name,
                              "bytes": asset["bytes"], "sha256": asset["sha256"],
                              "sources": asset["origin"]["sources"]})
                credits.append(f"{asset['id']} — {asset['rights']['attribution']}")
            used = source_lineage((sid for asset in package["assets"] for sid in asset["origin"]["sources"]), sources)
            lineage = [{"id": sid, "sha256": sources[sid]["sha256"],
                        "inputs": sources[sid].get("inputs", []),
                        "design_references": sources[sid].get("design_references", [])} for sid in used]
            for sid in used:
                credits.append(f"{sid} — {sources[sid]['rights']['attribution']}")
            selected = sorted((c for c in clips if c["package"] == package["id"]), key=lambda c: c["id"])
            for clip in selected:
                check_clip(clip, {package["id"]: package}, clip["id"])
                archive.writestr(_zip_info(f"clips/{clip['id']}.json"), json_bytes(clip))
            summary = {"schema_version": 1, "id": package["id"], "version": package["version"],
                       "purpose": purpose, "assets": items, "sources": lineage,
                       "clips": [f"clips/{c['id']}.json" for c in selected]}
            archive.writestr(_zip_info("package.json"), json_bytes(summary))
            archive.writestr(_zip_info("CREDITS.txt"), ("\n".join(credits) + "\n").encode())
        os.replace(temp, destination)
    finally:
        temp.unlink(missing_ok=True)
    return destination
