# web-3d

A skill for putting a three.js scene into a page without slowing it or breaking it on phones: budget, late loading, full life cycle, reduced motion, touch and measurement.

## When to use it
A 3D hero, model viewer, shader background or terrain in a web page, or one that leaks, drains a phone or ignores reduced motion. Not for Unity.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/web-3d ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install web-3d@webcraft-kit
```

## Example
A test page drew a spinning shape with four faults, then the same scene using `references/lifecycle.md`. At 375px wide, draw calls counted over 1.5 seconds:

| | Faulty | Following the skill |
|---|---|---|
| Scrolled off screen | 91 | 0 |
| Reduced motion asked for | 90 | 0 |
| Canvases after removing and adding 5 times | 6 | 1 |
| Sideways scroll | yes | no |

## Tested
The table above, run by the AI agent that packaged these skills with three.js 0.188 in headless Chromium on Linux (software drawing). The sample code worked as written.

## Limits
- Frame time and memory were not measured on real hardware.
- The page with JavaScript blocked, finger scrolling and a lost context were not tried.

## Credits
Written for this repository (MIT). The terrain method it describes is CDLOD by Filip Strugar; none of his code or text is included.
