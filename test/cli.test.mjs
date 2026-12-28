import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditPage } from '../mcp/audit.mjs';
import { renderReport } from '../mcp/report.mjs';
import { serveFixtures } from './serve.mjs';
import { servePages } from './pages.mjs';

const cli = fileURLToPath(new URL('../mcp/cli.mjs', import.meta.url));
// An object as the last argument is passed to execFile, for tests that need their own environment.
const run = (...args) => new Promise(done => {
  const options = typeof args.at(-1) === 'object' ? args.pop() : {};
  execFile(process.execPath, [cli, ...args], { maxBuffer: 1 << 24, ...options }, (error, stdout, stderr) => done({ code: error ? error.code : 0, stdout, stderr }));
});
let site, pages, dir;
test.before(async () => { site = await serveFixtures(); pages = await servePages(); dir = await mkdtemp(join(tmpdir(), 'webcraft-test-')); });
test.after(() => { site?.close(); pages?.close(); });

test('command line: exit code 1 and a report when --fail-on matches', async () => {
  const out = join(dir, 'broken.html');
  const r = await run(`${site.base}/broken.html`, '--fail-on', 'high', '--out', out);
  assert.equal(r.code, 1, r.stderr);
  assert.match(r.stdout, /high +Horizontal scroll/);
  assert.match(r.stdout, /Failed: \d+ kind/);
  const html = await readFile(out, 'utf8');
  assert.match(html, /things to fix/);
  assert.match(html, /data:image\/jpeg;base64,/);
  assert.match(html, /How to repair it/);
  // Nothing in the report may load from the network.
  assert.doesNotMatch(html, /(src|href)="https?:|url\(\s*["']?https?:|<script/i);
});

test('command line: exit code 0 on a clean page, and --json prints the result', async () => {
  const r = await run(`${site.base}/good.html`, '--fail-on', 'low', '--json');
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).issues, []);
});

test('command line: exit code 2 when the audit cannot run or the arguments are wrong', async () => {
  for (const args of [[], ['not-a-url'], ['http://127.0.0.1:1/'], ['file:///etc/hostname'], [`${site.base}/good.html`, '--fail-on', 'urgent'], ['--nope']]) {
    const r = await run(...args);
    assert.equal(r.code, 2, args.join(' '));
    assert.ok(r.stderr.length > 10, args.join(' '));
  }
});

test('command line: errors say in plain words what to do', async () => {
  const cases = [
    ['localhost:3000', /Write the address in full: http:\/\/localhost:3000/],
    ['example.com', /Write the address in full: https:\/\/example\.com/],
    ['http://nope.invalid/', /No server was found for nope\.invalid/],
    ['http://127.0.0.1:1/', /does not open this port/],
  ];
  for (const [url, message] of cases) assert.match((await run(url)).stderr, message, url);
  assert.match((await run(`${site.base}/good.html`, '--out', dir)).stderr, /is a folder/);
});

test('command line: a missing browser says what to install', async () => {
  const env = { ...process.env, WEBCRAFT_CHROMIUM: join(dir, 'no-such-chrome') };
  assert.match((await run(`${site.base}/good.html`, { env })).stderr, /WEBCRAFT_CHROMIUM/);
  delete env.WEBCRAFT_CHROMIUM;
  env.PLAYWRIGHT_BROWSERS_PATH = join(dir, 'no-browsers');
  assert.match((await run(`${site.base}/good.html`, { env })).stderr, /npx playwright@[\d.]+ install chromium/);
});

test('command line: no screenshots are left in the temp folder unless --json names them', async () => {
  const tmp = await mkdtemp(join(dir, 'tmp-'));
  const env = { ...process.env, TMPDIR: tmp, TEMP: tmp, TMP: tmp };
  assert.equal((await run(`${site.base}/good.html`, { env })).code, 0);
  await run('http://nope.invalid/', { env });
  assert.deepEqual((await readdir(tmp)).filter(n => n.startsWith('webcraft-')), []);
});

test('report: everything that came from the audited page is escaped', async () => {
  const result = await auditPage(`${pages.base}/hostile`, { pictures: true });
  assert.equal(result.error, undefined);
  assert.ok(result.issues.length > 0);
  const html = renderReport(result);
  assert.doesNotMatch(html, /<script|<img src=x/i);
  assert.match(html, /&lt;img src=x/);
});

test('report: it passes its own audit', async () => {
  const bad = await auditPage(`${site.base}/broken.html`, { pictures: true });
  pages.add('report', renderReport(bad));
  const own = await auditPage(`${pages.base}/report`);
  assert.equal(own.error, undefined);
  assert.deepEqual(own.issues.map(i => [i.issue, i.elements.map(e => `${e.selector} ${e.note}`)]), []);
});
