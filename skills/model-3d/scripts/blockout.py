"""Build a blockout from real sizes, so that scale and pivot are right before any detail.

blender -b --factory-startup -P blockout.py -- plan.json blockout.blend
plan.json: {"name": "cart", "parts": [{"name": "body", "shape": "box", "size": [1.2, 0.8, 0.5], "at": [0, 0, 0.3]},
            {"name": "wheel_l", "shape": "cylinder", "radius": 0.2, "length": 0.08, "axis": "y", "at": [0.4, 0.44, 0]}]}
Metres. Blender axes: x right, y back, z up. "at" is the centre of the bottom face of the part.
"""
import json
import math
import os
import sys

import bpy
import bmesh  # only importable after bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
if len(argv) != 2:
    sys.exit('usage: blockout.py plan.json out.blend')
with open(argv[0], encoding='utf-8') as f:
    plan = json.load(f)

bpy.ops.wm.read_factory_settings(use_empty=True)
root = bpy.data.objects.new(plan['name'], None)  # one pivot for the whole model, on the floor at the origin
bpy.context.scene.collection.objects.link(root)

for part in plan['parts']:
    bm = bmesh.new()
    bm.loops.layers.uv.new()  # calc_uvs fills a UV layer only if there is one
    if part['shape'] == 'box':
        x, y, z = part['size']
        bmesh.ops.create_cube(bm, size=1, calc_uvs=True)
        bmesh.ops.scale(bm, vec=(x, y, z), verts=bm.verts)
        height = z
    elif part['shape'] == 'cylinder':
        r, length, axis = part['radius'], part['length'], part.get('axis', 'z')
        bmesh.ops.create_cone(bm, cap_ends=True, segments=part.get('segments', 16), radius1=r, radius2=r, depth=length, calc_uvs=True)
        if axis == 'x':
            bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
        elif axis == 'y':
            bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
        height = length if axis == 'z' else 2 * r
    else:
        sys.exit(f"unknown shape: {part['shape']}")
    mesh = bpy.data.meshes.new(part['name'])
    bm.to_mesh(mesh)  # the size is in the vertices, so every object keeps scale 1
    bm.free()
    obj = bpy.data.objects.new(part['name'], mesh)
    at = part.get('at', [0, 0, 0])
    obj.location = (at[0], at[1], at[2] + height / 2)
    obj.parent = root
    bpy.context.scene.collection.objects.link(obj)

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(argv[1]))
print(f"wrote {argv[1]}: {len(plan['parts'])} parts")
