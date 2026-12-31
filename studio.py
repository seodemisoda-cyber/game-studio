#!/usr/bin/env python3
"""Studio portfolio and asset build commands. Run python studio.py --help."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from infra.asset_pipeline import inspect_file, make_package, pack
from infra.source_archive import build_source_archive
from infra.studio_contracts import StudioError, load_record
from infra.studio_state import CATALOG, Studio, clip_records, note_records, package_records, source_records

ROOT = Path(__file__).resolve().parent


def arguments():
    parser = argparse.ArgumentParser(description="Inspect the studio or build an asset package.")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check", help="validate contracts, payloads, references and gate evidence")
    commands.add_parser("catalog", help="list the independently runnable game projects")
    commands.add_parser("packages", help="list registered asset packages and their versions")
    knowledge = commands.add_parser("knowledge", help="find production notes by title, ID or topic")
    knowledge.add_argument("query", nargs="?", default="")
    inspection = commands.add_parser("inspect", help="report the byte count, SHA-256 and supported image dimensions")
    inspection.add_argument("file", type=Path)
    intake = commands.add_parser("intake", help="atomically register a new internal-review package")
    intake.add_argument("id")
    intake.add_argument("files", nargs="+", type=Path)
    intake.add_argument("--source", required=True, help="source URI or intake receipt and source filename")
    intake.add_argument("--creator", required=True, help="credited creator, or Unknown if unrecorded")
    intake.add_argument("--basis", required=True, help="permission for private review in this workspace")
    intake.add_argument("--version", default="1.0.0")
    intake.add_argument("--title")
    packages = commands.add_parser("pack", help="build a deterministic ZIP from registered inputs")
    packages.add_argument("id")
    packages.add_argument("--purpose", choices=("internal-review", "release"), required=True)
    packages.add_argument("--out", type=Path)
    release = commands.add_parser("release-check", help="evaluate evidence and asset rights for one game")
    release.add_argument("game")
    archive = commands.add_parser("source-archive", help="bundle a game's private originals, exports and receipts")
    archive.add_argument("game")
    archive.add_argument("--out", required=True, type=Path)
    archive.add_argument("--from-zip", type=Path,
                         help="read registered private originals from a prior game source or art-master ZIP")
    archive.add_argument("--file", action="append", default=[], metavar="ID=PATH",
                         help="include an external original using its registered ID and checksum")
    return parser.parse_args()


def run(args):
    if args.command == "inspect":
        print(json.dumps(inspect_file(args.file), ensure_ascii=False, indent=2))
    elif args.command == "catalog":
        for game in load_record(ROOT / CATALOG, "catalog")["games"]:
            print(f"{game['id']}  {game['title']}  [{game['stage']}]  {game['path']}/{game['entry']}")
    elif args.command == "packages":
        for package in package_records(ROOT, {}, verify_payloads=False).values():
            print(f"{package['id']}@{package['version']}  {len(package['assets'])} file(s)  {package['title']}")
    elif args.command == "knowledge":
        for note in note_records(ROOT).values():
            terms = [note["id"], note["title"], *note["applies_to"]]
            if any(args.query.casefold() in term.casefold() for term in terms):
                print(f"{note['id']}  {note['title']}  [{note['state']}]  {note['path']}")
    elif args.command == "intake":
        result = make_package(ROOT, args.id, args.files, args.source, args.creator,
                              args.basis, args.version, args.title)
        print(result.relative_to(ROOT))
    elif args.command == "pack":
        sources = source_records(ROOT)
        packages = package_records(ROOT, sources, verify_payloads=False)
        if args.id not in packages:
            raise StudioError(f"unknown package: {args.id}")
        selected = packages[args.id]
        clips = clip_records(ROOT, packages)
        dest = args.out or ROOT / "dist" / f"{args.id}-{selected['version']}-{args.purpose}.zip"
        result = pack(ROOT, selected, sources, clips.values(), args.purpose, dest)
        print(result)
    else:
        studio = Studio.read(ROOT)
        if args.command == "check":
            print(f"OK: {len(studio.games)} game(s), {len(studio.packages)} asset package(s), "
                  f"{len(studio.sources)} source(s), {len(studio.clips)} clip(s), "
                  f"{len(studio.notes)} knowledge note(s).")
        elif args.command == "source-archive":
            print(build_source_archive(studio, args.game, args.out, args.file, args.from_zip))
        else:
            issues = studio.release_issues(args.game)
            if issues:
                raise StudioError(f"{args.game}: release held\n" + "\n".join("  " + i for i in issues))
            print(f"{args.game}: all recorded release gates passed or have a documented waiver")


if __name__ == "__main__":
    try:
        run(arguments())
    except (StudioError, OSError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        sys.exit(1)
