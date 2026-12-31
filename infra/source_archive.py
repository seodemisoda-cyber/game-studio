"""Bundle checksum-verified private originals separately from the runtime checkout."""

import hashlib
import os
import tempfile
import zipfile
from pathlib import Path

from .asset_pipeline import CHUNK, PACKAGES, SOURCES, _zip_info, json_bytes, source_lineage
from .studio_contracts import StudioError, checked_path, file_at


def build_source_archive(studio, game_id, destination, overrides, from_zip=None):
    if game_id not in studio.games:
        raise StudioError(f"unknown game: {game_id}")
    destination = destination.resolve()
    if destination.suffix.lower() != ".zip":
        raise StudioError("choose a .zip output")
    if from_zip is None:
        return _bundle(studio, game_id, destination, overrides, None)
    if destination == from_zip.resolve():
        raise StudioError("choose an output separate from the original ZIP")
    try:
        with zipfile.ZipFile(from_zip) as original:
            return _bundle(studio, game_id, destination, overrides, original)
    except (zipfile.BadZipFile, NotImplementedError) as exc:
        raise StudioError(f"{from_zip}: could not read original ZIP: {exc}") from exc


def _bundle(studio, game_id, destination, overrides, original):
    game = studio.games[game_id]
    prefix = game["path"] + "/"
    packages = [studio.packages[key] for key in game["asset_packages"]]
    roots = {sid for p in packages for a in p["assets"] for sid in a["origin"]["sources"]}
    roots.update(key for key, s in studio.sources.items() if s.get("archive_path", "").startswith(prefix))
    chosen = source_lineage(roots, studio.sources)
    replacements = {}
    for value in overrides:
        key, sep, raw = value.partition("=")
        if not sep or key not in chosen or key in replacements:
            raise StudioError(f"expected one selected source ID and file as ID=PATH: {value}")
        file = Path(raw)
        if file.is_symlink() or not file.is_file():
            raise StudioError(f"expected a regular source file: {file}")
        replacements[key] = file

    members = {}
    for info in original.infolist() if original else ():
        members.setdefault(info.filename, []).append(info)
    files, receipts, omitted, missing = {}, {}, [], []
    for key in chosen:
        source = studio.sources[key]
        if source["rights"]["status"] == "blocked" or "internal-review" not in source["rights"]["uses"]:
            raise StudioError(f"{key}: no permission recorded for private source handoff")
        name = source.get("archive_path") or source.get("path")
        file = replacements.get(key)
        if not name and file:
            name = f"external-sources/{key}/{file.name}"
        if not name:
            omitted.append(key)
            continue
        local = checked_path(studio.root, name)
        if file is None and local.is_file():
            file = local
        if file is None:
            # Current archives are repo-relative; the original art master pack is game-relative.
            candidates = [name]
            if name.startswith(prefix):
                candidates.append(name[len(prefix):])
            found = [member for n in candidates for member in members.get(n, [])]
            if len(found) > 1:
                raise StudioError(f"{key}: ambiguous original ZIP members for {name}")
            if not found:
                missing.append(key)
                continue
            file = found[0]
        files[name] = (file, source["sha256"])
    if missing:
        raise StudioError("missing private originals; supply --from-zip or --file ID=PATH for: "
                          + ", ".join(missing))

    for package in packages:
        mount = checked_path(studio.root, package["mount"])
        if destination.is_relative_to(mount):
            raise StudioError("choose an output outside the game's runtime assets")
        for asset in package["assets"]:
            rights = asset["rights"]
            if rights["status"] == "blocked" or "internal-review" not in rights["uses"]:
                raise StudioError(f"{package['id']}/{asset['id']}: no permission for private handoff")
            name = f"{package['mount']}/{asset['path']}"
            files[name] = (file_at(studio.root, name), asset["sha256"])
        receipts[(PACKAGES / package["id"] / "manifest.json").as_posix()] = json_bytes(package)
    receipts[SOURCES.as_posix()] = json_bytes({"schema_version": 1, "sources": [studio.sources[k] for k in chosen]})
    for clip in studio.clips.values():
        if clip["package"] in game["asset_packages"]:
            receipts[f"studios/asset-studio/clips/{clip['id']}.json"] = json_bytes(clip)
    if any(isinstance(file, Path) and destination == file.resolve() for file, _ in files.values()):
        raise StudioError("choose an output separate from the selected originals")

    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(prefix=".source-archive-", dir=destination.parent, delete=False) as pending_file:
        pending = Path(pending_file.name)
    try:
        with zipfile.ZipFile(pending, "w") as archive:
            inventory = []
            for name, (file, expected) in sorted(files.items()):
                sha = hashlib.sha256()
                source = original.open(file) if isinstance(file, zipfile.ZipInfo) else file.open("rb")
                with source as src, archive.open(_zip_info(name), "w", force_zip64=True) as out:
                    while block := src.read(CHUNK):
                        out.write(block)
                        sha.update(block)
                if sha.hexdigest() != expected:
                    raise StudioError(f"{name}: source/archive checksum mismatch")
                inventory.append({"path": name, "sha256": expected})
            for name, data in sorted(receipts.items()):
                archive.writestr(_zip_info(name), data)
            archive.writestr(_zip_info("ARCHIVE.json"), json_bytes({
                "schema_version": 1, "game": game_id, "purpose": "internal-review",
                "files": inventory, "receipts": sorted(receipts), "receipt_only_sources": omitted,
            }))
        os.replace(pending, destination)
    finally:
        pending.unlink(missing_ok=True)
    return destination
