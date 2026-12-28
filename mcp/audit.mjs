import { slopScan } from './slop.mjs';
import { ADVICE } from './issues.mjs';
import { installHelpers } from './checks/lib.js';
import { pageChecks } from './checks/page.mjs';
import { checkContrast } from './checks/contrast.mjs';
import { checkKeyboard } from './checks/keyboard.mjs';
import { textFit } from './checks/textfit.mjs';
import { watchNetwork, brokenImages, layoutShift, stillMoving } from './checks/loading.mjs';
import { checkActivation } from './checks/activate.mjs';
import { addressError, loadError, browserError } from './errors.mjs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WIDTHS = [375, 768, 1440];
const ORDER = { high: 0, medium: 1, low: 2 };
const MB = 1024 * 1024;

// Scroll to the bottom and back so that lazy pictures and reveal effects have happened.
async function scrollThrough() {
  const step = Math.max(400, innerHeight * 0.8);
  for (let y = 0, i = 0; y < document.documentElement.scrollHeight && i < 60; y += step, i++) {
    scrollTo({ top: y, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 80));
  }
  scrollTo({ top: 0, behavior: 'instant' });
}

async function settle(page, url) {
  const response = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  return response?.status() ?? 200;
}

// A smaller JPEG of a screenshot for the report. Very long pages are cut at the bottom.
async function thumbnail({ base64, maxWidth, maxHeight }) {
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const scale = Math.min(1, maxWidth / bitmap.width);
  const height = Math.min(Math.round(bitmap.height * scale), maxHeight);
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), height);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, bitmap.height * scale);
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.7 });
  const data = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode(...data.subarray(i, i + 0x8000));
  return { src: 'data:image/jpeg;base64,' + btoa(text), width: canvas.width, height, scale, cut: bitmap.height * scale > maxHeight };
}

async function auditWidth(browser, lab, url, w, { dir, opts, deep, contrast }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 900 }, reducedMotion: opts.reducedMotion ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(installHelpers);
  await opts.onContext?.(ctx);
  const page = await ctx.newPage();
  const consoleErrors = [];
  // Failed loads are reported with their address by the network check, so leave them out here.
  page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => consoleErrors.push(String(e).slice(0, 200)));
  const net = watchNetwork(page);
  const status = await settle(page, url);
  const shift = await page.evaluate(layoutShift);
  await page.evaluate(scrollThrough);
  await page.waitForTimeout(500);
  // The page's own errors, taken before the checks touch it: the keyboard and Enter
  // tests block requests and so cause errors of their own.
  const errors = [...consoleErrors];
  const screenshot = join(dir, `page-${w}.png`);
  // caret: 'initial' stops Playwright adding a style tag, which a content security policy reports as an error.
  await page.screenshot({ path: screenshot, fullPage: true, caret: 'initial' });
  await page.evaluate(() => window.__wc.saveScroll());
  const html = await page.content();
  // Many sites draw their focus ring only once a key has been used.
  await page.keyboard.press('Shift');
  const { found, ...checks } = await page.evaluate(pageChecks);
  const images = await page.evaluate(brokenImages);
  const fit = w < 500 ? await page.evaluate(textFit) : null;
  const colours = contrast ? await checkContrast(page, lab) : null;
  const weight = await net.weight();
  const failed = [...net.failed];
  const keyboard = deep ? await checkKeyboard(page) : null;
  let boxes = await page.evaluate(() => { window.__wc.restoreScroll(); return window.__wc.boxes(); });
  let activation = null;
  if (deep) {
    activation = await checkActivation(page);
    const later = await page.evaluate(() => window.__wc?.boxes()).catch(() => null);
    if (later) boxes = later.map((b, i) => boxes[i] ?? (i < boxes.length ? null : b));
  }
  const picture = opts.pictures ? await lab.evaluate(thumbnail, { base64: (await readFile(screenshot)).toString('base64'), maxWidth: w < 500 ? 375 : 960, maxHeight: 9000 }) : undefined;
  await ctx.close();
  return { status, view: { width: w, screenshot, consoleErrors: errors, ...checks }, found, images, fit, colours, weight, failed, shift, keyboard, activation, boxes, picture, html };
}

async function auditMotion(browser, url, w, opts) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(installHelpers);
  await opts.onContext?.(ctx);
  const page = await ctx.newPage();
  await settle(page, url);
  await page.waitForTimeout(1500);
  const moving = await page.evaluate(stillMoving);
  const boxes = await page.evaluate(() => window.__wc.boxes());
  await ctx.close();
  return moving.map(m => ({ ...m, box: boxes[m.ref], width: w }));
}

function collect(results, motion) {
  const issues = [], couldNotTell = [];
  const widest = results.reduce((a, b) => (b.view.width > a.view.width ? b : a));
  const at = (r, list) => list.map(({ ref, check, ...e }) => ({ ...e, box: r.boxes[ref] ?? null, width: r.view.width }));
  // One entry for each element, whichever width it was seen at first.
  const unique = list => [...new Map([...list].reverse().map(e => [e.selector ?? e.text, e])).values()].reverse();
  const everywhere = pick => unique(results.flatMap(r => at(r, pick(r) || [])));
  const add = (id, severity, issue, elements = [], extra = {}) => {
    const [group, why, fix] = ADVICE[id];
    issues.push({ id, group, severity, issue, why, fix, ...extra, elements });
  };
  const marked = (r, check) => at(r, r.found.filter(f => f.check === check));

  for (const r of results) {
    const v = r.view, width = v.width;
    if (v.overflowX) add('horizontal-scroll', 'high', 'Horizontal scroll', marked(r, 'overflowX'), { width });
    if (v.consoleErrors.length) add('console-errors', 'high', `${v.consoleErrors.length} console error(s)`, v.consoleErrors.slice(0, 5).map(text => ({ text, width })), { width, sample: v.consoleErrors[0] });
    if (v.textUnder12px) add('small-text', 'medium', `${v.textUnder12px} text node(s) under 12px`, marked(r, 'textUnder12px'), { width });
    if (width === 375 && v.targetsUnder24px) add('tap-targets', 'medium', `${v.targetsUnder24px} tap target(s) under 24px`, marked(r, 'targetsUnder24px'), { width });
  }

  const r0 = results[0], v0 = r0.view;
  if (r0.status >= 400) add('page-status', 'high', `The page itself answered with status ${r0.status}, so everything here is about the error page`);
  if (v0.noVisibleFocus) add('focus-style', 'high', `${v0.noVisibleFocus} control(s) with no visible change on focus`, marked(r0, 'noVisibleFocus'));
  if (!v0.viewportMeta) add('viewport-meta', 'high', 'Missing viewport meta');
  if (!v0.lang) add('lang', 'medium', 'Missing html lang');
  if (v0.h1Count !== 1) add('h1', 'medium', `${v0.h1Count} h1 elements (expected 1)`);
  if (v0.headingSkips) add('heading-skip', 'low', 'Heading levels skip', marked(r0, 'headingSkips'));
  if (v0.imagesWithoutAlt) add('image-alt', 'high', `${v0.imagesWithoutAlt} image(s) without alt`, marked(r0, 'imagesWithoutAlt'));
  if (v0.buttonsWithoutName) add('control-name', 'high', `${v0.buttonsWithoutName} control(s) without an accessible name`, marked(r0, 'buttonsWithoutName'));
  if (v0.inputsWithoutLabel) add('input-label', 'high', `${v0.inputsWithoutLabel} input(s) without a label`, marked(r0, 'inputsWithoutLabel'));

  const images = everywhere(r => r.images);
  if (images.length) add('broken-images', 'high', `${images.length} image(s) that did not load`, images);

  const failed = [...new Map(results.flatMap(r => r.failed).map(f => [f.url, f])).values()];
  if (failed.length) {
    const needed = failed.some(f => /document|stylesheet|script|image|font|fetch|xhr/.test(f.type));
    add('failed-requests', needed ? 'high' : 'low', `${failed.length} request(s) failed`, failed.slice(0, 20).map(f => ({ text: `${f.reason}: ${f.url.slice(0, 160)}` })), { sample: `${failed[0].reason}: ${failed[0].url.slice(0, 160)}` });
  }

  const shift = results.reduce((a, b) => (b.shift.value > a.shift.value ? b : a));
  if (shift.shift.value > 0.1) add('layout-shift', shift.shift.value > 0.25 ? 'high' : 'medium', `Layout shift ${shift.shift.value} while loading`, at(shift, shift.shift.elements), { width: shift.view.width });

  const weight = widest.weight;
  if (weight.bytes > 3 * MB) add('page-weight', weight.bytes > 8 * MB ? 'medium' : 'low', `Page weighs ${(weight.bytes / MB).toFixed(1)} MB over ${weight.requests} requests`, weight.biggest.map(b => ({ text: `${Math.round(b.bytes / 1024)} KB: ${b.url.slice(0, 160)}` })));

  const low = everywhere(r => r.colours?.fails);
  if (low.length) add('contrast', low.some(e => e.ratio < 3) ? 'high' : 'medium', `${low.length} text element(s) with low contrast`, low.sort((a, b) => a.ratio - b.ratio), { sample: low[0].note });
  const unsure = everywhere(r => r.colours?.unknown);
  if (unsure.length) {
    const reasons = {};
    for (const u of unsure) reasons[u.note] = (reasons[u.note] || 0) + 1;
    couldNotTell.push({ check: 'contrast', count: unsure.length, reasons, elements: unsure.slice(0, 20) });
  }

  const cut = everywhere(r => r.fit?.cut);
  if (cut.length) add('text-cut', 'medium', `${cut.length} piece(s) of text cut off at 375px`, cut, { width: 375 });
  const lap = everywhere(r => r.fit?.overlap);
  if (lap.length) add('text-overlap', 'medium', `${lap.length} place(s) where text overlaps at 375px`, lap, { width: 375 });

  const k = widest.keyboard;
  if (k) {
    if (k.traps.length) add('keyboard-trap', 'high', 'Keyboard trap: Tab cannot leave', at(widest, k.traps));
    if (k.unseen.length) add('unseen-focus', 'medium', `${k.unseen.length} tab stop(s) that cannot be seen`, at(widest, k.unseen));
    if (k.order.length) add('focus-order', 'low', `${k.order.length} place(s) where Tab runs against the layout`, at(widest, k.order));
    if (k.positive.length) add('positive-tabindex', 'low', `${k.positive.length} control(s) with a positive tabindex`, at(widest, k.positive));
    for (const reason of k.couldNotTell) couldNotTell.push({ check: 'keyboard', count: 1, reasons: { [reason]: 1 }, elements: [] });
  }
  const a = widest.activation;
  if (a) {
    if (a.mouseOnly.length) add('mouse-only', 'high', `${a.mouseOnly.length} clickable element(s) out of reach of the keyboard`, at(widest, a.mouseOnly));
    if (a.noKeys.length) add('no-enter', 'high', `${a.noKeys.length} control(s) that do not react to Enter`, at(widest, a.noKeys));
    if (a.dialogs.length) add('dialog', 'medium', `${a.dialogs.length} dialog(s) that the keyboard cannot use properly`, at(widest, a.dialogs));
  }
  if (motion.length) add('motion', 'medium', `${motion.length} element(s) still move when reduced motion is asked for`, motion.map(({ ref, ...m }) => m));

  // One entry for each kind of issue, listing the widths it was seen at.
  const merged = [];
  for (const i of issues) {
    const same = merged.find(m => m.id === i.id);
    if (!same) { merged.push(i.width ? { ...i, widths: [i.width] } : i); continue; }
    same.widths.push(i.width);
    if ((parseInt(i.issue, 10) || 0) > (parseInt(same.issue, 10) || 0)) same.issue = i.issue;
    same.elements = unique([...same.elements, ...i.elements]);
  }
  for (const m of merged) delete m.width;
  issues.length = 0;
  issues.push(...merged);

  issues.sort((x, y) => ORDER[x.severity] - ORDER[y.severity]);
  return { issues, couldNotTell, weight };
}

export async function auditPage(url, opts = {}) {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { return { error: 'Playwright is not installed. Run: npm i playwright && npx playwright install chromium' }; }
  const wrong = addressError(url);
  if (wrong) return { error: wrong };
  const dir = await mkdtemp(join(tmpdir(), 'webcraft-'));
  let browser;
  try { browser = await chromium.launch({ ...(process.env.WEBCRAFT_CHROMIUM ? { executablePath: process.env.WEBCRAFT_CHROMIUM } : {}), ...opts.launch }); }
  catch (e) { await rm(dir, { recursive: true, force: true }); return { error: browserError(e) }; }
  const widths = opts.widths || WIDTHS;
  const widest = Math.max(...widths), narrowest = Math.min(...widths);
  const results = [];
  let motion = [];
  try {
    const lab = await (await browser.newContext()).newPage(); // blank page for reading pixels
    for (const w of widths) results.push(await auditWidth(browser, lab, url, w, { dir, opts, deep: w === widest, contrast: w === widest || w === narrowest }));
    motion = await auditMotion(browser, url, widest, opts);
  } catch (e) {
    if (process.env.WEBCRAFT_DEBUG) console.error(e.stack || e);
    await rm(dir, { recursive: true, force: true });
    return { error: loadError(e, url) };
  }
  finally { await browser.close(); }
  const { issues, couldNotTell, weight } = collect(results, motion);
  const k = results.find(r => r.keyboard)?.keyboard;
  return {
    url,
    title: results[0].view.title,
    checkedAt: new Date().toISOString(),
    issues,
    couldNotTell,
    measured: {
      weightBytes: weight.bytes, requests: weight.requests,
      layoutShift: Math.max(...results.map(r => r.shift.value)),
      textContrastChecked: Math.max(...results.map(r => r.colours?.checked ?? 0)),
      tabStops: k?.stops ?? 0,
    },
    slop: slopScan(results[0].html),
    viewports: results.map(r => r.view),
    ...(opts.pictures ? { pictures: results.map(r => ({ ...r.picture, view: r.view.width })) } : {}),
    notChecked: ['screen reader behaviour', 'real-device touch behaviour', 'anything behind a click, a form or a login', 'movement drawn by scripts on a canvas or by changing styles'],
  };
}

// A shorter result for an AI assistant or a terminal: five elements for each issue, no boxes.
export function compact(result) {
  if (result.error) return result;
  const trim = list => list.slice(0, 5).map(({ box, width, ...e }) => e);
  const { pictures, ...rest } = result;
  return {
    ...rest,
    issues: result.issues.map(({ elements, ...i }) => ({ ...i, count: elements.length || undefined, elements: trim(elements) })),
    couldNotTell: result.couldNotTell.map(c => ({ ...c, elements: trim(c.elements) })),
  };
}
