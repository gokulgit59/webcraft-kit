# Blend modes

## A `Blend` line in Unity
The graphics card does this, not the shader. Set the same factors.

| ShaderLab | WebGL | Meaning |
|---|---|---|
| `Blend SrcAlpha OneMinusSrcAlpha` | `gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)` | ordinary transparency |
| `Blend One OneMinusSrcAlpha` | `gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)` | premultiplied transparency |
| `Blend One One` | `gl.blendFunc(gl.ONE, gl.ONE)` | add |
| `Blend SrcAlpha One` | `gl.blendFunc(gl.SRC_ALPHA, gl.ONE)` | add, faded by alpha |
| `Blend DstColor Zero` | `gl.blendFunc(gl.DST_COLOR, gl.ZERO)` | multiply |
| `Blend OneMinusDstColor One` | `gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE)` | soft add (screen) |

Remember `gl.enable(gl.BLEND)`. In three.js, do not rely on the preset names matching: copy the line with `blending: THREE.CustomBlending`, `blendSrc`, `blendDst` (and `transparent: true`, `depthWrite: false` if Unity had `ZWrite Off`). A page canvas with `alpha: true` also blends with the page behind it.

## A formula in the fragment function
`b` is the colour underneath, `s` the colour on top, both from 0 to 1. These are the separable formulas of the W3C Compositing and Blending specification. Projects often write variants (soft light has several), so translate the formula that is in the shader, not the one with the same name here.

```glsl
#version 300 es
precision highp float;
uniform vec3 uBase;
uniform vec3 uBlend;
uniform float uOpacity;
out vec4 outColor;

vec3 multiplyMode(vec3 b, vec3 s) { return b * s; }
vec3 screenMode(vec3 b, vec3 s) { return b + s - b * s; }
vec3 hardLight(vec3 b, vec3 s) { return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, s)); }
vec3 overlay(vec3 b, vec3 s) { return hardLight(s, b); }   // the base decides which half
vec3 differenceMode(vec3 b, vec3 s) { return abs(b - s); }
vec3 linearDodge(vec3 b, vec3 s) { return min(b + s, 1.0); }
float dodge(float b, float s) { return b == 0.0 ? 0.0 : s >= 1.0 ? 1.0 : min(1.0, b / (1.0 - s)); }
float softLight(float b, float s) {
  float d = b <= 0.25 ? ((16.0 * b - 12.0) * b + 4.0) * b : sqrt(b);
  return s <= 0.5 ? b - (1.0 - 2.0 * s) * b * (1.0 - b) : b + (2.0 * s - 1.0) * (d - b);
}

void main() {
  vec3 mixed = overlay(uBase, uBlend);   // swap in the mode you need
  outColor = vec4(mix(uBase, mixed, uOpacity), 1.0);
}
```

Overlay and hard light are the same formula with the two inputs swapped. Getting the order wrong is the usual mistake.
