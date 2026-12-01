"""Draw the original non-Chinese title glyphs and embed them in index.html."""

import argparse
import base64
from io import BytesIO
from math import cos, radians, sin
from pathlib import Path
import re

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path


# Brush outlines use a 100-unit grid with the baseline at 79.
# Stems have slightly flared ends and the curved strokes have distinct ink weights.
OUTLINES = {
    "G": (79, "M68 12Q68 23 69 33L65 36C60 22 50 15 41 18C24 21 17 38 16 53C15 69 26 80 41 77Q49 74 53 71L56 61Q56 55 44 56L45 51Q59 47 75 48L77 53Q68 55 67 64L64 77C53 83 40 88 26 83C8 77 2 63 5 46C9 26 25 13 45 11Q57 10 63 15Q66 14 68 12Z"),
    "o": (56, "M29 28C43 26 53 36 53 52C53 71 40 82 25 82C12 83 3 74 3 59C2 40 14 30 29 28Z M28 35C21 36 17 46 17 59C17 70 20 76 27 75C35 75 39 64 39 51C39 41 35 34 28 35Z"),
    "m": (85, "M1 40Q9 35 16 32Q25 28 24 39Q34 28 45 27Q54 27 56 38Q67 28 76 28Q85 29 83 48L80 68Q79 76 85 73L86 77Q78 84 67 82Q64 81 67 72L71 48Q73 37 66 39Q61 41 56 49L52 70Q51 77 56 76L57 80 43 82Q39 82 40 76L44 49Q46 39 41 39Q34 41 25 50L23 70Q22 76 28 77L28 81 7 83 5 79Q11 77 11 70L14 48Q16 37 2 44Z"),
    "k": (61, "M2 17Q13 14 23 8Q28 6 27 12L23 55Q34 45 42 35Q46 29 52 29Q58 29 57 33Q50 36 44 42L36 50Q46 67 55 74Q58 76 62 74L63 77Q52 86 44 79Q36 72 28 58L23 63 22 70Q20 77 26 77L26 81 4 82 3 77Q9 76 10 69L14 23Q15 17 3 21Z"),
    "u": (61, "M2 33Q15 33 23 29L24 31 22 62Q21 72 27 72Q33 72 40 64L41 44Q42 38 33 37L33 33Q44 33 54 29L55 31 52 67Q51 73 60 75L60 79 40 82 39 80 40 71Q30 83 18 82Q7 82 8 63L10 45Q10 39 2 38Z"),
    "b": (61, "M3 14Q14 16 25 9L27 11 25 39Q33 29 45 30C57 31 60 43 59 56C58 72 47 83 32 83Q19 83 10 76L13 26Q14 21 3 19Z M26 48L24 70Q28 78 34 76C42 75 46 65 46 53Q47 41 39 40Q34 39 26 48Z"),
    "e": (51, "M48 55L17 56Q16 73 29 73Q38 74 46 65L49 69Q39 83 25 82C10 82 3 72 3 58C3 43 13 30 28 29C42 28 51 39 48 55Z M17 49L35 48Q37 35 28 35Q20 35 17 49Z"),
    "c": (49, "M47 34Q47 44 40 45Q36 45 33 39Q31 35 27 37C20 39 16 50 17 62Q18 75 28 74Q36 74 46 65L48 68Q38 84 23 84C8 84 2 72 3 58C4 43 15 30 30 28Q42 28 47 34Z"),
    "Г": (63, "M3 12Q11 13 27 12L60 11 61 33 55 34Q51 21 43 20L28 20 25 68Q25 75 38 76L37 81 2 81 2 76Q11 75 11 68L14 25Q15 18 3 18Z"),
    "м": (73, "M3 32L25 31 36 62 49 31 71 30 71 35Q66 35 66 43L65 70Q65 76 72 77L72 81 46 81 46 77Q52 76 52 70L53 44 37 80 31 81 17 44 16 69Q15 76 22 77L22 81 2 81 2 77Q9 76 9 68L10 42Q11 36 3 36Z"),
    "к": (59, "M3 32L28 31 28 36Q23 37 23 42L22 55 38 40Q41 36 33 36L33 31 56 31 56 36Q50 37 45 42L36 50 51 72Q55 77 59 77L59 81 35 81 35 77Q39 76 35 71L26 58 22 62 22 71Q22 76 27 77L27 81 3 81 3 77Q9 76 9 70L10 43Q11 37 3 37Z"),
    "у": (58, "M1 32L28 31 28 36Q21 37 24 44L33 64 42 43Q45 37 37 36L37 31 58 31 58 36Q53 37 50 43L29 87C23 101 12 105 6 99Q1 94 6 90Q9 87 15 91Q20 94 24 83L25 79 9 44Q6 37 1 37Z"),
    "б": (61, "M55 9Q53 21 42 23C29 26 20 23 15 42Q23 31 37 31C52 31 59 42 58 56C57 73 46 83 29 83C11 84 3 73 3 58C3 39 9 26 18 20C27 13 37 14 44 12Q50 11 54 7Z M32 38C24 38 18 45 17 58C16 70 20 77 28 76C38 75 43 65 43 54C43 43 39 37 32 38Z"),
    "ゴ": (87, "M6 31Q9 27 17 28Q44 30 69 26Q75 27 73 35Q69 54 71 73Q69 78 61 79L58 74Q28 73 8 77Q4 71 8 65Q34 66 59 62Q63 48 60 41Q27 44 10 43Q6 40 6 31Z M59 13L64 8Q72 11 75 19L69 23Q65 16 59 13Z M72 9L77 4Q84 8 87 15L81 20Q78 13 72 9Z"),
    "モ": (84, "M12 19Q16 17 25 18L69 15Q74 21 68 28L44 29 41 43Q63 43 76 39Q81 45 75 52L42 55 42 63Q41 73 55 71L70 68Q75 74 70 78Q58 86 45 83Q28 81 28 67L29 57Q12 59 6 57Q3 52 8 45L30 44 32 29 14 31Q11 27 12 19Z"),
    "キ": (84, "M30 11L39 8 44 11 47 28 71 23 76 28 74 35 50 40 52 50 77 44 81 50 78 57 54 62 59 79 55 85 46 86 40 65 11 72 6 67 6 60 37 53 34 42 13 46 9 41 10 34 32 30Z"),
    "ュ": (68, "M13 43L19 40 53 38 57 43 52 68 62 66 66 72 64 78 7 81 4 74 8 69 39 68 43 51 15 53Z"),
    "ー": (76, "M3 45Q9 39 19 41Q45 43 71 36Q78 41 71 50Q43 54 9 55Q4 53 3 45Z"),
    "ブ": (86, "M5 28L14 26 65 25 70 30C64 54 45 78 24 85L18 79Q43 63 54 38L8 41 4 36Z M60 13L65 8Q73 12 76 20L70 23Q66 17 60 13Z M73 9L78 4Q85 8 87 15L82 19Q78 12 73 9Z"),
    "오": (94, "M47 13C63 12 76 21 76 35C77 47 65 56 53 57L53 69 88 67 91 74 87 81 5 83 3 77 8 72 39 70 39 57C25 56 16 50 16 39C15 25 28 15 47 13Z M46 24C35 25 29 30 29 38Q29 48 46 47C57 46 64 42 63 34Q62 24 46 24Z"),
    "목": (94, "M19 10L77 9 80 14 78 42 53 43 53 50 87 48 90 55 86 61 5 63 3 57 7 52 40 51 40 44 17 45 17 15Z M30 22L29 34 66 32 67 20Z M19 68L74 66 78 69 76 88 64 89 64 77 19 79 15 75Z"),
    "큐": (94, "M14 12L74 10 80 14 76 49 86 48 90 55 86 61 70 62 70 86 60 89 56 86 57 63 37 63 33 86 23 87 20 83 23 64 6 65 3 58 8 52 63 50 64 43 14 45 10 40 13 34 66 31 67 22 15 25 10 21Z"),
    "브": (94, "M18 13Q26 9 30 12Q34 14 31 25L64 24 65 14Q74 10 79 12Q82 15 79 21L77 56Q49 56 19 59Q15 59 15 54Z M30 37L29 47 63 45 64 35Z M7 70Q45 72 86 66Q94 68 89 77Q60 81 5 84Q0 80 4 74Z"),
}
OUTLINES["о"] = OUTLINES["o"]

# The repeated 'o' in each name is drawn a second time, with an open lower
# curve and a different tilt. Center the angle changes at each glyph's baseline.
O_SECOND = (56, "M39 28C48 28 54 38 52 54C50 70 37 82 21 82C7 81 1 70 5 55C9 40 23 31 39 28Z M35 35C27 35 19 44 17 58C15 70 19 76 26 74C34 73 41 63 42 51C43 41 40 36 35 35Z")
BRUSH_POSE = {
    # Rotation in degrees, lean, rise in font units.
    "G": (-2.8, .08, 8), "o": (1.0, .03, -12), "m": (-2.0, .09, 8),
    "k": (1.5, .12, -4), "u": (-2.8, .05, 0), "b": (.5, .12, 3),
    "e": (2.5, .07, -10), "c": (-1.8, .06, 14),
    "Г": (-2.5, .11, 9), "о": (1.0, .03, -12), "м": (-1.8, .08, 7),
    "к": (2.5, .09, -7), "у": (-2.6, .05, 6), "б": (1.5, .11, 2),
    "ゴ": (1.8, .025, 0), "モ": (-2.1, .06, -3), "キ": (2.8, .03, 14),
    "ュ": (-2.5, .05, -8), "ー": (1.5, .02, 12), "ブ": (-.5, .07, 6),
    "오": (2.4, .04, -5), "목": (-2.6, .02, 12), "큐": (1.7, .07, 0), "브": (-1.5, .06, 2),
}


def brush_transform(advance, pose):
    degrees, lean, rise = pose
    angle = radians(degrees)
    pivot = advance * .45
    xx, xy = 10 * cos(angle), -10 * sin(angle)
    yx, yy = -10 * (sin(angle) + lean), -10 * cos(angle)
    return xx, xy, yx, yy, 10 * pivot - xx * pivot - yx * 79, rise - xy * pivot - yy * 79


def font_bytes():
    glyph_names = {char: f"uni{ord(char):04X}" for char in OUTLINES}
    glyphs = {".notdef": TTGlyphPen(None).glyph()}
    metrics = {".notdef": (500, 0)}
    original = [(glyph_names[char], shape, BRUSH_POSE[char]) for char, shape in OUTLINES.items()]
    alternates = [(glyph_names[char] + ".alt", O_SECOND, (-3.2, .09, 16)) for char in ("o", "о")]
    for name, (advance, outline), pose in original + alternates:
        pen = TTGlyphPen(None)
        parse_path(outline, TransformPen(Cu2QuPen(pen, 1, reverse_direction=True), brush_transform(advance, pose)))
        glyphs[name] = pen.glyph()
        glyphs[name].recalcBounds(None)
        metrics[name] = (advance * 10, glyphs[name].xMin)

    font = FontBuilder(1000, isTTF=True)
    font.setupGlyphOrder(list(glyphs))
    font.setupCharacterMap({ord(char): name for char, name in glyph_names.items()})
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=805, descent=-235)
    font.setupNameTable({"familyName": "Gomoku Lettering", "styleName": "Regular",
                         "uniqueFontIdentifier": "Gomoku Lettering 1.0",
                         "fullName": "Gomoku Lettering", "psName": "GomokuLettering"})
    font.setupOS2(sTypoAscender=805, sTypoDescender=-235, usWinAscent=805, usWinDescent=235)
    font.setupPost()
    addOpenTypeFeaturesFromString(font.font, """
        languagesystem DFLT dflt;
        languagesystem latn dflt;
        languagesystem cyrl dflt;
        feature calt {
            sub uni006D uni006F' by uni006F.alt;
            sub uni043C uni043E' by uni043E.alt;
        } calt;
    """)
    font.font.flavor = "woff2"
    font.font.recalcTimestamp = False
    font.font["head"].created = font.font["head"].modified = 3786912000
    result = BytesIO()
    font.save(result)
    return result.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    args = parser.parse_args()
    payload = base64.b64encode(font_bytes())
    html = args.html.read_bytes()
    html, count = re.subn(rb'(?<=/\* GOMOKU LETTERING \*/\n)    src: url\([^\n]*\);',
                          b"    src: url(data:font/woff2;base64," + payload + b") format('woff2');", html)
    if count != 1:
        parser.error("expected one Gomoku Lettering source marker")
    args.html.write_bytes(html)
