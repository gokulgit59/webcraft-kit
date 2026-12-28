// One HTML file with the screenshots and the issues. It loads nothing from the network,
// and everything that came from the audited page is escaped.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const HEADING = { high: 'Fix these first', medium: 'Then these', low: 'When there is time' };
const widthName = w => (w < 500 ? 'Phone' : w < 1100 ? 'Tablet' : 'Desktop');
const shotId = picture => `shot-${picture.view}`;
const round = v => Math.round(v * 10) / 10;

// A cut-out of a screenshot around one element, with a frame on it.
function crop(picture, box, label) {
  if (!picture || !box || box.y * picture.scale > picture.height - 4) return '';
  const s = picture.scale;
  const b = { x: box.x * s, y: box.y * s, w: box.w * s, h: box.h * s };
  const w = Math.min(picture.width, Math.max(320, b.w + 48));
  const h = Math.min(picture.height, Math.max(96, Math.min(b.h + 48, 320)));
  const x = Math.max(0, Math.min(picture.width - w, b.x + b.w / 2 - w / 2));
  const y = Math.max(0, Math.min(picture.height - h, b.h + 48 > 320 ? b.y - 24 : b.y + b.h / 2 - h / 2));
  const frame = (grow, name) => `<rect class="${name}" x="${round(b.x - grow)}" y="${round(b.y - grow)}" width="${round(b.w + grow * 2)}" height="${round(b.h + grow * 2)}"/>`;
  return `<svg class="crop" style="max-width:${round(w)}px" viewBox="${round(x)} ${round(y)} ${round(w)} ${round(h)}" role="img" aria-label="${esc(label)}"><use href="#${shotId(picture)}"/>${frame(2, 'ring')}${frame(4, 'halo')}</svg>`;
}

// The whole screenshot with a numbered frame for every issue found at that width.
function screen(picture, issues) {
  const s = picture.scale;
  const size = Math.max(18, Math.round(picture.width / 44));
  const marks = [];
  issues.forEach((issue, i) => {
    for (const e of issue.elements) {
      if (!e.box || e.width !== picture.view || e.box.y * s > picture.height) continue;
      const m = { x: Math.round(e.box.x * s), y: Math.round(e.box.y * s), w: Math.round(e.box.w * s), h: Math.round(e.box.h * s) };
      const x = Math.max(0, Math.min(picture.width - size * 1.6, m.x - 2)), y = Math.max(0, m.y - size);
      marks.push(`<g class="${issue.severity}"><rect class="mark" x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}"/><rect class="tag" x="${x}" y="${y}" width="${size * 1.6}" height="${size}"/><text x="${x + size * 0.8}" y="${y + size * 0.76}" style="font-size:${Math.round(size * 0.75)}px">${i + 1}</text></g>`);
    }
  });
  const name = `${widthName(picture.view)}, ${picture.view}px`;
  const marked = marks.length ? `${marks.length} marked` : 'nothing new marked here';
  return `<figure><figcaption>${name}, ${marked}${picture.cut ? ' (the page is longer; only the top is shown)' : ''}</figcaption>
<div class="scroll" tabindex="0" role="region" aria-label="Screenshot, ${name}"><svg viewBox="0 0 ${picture.width} ${picture.height}" style="max-width:${picture.width}px" role="img" aria-label="Screenshot at ${picture.view}px with ${marks.length} marked places. The numbers match the list of issues."><use href="#${shotId(picture)}"/>${marks.join('')}</svg></div></figure>`;
}

function issueBlock(issue, n, pictures) {
  const places = issue.elements.slice(0, 12).map((e, i) => {
    const cut = i < 4 ? crop(pictures.find(p => p.view === e.width), e.box, `Where it is: ${e.text || e.selector}`) : '';
    const bits = [
      e.text && `<span class="words">${esc(e.text)}</span>`,
      e.note && `<span>${esc(e.note)}</span>`,
      e.selector && `<code>${esc(e.selector)}</code>`,
      e.width && `<span class="meta">at ${e.width}px</span>`,
    ].filter(Boolean).join(' ');
    return `<li>${bits}${cut}</li>`;
  }).join('');
  const more = issue.elements.length > 12 ? `<p class="meta">And ${issue.elements.length - 12} more.</p>` : '';
  return `<article id="issue-${n}">
<h3><span class="num ${issue.severity}">${n}</span> ${esc(issue.issue)}</h3>
<p class="meta">${issue.severity} importance · ${esc(issue.group)}${issue.widths ? ` · at ${issue.widths.join(', ')}px` : ''}</p>
<p><strong>Why it matters.</strong> ${esc(issue.why)}</p>
<p><strong>How to repair it.</strong> ${esc(issue.fix)}</p>
${places ? `<ul class="places">${places}</ul>${more}` : ''}
</article>`;
}

const CSS = `
:root{color-scheme:light}
*{box-sizing:border-box}
body{margin:0;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c2024;background:#f6f7f9;overflow-wrap:anywhere}
main{max-width:64rem;margin:0 auto;padding:24px 16px 64px}
h1{font-size:28px;line-height:1.2;margin:0 0 4px}
h2{font-size:21px;margin:40px 0 12px}
h3{font-size:17px;margin:0 0 4px}
a{color:#0a4fb4}
a:focus-visible,.scroll:focus-visible{outline:3px solid #0a4fb4;outline-offset:2px}
.meta,figcaption,footer{color:#4d555e;font-size:14px}
.counts{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0;padding:0;list-style:none}
.counts li{background:#fff;border:1px solid #d5d9df;border-radius:8px;padding:8px 14px}
.counts b{font-size:20px;display:block}
.toc{padding-left:0;list-style:none;background:#fff;border:1px solid #d5d9df;border-radius:8px}
.toc li+li{border-top:1px solid #e4e7ea}
.toc a{display:block;padding:8px 12px;text-decoration:none}
.toc a:hover{text-decoration:underline}
article{background:#fff;border:1px solid #d5d9df;border-radius:8px;padding:16px;margin:0 0 12px}
.num{display:inline-block;min-width:28px;padding:0 6px;border-radius:6px;color:#fff;text-align:center;font-size:14px}
.num.high,.high .tag{background:#a3161a;fill:#a3161a}
.num.medium,.medium .tag{background:#8a4b00;fill:#8a4b00}
.num.low,.low .tag{background:#3d4752;fill:#3d4752}
.places{padding-left:20px;margin:8px 0 0}
.places li{margin:0 0 10px}
.words{font-weight:600}
code{font:13px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#eef0f3;border-radius:4px;padding:1px 4px}
svg{display:block;width:100%;height:auto}
.crop{margin-top:6px;border:1px solid #c5cad1;border-radius:6px;background:#fff}
.ring{fill:none;stroke:#c4001a;stroke-width:2}
.halo{fill:none;stroke:#fff;stroke-width:2}
.mark{fill:none;stroke-width:2}
.high .mark{stroke:#c4001a}.medium .mark{stroke:#b45f00}.low .mark{stroke:#3d4752}
text{fill:#fff;text-anchor:middle;font-weight:700;font-family:system-ui,sans-serif}
figure{margin:0 0 20px}
.scroll{max-height:80vh;overflow:auto;border:1px solid #c5cad1;border-radius:8px;background:#fff}
.scroll svg{margin:0 auto}
`;

export function renderReport(result) {
  const { issues } = result;
  const pictures = result.pictures || [];
  const count = severity => issues.filter(i => i.severity === severity).length;
  const defs = pictures.map(p => `<image id="${shotId(p)}" href="${p.src}" width="${p.width}" height="${p.height}"/>`).join('');
  const kb = Math.round(result.measured.weightBytes / 1024);
  const sections = Object.keys(HEADING).filter(count).map(severity => `<h2>${HEADING[severity]}</h2>\n${issues.map((i, n) => (i.severity === severity ? issueBlock(i, n + 1, pictures) : '')).join('\n')}`).join('\n');
  const unsure = result.couldNotTell.map(c => `<article><h3>${esc(c.check)}: ${c.count} not judged</h3><ul>${Object.entries(c.reasons).map(([why, n]) => `<li>${esc(why)}: ${n}</li>`).join('')}</ul></article>`).join('');
  const slop = result.slop.findings.map(f => `<li>${esc(f.message)} (${f.count})</li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>Audit of ${esc(result.title || result.url)}</title>
<link rel="icon" href="data:,">
<style>${CSS}</style>
</head>
<body>
<svg style="position:absolute;width:0;height:0" aria-hidden="true"><defs>${defs}</defs></svg>
<main>
<h1>${issues.length ? `${issues.length} ${issues.length === 1 ? 'thing' : 'things'} to fix` : 'No issues found'}</h1>
<p>${esc(result.title)}<br><span class="meta">${esc(result.url)} · checked ${esc(result.checkedAt.slice(0, 16).replace('T', ' '))} UTC</span></p>
<ul class="counts">
<li><b>${count('high')}</b> high</li><li><b>${count('medium')}</b> medium</li><li><b>${count('low')}</b> low</li>
<li><b>${kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB'}</b> ${result.measured.requests} ${result.measured.requests === 1 ? 'request' : 'requests'}</li>
<li><b>${result.measured.layoutShift}</b> layout shift</li>
</ul>
<p>Automated checks find some faults, not all. A page with nothing listed here can still be hard to use.</p>
${issues.length ? `<ol class="toc">${issues.map((i, n) => `<li><a href="#issue-${n + 1}"><span class="num ${i.severity}">${n + 1}</span> ${esc(i.issue)}</a></li>`).join('')}</ol>` : ''}
${sections}
${pictures.length ? `<h2>Screenshots</h2>\n<p>The numbers match the issues above. An element seen at several widths is marked at the narrowest of them.</p>\n${pictures.map(p => screen(p, issues)).join('\n')}` : ''}
${unsure ? `<h2>Could not tell</h2>\n<p>These were neither passed nor failed. Look at them yourself.</p>${unsure}` : ''}
${slop ? `<h2>Signs of generated-looking design</h2>\n<p>Pattern matching on the source: a hint, not a verdict.</p><ul>${slop}</ul>` : ''}
<h2>Not checked</h2>
<ul>${result.notChecked.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
<footer><p>Made by webcraft-kit. This file works offline.</p></footer>
</main>
</body>
</html>
`;
}
