"""Approximate slide previews + fit checks for the deck (LibreOffice isn't available here).
Reads the real .pptx with python-pptx: draws fills, lines, pictures and text (wrapped with Carlito, which has
Calibri's metrics) and flags text needing more height than its box, or shapes past the slide edge.
Native charts are drawn as labelled frames. Usage: .venv/bin/python preview.py deck.pptx outdir
"""
import io
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.util import Emu

DPI = 100
FONTS = Path(__file__).parent / "fonts"
deck, outdir = sys.argv[1], Path(sys.argv[2])
outdir.mkdir(parents=True, exist_ok=True)
prs = Presentation(deck)
SW, SH = prs.slide_width, prs.slide_height
THEME = {"tx1": "111111", "dk1": "111111", "bg1": "FFFFFF", "lt1": "FFFFFF", "tx2": "0B0B0C", "dk2": "0B0B0C", "bg2": "F5F6F8", "lt2": "F5F6F8",
         "accent1": "257DE0", "accent2": "1B64BE", "accent3": "0E3D7E", "accent4": "84B9F3", "accent5": "666666", "accent6": "E3E6EA"}
px = lambda emu: int(round(Emu(emu).inches * DPI))
_f = {}


def font(pt, bold):
    k = (round(pt * 4) / 4, bool(bold))
    if k not in _f:
        _f[k] = ImageFont.truetype(str(FONTS / ("Carlito-Bold.ttf" if bold else "Carlito-Regular.ttf")), max(1, int(pt * DPI / 72)))
    return _f[k]


def color_of(xml):
    m = re.search(r'<a:(srgbClr|schemeClr) val="([^"]+)"', xml or "")
    if not m:
        return None
    return "#" + (m.group(2) if m.group(1) == "srgbClr" else THEME.get(m.group(2), "999999"))


def layout_ph(shape, slide):
    try:
        idx = shape.placeholder_format.idx
        for ph in slide.slide_layout.placeholders:
            if ph.placeholder_format.idx == idx:
                return ph._element.xml
    except Exception:
        pass
    return ""


def wrap(paras, width, dsize, dbold):
    total, out = 0.0, []
    for para in paras:
        size = max([r[1] or dsize for r in para] or [dsize])
        bold = any((r[2] if r[2] is not None else dbold) for r in para) if para else dbold
        f = font(size, bold)
        words, line = "".join(r[0] for r in para).split(" "), ""
        count = 0
        for w in words:
            cand = (line + " " + w).strip()
            if f.getlength(cand) <= width or not line:
                line = cand
            else:
                out.append((line, size, bold)); count += 1; line = w
        out.append((line, size, bold)); count += 1
        total += count * size * 1.2 * DPI / 72
    return total, out


issues = []
for si, slide in enumerate(prs.slides, 1):
    bgm = re.search(r"<p:bg>.*?</p:bg>", slide.slide_layout._element.xml, re.S)
    img = Image.new("RGB", (px(SW), px(SH)), (color_of(bgm.group(0)) if bgm else None) or "#FFFFFF")
    d = ImageDraw.Draw(img)
    for shape in list(slide.slide_layout.shapes) + list(slide.shapes):
        if shape in slide.slide_layout.shapes and shape.is_placeholder:
            continue
        x, y, w, h = px(shape.left or 0), px(shape.top or 0), px(shape.width or 0), px(shape.height or 0)
        if x + w > px(SW) + 2 or y + h > px(SH) + 2 or x < -2 or y < -2:
            issues.append(f"slide {si}: '{shape.name}' extends past the slide edge")
        xml = shape._element.xml
        if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
            pic = Image.open(io.BytesIO(shape.image.blob)).convert("RGBA").resize((max(1, w), max(1, h)))
            img.paste(pic, (x, y), pic)
            continue
        if getattr(shape, "has_chart", False) and shape.has_chart:
            d.rectangle([x, y, x + w, y + h], outline="#257DE0", width=2)
            t = shape.chart.chart_title.text_frame.text if shape.chart.has_title else "chart"
            d.text((x + 8, y + 8), "CHART: " + t, fill="#257DE0", font=font(12, True))
            continue
        sp = re.search(r"<p:spPr>.*?</p:spPr>", xml, re.S)
        fill = color_of(sp.group(0).split("<a:ln")[0]) if sp and "<a:solidFill>" in sp.group(0).split("<a:ln")[0] else None
        geom = (re.search(r'prstGeom prst="(\w+)"', xml) or [None, "rect"])[1]
        if geom == "line":
            ln = re.search(r"<a:ln.*?</a:ln>", xml, re.S)
            d.line([x, y, x + w, y + h], fill=color_of(ln.group(0) if ln else "") or "#999999", width=4)
        elif geom == "ellipse" and fill:
            d.ellipse([x, y, x + w, y + h], fill=fill)
        elif fill:
            ln = re.search(r"<a:ln.*?</a:ln>", xml, re.S)
            d.rounded_rectangle([x, y, x + w, y + h], radius=10 if geom == "roundRect" else 0, fill=fill, outline=color_of(ln.group(0)) if ln else None)
        if not shape.has_text_frame or not shape.text_frame.text.strip():
            continue
        lph = layout_ph(shape, slide) if shape.is_placeholder else ""
        dsz = re.search(r'sz="(\d+)"', xml) or re.search(r'sz="(\d+)"', lph)
        dsize = int(dsz.group(1)) / 100 if dsz else 18
        dbold = ' b="1"' in xml or ' b="1"' in lph
        paras = [[(r.text, r.font.size.pt if r.font.size else None, r.font.bold) for r in p.runs] for p in shape.text_frame.paragraphs]
        rpr = re.search(r"<a:rPr.*?(?:/>|</a:rPr>)", xml, re.S)
        col = color_of(rpr.group(0)) if rpr else None
        col = col or color_of(lph) or "#111111"
        ins = 0 if 'lIns="0"' in xml else 10
        need, lines = wrap(paras, w - 2 * ins - 2, dsize, dbold)
        if need > h + 3:
            issues.append(f"slide {si}: '{shape.text_frame.text[:55]}' needs {need/DPI:.2f}in, box {h/DPI:.2f}in")
        anchor = (re.search(r'anchor="(\w+)"', xml) or re.search(r'anchor="(\w+)"', lph) or [None, "t"])[1]
        ty = y + ins if anchor == "t" else (y + h - need - ins if anchor == "b" else y + (h - need) / 2)
        algn = (re.search(r'algn="(\w+)"', xml) or [None, "l"])[1]
        for text, size, bold in lines:
            f = font(size, bold)
            tx = x + ins if algn == "l" else (x + (w - f.getlength(text)) / 2 if algn == "ctr" else x + w - ins - f.getlength(text))
            d.text((tx, ty), text, fill=col, font=f)
            ty += size * 1.2 * DPI / 72
    img.save(outdir / f"slide-{si:02d}.png")

print("\n".join(issues) if issues else "no fit issues found")
