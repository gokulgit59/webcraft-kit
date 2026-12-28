// Runs in the audited page before its own scripts (addInitScript). It records which
// elements listen for clicks and keys, watches layout shifts, and offers helpers to the checks.
export function installHelpers() {
  const listeners = new WeakMap();
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, ...rest) {
    try {
      if (/^(click|keydown|keyup|keypress)$/.test(type)) {
        if (!listeners.has(this)) listeners.set(this, new Set());
        listeners.get(this).add(type);
      }
    } catch { /* not an object we can track */ }
    return add.call(this, type, ...rest);
  };

  const shifts = [];
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) shifts.push({ value: e.value, time: e.startTime, sources: (e.sources || []).filter(s => s.node).map(s => ({ node: s.node, dx: Math.round(s.currentRect.x - s.previousRect.x), dy: Math.round(s.currentRect.y - s.previousRect.y) })) });
    }).observe({ type: 'layout-shift', buffered: true });
  } catch { /* not supported */ }

  const marked = [];
  const esc = s => CSS.escape(s);

  // A short path that a person can paste into the browser console.
  function selector(el) {
    const parts = [];
    let n = el;
    while (n && n.nodeType === 1 && parts.length < 4) {
      let part = n.localName;
      if (n.id) { parts.unshift(`${part}#${esc(n.id)}`); break; }
      const cls = [...n.classList].slice(0, 2).map(c => '.' + esc(c)).join('');
      part += cls;
      const parent = n.parentElement;
      if (parent) {
        const same = [...parent.children].filter(c => c.localName === n.localName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(n) + 1})`;
      }
      parts.unshift(part);
      if (n === document.body) break;
      n = parent || n.getRootNode().host;
    }
    return parts.join(' > ');
  }

  // Shown on screen to a sighted visitor: not hidden, not transparent, not a
  // screen-reader-only box, not parked outside the page.
  function visible(el) {
    if (!el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2) return false;
    const x = r.left + scrollX, y = r.top + scrollY;
    if (x + r.width <= 0 || y + r.height <= 0 || x >= Math.max(document.documentElement.scrollWidth, innerWidth)) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)' || s.clipPath === 'inset(100%)') return false;
    }
    return true;
  }

  function opacityOf(el) {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement || n.getRootNode().host) o *= parseFloat(getComputedStyle(n).opacity);
    return o;
  }

  const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();

  // Keeps a reference so that the box can be measured when the screenshot is taken.
  function mark(el, note) {
    marked.push(el);
    const text = (ownText(el) || el.getAttribute?.('aria-label') || el.getAttribute?.('alt') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return { ref: marked.length - 1, selector: selector(el), text, ...(note ? { note } : {}) };
  }

  // The checks scroll boxes as they go. Remember where they were for the screenshot.
  let scrolled = new Map();
  const saveScroll = () => { scrolled = new Map(); for (const el of document.querySelectorAll('*')) if (el.scrollLeft || el.scrollTop) scrolled.set(el, [el.scrollLeft, el.scrollTop]); };
  const restoreScroll = () => {
    for (const el of document.querySelectorAll('*')) {
      const [left, top] = scrolled.get(el) || [0, 0];
      if (el.scrollLeft !== left || el.scrollTop !== top) el.scrollTo({ left, top, behavior: 'instant' });
    }
    scrollTo({ left: 0, top: 0, behavior: 'instant' });
  };

  const boxes = () => marked.map(el => {
    if (!el.isConnected) return null;
    const r = el.getBoundingClientRect();
    return r.width && r.height ? { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) } : null;
  });

  // Extra rules as a constructed stylesheet, which a content security policy does not block.
  function css(text) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return () => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== sheet); };
  }

  const deepActive = () => {
    let a = document.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    return a;
  };

  Object.defineProperty(window, '__wc', { value: { listeners, shifts, marked, selector, visible, opacityOf, ownText, mark, boxes, css, deepActive, saveScroll, restoreScroll } });
}
