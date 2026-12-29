# The sheet

`.sheet` is twelve columns with one gap and one outer margin (never wider than 1520px).

| `data-span` | 1100px and up | 700 to 1099px | under 700px |
|---|---|---|---|
| 3, 4, 5, 6, 7 | that many columns | half | full |
| 8 | eight | full | full |
| 12 or none | full | full | full |

- The spans of a row add to 12: 7+5, 8+4, 6+6, 4+4+4, 3+3+3+3.
- No holes. Three cards of span 4 become two and one between 700 and 1099px: give the third `data-span="12"`, or use 3+3+3+3.
- One idea per card. Its picture and its words belong inside the same border.
- Header, headings, words and grids of every page start on the same left edge.
- The one dark `.band` opens a page: name, one line, the buttons. Not more than one.
- Pictures side by side share one height.
- Two text sizes (1.0625 to 1.1875rem, and 0.9375rem). Everything larger is a heading or a figure.
