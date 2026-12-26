Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class VariantCompositor
{
    // Composites an aligned facial/head region from an AI-generated JPG onto the exact original transparent PNG.
    // cx, cy, rx, ry are normalized (0..1) center & radii of the soft-feathered ellipse mask.
    // Optional second ellipse (cx2, cy2, rx2, ry2) for forehead emotes like anger veins or sweatdrops.
    public static void FaceSwapComposite(
        string basePngPath, string variantJpgPath, string outPngPath,
        float cx, float cy, float rx, float ry,
        float cx2 = 0f, float cy2 = 0f, float rx2 = 0f, float ry2 = 0f,
        bool isGreenKey = false)
    {
        using (Bitmap baseSrc = new Bitmap(basePngPath))
        using (Bitmap varSrc = new Bitmap(variantJpgPath))
        using (Bitmap baseBmp = new Bitmap(baseSrc.Width, baseSrc.Height, PixelFormat.Format32bppArgb))
        using (Bitmap varResized = new Bitmap(baseSrc.Width, baseSrc.Height, PixelFormat.Format32bppArgb))
        {
            using (Graphics g = Graphics.FromImage(baseBmp))
            {
                g.DrawImage(baseSrc, 0, 0, baseSrc.Width, baseSrc.Height);
            }
            using (Graphics g = Graphics.FromImage(varResized))
            {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.DrawImage(varSrc, 0, 0, baseSrc.Width, baseSrc.Height);
            }

            int w = baseBmp.Width;
            int h = baseBmp.Height;
            Rectangle rect = new Rectangle(0, 0, w, h);

            BitmapData bdBase = baseBmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            BitmapData bdVar = varResized.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);

            byte[] bBuf = new byte[bdBase.Stride * h];
            byte[] vBuf = new byte[bdVar.Stride * h];
            Marshal.Copy(bdBase.Scan0, bBuf, 0, bBuf.Length);
            Marshal.Copy(bdVar.Scan0, vBuf, 0, vBuf.Length);

            for (int y = 0; y < h; y++)
            {
                float ny = (float)y / h;
                int rowB = y * bdBase.Stride;
                int rowV = y * bdVar.Stride;
                for (int x = 0; x < w; x++)
                {
                    float nx = (float)x / w;
                    float dx = (nx - cx) / rx;
                    float dy = (ny - cy) / ry;
                    float d1 = (float)Math.Sqrt(dx * dx + dy * dy);
                    float w1 = SmoothMask(d1, 0.72f, 1.0f);

                    float w2 = 0f;
                    if (rx2 > 0f && ry2 > 0f)
                    {
                        float dx2 = (nx - cx2) / rx2;
                        float dy2 = (ny - cy2) / ry2;
                        float d2 = (float)Math.Sqrt(dx2 * dx2 + dy2 * dy2);
                        w2 = SmoothMask(d2, 0.65f, 1.0f);
                    }

                    float blend = Math.Max(w1, w2);
                    if (blend <= 0.001f) continue;

                    int offB = rowB + x * 4;
                    int offV = rowV + x * 4;

                    int baseA = bBuf[offB + 3];
                    int vr = vBuf[offV + 2], vg = vBuf[offV + 1], vb = vBuf[offV];

                    // Skip chroma key pixels so we never paint green/magenta outside the silhouette
                    if (isGreenKey && vg > Math.Max(vr, vb) + 22 && vg > 110) continue;
                    if (!isGreenKey && Math.Min(vr, vb) > vg + 40 && vr > 120 && vb > 120) continue;

                    // Only replace where base sprite has opacity (or emote mark inside second ellipse if non-key)
                    if (baseA < 20 && w2 <= 0.2f) continue;

                    if (baseA < 20 && w2 > 0.2f)
                    {
                        // Forehead emote sticking slightly past outline
                        bBuf[offB] = (byte)vb;
                        bBuf[offB + 1] = (byte)vg;
                        bBuf[offB + 2] = (byte)vr;
                        bBuf[offB + 3] = (byte)(255 * w2);
                    }
                    else
                    {
                        bBuf[offB] = (byte)(bBuf[offB] * (1f - blend) + vb * blend);
                        bBuf[offB + 1] = (byte)(bBuf[offB + 1] * (1f - blend) + vg * blend);
                        bBuf[offB + 2] = (byte)(bBuf[offB + 2] * (1f - blend) + vr * blend);
                    }
                }
            }

            Marshal.Copy(bBuf, 0, bdBase.Scan0, bBuf.Length);
            baseBmp.UnlockBits(bdBase);
            varResized.UnlockBits(bdVar);

            baseBmp.Save(outPngPath, ImageFormat.Png);
        }
    }

    // Specialized magenta chroma cutout for fudie_letter (whose arms changed pose to hold the Christmas letter),
    // preserving exact 1258x1000 framing so swapping to/from fudie base has ZERO position shift!
    public static void CutoutToBaseFrame(string basePngPath, string variantJpgPath, string outPngPath)
    {
        using (Bitmap baseSrc = new Bitmap(basePngPath))
        using (Bitmap varSrc = new Bitmap(variantJpgPath))
        using (Bitmap bmp = new Bitmap(baseSrc.Width, baseSrc.Height, PixelFormat.Format32bppArgb))
        {
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.DrawImage(varSrc, 0, 0, baseSrc.Width, baseSrc.Height);
            }

            int w = bmp.Width;
            int h = bmp.Height;
            Rectangle rect = new Rectangle(0, 0, w, h);
            BitmapData data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            int stride = data.Stride;
            byte[] buf = new byte[stride * h];
            Marshal.Copy(data.Scan0, buf, 0, buf.Length);

            int keyR = 255, keyG = 0, keyB = 255;
            byte[] bg = new byte[w * h];
            Queue<int> q = new Queue<int>(w * 4);

            Action<int, int> enqueue = (x, y) => {
                int p = y * w + x;
                if (bg[p] == 1) return;
                int off = y * stride + x * 4;
                int b = buf[off], g = buf[off + 1], r = buf[off + 2];
                int dr = r - keyR, dg = g - keyG, db = b - keyB;
                int dist = (int)Math.Sqrt(dr * dr + dg * dg + db * db);
                int chroma = Math.Min(r, b) - g;
                if (dist <= 90 || (chroma > 65 && dist <= 135))
                {
                    bg[p] = 1;
                    q.Enqueue(p);
                }
            };

            for (int x = 0; x < w; x++) { enqueue(x, 0); enqueue(x, h - 1); }
            for (int y = 0; y < h; y++) { enqueue(0, y); enqueue(w - 1, y); }

            int[] dx = { -1, 1, 0, 0 };
            int[] dy = { 0, 0, -1, 1 };
            while (q.Count > 0)
            {
                int idx = q.Dequeue();
                int x = idx % w, y = idx / w;
                for (int d = 0; d < 4; d++)
                {
                    int nx = x + dx[d], ny = y + dy[d];
                    if (nx >= 0 && nx < w && ny >= 0 && ny < h) enqueue(nx, ny);
                }
            }

            for (int y = 0; y < h; y++)
            {
                int row = y * stride;
                for (int x = 0; x < w; x++)
                {
                    if (bg[y * w + x] == 1)
                    {
                        int off = row + x * 4;
                        buf[off] = 0; buf[off + 1] = 0; buf[off + 2] = 0; buf[off + 3] = 0;
                    }
                }
            }

            // Anti-alias & despill 2px fringe
            for (int pass = 0; pass < 2; pass++)
            {
                byte[] snap = new byte[w * h];
                for (int y = 0; y < h; y++)
                    for (int x = 0; x < w; x++)
                        snap[y * w + x] = buf[y * stride + x * 4 + 3];

                for (int y = 1; y < h - 1; y++)
                {
                    int row = y * stride;
                    for (int x = 1; x < w - 1; x++)
                    {
                        int p = y * w + x;
                        if (snap[p] == 0) continue;
                        if (snap[p - 1] >= 128 && snap[p + 1] >= 128 && snap[p - w] >= 128 && snap[p + w] >= 128) continue;

                        int off = row + x * 4;
                        int b = buf[off], g = buf[off + 1], r = buf[off + 2], a = buf[off + 3];
                        int chroma = Math.Min(r, b) - g;
                        if (chroma > 22)
                        {
                            float t = Math.Max(0f, Math.Min(1f, 1f - (chroma - 22f) / 75f));
                            buf[off + 3] = (byte)(a * t);
                            int excess = chroma;
                            buf[off + 2] = (byte)Math.Max(0, r - (excess * 3) / 4);
                            buf[off] = (byte)Math.Max(0, b - (excess * 3) / 4);
                        }
                    }
                }
            }

            Marshal.Copy(buf, 0, data.Scan0, buf.Length);
            bmp.UnlockBits(data);
            bmp.Save(outPngPath, ImageFormat.Png);
        }
    }

    private static float SmoothMask(float d, float inner, float outer)
    {
        if (d <= inner) return 1f;
        if (d >= outer) return 0f;
        float t = (d - inner) / (outer - inner);
        return 1f - (t * t * (3f - 2f * t));
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$brain = "C:\Users\13596\.gemini\antigravity\brain\23afa169-d004-4f1d-9117-b63527c54170"
$chars = "d:\Works\crct\storyscene1\assets\characters"

# 1. 浮蝶 variants (base: 1258x1000, face centered around x=0.375, y=0.475)
[VariantCompositor]::CutoutToBaseFrame("$chars\浮蝶.png", "$brain\fudie_letter_1798277855924.jpg", "$chars\浮蝶_letter.png")
[VariantCompositor]::FaceSwapComposite("$chars\浮蝶.png", "$brain\fudie_shocked_1798277857087.jpg", "$chars\浮蝶_shocked.png", 0.375, 0.485, 0.115, 0.105, 0.455, 0.355, 0.045, 0.065, $false)
[VariantCompositor]::FaceSwapComposite("$chars\浮蝶.png", "$brain\fudie_excited_1798277853719.jpg", "$chars\浮蝶_excited.png", 0.375, 0.485, 0.115, 0.105, 0, 0, 0, 0, $false)

# 2. 幻蝶 variants (base: 1372x800, face centered around x=0.500, y=0.405)
[VariantCompositor]::FaceSwapComposite("$chars\幻蝶.png", "$brain\huandie_smug_1798277865488.jpg", "$chars\幻蝶_smug.png", 0.500, 0.405, 0.068, 0.088, 0, 0, 0, 0, $true)
[VariantCompositor]::FaceSwapComposite("$chars\幻蝶.png", "$brain\huandie_angry_1798277869694.jpg", "$chars\幻蝶_angry.png", 0.500, 0.405, 0.070, 0.090, 0.540, 0.315, 0.036, 0.055, $true)
[VariantCompositor]::FaceSwapComposite("$chars\幻蝶.png", "$brain\shocked_1798277868823.jpg", "$chars\幻蝶_shocked.png", 0.500, 0.405, 0.072, 0.095, 0.535, 0.335, 0.030, 0.050, $true)
[VariantCompositor]::FaceSwapComposite("$chars\幻蝶.png", "$brain\huandie_pout_1798277874461.jpg", "$chars\幻蝶_pout.png", 0.500, 0.405, 0.068, 0.088, 0, 0, 0, 0, $true)

Write-Output "All 7 Fudie & Huandie transparent variants composited!"
