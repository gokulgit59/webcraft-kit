# One scene, from start to removal

For three.js. `mountScene` returns a function that removes everything it added. Call it from a framework's unmount (in React, return it from `useEffect`).

```js
import * as THREE from 'three';

export function mountScene(box) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return () => {}; // no WebGL: the picture already in the box stays
  }
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', touchAction: 'pan-y' });
  box.append(renderer.domElement); // the box needs position: relative and a size from CSS

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 4;
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshNormalMaterial({ flatShading: true }));
  scene.add(mesh);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let last = 0;
  const picture = box.querySelector('img, svg'); // the still picture, if any
  const showPicture = (on) => { if (picture) picture.style.visibility = on ? '' : 'hidden'; };
  const draw = () => {
    if (!box.clientWidth || !box.clientHeight) return;
    renderer.render(scene, camera);
    showPicture(false); // the canvas is see-through, so the picture would show behind it
  };
  const tick = (now) => {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; // movement by time, not by frame
    last = now;
    mesh.rotation.y += dt * 0.4;
    draw();
  };
  const update = () => {
    const run = visible && !document.hidden && !still.matches;
    last = 0;
    renderer.setAnimationLoop(run ? tick : null);
    if (!run && visible) draw();
  };

  const resize = new ResizeObserver(() => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); // CSS sizes the canvas, this sizes the pixels
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  });
  resize.observe(box);
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
  seen.observe(box);
  document.addEventListener('visibilitychange', update);
  still.addEventListener('change', update);
  const lost = (event) => { event.preventDefault(); renderer.setAnimationLoop(null); renderer.domElement.style.visibility = 'hidden'; showPicture(true); };
  const restored = () => { renderer.domElement.style.visibility = ''; update(); };
  renderer.domElement.addEventListener('webglcontextlost', lost);
  renderer.domElement.addEventListener('webglcontextrestored', restored);

  return () => {
    renderer.setAnimationLoop(null);
    resize.disconnect();
    seen.disconnect();
    document.removeEventListener('visibilitychange', update);
    still.removeEventListener('change', update);
    renderer.domElement.removeEventListener('webglcontextlost', lost);
    renderer.domElement.removeEventListener('webglcontextrestored', restored);
    disposeTree(scene);
    renderer.dispose();
    renderer.forceContextLoss(); // browsers allow only a limited number of live contexts
    renderer.domElement.remove();
    showPicture(true);
  };
}

// scene.remove() frees nothing on the graphics card. Dispose what you created.
export function disposeTree(root) {
  root.traverse((object) => {
    object.geometry?.dispose();
    for (const material of [object.material].flat().filter(Boolean)) {
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
  });
}
```

`disposeTree` does not reach textures held in a custom shader's `uniforms`, render targets, post-processing passes, controls or loaders such as `DRACOLoader`. Dispose those where you make them.

## Loading it late

```js
const box = document.querySelector('#scene'); // holds an <img> that stays until the scene draws

const near = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return;
  near.disconnect();
  try {
    const { mountScene } = await import('./scene.js');
    mountScene(box);
  } catch (error) {
    console.warn('3D scene not loaded', error); // the picture stays
  }
}, { rootMargin: '200px' });
near.observe(box);
```

## Assets
- Models: glTF binary (`.glb`). Compress geometry (Draco or meshopt) and check that the decoder's download is smaller than what it saves.
- Textures: the smallest size that looks right on screen. KTX2 stays compressed on the graphics card; PNG and JPEG are unpacked there, so a 2048 by 2048 image takes about 16 MB of graphics memory, and about 21 MB with mipmaps.
- Show progress only if loading is long enough to notice. Never block the page on it.
