# Web interface rules (original checklist)

Written for this kit, in its own words. For the full, authoritative lists read Vercel's Web Interface Guidelines (https://vercel.com/design/guidelines) and Apple's Human Interface Guidelines (see `apple-hig-pointers.md`). Use MUST, SHOULD, NEVER.

## Interaction
- MUST: every control works with keyboard, touch and mouse; focus is always visible; the tab order follows the visual order.
- MUST: every action gives feedback within 100 ms; async buttons show progress and cannot be double-submitted.
- SHOULD: destructive actions can be undone, or ask first.
- NEVER: remove focus outlines without a replacement; hide essential actions behind hover.

## Forms
- MUST: a visible label per field; the error sits next to the field and says the cause and the fix.
- MUST: use the right `type`, `inputmode` and `autocomplete`; never block paste.
- SHOULD: validate on blur, not on every keystroke; keep the user's input after an error.

## Layout and responsive
- MUST: no horizontal scroll at 320px; viewport meta set; zoom never disabled.
- MUST: reserve space for images and async content (width and height or aspect-ratio).
- SHOULD: one spacing scale, one radius system, container widths capped for reading.
- NEVER: 100vh for full-height mobile layouts (use dvh or svh).

## Accessibility
- MUST: text contrast 4.5:1 (3:1 for large text); icon-only buttons have an accessible name; images have alt text (empty alt when decorative).
- MUST: headings in order, one h1; landmarks (header, nav, main, footer); `lang` on html.
- MUST: respect `prefers-reduced-motion`.
- NEVER: carry meaning by colour alone.

## Performance
- SHOULD: modern image formats, lazy-load below the fold, preload only critical fonts, `font-display: swap`.
- SHOULD: animate transform and opacity only; virtualise lists of 50 or more rows.
- NEVER: block the main thread with long tasks during input.

## Motion
- SHOULD: motion shows cause and effect; exits are faster than entrances; one easing curve.
- NEVER: `transition: all`; animate width, height, top or left.

## Theming and copy
- SHOULD: colour tokens, not raw hex in components; design light and dark together; set `color-scheme`.
- SHOULD: sentence case, active voice, buttons start with a verb, specific error messages.
- NEVER: placeholder text left in; "Click here" as link text.
