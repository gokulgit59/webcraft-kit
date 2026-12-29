// Checks what each skill folder ships: its README, its links and files, and that its scripts do what they say.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditPage } from '../mcp/audit.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const skills = readdirSync(join(root, 'skills'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === '__pycache__' ? [] : files(join(dir, e.name))) : [join(dir, e.name)]));
const python = ['python3', 'python'].find((cmd) => spawnSync(cmd, ['--version']).status === 0);
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });

for (const skill of skills) {
  const dir = join(root, 'skills', skill);
  test(`${skill}: short SKILL.md, a README for people, and no dead references`, () => {
    assert.ok(read(join(dir, 'SKILL.md')).split('\n').length <= 150, 'SKILL.md stays under 150 lines');
    assert.ok(existsSync(join(dir, 'README.md')), 'has a README.md');
    const readme = read(join(dir, 'README.md'));
    for (const heading of ['When to use it', 'Install only this skill', 'Example', 'Tested', 'Limits', 'Credits']) assert.ok(readme.includes(`## ${heading}\n`), `README has "${heading}"`);
    assert.ok(readme.includes(`cp -r webcraft-kit/skills/${skill} `) && readme.includes(`claude plugin install ${skill}@webcraft-kit`), 'README installs this skill');
    for (const file of files(dir).filter((f) => f.endsWith('.md'))) {
      const text = read(file);
      for (const [, link] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)[^)]*\)/g)) {
        // links inside code samples are examples, not links
        if (!text.replace(/^```[\s\S]*?^```$/gm, '').includes(`](${link}`)) continue;
        assert.ok(existsSync(join(dirname(file), link)), `${file}: ${link} exists`);
      }
      for (const [, path] of text.matchAll(/`((?:scripts|assets|references)\/[\w.-]+\.\w+)/g)) assert.ok(existsSync(join(dir, path)), `${file}: ${path} exists`);
    }
  });
}

test('links in the top level documents point to files', () => {
  for (const name of ['README.md', 'NOTICE.md']) {
    for (const [, link] of read(join(root, name)).matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)[^)]*\)/g)) assert.ok(existsSync(join(root, link)), `${name}: ${link}`);
  }
});

test('the marketplace offers every skill on its own, and the README lists it', () => {
  const market = JSON.parse(read(join(root, '.claude-plugin', 'marketplace.json')));
  const single = market.plugins.filter((p) => p.source !== './');
  assert.deepEqual(single.map((p) => p.name).sort(), [...skills].sort());
  for (const p of single) assert.equal(p.source, `./skills/${p.name}`);
  for (const skill of skills) assert.ok(read(join(root, 'README.md')).includes(`(skills/${skill}/README.md)`), `README links ${skill}`);
});

test('python scripts in the skills compile', { skip: !python }, () => {
  for (const file of files(join(root, 'skills')).filter((f) => f.endsWith('.py'))) {
    const done = run(python, ['-c', 'import sys; compile(open(sys.argv[1], encoding="utf-8").read(), sys.argv[1], "exec")', file]);
    assert.equal(done.status, 0, done.stderr);
  }
});

test('ship-check fails a build with planted faults and passes a sound one', { skip: !python }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ship-'));
  const put = (name, text) => { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), text); };
  const head = '<meta name="viewport" content="width=device-width"><title>Shop</title>';
  put('good/index.html', `<!doctype html><html lang="en"><head>${head}<meta name="description" content="A test shop."><meta property="og:image" content="https://example.com/og.png"><link rel="icon" href="/i.svg"></head><body><a href="#p">P</a><h2 id="p">P</h2></body></html>`);
  put('good/i.svg', '<svg/>'); put('good/og.png', ''); put('good/404.html', `<html lang="en"><head>${head}</head></html>`);
  put('bad/index.html', '<!doctype html><html><head></head><body><a href="#p">P</a><img src="hero.png"></body></html>');
  // put together here so that this file does not look like it holds a key
  put('bad/app.js', `const key = "${['sk', 'live', 'abcdefghijklmnop1234'].join('_')}";`);
  put('bad/.env', 'TOKEN=1');
  const script = join(root, 'skills', 'ship-check', 'scripts', 'check_build.py');
  const good = run(python, [script, join(dir, 'good'), '--json']);
  assert.equal(good.status, 0, good.stdout);
  assert.deepEqual(JSON.parse(good.stdout).results, []);
  const bad = run(python, [script, join(dir, 'bad'), '--json']);
  assert.equal(bad.status, 1);
  const found = new Set(JSON.parse(bad.stdout).results.map((r) => r.check));
  for (const check of ['title', 'lang', 'viewport', 'anchor', 'broken-link', 'description', 'secret', 'env-file']) assert.ok(found.has(check), check);
  assert.ok(!bad.stdout.includes('abcdefghijklmnop'), 'the key itself is not printed');
  assert.equal(run(python, [script, join(dir, 'nothing')]).status, 2);
  rmSync(dir, { recursive: true, force: true });
});

test('unity-performance: the scan finds each planted cost and nothing in the repaired script', { skip: !python }, () => {
  const script = join(root, 'skills', 'unity-performance', 'scripts', 'find_frame_costs.py');
  const faulty = run(python, [script, join(root, 'test', 'fixtures', 'unity', 'Faulty.cs')]);
  assert.equal(faulty.status, 1);
  for (const kind of ['lookup', 'linq', 'allocates-array', 'create-destroy', 'log', 'string-build']) assert.ok(faulty.stdout.includes(`  ${kind}  `), kind);
  const repaired = run(python, [script, join(root, 'test', 'fixtures', 'unity', 'Repaired.cs')]);
  assert.equal(repaired.status, 0, repaired.stdout);
});

test('unity-performance: two recordings are compared', { skip: !python }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'runs-'));
  const write = (name, ms) => writeFileSync(join(dir, name), `frame,main_thread_ms\n${Array.from({ length: 100 }, (_, i) => `${i},${ms}`).join('\n')}\n`);
  write('before.csv', 20); write('after.csv', 10);
  const script = join(root, 'skills', 'unity-performance', 'scripts', 'compare_runs.py');
  const done = run(python, [script, join(dir, 'before.csv'), join(dir, 'after.csv')]);
  assert.equal(done.status, 0, done.stderr);
  assert.match(done.stdout, /main_thread_ms, median \| 20\.00 \| 10\.00 \| -50%/);
  rmSync(dir, { recursive: true, force: true });
});

// compiled against stand-in Unity types: this catches C# mistakes, not wrong use of Unity
test('unity-performance: the frame recorder compiles', { skip: run('mcs', ['--version']).status !== 0 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'cs-'));
  const done = run('mcs', ['-target:library', `-out:${join(dir, 'a.dll')}`, join(root, 'test', 'fixtures', 'unity', 'stubs.cs'), join(root, 'skills', 'unity-performance', 'assets', 'FrameRecorder.cs')]);
  assert.equal(done.status, 0, done.stdout + done.stderr);
  rmSync(dir, { recursive: true, force: true });
});

test('ui-kit: the audit finds nothing on the demo page', async () => {
  const assets = join(root, 'skills', 'ui-kit', 'assets');
  const site = createServer((req, res) => {
    const name = req.url === '/ui-kit.css' ? 'ui-kit.css' : 'demo.html';
    res.writeHead(200, { 'content-type': extname(name) === '.css' ? 'text/css' : 'text/html; charset=utf-8' });
    res.end(read(join(assets, name)));
  });
  await new Promise((done) => site.listen(0, '127.0.0.1', done));
  const report = await auditPage(`http://127.0.0.1:${site.address().port}/demo.html`);
  site.close();
  assert.equal(report.error, undefined);
  assert.deepEqual(report.issues.map((i) => i.issue), []);
});
