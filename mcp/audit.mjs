import { slopScan } from './slop.mjs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WIDTHS = [375, 768, 1440];

function pageChecks() {
  const out = { overflowX: document.documentElement.scrollWidth > window.innerWidth + 1 };
  out.lang = document.documentElement.getAttribute('lang') || '';
  out.viewportMeta = !!document.querySelector('meta[name=viewport]');
  out.title = document.title || '';
  const h1 = document.querySelectorAll('h1').length; out.h1Count = h1;
  const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => Number(h.tagName[1]));
  out.headingSkips = levels.some((l, i) => i > 0 && l - levels[i - 1] > 1);
  out.imagesWithoutAlt = [...document.images].filter(i => !i.hasAttribute('alt')).length;
  const named = el => (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.getAttribute('title') || el.querySelector('img[alt]')?.getAttribute('alt') || '').length > 0;
  out.buttonsWithoutName = [...document.querySelectorAll('button,[role=button],a[href]')].filter(e => !named(e)).length;
  out.inputsWithoutLabel = [...document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea')].filter(i => !(i.id && document.querySelector(`label[for="${CSS.escape(i.id)}"]`)) && !i.closest('label') && !i.getAttribute('aria-label') && !i.getAttribute('aria-labelledby')).length;
  const small = [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24); });
  out.targetsUnder24px = small.length;
  let tiny = 0; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const n = walker.currentNode; if (n.textContent.trim().length > 2 && n.parentElement) { const fs = parseFloat(getComputedStyle(n.parentElement).fontSize); if (fs && fs < 12) tiny++; } }
  out.textUnder12px = tiny;
  out.noVisibleFocus = countNoVisibleFocus();
  return out;

  // Focus each control and compare computed styles before and after. A control with
  // no difference on itself, its parent, next sibling or children shows no focus state.
  function countNoVisibleFocus() {
    const PROPS = ['boxShadow', 'borderTopColor', 'borderBottomColor', 'borderTopWidth', 'borderBottomWidth', 'backgroundColor', 'backgroundImage', 'color', 'textDecorationLine', 'textDecorationColor', 'transform', 'opacity', 'filter', 'content', 'width', 'height'];
    const styleOf = el => [null, '::before', '::after'].map(pseudo => {
      const s = getComputedStyle(el, pseudo);
      const outline = s.outlineStyle === 'none' || s.outlineWidth === '0px' ? 'none' : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`;
      return [outline, ...PROPS.map(k => s[k])].join('|');
    }).join('/');
    const freeze = document.createElement('style');
    freeze.textContent = '*,*::before,*::after{transition:none!important}';
    document.head.append(freeze);
    document.activeElement?.blur();
    let count = 0;
    for (const el of [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button],[tabindex="0"]')].slice(0, 50)) {
      const near = [el, el.parentElement, el.nextElementSibling, ...[...el.children].slice(0, 5)].filter(Boolean);
      const before = near.map(styleOf);
      el.focus({ preventScroll: true, focusVisible: true });
      if (document.activeElement !== el) continue; // hidden or disabled
      if (near.every((n, i) => styleOf(n) === before[i])) count++;
      el.blur();
    }
    freeze.remove();
    return count;
  }
}

export async function auditPage(url, opts = {}) {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { return { error: 'Playwright is not installed. Run: npm i playwright && npx playwright install chromium' }; }
  const u = new URL(url);
  if (!['http:', 'https:'].includes(u.protocol)) return { error: 'Only http and https URLs are allowed.' };
  const dir = await mkdtemp(join(tmpdir(), 'webcraft-'));
  let browser;
  try { browser = await chromium.launch(process.env.WEBCRAFT_CHROMIUM ? { executablePath: process.env.WEBCRAFT_CHROMIUM } : {}); }
  catch (e) { return { error: 'Could not start Chromium. Run: npx playwright install chromium. ' + String(e.message).split('\n')[0] }; }
  const results = [];
  let html = '';
  try {
    for (const w of opts.widths || WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 900 }, reducedMotion: opts.reducedMotion ? 'reduce' : 'no-preference' });
      const page = await ctx.newPage();
      const consoleErrors = [];
      page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
      page.on('pageerror', e => consoleErrors.push(String(e).slice(0, 200)));
      await page.goto(url, { waitUntil: 'load', timeout: 30000 });
      await page.waitForTimeout(500);
      const checks = await page.evaluate(pageChecks);
      const shot = join(dir, `page-${w}.png`);
      await page.screenshot({ path: shot, fullPage: true });
      if (!html) html = await page.content();
      results.push({ width: w, screenshot: shot, consoleErrors, ...checks });
      await ctx.close();
    }
  } catch (e) { await browser.close(); return { error: 'Audit failed: ' + String(e.message).split('\n')[0] }; }
  await browser.close();
  const issues = [];
  for (const r of results) {
    if (r.overflowX) issues.push({ severity: 'high', width: r.width, issue: 'Horizontal scroll' });
    if (r.consoleErrors.length) issues.push({ severity: 'high', width: r.width, issue: `${r.consoleErrors.length} console error(s)`, sample: r.consoleErrors[0] });
    if (r.textUnder12px) issues.push({ severity: 'medium', width: r.width, issue: `${r.textUnder12px} text node(s) under 12px` });
    if (r.width === 375 && r.targetsUnder24px) issues.push({ severity: 'medium', width: r.width, issue: `${r.targetsUnder24px} tap target(s) under 24px` });
  }
  const r0 = results[0];
  if (r0.noVisibleFocus) issues.push({ severity: 'high', issue: `${r0.noVisibleFocus} control(s) with no visible change on focus` });
  if (!r0.viewportMeta) issues.push({ severity: 'high', issue: 'Missing viewport meta' });
  if (!r0.lang) issues.push({ severity: 'medium', issue: 'Missing html lang' });
  if (r0.h1Count !== 1) issues.push({ severity: 'medium', issue: `${r0.h1Count} h1 elements (expected 1)` });
  if (r0.headingSkips) issues.push({ severity: 'low', issue: 'Heading levels skip' });
  if (r0.imagesWithoutAlt) issues.push({ severity: 'high', issue: `${r0.imagesWithoutAlt} image(s) without alt` });
  if (r0.buttonsWithoutName) issues.push({ severity: 'high', issue: `${r0.buttonsWithoutName} control(s) without an accessible name` });
  if (r0.inputsWithoutLabel) issues.push({ severity: 'high', issue: `${r0.inputsWithoutLabel} input(s) without a label` });
  return { url, issues, slop: slopScan(html), viewports: results, notChecked: ['colour contrast', 'keyboard focus order', 'real-device touch behaviour'] };
}
