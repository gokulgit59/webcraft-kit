// Run at phone width. Text that a box cuts through, and two pieces of text on top of each other.

export function textFit() {
  const wc = window.__wc;
  const cut = [], overlap = [];
  const freeze = wc.css('*,*::before,*::after{pointer-events:auto!important;transition:none!important;scroll-behavior:auto!important}');
  const moving = el => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.animationName !== 'none' || s.transform !== 'none' || s.translate !== 'none') return true;
      if (n.matches('[aria-roledescription="carousel"],marquee,[class*="carousel" i],[class*="slider" i],[class*="marquee" i],[class*="swiper" i],[class*="ticker" i]')) return true;
    }
    return false;
  };

  // Every line of text on the page, as glyph boxes in page coordinates.
  const lines = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode() && lines.length < 3000) {
    const node = walker.currentNode, el = node.parentElement;
    if (!/[\p{L}\p{N}]{2}/u.test(node.textContent) || !el || el.closest('svg,script,style,noscript,select,option,textarea,[aria-hidden="true"]')) continue;
    if (!wc.visible(el) || wc.opacityOf(el) < 0.5) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < 4) continue;
    for (const r of range.getClientRects()) {
      if (r.width < 4 || r.height < 4) continue;
      // The range box is taller than the letters. Keep the part that the letters use.
      const trim = Math.max(0, (r.height - size * 0.9) / 2);
      lines.push({ el, size, left: r.left + scrollX, right: r.right + scrollX, top: r.top + trim + scrollY, bottom: r.bottom - trim + scrollY });
    }
  }

  const cutSeen = new Set();
  for (const line of lines) {
    const { el, size } = line;
    if (cutSeen.has(el) || moving(el)) continue;
    let position = getComputedStyle(el).position;
    for (let box = el; box && box !== document.body && box !== document.documentElement; box = box.parentElement) {
      const s = getComputedStyle(box);
      const skipped = position === 'fixed' || (position === 'absolute' && s.position === 'static' && s.transform === 'none');
      if (box !== el) position = skipped ? position : s.position;
      else position = s.position;
      if (box !== el && skipped) continue;
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) break; // the reader can scroll to it
      const hidesX = /hidden|clip/.test(s.overflowX), hidesY = /hidden|clip/.test(s.overflowY);
      if (!hidesX && !hidesY) continue;
      if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none') || (s.maskImage && s.maskImage !== 'none')) break; // shortened on purpose
      const r = box.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) break; // closed panel or screen-reader box
      // No room for content at all, only padding: the words are swapped for a picture.
      if (box.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) < 2) break;
      const left = r.left + scrollX, right = r.right + scrollX, top = r.top + scrollY, bottom = r.bottom + scrollY;
      const w = Math.min(line.right, right) - Math.max(line.left, left), h = Math.min(line.bottom, bottom) - Math.max(line.top, top);
      // A line wholly outside is an off-stage slide or a collapsed part, unless the box
      // shows the lines above it and simply ends too soon.
      const below = hidesY && h <= 0 && w > 0 && line.top >= bottom - 1 && lines.some(o => o.el === el && Math.min(o.bottom, bottom) - Math.max(o.top, top) > 0);
      if (!below && (w <= 0 || h <= 0)) break;
      const lostX = hidesX && !below ? (line.right - line.left) - w : 0;
      // Only a cut at the bottom counts. A line cut at the top is nearly always a box scrolled or shifted on purpose.
      const lostY = hidesY ? Math.max(0, line.bottom - Math.max(bottom, line.top)) : 0;
      if (lostX <= Math.max(4, size * 0.4) && lostY <= size * 0.25) continue;
      // Rows of cards that scroll by script, and "read more" boxes, are meant to hide part of their text.
      const children = [...box.children].flatMap(c => [c, ...c.children]);
      const sideways = lostX > 0 && children.filter(c => c.getBoundingClientRect().left >= r.right - 1).length > 0;
      // Content pulled past the edge with a large negative margin is meant to run off it.
      let bleeds = false;
      for (let n = el; n && n !== box; n = n.parentElement) { const m = getComputedStyle(n); if (parseFloat(m.marginRight) < -24 || parseFloat(m.marginLeft) < -24) bleeds = true; }
      const more = lostY > 0 && [...(box.parentElement || box).querySelectorAll('button,[role=button],a,summary,label')].some(b => /\b(more|expand|show|read|continue)\b/i.test(b.textContent));
      if (sideways || more || (bleeds && lostX > 0)) break;
      cutSeen.add(el);
      cut.push(wc.mark(el, lostX > lostY ? `${Math.round(lostX)}px of a line is cut off at the side` : 'the bottom or top of a line is cut off'));
      break;
    }
  }

  const pinned = el => { for (let n = el; n; n = n.parentElement) if (/fixed|sticky/.test(getComputedStyle(n).position)) return true; return false; };
  const solid = el => { const s = getComputedStyle(el); return s.backgroundImage !== 'none' || !/rgba\(.*, 0\)$|transparent/.test(s.backgroundColor); };
  // What is left of a line once the boxes around it have cut it.
  const clip = line => {
    const out = { ...line };
    for (let box = line.el; box && box !== document.body && box !== document.documentElement; box = box.parentElement) {
      const s = getComputedStyle(box);
      const r = box.getBoundingClientRect();
      if (s.overflowX !== 'visible') { out.left = Math.max(out.left, r.left + scrollX); out.right = Math.min(out.right, r.right + scrollX); }
      if (s.overflowY !== 'visible') { out.top = Math.max(out.top, r.top + scrollY); out.bottom = Math.min(out.bottom, r.bottom + scrollY); }
    }
    return out;
  };
  const shown = lines.map(clip).filter(l => l.right - l.left >= 4 && l.bottom - l.top >= 4).sort((a, b) => a.top - b.top);
  const lapSeen = new Set();
  for (let i = 0; i < shown.length && overlap.length < 30; i++) {
    for (let j = i + 1; j < shown.length && shown[j].top < shown[i].bottom; j++) {
      const a = shown[i], b = shown[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || lapSeen.has(a.el) || lapSeen.has(b.el)) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      const smaller = Math.min((a.right - a.left) * (a.bottom - a.top), (b.right - b.left) * (b.bottom - b.top));
      if (w < 6 || h < 4 || w * h < smaller * 0.25) continue;
      if (moving(a.el) || moving(b.el) || pinned(a.el) || pinned(b.el)) continue;
      // A solid surface over or between them means that one is meant to hide the other.
      scrollTo(0, Math.max(0, a.top - innerHeight / 2));
      const x = Math.max(a.left, b.left) + w / 2 - scrollX, y = Math.max(a.top, b.top) + h / 2 - scrollY;
      const stack = document.elementsFromPoint(x, y);
      const top = stack.find(n => n === a.el || n === b.el);
      if (!top || stack.some(n => !(n.contains(a.el) && n.contains(b.el)) && solid(n))) continue;
      lapSeen.add(a.el); lapSeen.add(b.el);
      overlap.push(wc.mark(top, `lies over “${wc.mark(top === a.el ? b.el : a.el).text}”`));
    }
  }
  freeze();
  scrollTo(0, 0);
  return { cut: cut.slice(0, 30), overlap };
}
