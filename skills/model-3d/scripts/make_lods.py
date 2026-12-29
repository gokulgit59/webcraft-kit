"""Make lower detail copies of every mesh: NAME_LOD0, NAME_LOD1, ...

blender -b --factory-startup -P make_lods.py -- in.blend out.blend --ratios 0.5 0.25
Decimation is a starting point: look at every level, and rebuild by hand where the outline breaks.
"""
import argparse
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
p = argparse.ArgumentParser(prog='make_lods.py')
p.add_argument('source')
p.add_argument('out')
p.add_argument('--ratios', type=float, nargs='+', default=[0.5, 0.25])
p.add_argument('--min-tris', type=int, default=50, help='meshes smaller than this are left alone (default 50)')
opt = p.parse_args(argv)

bpy.ops.wm.open_mainfile(filepath=os.path.abspath(opt.source))
for obj in [o for o in bpy.context.scene.objects if o.type == 'MESH' and '_LOD' not in o.name]:
    obj.data.calc_loop_triangles()
    if len(obj.data.loop_triangles) < opt.min_tris:
        print(f'{obj.name}: {len(obj.data.loop_triangles)} triangles, left alone')
        continue
    base = obj.name
    obj.name = f'{base}_LOD0'
    counts = []
    for level, ratio in enumerate([None, *opt.ratios]):
        if level:
            copy = obj.copy()
            copy.data = obj.data.copy()
            copy.name = f'{base}_LOD{level}'
            for collection in obj.users_collection:
                collection.objects.link(copy)
            decimate = copy.modifiers.new('decimate', 'DECIMATE')
            decimate.ratio = ratio
            decimate.use_collapse_triangulate = True
        else:
            copy = obj
        mesh = copy.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        mesh.calc_loop_triangles()
        counts.append(len(mesh.loop_triangles))
    print(f"{base}: {' -> '.join(map(str, counts))} triangles")
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt.out))
