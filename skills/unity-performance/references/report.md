# The report

Give the conditions, one table, the steps and what is left.

Example, from the measurements in [voxel-terrain-unity](https://github.com/gokulgit59/voxel-terrain-unity) (Unity Editor, Play mode, AMD Ryzen 9 7900X and RTX 4070 Ti SUPER, same seed and view, 307 rendered chunks; output checked by block, mesh and collider hashes):

| Full world generation | Before | After |
|---|---|---|
| Time | 2.35 to 2.41 s | 1.05 to 1.16 s |
| Median frame during generation | 17.4 to 18.1 ms | 5.6 to 6.4 ms |
| Worst frame during generation | 34 to 50 ms | 21 to 36 ms |
| GC allocated | 150 to 161 MB | 93 to 104 MB |

One step of it: direct voxel lookups in the collider mesher took the collider from 3.09 to 0.57 ms per chunk and generation from 2.22 to 1.61 s. A later visual change (more trees and caves) moved generation to 1.11 to 1.24 s, and the README says so: report a change in content apart from a speed-up.

A report can also record a cost that is still there. [procedural-generation-unity](https://github.com/gokulgit59/procedural-generation-unity) states that rebuilding a 512 x 512 height map takes about 21 ms a frame in the Editor and allocates 1 MB, and names the fix not yet made.
