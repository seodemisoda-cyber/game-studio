"""Integration checks for the portfolio, evidence ledgers, and shared payloads."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

from .asset_pipeline import (
    CLIPS, PACKAGES, SOURCES, check_clip, check_package, package_issues, source_lineage,
    validate_rights, verify_source_bytes,
)
from .studio_contracts import StudioError, checked_path, file_at, load_record, records_by_id

CATALOG = Path("studios/game-catalog/catalog.json")
KNOWLEDGE = Path("studios/knowledge/index.json")
GATES = {"playability", "frame-pacing", "accessibility", "content", "rights", "visual-quality", "audio", "shipping"}


def source_records(root):
    records = records_by_id(load_record(root / SOURCES, "sources")["sources"], SOURCES)
    archives = set()
    for key, source in records.items():
        validate_rights(source["rights"], key, root)
        if "path" in source:
            verify_source_bytes(file_at(root, source["path"]), source)
        if "archive_path" in source:
            name = source["archive_path"]
            if name.casefold() in archives or "path" in source:
                raise StudioError(f"{key}: source archive paths must be unambiguous")
            archives.add(name.casefold())
            local = checked_path(root, name)
            if local.exists():
                verify_source_bytes(file_at(root, name), source)
    source_lineage(records, records)
    return records


def package_records(root, sources, *, verify_payloads=True):
    packages = {}
    for file in sorted((root / PACKAGES).glob("*/manifest.json")):
        record = load_record(file, "asset-package")
        if record["id"] != file.parent.name:
            raise StudioError(f"{file}: package folder and ID must agree")
        if verify_payloads:
            check_package(root, record, sources)
        packages[record["id"]] = record
    return packages


def clip_records(root, packages):
    records = []
    for file in sorted((root / CLIPS).glob("*.json")):
        clip = load_record(file, "clip")
        check_clip(clip, packages, file)
        records.append(clip)
    return records_by_id(records, CLIPS)


def note_records(root):
    notes = records_by_id(load_record(root / KNOWLEDGE, "knowledge")["notes"], KNOWLEDGE)
    for note in notes.values():
        file_at(root, note["path"])
        for reference in note["sources"]:
            parsed = urlparse(reference)
            if parsed.scheme:
                if parsed.scheme != "https" or not parsed.netloc:
                    raise StudioError(f"{note['id']}: expected HTTPS source or repo path")
            else:
                file_at(root, reference)
    return notes


def quality_record(root, game):
    file = file_at(root, game["quality_review"])
    review = load_record(file, "quality-review")
    if review["game"] != game["id"]:
        raise StudioError(f"{file}: review belongs to another game")
    gates = records_by_id(review["gates"], file)
    missing = GATES - gates.keys()
    if missing:
        raise StudioError(f"{file}: required gates missing: {', '.join(sorted(missing))}")
    for key, gate in gates.items():
        for evidence in gate["evidence"]:
            file_at(root, evidence)
        if gate["status"] in {"passed", "waived"}:
            if not gate["evidence"] or not gate.get("reviewer") or not gate.get("reviewed_on"):
                raise StudioError(f"{file}/{key}: a decision requires evidence, reviewer and review date")
            if gate["status"] == "waived" and (key == "rights" or not gate.get("rationale")):
                raise StudioError(f"{file}/{key}: invalid waiver")
    return review


@dataclass
class Studio:
    root: Path
    sources: dict
    packages: dict
    clips: dict
    notes: dict
    games: dict
    reviews: dict

    @classmethod
    def read(cls, root):
        sources = source_records(root)
        packages = package_records(root, sources)
        clips = clip_records(root, packages)
        notes = note_records(root)
        games = records_by_id(load_record(root / CATALOG, "catalog")["games"], CATALOG)
        reviews = {}
        for game in games.values():
            if game["path"] != f"games/{game['id']}":
                raise StudioError(f"{game['id']}: expected project at games/<id>")
            folder = checked_path(root, game["path"])
            for field in ("entry", "readme"):
                file_at(folder, game[field])
            for field, registry in (("asset_packages", packages), ("knowledge", notes)):
                for key in game[field]:
                    if key not in registry:
                        raise StudioError(f"{game['id']}.{field}: unknown id {key}")
            reviews[game["id"]] = quality_record(root, game)
        return cls(root, sources, packages, clips, notes, games, reviews)

    def release_issues(self, game_id):
        if game_id not in self.games:
            raise StudioError(f"unknown game: {game_id}")
        issues = []
        for gate in self.reviews[game_id]["gates"]:
            if gate["status"] not in {"passed", "waived"}:
                issues.append(f"{gate['id']} [{gate['status']}] {gate['criterion']}")
        for pid in self.games[game_id]["asset_packages"]:
            issues.extend(package_issues(self.packages[pid], self.sources, "release"))
        return issues
