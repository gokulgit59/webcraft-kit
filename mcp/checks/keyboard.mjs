// Presses Tab through the page with the real keyboard and records where the focus goes:
// traps, tab stops nobody can see, and an order that runs against the layout.

const MAX_PRESSES = 200;

// Puts the starting point of Tab at the top of the page and counts what Tab should reach.
function prepare() {
  const wc = window.__wc;
  window.__wcThaw = wc.css('*,*::before,*::after{transition:none!important;animation-duration:0s!important;scroll-behavior:auto!important}');
  const start = document.createElement('span');
  start.tabIndex = -1;
  document.body.prepend(start);
  start.focus({ preventScroll: true });
  start.remove();
  scrollTo(0, 0);
  window.__wcTabbed = [];
  const tabbable = [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')]
    .filter(el => el.tabIndex >= 0 && !el.matches(':disabled,input[type=hidden]') && !el.closest('[inert]') && el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length);
  return { tabbable: tabbable.length, positive: tabbable.filter(el => el.tabIndex > 0).map(el => wc.mark(el, `tabindex="${el.tabIndex}"`)) };
}

function current() {
  const wc = window.__wc;
  const el = wc.deepActive();
  if (!el || el === document.body || el === document.documentElement) return { id: -1 };
  let id = window.__wcTabbed.indexOf(el);
  const fresh = id < 0;
  if (fresh) id = window.__wcTabbed.push(el) - 1;
  const out = { id, frame: el.matches('iframe,object,embed'), modal: !!el.closest('dialog:modal,[aria-modal="true"]') };
  if (!fresh) return out;
  // Seen: the control itself, or the label that stands in for a hidden checkbox or radio.
  const seen = n => {
    if (!wc.visible(n) || wc.opacityOf(n) < 0.1) return false;
    const r = n.getBoundingClientRect();
    return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };
  const standIn = el.matches('input') && [...(el.labels || []), el.nextElementSibling].filter(Boolean).some(seen);
  const content = [...el.querySelectorAll('*')].slice(0, 20).some(seen);
  if (!seen(el) && !standIn && !content && !out.frame) out.unseen = wc.mark(el, 'has the focus but cannot be seen');
  const r = el.getBoundingClientRect();
  out.box = { left: r.left + scrollX, right: r.right + scrollX, top: r.top + scrollY, bottom: r.bottom + scrollY };
  return out;
}

// Two tab stops in the same group that Tab visits right to left, or bottom to top, because
// CSS order or a reversed flex box draws them the other way round from the code. Floats and
// positioned columns are left alone: they are too often fine.
function backwards(pairs) {
  const wc = window.__wc;
  if (getComputedStyle(document.documentElement).direction === 'rtl') return [];
  const out = [], done = new Set();
  for (const [i, j] of pairs) {
    const a = window.__wcTabbed[i], b = window.__wcTabbed[j];
    if (!a.isConnected || !b.isConnected || !(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
    let common = a.parentElement, steps = 0;
    while (common && !common.contains(b) && steps < 2) { common = common.parentElement; steps++; }
    if (!common?.contains(b)) continue;
    let reordered = false;
    for (const el of [a, b]) {
      for (let n = el; n && n !== common; n = n.parentElement) {
        if (getComputedStyle(n).order !== '0' || /reverse/.test(getComputedStyle(n.parentElement).flexDirection)) reordered = true;
      }
    }
    if (!reordered) continue;
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    if (p.width <= 2 || q.width <= 2) continue;
    const row = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.5 * Math.min(p.height, q.height);
    const column = Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.5 * Math.min(p.width, q.width);
    if (done.has(b) || !((row && q.right <= p.left + 1) || (column && q.bottom <= p.top + 1))) continue;
    done.add(b);
    out.push(wc.mark(b, `comes after “${wc.mark(a).text}” but sits ${row ? 'left of' : 'above'} it`));
  }
  return out;
}

export async function checkKeyboard(page) {
  const { tabbable, positive } = await page.evaluate(prepare);
  const out = { presses: 0, traps: [], unseen: [], order: [], positive, couldNotTell: [] };
  const seq = [], stops = new Set(), pairs = [];
  const press = async (key = 'Tab') => { await page.keyboard.press(key); out.presses++; return page.evaluate(current); };
  const limit = Math.min(MAX_PRESSES, tabbable * 2 + 20);
  let wraps = 0, framePresses = 0;
  for (let i = 0; i < limit; i++) {
    const at = await press();
    if (at.id === -1) { // left the page or the last control
      if (++wraps > 1 || stops.size >= tabbable) break;
      seq.length = 0;
      continue;
    }
    if (at.unseen) out.unseen.push(at.unseen);
    const last = seq.at(-1);
    if (at.frame && last?.id === at.id) { // tabbing inside a frame that cannot be read
      if (++framePresses > 60) { out.couldNotTell.push('Focus stayed inside an embedded frame for 60 presses, so the rest of the page was not tabbed.'); break; }
      continue;
    }
    const loop = seq.findIndex(s => s.id === at.id);
    if (loop >= 0) {
      const cycle = seq.slice(loop);
      // Coming round to the first stop is the normal wrap.
      if (loop === 0 && stops.size >= tabbable - 1) break;
      if (stops.size >= tabbable) break;
      const ids = new Set(cycle.map(s => s.id));
      const escapes = async (key) => { for (let k = 0; k <= ids.size; k++) { const t = await press(key); if (!ids.has(t.id)) return true; } return false; };
      if (loop === 0 && !cycle.every(s => s.modal) && ids.size > 3) break;
      const modal = cycle.every(s => s.modal);
      await page.keyboard.press('Escape');
      if (await escapes('Tab') || await escapes('Shift+Tab')) break;
      if (modal && await page.evaluate(list => list.some(id => window.__wcTabbed[id].matches('button,[role=button],a[href],input[type=submit]')), [...ids])) break; // a dialog that its own buttons close
      out.traps.push(...await page.evaluate(list => list.slice(0, 5).map(id => window.__wc.mark(window.__wcTabbed[id], 'focus cannot leave from here')), [...ids]));
      break;
    }
    if (last && !out.traps.length) pairs.push([last.id, at.id]);
    seq.push(at);
    stops.add(at.id);
  }
  out.stops = stops.size;
  out.tabbable = tabbable;
  out.order = await page.evaluate(backwards, pairs);
  await page.evaluate(() => { window.__wcThaw(); document.activeElement?.blur(); scrollTo(0, 0); });
  return out;
}
