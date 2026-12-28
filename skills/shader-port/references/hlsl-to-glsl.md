# HLSL and Cg to GLSL ES 3.00

| Unity HLSL or Cg | GLSL | Note |
|---|---|---|
| `float2/3/4`, `half4`, `fixed4` | `vec2/3/4` | Set precision once, for example `precision highp float;` |
| `lerp` | `mix` | |
| `frac` | `fract` | |
| `saturate(x)` | `clamp(x, 0.0, 1.0)` | |
| `fmod(a, b)` | `a - b * trunc(a / b)` | `mod` rounds down, `fmod` rounds toward zero: they differ for negatives |
| `atan2(y, x)` | `atan(y, x)` | |
| `rsqrt` | `inversesqrt` | |
| `ddx`, `ddy` | `dFdx`, `dFdy` | The sign of the y one can differ; check |
| `mul(M, v)` | `M * v` | |
| `float2x2(a, b, c, d)` | `mat2(a, c, b, d)` | HLSL fills rows, GLSL fills columns |
| `tex2D(_Tex, uv)` | `texture(uTex, uv)` | |
| `tex2Dlod(_Tex, float4(uv, 0, lod))` | `textureLod(uTex, uv, lod)` | |
| `clip(x)` | `if (x < 0.0) discard;` | |
| `_Time.y` | `uniform float uTime;` in seconds | `_Time` is `(t/20, t, t*2, t*3)` |
| `TRANSFORM_TEX(uv, _MainTex)` | `uv * uST.xy + uST.zw` | `uST` is tiling, then offset |
| `SV_Target` | `out vec4 outColor;` | |
| `UnityObjectToClipPos(v)` | `projectionMatrix * modelViewMatrix * vec4(v, 1.0)` | three.js names |
| `1` used as a float | `1.0` | GLSL ES does not mix `int` and `float` |

In three.js `ShaderMaterial` the built-in matrices and the `position` and `uv` attributes are declared for you, the output is `gl_FragColor`, and `glslVersion: THREE.GLSL3` is needed if you write `out` variables yourself.

A complete fragment shader as a starting point:

```glsl
#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec4 uST;      // tiling in xy, offset in zw
uniform float uTime;   // seconds
in vec2 vUv;
out vec4 outColor;

float fmodf(float a, float b) { return a - b * trunc(a / b); }

void main() {
  vec2 uv = vUv * uST.xy + uST.zw;
  uv.x += fmodf(uTime * 0.1, 1.0);
  vec4 col = texture(uTex, uv);
  if (col.a - 0.5 < 0.0) discard;
  outColor = col;
}
```
