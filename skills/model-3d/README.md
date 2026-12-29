# model-3d

A skill for making 3D models for games and the web with Blender: plan, blockout from real sizes, scale and pivots, topology, UVs and texel density, LODs, naming, glTF export, budgets for Unity and three.js, and a check script that fails a model before it reaches the engine.

## When to use it
Making or reviewing a game prop or a web model, or finding out why one arrives at the wrong size, with holes or without textures. Not for sculpting, rigging, animation or engineering CAD.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/model-3d ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install model-3d@webcraft-kit
```

The scripts need Blender, or `pip install bpy` with a matching Python (they were run with `bpy` 5.3.1 on Python 3.13).

## Example
`scripts/make_test_models.py` writes a sound 1 m crate and a broken one. On the broken `.glb`, with `--max-tris 2000 --min-size 0.5 --max-size 2`, the check printed:

```text
broken.glb: 3070 triangles, 3 x 3 x 3 m
  Cube: 3070 triangles, 1 material(s)
FAIL  open-edges  Cube  4 edge(s) with only one face (a hole or an open border)
FAIL  scale  Cube  scale is (3, 3, 3), not 1: apply it (Ctrl+A)
FAIL  no-uvs  Cube  no UV map
WARN  name  Cube  default name
FAIL  triangles    3070 triangles, budget 2000
FAIL  size    longest side 3 m, expected 0.5 to 2 m
FAIL  texture-size  crate_big  3000 x 1000, limit 2048
WARN  texture-size  crate_big  3000 x 1000 is not a power of two
FAIL: 6
```

The sound crate passes.

## Tested
Run by the AI agent that packaged the skill, with the `bpy` module on Linux: the good and broken models as `.blend` and `.glb`; a five-part cart through blockout, LODs, export and check. Following it showed three faults that are now fixed: blockout and test boxes came out without UVs, decimation broke the cart's 12-triangle body into 2, and LOD levels were counted against the budget.

## Limits
- Not run with the Blender application itself, and nothing was opened in Unity or three.js.
- The check does not see flipped normals, overlapping UVs, bad shading or rigging problems.
- Budgets and texel densities are starting points, not measurements.

## Credits
Written for this repository (MIT). No third-party code or text. Blender is GPL software that you install yourself; these scripts only call its Python API.
