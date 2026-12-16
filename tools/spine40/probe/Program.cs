using System.Numerics;
using System.Text.Json;
using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using Spine;
class Loader : TextureLoader
{
    public void Load(AtlasPage page, string path)
    {
        var buf = File.ReadAllBytes(path);
        int width = System.Buffers.Binary.BinaryPrimitives.ReadInt32BigEndian(buf.AsSpan(16));
        int height = System.Buffers.Binary.BinaryPrimitives.ReadInt32BigEndian(buf.AsSpan(20));
        if (width != page.width || height != page.height) throw new Exception("Invalid atlas size");

    }
    public void Unload(object obj) { }
}

class Program
{
    static int W, H, A, B;
    const int S = 2;
    static float leftEdge, top;
    static byte[] tex;
    static int[] buf;
    static readonly int[] quad = { 0, 1, 2, 0, 2, 3 };
    static (float, float, float, float) Tint(RegionAttachment r) => (r.R, r.G, r.B, r.A);
    static int Mask(Slot sl, int tag, bool arm)
    {
        if (sl == null) throw new Exception("Unknown contact slot");
        if (sl.A < .5f || sl.Attachment == null) return 0;
        int overlap = 0;
        float[] pos, uv; int[] tri;
        if (sl.Attachment is MeshAttachment mesh) { pos = new float[mesh.WorldVerticesLength]; mesh.ComputeWorldVertices(sl, pos); tri = mesh.Triangles; uv = mesh.UVs; }
        else { var r = (RegionAttachment)sl.Attachment; pos = new float[8]; r.ComputeWorldVertices(sl.Bone, pos, 0); tri = quad; uv = r.UVs; }
        for (int k = 0; k < pos.Length; k += 2) { pos[k] = (pos[k] - leftEdge); pos[k + 1] = (top - pos[k + 1]); }
        for (int k = 0; k < tri.Length; k += 3)
        {
            int a = tri[k] * 2, b = tri[k + 1] * 2, c = tri[k + 2] * 2;
            float X = pos[a], Y = pos[a + 1], p = pos[b] - X, q = pos[b + 1] - Y, r = pos[c] - X, s = pos[c + 1] - Y;
            float det = p * s - r * q; if (Math.Abs(det) < .00001f) continue;
            int bottom = Math.Min(H, (int)Math.Ceiling(Math.Max(Y, Math.Max(Y + q, Y + s))));
            int right = Math.Min(W, (int)Math.Ceiling(Math.Max(X, Math.Max(X + p, X + r))));
            int left = Math.Max(0, (int)Math.Min(X, Math.Min(X + p, X + r)));
            for (int y = Math.Max(0, (int)Math.Min(Y, Math.Min(Y + q, Y + s))); y < bottom; y++)
                for (int x = left; x < right; x++)
                {
                    float dx = x + .50031f - X, dy = y + .50017f - Y, i = (s * dx - r * dy) / det, j = (p * dy - q * dx) / det;
                    if (i < 0 || j < 0 || i + j > 1) continue;
                    int u = (int)((uv[a] * (1 - i - j) + uv[b] * i + uv[c] * j) * A), v = (int)((uv[a + 1] * (1 - i - j) + uv[b + 1] * i + uv[c + 1] * j) * B);
                    if (u < 0 || v < 0 || u >= A || v >= B || tex[(u + v * A) * 4 + 3] < 128) continue;
                    if (!arm) buf[x + y * W] = tag;
                    else if (buf[x + y * W] == tag) { overlap++; buf[x + y * W] = 0; }
                }
        }
        return overlap;
    }
    static Vector2 At(Skeleton sk, string name, float dx, float dy)
    {
        var sl = sk.FindSlot(name);
        if (sl?.Attachment is not MeshAttachment m) throw new Exception("Expected a mesh in " + name);
        var p = new float[m.WorldVerticesLength]; m.ComputeWorldVertices(sl, p);
        var uv = m.RegionUVs; var t = m.Triangles;
        for (int k = 0; k < t.Length; k += 3)
        {
            int a = t[k] * 2, b = t[k + 1] * 2, c = t[k + 2] * 2;
            float i = uv[b] - uv[a], j = uv[c] - uv[a], u = uv[b + 1] - uv[a + 1], v = uv[c + 1] - uv[a + 1];
            float x = dx / m.Width - uv[a], y = dy / m.Height - uv[a + 1], z = i * v - u * j;
            if (Math.Abs(z) < 1e-12) continue;
            float f = (x * v - y * j) / z, g = (i * y - u * x) / z;
            if (f < -.00001 || g < -.00001 || f + g > 1.00001) continue;
            return new Vector2(p[a], p[a + 1]) * (1 - f - g) + new Vector2(p[b], p[b + 1]) * f + new Vector2(p[c], p[c + 1]) * g;
        }
        throw new Exception("sample outside mesh " + name);
    }

    static void Render(Skeleton sk, byte[] rgb, byte[] small)
    {
        foreach (var sl in sk.DrawOrder)
        {
            if (sl.A < .001f) continue;
            if (sl.Attachment == null) continue; float[] pos, uv; int[] tri;
            if (sl.Attachment is MeshAttachment mesh) { pos = new float[mesh.WorldVerticesLength]; mesh.ComputeWorldVertices(sl, pos); tri = mesh.Triangles; uv = mesh.UVs; }
            else { var r = (RegionAttachment)sl.Attachment; pos = new float[8]; r.ComputeWorldVertices(sl.Bone, pos, 0); tri = quad; uv = r.UVs; }
            for (int k = 0; k < pos.Length; k += 2) { pos[k] = (pos[k] - leftEdge) * S; pos[k + 1] = (top - pos[k + 1]) * S; }
            for (int k = 0; k < tri.Length; k += 3)
            {
                int a = tri[k] * 2, b = tri[k + 1] * 2, c = tri[k + 2] * 2;
                float X = pos[a], Y = pos[a + 1], p = pos[b] - X, q = pos[b + 1] - Y, r = pos[c] - X, s = pos[c + 1] - Y;
                float det = p * s - r * q; if (Math.Abs(det) < .00001f) continue;
                int bottom = Math.Min(H * S, (int)Math.Ceiling(Math.Max(Y, Math.Max(Y + q, Y + s))));
                int right = Math.Min(W * S, (int)Math.Ceiling(Math.Max(X, Math.Max(X + p, X + r))));
                int left = Math.Max(0, (int)Math.Min(X, Math.Min(X + p, X + r)));
                for (int y = Math.Max(0, (int)Math.Min(Y, Math.Min(Y + q, Y + s))); y < bottom; y++)
                    for (int x = left; x < right; x++)
                    {
                        float dx = x + .50031f - X, dy = y + .50017f - Y, i = (s * dx - r * dy) / det, j = (p * dy - q * dx) / det;
                        if (i < 0 || j < 0 || i + j > 1) continue;
                        float u = (uv[a] * (1 - i - j) + uv[b] * i + uv[c] * j) * A - .5f, v = (uv[a + 1] * (1 - i - j) + uv[b + 1] * i + uv[c + 1] * j) * B - .5f;
                        u = Math.Clamp(u, 0, A - 1.0005f); v = Math.Clamp(v, 0, B - 1.0005f);
                        int U = (int)u, V = (int)v, src = (U + V * A) * 4, dst = (x + y * W * S) * 3;
                        u -= U; v -= V;
                        var tint = sl.Attachment is MeshAttachment mm ? (mm.R, mm.G, mm.B, mm.A) : Tint((RegionAttachment)sl.Attachment);
                        float aa = (1 - u) * (1 - v) * sl.A, bb = u * (1 - v) * sl.A, cc = (1 - u) * v * sl.A, dd = u * v * sl.A;
                        float sample(int k) => aa * tex[k] + bb * tex[k + 4] + cc * tex[k + 4 * A] + dd * tex[k + 4 * A + 4];
                        float rem = 1 - sample(src + 3) * tint.Item4 / 255;
                        for (int l = 0; l < 3; l++) rgb[dst + l] = (byte)Math.Clamp(rgb[dst + l] * rem + sample(src + l) * tint.Item4 * (l == 0 ? sl.R * tint.Item1 : l == 1 ? sl.G * tint.Item2 : sl.B * tint.Item3) + .5f, 0, 255);
                    }
            }
        }
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) for (int j = 0; j < 3; j++)
                {
                    int k = (x * 2 + y * 4 * W) * 3 + j;
                    small[(x + y * W) * 3 + j] = (byte)((rgb[k] + rgb[k + 3] + rgb[k + 6 * W] + rgb[k + 6 * W + 3] + 2) / 4);
                }

    }
    static void Main(string[] args)
    {
        var path = args[0];
        using var reader = File.OpenText(path + ".atlas.txt");
        var atlas = new Atlas(reader, Path.GetDirectoryName(path), new Loader());
        A = atlas.Pages.Single().width; B = atlas.Pages.Single().height;
        var data = new SkeletonJson(atlas).ReadSkeletonData(File.OpenText(path + ".json"));
        if (!data.Version.StartsWith("4.0.")) throw new Exception("Expected 4.0");
        var sk = new Skeleton(data);
        W = (int)Math.Ceiling(data.Width); H = (int)Math.Ceiling(data.Height);
        leftEdge = data.X; top = data.Y + data.Height;
        if (W <= 0 || H <= 0 || (long)W * H > 16777216) throw new Exception("Invalid canvas bounds");
        buf = new int[W * H]; tex = File.ReadAllBytes(args[1]);
        if (tex.Length != A * B * 4) throw new Exception("Expected RGBA atlas");
        var config = JsonDocument.Parse(File.ReadAllText(args[2])).RootElement;
        var pairs = config.GetProperty("pairs").Deserialize<string[][]>();
        var markers = config.GetProperty("markers").EnumerateArray().ToArray();
        Vector2 Point(JsonElement e) => At(sk, e[0].GetString(), e[1].GetSingle(), e[2].GetSingle());
        int tag = 0;
        var output = new List<object>();
        foreach (var a in data.Animations)
        {
            int count = Math.Max(1, (int)Math.Ceiling(a.Duration * 120.0 - .0001));
            var min = pairs.Select(_ => int.MaxValue).ToArray();
            var max = new float[markers.Length];
            float[] first = null;
            float delta = 0;
            for (int n = 0; n <= count; n++)
            {
                float t = a.Duration * n / count;
                sk.SetToSetupPose(); a.Apply(sk, 0, t, false, null, 1, MixBlend.Setup, MixDirection.In); sk.UpdateWorldTransform();
                var pose = new List<float>();
                foreach (var slot in sk.DrawOrder)
                {
                    if (slot.Attachment == null) continue;
                    float[] v;
                    if (slot.Attachment is MeshAttachment m)
                    {
                        v = new float[m.WorldVerticesLength]; m.ComputeWorldVertices(slot, v);
                    }
                    else { v = new float[8]; ((RegionAttachment)slot.Attachment).ComputeWorldVertices(slot.Bone, v, 0); }
                    pose.AddRange(v); pose.Add(slot.A);
                }
                if (!pose.All(float.IsFinite)) throw new Exception(a.Name + " nonfinite at " + t);
                if (n == 0) first = pose.ToArray();
                if (n == count && config.GetProperty("loop").GetBoolean())
                {
                    delta = first.Zip(pose, (x, y) => Math.Abs(x - y)).DefaultIfEmpty(0).Max();
                    if (pose.Count != first.Length || delta > .001) throw new Exception(a.Name + " loop delta " + delta);
                }
                for (int i = 0; i < pairs.Length; i++)
                {
                    ++tag;
                    foreach (var slot in pairs[i].Skip(1)) Mask(sk.FindSlot(slot), tag, false);
                    int area = Mask(sk.FindSlot(pairs[i][0]), tag, true);
                    if (area == 0) throw new Exception(pairs[i][0] + " no overlap at " + t);
                    min[i] = Math.Min(min[i], area);
                }
                for (int i = 0; i < markers.Length; i++)
                {
                    var e = markers[i]; float d = Vector2.Distance(Point(e[0]), Point(e[1]));
                    if (!float.IsFinite(d) || d > e[2].GetSingle()) throw new Exception(e[0][0] + " marker delta " + d + " at " + t);
                    max[i] = Math.Max(max[i], d);
                }
            }
            output.Add(new { animation = a.Name, samples = count + 1, delta, minOverlap = min, maxMarkerDelta = max });
            if (args.Length < 5) continue;
            var bg = new byte[W * H * 3 * S * S];
            Array.Fill(bg, (byte)49);
            if (File.Exists(args[4]))
            {
                var rgba = File.ReadAllBytes(args[4]);
                for (int y = 0; y < H * S; y++) for (int x = 0; x < W * S; x++) for (int c = 0; c < 3; c++) bg[(x + y * W * S) * 3 + c] = rgba[(x / S + (y / S) * W) * 4 + c];
            }
            var rgb = new byte[bg.Length]; var small = new byte[W * H * 3];
            var start = new System.Diagnostics.ProcessStartInfo("ffmpeg") { UseShellExecute = false, RedirectStandardInput = true };
            foreach (var arg in new[] { "-loglevel", "error", "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", $"{W}x{H}", "-framerate", "60", "-i", "-", "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-crf", "15", "-preset", "fast", "-movflags", "+faststart", Path.Combine(args[3], $"preview-{output.Count - 1}.mp4") }) start.ArgumentList.Add(arg);
            using var ff = System.Diagnostics.Process.Start(start);
            using (var stream = ff.StandardInput.BaseStream)
            {
                for (int n = 0; n < Math.Max(1, (int)Math.Round(a.Duration * 60)); n++)
                {
                    sk.SetToSetupPose(); a.Apply(sk, 0, n / 60f, false, null, 1, MixBlend.Setup, MixDirection.In); sk.UpdateWorldTransform();
                    Array.Copy(bg, rgb, bg.Length); Render(sk, rgb, small); stream.Write(small);
                }
            }
            ff.WaitForExit(); if (ff.ExitCode != 0) throw new Exception("FFmpeg failed");
        }
        Console.WriteLine(JsonSerializer.Serialize(output));
    }
}
