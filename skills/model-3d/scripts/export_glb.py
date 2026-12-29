"""Export a .blend as .glb (modifiers applied, Y up), for Unity (with a glTF importer) or three.js.

blender -b --factory-startup -P export_glb.py -- model.blend model.glb
"""
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
if len(argv) != 2 or not argv[1].lower().endswith('.glb'):
    sys.exit('usage: export_glb.py model.blend model.glb')
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(argv[0]))
bpy.ops.export_scene.gltf(filepath=os.path.abspath(argv[1]), export_format='GLB', export_apply=True, export_yup=True)
print(f'wrote {argv[1]}: {os.path.getsize(argv[1])} bytes')
