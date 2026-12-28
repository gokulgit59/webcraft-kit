// Small pages for the check tests: for each check, one with the fault and one without it.
import { createServer } from 'node:http';

const page = (body, head = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Test page</title><link rel="icon" href="data:,"><style>body{font:16px/1.5 system-ui,sans-serif;margin:16px;color:#1c2024;background:#fff}button,input,a{font:inherit;min-height:32px}:focus-visible{outline:2px solid #0b57d0;outline-offset:2px}img{max-width:100%}${head}</style></head><body><h1>Test</h1>${body}</body></html>`;
const PICTURE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40' fill='%23345'/%3E%3C/svg%3E";

export const PAGES = {
  'contrast-bad': page(`<p style="color:#999">Grey words on white are hard to read.</p>
<div style="background:#123;padding:8px"><p style="color:rgba(255,255,255,.3)">See-through white on navy.</p></div>
<div style="position:relative;height:60px"><div style="position:absolute;inset:0;background:#eee"></div><p style="position:relative;color:#aaa;margin:0">Pale words over a sibling that paints the background.</p></div>
<p style="color:oklch(0.8 0.05 250)">A pale colour written in oklch.</p>`),
  'contrast-good': page(`<p style="color:#595959">Grey words that are dark enough.</p>
<p style="color:#888;font-size:30px">Large grey words need only three to one.</p>
<div style="background:#123;padding:8px"><p style="color:#fff">White on navy.</p></div>
<div style="position:relative;height:60px"><div style="position:absolute;inset:0;background:#000"></div><p style="position:relative;color:#ddd;margin:0">Light words over a sibling that paints it black.</p></div>
<button disabled style="color:#aaa">Disabled</button><p style="opacity:0">Not shown yet</p>
<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);color:#eee">For screen readers</span>`),
  'contrast-unsure': page(`<p style="background:linear-gradient(90deg,#000,#fff);color:#777">Words over a gradient.</p>
<div style="position:relative;width:300px;height:60px"><img alt="" src="${PICTURE}" style="position:absolute;width:300px;height:60px"><p style="position:relative;color:#888;margin:0">Words over a picture.</p></div>
<p style="color:#bbb;text-shadow:0 0 4px #000">Words with a shadow.</p>`),
  'keyboard-bad': page(`<a href="#a">First link</a> <button id="trap">This one keeps Tab</button> <a href="#b">Never reached</a> <a href="#c">Nor this</a>
<script>document.getElementById('trap').addEventListener('keydown', e => { if (e.key === 'Tab') e.preventDefault(); });</script>`),
  'keyboard-order-bad': page(`<div style="display:flex;flex-direction:row-reverse;gap:16px;justify-content:flex-end"><a href="#1">Written first</a><a href="#2">Written second</a></div>
<a href="#3" style="position:absolute;left:-999px">Parked off the page</a> <button tabindex="3">Jumps the queue</button>`),
  'keyboard-good': page(`<a href="#main" style="position:absolute;top:-60px" onfocus="this.style.top='0'" onblur="this.style.top='-60px'">Skip to content</a>
<div style="overflow:hidden;width:400px"><a href="#r" style="float:right">Floated right, written first</a><a href="#l" style="float:left">Floated left</a></div>
<nav style="display:flex;gap:16px"><a href="#1">One</a><a href="#2">Two</a></nav>
<div style="display:flex;gap:40px;margin-top:16px"><p><a href="#3">Left column, first</a><br><a href="#4">Left column, second</a></p><p><a href="#5">Right column</a></p></div>
<label style="display:inline-flex;align-items:center;gap:8px;min-height:32px"><input type="checkbox" style="position:absolute;opacity:0">A checkbox drawn by its label</label>
<iframe title="Note" srcdoc="<a href=#x>inside</a> <a href=#y>also</a>" style="display:block"></iframe>
<a href="#6">After the frame</a>`),
  'modal-good': page(`<button>Behind</button><dialog><p>Accept the terms.</p><button>Accept</button> <button>Decline</button></dialog><script>document.querySelector('dialog').showModal();</script>`),
  'textfit-bad': page(`<div style="width:220px;height:24px;overflow:hidden">This sentence is much too long for one line in a box that has a fixed height.</div>
<div style="width:200px;overflow:hidden;white-space:nowrap">A line that runs straight out of its box on the right</div>
<div style="line-height:1.5;height:4px;margin-top:24px">The first line of text here</div><div>The second line printed over it</div>`),
  'textfit-good': page(`<h2 style="height:0;padding-top:60px;overflow:hidden;background:#234">Name swapped for a logo</h2>
<div style="width:260px;overflow:hidden"><p style="margin-right:-120px">A picture of an app that is meant to run off the edge of its frame</p></div>
<div style="width:220px;height:40px;overflow:hidden"><p style="margin:-12px 0 0">A scrolled code box</p></div>
<div style="width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Shortened on purpose with an ellipsis at the end</div>
<div style="width:220px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">Clamped to two lines on purpose, however long the writer makes this paragraph of words go on.</div>
<div style="width:220px;height:48px;overflow:auto">A box that scrolls, so every word can be reached by the reader who wants it, line after line.</div>
<div class="row" style="width:260px;overflow:hidden;white-space:nowrap"><span>First card in a row </span><span style="display:inline-block">Second card waits outside</span><span style="display:inline-block">Third card waits too</span></div>
<p><!-- a comment beside a link --><a href="#x" style="min-height:0">ok</a></p>
<h2 style="line-height:0.9;font-size:40px">A tight headline over two lines</h2>
<div style="position:relative;height:40px"><p style="position:absolute;margin:0">Hidden under the menu</p><p style="position:absolute;margin:0;background:#fff;width:100%">A solid layer on top</p></div>`),
  'images-bad': page(`<img src="/missing.png" alt="A chart" width="100" height="60"><link rel="stylesheet" href="/missing.css">`),
  'images-good': page(`<img src="${PICTURE}" alt="A square"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'%3E%3Crect width='4' height='4'/%3E%3C/svg%3E" alt="A picture with no size of its own" style="width:40px"><img loading="lazy" src="/ok.svg" alt="Loaded late" width="40" height="40" style="margin-top:3000px">`),
  'shift-bad': page(`<div id="slot"></div><p style="height:300px;background:#eee">This text jumps down.</p>
<script>setTimeout(() => { document.getElementById('slot').style.height = '300px'; }, 200);</script>`),
  'shift-good': page(`<div id="slot" style="height:300px"></div><p style="height:300px;background:#eee">This text stays put.</p>
<script>setTimeout(() => { document.getElementById('slot').textContent = 'Arrived'; }, 200);</script>`),
  'weight-bad': page(`<script src="/heavy.js"></script>`),
  'enter-bad': page(`<div role="button" tabindex="0" id="a">Save draft</div>
<div role="button" tabindex="0" id="b">Delete draft</div>
<div role="button" id="c" style="cursor:pointer">No tabindex</div>
<div id="d" style="cursor:pointer">A div that takes clicks</div>
<button id="e" aria-haspopup="dialog">Open help</button>
<div role="dialog" aria-modal="true" id="help" hidden><p>Help</p><button>Close</button></div>
<script>
a.addEventListener('click', () => {});
b.addEventListener('click', () => {}); b.addEventListener('keydown', e => { if (e.key === 'x') b.textContent = 'x'; });
d.addEventListener('click', () => {});
e.addEventListener('click', () => { help.hidden = false; });
</script>`),
  'enter-good': page(`<h2 role="button">A heading that folds only on phones</h2>
<h4 role="button" id="h4" style="cursor:text">A footer heading that folds only on phones</h4>
<script>h4.addEventListener('click', () => h4.classList.toggle('expanded'));</script>
<a href="#h" style="visibility:hidden"></a><input style="visibility:hidden">
<a href="#v" style="display:inline-block;width:32px;height:32px"><span title="upvote" style="display:block;width:24px;height:24px"></span></a>
<button id="f" aria-haspopup="dialog">Open slow dialog</button><div role="dialog" id="slow" hidden><p>Slow to close</p></div>
<script>f.addEventListener('click', () => { slow.hidden = false; }); addEventListener('keydown', ev => { if (ev.key === 'Escape') setTimeout(() => { slow.hidden = true; }, 700); });</script>
<div role="button" tabindex="0" id="a">Save draft</div>
<button id="b">A real button</button>
<a href="#x"><span id="c" style="cursor:pointer">Span inside a link</span></a>
<div id="list"><p>A list whose clicks are handled by its parent</p></div>
<button id="e" aria-haspopup="dialog">Open help</button>
<dialog id="help"><p>Help</p><button onclick="help.close()">Close</button></dialog>
<script>
const save = () => { a.textContent = 'Saved'; };
a.addEventListener('click', save); a.addEventListener('keydown', ev => { if (ev.key === 'Enter') save(); });
b.addEventListener('click', () => { fetch('/sent', { method: 'POST' }); });
c.addEventListener('click', () => {}); list.addEventListener('click', () => {});
e.addEventListener('click', () => help.showModal());
</script>`),
  'focus-after-key': page(`<button id="k">Ringed once a key is used</button><script>addEventListener('keydown', () => { k.classList.add('keys'); document.head.insertAdjacentHTML('beforeend', '<style>#k{outline:none}#k.keys:focus{outline:2px solid red}</style>'); }, { once: true });</script>`, 'button:focus-visible{outline:none}'),
  'focus-handed-on': page(`<div tabindex="0" id="list"><button id="tab">A tab</button></div><script>list.addEventListener('focus', () => tab.focus());</script>`),
  'motion-bad': page(`<div class="slide">A banner that never stops</div>`, `.slide{width:300px;height:100px;background:#eee;animation:go 2s linear infinite alternate}@keyframes go{to{transform:translateX(40px)}}`),
  'motion-good': page(`<div class="slide">A banner that rests when asked</div><div class="fade">Fades only</div>`, `.slide,.fade{width:300px;height:100px;background:#eee}@media (prefers-reduced-motion:no-preference){.slide{animation:go 2s linear infinite alternate}}.fade{animation:f 2s infinite alternate}@keyframes go{to{transform:translateX(40px)}}@keyframes f{to{opacity:.8}}`),
};

// Markup in every place the report copies from: title, text, console, address.
PAGES.hostile = `<!doctype html><html><head><title>&lt;script&gt;alert(1)&lt;/script&gt;"'</title></head><body>
<p style="color:#bbb">&lt;img src=x onerror=alert(1)&gt; pale words</p>
<img src="/x.png&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;">
<script>console.error('<img src=x onerror=alert(1)>');</script></body></html>`;

export async function servePages() {
  const posts = [];
  const server = createServer((req, res) => {
    const name = req.url.slice(1);
    const send = (type, body) => res.writeHead(200, { 'content-type': type }).end(body);
    if (req.method === 'POST') { posts.push(req.url); return send('text/plain', 'ok'); }
    if (PAGES[name]) return send('text/html; charset=utf-8', PAGES[name]);
    if (name === 'gone') return res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }).end(page('<p>Not here.</p>'));
    if (name === 'ok.svg') return send('image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/></svg>');
    if (name === 'heavy.js') return send('text/javascript', '//' + 'x'.repeat(4 * 1024 * 1024));
    res.writeHead(404).end('not found');
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${server.address().port}`, posts, add: (name, html) => { PAGES[name] = html; }, close: () => { server.closeAllConnections(); server.close(); } };
}
