// The basic checks: structure, names, sizes and focus styles. Runs in the audited page.

export function pageChecks() {
  const wc = window.__wc;
  const root = document.documentElement;
  const out = {};
  const list = [];
  const found = (name, els, note) => { out[name] = els.length; for (const el of els.slice(0, 20)) list.push({ check: name, ...wc.mark(el, typeof note === 'function' ? note(el) : note) }); };
  const shown = el => el.checkVisibility({ visibilityProperty: true });

  // Scroll sideways and see. Content wider than the window is harmless if it cannot be scrolled to.
  scrollTo(100000, 0);
  out.overflowX = scrollX > 1;
  scrollTo(0, 0);
  if (out.overflowX) {
    const wide = [...document.body.querySelectorAll('*')].filter(el => el.getBoundingClientRect().right > innerWidth + 1 && wc.visible(el) && el.parentElement.getBoundingClientRect().right <= innerWidth + 1);
    for (const el of wide.slice(0, 5)) list.push({ check: 'overflowX', ...wc.mark(el, `reaches ${Math.round(el.getBoundingClientRect().right - innerWidth)}px past the right edge`) });
  }

  out.lang = root.getAttribute('lang') || '';
  out.viewportMeta = !!document.querySelector('meta[name=viewport]');
  out.title = document.title || '';
  out.h1Count = [...document.querySelectorAll('h1')].filter(shown).length;
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(shown);
  const skips = headings.filter((h, i) => i > 0 && Number(h.tagName[1]) - Number(headings[i - 1].tagName[1]) > 1);
  out.headingSkips = skips.length > 0;
  for (const h of skips.slice(0, 5)) list.push({ check: 'headingSkips', ...wc.mark(h, `${h.localName} follows a higher level`) });

  found('imagesWithoutAlt', [...document.images].filter(i => !i.hasAttribute('alt') && shown(i) && !i.closest('[aria-hidden="true"]') && !/^(presentation|none)$/.test(i.getAttribute('role')) && !(i.width <= 2 && i.height <= 2)));

  const named = el => !!(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.getAttribute('title') || el.querySelector('img[alt]:not([alt=""]),[title]:not([title=""]),[aria-label],[aria-labelledby],svg title'));
  found('buttonsWithoutName', [...document.querySelectorAll('button,[role=button],a[href]')].filter(e => shown(e) && !e.closest('[aria-hidden="true"],[inert]') && !named(e)));
  found('inputsWithoutLabel', [...document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea')]
    .filter(i => shown(i) && !i.closest('[aria-hidden="true"],[inert]') && !i.labels?.length && !i.getAttribute('aria-label') && !i.getAttribute('aria-labelledby') && !i.getAttribute('title')));

  // WCAG 2.5.8: a small target is fine when it sits inside a line of text, or when a
  // 24px circle around it touches no other target.
  const targets = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]')]
    .filter(el => wc.visible(el) && wc.opacityOf(el) > 0.1)
    .map(el => ({ el, r: el.getBoundingClientRect() }));
  const small = t => t.r.width < 24 || t.r.height < 24;
  const inText = el => getComputedStyle(el).display === 'inline' && el.matches('a') && [...el.parentElement.childNodes].some(n => n !== el && n.textContent.trim().length > 1 && (n.nodeType === 3 || (n.nodeType === 1 && getComputedStyle(n).display === 'inline')));
  const centre = r => [r.left + r.width / 2, r.top + r.height / 2];
  const crowded = t => {
    const [x, y] = centre(t.r);
    return targets.some(o => {
      if (o === t || o.el.contains(t.el) || t.el.contains(o.el)) return false;
      if (Math.hypot(Math.max(o.r.left - x, 0, x - o.r.right), Math.max(o.r.top - y, 0, y - o.r.bottom)) < 12) return true;
      if (!small(o)) return false;
      const [a, b] = centre(o.r);
      return Math.hypot(a - x, b - y) < 24;
    });
  };
  // A checkbox or radio with a label is as large as the label allows.
  const labelled = el => [...(el.labels || [])].some(l => { const r = l.getBoundingClientRect(); return r.width >= 24 && r.height >= 24; });
  found('targetsUnder24px', targets.filter(t => small(t) && !inText(t.el) && !labelled(t.el) && crowded(t)).map(t => t.el), el => { const r = el.getBoundingClientRect(); return `${Math.round(r.width)} by ${Math.round(r.height)}px, close to another target`; });

  const tiny = new Set();
  let tinyNodes = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, el = n.parentElement;
    if (n.textContent.trim().length <= 2 || !el || el.closest('script,style,noscript,svg,sup,sub') || !wc.visible(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs && fs < 12) { tinyNodes++; tiny.add(el); }
  }
  found('textUnder12px', [...tiny], el => `${getComputedStyle(el).fontSize} text`);
  out.textUnder12px = tinyNodes;

  const unfocused = noVisibleFocus();
  found('noVisibleFocus', unfocused, 'looks the same with and without the focus');
  out.found = list;
  return out;

  // Focus each control and compare computed styles before and after. A control with no
  // difference on itself, its parents, neighbours or children shows no focus state.
  function noVisibleFocus() {
    const PROPS = ['boxShadow', 'borderTopColor', 'borderBottomColor', 'borderTopWidth', 'borderBottomWidth', 'backgroundColor', 'backgroundImage', 'color', 'textDecorationLine', 'textDecorationColor', 'textDecorationThickness', 'fontWeight', 'transform', 'translate', 'scale', 'clip', 'clipPath', 'top', 'left', 'opacity', 'visibility', 'filter', 'content', 'width', 'height'];
    const styleOf = el => [null, '::before', '::after'].map(pseudo => {
      const s = getComputedStyle(el, pseudo);
      const outline = s.outlineStyle === 'none' || s.outlineWidth === '0px' ? 'none' : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`;
      return [outline, ...PROPS.map(k => s[k])].join('|');
    }).join('/');
    const thaw = wc.css('*,*::before,*::after{transition:none!important}');
    document.activeElement?.blur();
    const none = [];
    for (const el of [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button],[tabindex="0"]')].slice(0, 50)) {
      const near = [el, el.parentElement, el.parentElement?.parentElement, el.previousElementSibling, el.nextElementSibling, ...(el.labels || []), ...[...el.querySelectorAll('*')].slice(0, 8)].filter(Boolean);
      // Focusing a tab list hands the focus on to one of its tabs, so start from nothing focused.
      wc.deepActive()?.blur();
      const before = near.map(styleOf);
      el.focus({ preventScroll: true, focusVisible: true });
      if (document.activeElement !== el) continue; // hidden or disabled
      if (wc.opacityOf(el) > 0.1 && near.every((n, i) => styleOf(n) === before[i])) none.push(el);
      el.blur();
    }
    thaw();
    return none;
  }
}
