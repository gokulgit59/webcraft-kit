# Finding the cost

| Sign in the Profiler | Likely bound | Look at |
|---|---|---|
| Main thread long, `Gfx.WaitForPresent` short | CPU scripts, physics, animation, UI | the Hierarchy view sorted by time and by GC Alloc |
| Render thread long | draw submission | SetPass calls, batches, shadow casters |
| Main thread waits in `Gfx.WaitForPresent` with VSync off | GPU | halve the resolution: if frame time falls, it is pixels (overdraw, shaders, post) |
| Spikes, not a high average | GC, loading, instantiation, shader compilation | the worst frames one by one |

- Deep Profile changes timings; use it to find the method, not to report numbers.
- The Frame Debugger shows why draws did not batch.
- Editor numbers include Editor work. Allocation in the Editor can differ from a build.

## The scan
`find_frame_costs.py` starts at `Update`, `FixedUpdate`, `LateUpdate` and `OnGUI`, follows calls within one file, and lists allocations, component and object lookups, LINQ, Instantiate and Destroy, logging, string building and array-returning properties. It does not follow calls into other files, coroutines or events, and it cannot tell a path taken once from one taken every frame.
