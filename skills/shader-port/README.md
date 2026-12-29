# shader-port

A skill for moving a Unity HLSL or Cg shader to GLSL for WebGL2 or three.js, and proving with read-back pixels that the colours match.

## When to use it
Porting a shader or a blend mode to the web, or a port that looks upside down, too dark or wrong at the edges.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/shader-port ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install shader-port@webcraft-kit
```

The pixel check needs Node and Playwright with Chromium.

## Example
Two common traps in one small shader: `fmod` of a negative number and a `float2x2` matrix. Worked by hand from the HLSL, the pixel should be 0.15, 0.4, 0.8. Translated by name (`mod`, same matrix order) and then with the tables, the check in `references/pixel-check.md` printed:

```text
FAIL {"uBase":[0.25,0.5,0.75]} expected [0.15,0.4,0.8] got [0.651,0.6,0.2]
ok   {"uBase":[0.25,0.5,0.75]} expected [0.15,0.4,0.8] got [0.149,0.4,0.8]
```

## Tested
The case above, run by the AI agent that packaged these skills in headless Chromium. The repository tests also compile the GLSL samples and run the check script.

## Limits
- The Unity original is not run; expected values come from reading the code.
- Surface shaders and Shader Graph have to be ported by what they compute.

## Credits
Written for this repository (MIT). Blend formulas follow the W3C Compositing and Blending specification.
