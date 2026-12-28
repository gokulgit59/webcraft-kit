# Measuring

Frames per second hides stutter. Record the time between frames and read the middle and the slow end.

Paste in the console, or run through a browser automation tool, while the scene is moving:

```js
await new Promise((resolve) => {
  const times = [];
  let last;
  const step = (now) => {
    if (last !== undefined) times.push(now - last);
    last = now;
    if (times.length < 300) return requestAnimationFrame(step);
    times.sort((a, b) => a - b);
    const at = (p) => Number(times[Math.floor(p * (times.length - 1))].toFixed(1));
    console.log({ frames: times.length, medianMs: at(0.5), p95Ms: at(0.95), worstMs: at(1) });
    resolve();
  };
  requestAnimationFrame(step);
});
```

- The browser caps frames at the screen's refresh rate, so 16.7 ms on a 60 Hz screen means "keeps up", not how much room is left.
- To see the room left, raise the load (a larger window, a higher pixel ratio) until frames start to drop.
- `renderer.info.render.calls` and `renderer.info.render.triangles` give the cost of the last frame. `renderer.info.memory.geometries` and `.textures` should return to the same values after the scene is removed and added again.
- Download size: the Network panel with the cache disabled, transferred bytes, not unpacked size.
- To tell pixel cost from vertex cost, make the window a quarter of the size. If frame time falls a lot, the pixels are the cost: lower the pixel ratio or simplify the fragment shader. If not, look at draw calls, vertices and the script.

Write results as: device, browser, window size, pixel ratio, median, 95th percentile.
