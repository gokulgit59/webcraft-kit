# webcraft-kit And Job Hunt India Skill

A Claude skill and an MCP server for building, cloning, reviewing and fixing web UI. It also ships a separate job-hunt skill for India.

## What is inside

| Part | What it does |
|---|---|
| `skills/webcraft` | One skill that routes to: fixing AI-looking UI (nine passes), rebuilding a page as code, UI/UX and web-interface rules, Apple platform pointers, Playwright audits |
| `skills/job-hunt-india` | A separate chat-only job-hunt helper. Works only for jobs in India |
| `mcp/server.mjs` | MCP server with three tools: `slop_scan`, `audit_page`, `get_guidelines` |

### MCP tools
- `slop_scan({ source })`: finds hue gradients, gradient text, glows, emoji, hype copy, `transition: all`, looping motion, off-grid spacing, placeholder text. Returns a score and findings.
- `audit_page({ url })`: opens the page in headless Chromium at 375, 768 and 1440px. Reports horizontal scroll, console errors, missing alt text, labels and names, small tap targets, tiny text, heading problems, missing viewport meta and lang, plus an AI-look scan. Saves screenshots. It does not check colour contrast or keyboard order.
- `get_guidelines({ topic })`: returns one reference (`slop-audit`, `ui-ux`, `web-interface`, `apple-hig`, `clone`, `playwright`).

## Install

Needs Node 18 or newer.

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
cd webcraft-kit
npm install
npx playwright install chromium   # only needed for audit_page
```

### Claude Code
Skills: copy the folders into your skills directory.
```bash
mkdir -p ~/.claude/skills
cp -r skills/webcraft skills/job-hunt-india ~/.claude/skills/
```
MCP server:
```bash
claude mcp add webcraft -- node /absolute/path/to/webcraft-kit/mcp/server.mjs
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
Skills: zip a skill folder (`skills/webcraft`) and upload it in Settings, Capabilities, Skills, if your plan allows it.

### Any other MCP client
Run `node mcp/server.mjs`. It speaks MCP over stdio. Point your client's stdio server setting at that command.

### Using a Chromium you already have
```bash
WEBCRAFT_CHROMIUM=/path/to/chrome node mcp/server.mjs
```

## Test
```bash
npm test
```

## Licences
This repository is MIT. Two reference files are adapted from other work: `slop-audit.md` (unslop, CC BY 4.0) and `ui-ux-rules.md` (UI/UX Pro Max, MIT). See `NOTICE.md`. Apple's and Vercel's guidelines are linked, not copied.
