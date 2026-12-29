# Colour roles

Rules use roles only. A second look is a second set of values (`:root[data-look='natural']`).

| Role | Used for |
|---|---|
| `--ground` | behind the cards; darker than them, so each card stands out |
| `--panel`, `--tint` | the two kinds of card |
| `--edge-c`, `--line` | card border, dividing line |
| `--ink`, `--muted`, `--head` | words, quieter words, headings |
| `--deep` | the dark band |
| `--bf`, `--bt` | button fill, words on it |
| `--bd`, `--ba` | disc of the main button, arrow and words on the disc |
| `--focus` | focus ring |

A new pair of words and ground needs 4.5:1 (3:1 for text of 24px or more). Full colour belongs inside pictures of the work; the page around them stays quiet.

# Type

| Family | For | Weight and width |
|---|---|---|
| Bricolage Grotesque | names, headings | 700, `font-stretch: 88%` |
| Instrument Sans | everything else | 400, 550, 600 |

Both are under the SIL Open Font License and are not bundled. Install with `npm i @fontsource-variable/bricolage-grotesque @fontsource-variable/instrument-sans` and import them, or self-host the files with their licence text. To use other fonts, change `--font-head` and `--font-text`.

# Spacing and motion

| Token | Value | For |
|---|---|---|
| `--gap` | 10 to 18px | between cards |
| `--pad` | 18 to 34px | inside a card, around words |
| `--in` | 8 to 12px | around a picture, which may sit nearer the edge |
| `--round` | 8px | cards; pictures use 5px |
| `--ease` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | every move |

Durations: press 160ms, colour 200 to 220ms, arrow and chip 300 to 340ms, the disc running over a button 460ms. Motion answers the visitor; nothing loops by itself.
