"""Draw the original non-Chinese title glyphs and embed them in index.html."""

import argparse
import base64
from io import BytesIO
from pathlib import Path
import re

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path


# Brush outlines use a 100-unit grid with the baseline at 79.
# Stems have slightly flared ends and the curved strokes have distinct ink weights.
OUTLINES = {
    "G": (79, "M68 12L70 34 66 36C60 20 48 16 38 19C22 23 17 39 18 54C18 70 29 78 43 76L53 73 55 60Q55 55 45 55L45 50 75 49 76 54Q68 55 68 62L66 76C54 81 44 85 30 82C10 78 3 64 4 48C4 29 19 14 37 12Q52 9 63 15Z"),
    "o": (56, "M29 28C43 26 53 36 53 52C53 71 40 82 25 82C12 83 3 74 3 59C2 40 14 30 29 28Z M28 35C21 36 17 46 17 59C17 70 20 76 27 75C35 75 39 64 39 51C39 41 35 34 28 35Z"),
    "m": (85, "M3 35Q13 35 23 29L25 30 24 39Q34 28 43 29Q53 28 55 39Q66 28 74 29Q84 30 83 47L81 71Q81 76 85 77L85 81 64 81 64 77Q69 76 69 71L71 48Q72 39 66 40Q61 41 56 46L54 71Q54 76 59 77L59 81 37 81 37 77Q42 76 43 71L44 49Q45 40 39 40Q34 41 25 48L24 71Q24 76 29 77L29 81 4 81 4 77Q11 76 11 70L13 47Q14 41 3 40Z"),
    "k": (61, "M3 14Q13 15 25 8L27 10 24 55Q33 46 39 40Q41 36 35 35L35 31 56 30 56 35Q51 36 46 41L37 49Q45 62 56 74Q58 76 61 76L61 81 36 81 36 77Q41 76 38 72L28 58 24 61 23 71Q23 76 29 77L29 81 3 81 3 76Q9 75 10 69L13 25Q13 20 3 19Z"),
    "u": (61, "M2 33Q15 33 23 29L24 31 22 62Q21 72 27 72Q33 72 40 64L41 44Q42 38 33 37L33 33Q44 33 54 29L55 31 52 67Q51 73 60 75L60 79 40 82 39 80 40 71Q30 83 18 82Q7 82 8 63L10 45Q10 39 2 38Z"),
    "b": (61, "M3 14Q14 16 25 9L27 11 25 39Q33 29 45 30C57 31 60 43 59 56C58 72 47 83 32 83Q19 83 10 76L13 26Q14 21 3 19Z M26 48L24 70Q28 78 34 76C42 75 46 65 46 53Q47 41 39 40Q34 39 26 48Z"),
    "e": (51, "M48 55L17 56Q16 73 29 73Q38 74 46 65L49 69Q39 83 25 82C10 82 3 72 3 58C3 43 13 30 28 29C42 28 51 39 48 55Z M17 49L35 48Q37 35 28 35Q20 35 17 49Z"),
    "c": (49, "M46 36Q47 45 40 46Q35 46 33 40Q32 35 27 36C20 37 17 49 17 60Q17 73 28 74Q35 74 44 66L47 70Q37 83 24 82C10 82 3 72 3 58C3 42 14 29 30 29Q40 29 46 36Z"),
    "Г": (63, "M3 12Q11 13 27 12L60 11 61 33 55 34Q51 21 43 20L28 20 25 68Q25 75 38 76L37 81 2 81 2 76Q11 75 11 68L14 25Q15 18 3 18Z"),
    "м": (73, "M3 32L25 31 36 62 49 31 71 30 71 35Q66 35 66 43L65 70Q65 76 72 77L72 81 46 81 46 77Q52 76 52 70L53 44 37 80 31 81 17 44 16 69Q15 76 22 77L22 81 2 81 2 77Q9 76 9 68L10 42Q11 36 3 36Z"),
    "к": (59, "M3 32L28 31 28 36Q23 37 23 42L22 55 38 40Q41 36 33 36L33 31 56 31 56 36Q50 37 45 42L36 50 51 72Q55 77 59 77L59 81 35 81 35 77Q39 76 35 71L26 58 22 62 22 71Q22 76 27 77L27 81 3 81 3 77Q9 76 9 70L10 43Q11 37 3 37Z"),
    "у": (58, "M1 32L28 31 28 36Q21 37 24 44L33 64 42 43Q45 37 37 36L37 31 58 31 58 36Q53 37 50 43L29 87C23 101 12 105 6 99Q1 94 6 90Q9 87 15 91Q20 94 24 83L25 79 9 44Q6 37 1 37Z"),
    "б": (61, "M55 9Q53 21 42 23C29 26 20 23 15 42Q23 31 37 31C52 31 59 42 58 56C57 73 46 83 29 83C11 84 3 73 3 58C3 39 9 26 18 20C27 13 37 14 44 12Q50 11 54 7Z M32 38C24 38 18 45 17 58C16 70 20 77 28 76C38 75 43 65 43 54C43 43 39 37 32 38Z"),
    "ゴ": (87, "M6 31L14 28 69 27 73 30 71 75 61 79 58 74 8 76 6 68 10 64 59 62 60 41 9 43Z M59 13L64 8Q72 11 75 19L69 23Q65 16 59 13Z M72 9L77 4Q84 8 87 15L81 20Q78 13 72 9Z"),
    "モ": (84, "M12 19L20 17 69 15 72 24 68 28 43 29 42 43 76 40 79 47 75 53 42 55 42 63Q41 72 56 71L70 68 72 76 68 80Q57 85 45 83Q28 82 28 67L29 56 6 57 4 49 8 45 30 44 31 29 14 31Z"),
    "キ": (84, "M30 11L39 8 44 11 47 28 71 23 76 28 74 35 50 40 52 50 77 44 81 50 78 57 54 62 59 79 55 85 46 86 40 65 11 72 6 67 6 60 37 53 34 42 13 46 9 41 10 34 32 30Z"),
    "ュ": (68, "M13 43L19 40 53 38 57 43 52 68 62 66 66 72 64 78 7 81 4 74 8 69 39 68 43 51 15 53Z"),
    "ー": (76, "M4 44Q8 40 18 40L71 38 74 45 71 51 8 55 4 52Z"),
    "ブ": (86, "M5 28L14 26 65 25 70 30C64 54 45 78 24 85L18 79Q43 63 54 38L8 41 4 36Z M60 13L65 8Q73 12 76 20L70 23Q66 17 60 13Z M73 9L78 4Q85 8 87 15L82 19Q78 12 73 9Z"),
    "오": (94, "M47 13C63 12 76 21 76 35C77 47 65 56 53 57L53 69 88 67 91 74 87 81 5 83 3 77 8 72 39 70 39 57C25 56 16 50 16 39C15 25 28 15 47 13Z M46 24C35 25 29 30 29 38Q29 48 46 47C57 46 64 42 63 34Q62 24 46 24Z"),
    "목": (94, "M19 10L77 9 80 14 78 42 53 43 53 50 87 48 90 55 86 61 5 63 3 57 7 52 40 51 40 44 17 45 17 15Z M30 22L29 34 66 32 67 20Z M19 68L74 66 78 69 76 88 64 89 64 77 19 79 15 75Z"),
    "큐": (94, "M14 12L74 10 80 14 76 49 86 48 90 55 86 61 70 62 70 86 60 89 56 86 57 63 37 63 33 86 23 87 20 83 23 64 6 65 3 58 8 52 63 50 64 43 14 45 10 40 13 34 66 31 67 22 15 25 10 21Z"),
    "브": (94, "M18 13L29 11 32 15 31 25 64 24 65 14 78 12 80 16 77 57 17 59 15 55Z M30 37L29 47 63 45 64 35Z M7 70L87 67 91 73 87 80 5 83 2 76Z"),
}
OUTLINES["о"] = OUTLINES["o"]


def font_bytes():
    glyph_names = {char: f"uni{ord(char):04X}" for char in OUTLINES}
    glyphs = {".notdef": TTGlyphPen(None).glyph()}
    metrics = {".notdef": (500, 0)}
    for char, (advance, outline) in OUTLINES.items():
        name = glyph_names[char]
        pen = TTGlyphPen(None)
        parse_path(outline, TransformPen(Cu2QuPen(pen, 1, reverse_direction=True), (10, 0, 0, -10, 0, 790)))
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
