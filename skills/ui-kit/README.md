# ui-kit

A small UI kit as a skill: one button family with a sliding arrow, chips and rows, cards on a twelve column sheet, a two-family type pair, colours named by role, and rules for spacing, motion, states and phones. Plain CSS in one file, [`assets/ui-kit.css`](assets/ui-kit.css), with a [demo page](assets/demo.html). It comes from the styles of my portfolio site.

## When to use it
A page whose buttons, cards and spacing do not match each other, or a new small site that needs a look without a UI library. Not for a project that already has a design system it must follow.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/ui-kit ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install ui-kit@webcraft-kit
```

Then ask Claude to restyle a page with ui-kit. Without Claude, open `assets/demo.html` in a browser and copy what you need.

## Example
A small test page had six faults the audit reports (900px wide box, 11px fake button, removed focus ring, pale text, a field with only a placeholder, a skipped heading level) and one it does not (a clickable `div`). Rewritten with the kit by following the steps, the same audit (`node mcp/cli.mjs <url>`) reported no issues, with one contrast it could not measure.

## Tested
The demo page was audited at 375, 768 and 1440px (no issues, three contrast results could not be measured) and looked at by screenshot at 2524 and 390px. Both checks were run by the AI agent that packaged the skill, in headless Chromium on Linux.

## Limits
- Not tried in Firefox or Safari, on a real phone, or with a screen reader.
- The natural colour look and the hover states were not audited.
- No menus, dialogs, tables or tabs.
- The fonts are not included; without them the headings look plainer.

## Credits
The CSS is Gokul Senthil's, MIT. Bricolage Grotesque and Instrument Sans are named, not shipped; both are under the SIL Open Font License.
