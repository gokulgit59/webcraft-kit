# Repairing accessibility faults

Audit, repair one kind of fault, audit again. Repair the shared component or style, not each copy.

| Fault | Repair | Then check by hand |
|---|---|---|
| Clickable `div` or `span` | make it a `button` (an action) or an `a href` (a place) | Tab reaches it; Enter works, and Space on a button |
| No visible focus | a `:focus-visible` outline with 3:1 against what is behind it | Tab through; sticky bars do not cover the stop |
| Input without a label | a visible `label`; a placeholder is not one | clicking the label focuses the field |
| Low contrast | darken the words or the ground to 4.5:1 (3:1 from 24px, or 19px bold) | hover, disabled and error colours too |
| Image without alt | what it says, in place; `alt=""` if decoration | read the page with pictures off |
| Control without a name | visible words, else `aria-label` | the name says what happens |
| Heading levels skip | change the level, and keep the look with a class | the headings alone read as an outline |
| Small target | 24px at least (WCAG 2.5.8), 44px for main actions | on a phone |
| Dialog | `<dialog>` with `showModal()`; a close button; focus goes back to the opener | Escape closes it |
| Motion | inside `@media (prefers-reduced-motion: reduce)`, stop loops and sliding | emulate the setting |
| No `lang`, no viewport | add them; never `user-scalable=no` | zoom to 200% |

Prefer a native element to ARIA. A wrong role is worse than none.

A clean audit is not an accessible page. Say whether it was tried with the keyboard only, at 200% zoom and with a screen reader, and by whom.
