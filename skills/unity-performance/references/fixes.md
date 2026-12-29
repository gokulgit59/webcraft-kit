# Fixes, by what was measured

## Garbage every frame
Reuse arrays and lists (`Clear()` instead of `new`), cache components in `Awake`, use `GetComponents(list)` and `Physics.RaycastNonAlloc`, avoid LINQ and string building in hot paths, set UI text only when the value changes. `mesh.vertices`, `material` lists and similar properties return a new array each read: read once, or use `mesh.GetVertices(list)`.

## Draw calls
Count SetPass calls too. URP: keep the SRP Batcher on and share shaders. Then GPU instancing for repeats (`Graphics.RenderMeshInstanced`), static batching for things that never move, texture atlases, fewer shadow casters and cascades.

## Jobs and Burst
For large loops over plain data. Data goes in `NativeArray`, work in `IJobParallelFor` with `[BurstCompile]`, `Dispose` what you allocate. Calls into Unity objects and managed code cannot go inside; `Mathf.PerlinNoise` needs replacing with `Unity.Mathematics.noise`, which changes the result, so ask first. Check that safety checks are off when you measure.

## Pooling
`UnityEngine.Pool.ObjectPool<T>` for things created and destroyed often. Reset state on release. Count the memory the pool keeps.

## Work per frame
Do it only when something changed, or spread it: a time budget per frame is steadier than a fixed count.

## Build size
Read the Editor log's build report first (sizes by asset). Then texture max size and compression per platform, audio compression, unused packages, managed code stripping (test the build: stripping can remove code reached by reflection), shader variant stripping, and nothing in `Resources` that is not loaded from it.
