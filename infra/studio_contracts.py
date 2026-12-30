"""Offline checks for the JSON Schema keywords used by the studio's v1 contracts."""

from __future__ import annotations

import json
import re
from datetime import date
from functools import lru_cache
from pathlib import Path, PurePosixPath, PureWindowsPath


SCHEMAS = Path(__file__).resolve().parents[1] / "shared" / "schemas"


class StudioError(ValueError):
    """An actionable validation failure with a record or file location."""


def _unique_object(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise StudioError(f"duplicate JSON key {key!r}")
        obj[key] = value
    return obj


def _reject_number(value):
    raise StudioError(f"invalid JSON number {value!r}")


def decode(raw, label):
    try:
        return json.loads(raw, object_pairs_hook=_unique_object, parse_constant=_reject_number)
    except (ValueError, UnicodeError) as exc:
        raise StudioError(f"{label}: {exc}") from exc


def read_json(file):
    try:
        return decode(file.read_bytes(), file)
    except OSError as exc:
        raise StudioError(f"{file}: {exc.strerror}") from exc


def checked_path(directory, raw):
    """Resolve a portable relative path and reject aliases, traversal and symlink escapes."""
    windows = PureWindowsPath(raw)
    parts = raw.split("/")
    if (not raw or "\\" in raw or windows.drive or PurePosixPath(raw).is_absolute()
            or any(p in ("", ".", "..") or ":" in p or "\0" in p for p in parts)):
        raise StudioError(f"expected a portable relative path, found {raw!r}")
    base = directory.resolve()
    path = directory.joinpath(*parts)
    for parent in (path, *path.parents):
        if parent == directory:
            break
        if parent.is_symlink():
            raise StudioError(f"symlinks cannot be packaged or used as evidence: {raw}")
    if not path.resolve().is_relative_to(base):
        raise StudioError(f"path escapes {directory}: {raw}")
    return path


def file_at(directory, raw):
    path = checked_path(directory, raw)
    if not path.is_file():
        raise StudioError(f"missing file: {path}")
    return path


@lru_cache(maxsize=None)
def schema_file(name):
    if not re.fullmatch(r"[a-z-]+\.v1\.json", name):
        raise StudioError(f"unknown schema reference: {name}")
    return read_json(SCHEMAS / name)


# The checked-in schemas deliberately use a small vocabulary. New keywords fail
# closed here until implemented, so an edit cannot silently weaken local checks.
KEYWORDS = {
    "$schema", "$defs", "$ref", "title", "type", "const", "enum", "items",
    "minItems", "uniqueItems", "minLength", "pattern", "format", "minimum",
    "maximum", "properties", "required", "additionalProperties",
}
KINDS = {"object": dict, "array": list, "string": str, "integer": int, "boolean": bool}


def validate(value, spec, loc, current):
    unknown = set(spec) - KEYWORDS
    if unknown:
        raise StudioError(f"{loc}: unsupported schema keywords {sorted(unknown)}")
    if "$ref" in spec:
        filename, fragment = spec["$ref"].split("#/", 1)
        target = schema_file(filename or current)
        for part in fragment.split("/"):
            target = target[part]
        validate(value, target, loc, filename or current)
        return
    kind = spec.get("type")
    if kind and type(value) is not KINDS[kind]:
        raise StudioError(f"{loc}: expected {kind}")
    if "const" in spec and (type(value) is not type(spec["const"]) or value != spec["const"]):
        raise StudioError(f"{loc}: expected {spec['const']!r}")
    if "enum" in spec and value not in spec["enum"]:
        raise StudioError(f"{loc}: expected one of {spec['enum']}")
    if kind == "object":
        missing = set(spec.get("required", [])) - value.keys()
        if missing:
            raise StudioError(f"{loc}: missing {', '.join(sorted(missing))}")
        props = spec.get("properties", {})
        extra = value.keys() - props.keys()
        if extra and spec.get("additionalProperties") is False:
            raise StudioError(f"{loc}: unknown fields {', '.join(sorted(extra))}")
        for key in value.keys() & props.keys():
            validate(value[key], props[key], f"{loc}.{key}", current)
    elif kind == "array":
        if len(value) < spec.get("minItems", 0):
            raise StudioError(f"{loc}: requires at least {spec['minItems']} entries")
        if spec.get("uniqueItems") and len({json.dumps(x, sort_keys=True) for x in value}) != len(value):
            raise StudioError(f"{loc}: duplicate entries")
        for index, item in enumerate(value):
            validate(item, spec["items"], f"{loc}[{index}]", current)
    elif kind == "string":
        if len(value) < spec.get("minLength", 0) or ("pattern" in spec and not re.search(spec["pattern"], value)):
            raise StudioError(f"{loc}: malformed {value!r}")
        if "format" in spec:
            if spec["format"] != "date":
                raise StudioError(f"{loc}: unsupported format")
            try:
                if date.fromisoformat(value).isoformat() != value:
                    raise ValueError()
            except ValueError as exc:
                raise StudioError(f"{loc}: expected YYYY-MM-DD") from exc
    elif kind == "integer":
        if ("minimum" in spec and value < spec["minimum"]) or ("maximum" in spec and value > spec["maximum"]):
            raise StudioError(f"{loc}: integer outside contract range")


def check_record(record, schema, label):
    filename = f"{schema}.v1.json"
    validate(record, schema_file(filename), str(label), filename)


def records_by_id(records, label):
    by_id = {}
    for record in records:
        key = record["id"]
        if key in by_id:
            raise StudioError(f"{label}: duplicate id {key!r}")
        by_id[key] = record
    return by_id


def load_record(file, schema):
    record = read_json(file)
    check_record(record, schema, file)
    return record
