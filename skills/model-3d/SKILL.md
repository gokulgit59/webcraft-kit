---
name: model-3d
description: Plan, build and check 3D models for games and the web with Blender - blockout from real sizes, scale and pivots, topology, UVs and texel density, LODs, naming, glTF export, budgets for Unity and three.js, and a script that checks triangle count, scale, open and non-manifold edges, missing UVs and texture sizes. Use when making, fixing, exporting or reviewing a 3D model or asset, or when a model arrives in the engine at the wrong size, turned, slow or with broken shading.
---

# 3D models for games and web

A model is done when the check passes and it has been looked at in the place it will be used.

The scripts need Blender (`blender -b --factory-startup --python-exit-code 2 -P script.py -- args`) or Python with the matching `bpy` package (`python script.py args`). Read a script before running it. Do not open a `.blend` from someone you do not trust with auto-run scripts enabled.

## Steps
1. **Plan** (`references/plan.md`): what it is for, how close the camera comes, target engine, real size in metres, pivot, budget. Write these down before modelling.
2. **Blockout** from real sizes: write a `plan.json` and run `scripts/blockout.py`, or block out by hand. Put it in the engine or page now, next to something of known size.
3. **Model** (`references/geometry.md`): pivots, topology, hard edges, naming.
4. **UVs and textures** (`references/uv-textures.md`): one texel density for things seen side by side. Blockout UVs are placeholders: unwrap before texturing.
5. **LODs** only where they pay: `scripts/make_lods.py`, then look at every level.
6. **Export** (`references/export.md`): `scripts/export_glb.py`.
7. **Check** the exported file, not only the `.blend`:
   `scripts/check_model.py model.glb --max-tris N --min-size M --max-size M`
   Fix every FAIL at its source and export again. Use `--open-ok` only for things that are meant to be open.
8. **Look** at it in the engine or page: size, pivot, shading, texture seams.
9. **Report** the check's output, the budget used, and what was not looked at.

## Rules
- Do not say a model is correct because it renders in Blender.
- Budgets here are starting points. The frame time on the target device decides.
- Do not use a model, texture or scan without knowing its licence.
