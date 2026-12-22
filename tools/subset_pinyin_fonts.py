"""Prepare the two offline fonts from Andika regular/bold (SIL Open Font License).

Download Andika-Regular.ttf and Andika-Bold.ttf from
https://github.com/google/fonts/tree/main/ofl/andika, then pass their directory.
The web app uses WOFF2 of the same subsets used by the PDF handbook.
Requires fonttools[woff].
"""
from pathlib import Path
import sys
import unicodedata

from fontTools import subset
from fontTools.ttLib import TTFont


DEST = Path(__file__).resolve().parents[1] / 'assets' / 'fonts'
VOWELS = 'aeiouüêAEIOUÜÊmnMN'
TONE_MARKS = '\u0304\u0301\u030c\u0300'
LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzɑɡıüÜêÊ'


def build(source, weight):
    face = TTFont(source / f'Andika-{weight}.ttf', recalcTimestamp=False)
    spelling = LETTERS + TONE_MARKS + '\u0308\u0302'
    for base in VOWELS:
        spelling += ''.join(unicodedata.normalize('NFC', base + tone) for tone in TONE_MARKS)
    options = subset.Options()
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14, 16, 17]
    # Keep ordinary mark positioning, without optional stylistic alternates.
    options.layout_features = ['ccmp', 'mark', 'mkmk', 'kern']
    cutter = subset.Subsetter(options=options)
    cutter.populate(text=spelling)
    cutter.subset(face)
    # The original family name is reserved by SIL's OFL. Name this subset separately.
    names = face['name']
    for entry in list(names.names):
        if entry.nameID in (1, 16):
            name = 'Pinyin Post'
        elif entry.nameID in (3, 4, 6):
            name = 'PinyinPost-' + weight
        else:
            continue
        names.setName(name, entry.nameID, entry.platformID, entry.platEncID, entry.langID)
    output = DEST / f'PinyinPost-{weight}.ttf'
    face.save(output)
    web_font(output)


def web_font(source):
    face = TTFont(source, recalcTimestamp=False)
    face.flavor = "woff2"
    face.save(source.with_suffix(".woff2"))


if __name__ == '__main__':
    source = Path(sys.argv[1])
    DEST.mkdir(parents=True, exist_ok=True)
    for weight in ('Regular', 'Bold'):
        build(source, weight)
    (DEST / 'OFL.txt').write_bytes((source / 'OFL.txt').read_bytes())
