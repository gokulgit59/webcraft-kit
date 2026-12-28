// What went over the network and what moved: failed requests, broken images, page weight,
// layout shift, and animation that ignores "reduce motion".

export function watchNetwork(page) {
  const failed = [], done = [], pending = [];
  const note = (request, reason) => failed.push({ url: request.url(), type: request.resourceType(), reason });
  page.on('requestfailed', r => {
    const reason = r.failure()?.errorText || 'failed';
    if (!/ERR_ABORTED|NS_BINDING_ABORTED/.test(reason)) note(r, reason);
  });
  page.on('response', r => { if (r.status() >= 400) note(r.request(), `status ${r.status()}`); });
  page.on('requestfinished', r => {
    pending.push(r.sizes().then(s => done.push({ url: r.url(), type: r.resourceType(), bytes: s.responseBodySize + s.responseHeadersSize })).catch(() => {}));
  });
  return {
    failed,
    async weight() {
      await Promise.all(pending);
      const total = done.reduce((a, d) => a + d.bytes, 0);
      return { bytes: total, requests: done.length, biggest: [...done].sort((a, b) => b.bytes - a.bytes).slice(0, 5) };
    },
  };
}

export async function brokenImages() {
  const wc = window.__wc;
  const out = [];
  for (const img of [...document.images].slice(0, 500)) {
    const src = img.getAttribute('src') || img.getAttribute('srcset');
    if (!src || !img.complete || img.naturalWidth > 0) continue;
    // A picture without its own size (some SVG files) also reports 0, so ask the decoder.
    const ok = await Promise.race([img.decode().then(() => true, () => false), new Promise(r => setTimeout(r, 1000, true))]);
    if (ok) continue;
    out.push(wc.mark(img.checkVisibility() && img.getBoundingClientRect().width > 0 ? img : img.parentElement || img, `did not load: ${(img.currentSrc || src).slice(0, 120)}`));
  }
  return out;
}

// The largest burst of shifts, the way Cumulative Layout Shift is defined:
// shifts less than 1 s apart, in a window of at most 5 s.
export function layoutShift() {
  const wc = window.__wc;
  let worst = { value: 0, sources: [] }, win = null;
  for (const s of wc.shifts) {
    if (!win || s.time - win.last > 1000 || s.time - win.first > 5000) win = { value: 0, first: s.time, last: s.time, sources: [] };
    win.value += s.value; win.last = s.time; win.sources.push(...s.sources);
    if (win.value > worst.value) worst = { value: win.value, sources: [...win.sources] };
  }
  const moved = new Map();
  for (const { node, dx, dy } of worst.sources) {
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (el?.isConnected && !moved.has(el)) moved.set(el, Math.abs(dy) >= Math.abs(dx) ? `${Math.abs(dy)}px ${dy > 0 ? 'down' : 'up'}` : `${Math.abs(dx)}px sideways`);
  }
  return { value: Math.round(worst.value * 1000) / 1000, elements: [...moved].slice(0, 5).map(([el, by]) => wc.mark(el, `moved ${by} while the page loaded`)) };
}

// Only movement counts: fades and colour changes do not trouble people who ask for less motion.
export function stillMoving() {
  const wc = window.__wc;
  const out = [], seen = new Set();
  const MOVES = /^(transform|translate|rotate|scale|left|top|right|bottom|marginLeft|marginTop|backgroundPosition|offsetDistance)/;
  for (const a of document.getAnimations()) {
    const el = a.effect?.target;
    if (!el || seen.has(el) || a.playState !== 'running' || !wc.visible(el)) continue;
    const t = a.effect.getComputedTiming();
    if (!(t.iterations === Infinity || t.activeDuration > 5000) || t.duration < 100) continue;
    if (!a.effect.getKeyframes().some(k => Object.keys(k).some(p => MOVES.test(p)))) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 64 && r.height <= 64) continue; // a small busy spinner
    seen.add(el);
    out.push(wc.mark(el, `keeps moving (${a.animationName || 'script animation'})`));
  }
  for (const v of document.querySelectorAll('video')) {
    const r = v.getBoundingClientRect();
    if (v.autoplay && !v.paused && !v.controls && (v.loop || v.duration > 5) && r.width > 64 && wc.visible(v)) out.push(wc.mark(v, 'video plays by itself with no controls'));
  }
  return out.slice(0, 20);
}
