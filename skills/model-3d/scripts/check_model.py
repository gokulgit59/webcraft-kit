"""Check a model before it goes into a game or a web page.

blender -b --factory-startup --python-exit-code 2 -P check_model.py -- crate.glb --max-tris 2000 --min-size 0.5 --max-size 2
python check_model.py crate.glb ...          (with the bpy module installed instead of Blender)

Reads .blend, .glb, .gltf, .fbx and .obj. Exit code 0: no failures. 1: something failed. 2: could not run.
"""
import argparse
import json
import math
import os
import re
import sys

import bpy
import bmesh  # only importable after bpy


def arguments():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    p = argparse.ArgumentParser(prog='check_model.py')
    p.add_argument('file')
    p.add_argument('--max-tris', type=int, default=10000, help='triangles for the whole file, lower LOD levels not counted (default 10000)')
    p.add_argument('--min-size', type=float, default=0.01, help='smallest allowed longest side, in metres')
    p.add_argument('--max-size', type=float, default=100.0, help='largest allowed longest side, in metres')
    p.add_argument('--max-texture', type=int, default=2048, help='largest texture side in pixels')
    p.add_argument('--open-ok', action='store_true', help='open edges are meant (planes, leaves, a terrain tile)')
    p.add_argument('--json', action='store_true')
    return p.parse_args(argv)


def load(path):
    ext = os.path.splitext(path)[1].lower()
    if not os.path.isfile(path):
        raise SystemExit_(f'no such file: {path}')
    if ext == '.blend':
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(path))
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if ext in ('.glb', '.gltf'):
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(path))
    elif ext == '.fbx':
        bpy.ops.import_scene.fbx(filepath=os.path.abspath(path))
    elif ext == '.obj':
        bpy.ops.wm.obj_import(filepath=os.path.abspath(path))
    else:
        raise SystemExit_(f'cannot read {ext or "a file without an extension"}')


class SystemExit_(Exception):
    pass


def textures_of(obj):
    found = {}
    for slot in obj.material_slots:
        tree = slot.material.node_tree if slot.material else None
        for node in tree.nodes if tree else []:
            if node.type == 'TEX_IMAGE' and node.image:
                found[node.image.name] = node.image
    return found


def check(opt):
    load(opt.file)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    results, objects, images = [], [], {}
    low, high = [math.inf] * 3, [-math.inf] * 3
    total = 0

    def add(level, check_id, where, note):
        results.append({'level': level, 'check': check_id, 'object': where, 'note': note})

    if not meshes:
        add('fail', 'no-mesh', '', 'the file holds no mesh')

    for obj in meshes:
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()  # as it will be exported: modifiers applied
        mesh.calc_loop_triangles()
        tris = len(mesh.loop_triangles)
        if not re.search(r'_LOD[1-9]\d*(\.\d+)?$', obj.name):  # the budget is for the nearest level
            total += tris
        matrix = obj.matrix_world.copy()
        for v in mesh.vertices:
            w = matrix @ v.co
            for i in range(3):
                low[i], high[i] = min(low[i], w[i]), max(high[i], w[i])

        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.transform(matrix)
        # exported files split vertices along UV seams and hard edges: weld them before judging the surface
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        boundary = sum(1 for e in bm.edges if len(e.link_faces) == 1)
        shared = sum(1 for e in bm.edges if len(e.link_faces) > 2)
        loose = sum(1 for e in bm.edges if not e.link_faces) + sum(1 for v in bm.verts if not v.link_edges)
        degenerate = sum(1 for f in bm.faces if f.calc_area() < 1e-10)
        area = sum(f.calc_area() for f in bm.faces)
        bm.free()
        if shared:
            add('fail', 'non-manifold', obj.name, f'{shared} edge(s) with more than two faces')
        if boundary:
            add('warn' if opt.open_ok else 'fail', 'open-edges', obj.name, f'{boundary} edge(s) with only one face (a hole or an open border)')
        if loose:
            add('fail', 'loose', obj.name, f'{loose} loose vertex or edge')
        if degenerate:
            add('fail', 'zero-area', obj.name, f'{degenerate} face(s) with no area')

        scale = matrix.to_scale()
        parent_free = obj.parent is None
        if any(abs(s - 1) > 1e-4 for s in obj.scale):
            add('fail', 'scale', obj.name, 'scale is (%.3g, %.3g, %.3g), not 1: apply it (Ctrl+A)' % tuple(obj.scale))
        elif any(s < 0 for s in scale):
            add('fail', 'scale', obj.name, 'mirrored by a negative scale: apply it and recalculate normals')
        # importers put their axis turn on the root object, so rotation is judged in .blend files only
        if opt.file.lower().endswith('.blend') and parent_free and any(abs(a) > 1e-4 for a in obj.rotation_euler):
            add('warn', 'rotation', obj.name, 'rotation is not applied')

        uv = mesh.uv_layers.active
        textures = textures_of(obj)
        images.update(textures)
        uv_area = 0.0
        if uv is None:
            add('fail', 'no-uvs', obj.name, 'no UV map')
        else:
            for t in mesh.loop_triangles:
                a, b, c = (uv.uv[i].vector for i in t.loops)
                uv_area += abs((b - a).cross(c - a)) / 2
            if uv_area < 1e-8:
                add('fail', 'no-uvs', obj.name, 'the UV map is empty (every point on one spot or line)')
        density = None
        if textures and uv_area > 0 and area > 0:
            side = max(max(i.size) for i in textures.values())
            density = round(math.sqrt(uv_area / area) * side)

        if re.fullmatch(r'(Cube|Cylinder|Sphere|Icosphere|Plane|Cone|Torus|Suzanne|Circle|Grid)(\.\d+)?', obj.name):
            add('warn', 'name', obj.name, 'default name')
        objects.append({'name': obj.name, 'triangles': tris, 'materials': len(obj.material_slots), 'texels_per_metre': density})
        evaluated.to_mesh_clear()

    size = [round(high[i] - low[i], 4) for i in range(3)] if meshes else [0, 0, 0]
    if total > opt.max_tris:
        add('fail', 'triangles', '', f'{total} triangles, budget {opt.max_tris}')
    if meshes and not opt.min_size <= max(size) <= opt.max_size:
        add('fail', 'size', '', f'longest side {max(size):g} m, expected {opt.min_size:g} to {opt.max_size:g} m')
    for name, image in sorted(images.items()):
        w, h = image.size
        if not w or not h:
            add('fail', 'texture-missing', name, 'the image could not be read')
            continue
        if max(w, h) > opt.max_texture:
            add('fail', 'texture-size', name, f'{w} x {h}, limit {opt.max_texture}')
        if w & (w - 1) or h & (h - 1):
            add('warn', 'texture-size', name, f'{w} x {h} is not a power of two')

    return {'file': os.path.basename(opt.file), 'triangles': total, 'size_m_xyz_blender': size,
            'textures': {n: list(i.size) for n, i in sorted(images.items())}, 'objects': objects, 'results': results,
            'failed': sum(1 for r in results if r['level'] == 'fail')}


def main():
    opt = arguments()
    try:
        report = check(opt)
    except (SystemExit_, RuntimeError) as error:
        print(f'check_model: {error}', file=sys.stderr)
        return 2
    if opt.json:
        print('JSON ' + json.dumps(report))
    else:
        print(f"{report['file']}: {report['triangles']} triangles, {' x '.join(f'{s:g}' for s in report['size_m_xyz_blender'])} m")
        for o in report['objects']:
            density = f", about {o['texels_per_metre']} texels per metre" if o['texels_per_metre'] else ''
            print(f"  {o['name']}: {o['triangles']} triangles, {o['materials']} material(s){density}")
        for r in report['results']:
            print(f"{r['level'].upper():4}  {r['check']}  {r['object']}  {r['note']}")
        print('PASS' if not report['failed'] else f"FAIL: {report['failed']}")
    return 1 if report['failed'] else 0


sys.exit(main())
