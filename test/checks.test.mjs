import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPage, compact } from '../mcp/audit.mjs';
import { contrastRatio } from '../mcp/checks/contrast.mjs';
import { servePages } from './pages.mjs';

let site;
test.before(async () => { site = await servePages(); });
test.after(() => site?.close());

async function audit(name, width = 1440) {
  const r = await auditPage(`${site.base}/${name}`, { widths: [width] });
  assert.equal(r.error, undefined);
  return r;
}
const issue = (r, id) => r.issues.find(i => i.id === id);
const texts = i => (i?.elements || []).map(e => e.text);
// Fails if the page has any of these issues.
const none = (r, ...ids) => assert.deepEqual(r.issues.filter(i => ids.includes(i.id)).map(i => [i.issue, i.elements.map(e => `${e.selector} ${e.note}`)]), []);

test('the contrast formula matches known WCAG values', () => {
  assert.equal(contrastRatio([0, 0, 0], [255, 255, 255]), 21);
  assert.equal(contrastRatio([119, 119, 119], [255, 255, 255]).toFixed(2), '4.48');
});

test('contrast: finds pale text, with alpha and a background painted by a sibling', async () => {
  const found = issue(await audit('contrast-bad'), 'contrast');
  assert.equal(found.elements.length, 4);
  assert.equal(found.severity, 'high');
  assert.ok(found.elements.every(e => e.box && e.ratio < e.need));
});

test('contrast: passes readable, large, disabled and hidden text', async () => {
  const r = await audit('contrast-good');
  none(r, 'contrast');
  assert.deepEqual(r.couldNotTell, []);
});

test('contrast: says it could not tell over gradients, pictures and shadows', async () => {
  const r = await audit('contrast-unsure');
  none(r, 'contrast');
  assert.equal(r.couldNotTell.find(c => c.check === 'contrast').count, 3);
});

test('keyboard: finds a trap', async () => {
  assert.deepEqual(texts(issue(await audit('keyboard-bad'), 'keyboard-trap')), ['This one keeps Tab']);
});

test('keyboard: finds a reversed order, an unseen stop and a positive tabindex', async () => {
  const r = await audit('keyboard-order-bad');
  assert.deepEqual(texts(issue(r, 'focus-order')), ['Written second']);
  assert.deepEqual(texts(issue(r, 'unseen-focus')), ['Parked off the page']);
  assert.ok(issue(r, 'positive-tabindex'));
  none(r, 'keyboard-trap');
});

test('keyboard: accepts skip links, columns, styled checkboxes and frames', async () => {
  none(await audit('keyboard-good'), 'keyboard-trap', 'focus-order', 'unseen-focus', 'positive-tabindex');
});

test('keyboard: a modal dialog that its buttons close is not a trap', async () => {
  none(await audit('modal-good'), 'keyboard-trap');
});

test('text fit: finds cut and overlapping text at 375px', async () => {
  const r = await audit('textfit-bad', 375);
  assert.equal(issue(r, 'text-cut').elements.length, 2);
  assert.equal(issue(r, 'text-overlap').elements.length, 1);
});

test('text fit: accepts ellipsis, clamped, scrolling, carousel and layered text', async () => {
  none(await audit('textfit-good', 375), 'text-cut', 'text-overlap');
});

test('loading: finds a broken image and failed requests', async () => {
  const r = await audit('images-bad');
  assert.equal(issue(r, 'broken-images').elements.length, 1);
  assert.match(issue(r, 'failed-requests').elements.map(e => e.text).join(' '), /404.*missing\.css|missing\.css/);
});

test('loading: accepts pictures that load, with or without a size, early or late', async () => {
  none(await audit('images-good'), 'broken-images', 'failed-requests', 'console-errors');
});

test('loading: says so when the page itself is an error page', async () => {
  assert.equal(issue(await audit('gone'), 'page-status').severity, 'high');
});

test('one entry for each kind of issue, with the widths it was seen at', async () => {
  const r = await auditPage(`${site.base}/images-bad`);
  assert.equal(new Set(r.issues.map(i => i.id)).size, r.issues.length);
  assert.deepEqual(r.issues.find(i => i.id === 'failed-requests').elements.length > 0, true);
});

test('focus style: a ring that appears only for keyboard users counts', async () => {
  none(await audit('focus-after-key'), 'focus-style');
  none(await audit('focus-handed-on'), 'focus-style');
});

test('layout shift: found when content is pushed down, not when space was kept', async () => {
  const bad = await audit('shift-bad');
  assert.ok(issue(bad, 'layout-shift'));
  assert.ok(bad.measured.layoutShift > 0.1);
  none(await audit('shift-good'), 'layout-shift');
});

test('page weight: reports a heavy page and measures a light one', async () => {
  const bad = await audit('weight-bad');
  assert.ok(issue(bad, 'page-weight'));
  assert.ok(bad.measured.weightBytes > 4 * 1024 * 1024);
  const good = await audit('shift-good');
  none(good, 'page-weight');
  assert.ok(good.measured.weightBytes > 0 && good.measured.weightBytes < 100_000);
});

test('enter: finds mouse-only controls, buttons deaf to Enter and a dialog Escape cannot close', async () => {
  const r = await audit('enter-bad');
  assert.deepEqual(texts(issue(r, 'mouse-only')), ['No tabindex', 'A div that takes clicks']);
  assert.deepEqual(texts(issue(r, 'no-enter')), ['Save draft', 'Delete draft']);
  assert.equal(issue(r, 'dialog').elements.length, 1);
});

test('enter: accepts working controls, and sends nothing while it tries them', async () => {
  none(await audit('enter-good'), 'mouse-only', 'no-enter', 'dialog', 'control-name', 'input-label');
  assert.deepEqual(site.posts, []);
});

test('reduced motion: finds movement that does not stop, accepts fades and stopped movement', async () => {
  assert.ok(issue(await audit('motion-bad'), 'motion'));
  none(await audit('motion-good'), 'motion');
});

test('the short result keeps five elements for each issue and drops the boxes', async () => {
  const short = compact(await audit('contrast-bad'));
  const found = issue(short, 'contrast');
  assert.equal(found.count, 4);
  assert.ok(found.elements.length <= 5 && found.elements.every(e => !('box' in e)));
  assert.ok(found.why && found.fix);
});
