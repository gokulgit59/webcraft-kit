# States

| State | What the kit does | Check |
|---|---|---|
| Focus | 2px ring in `--focus`, 3px off | Tab through the page; every stop is visible |
| Hover | disc fills, arrow runs, chip word rolls | only inside `@media (hover: hover)` |
| Press | scale 0.97; on touch the same answer as hover | |
| Less motion | no sliding, no scaling | emulate `prefers-reduced-motion: reduce` |
| Forced colours | main button falls back to system colours | |
| Error | border and a sentence by the field, not colour alone | |

Do not remove a focus outline without putting another in its place. Loading, empty and error views of the project's own data are not in the kit: design them when the data can be slow, missing or wrong.

# Phones

- Buttons in `.btns` take the full width under 600px.
- Targets are 44px. A chip is 38px tall and its invisible edge makes 46px; keep 8px between chips.
- Nothing depends on hover.
- No sideways scroll at 320px. A table or code block scrolls inside its own box.
- A canvas that can be dragged keeps `touch-action: pan-y`, so the page still scrolls.
- Check 390px and 768px as well as the desktop widths, and try a real phone before calling it done.
