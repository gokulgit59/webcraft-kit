# UVs, texel density, textures

- Seams where they are hidden or where the material changes. Straighten strips.
- Leave a margin between islands (about 4 px at 512, 8 px at 1024, 16 px at 2048) so that lower mip levels do not bleed.
- Overlap islands only on purpose (repeats), never where light is baked.

## Texel density
Pixels of texture per metre of surface. Pick one number for things seen together: about 256 to 512 for desktop props seen up close, 128 to 256 for phone and web, less for far scenery. `check_model.py` prints an estimate (from the active UV map and the largest texture on the object). Overlapped or tiled UVs make the estimate wrong.

## Textures
- Power of two sides (512, 1024, 2048): mipmaps and compression are then safe everywhere.
- Colour maps are sRGB. Normal, roughness, metalness and ambient occlusion are linear data. glTF packs occlusion, roughness, metalness in R, G, B.
- glTF and three.js expect OpenGL-style normal maps (+Y). Unity does too.
- Web: compress (KTX2 with a Basis encoder, or WebP for download size only, since WebP is unpacked in GPU memory).
