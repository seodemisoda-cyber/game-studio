#!/usr/bin/env python3
"""Build an original, two-joint signal vane as a self-contained glTF 2.0 fixture."""

import argparse
import base64
import json
import math
import struct
from pathlib import Path


def build():
    payload, views, accessors = bytearray(), [], []

    def accessor(values, fmt, kind, component, *, bounds=False, target=None):
        while len(payload) % 4:
            payload.append(0)
        offset = len(payload)
        for row in values:
            payload.extend(struct.pack("<" + fmt, *row))
        view = {"buffer": 0, "byteOffset": offset, "byteLength": len(payload) - offset}
        if target:
            view["target"] = target
        result = {"bufferView": len(views), "componentType": component, "count": len(values), "type": kind}
        if bounds:
            result.update(min=list(map(min, zip(*values))), max=list(map(max, zip(*values))))
        views.append(view)
        accessors.append(result)
        return len(accessors) - 1

    # Six vertices form two connected quads in the XY plane. The top section
    # follows the hinge at y=0.5. Coordinates and translations are metres.
    points = [(-.16, 0, 0), (.16, 0, 0), (-.16, .5, 0), (.16, .5, 0),
              (-.12, 1, 0), (.12, 1, 0)]
    position = accessor(points, "3f", "VEC3", 5126, bounds=True, target=34962)
    normals = accessor([(0, 0, 1)] * 6, "3f", "VEC3", 5126, target=34962)
    joint_ids = [(0, 0, 0, 0)] * 2 + [(0, 1, 0, 0)] * 2 + [(1, 0, 0, 0)] * 2
    joints = accessor(joint_ids, "4B", "VEC4", 5121, target=34962)
    weight_values = [(1, 0, 0, 0)] * 2 + [(.5, .5, 0, 0)] * 2 + [(1, 0, 0, 0)] * 2
    weights = accessor(weight_values, "4f", "VEC4", 5126, target=34962)
    index = accessor([(i,) for i in (0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5)],
                     "H", "SCALAR", 5123, target=34963)
    identity = (1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
    hinge_inverse = (*identity[:13], -.5, 0, 1)
    inverse_binds = accessor([identity, hinge_inverse], "16f", "MAT4", 5126)
    times = accessor([(0,), (.5,), (1,)], "f", "SCALAR", 5126, bounds=True)
    rotations = [(0, 0, math.sin(math.radians(a) / 2), math.cos(math.radians(a) / 2))
                 for a in (0, 38, 0)]
    turns = accessor(rotations, "4f", "VEC4", 5126)
    return {
        "asset": {"version": "2.0", "generator": "Game Studio authored rig calibration 1.0"},
        "scene": 0, "scenes": [{"nodes": [0, 2]}],
        "nodes": [{"name": "Base", "children": [1]}, {"name": "Hinge", "translation": [0, .5, 0]},
                  {"name": "SignalVane", "mesh": 0, "skin": 0}],
        "skins": [{"name": "VaneRig", "skeleton": 0, "joints": [0, 1], "inverseBindMatrices": inverse_binds}],
        "meshes": [{"name": "SignalVane", "primitives": [{"attributes": {"POSITION": position, "NORMAL": normals,
                   "JOINTS_0": joints, "WEIGHTS_0": weights}, "indices": index, "material": 0}]}],
        "materials": [{"name": "Amber cloth", "doubleSided": True, "pbrMetallicRoughness": {
            "baseColorFactor": [.82, .41, .12, 1], "metallicFactor": 0, "roughnessFactor": .85}}],
        "animations": [{"name": "TiltAndSettle", "samplers": [{"input": times, "output": turns,
                         "interpolation": "LINEAR"}], "channels": [{"sampler": 0,
                         "target": {"node": 1, "path": "rotation"}}]}],
        "buffers": [{"byteLength": len(payload), "uri": "data:application/octet-stream;base64," +
                     base64.b64encode(payload).decode("ascii")}],
        "bufferViews": views, "accessors": accessors,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    out = parser.parse_args().output
    out.write_text(json.dumps(build(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
