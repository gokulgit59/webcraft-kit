# Plan and budgets

Answer before modelling: what is it for; nearest and usual camera distance; engine (Unity, three.js, other) and target device; real size in metres; where the pivot goes; does it move, and in which parts; triangle, material and texture budget.

## Starting budgets
These are starting points for one object, not engine limits. Measure on the target and change them with a reason.

| Object | Phone or web | Desktop |
|---|---|---|
| Small prop | 300 to 1,500 triangles, 1 material, 512 px | 1,000 to 5,000, 1 to 2, 1024 px |
| Large prop or vehicle | 3,000 to 10,000, 1 to 2, 1024 px | 10,000 to 50,000, 2 to 3, 2048 px |
| Main character | 5,000 to 15,000, 1 to 3, 1024 px | 30,000 to 80,000, 2 to 5, 2048 px |

- **three.js:** each mesh with its own material is at least one draw call. Merge static parts that share a material; instance repeats. Keep the download for a whole scene near 2 MB.
- **Unity:** materials and shadow passes cost more than triangles for small props. With URP's SRP Batcher, share shaders; atlas textures where objects are seen together.

## blockout.py
`plan.json` holds `name` and `parts`. A box has `size` [x, y, z]; a cylinder has `radius`, `length`, `axis` (x, y or z) and optionally `segments`. `at` is the centre of the part's bottom face. Blender axes: x right, y back, z up.
```json
{"name": "crate", "parts": [{"name": "box", "shape": "box", "size": [0.8, 0.8, 0.8], "at": [0, 0, 0]}]}
```
All parts hang from one empty at the origin, on the floor: that is the model's pivot.
