// Checks the skills and the plugin files: front matter, references, code samples.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, mkdtempSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8').replaceAll('\r\n', '\n');
const skills = readdirSync(join(root, 'skills'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const docs = skills.flatMap((skill) => {
  const refs = existsSync(join(root, 'skills', skill, 'references')) ? readdirSync(join(root, 'skills', skill, 'references')) : [];
  return ['SKILL.md', ...refs.map((f) => `references/${f}`)].map((file) => ({ skill, file, text: read('skills', skill, file) }));
});
const blocks = docs.flatMap(({ skill, file, text }) =>
  [...text.matchAll(/^```(\w*)\n([\s\S]*?)^```$/gm)].map((m, i) => ({ at: `${skill}/${file} block ${i + 1}`, lang: m[1], code: m[2] })));

function frontMatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, 'starts with front matter');
  return Object.fromEntries(match[1].split('\n').map((line) => {
    const pair = line.match(/^([a-z-]+): (\S.*)$/);
    assert.ok(pair, `front matter line is "key: value": ${line}`);
    // an unquoted YAML value may not contain ": " or " #"
    assert.ok(!/: | #/.test(pair[2]), `value of ${pair[1]} would not parse as YAML`);
    return [pair[1], pair[2]];
  }));
}

for (const skill of skills) {
  test(`${skill}: front matter and references`, () => {
    const text = read('skills', skill, 'SKILL.md');
    const meta = frontMatter(text);
    assert.equal(meta.name, skill, 'name equals the folder');
    assert.match(meta.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(meta.name.length <= 64);
    assert.ok(meta.description.length <= 1024, `description is ${meta.description.length} characters`);
    assert.ok(!/[<>]/.test(meta.description), 'no angle brackets in the description');

    const inSkill = docs.filter((d) => d.skill === skill);
    const linked = new Set(inSkill.flatMap((d) => [...d.text.matchAll(/references\/[\w-]+\.md/g)].map((m) => m[0])));
    for (const path of linked) assert.ok(existsSync(join(root, 'skills', skill, path)), `${path} exists`);
    for (const d of inSkill.filter((d) => d.file !== 'SKILL.md')) assert.ok(text.includes(d.file), `SKILL.md points to ${d.file}`);
  });
}

test('javascript, json and shell samples parse', () => {
  const dir = mkdtempSync(join(tmpdir(), 'skills-'));
  for (const { at, lang, code } of blocks) {
    if (lang === 'json') assert.doesNotThrow(() => JSON.parse(code), at);
    if (lang === 'bash') execFileSync('bash', ['-n'], { input: code });
    if (lang === 'js') {
      writeFileSync(join(dir, 'sample.mjs'), code);
      assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', join(dir, 'sample.mjs')], { stdio: 'pipe' }), at);
    }
  }
  rmSync(dir, { recursive: true, force: true });
});

test('the pixel check script runs and the GLSL samples compile', () => {
  const script = blocks.find((b) => b.at.startsWith('shader-port/references/pixel-check.md') && b.lang === 'js');
  const shaders = blocks.filter((b) => b.lang === 'glsl');
  assert.ok(script && shaders.length >= 2);
  const dir = mkdtempSync(join(tmpdir(), 'skills-'));
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'junction');
  writeFileSync(join(dir, 'pixel-check.mjs'), script.code);
  const run = (code) => {
    writeFileSync(join(dir, 'sample.frag'), code);
    try {
      return execFileSync(process.execPath, ['pixel-check.mjs', 'sample.frag'], { cwd: dir, encoding: 'utf8', stdio: 'pipe' });
    } catch (error) {
      return `${error.stdout}${error.stderr}`;
    }
  };
  for (const { at, code } of shaders) {
    const out = run(code);
    assert.match(out, /^(ok|FAIL) /m, `${at} compiles and links:\n${out}`);
    // the script's example case is the overlay shader in blend-modes.md
    if (at.startsWith('shader-port/references/blend-modes.md')) assert.match(out, /^ok /m, out);
  }
  rmSync(dir, { recursive: true, force: true });
});

test('plugin and marketplace files agree with the repository', () => {
  const plugin = JSON.parse(read('.claude-plugin', 'plugin.json'));
  const market = JSON.parse(read('.claude-plugin', 'marketplace.json'));
  assert.equal(market.plugins[0].name, plugin.name);
  assert.equal(market.plugins[0].source, './');
  for (const server of Object.values(plugin.mcpServers)) {
    for (const arg of server.args) assert.ok(existsSync(join(root, arg.replace('${CLAUDE_PLUGIN_ROOT}', '.'))), arg);
  }
  // a plugin install runs "npm ci" only when both files are there
  assert.ok(existsSync(join(root, 'package.json')) && existsSync(join(root, 'package-lock.json')));
  const locked = JSON.parse(read('package-lock.json')).packages['node_modules/playwright'].version;
  const asked = [...read('README.md').matchAll(/playwright@([\d.]+)/g)].map((m) => m[1]);
  assert.ok(asked.length > 0, 'the README names the Playwright version for plugin users');
  for (const version of asked) assert.equal(version, locked, 'README and lockfile name the same Playwright');
});
