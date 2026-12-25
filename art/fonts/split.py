# The large faces for Japanese and Chinese in two pieces each: what is written every day, and the rare rest, which the page reads only when such a letter appears (src/engine/fonts.js).
#   python3 art/fonts/split.py <folder with the whole files> assets/fonts/season        needs fontTools with brotli
# Which letters are the everyday ones is not a list of our own but that of the old character sets. fonts.js takes them from the same sets, so both always agree.
import os, sys
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

def table(name, rows, cols):
    out = set()
    for a in rows:
        for b in cols:
            try: out.update(ord(c) for c in bytes([a, b]).decode(name))
            except UnicodeDecodeError: pass
    return out
HALF = range(0xA1, 0xFF)
JIS1 = table("euc_jp", range(0xB0, 0xD0), HALF) # the everyday characters of Japanese
DAILY = JIS1 | table("gb2312", range(0xB0, 0xF8), HALF) | table("big5", range(0xA4, 0xC7), [*range(0x40, 0x7F), *HALF]) # and of Chinese, simplified and traditional
han = lambda c: 0x3400 <= c <= 0x4DBF or 0x4E00 <= c <= 0x9FFF or 0xF900 <= c <= 0xFAFF or c >= 0x20000

def save(whole, letters, to):
    font = TTFont(whole); o = Options(); o.layout_features = ["*"]; o.name_IDs = ["*"]; o.name_languages = ["*"]; o.notdef_outline = True; o.flavor = "woff2"; o.layout_closure = False
    s = Subsetter(o); s.populate(unicodes=letters); s.subset(font); font.flavor = "woff2"; font.save(to); print(f"{os.path.basename(to):32} {len(font.getBestCmap()):6} letters {os.path.getsize(to):8} bytes")

if __name__ == "__main__":
    whole, to = sys.argv[1:3]
    for name, daily in (("han-rounded-500", DAILY), ("zen-maru-ja-500", JIS1), ("zen-maru-ja-700", JIS1)):
        path = f"{whole}/{name}.woff2"; every = set(TTFont(path).getBestCmap()); rare = {c for c in every if han(c) and c not in daily}
        save(path, every - rare, f"{to}/{name}.woff2"); save(path, rare, f"{to}/{name.replace('-500', '-rare-500').replace('-700', '-rare-700')}.woff2")
