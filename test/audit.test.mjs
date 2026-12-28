import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { auditPage } from '../mcp/audit.mjs';
import { serveFixtures } from './serve.mjs';

let site, good, broken;
test.before(async () => {
  site = await serveFixtures();
  good = await auditPage(`${site.base}/good.html`);
  broken = await auditPage(`${site.base}/broken.html`);
  assert.equal(good.error, undefined);
  assert.equal(broken.error, undefined);
});
test.after(() => site?.close());

const messages = r => r.issues.map(i => i.issue);

test('reports nothing on the good page', () => {
  assert.deepEqual(good.issues, []);
  assert.deepEqual(good.slop.findings, []);
});

test('finds each fault on the broken page', () => {
  const found = messages(broken).join('\n');
  for (const want of [/Horizontal scroll/, /console error/, /under 12px/, /tap target/, /Missing viewport meta/, /Missing html lang/, /0 h1 elements/, /Heading levels skip/, /image\(s\) without alt/, /without an accessible name/, /input\(s\) without a label/, /no visible change on focus/]) assert.match(found, want);
});

test('counts the controls that lose their focus outline', () => {
  // Three links and one button set outline: none. The input keeps the browser default.
  assert.equal(broken.viewports[0].noVisibleFocus, 4);
  assert.equal(good.viewports[0].noVisibleFocus, 0);
});

test('saves a screenshot at each width', async () => {
  assert.deepEqual(broken.viewports.map(v => v.width), [375, 768, 1440]);
  for (const v of broken.viewports) await access(v.screenshot);
});

test('refuses URLs that are not http or https', async () => {
  assert.match((await auditPage('file:///etc/hostname')).error, /Only http/);
});

test('returns an error when the page cannot be reached', async () => {
  assert.match((await auditPage('http://127.0.0.1:1/', { widths: [375] })).error, /Audit failed/);
});
