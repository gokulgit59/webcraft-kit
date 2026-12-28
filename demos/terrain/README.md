# CDLOD terrain in the browser

One HTML file, no build step. Open `index.html` (or serve the folder) in a recent Chrome, Edge or Firefox.

- Quadtree level of detail (CDLOD): the camera picks nodes by distance, each node is a 32 by 32 grid, and vertices morph toward the coarser level near the end of their range so the swap is not visible.
- A 4 km square world drawn with one instanced draw call (typically 30 to 80 nodes).
- Heights come from noise computed on the GPU, so there is no heightmap to download.
- Controls: click to look, WASD to move, Shift for speed, Q and E for down and up. The panel shows FPS, nodes, triangles and draw calls, and has wireframe, detail and freeze-LOD toggles.
- Border vertices are pulled down slightly to hide cracks between neighbouring levels. This is not a true skirt (an extra ring of vertices).

three.js is loaded from jsDelivr. WebGPU is not used yet; this is WebGL2 through three.js.
In a software-rendered browser (no GPU) it runs at about 10 FPS, so judge speed on real hardware.
