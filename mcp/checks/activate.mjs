// Controls that a mouse can use and the Enter key cannot, and dialog buttons.
// Nothing is sent while Enter is pressed: only code, styles, pictures and fonts may
// load, every other request is blocked, and on real <button> elements the click is
// stopped before the page's own code sees it.

const MAX_PROBES = 15;

function findControls() {
  const wc = window.__wc;
  const listens = (el, types) => types.some(t => wc.listeners.get(el)?.has(t) || typeof el['on' + t] === 'function');
  const keyListenerAround = el => { for (let n = el; n; n = n.parentNode || n.host) if (listens(n, ['keydown', 'keyup', 'keypress'])) return true; return listens(window, ['keydown', 'keyup', 'keypress']); };
  const FOCUSABLE = 'a[href],button,input,select,textarea,summary,[tabindex]';
  const mouseOnly = [], noKeys = [], probes = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (!wc.visible(el) || wc.opacityOf(el) < 0.5 || el.closest('[aria-hidden="true"],[inert]')) continue;
    const roleButton = el.getAttribute('role') === 'button' && !el.matches('button,input,a[href],summary');
    if (roleButton) {
      if (el.matches('[aria-disabled="true"]')) continue;
      // Some pages keep the role on a heading that only works on phones. Without a hand
      // cursor or a click handler of its own, do not call it clickable here. A text cursor
      // is the author saying that at this width it is text, handler or not.
      const cursor = getComputedStyle(el).cursor;
      const clickable = cursor === 'pointer' || (cursor !== 'text' && listens(el, ['click']));
      if (el.tabIndex < 0 && !el.hasAttribute('tabindex') && clickable) mouseOnly.push(wc.mark(el, 'role="button" without tabindex: Tab never reaches it'));
      else if (el.tabIndex >= 0 && !keyListenerAround(el)) noKeys.push(wc.mark(el, 'no code listens for a key, so Enter does nothing'));
      else if (el.tabIndex >= 0) probes.push({ ...wc.mark(el), kind: 'custom' });
      continue;
    }
    // A plain element with its own click handler and a hand cursor, with no keyboard way in.
    if (el.matches(FOCUSABLE) || el.matches('label,label *,html,body') || el.closest(FOCUSABLE) || el.querySelector(FOCUSABLE) || el.closest('label,[role=button]')) continue;
    if (!listens(el, ['click'])) continue;
    if (getComputedStyle(el).cursor !== 'pointer' || (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer')) continue;
    const r = el.getBoundingClientRect();
    if (r.width * r.height > innerWidth * innerHeight / 2) continue; // a backdrop
    mouseOnly.push(wc.mark(el, 'takes a click but cannot be reached with Tab'));
  }
  for (const el of document.querySelectorAll('[aria-haspopup="dialog"]')) {
    if (wc.visible(el) && el.tabIndex >= 0 && !el.matches(':disabled,a[href]')) probes.push({ ...wc.mark(el), kind: 'dialog' });
  }
  return { mouseOnly: mouseOnly.slice(0, 20), noKeys: noKeys.slice(0, 20), probes };
}

// Watches what one press of Enter does.
function watch(ref) {
  const wc = window.__wc;
  const el = wc.marked[ref];
  const seen = { click: false, dom: false };
  const onClick = e => { seen.click = true; if (el.matches('button,input') && el.getAttribute('aria-haspopup') !== 'dialog') { e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('click', onClick, true);
  const observer = new MutationObserver(() => { seen.dom = true; });
  observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  el.focus({ preventScroll: false });
  observer.takeRecords();
  const openDialogs = () => [...document.querySelectorAll('dialog[open],[role=dialog],[role=alertdialog]')].filter(d => wc.visible(d));
  const before = openDialogs();
  window.__wcProbe = { seen, observer, onClick, el, before, openDialogs };
  return document.activeElement === el || el.getRootNode().activeElement === el;
}

function outcome() {
  const { seen, observer, onClick, el, before, openDialogs } = window.__wcProbe;
  if (observer.takeRecords().length) seen.dom = true;
  observer.disconnect();
  removeEventListener('click', onClick, true);
  const opened = openDialogs().find(d => !before.includes(d));
  window.__wcProbe.opened = opened;
  const active = window.__wc.deepActive();
  return { click: seen.click, dom: seen.dom, moved: active !== el, opened: !!opened, focusInside: !!opened?.contains(active), modal: !!opened?.matches('dialog:modal,[aria-modal="true"]') };
}

export async function checkActivation(page) {
  const { mouseOnly, noKeys, probes } = await page.evaluate(findControls);
  const out = { mouseOnly, noKeys, dialogs: [], probed: 0, notProbed: Math.max(0, probes.length - MAX_PROBES) };
  if (!probes.length) return out;
  let requests = 0;
  const block = route => {
    requests++;
    const r = route.request();
    // A dialog may load its own code the first time it opens.
    return r.method() === 'GET' && /script|stylesheet|image|font/.test(r.resourceType()) ? route.fallback() : route.abort();
  };
  await page.route('**/*', block);
  try {
    for (const probe of probes.slice(0, MAX_PROBES)) {
      const url = page.url(), before = requests;
      if (!await page.evaluate(watch, probe.ref)) continue;
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      out.probed++;
      if (page.url() !== url) break; // it navigated, which is a reaction, and the page is gone
      const r = await page.evaluate(outcome);
      if (!r.click && !r.dom && !r.moved && !r.opened && requests === before) { out.noKeys.push({ ...probe, note: 'pressed Enter and nothing happened' }); continue; }
      if (probe.kind !== 'dialog' || !r.opened) continue;
      const faults = r.modal && !r.focusInside ? ['leaves the focus behind it'] : [];
      await page.keyboard.press('Escape');
      // Closing is often animated, so give it time before saying that it stayed open.
      const open = await page.waitForFunction(() => !window.__wc.visible(window.__wcProbe.opened), null, { timeout: 2000 }).then(() => false, () => true);
      if (open) faults.push('does not close on Escape');
      if (faults.length) out.dialogs.push({ ...probe, note: `opens a dialog that ${faults.join(' and ')}` });
      if (open) break; // it covers the rest of the page
    }
  } catch (e) {
    if (!/context was destroyed|navigation/i.test(String(e.message))) throw e;
  } finally {
    await page.unroute('**/*', block).catch(() => {});
  }
  return out;
}
