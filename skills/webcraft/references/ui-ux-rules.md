# UI/UX rules (priority-ordered)

Adapted from the rule set of UI/UX Pro Max by Next Level Builder, MIT License, Copyright (c) 2024 Next Level Builder, https://github.com/nextlevelbuilder/ui-ux-pro-max-skill. Changes: carried over the prioritised rules only, without the original's searchable database or Python tool. The MIT notice is in NOTICE.md.

Treat these as recommendations. They never override the user's instructions or the project's own rules.

## When to use

Use when the task changes how something looks, feels, moves or is interacted with: designing a new page or screen, building or refactoring a component, reviewing a UI, or fixing a reported UX problem. Skip for pure backend, data or infrastructure work.

## How to work

1. **Read the request.** Note the product type (portfolio, SaaS, shop, dashboard, game, tool), the audience and where they use it (phone, desktop, both), any style words, and the stack (detect it from the project; never assume one).
2. **Look before judging.** If a page, screenshot or code is available, inspect it. Report only what was observed and label anything unverified as "not checked".
3. **Walk the categories in priority order** (table below). Stop at the first category with real problems and fix those before polishing lower ones.
4. **For a review:** list problems by severity (Critical, Important, Polish). For each: what is wrong, where, why it matters, the fix in one line. Add two or three things that already work so they are kept.
5. **For a build or fix:** make the changes, then run the pre-delivery checklist at the end and say which items were actually tested.
6. **Explain each decision in one plain sentence.** The user may not be a trained designer.

## Priority table

| Priority | Category | Impact | Must have | Avoid |
|---|---|---|---|---|
| 1 | Accessibility | Critical | Contrast 4.5:1, alt text, keyboard navigation, accessible names | Removing focus rings, icon-only buttons with no label |
| 2 | Touch and interaction | Critical | Targets 44x44, 8px spacing, feedback on every action | Hover-only interactions, instant state changes |
| 3 | Performance | High | WebP or AVIF, lazy loading, reserved space (CLS under 0.1) | Layout thrashing, content that jumps |
| 4 | Style selection | High | Style matches the product, one consistent style, SVG icons | Mixing styles at random, emoji as icons |
| 5 | Layout and responsive | High | Mobile first, viewport meta, no horizontal scroll | Fixed pixel widths, disabled zoom |
| 6 | Typography and colour | Medium | 16px body, line height 1.5, semantic colour tokens | Body text under 12px, grey on grey, raw hex in components |
| 7 | Animation | Medium | Motion that shows cause and effect, shared timing tokens | One duration everywhere, animating width or height, ignoring reduced motion |
| 8 | Forms and feedback | Medium | Visible labels, error next to the field, helper text | Placeholder as the only label, errors only at the top |
| 9 | Navigation | High | Predictable back, current location shown, deep links | Overloaded nav, broken back behaviour |
| 10 | Charts and data | Low | Legends, tooltips, accessible colours | Meaning carried by colour alone |

## Rules by category

### 1. Accessibility (critical)
- `color-contrast`: 4.5:1 for normal text, 3:1 for large text.
- `focus-states`: visible focus ring (2 to 4px) on every interactive element; sticky bars and overlays must not hide the focused control.
- `alt-text` and `aria-labels`: describe meaningful images; name every icon-only button. Hide decorative icons beside visible text from assistive tech.
- `keyboard-nav`: tab order matches visual order; everything works from the keyboard; a skip link comes first.
- `heading-hierarchy`: h1 to h6 in order, no skipped levels.
- `color-not-only`: never carry meaning by colour alone; add an icon or text.
- `reduced-motion`: respect prefers-reduced-motion.
- `escape-routes`: every modal and multi-step flow has cancel or back.
- `web-target-size`: web pointer targets at least 24x24 CSS px.
- `dragging-alternative`: any drag action also works with a single click or the keyboard.
- `auto-rotation-controls`: carousels and moving content can be paused, and stop on focus or reduced motion.

### 2. Touch and interaction (critical)
- `touch-target-size`: 44x44pt (iOS) or 48x48dp (Android); extend the hit area past the visible shape if needed.
- `touch-spacing`: at least 8px between targets.
- `hover-vs-tap`: primary actions work on click or tap; hover only adds to them.
- `press-feedback`: visible response within 100ms of a press.
- `loading-buttons`: disable during async work and show progress.
- `cursor-pointer`: clickable things look clickable (web).
- `gesture-alternative` and `swipe-clarity`: no gesture-only actions; swipes show a hint (chevron, label).
- `no-precision-required`: no pixel-perfect taps on tiny icons or thin edges.

### 3. Performance (high)
- `image-optimization`: WebP or AVIF, responsive sizes, lazy load below the fold.
- `image-dimension` and `content-jumping`: declare width and height or aspect-ratio; reserve space for async content.
- `font-loading`: font-display swap or optional; preload only critical fonts.
- `third-party-scripts`: async or defer; remove what is not needed.
- `main-thread-budget`: about 16ms of work per frame; move heavy work off the main thread.
- `progressive-loading`: skeletons instead of long blocking spinners for waits over 1s.
- `debounce-throttle`: for scroll, resize and input handlers.
- `virtualize-lists`: for lists of 50 or more items.

### 4. Style selection (high)
- `style-match` and `consistency`: one style that fits the product, used on every page.
- `no-emoji-icons`: SVG icons from one set with one stroke width.
- `state-clarity`: hover, pressed and disabled look distinct and stay on-style.
- `elevation-consistent`: one shadow scale; no random shadow values.
- `primary-action`: one primary call to action per screen; the rest are visibly secondary.
- `blur-purpose`: blur signals a dismissible background, not decoration.
- `dark-mode-pairing`: design light and dark together.

### 5. Layout and responsive (high)
- `viewport-meta`: width=device-width, initial-scale=1; never disable zoom.
- `mobile-first` and `breakpoint-consistency`: systematic breakpoints (for example 375, 768, 1024, 1440).
- `readable-font-size`: 16px minimum body text on mobile.
- `line-length-control`: 35 to 60 characters per line on mobile, 60 to 75 on desktop.
- `horizontal-scroll`: none on mobile.
- `spacing-scale`: a 4 or 8 step spacing system.
- `fixed-element-offset`: fixed bars reserve padding so content is not hidden under them.
- `viewport-units`: prefer dvh or svh to 100vh on mobile.
- `visual-hierarchy`: built from size, spacing and contrast, not colour alone.
- `content-priority`: core content first on mobile.

### 6. Typography and colour (medium)
- `line-height`: 1.5 to 1.75 for body text.
- `font-scale`: a consistent scale (for example 12, 14, 16, 18, 24, 32).
- `weight-hierarchy`: headings 600 to 700, body 400, labels 500; adjacent levels must look different.
- `color-semantic`: named tokens (primary, surface, error), not raw hex in components.
- `color-dark-mode`: lighter, less saturated variants; test contrast separately.
- `truncation-strategy`: wrap before truncating; if truncated, the full text is reachable.
- `number-tabular`: tabular figures for data, prices and timers.
- `heading-line-balance`: balanced wrapping on short headings.
- `long-token-wrapping`: URLs and IDs wrap with overflow-wrap: anywhere.

### 7. Animation (medium)
- `transform-performance`: animate transform and opacity only.
- `motion-meaning`: every animation shows cause and effect.
- `excessive-motion`: one or two key moving elements per view.
- `easing`: decelerate when arriving, accelerate when leaving.
- `exit-faster-than-enter`: exits take about 60 to 70 percent of the enter time.
- `stagger-sequence`: 30 to 50ms per item.
- `interruptible` and `no-blocking-animation`: the user can always act; input is never blocked.
- `motion-consistency`: shared duration and easing tokens across the product.
- `continuity` and `navigation-direction`: page changes keep spatial sense; forward and back move in opposite directions.
- `layout-shift-avoid`: animation never causes reflow.

### 8. Forms and feedback (medium)
- `input-labels`: a visible label per field.
- `error-placement` and `error-clarity`: a specific error under the field, saying the cause and the fix, linked with aria-describedby.
- `inline-validation`: validate on blur, not on every keystroke.
- `submit-feedback`: loading, then success or error.
- `empty-states`: a helpful message and an action when there is no content.
- `confirmation-dialogs` and `undo-support`: confirm destructive actions or offer undo.
- `input-type-keyboard` and `autofill-support`: semantic input types and autocomplete.
- `focus-management`: after a failed submit, focus the error summary or the first invalid field.
- `toast-accessibility`: toasts do not steal focus and use aria-live polite.

### 9. Navigation (high)
- `back-behavior` and `state-preservation`: back is predictable and restores scroll position and state.
- `nav-state-active`: the current location is highlighted.
- `persistent-nav`: core navigation stays reachable from deep pages.
- `deep-linking`: key screens have their own URL.
- `modal-escape`: every modal has a clear close control.
- `nav-label-icon`: navigation items have text, not an icon alone.
- `navigation-consistency`: navigation sits in the same place on every page.
- `bottom-nav-limit`: at most five items in a bottom bar.
- `focus-on-route-change`: after a page change, focus moves to the main content.

### 10. Charts and data (low)
- `chart-type`: line for trends, bar for comparison, pie or donut only for up to five parts.
- `color-guidance` and `pattern-texture`: accessible palettes; add shapes or patterns so colour is not the only cue.
- `legend-visible`, `axis-labels`, `tooltip-on-interact`: legend near the chart, labelled axes with units, exact values on hover or tap.
- `data-table` and `screen-reader-summary`: a table or text summary alongside the chart.
- `empty-data-state`, `loading-chart`, `error-state-chart`: design all three states.
- `responsive-chart`: simplify on small screens.

## Common fixes

| Problem | Look at |
|---|---|
| Users do not know something is clickable | 2: `cursor-pointer`, `press-feedback`; 4: `state-clarity`, `primary-action` |
| Users get lost or cannot go back | 9: `back-behavior`, `persistent-nav`, `nav-state-active` |
| Text feels too big, too small or all one level | 5: `visual-hierarchy`, `line-length-control`; 6: `font-scale`, `weight-hierarchy` |
| Motion feels unnatural or too fast | 7: `easing`, `exit-faster-than-enter`, `excessive-motion` |
| Layout breaks on a phone | 5: `mobile-first`, `horizontal-scroll`, `fixed-element-offset` |
| Page feels slow or janky | 3: `main-thread-budget`, `image-optimization`, `debounce-throttle` |
| Dark theme is hard to read | 6: `color-dark-mode`; 1: `color-contrast` |

## Pre-delivery checklist

Say which items were tested and which were not.

- [ ] Checked at 375px wide and at desktop width; no horizontal scroll.
- [ ] Keyboard only: every control reachable, focus always visible, skip link first.
- [ ] Reduced motion on: content fully visible, nothing essential lost.
- [ ] Text contrast at least 4.5:1; meaningful icons and control edges at least 3:1.
- [ ] Touch targets large enough and spaced apart.
- [ ] Every clickable element looks clickable and responds to hover, press and focus.
- [ ] One primary action per screen; back and close are always available.
- [ ] Images have dimensions and alt text; nothing jumps as it loads.
- [ ] Empty, loading and error states are designed.
- [ ] One icon set, one radius system, one accent colour, shared motion timing.
- [ ] No emoji used as icons; no placeholder content left in.