# webcraft

A skill for web and app interfaces with six jobs: fix a generated-looking page, rebuild a page as code, review UI and web-interface rules, repair accessibility faults, design for Apple platforms, and audit a running page.

## When to use it
A page looks generic, breaks on a phone, or fails with the keyboard, or you need an existing page as editable code.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/webcraft ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install webcraft@webcraft-kit
```

## Example
A copy of the broken example page (`test/fixtures/broken.html`) was repaired by following `references/accessibility-repair.md`: a `lang` and viewport, a wrapping row instead of a fixed 900px, readable small print, a visible focus ring, labels, names, alt text and heading levels. `node mcp/cli.mjs <url>` then reported no issues, with one contrast it could not measure.

## Tested
The repair above, by the AI agent that packaged these skills, in headless Chromium. The other five jobs were not run again for this note; the audit tool itself has its own tests in `test/`.

## Limits
- A clean audit is not an accessible page; screen readers and real phones are not covered.
- Copied as a single folder, or installed as the `webcraft` plugin alone, it has no MCP server, so there is no `audit_page` or `slop_scan`. The `webcraft-kit` plugin or the steps in the main README bring them.

## Credits
Slop audit adapted from unslop by Damir Sokolovsky (CC BY 4.0); UI/UX rules from UI/UX Pro Max by Next Level Builder (MIT); the rest written for this repository. See `NOTICE.md`.
