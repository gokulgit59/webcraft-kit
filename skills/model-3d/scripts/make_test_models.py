"""Write a good crate and a broken one, to see check_model.py pass and fail.

blender -b --factory-startup -P make_test_models.py -- out_folder
The broken one has: a missing face, no UVs, scale 3, a default name, a 3000 x 1000 texture and 3070 triangles (more than the 2000 asked for).
"""
import os
import sys

import bpy
import bmesh  # only importable after bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
out = os.path.abspath(argv[0] if argv else '.')
os.makedirs(out, exist_ok=True)


def material(name, width, height):
    image = bpy.data.images.new(name, width, height)
    image.pack()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    node = mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    bsdf = mat.node_tree.nodes['Principled BSDF']
    mat.node_tree.links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def add(name, bm, mat):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def save(name):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, f'{name}.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, f'{name}.glb'), export_format='GLB')


bpy.ops.wm.read_factory_settings(use_empty=True)
bm = bmesh.new()
bm.loops.layers.uv.new()  # calc_uvs fills a UV layer only if there is one
bmesh.ops.create_cube(bm, size=1, calc_uvs=True)
bmesh.ops.translate(bm, vec=(0, 0, 0.5), verts=bm.verts)  # pivot at the bottom centre
add('crate', bm, material('crate_albedo', 512, 512))
save('good')

bpy.ops.wm.read_factory_settings(use_empty=True)
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1)
bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=15, use_grid_fill=True)  # 6 * 16 * 16 * 2 = 3072 triangles
bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.faces[0]], context='FACES_ONLY')
obj = add('Cube', bm, material('crate_big', 3000, 1000))
obj.scale = (3, 3, 3)
save('broken')
print(f'wrote good and broken (.blend and .glb) to {out}')
