# Components

The arrow is drawn twice so that the second can slide in as the first leaves. `data-way` is `on`, `out` or `back`.

| Arrow | Path for `viewBox="0 0 16 16"` |
|---|---|
| on | `M2.5 8h11M9 3.5L13.5 8 9 12.5` |
| out | `M4.5 11.5l7-7M5.5 4.5h6v6` |
| back | `M13.5 8h-11M7 3.5L2.5 8 7 12.5` |
| close (icon button) | `M3.5 3.5l9 9M12.5 3.5l-9 9` |

## Main button and button
```html
<ul class="btns">
  <li><a class="btn btn-main" href="#work"><span>See the project</span><span class="disc" aria-hidden="true"><span class="glyph" data-way="on">
    <svg viewBox="0 0 16 16"><path d="M2.5 8h11M9 3.5L13.5 8 9 12.5"/></svg>
    <svg viewBox="0 0 16 16"><path d="M2.5 8h11M9 3.5L13.5 8 9 12.5"/></svg></span></span></a></li>
  <li><button class="btn" data-bare type="button">Copy the address</button></li>
</ul>
```
- The label is the first `span`: the main button changes its colour along the edge of the disc.
- `data-bare`: no arrow (an action that goes nowhere, such as copy).
- `data-back` on the `a`: the disc leads. Use `data-way="back"` inside.
- Label: a verb and what it acts on, naming the platform when it leaves the site ("Code on GitHub").

## Chip
Many of a kind: tags, tools, filters. The word rolls on hover, so it is written twice.
```html
<ul class="chips"><li><a class="chip" href="#unity"><span><b data-t="Unity">Unity</b></span></a></li></ul>
```
A label that cannot be clicked is not a chip. Write it as text.

## Icon button
```html
<button class="icon-btn" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
```

## Row
A whole line that opens something: a list of documents, ways to make contact.
```html
<ul class="rows"><li><a class="row" href="resume.pdf"><span class="row-t">Resume, one page</span>
  <span class="disc" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4.5 11.5l7-7M5.5 4.5h6v6"/></svg></span></a></li></ul>
```

## Card
```html
<section class="card" data-span="7" data-put="left">
  <div class="card-media"><img src="shot.webp" width="1280" height="720" alt="The level editor with a river drawn across the map"></div>
  <div class="card-text"><h2>One idea</h2><p>One or two sentences about it.</p></div>
</section>
```
`data-put="left"` or `"right"` sets the picture beside the words from 900px. `data-tone="tint"` is a second ground.

## Controls
`.field` is a label around an input. For an error add `aria-invalid="true"`, and a `<span class="error" id="x">` named by `aria-describedby="x"`. `.check` is a label around a checkbox.
