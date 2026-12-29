# Export

`export_glb.py` writes a binary glTF with modifiers applied and Y up.

- **three.js:** load with `GLTFLoader`. No rotation or scale fix should be needed. If one is, the fault is in the source file.
- **Unity:** Unity does not import `.glb` by itself. Add the glTFast package (`com.unity.cloud.gltfast`), or export FBX from Blender with "Apply Transform" and check the result in the Inspector: rotation 0, scale 1.
- Draco or Meshopt compression shrinks downloads and needs the matching decoder in the loader. The `bpy` package may print that these are unavailable; the export is then uncompressed.

## What check_model.py reports
| Result | Meaning |
|---|---|
| `open-edges` | a hole, or a border that is meant (`--open-ok`) |
| `non-manifold` | an edge shared by three or more faces |
| `loose`, `zero-area` | stray points, edges or flat faces |
| `scale`, `rotation` | not applied |
| `no-uvs` | no UV map, or all points in one spot |
| `triangles`, `size` | over budget, or outside the size you gave |
| `texture-size`, `texture-missing` | too large, not a power of two, or unreadable |
| `name` | a default name |

It welds points closer than 0.01 mm before judging edges, because exporters split them at seams. It does not judge the look, the shading, UV overlap, flipped normals or rigging.
