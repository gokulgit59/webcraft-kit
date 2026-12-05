# Fixing AI-looking UI (the nine passes)

Adapted from **unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), https://github.com/heydamir/unslop, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes made here: condensed and reworded, merged into one reference inside a larger skill, appendices on tokens, generated visuals and right-to-left layouts left out. Read the original for those. This adaptation is shared under the same CC BY 4.0 licence.

Vibecoded UI fails in predictable ways: every surface glows, every label has an emoji, spacing is whatever the model typed, copy shouts. Correcting it fixes craft and keeps the product. Features, content and section order stay.

## Run it

1. Look at the screen. Run the app or open the file and take a screenshot, so you judge what people see. Only a URL: save the page HTML and work on a copy. Only a screenshot: rebuild it as one static HTML file first.
2. Audit. List every sign of slop with where it lives (use the `slop_scan` MCP tool for a first pass).
3. Decide how much to change. Heavy slop: all nine passes. Light slop: fix only what the audit found, keep the brand's palette, type and layout. No slop: say so, suggest at most three small refinements, change nothing unasked.
4. Write a five-line direction (below) and show it with the audit before editing, unless the user said to just do it.
5. Fix in nine passes, in order, finishing each across the whole screen.
6. Check against the checklist, render again, compare with the audit.
7. Report: the direction, a few lines per pass, anything you could not verify.

## Direction (five lines, derived from the product, never from trends)

- Product: what it does and for whom, one plain sentence.
- Character: two or three concrete words ("calm, exact, a little warm"). Not clean, modern, sleek, minimal or premium.
- World: the place or material the product belongs to. It sets the tint of the neutrals and the accent.
- Moments: one or two places where the screen gets rich colour and detail (a real chart, a rendered object).
- Signature: one small detail only this product would have, used consistently.

## The nine passes

1. Spacing. A 4px grid. Same thing, same size. Space inside a group is smaller than between groups. Things line up. Remove one-off values such as `mt-[13px]`.
2. Colour. One neutral ramp tinted toward the world, three text roles, one rarely used accent with 4.5:1 contrast. Remove hue gradients, gradient text, coloured glows and shadows, colour blobs, neon borders. Borders are hairlines. Semantic colours only for meaning.
3. Icons. Emoji used as icons become one icon set at one size and stroke (for example 16 or 18px, 1.5 stroke). Icons take their text role's colour. Drop icons that add nothing.
4. Copy. Say what the product does for whom. No exclamation marks, no greeting headlines, no hype words (supercharge, seamless, unlock, magic), no unverifiable claims (ask the user, remove if unconfirmed). Short labels. Changes say what they compare to. Mock data looks real.
5. Type. Chosen for the character. Two weights (400, 500; 600 rarely), sentence case, no tracked-out uppercase labels, no negative tracking on small text, tabular numbers in one format, no italic emphasis.
6. Layout. Keep sections and order. Apps keep real app proportions. A hero is a scene or an asymmetric split, left-aligned long headlines, one primary and at most one secondary action, quiet navigation. On small screens stack in reading order and simplify dense previews.
7. Details. Nested radii (inner = outer minus padding). Quiet counts, keycaps for shortcuts. Charts on a muted grid, one accent per chart, one main chart per screen. Stat cards are numbers, not decoration. Vary card sizes. Hover and focus states stay in the palette.
8. Visuals. Remove decorative filler (blobs, orbs, floating cubes, glowing grids). A hero shows something true about the product. Dashboards rarely need generated images.
9. Motion. Remove looping or bouncy motion, `transition-all`, hover scale on cards. Keep motion that explains. Animate only colour, background, border, opacity and transform. One easing curve, a few durations, at most one entrance on load.

## Do not

- Rename the product or change what it is.
- Replace removed decoration with new decoration, or swap one trend for another (glass, grain, neon, bento).
- Invent features, claims or data.
- Fall back to one look for every product.

## Checklist

- [ ] Direction written; every pass follows it
- [ ] All spacing on the 4px scale; equal things equal size
- [ ] One tinted neutral ramp, three text roles, one accent with enough contrast
- [ ] No hue gradients, gradient text, glows or colour blobs
- [ ] No emoji in the interface; one icon set
- [ ] No exclamation marks, hype words or unverified claims
- [ ] Numbers in one format with tabular figures
- [ ] Nested radii add up
- [ ] First screen composed as a whole, no dead band
- [ ] No looping or bouncy motion, no animated layout properties
- [ ] Template check: swap in another product's name; if the screen still fits, push the direction harder
