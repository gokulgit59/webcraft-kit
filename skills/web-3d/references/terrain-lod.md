# Large terrain: distance-based levels of detail

The method is CDLOD (Filip Strugar, "Continuous Distance-Dependent Level of Detail"). A working example in one HTML file is in the webcraft-kit repository at `demos/terrain`. From this skill's folder that is `../../demos/terrain/index.html`; a skill copied on its own does not have it (https://github.com/gokulgit59/webcraft-kit/tree/main/demos/terrain).

What the example does:
- A quadtree over the world. A node splits into four while the camera is closer than the range of the finer level. Nodes outside the view frustum are skipped.
- Every chosen node is the same flat grid (32 by 32 quads), drawn with one instanced draw call. Each instance carries position, size and level.
- Near the far end of a level's range, the vertex shader slides every second vertex onto its neighbour, so the grid matches the coarser one before the swap.
- Heights come from noise computed on the graphics card, so there is no heightmap to download.

Things to watch when you build your own:
- Each range must be at least about twice the one before it, and wide enough that neighbouring nodes differ by one level at most.
- Use the same distance for choosing nodes and for morphing. The example chooses with height above the terrain included and morphs with flat distance only, so from high up the two can disagree.
- Morphing is what closes the seams. The example also pulls the border vertices of each node down, which is not a true skirt (an extra ring of vertices). Look along the seams in wireframe before trusting either.
- Computing height in the shader costs time on every vertex and, for normals, on every pixel. With a heightmap texture, the sample point must match the texel centres or neighbouring levels will not agree.
- Collision and object placement need the same height function on the processor, or a readback.
