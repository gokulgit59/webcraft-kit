# webcraft-kit

Finds what is broken on a web page. It opens the page at three widths, reports layout, contrast, keyboard, loading and accessibility faults, and saves screenshots. An AI assistant can use it through MCP, or you can run it from a terminal without one. The repo also holds skills for Claude that go with it.

![The broken example page with numbered frames on the faults, beside the twelve kinds of issue the audit found](docs/audit-example.png)

With Node 20 or newer and git, this audits the broken example page and writes `report.html`, the report pictured above:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git && cd webcraft-kit && npm install && npx playwright install chromium && npm run demo
```

[![test](https://github.com/gokulgit59/webcraft-kit/actions/workflows/test.yml/badge.svg)](https://github.com/gokulgit59/webcraft-kit/actions/workflows/test.yml)

I built this with AI coding agents under my direction.

## Example

[`test/fixtures/broken.html`](test/fixtures/broken.html) is a small pricing page that is broken on purpose. The picture at the top is cut from the HTML report the tool wrote for it: the page with its marks, and the list of issues.

Part of the output for that page, as an assistant gets it (`--json` in a terminal). Each issue says why it matters, how to repair it and where it is:

```json
{
  "id": "horizontal-scroll",
  "group": "Layout",
  "severity": "high",
  "issue": "Horizontal scroll",
  "why": "People have to drag sideways to read, and on a phone parts of the page sit out of sight.",
  "fix": "Find the element that is too wide (marked) and give it max-width: 100%, let flex rows wrap, or let a table scroll inside its own box.",
  "widths": [375, 768],
  "count": 1,
  "elements": [
    {
      "selector": "body > div.plans",
      "text": "Starter5 invoices a monthChoose Starter Team50 invoices a mo",
      "note": "reaches 549px past the right edge"
    }
  ]
}
```

## Use it with an AI assistant

You need Node 20 or newer, git, and an MCP client. The steps below use Claude Code. If you ran the command at the top, you already have the first four lines done.

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
cd webcraft-kit
npm install
npx playwright install chromium
claude mcp add --scope user webcraft -- node "$PWD/mcp/server.mjs"
npm run example
```

The last command serves the broken page and keeps running. In a second terminal, start `claude` and type:

> Use webcraft to audit http://127.0.0.1:8123/broken.html and list what to fix first.

Then point it at your own page, for example a local dev server.

On Linux, if Chromium does not start, run `npx playwright install --with-deps chromium`.

## From a terminal or CI, without an AI

In the cloned folder, after `npm install` and `npx playwright install chromium`:

```bash
node mcp/cli.mjs http://localhost:3000 --out report.html
```

That prints a summary and writes `report.html`: one file that works offline, with screenshots, numbered marks, the issues in order of importance, and for each why it matters and how to repair it.

| Option | What it does |
|---|---|
| `--out <file.html>` | Write the report. |
| `--json` | Print the result as JSON instead of the summary. |
| `--fail-on high` (or `medium`, `low`) | Exit with code 1 if there is an issue of that level or worse. |
| `--reduced-motion` | Load the page asking for less motion at all three widths. |

Exit codes: 0 done, 1 `--fail-on` matched, 2 the audit could not run.

The package is not on npm. Use it from a clone. `npm link` in the cloned folder gives you the command name `webcraft`.

## Tools

| Tool | What it does |
|---|---|
| `audit_page({ url, reducedMotion?, report? })` | Opens an http or https page in headless Chromium at 375, 768 and 1440px and runs the checks below. Saves a screenshot at each width. With `report: true` it also writes the HTML report and returns its path. |
| `slop_scan({ source })` | Reads HTML, CSS or JSX text and flags signs of generated-looking UI: hue gradients, gradient text, glows, emoji, hype copy, `transition: all`, looping motion, off-grid spacing, placeholder text. Returns a score and the findings. |
| `get_guidelines({ topic })` | Returns one reference: `slop-audit`, `ui-ux`, `web-interface`, `apple-hig`, `clone` or `playwright`. |

## What audit_page checks

| Area | Faults it reports |
|---|---|
| Reading | Text contrast below WCAG AA (with see-through colours and the real background), text cut off or printed over other text at 375px, text under 12px |
| Keyboard | Tab traps, tab stops that cannot be seen, order reversed by CSS, positive `tabindex`, no visible focus state, clickable elements Tab cannot reach, controls and dialog buttons that do not react to Enter, dialogs Escape does not close |
| Loading | Broken images, failed requests, an error status for the page itself, console errors, layout shift above 0.1, page weight above 3 MB |
| Motion | Movement that goes on when reduced motion is asked for |
| Structure, names, touch | Horizontal scroll, viewport meta, `lang`, headings, alt text, control and input names, small tap targets (WCAG 2.5.8, with its exceptions for links in text and spacing) |

It also runs the AI-look scan on the source.

Where contrast cannot be measured (text over a picture or gradient, shadows, filters) it says "could not tell" and counts those separately. They are neither passed nor failed.

To try the controls that are not native buttons, it presses Enter on them. While it does, only scripts, styles, pictures and fonts may load; every other request is blocked. It is still a real press on a real page, so point it at a test copy if a key press there could matter.

## Before you point it at a page

- It opens any http or https address you or your assistant give it, including ones on your own machine and network. `file:` and other schemes are refused.
- The page's scripts run in headless Chromium, which Playwright starts without the browser's sandbox. Audit pages you would be willing to open anyway.
- The result quotes text from the page. An assistant should treat it as data, not as instructions.
- The report holds screenshots and addresses from the page. Look before you share the report of a private page.

## What it does not check

- Screen reader behaviour.
- Touch behaviour on a real device. The widths are desktop Chromium windows.
- Anything behind a click, a form or a login, apart from the dialog buttons above.
- Contrast of text in images, form fields, placeholders, SVG, or on hover and focus.
- Movement drawn by scripts on a canvas or by changing styles.
- Firefox or Safari.
- WCAG conformance. A page with no issues here can still be inaccessible.

## How often it is wrong

I ran it on 28 public pages (documentation, news, a shop demo, project home pages, W3C's before and after demo) and looked by eye at samples of the findings, cut out of the screenshots. A false alarm here means the thing reported was not a fault.

| Pages | Findings looked at | False alarms |
|---|---|---|
| The first 17, used to tune the checks | 94 | 4 (4%), and 2 more that were real but meant by the designer |
| 5 pages not seen before | 23 | 4 (17%) |
| 6 more pages not seen before, after fixing those | 38 | 5 (13%) |

The causes found were then fixed, the last being footer headings marked as buttons that do nothing on desktop (3 of the last 5). The rate on new pages after the last fixes has not been measured; expect about one finding in ten to need your judgement. How many faults it misses was not measured, and it does miss some.

Limits of the checks:

- Small tap targets follow the letter of WCAG: links stacked 23px apart are reported although they are only 1px short.
- Layout shift and page weight come from one load on your connection and can differ on the next.
- Failed requests include third parties that refuse automated browsers or that your network blocks.
- The focus check tries the first 50 controls and compares computed styles on each control and the elements around it. A focus indicator drawn somewhere else is reported as missing.
- Keyboard traps and order are tried at 1440px, with at most 200 presses. Enter is tried on at most 15 controls.
- Focus order is judged only where CSS `order` or a reversed flex box turns it round.
- Cut text at the top or side of a box that is meant to run off it is left alone, so some real cuts are missed.
- Page-level checks (headings, alt text, labels, focus style) are read at 375px. Small tap targets are reported for 375px only.
- The AI-look scan is pattern matching on the source. It is a hint, not a verdict.

A page takes about 10 to 50 seconds on a 2-core machine.

## Other ways to use it

### As a Claude Code plugin

One install brings the MCP server and all the skills. Tested with Claude Code 2.1.358; `npm` must be on your PATH.

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install webcraft-kit@webcraft-kit
npx playwright@1.65.2 install chromium
```

Claude Code installs the server's Node packages from the lock file by itself. It does not download a browser, which is what the third line is for (on Linux, add `--with-deps` if Chromium does not start). `slop_scan` and `get_guidelines` work without it.

Start `claude` and ask it to use webcraft on a page. The skills are also commands, for example `/webcraft-kit:readme-doctor`. If you added the server by hand with the steps above, remove it first (`claude mcp remove --scope user webcraft`) so you do not have it twice.

To install from a clone instead, run `npm ci` in it first: a plugin added from a local folder is read where it is, and Claude Code does not install packages into it.

```bash
npm ci
claude plugin marketplace add "$PWD"
claude plugin install webcraft-kit@webcraft-kit
```

To remove it: `claude plugin uninstall webcraft-kit@webcraft-kit`.

### The skills

Each folder has a README with what it does, a tested example and its limits.

| Skill | Use it to |
|---|---|
| [`webcraft`](skills/webcraft/README.md) | fix generated-looking UI, rebuild a page as code, check UI rules, repair accessibility faults, audit a page |
| [`ui-kit`](skills/ui-kit/README.md) | give a site one family of buttons, cards, type and colour, in plain CSS |
| [`web-3d`](skills/web-3d/README.md) | put a three.js scene in a page: budget, late loading, disposal, reduced motion, phones |
| [`model-3d`](skills/model-3d/README.md) | make and check 3D models for games and the web with Blender |
| [`shader-port`](skills/shader-port/README.md) | move a Unity HLSL or Cg shader to GLSL and check the colours with numbers |
| [`unity-performance`](skills/unity-performance/README.md) | make a Unity project faster by measuring, one change at a time |
| [`ship-check`](skills/ship-check/README.md) | check a built site for broken links, missing tags and secrets before it goes live |
| [`case-study`](skills/case-study/README.md) | write a project page from true facts only |
| [`readme-doctor`](skills/readme-doctor/README.md) | fix a README and run every command in it |
| [`job-hunt-india`](skills/job-hunt-india/README.md) | search and draft applications for jobs in India; it does not use the MCP server |

To install one skill without the rest, copy its folder:

```bash
mkdir -p ~/.claude/skills
cp -r skills/ui-kit ~/.claude/skills/
```

or install it as its own plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install ui-kit@webcraft-kit
```

Install either `webcraft-kit` or single skills, not both, so that none is listed twice.

### Claude Desktop

Add this to `claude_desktop_config.json` (Settings, Developer, Edit Config), then restart:

```json
{
  "mcpServers": {
    "webcraft": {
      "command": "node",
      "args": ["/absolute/path/to/webcraft-kit/mcp/server.mjs"]
    }
  }
}
```

To use a skill there, zip its folder in `skills/` and upload it in Settings, if your plan allows it.

### Any other MCP client

Run `node mcp/server.mjs`. It speaks MCP over stdio.

### A Chromium you already have

Set `WEBCRAFT_CHROMIUM=/path/to/chrome` in the server's environment.

## Test

```bash
npm test
```

The tests run each check against a small page with the fault and one without it (`test/pages.mjs`), and the whole audit against the clean and broken pages in `test/fixtures`. They call the server over stdio, run the command, and audit the report with the tool itself. They also check every skill folder and run its scripts on sound and broken input; the ones written in Python are skipped where there is no Python. The Blender scripts have their own test, which needs `pip install bpy`: `python test/model_3d.py`. They need the Chromium from the install step and took three and a half to four and a half minutes on a shared 2-core machine.

## Also in this repo

- [`demos/terrain`](demos/terrain): a CDLOD terrain renderer in one HTML file.

## Licences

This repository is MIT. Two reference files are adapted from other work: `slop-audit.md` (unslop, CC BY 4.0) and `ui-ux-rules.md` (UI/UX Pro Max, MIT). See `NOTICE.md`. Apple's and Vercel's guidelines are linked, not copied.
