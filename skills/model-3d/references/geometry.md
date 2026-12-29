# Scale, pivots, topology, names

## Scale and pivots
- One Blender unit is one metre. Unity and glTF use metres too.
- Apply scale and rotation (Ctrl+A) before export. A parent empty may sit at the origin; meshes keep scale 1.
- Pivot where the thing is placed or turns: bottom centre for props, hinge for a door, axle for a wheel, between the feet for a character.

## Topology
- Closed surfaces unless the object is meant to be open. No edge with more than two faces. No faces inside faces, no loose points.
- Quads while modelling where it will bend or be subdivided; the export is triangles either way. Long thin triangles shade badly.
- Spend triangles on the outline. Flat detail belongs in the texture or normal map.
- Deforming meshes need edge loops at the joints and a test pose.
- Recalculate normals outside (Shift+N) and look with Face Orientation on: all blue.
- Hard edges: mark sharp and give the UV island a split there, or the normal map shows the seam.

## Names
`thing_part_side`, lower case, no spaces: `cart_wheel_fl`. Materials `thing_surface`, textures `thing_surface_albedo`, levels `_LOD0`, `_LOD1`. Never leave `Cube.001`.

## LODs
`make_lods.py` uses Blender's decimate and leaves meshes under `--min-tris` (50) alone, because a small box falls apart. Unity builds a LOD Group from the `_LODn` names in an imported model. In three.js use `THREE.LOD` with your own distances. Add levels only when profiling shows triangles or overdraw at distance matter.
