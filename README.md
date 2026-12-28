# webcraft-kit

An MCP server and a Claude skill that let an AI assistant find what is broken on a web page: it opens the page at three widths, reports layout, console and accessibility faults, and saves screenshots.

[![test](https://github.com/gokulgit59/webcraft-kit/actions/workflows/test.yml/badge.svg)](https://github.com/gokulgit59/webcraft-kit/actions/workflows/test.yml)

I built this with AI coding agents under my direction.

## Example

[`test/fixtures/broken.html`](test/fixtures/broken.html) is a small pricing page that is broken on purpose. This is what `audit_page` returned for it. The picture puts the screenshot the tool saved next to its issue list, with repeated issues grouped by width. The dashed line and the captions were added for this picture.

![The broken page at 375px, cut off on the right, beside the twelve kinds of issue the audit found](docs/audit-example.png)

Part of the raw output (the full result also has the AI-look findings and the numbers for each width):

```json
{
  "url": "http://127.0.0.1:8123/broken.html",
  "issues": [
    { "severity": "high", "width": 375, "issue": "Horizontal scroll" },
    { "severity": "high", "width": 375, "issue": "1 console error(s)", "sample": "pricing: could not load plans" },
    { "severity": "medium", "width": 375, "issue": "5 tap target(s) under 24px" },
    { "severity": "high", "issue": "4 control(s) with no visible change on focus" },
    { "severity": "high", "issue": "1 input(s) without a label" }
  ]
}
```

## Install and try it

You need Node 20 or newer, git, and an MCP client. The steps below use Claude Code.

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

## Tools

| Tool | What it does |
|---|---|
| `audit_page({ url, reducedMotion? })` | Opens an http or https page in headless Chromium at 375, 768 and 1440px. Reports horizontal scroll, console errors, missing alt text, labels and names, controls with no visible focus state, small tap targets, tiny text, heading problems, missing viewport meta and lang, and an AI-look scan. Saves a screenshot at each width. |
| `slop_scan({ source })` | Reads HTML, CSS or JSX text and flags signs of generated-looking UI: hue gradients, gradient text, glows, emoji, hype copy, `transition: all`, looping motion, off-grid spacing, placeholder text. Returns a score and the findings. |
| `get_guidelines({ topic })` | Returns one reference: `slop-audit`, `ui-ux`, `web-interface`, `apple-hig`, `clone` or `playwright`. |

## What it does not check

- Colour contrast.
- Keyboard focus order, keyboard traps, or screen reader behaviour.
- Touch behaviour on a real device. The widths are desktop Chromium windows.
- Anything behind a click, a form or a login. It loads one URL and reads what is there.
- Firefox or Safari.
- WCAG conformance. A page with no issues here can still be inaccessible.

Limits of the checks it does run:

- The focus check tries the first 50 controls and compares computed styles on each control and the elements right next to it. A focus indicator drawn somewhere else on the page is reported as missing.
- Small tap targets are reported for 375px only.
- Page-level problems (headings, alt text, labels, focus) are reported from the first width.
- The AI-look scan is pattern matching on the source. It is a hint, not a verdict.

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

| Skill | Use it to |
|---|---|
| [`webcraft`](skills/webcraft/SKILL.md) | fix generated-looking UI, rebuild a page as code, check UI and web-interface rules, audit with Playwright |
| [`web-3d`](skills/web-3d/SKILL.md) | put a three.js scene in a page: budget, late loading, disposal, reduced motion, phones, frame time |
| [`shader-port`](skills/shader-port/SKILL.md) | move a Unity HLSL or Cg shader to GLSL and check the colours with numbers |
| [`case-study`](skills/case-study/SKILL.md) | write a project page from true facts only |
| [`readme-doctor`](skills/readme-doctor/SKILL.md) | fix a README and run every command in it |

The plugin also includes `job-hunt-india`, described below.

To copy a single skill without the plugin:

```bash
mkdir -p ~/.claude/skills
cp -r skills/web-3d ~/.claude/skills/
```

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

The tests run the audit against one clean and one broken page in `test/fixtures`, and call the server over stdio. They need the Chromium from the install step.

## Also in this repo

- `skills/job-hunt-india`: a separate chat-only job-hunt skill for roles in India. It does not use the MCP server. To install it, copy the folder into `~/.claude/skills/` like the skills above; the plugin already includes it.
- [`demos/terrain`](demos/terrain): a CDLOD terrain renderer in one HTML file.

## Licences

This repository is MIT. Two reference files are adapted from other work: `slop-audit.md` (unslop, CC BY 4.0) and `ui-ux-rules.md` (UI/UX Pro Max, MIT). See `NOTICE.md`. Apple's and Vercel's guidelines are linked, not copied.
