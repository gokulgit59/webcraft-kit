# unity-performance

A skill for making a Unity project faster by measuring: profile first, change one thing, check the output is unchanged, and report before and after. It brings a frame recorder ([`assets/FrameRecorder.cs`](assets/FrameRecorder.cs)), a script that compares two recordings and a text scan for per-frame costs.

## When to use it
Stutter, low frame rate, garbage collection spikes, many draw calls, a large build. It does not make anything faster by itself.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/unity-performance ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install unity-performance@webcraft-kit
```

## Example
The scan run on my [procedural-generation-unity](https://github.com/gokulgit59/procedural-generation-unity) project (paths shortened):

```text
TerrainGenerators.cs:45  lookup  (from Update)
TerrainGenerators.cs:64  allocates-array  (from Update > TerrainGenerate > GenerateHeights)
2 place(s) in 1 file(s)
```

Line 64 is the new height array that the project's README names as its per-frame allocation.

## Tested
By the AI agent that packaged the skill, without Unity: the scan found each planted fault in a small script and nothing in its repaired copy, and was run on four of my repositories; the comparison script was checked on made-up recordings; `FrameRecorder.cs` was compiled against stand-in Unity types only. The numbers in `references/report.md` are copied from the READMEs, not measured again.

## Limits
- `FrameRecorder.cs` has not run in Unity. It allocates a little itself while it records (it turns numbers into text), so compare two recordings made the same way, and take exact allocation from the Profiler.
- The scan reads text: no types, no other files, no coroutines or events. In the voxel project, where generation runs in coroutines, it finds nothing.
- Nothing here measures the GPU.

## Credits
Written for this repository (MIT). Measurements quoted from Gokul Senthil's own repositories.
