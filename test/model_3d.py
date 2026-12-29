"""Runs the model-3d scripts and checks their verdicts. Needs the bpy package (pip install bpy): python test/model_3d.py"""
import json
import os
import subprocess
import sys
import tempfile

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'skills', 'model-3d', 'scripts')


def run(script, *args, expect=0):
    done = subprocess.run([sys.executable, os.path.join(SCRIPTS, script), *args], capture_output=True, text=True,
                          env={**os.environ, 'PYTHONDONTWRITEBYTECODE': '1'})
    assert done.returncode == expect, f'{script} {args}: exit {done.returncode}\n{done.stdout}\n{done.stderr}'
    return done.stdout


def report(*args, expect=0):
    out = run('check_model.py', *args, '--json', expect=expect)
    return json.loads(next(line for line in out.splitlines() if line.startswith('JSON '))[5:])


with tempfile.TemporaryDirectory() as d:
    path = lambda name: os.path.join(d, name)
    run('make_test_models.py', d)
    limits = ('--max-tris', '2000', '--min-size', '0.5', '--max-size', '2')
    for ext in ('blend', 'glb'):
        good = report(path(f'good.{ext}'), *limits)
        assert good['failed'] == 0 and good['triangles'] == 12, good
        bad = report(path(f'broken.{ext}'), *limits, expect=1)
        found = {r['check'] for r in bad['results'] if r['level'] == 'fail'}
        assert found == {'open-edges', 'scale', 'no-uvs', 'triangles', 'size', 'texture-size'}, found
    with open(path('plan.json'), 'w', encoding='utf-8') as f:
        json.dump({'name': 'cart', 'parts': [
            {'name': 'body', 'shape': 'box', 'size': [1.2, 0.8, 0.5], 'at': [0, 0, 0.3]},
            {'name': 'wheel', 'shape': 'cylinder', 'radius': 0.2, 'length': 0.08, 'axis': 'y', 'at': [0.4, -0.45, 0]}]}, f)
    run('blockout.py', path('plan.json'), path('cart.blend'))
    run('make_lods.py', path('cart.blend'), path('lods.blend'))
    run('export_glb.py', path('cart.blend'), path('cart.glb'))
    cart = report(path('cart.glb'))
    assert cart['failed'] == 0 and cart['triangles'] == 72, cart
    assert report(path('lods.blend'))['triangles'] == 72, 'lower levels are not counted'
    run('check_model.py', path('missing.glb'), expect=2)
print('model-3d: ok')
