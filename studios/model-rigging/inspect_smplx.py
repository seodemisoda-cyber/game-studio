#!/usr/bin/env python3
"""Report the numeric array layout of an operator-supplied SMPL-X NPZ."""

import argparse
import ast
import hashlib
import json
import math
import re
import sys
import zipfile
from pathlib import Path

ARRAYS = ("v_template", "f", "weights", "kintree_table", "shapedirs", "posedirs")


def array_shape(archive, name):
    entries = [item for item in archive.infolist() if item.filename == name + ".npy"]
    if len(entries) != 1:
        raise ValueError(f"{name}: expected one .npy entry")
    entry = entries[0]
    with archive.open(entry) as stream:
        if stream.read(6) != b"\x93NUMPY":
            raise ValueError(f"{name}: not NPY")
        version = stream.read(2)
        if version not in (b"\x01\x00", b"\x02\x00", b"\x03\x00"):
            raise ValueError(f"{name}: unsupported NPY format")
        count_size = 2 if version[0] == 1 else 4
        count = int.from_bytes(stream.read(count_size), "little")
        if not 0 < count <= 65536:
            raise ValueError(f"{name}: invalid header length")
        raw = stream.read(count)
        codec = "utf-8" if version[0] == 3 else "latin-1"
        header = ast.literal_eval(raw.decode(codec))
        if not isinstance(header, dict):
            raise ValueError(f"{name}: invalid array descriptor")
        shape, dtype = header.get("shape"), header.get("descr")
        numeric = re.fullmatch(r"[<>=|][ifu]([1-9][0-9]?)", dtype) if isinstance(dtype, str) else None
        if (not numeric or not isinstance(shape, tuple) or not 1 <= len(shape) <= 3
                or not all(type(n) is int and n > 0 for n in shape)):
            raise ValueError(f"{name}: expected a dense numeric array with positive dimensions")
        if stream.tell() + math.prod(shape) * int(numeric.group(1)) != entry.file_size:
            raise ValueError(f"{name}: array length disagrees with header")
        return shape


def inspect_model(file):
    if file.suffix.lower() != ".npz":
        raise ValueError("provide the numeric .npz from your licensed model package")
    with zipfile.ZipFile(file) as archive:
        layout = {name: array_shape(archive, name) for name in ARRAYS}
    vertices = layout["v_template"][0]
    if len(layout["weights"]) != 2:
        raise ValueError("weights should have one row per vertex and one column per skin joint")
    joints = layout["weights"][1]
    if (layout["v_template"] != (vertices, 3) or len(layout["f"]) != 2 or layout["f"][1] != 3
            or layout["weights"][0] != vertices or layout["kintree_table"] != (2, joints)
            or any(len(layout[n]) != 3 or layout[n][:2] != (vertices, 3) for n in ("shapedirs", "posedirs"))):
        raise ValueError("inconsistent template, faces, weights, skeleton or blend shape dimensions")
    with file.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    return {"file": file.name, "sha256": digest, "vertices": vertices, "skin_joint_columns": joints,
            "arrays": layout, "version_source": "Use the model package receipt for the release version."}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path, help="local SMPLX_*.npz")
    try:
        print(json.dumps(inspect_model(parser.parse_args().file), indent=2))
    except (ValueError, OSError, SyntaxError, zipfile.BadZipFile) as exc:
        print(f"error: {exc}", file=sys.stderr)
        sys.exit(1)
