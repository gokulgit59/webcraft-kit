---
name: unity-performance
description: Find and fix performance problems in a Unity project by measuring first - profile, change one thing, measure again, and report before and after. Covers frame time, draw calls, garbage collection, Jobs and Burst, pooling and build size, with a frame recorder, a comparison script and a scan for per-frame costs. Use when a Unity game stutters, runs slowly, allocates every frame, has too many draw calls or builds too large.
---

# Unity performance

Profile first. One change at a time. No claim without a before and an after.

## Steps
1. **Set the target**: device, resolution and frame time (16.7 ms for 60 a second), or the size for a build.
2. **Make a run that repeats**: same scene, same seed, same camera path or inputs, same length.
3. **Record before.** Add `assets/FrameRecorder.cs` to the project (`label` = before), or use the Profiler. Prefer a development build on the target; say so when numbers come from the Editor. Record at least three runs and note how much they differ.
4. **Find the cost** (`references/finding-the-cost.md`): is it main thread, render thread or GPU? Open the worst frame. For places to look in code: `scripts/find_frame_costs.py Assets`. It gives candidates only.
5. **Change one thing**, the largest (`references/fixes.md`).
6. **Check the output did not change**: the same picture, counts or a hash of the generated data. A faster wrong result is a bug.
7. **Record after** and compare: `scripts/compare_runs.py before.csv after.csv`. A difference smaller than the spread between runs is no result: keep or revert, and say which.
8. **Repeat** from 4 until the target is met.
9. **Report** (`references/report.md`), including what did not help.

## Rules
- Never give a number that was not measured in this project. Never turn "should be faster" into a percentage.
- State machine, Unity version, Editor or build, resolution and run count with every number.
- Do not move code to Jobs or Burst, or add a pool, before a measurement points there.
- Ask before changing how something looks to gain speed.
