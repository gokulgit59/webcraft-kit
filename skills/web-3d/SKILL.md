---
name: web-3d
description: Put a three.js or WebGL scene into a website without slowing the page or breaking it on phones. Use when adding, reviewing or fixing a 3D hero, model viewer, shader background or terrain in a web page, or when a 3D page is slow, leaks memory, drains a phone or ignores reduced motion. Not for Unity or Unreal projects.
---

# 3D in a web page

The page comes first. The scene is one part of it and must be safe to lose.

## Steps
1. **Ask what the scene is for.** If a picture or short video does the same job, use that and stop.
2. **Write the budget down before coding.** Starting points, not rules; change them with a reason:
   - Frame time: under 16.7 ms for 60 frames a second on the slowest device you care about.
   - Download for the scene (library, models, textures): under 2 MB compressed.
   - Device pixel ratio: capped at 2 on desktop, 1.5 on phones.
   - Draw calls: under 100 on phones. Instance or merge what repeats.
3. **Pin the library version** (check the current one with `npm view three version`) and **load it after the page.** Text and layout show without it: import the 3D code with `import()` when the scene's box is near the screen, keep a still picture in that box, and keep the picture if WebGL fails.
4. **Give it a full life cycle** (`references/lifecycle.md`): start, pause when off screen or in a hidden tab, resize, dispose everything on removal, handle a lost context.
5. **Respect the visitor.** With `prefers-reduced-motion: reduce`, draw one still frame and move only when the visitor moves it. Do not take over page scroll. Anything the scene says or does must also be reachable as ordinary HTML.
6. **Phones.** Drag must not trap scrolling (`touch-action: pan-y` on the canvas unless the scene needs both directions), no control may depend on hover or a keyboard, and costly effects (shadows, post-processing) are off first.
7. **Measure** (`references/measure.md`). Report the device, the browser, the size of the window and the numbers. A software-rendered headless browser says nothing about speed on real hardware.

For large terrain, read `references/terrain-lod.md`.

## Check before saying it works
- [ ] Page is readable with JavaScript 3D code blocked.
- [ ] Scrolled off screen: no frames are drawn.
- [ ] Removed and added again five times: `renderer.info.memory` does not grow and there is one canvas.
- [ ] Reduced motion: nothing moves on its own.
- [ ] 375 px wide: no sideways scroll, the page still scrolls with a finger over the canvas.
- [ ] Console has no errors or warnings.

Say which of these you ran and which you did not.
