# 한결 — original character rig v1

Independent 3D character authoring module for **월남의 꿈**. The demo travel model is an original, stylized historical student in a charcoal-indigo jeogori, neutral trousers, cloth shoes and cross-body satchel. The mesh is not a copy of another game's assets or a licensed SMPL-X mesh.

## Deliverables

- `hangeol-v1.glb`: actual glTF 2.0 skinned asset (815,752 bytes), 22 joints, 13,290 material-split vertices, 25,448 triangles, 20 material primitives. Animation clips are `Idle_Breathe` (2.000 s) and `Walk_InPlace_Grounded` (0.933 s).
- `build_hangeol.py`: reproducible Blender 4.3 source for geometry, weights, skeleton, pose-solving, GLB and WCR1 export. The mesh is generated from ring lofts and shaped curves; face, eyes, hair ridges, hands/fingers, collar, shoes and satchel are geometry, not billboard sprites.
- `validate_hangeol.py`: independent post-export data validator (Python + NumPy). It checks GLB weights/skin indices, bind matrices, finite values, normal length, triangle index bounds, animation time/rotation continuity, runtime record sizes, matrix determinant, deformed stance-foot displacement, floor clearance and loop stability.

## Rebuild

Blender 4.3 CLI or a local Blender installation with the glTF exporter:

```bash
blender -b -t 4 --python build_hangeol.py -- \
  --out hangeol-v1.glb \
  --runtime hangeol.wcr \
  --blend hangeol.blend \
  --preview hangeol-preview.png
python validate_hangeol.py --glb hangeol-v1.glb --runtime hangeol.wcr
```

The `--runtime`, `--blend`, and `--preview` arguments are optional. Runtime output is a game-specific derivative: copy it into the desired game's asset pipeline instead of duplicating many large baked vertex frames. The `.blend` is optional because the source script reconstructs geometry and action data.

## Runtime binary contract: WCR1

Little-endian; one vertex record per unique rest vertex/material/normal. Positions are right-handed with **Y-up, forward −Z; metres** converted to integer millimetres; sole plane Y=0.020m. The coordinate map from Blender is (-x, z + .009, y). 

| Block | Layout |
|---|---|
| Header (16 bytes) | ASCII `WCR1`, uint32 vertex count, uint32 index count, uint32 walk-frame count (=24) |
| Vertex (24 bytes each) | int16 xyz mm; int8 normal xyz scaled by 127; uint8 shaded sRGB rgb; uint8 material id (1 leather, 4 cloth, 8 plain); uint8 joints[4]; uint8 weights[4] summing to 255; 3 zero pad bytes |
| Indices | uint16 indices, counterclockwise triangles |
| Joints | uint32 joint count (=22) |
| Poses | `(frames+1)*jointCount*12` float32, row-major affine matrices, skin transforms from rest to posed travel space; 0=idle, 1–24=walk phases 0/24 to 23/24 |

The matrices are already inverse-bind-precomposed in travel coordinates: for each vertex, weighted-sum the affine transform of its rest position (and transform the normal using only its linear 3×3 part if supported by the renderer), without multiplying another inverse bind. Wrap walk keyframe 24 to frame 1. Interpolate cyclically between frames if the runtime supports blend.

The controller should advance **1.20 metres per cycle**, with no root displacement embedded in the poses. One stance foot moves from −0.36 to +0.36 metres in local Z for 60% of each walk cycle. The pelvis is lowered dynamically based on the reachable ankle distance, not by stretching the legs. Actual shoe geometry is flat on the floor under stance; foot lift during swing, counter-swinging arms, upper-body counterrotation and restrained head motion add movement.

## Verified export (2026-12-31)

| Check | Result |
|---|---|
| Actual glTF skin and independent clip decode | 22 joints, normalized weights, continuous quaternion/translation loops |
| WCR1 length / triangle indexes / packed weights | 498,068 bytes, no out-of-range indexes, all weight sums 255 |
| Rest body height | 1.743 m |
| Minimum sole height over all 25 sampled poses | 0.020 m |
| Maximum measured stance displacement error against 50 mm/keypose controller movement | 0.0003 mm |
| Maximum vertex displacement at loop boundary (last keypose → first) | 0.0527 m |

A Blender Cycles still preview was rendered and visually inspected. The result has coherent clothing, original face details, proper proportions and skinning. It remains a **first stylized rig**, with simple material colors/procedural cloth and individually modeled forms, not a photoreal/AAA-ready character. It does not yet implement facial blend shapes, garment simulation, motion capture or a retargetable SMPL-X conversion. This is an independent scaffold: future SMPL-X adapters should operate on separately obtained model data under its actual licensing terms, then retarget to the stable named bones without silently copying licensed assets.
