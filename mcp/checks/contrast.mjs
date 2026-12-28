// Text contrast by the WCAG 2.x formula. The background is worked out from what is
// painted under the text, then checked against the pixels of a screenshot. When the
// two cannot give one colour (pictures, gradients, effects) the text is counted as
// "could not tell" instead of passed or failed.

const MAX_PIXEL_CHECKS = 80;

function findCandidates() {
  const wc = window.__wc;
  const fails = [], unknown = [];
  let checked = 0;
  const probe = document.createElement('canvas');
  probe.width = probe.height = 1;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  const rgba = color => {
    const m = color.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]));
  const lum = c => {
    const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  const restore = wc.css('*,*::before,*::after{pointer-events:auto!important;transition:none!important;scroll-behavior:auto!important}');
  const all = [...document.body.querySelectorAll('*')].filter(el => !el.closest('svg,script,style,noscript,option') && /[\p{L}\p{N}]/u.test(wc.ownText(el))).slice(0, 2000);

  for (const el of all) {
    if (el.closest(':disabled,[aria-disabled="true"],[aria-hidden="true"],[inert]') || !wc.visible(el)) continue;
    const opacity = wc.opacityOf(el);
    if (opacity < 0.1) continue;
    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize);
    if (size < 4) continue;
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const textNode = [...el.childNodes].find(n => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent));
    const range = document.createRange();
    range.selectNodeContents(textNode);
    const rect = [...range.getClientRects()].find(r => r.width > 2 && r.height > 2);
    if (!rect) continue;
    const y = rect.top + rect.height / 2;
    const points = [rect.left + rect.width / 2, rect.left + Math.min(2, rect.width / 4), rect.right - Math.min(2, rect.width / 4)].filter(x => x >= 0 && x < innerWidth);
    if (!points.length || y < 0 || y >= innerHeight) continue;

    let fill = style.webkitTextFillColor || style.color;
    const fg = rgba(fill);
    const clipped = (style.backgroundClip || style.webkitBackgroundClip) === 'text';
    let why = clipped ? 'text filled with a gradient or picture' : style.textShadow !== 'none' ? 'text has a shadow' : parseFloat(style.webkitTextStrokeWidth) > 0 ? 'text has an outline' : '';
    if (!clipped && fg[3] < 0.1) continue; // invisible on purpose

    let bg = null, hidden = false;
    const layersAt = x => {
      const stack = el.getRootNode().elementsFromPoint(x, y);
      const at = stack.indexOf(el);
      if (at < 0) return null;
      for (const above of stack.slice(0, at)) {
        if (el.contains(above)) continue;
        const s = getComputedStyle(above);
        if (above.matches('img,video,canvas') || s.backgroundImage !== 'none') return null;
        const c = rgba(s.backgroundColor);
        if (c[3] * wc.opacityOf(above) > 0.9) return null; // covered by something else
        if (c[3] > 0 && wc.opacityOf(above) > 0) why ||= 'a see-through layer lies over the text';
      }
      const layers = [];
      for (const n of stack.slice(at)) {
        const s = getComputedStyle(n);
        if (n !== el && n.matches('img,video,canvas,svg,svg *,iframe,object,embed')) return { why: 'text over a picture or video' };
        if (s.backgroundImage !== 'none') return { why: 'background is an image or gradient' };
        for (const pseudo of ['::before', '::after']) {
          const p = getComputedStyle(n, pseudo);
          if (p.content !== 'none' && p.content !== 'normal' && /absolute|fixed/.test(p.position) && parseFloat(p.opacity) > 0 && (p.backgroundImage !== 'none' || rgba(p.backgroundColor)[3] > 0)) return { why: 'a decorative layer is drawn behind or over the text' };
        }
        const c = rgba(s.backgroundColor);
        if (c[3] > 0) layers.push(c);
        if (c[3] >= 0.999) break;
      }
      let base;
      if (layers.length && layers.at(-1)[3] >= 0.999) base = layers.pop().slice(0, 3);
      else if (getComputedStyle(document.documentElement).colorScheme.includes('dark')) return { why: 'page background is left to the browser' };
      else base = [255, 255, 255];
      for (const layer of layers.reverse()) base = over(layer, base);
      return { bg: base };
    };
    for (const x of points) {
      const found = layersAt(x);
      if (!found) { hidden = true; break; }
      if (found.why) why ||= found.why;
      else if (!bg) bg = found.bg;
      else if (ratio(bg, found.bg) > 1.05) why ||= 'the background changes along the text';
    }
    if (hidden) continue;
    for (let n = el; n && !why; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.filter !== 'none' || s.mixBlendMode !== 'normal' || (s.backdropFilter && s.backdropFilter !== 'none')) why = 'a filter or blend mode changes the colours';
      else if (parseFloat(s.opacity) < 1 && (rgba(s.backgroundColor)[3] > 0 || s.backgroundImage !== 'none')) why = 'a see-through box holds the text';
    }
    checked++;
    if (why || !bg) { unknown.push(wc.mark(el, why || 'no single background colour')); continue; }
    const need = size >= 24 || (size >= 18.66 && parseInt(style.fontWeight, 10) >= 700) ? 3 : 4.5;
    const alpha = [fg[0], fg[1], fg[2], fg[3] * opacity];
    if (ratio(over(alpha, bg), bg) >= need) continue;
    fails.push({ ...wc.mark(el), fg: alpha, need, size: Math.round(size) });
  }
  restore();
  scrollTo(0, 0);
  return { fails, unknown, checked };
}

// Runs on an empty page: the most common colour of a screenshot clip, and how much of it that is.
async function readPixels(base64) {
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const g = canvas.getContext('2d');
  g.drawImage(bitmap, 0, 0);
  const d = g.getImageData(0, 0, bitmap.width, bitmap.height).data;
  const median = [0, 1, 2].map(i => { const v = []; for (let p = i; p < d.length; p += 4) v.push(d[p]); return v.sort((a, b) => a - b)[v.length >> 1]; });
  let same = 0;
  for (let p = 0; p < d.length; p += 4) if (Math.max(Math.abs(d[p] - median[0]), Math.abs(d[p + 1] - median[1]), Math.abs(d[p + 2] - median[2])) <= 12) same++;
  return { color: median, share: same / (d.length / 4) };
}

const lum = c => {
  const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrastRatio = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

export async function checkContrast(page, lab) {
  const { fails, unknown, checked } = await page.evaluate(findCandidates);
  const confirmed = [];
  for (const f of fails.slice(0, MAX_PIXEL_CHECKS)) {
    const clip = await page.evaluate(ref => {
      const el = window.__wc.marked[ref];
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      window.__wcRestore = window.__wc.css('[data-wc-hide]{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important;transition:none!important}');
      el.setAttribute('data-wc-hide', '');
      const node = [...el.childNodes].find(n => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent));
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = [...range.getClientRects()].find(q => q.width > 2 && q.height > 2);
      const x = Math.max(0, r.left), y = Math.max(0, r.top);
      return { x, y, width: Math.max(1, Math.min(r.right, innerWidth) - x), height: Math.max(1, Math.min(r.bottom, innerHeight) - y) };
    }, f.ref);
    let pixels;
    try { pixels = await lab.evaluate(readPixels, (await page.screenshot({ clip, animations: 'disabled' })).toString('base64')); }
    finally {
      await page.evaluate(ref => { window.__wc.marked[ref].removeAttribute('data-wc-hide'); window.__wcRestore(); }, f.ref);
    }
    if (pixels.share < 0.92) { unknown.push({ ref: f.ref, selector: f.selector, text: f.text, note: 'the background is not one colour' }); continue; }
    const bg = pixels.color;
    const fg = [0, 1, 2].map(i => f.fg[i] * f.fg[3] + bg[i] * (1 - f.fg[3]));
    const r = contrastRatio(fg, bg);
    if (r >= f.need) continue;
    confirmed.push({ ref: f.ref, selector: f.selector, text: f.text, ratio: Math.floor(r * 100) / 100, need: f.need, note: `${(Math.floor(r * 100) / 100).toFixed(2)}:1, needs ${f.need}:1 (${hex(fg)} on ${hex(bg)}, ${f.size}px)` });
  }
  await page.evaluate(() => scrollTo(0, 0));
  return { fails: confirmed, unknown, checked, notVerified: Math.max(0, fails.length - MAX_PIXEL_CHECKS) };
}
