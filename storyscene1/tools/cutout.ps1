param(
    [Parameter(Mandatory=$true)][string]$InputPath,
    [Parameter(Mandatory=$true)][string]$OutputPath,
    [ValidateSet("green","magenta","auto")][string]$KeyMode = "auto",
    [int]$HardTol = 72,
    [int]$SoftTol = 115,
    [int]$HoleTol = 42,
    [int]$ChromaMin = 55
)

Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class ChromaCutout
{
    public static void Process(string inputPath, string outputPath, string keyMode, int hardTol, int softTol, int holeTol, int chromaMin)
    {
        using (Bitmap src = new Bitmap(inputPath))
        using (Bitmap bmp = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb))
        {
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.DrawImage(src, 0, 0, src.Width, src.Height);
            }

            int w = bmp.Width;
            int h = bmp.Height;
            Rectangle rect = new Rectangle(0, 0, w, h);
            BitmapData data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            int stride = data.Stride;
            byte[] buf = new byte[stride * h];
            Marshal.Copy(data.Scan0, buf, 0, buf.Length);

            // Sample average background color from border pixels
            long sumR = 0, sumG = 0, sumB = 0, cnt = 0;
            int stepX = Math.Max(1, w / 40);
            int stepY = Math.Max(1, h / 40);
            for (int x = 0; x < w; x += stepX)
            {
                AddSample(buf, stride, x, 0, ref sumR, ref sumG, ref sumB, ref cnt);
                AddSample(buf, stride, x, h - 1, ref sumR, ref sumG, ref sumB, ref cnt);
            }
            for (int y = 0; y < h; y += stepY)
            {
                AddSample(buf, stride, 0, y, ref sumR, ref sumG, ref sumB, ref cnt);
                AddSample(buf, stride, w - 1, y, ref sumR, ref sumG, ref sumB, ref cnt);
            }
            int keyR = (int)(sumR / Math.Max(1, cnt));
            int keyG = (int)(sumG / Math.Max(1, cnt));
            int keyB = (int)(sumB / Math.Max(1, cnt));

            bool isGreen = (keyMode == "green") || (keyMode == "auto" && keyG > keyR + 40 && keyG > keyB + 40);
            bool isMagenta = (keyMode == "magenta") || (keyMode == "auto" && !isGreen && keyR > keyG + 40 && keyB > keyG + 40);

            byte[] bgMask = new byte[w * h]; // 1 = exterior/hole background
            Queue<int> q = new Queue<int>(w * 4);

            // Seed BFS from entire outer border
            for (int x = 0; x < w; x++)
            {
                TryEnqueue(x, 0, w, h, stride, buf, bgMask, q, keyR, keyG, keyB, hardTol, isGreen, isMagenta, chromaMin);
                TryEnqueue(x, h - 1, w, h, stride, buf, bgMask, q, keyR, keyG, keyB, hardTol, isGreen, isMagenta, chromaMin);
            }
            for (int y = 1; y < h - 1; y++)
            {
                TryEnqueue(0, y, w, h, stride, buf, bgMask, q, keyR, keyG, keyB, hardTol, isGreen, isMagenta, chromaMin);
                TryEnqueue(w - 1, y, w, h, stride, buf, bgMask, q, keyR, keyG, keyB, hardTol, isGreen, isMagenta, chromaMin);
            }

            int[] dx = { -1, 1, 0, 0 };
            int[] dy = { 0, 0, -1, 1 };

            while (q.Count > 0)
            {
                int idx = q.Dequeue();
                int x = idx % w;
                int y = idx / w;
                for (int d = 0; d < 4; d++)
                {
                    int nx = x + dx[d];
                    int ny = y + dy[d];
                    if (nx >= 0 && nx < w && ny >= 0 && ny < h)
                    {
                        TryEnqueue(nx, ny, w, h, stride, buf, bgMask, q, keyR, keyG, keyB, hardTol, isGreen, isMagenta, chromaMin);
                    }
                }
            }

            // Also punch interior pure key-color holes (e.g., gaps between wings/legs/arms)
            if (isGreen || isMagenta)
            {
                for (int y = 0; y < h; y++)
                {
                    int row = y * stride;
                    for (int x = 0; x < w; x++)
                    {
                        int p = y * w + x;
                        if (bgMask[p] == 1) continue;
                        int off = row + x * 4;
                        int b = buf[off], g = buf[off + 1], r = buf[off + 2];
                        int dist = ColorDist(r, g, b, keyR, keyG, keyB);
                        int chroma = isGreen ? (g - Math.Max(r, b)) : (Math.Min(r, b) - g);
                        if (dist <= holeTol && chroma >= chromaMin)
                        {
                            bgMask[p] = 1;
                            q.Enqueue(p);
                        }
                    }
                }
                while (q.Count > 0)
                {
                    int idx = q.Dequeue();
                    int x = idx % w;
                    int y = idx / w;
                    for (int d = 0; d < 4; d++)
                    {
                        int nx = x + dx[d];
                        int ny = y + dy[d];
                        if (nx >= 0 && nx < w && ny >= 0 && ny < h)
                        {
                            TryEnqueue(nx, ny, w, h, stride, buf, bgMask, q, keyR, keyG, keyB, hardTol, isGreen, isMagenta, chromaMin);
                        }
                    }
                }
            }

            // Apply transparency to background mask
            for (int y = 0; y < h; y++)
            {
                int row = y * stride;
                for (int x = 0; x < w; x++)
                {
                    if (bgMask[y * w + x] == 1)
                    {
                        int off = row + x * 4;
                        buf[off] = 0;
                        buf[off + 1] = 0;
                        buf[off + 2] = 0;
                        buf[off + 3] = 0;
                    }
                }
            }

            // Soft edge feathering + chroma despill within 2px of background
            for (int pass = 0; pass < 2; pass++)
            {
                byte[] alphaSnapshot = new byte[w * h];
                for (int y = 0; y < h; y++)
                    for (int x = 0; x < w; x++)
                        alphaSnapshot[y * w + x] = buf[y * stride + x * 4 + 3];

                for (int y = 1; y < h - 1; y++)
                {
                    int row = y * stride;
                    for (int x = 1; x < w - 1; x++)
                    {
                        int p = y * w + x;
                        if (alphaSnapshot[p] == 0) continue;

                        bool nearBg = alphaSnapshot[p - 1] < 128 || alphaSnapshot[p + 1] < 128 ||
                                      alphaSnapshot[p - w] < 128 || alphaSnapshot[p + w] < 128 ||
                                      alphaSnapshot[p - w - 1] < 128 || alphaSnapshot[p - w + 1] < 128 ||
                                      alphaSnapshot[p + w - 1] < 128 || alphaSnapshot[p + w + 1] < 128;
                        if (!nearBg) continue;

                        int off = row + x * 4;
                        int b = buf[off], g = buf[off + 1], r = buf[off + 2], a = buf[off + 3];
                        int dist = ColorDist(r, g, b, keyR, keyG, keyB);
                        int chroma = isGreen ? (g - Math.Max(r, b)) : (isMagenta ? (Math.Min(r, b) - g) : 0);

                        if (dist < softTol && chroma > 18)
                        {
                            float t = Math.Max(0f, Math.Min(1f, (float)(dist - hardTol * 0.65f) / Math.Max(1f, (softTol - hardTol * 0.65f))));
                            int newA = (int)(a * t);
                            if (newA < 18) newA = 0;
                            buf[off + 3] = (byte)newA;
                        }

                        // Despill fringe color
                        if (buf[off + 3] > 0)
                        {
                            if (isGreen && g > Math.Max(r, b))
                            {
                                int limit = Math.Max(r, b);
                                buf[off + 1] = (byte)Math.Min(g, (limit + (g - limit) / 5));
                            }
                            else if (isMagenta && Math.Min(r, b) > g + 15)
                            {
                                int excess = Math.Min(r, b) - g;
                                buf[off + 2] = (byte)Math.Max(0, r - (excess * 2) / 3);
                                buf[off] = (byte)Math.Max(0, b - (excess * 2) / 3);
                            }
                        }
                    }
                }
            }

            // Compute tight bounding box of non-transparent pixels
            int minX = w, minY = h, maxX = -1, maxY = -1;
            for (int y = 0; y < h; y++)
            {
                int row = y * stride;
                for (int x = 0; x < w; x++)
                {
                    if (buf[row + x * 4 + 3] > 16)
                    {
                        if (x < minX) minX = x;
                        if (y < minY) minY = y;
                        if (x > maxX) maxX = x;
                        if (y > maxY) maxY = y;
                    }
                }
            }

            Marshal.Copy(buf, 0, data.Scan0, buf.Length);
            bmp.UnlockBits(data);

            if (maxX > minX && maxY > minY)
            {
                int pad = 12;
                int cx = Math.Max(0, minX - pad);
                int cy = Math.Max(0, minY - pad);
                int cw = Math.Min(w - cx, (maxX - minX + 1) + pad * 2);
                int ch = Math.Min(h - cy, (maxY - minY + 1) + pad * 2);
                using (Bitmap cropped = new Bitmap(cw, ch, PixelFormat.Format32bppArgb))
                {
                    using (Graphics cg = Graphics.FromImage(cropped))
                    {
                        cg.DrawImage(bmp, new Rectangle(0, 0, cw, ch), new Rectangle(cx, cy, cw, ch), GraphicsUnit.Pixel);
                    }
                    cropped.Save(outputPath, ImageFormat.Png);
                }
            }
            else
            {
                bmp.Save(outputPath, ImageFormat.Png);
            }
        }
    }

    private static void AddSample(byte[] buf, int stride, int x, int y, ref long r, ref long g, ref long b, ref long cnt)
    {
        int off = y * stride + x * 4;
        b += buf[off];
        g += buf[off + 1];
        r += buf[off + 2];
        cnt++;
    }

    private static int ColorDist(int r1, int g1, int b1, int r2, int g2, int b2)
    {
        int dr = r1 - r2;
        int dg = g1 - g2;
        int db = b1 - b2;
        return (int)Math.Sqrt(dr * dr + dg * dg + db * db);
    }

    private static void TryEnqueue(int x, int y, int w, int h, int stride, byte[] buf, byte[] bgMask, Queue<int> q,
        int keyR, int keyG, int keyB, int hardTol, bool isGreen, bool isMagenta, int chromaMin)
    {
        int p = y * w + x;
        if (bgMask[p] == 1) return;
        int off = y * stride + x * 4;
        int b = buf[off], g = buf[off + 1], r = buf[off + 2];
        int dist = ColorDist(r, g, b, keyR, keyG, keyB);
        bool match = dist <= hardTol;
        if (!match && isGreen && g > Math.Max(r, b) + chromaMin && dist <= hardTol + 45) match = true;
        if (!match && isMagenta && Math.Min(r, b) > g + chromaMin && dist <= hardTol + 45) match = true;
        if (match)
        {
            bgMask[p] = 1;
            q.Enqueue(p);
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[ChromaCutout]::Process($InputPath, $OutputPath, $KeyMode, $HardTol, $SoftTol, $HoleTol, $ChromaMin)
Write-Output "Cutout saved: $OutputPath"
