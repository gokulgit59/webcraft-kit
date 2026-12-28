# Check a fragment shader with numbers

Draw one pixel with known uniforms and read it back. This needs Playwright (`npm i playwright`, then `npx playwright install chromium`). Save as `pixel-check.mjs`, then `node pixel-check.mjs my.frag`. The shader must start with `#version 300 es`.

```js
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fragment = await readFile(process.argv[2], 'utf8');
// Edit these: uniforms to feed, the UV of the pixel (0.5, 0.5 if left out), and the colour the original code gives for them (0 to 1).
const cases = [
  { uniforms: { uBase: [0.25, 0.5, 0.75], uBlend: [0.8, 0.8, 0.2], uOpacity: [1] }, expected: [0.4, 0.8, 0.6] },
];

const browser = await chromium.launch(process.env.WEBCRAFT_CHROMIUM ? { executablePath: process.env.WEBCRAFT_CHROMIUM } : {});
const page = await browser.newPage();
let failed = 0;
for (const { uniforms, uv = [0.5, 0.5], expected } of cases) {
  const got = await page.evaluate(({ fragment, uniforms, uv }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const gl = canvas.getContext('webgl2');
    const program = gl.createProgram();
    const vertex = '#version 300 es\nuniform vec2 pixelUv;\nout vec2 vUv;\nvoid main() { vUv = pixelUv; gl_PointSize = 1.0; gl_Position = vec4(0.0, 0.0, 0.0, 1.0); }';
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.uniform2fv(gl.getUniformLocation(program, 'pixelUv'), uv);
    for (const [name, value] of Object.entries(uniforms)) {
      const location = gl.getUniformLocation(program, name);
      if (location) gl[`uniform${value.length}fv`](location, value);
    }
    gl.drawArrays(gl.POINTS, 0, 1);
    const pixel = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return [...pixel].map((v) => v / 255);
  }, { fragment, uniforms, uv });
  const off = Math.max(...expected.map((v, i) => Math.abs(v - got[i])));
  if (off > 2 / 255) failed += 1;
  console.log(off > 2 / 255 ? 'FAIL' : 'ok  ', JSON.stringify(uniforms), 'expected', expected, 'got', got.slice(0, expected.length).map((v) => Number(v.toFixed(3))));
}
await browser.close();
process.exit(failed ? 1 : 0);
```

The expected numbers must come from the original code worked out by hand or in a separate script, never from the ported shader. An 8-bit target rounds, so allow 2/255. Samplers need a texture: for a formula test, replace each `texture(...)` call with a uniform colour.
