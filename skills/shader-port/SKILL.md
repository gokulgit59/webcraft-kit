---
name: shader-port
description: Move a Unity HLSL or Cg shader to GLSL for WebGL2 or three.js and prove the colours match. Use when porting a Unity shader to the web, translating between HLSL and GLSL, reproducing a Unity or Photoshop blend mode in a browser, or when a ported shader looks flipped, too dark, too bright or wrong at the edges.
---

# Port a Unity shader to the web

A port is done when known inputs give the expected colours, not when the picture looks close.

## Steps
1. **Read the whole shader first.** Write down:
   - Render state: `Blend`, `BlendOp`, `ZWrite`, `ZTest`, `Cull`, the `Queue` tag, `AlphaToMask`.
   - Every input: properties, `_Time`, `_ScreenParams`, `_MainTex_ST`, vertex colour, which UV set.
   - Everything Unity does for it: lighting in a surface shader, fog macros, includes. Shader Graph and surface shaders cannot be translated line by line; port what they compute.
2. **Ask about colour space.** Unity projects render in linear or gamma space (Project Settings, Player), and the same maths gives different colours. See `references/colour-and-uv.md`.
3. **Translate** with `references/hlsl-to-glsl.md`. Keep names close to the original so the two can be read side by side.
4. **Blend modes** are two different things, so see which one you have (`references/blend-modes.md`):
   - a `Blend` line: the graphics card mixes the output with what is already drawn;
   - a formula in the fragment function mixing two textures or colours: translate the formula.
5. **Test with numbers** (`references/pixel-check.md`): feed flat colours, read the pixel back, compare with the value worked out from the original code. Include dark, middle, bright, and both sides of every branch.
6. **Report** what was translated, what Unity did that you replaced or dropped, and what was not tested. Say that the Unity original was not run if you could not run it.

## Common causes of a wrong port
- Picture upside down: texture uploaded without flipping.
- Too dark or washed out: colour space converted twice or not at all.
- Stripes or jumps with negative values: `fmod` became `mod`.
- Rotation goes the wrong way: matrix written in rows was read as columns.
- Black or speckled on phones only: low precision, `pow` of a negative number, or a division by zero.
