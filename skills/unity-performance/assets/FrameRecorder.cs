// Records main thread time, GC allocation, draw calls and SetPass calls for a number of frames into a CSV file.
// Put it on any object and press Play (or run a development build). Do the same actions each time.
// Draw call counters exist in the Editor and in development builds only.
using System.Globalization;
using System.IO;
using System.Text;
using Unity.Profiling;
using UnityEngine;

public sealed class FrameRecorder : MonoBehaviour
{
    public string label = "before";
    public int frames = 600;
    public int skip = 120;            // frames let go by after Start, so that loading is not measured
    public bool startByItself = true; // false: call Begin() from your own code

    ProfilerRecorder time, gc, draws, setPass;
    StringBuilder rows;
    int waiting, left;

    void OnEnable()
    {
        time = ProfilerRecorder.StartNew(ProfilerCategory.Internal, "Main Thread");
        gc = ProfilerRecorder.StartNew(ProfilerCategory.Memory, "GC Allocated In Frame");
        draws = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Draw Calls Count");
        setPass = ProfilerRecorder.StartNew(ProfilerCategory.Render, "SetPass Calls Count");
        if (startByItself) Begin();
    }

    void OnDisable()
    {
        time.Dispose();
        gc.Dispose();
        draws.Dispose();
        setPass.Dispose();
    }

    public void Begin()
    {
        rows = new StringBuilder("frame,main_thread_ms,gc_bytes,draw_calls,setpass_calls\n", frames * 40);
        waiting = skip;
        left = frames;
    }

    void Update()
    {
        if (left <= 0) return;
        if (waiting > 0) { waiting--; return; }
        // the recorder's own text is allocated once in Begin(); appending numbers may still allocate a little
        var c = CultureInfo.InvariantCulture;
        rows.Append((frames - left).ToString(c)).Append(',')
            .Append((time.LastValue / 1e6).ToString("F3", c)).Append(',')
            .Append(gc.LastValue.ToString(c)).Append(',')
            .Append(draws.LastValue.ToString(c)).Append(',')
            .Append(setPass.LastValue.ToString(c)).Append('\n');
        if (--left > 0) return;
        var path = Path.Combine(Application.persistentDataPath, "frames-" + label + ".csv");
        File.WriteAllText(path, rows.ToString());
        Debug.Log("Frame recording written to " + path);
    }
}
