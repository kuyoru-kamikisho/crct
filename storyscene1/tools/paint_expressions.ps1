Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

public static class AnimeExprPainter
{
    private static Bitmap Load32(string path)
    {
        using (Bitmap src = new Bitmap(path))
        {
            Bitmap bmp = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.DrawImage(src, 0, 0, src.Width, src.Height);
            }
            return bmp;
        }
    }

    private static Graphics PrepG(Bitmap bmp)
    {
        Graphics g = Graphics.FromImage(bmp);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        return g;
    }

    // Soft anime radial blush oval with optional cute diagonal hatch lines
    private static void DrawBlush(Graphics g, float cx, float cy, float rx, float ry, int alpha = 155, bool hatches = true)
    {
        using (GraphicsPath gp = new GraphicsPath())
        {
            gp.AddEllipse(cx - rx, cy - ry, rx * 2, ry * 2);
            using (PathGradientBrush pgb = new PathGradientBrush(gp))
            {
                pgb.CenterColor = Color.FromArgb(alpha, 255, 118, 138);
                pgb.SurroundColors = new Color[] { Color.FromArgb(0, 255, 135, 155) };
                g.FillEllipse(pgb, cx - rx, cy - ry, rx * 2, ry * 2);
            }
        }
        if (hatches)
        {
            using (Pen pen = new Pen(Color.FromArgb(Math.Min(210, alpha + 30), 245, 92, 118), Math.Max(2f, rx * 0.085f)))
            {
                pen.StartCap = LineCap.Round;
                pen.EndCap = LineCap.Round;
                for (int i = -1; i <= 1; i++)
                {
                    float ox = cx + i * (rx * 0.34f);
                    g.DrawLine(pen, ox - rx * 0.14f, cy + ry * 0.28f, ox + rx * 0.14f, cy - ry * 0.28f);
                }
            }
        }
    }

    // Crisp 4-point anime starlight sparkle (inside eyes or floating)
    private static void DrawStar(Graphics g, float cx, float cy, float r, Color fill, Color glowColor)
    {
        using (GraphicsPath glow = new GraphicsPath())
        {
            glow.AddEllipse(cx - r * 1.4f, cy - r * 1.4f, r * 2.8f, r * 2.8f);
            using (PathGradientBrush pgb = new PathGradientBrush(glow))
            {
                pgb.CenterColor = Color.FromArgb(150, glowColor);
                pgb.SurroundColors = new Color[] { Color.FromArgb(0, glowColor) };
                g.FillEllipse(pgb, cx - r * 1.4f, cy - r * 1.4f, r * 2.8f, r * 2.8f);
            }
        }
        float inner = r * 0.26f;
        PointF[] pts = {
            new PointF(cx, cy - r), new PointF(cx + inner, cy - inner),
            new PointF(cx + r, cy), new PointF(cx + inner, cy + inner),
            new PointF(cx, cy + r), new PointF(cx - inner, cy + inner),
            new PointF(cx - r, cy), new PointF(cx - inner, cy - inner)
        };
        using (SolidBrush br = new SolidBrush(fill))
        {
            g.FillPolygon(br, pts);
        }
    }

    // Cel-shaded anime sweatdrop
    private static void DrawSweatdrop(Graphics g, float x, float y, float size)
    {
        using (GraphicsPath gp = new GraphicsPath())
        {
            gp.AddBezier(x, y - size, x + size * 0.68f, y + size * 0.05f, x + size * 0.62f, y + size * 0.85f, x, y + size * 0.85f);
            gp.AddBezier(x, y + size * 0.85f, x - size * 0.62f, y + size * 0.85f, x - size * 0.68f, y + size * 0.05f, x, y - size);
            using (LinearGradientBrush br = new LinearGradientBrush(
                new PointF(x, y - size), new PointF(x, y + size),
                Color.FromArgb(245, 224, 248, 255), Color.FromArgb(245, 118, 206, 255)))
            {
                g.FillPath(br, gp);
            }
            using (Pen pen = new Pen(Color.FromArgb(230, 56, 118, 178), Math.Max(2.2f, size * 0.09f)))
            {
                g.DrawPath(pen, gp);
            }
            using (SolidBrush hi = new SolidBrush(Color.FromArgb(230, 255, 255, 255)))
            {
                g.FillEllipse(hi, x - size * 0.25f, y + size * 0.08f, size * 0.22f, size * 0.36f);
            }
        }
    }

    // Shimmering glossy tear crescent + tiny falling tear pearl
    private static void DrawTearyRim(Graphics g, float cx, float cy, float rx, float ry, float dropOffsetX, float dropOffsetY)
    {
        using (GraphicsPath gp = new GraphicsPath())
        {
            gp.AddArc(cx - rx, cy - ry, rx * 2, ry * 2, 18, 144);
            using (Pen pen = new Pen(Color.FromArgb(235, 215, 246, 255), Math.Max(5f, ry * 0.22f)))
            {
                pen.StartCap = LineCap.Round;
                pen.EndCap = LineCap.Round;
                g.DrawPath(pen, gp);
            }
        }
        using (SolidBrush br = new SolidBrush(Color.FromArgb(245, 255, 255, 255)))
        {
            g.FillEllipse(br, cx - rx * 0.55f, cy + ry * 0.55f, rx * 0.42f, ry * 0.28f);
            g.FillEllipse(br, cx + rx * 0.15f, cy + ry * 0.62f, rx * 0.28f, ry * 0.22f);
        }
        // Small translucent tear droplet at corner
        float tx = cx + dropOffsetX, ty = cy + dropOffsetY, ts = ry * 0.34f;
        using (SolidBrush td = new SolidBrush(Color.FromArgb(225, 185, 238, 255)))
        using (Pen tp = new Pen(Color.FromArgb(200, 105, 175, 235), 2f))
        {
            g.FillEllipse(td, tx - ts * 0.5f, ty - ts * 0.5f, ts, ts * 1.15f);
            g.DrawEllipse(tp, tx - ts * 0.5f, ty - ts * 0.5f, ts, ts * 1.15f);
        }
    }

    // Cute floating anime heart
    private static void DrawHeart(Graphics g, float cx, float cy, float size, Color color)
    {
        using (GraphicsPath gp = new GraphicsPath())
        {
            gp.AddBezier(cx, cy + size * 0.6f, cx - size * 1.1f, cy - size * 0.1f, cx - size * 0.6f, cy - size * 0.95f, cx, cy - size * 0.35f);
            gp.AddBezier(cx, cy - size * 0.35f, cx + size * 0.6f, cy - size * 0.95f, cx + size * 1.1f, cy - size * 0.1f, cx, cy + size * 0.6f);
            using (SolidBrush br = new SolidBrush(color)) g.FillPath(br, gp);
            using (Pen p = new Pen(Color.FromArgb(220, 255, 255, 255), Math.Max(1.8f, size * 0.1f))) g.DrawPath(p, gp);
        }
    }

    // Sample average skin color around a point for seamless eyelid/smile cover
    private static Color SampleAvg(Bitmap bmp, int cx, int cy, int r)
    {
        long sr = 0, sg = 0, sb = 0, c = 0;
        for (int y = Math.Max(0, cy - r); y <= Math.Min(bmp.Height - 1, cy + r); y++)
            for (int x = Math.Max(0, cx - r); x <= Math.Min(bmp.Width - 1, cx + r); x++)
            {
                Color p = bmp.GetPixel(x, y);
                if (p.A > 200) { sr += p.R; sg += p.G; sb += p.B; c++; }
            }
        if (c == 0) return Color.White;
        return Color.FromArgb(255, (int)(sr / c), (int)(sg / c), (int)(sb / c));
    }

    public static void BuildAll(string dir)
    {
        // ==================== 1. 木兜兜 (869x800) ====================
        // panting
        using (Bitmap bmp = Load32(dir + @"\木兜兜.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 435, 648, 42, 22, 130, true);
            DrawBlush(g, 686, 624, 38, 20, 130, true);
            DrawSweatdrop(g, 468, 456, 30);
            DrawSweatdrop(g, 646, 468, 20);
            // Cute puff breath lines near mouth
            using (Pen puff = new Pen(Color.FromArgb(220, 255, 255, 255), 5f))
            {
                puff.StartCap = LineCap.Round; puff.EndCap = LineCap.Round;
                g.DrawArc(puff, 625, 668, 34, 24, -30, 170);
                g.DrawArc(puff, 648, 678, 24, 18, -20, 160);
            }
            bmp.Save(dir + @"\木兜兜_panting.png", ImageFormat.Png);
        }
        // teary_blush
        using (Bitmap bmp = Load32(dir + @"\木兜兜.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 430, 650, 52, 27, 175, true);
            DrawBlush(g, 692, 626, 44, 24, 175, true);
            DrawTearyRim(g, 495, 594, 42, 46, -30, 34);
            DrawTearyRim(g, 662, 568, 32, 40, 22, 30);
            DrawStar(g, 482, 578, 17, Color.White, Color.FromArgb(255, 230, 180, 255));
            DrawStar(g, 654, 554, 14, Color.White, Color.FromArgb(255, 230, 180, 255));
            DrawStar(g, 360, 440, 20, Color.FromArgb(255, 255, 248, 188), Color.Gold);
            DrawStar(g, 760, 420, 16, Color.FromArgb(255, 255, 248, 188), Color.Gold);
            bmp.Save(dir + @"\木兜兜_teary_blush.png", ImageFormat.Png);
        }

        // ==================== 2. 影蝠 (894x800) ====================
        // drool (daydreaming blush + dreamy heart eyes + cute glistening drool!)
        using (Bitmap bmp = Load32(dir + @"\影蝠.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 294, 434, 30, 16, 210, true);
            DrawBlush(g, 386, 432, 30, 16, 210, true);
            // Dreamy rosy love-struck glints inside her yellow eyes (without touching bangs!)
            DrawHeart(g, 306, 412, 8.5f, Color.FromArgb(230, 255, 118, 152));
            DrawHeart(g, 375, 412, 8.5f, Color.FromArgb(230, 255, 118, 152));
            // Cute dreamy happy open smile + glistening drool droplet right at mouth corner
            using (SolidBrush mouth = new SolidBrush(Color.FromArgb(245, 228, 108, 128)))
            using (Pen mp = new Pen(Color.FromArgb(225, 110, 48, 56), 2.4f))
            {
                g.FillPie(mouth, 331, 437, 20, 14, 0, 180);
                g.DrawArc(mp, 331, 437, 20, 14, 0, 180);
            }
            // Translucent sparkling drool drop at corner of mouth
            DrawSweatdrop(g, 354, 456, 9.5f);
            DrawHeart(g, 438, 348, 18, Color.FromArgb(235, 255, 115, 150));
            DrawHeart(g, 468, 320, 12, Color.FromArgb(215, 255, 155, 180));
            bmp.Save(dir + @"\影蝠_drool.png", ImageFormat.Png);
        }
        // shy_happy (devoted starry golden eyes + bright shy blush + sweet smile)
        using (Bitmap bmp = Load32(dir + @"\影蝠.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 294, 434, 30, 16, 200, true);
            DrawBlush(g, 386, 432, 30, 16, 200, true);
            DrawStar(g, 306, 408, 11, Color.White, Color.FromArgb(255, 255, 235, 130));
            DrawStar(g, 376, 408, 11, Color.White, Color.FromArgb(255, 255, 235, 130));
            using (Pen smile = new Pen(Color.FromArgb(235, 102, 46, 54), 3f))
            {
                smile.StartCap = LineCap.Round; smile.EndCap = LineCap.Round;
                g.DrawArc(smile, 329, 436, 22, 12, 12, 156);
            }
            DrawStar(g, 245, 360, 16, Color.FromArgb(255, 255, 245, 195), Color.Gold);
            DrawHeart(g, 435, 365, 15, Color.FromArgb(230, 255, 125, 158));
            bmp.Save(dir + @"\影蝠_shy_happy.png", ImageFormat.Png);
        }

        // ==================== 3. 绒耳 (800x1020) ====================
        // princess_smug (playful half-lidded teasing wink + golden star)
        using (Bitmap bmp = Load32(dir + @"\绒耳.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 456, 355, 26, 14, 155, true);
            DrawBlush(g, 336, 358, 22, 12, 120, false);
            Color fur = SampleAvg(bmp, 455, 342, 6);
            using (SolidBrush fb = new SolidBrush(fur))
            {
                g.FillPie(fb, 406, 296, 52, 34, 180, 180);
            }
            using (Pen lid = new Pen(Color.FromArgb(245, 42, 34, 52), 4.5f))
            {
                lid.StartCap = LineCap.Round; lid.EndCap = LineCap.Round;
                g.DrawLine(lid, 408, 314, 458, 311);
            }
            DrawStar(g, 504, 275, 20, Color.FromArgb(255, 255, 246, 175), Color.Gold);
            bmp.Save(dir + @"\绒耳_princess_smug.png", ImageFormat.Png);
        }
        // happy_hug (joyful closed-curve smiling eye + warm blush + hearts)
        using (Bitmap bmp = Load32(dir + @"\绒耳.png"))
        using (Graphics g = PrepG(bmp))
        {
            Color fur = SampleAvg(bmp, 458, 345, 6);
            using (SolidBrush fb = new SolidBrush(fur))
            {
                g.FillEllipse(fb, 404, 294, 56, 52);
            }
            using (Pen arc = new Pen(Color.FromArgb(245, 42, 34, 52), 5.2f))
            {
                arc.StartCap = LineCap.Round; arc.EndCap = LineCap.Round;
                g.DrawArc(arc, 408, 308, 46, 32, 195, 150);
            }
            DrawBlush(g, 456, 354, 30, 16, 185, true);
            DrawBlush(g, 334, 358, 24, 13, 145, true);
            DrawHeart(g, 512, 286, 18, Color.FromArgb(235, 255, 128, 170));
            DrawHeart(g, 540, 258, 12, Color.FromArgb(215, 255, 168, 196));
            bmp.Save(dir + @"\绒耳_happy_hug.png", ImageFormat.Png);
        }

        // ==================== 4. 岚音花 (1000x1216) ====================
        // expectant (bright starry eye shine + warm rosy cheek + sparkles)
        using (Bitmap bmp = Load32(dir + @"\岚音花.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 452, 524, 26, 14, 155, true);
            DrawBlush(g, 518, 522, 20, 12, 120, false);
            DrawStar(g, 460, 492, 13, Color.White, Color.FromArgb(255, 155, 245, 255));
            DrawStar(g, 385, 435, 22, Color.FromArgb(255, 255, 248, 185), Color.Gold);
            DrawStar(g, 558, 408, 15, Color.FromArgb(255, 255, 248, 185), Color.Gold);
            bmp.Save(dir + @"\岚音花_expectant.png", ImageFormat.Png);
        }
        // gentle_blush (warm smiling curved eye + rosy tender blush)
        using (Bitmap bmp = Load32(dir + @"\岚音花.png"))
        using (Graphics g = PrepG(bmp))
        {
            Color skin = SampleAvg(bmp, 488, 512, 5);
            using (SolidBrush sb = new SolidBrush(skin))
            {
                g.FillEllipse(sb, 436, 474, 48, 40);
            }
            using (Pen arc = new Pen(Color.FromArgb(240, 56, 46, 44), 4.6f))
            {
                arc.StartCap = LineCap.Round; arc.EndCap = LineCap.Round;
                g.DrawArc(arc, 440, 486, 40, 24, 195, 150);
            }
            DrawBlush(g, 452, 522, 30, 16, 180, true);
            DrawBlush(g, 518, 520, 24, 13, 145, true);
            DrawStar(g, 380, 455, 18, Color.FromArgb(255, 255, 248, 195), Color.Gold);
            bmp.Save(dir + @"\岚音花_gentle_blush.png", ImageFormat.Png);
        }

        // ==================== 5. 蔓音花 (800x846) ====================
        // gentle_smile (warm gentle smile + soft luminous eye + cheek tint)
        using (Bitmap bmp = Load32(dir + @"\蔓音花.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 316, 330, 22, 12, 145, true);
            DrawBlush(g, 384, 332, 18, 10, 115, false);
            DrawStar(g, 326, 306, 9, Color.White, Color.FromArgb(255, 180, 255, 210));
            // Replace dot mouth with gentle smile arc
            Color skin = SampleAvg(bmp, 358, 322, 5);
            using (SolidBrush sb = new SolidBrush(skin)) g.FillEllipse(sb, 347, 321, 14, 14);
            using (Pen sm = new Pen(Color.FromArgb(235, 72, 60, 56), 2.8f))
            {
                sm.StartCap = LineCap.Round; sm.EndCap = LineCap.Round;
                g.DrawArc(sm, 344, 321, 18, 11, 15, 150);
            }
            bmp.Save(dir + @"\蔓音花_gentle_smile.png", ImageFormat.Png);
        }
        // blush_shy (soft closed happy shy eye + deeper rosy blush + warm glow)
        using (Bitmap bmp = Load32(dir + @"\蔓音花.png"))
        using (Graphics g = PrepG(bmp))
        {
            Color skin = SampleAvg(bmp, 358, 322, 5);
            using (SolidBrush sb = new SolidBrush(skin))
            {
                g.FillEllipse(sb, 312, 294, 28, 32);
                g.FillEllipse(sb, 347, 321, 14, 14);
            }
            using (Pen arc = new Pen(Color.FromArgb(235, 62, 56, 52), 3.6f))
            {
                arc.StartCap = LineCap.Round; arc.EndCap = LineCap.Round;
                g.DrawArc(arc, 314, 302, 24, 16, 195, 150);
                g.DrawArc(arc, 344, 321, 18, 11, 15, 150);
            }
            DrawBlush(g, 316, 330, 26, 14, 190, true);
            DrawBlush(g, 384, 330, 22, 12, 155, true);
            DrawHeart(g, 275, 268, 14, Color.FromArgb(225, 255, 145, 175));
            bmp.Save(dir + @"\蔓音花_blush_shy.png", ImageFormat.Png);
        }

        // ==================== 6. 松野鹿 (800x958) ====================
        // excited (dazzling starry eyes + happy rosy blush + joyful open smile!)
        using (Bitmap bmp = Load32(dir + @"\松野鹿.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 184, 488, 28, 16, 165, true);
            DrawBlush(g, 382, 492, 34, 18, 165, true);
            DrawStar(g, 206, 434, 16, Color.White, Color.Gold);
            DrawStar(g, 348, 444, 22, Color.White, Color.Gold);
            // Happy open excited smile
            using (SolidBrush mouth = new SolidBrush(Color.FromArgb(240, 232, 114, 126)))
            using (Pen mp = new Pen(Color.FromArgb(235, 88, 52, 42), 3f))
            {
                g.FillPie(mouth, 232, 502, 34, 26, 0, 180);
                g.DrawArc(mp, 232, 502, 34, 26, 0, 180);
            }
            DrawStar(g, 145, 368, 18, Color.FromArgb(255, 255, 248, 185), Color.Gold);
            bmp.Save(dir + @"\松野鹿_excited.png", ImageFormat.Png);
        }
        // curious (extra glossy sparkle eyes + soft blush)
        using (Bitmap bmp = Load32(dir + @"\松野鹿.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawBlush(g, 382, 494, 28, 14, 120, false);
            DrawStar(g, 208, 428, 11, Color.White, Color.FromArgb(255, 255, 250, 190));
            DrawStar(g, 352, 438, 14, Color.White, Color.FromArgb(255, 255, 250, 190));
            bmp.Save(dir + @"\松野鹿_curious.png", ImageFormat.Png);
        }

        // ==================== 7. 浮云 (1015x800) ====================
        // excited (happy smiling ^ ^ eyes + cheerful open mouth + sparkles!)
        using (Bitmap bmp = Load32(dir + @"\浮云.png"))
        using (Graphics g = PrepG(bmp))
        {
            Color faceBrown = SampleAvg(bmp, 456, 504, 8);
            using (SolidBrush fb = new SolidBrush(faceBrown))
            {
                g.FillEllipse(fb, 384, 474, 42, 52);
                g.FillEllipse(fb, 486, 474, 42, 52);
            }
            using (Pen eyeArc = new Pen(Color.FromArgb(255, 255, 238, 224), 5.8f))
            {
                eyeArc.StartCap = LineCap.Round; eyeArc.EndCap = LineCap.Round;
                g.DrawArc(eyeArc, 389, 492, 32, 26, 195, 150);
                g.DrawArc(eyeArc, 491, 492, 32, 26, 195, 150);
            }
            using (SolidBrush mouth = new SolidBrush(Color.FromArgb(245, 255, 138, 154)))
            {
                g.FillPie(mouth, 434, 530, 26, 18, 0, 180);
            }
            DrawStar(g, 315, 395, 22, Color.FromArgb(255, 255, 248, 185), Color.Gold);
            DrawStar(g, 608, 385, 18, Color.FromArgb(255, 255, 248, 185), Color.Gold);
            bmp.Save(dir + @"\浮云_excited.png", ImageFormat.Png);
        }
        // sparkle (starry eyes + bright sparkles)
        using (Bitmap bmp = Load32(dir + @"\浮云.png"))
        using (Graphics g = PrepG(bmp))
        {
            DrawStar(g, 404, 500, 13, Color.White, Color.FromArgb(255, 190, 235, 255));
            DrawStar(g, 506, 502, 13, Color.White, Color.FromArgb(255, 190, 235, 255));
            DrawStar(g, 580, 415, 18, Color.FromArgb(255, 255, 248, 185), Color.Gold);
            bmp.Save(dir + @"\浮云_sparkle.png", ImageFormat.Png);
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[AnimeExprPainter]::BuildAll("d:\Works\crct\storyscene1\assets\characters")
Write-Output "All 14 painted Kibo expression variants created!"
