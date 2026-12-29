---
name: ui-kit
description: Build or restyle a website with one small UI kit - one button family with a sliding arrow, chips and rows, cards on a twelve column sheet, a two-family type pair, colours named by role, and fixed spacing, motion, state and phone rules. Use when a page needs a consistent look without a UI library, when buttons and cards on a site do not match each other, or when asked for this kit by name.
---

# UI kit

Everything is in `assets/ui-kit.css` (plain CSS, no build step) and shown in `assets/demo.html`.

## Steps
1. **Look at the page first.** Screenshot it at the owner's widest screen, then at 1440, 768 and 390px. List every kind of button, link, card, text size and colour that is there now.
2. **Copy `assets/ui-kit.css` into the project** and load it once, before the project's own styles. If the project has a design system already, ask which one wins before mixing them.
3. **Map the old parts onto the kit** (`references/components.md`). Every clickable thing becomes one of five: main button, button, chip, icon button, row. A plain link inside a sentence stays a link.
4. **Lay out the sheet** (`references/layout.md`): cards on twelve columns, one idea each, spans in a row adding to twelve.
5. **Set colours by role** (`references/tokens.md`). Change the values of the roles, not the rules. Check each new pair of colours for contrast.
6. **Type and spacing** (`references/tokens.md`): the heading family for names and headings, the text family for everything else.
7. **States and phones** (`references/states-and-phones.md`): focus, hover, press, less motion, touch.
8. **Look again** at the same four widths, and run `audit_page` if the `webcraft` server is connected. Report what changed, what was checked, and what was not.

## Rules
- One main button in a group. Never two filled buttons side by side.
- A button that opens another tab points its arrow out; back points back; everything else points on.
- No boxes with small corners around a button: buttons are pills and circles. Cards use `--round`.
- Words and controls inside a card start on the line of its heading.
- 12px between things of one group, 20px or more between groups.
- A picture is never drawn wider than its own pixels.
- Sentence case. No long dashes in visible text.
- Draw sliders and checkboxes (the kit does); give every field a visible label.
- A clickable thing is an `a` or a `button`, never a `div` with a click handler.
