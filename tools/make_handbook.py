#!/usr/bin/env python3
"""Export the 112-day print companion. Needs Python 3.9+, PyMuPDF, FontTools and Node.js.

    python3 -m pip install pymupdf fonttools
    python3 tools/make_handbook.py --output pinyin-handbook.pdf

The optional --regular and --bold flags accept TTF, OTF or TTC Chinese fonts.
"""
import argparse
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
import unicodedata

import pymupdf as fitz
from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTCollection, TTFont
from practice import compile_practice

ROOT = Path(__file__).resolve().parents[1]
WEEKS = [
    "a、o、e 和四声", "i、u、ü 和六个单韵母复习",
    "b、p、m、f 和两拼、轻声", "d、t、n、l 与生活词",
    "g、k、h 和三拼", "j、q、x 与 ü 的拼写",
    "z、c、s 与 zh、ch、sh", "r、平翘舌辨读与 y、w、yi、wu、yu",
    "ai、ei、ui、ao、ou、iu 与标调", "ie、üe、er 与 ye、yue",
    "前鼻韵母与 yin、yun、yuan", "后鼻韵母与 ying",
    "从一句话读进故事", "连起前后两页", "边读边找线索", "自己读一本小书",
]


def load_days(directory):
    days = []
    for path in sorted(directory.glob('days-*.json')):
        with path.open(encoding='utf-8') as source:
            rows = json.load(source)
        if not isinstance(rows, list):
            raise ValueError(f'{path.name} 应为逐课对象数组')
        days.extend(rows)
    days.sort(key=lambda row: row['day'])
    if [row['day'] for row in days] != list(range(1, 113)):
        raise ValueError('需要 1–112 天完整且不重复的课程数据')
    for row in days:
        for field in ('title', 'goal', 'review', 'teach', 'game', 'write', 'trace', 'read',
                      'meaning', 'question', 'answer', 'pick', 'check', 'help'):
            if not isinstance(row.get(field), str) or not row[field].strip():
                raise ValueError(f"第 {row['day']} 天缺少 {field}")
        if len(row['choices']) != 3 or row['correct'] not in (0, 1, 2):
            raise ValueError(f"第 {row['day']} 天的选择题配置错误")
    return days


# Dimensions in PDF points, measured from the top-left of an A4 page.
W, H = fitz.paper_rect('a4').width, fitz.paper_rect('a4').height
L, R = 42, W - 42
WIDTH = R - L
INK = (0.12, 0.18, 0.16)
FOREST = (0.13, 0.33, 0.27)
MUTE = (0.32, 0.40, 0.37)
HAIR = (0.72, 0.79, 0.75)
TINT = (0.95, 0.97, 0.94)
RUST = (0.55, 0.26, 0.15)
TOKEN = re.compile(r"[A-Za-z\u00c0-\u02ff\u0300-\u036f0-9'’]+|[ \u3000\t]+|.", re.DOTALL)
CLOSING = set('，。；、？！》）】」”’：,.:;!?')
PINYIN_RUN = re.compile(r"([A-Za-z\u00c0-\u02ff\u0300-\u036f]+)")
TONED_VOWELS = 'āáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ'
# Match the child-facing lists that markToneLists highlights on screen.
TONE_LIST = re.compile(rf'(?<![A-Za-z\u00c0-\u02ff])[{TONED_VOWELS}](?:[、，,／/\s]+[{TONED_VOWELS}])+(?![A-Za-z\u00c0-\u02ff])')


def grouped_tones(text):
    return {i for match in TONE_LIST.finditer(text) for i in range(*match.span()) if text[i] in TONED_VOWELS}


def tone_picture(font, vowel):
    """Draw this font's actual glyph at its original origin in a two-em square."""
    em = font['head'].unitsPerEm
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    base = unicodedata.normalize('NFD', vowel)
    letter = 'ü' if '\u0308' in base else 'ı' if base[0] == 'i' else base[0]
    top = font['glyf'][cmap[ord(letter)]].yMax
    outlines = DecomposingRecordingPen(glyphs)
    glyphs[cmap[ord(vowel)]].draw(outlines)
    body, hat = SVGPathPen(glyphs), SVGPathPen(glyphs)
    for operation, args in outlines.value:
        if operation == 'moveTo':
            pen = hat if args[0][1] > top else body
        getattr(pen, operation)(*args)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{2*em}" height="{2*em}">'
           f'<g transform="translate({em/2} {em*1.5}) scale(1 -1)">'
           f'<path fill="#245d91" d="{body.getCommands()}"/>'
           f'<path fill="#a63536" d="{hat.getCommands()}"/></g></svg>')
    with fitz.open(stream=svg.encode(), filetype='svg') as image:
        return fitz.open(stream=image.convert_to_pdf(), filetype='pdf')


def font_runs(text, bold):
    weight = 'Bold' if bold else 'Regular'
    for index, run in enumerate(PINYIN_RUN.split(text)):
        if run:
            # Handbook prose mixes Hanzi and Pinyin. Keep acronyms such as PDF
            # and the A/B/C choice labels in the original Chinese text face.
            acronym = run.isascii() and run.isupper() and (len(run) > 1 or run in 'ABC')
            if index % 2 and not acronym:
                yield 'Pinyin' + weight, unicodedata.normalize('NFC', run)
            else:
                yield weight, run


def font_path(path, bold=False):
    if path:
        return Path(path)
    weight = 'Bold' if bold else 'Regular'
    candidates = [
        Path(f'/usr/share/fonts/opentype/noto/NotoSansCJK-{weight}.ttc'),
        Path.home() / 'Library' / 'Fonts' / f'NotoSansCJKsc-{weight}.otf',
        Path('/System/Library/Fonts/PingFang.ttc'),
        Path('/System/Library/Fonts/STHeiti Medium.ttc'),
    ]
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    raise SystemExit('请通过 --regular 和 --bold 提供包含汉字的字体文件。')


def font_data(path, bold, chars):
    options = subset.Options(retain_gids=True)
    if path.suffix.lower() in ('.ttc', '.otc'):
        faces = TTCollection(str(path), lazy=True).fonts
        names = [(face['name'].getDebugName(6) or '').lower() for face in faces]
        selected = next((i for i, name in enumerate(names)
                         if ('cjksc' in name or 'pingfangsc' in name or 'heitisc' in name)
                         and ('bold' in name or 'semibold' in name) == bold), 0)
        font = TTFont(str(path), fontNumber=selected)
    else:
        font = TTFont(str(path))
    all_chars = set(chars)
    missing = [c for c in all_chars if not c.isspace() and ord(c) not in font.getBestCmap()]
    # Tell maintainers immediately if they choose a font that will print blanks.
    if missing:
        raise ValueError(f'{path.name} 缺少字形 ' + ''.join(sorted(missing)))
    sub = subset.Subsetter(options=options)
    sub.populate(text=''.join(all_chars))
    sub.subset(font)
    buf = BytesIO()
    font.save(buf)
    return buf.getvalue()


def practice_models(row):
    if row.get('writeModels'):
        return row['writeModels']
    review = row.get('envelopeReview', [])
    if len(review) in (2, 3) and row['trace'] in review:
        return review
    return [row['trace']]


def actual_grids(days):
    traces = list(dict.fromkeys(model for row in days for model in practice_models(row)))
    code = """const fs = require('node:fs'); global.window = {};
require(process.argv[1]); const a = JSON.parse(fs.readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(a.map(x => window.makeCopybook(x))));"""
    done = subprocess.run(['node', '-e', code, str(ROOT / 'src/handwriting.js')],
                          input=json.dumps(traces, ensure_ascii=False), capture_output=True, encoding='utf-8', check=True)
    return dict(zip(traces, json.loads(done.stdout)))


GUIDE_BLURB = '从听出一个音，到读懂一本拼音小书'
GUIDE_ITEMS = [
    ('约 4 分钟', '先示范一次，再让孩子换卡试。学 b 时保留左边的 b，右边依次换成 ā、ō、ǐ、ù。'),
    ('约 4～6 分钟', '请孩子自己选。读到 bǐ 就拿笔，读到 bù 就拿布。也可以让她读，你来拿。'),
    ('约 2～3 分钟', '手指先在空中走一遍，再到四线格里描或写一两次。'),
    ('约 3～5 分钟', '只露出“孩子指读”一栏。先让她读完，再问一个问题，请她讲一讲或演出来。'),
    ('自选复习', '新课直接开始。想回头练时，可选“课程表”里的“复习课”，或看每课末尾的提示。'),
]
INTRO = '16 周，共 112 课。每次约 15～20 分钟，可以分两次。准备一支笔、几张纸和家里的小物件。配套字卡册前 84 课各占一页，第几课就印第几页。'
ADAPT = '学过六个单韵母可以从第 15 课开始。若 u、ü 还不稳，先玩第 13 课。第 53～55 课再整张读 yi、wu、yu。先读 ǘ，保持口形，把卡片换成 yú，听听两次是不是一样。'
OBSERVE = '每周末换一张卡或一页没读过的短文。先让孩子自己指读，再请她指出“谁做了什么”、照句子做动作，或给家人讲一句。第 16 周可以用家中带拼音书的一页再试，挑孩子愿意读的主题。'
SOURCES = [
    ('人民教育出版社 · 统编小学语文教材修订说明', 'https://www.pep.com.cn/bks/xxyw/jzjd/202505/W020250531415592673618.pdf#page=5'),
    ('《3—6 岁儿童学习与发展指南》', 'https://zyk.bjhd.gov.cn/jbdt/auto4489_51785/zdly/bzxzf_59592/202107/t20210701_4471755_hd.shtml'),
    ('《汉语拼音方案》', 'https://yywz.ecnu.edu.cn/1f/56/c30556a335702/page.htm'),
    ('《汉语拼音正词法基本规则》', 'https://www.htu.edu.cn/yw/2018/1008/c14252a129573/page.htm'),
]


class Sheet:
    def __init__(self, fonts):
        self.fonts = fonts
        self.ops = []

    def text(self, x, y, string, size=11, color=INK, bold=False, tones=None):
        self.ops.append(('text', x, y, string, size, color, bold, grouped_tones(string) if tones is None else tones))

    def width(self, string, size=11, bold=False):
        return sum(self.fonts[name].text_length(run, fontsize=size) for name, run in font_runs(string, bold))

    def lines(self, string, width, size, bold=False):
        result = []
        for part in string.splitlines() or ['']:
            line = ''
            for token in TOKEN.findall(part):
                if not line and token.isspace():
                    continue
                if line.strip() and self.width(line + token, size, bold) > width:
                    if token in CLOSING and len(line.rstrip()) > 1:
                        prev = TOKEN.findall(line.rstrip())
                        # Keep a closing mark with its preceding word or Chinese character.
                        if len(prev) > 1:
                            result.append(''.join(prev[:-1]).rstrip())
                            line = prev[-1] + token
                            continue
                    result.append(line.rstrip())
                    line = token.lstrip()
                else:
                    line += token
            if line:
                result.append(line.rstrip())
        return result

    def paragraph(self, x, y, value, width=WIDTH, size=11, line=17, color=INK, bold=False):
        tones = grouped_tones(value)
        start = 0
        for string in self.lines(value, width, size, bold):
            start = value.index(string, start) if tones else 0
            self.text(x, y + size, string, size, color, bold, {i-start for i in tones if start <= i < start+len(string)})
            start += len(string)
            y += line
        return y

    def rule(self, x, y, x2, y2, color=HAIR, width=0.7):
        self.ops.append(('rule', x, y, x2, y2, color, width))

    def box(self, x, y, x2, y2, fill=TINT, stroke=None):
        self.ops.append(('box', x, y, x2, y2, fill, stroke))

    def heading(self, y, text, size=14):
        self.text(L, y+size, text, size, FOREST, True)
        return y+size+7

    def pair(self, y, label, value, indent=60, size=11, gap=3, line=17):
        self.text(L, y+size, label, size-0.3, FOREST, True)
        return self.paragraph(L+indent, y, value, WIDTH-indent, size, line)+gap

    def frame(self, n, label, right, footer):
        self.text(L, 37, '拼音邮局', 11, FOREST, True)
        self.text(L+56, 37, ' /  '+label, 9, MUTE)
        self.text(R-self.width(right, 9), 37, right, 9, MUTE)
        self.rule(L, 47, R, 47, FOREST, 1.1)
        self.rule(L, 786, R, 786)
        self.text(L, 804, footer, 9, MUTE)
        number = f'{n:03d}'
        self.text(R-self.width(number, 10, True), 804, number, 10, FOREST, True)

    def paint(self, page, data, grid_docs, tone_docs):
        for name, blob in data.items():
            page.insert_font(fontname=name, fontbuffer=blob)
        for op in self.ops:
            tag, *args = op
            if tag == 'text':
                x, y, value, size, color, bold, tones = args
                index = 0
                for name, run in font_runs(value, bold):
                    colored = index in tones
                    # Keep one selectable Unicode glyph below the two-colour vector drawing.
                    page.insert_text((x,y),run,fontname=name,fontsize=size,color=color,render_mode=3 if colored else 0)
                    if colored:
                        rect = fitz.Rect(x-size/2, y-1.5*size, x+1.5*size, y+size/2)
                        page.show_pdf_page(rect, tone_docs[name, run], 0)
                    x += self.fonts[name].text_length(run, fontsize=size)
                    index += len(run)
            elif tag == 'rule':
                x,y,x2,y2,color,thick=args
                page.draw_line((x,y),(x2,y2),color=color,width=thick)
            elif tag == 'box':
                x,y,x2,y2,fill,stroke=args
                page.draw_rect((x,y,x2,y2),fill=fill,color=stroke,width=.7)
            elif tag == 'grid':
                rect, trace = args
                page.show_pdf_page(rect,grid_docs[trace],0)
            elif tag == 'link':
                rect, target = args
                if isinstance(target,int):
                    page.insert_link({'kind':fitz.LINK_GOTO,'from':rect,'page':target})
                else:
                    page.insert_link({'kind':fitz.LINK_URI,'from':rect,'uri':target})


def build_guide(fonts):
    p = Sheet(fonts)
    p.frame(1,'亲子教学手册','16 周 · 112 天','家庭拼音课程')
    p.text(L,98,'5～6 岁亲子课 · 家长使用页',11,RUST,True)
    p.text(L,152,'拼音邮局',40,FOREST,True)
    p.text(L,183,GUIDE_BLURB,17,MUTE)
    p.box(L,208,R,264)
    p.rule(L,208,L,264,FOREST,2)
    p.paragraph(L+13,217,INTRO,WIDTH-26,11.5,18)
    y=p.heading(287,'今天这十几分钟怎么过',16)
    for k,v in GUIDE_ITEMS:
        y=p.pair(y+3,k,v,indent=80,size=11.1,line=17.2)
    y=p.heading(y+15,'已经学过 yi、wu、yu，怎么接着学',16)
    y=p.paragraph(L,y+3,ADAPT,size=11.1,line=18)
    y=p.heading(y+14,'怎么看孩子是否读懂',16)
    y=p.paragraph(L,y+3,OBSERVE,size=11.1,line=18)
    y+=16
    for name,url in SOURCES:
        p.text(L,y,name,9.2,FOREST)
        p.ops.append(('link',fitz.Rect(L,y-11,L+p.width(name,9.2),y+3),url))
        y+=14
    if y>783: raise ValueError(f'使用页过长 {y}')
    return p


def build_contents(fonts,days):
    p=Sheet(fonts)
    p.frame(2,'亲子教学手册','课程检索','家庭拼音课程')
    p.text(L,100,'按周找课',29,FOREST,True)
    p.text(L,130,'点周主题可跳到该周。打印时，“开始页”就是 PDF 页码。',11,MUTE)
    p.box(L,151,R,178)
    for x,v in [(L+7,'周次'),(L+59,'这周一起学'),(R-106,'课程日'),(R-45,'开始页')]:
        p.text(x,169,v,10,FOREST,True)
    y=178
    for n,title in enumerate(WEEKS):
        first,last=n*7+1,n*7+7
        start=y
        titles=[]
        if n>=12:
            titles=list(dict.fromkeys(row['book'] for row in days[first-1:last]))[:2]
        p.text(L+7,y+19,f'第 {n+1} 周',10.4,INK,True)
        p.text(L+59,y+19,title,10.7)
        p.text(R-106,y+19,f'{first}–{last}',10.4)
        p.text(R-39,y+19,f'{first+2:03d}',10.4,FOREST,True)
        y+=28
        if titles:
            y=p.paragraph(L+59,y-2,'、'.join(f'《{s}》' for s in titles),WIDTH-170,8.8,13,MUTE)+3
        p.rule(L,y,R,y)
        p.ops.append(('link',fitz.Rect(L,start,R,y),first+1))
    y=p.paragraph(L,y+16,'每周末换一个新任务，看看哪些内容可以自己用出来。第 13 周起，小书连续三天读完；读到结尾，再翻回第一页把它连起来读。',size=10.1,line=15.5,color=MUTE)
    if y>777: raise ValueError(f'目录过长 {y}')
    return p


def grid_document(svg):
    # Resolve percentage dimensions and currentColor before converting the SVG.
    w,h=re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"',svg).groups()
    svg=svg.replace('width="100%"',f'width="{w}" height="{h}"').replace('currentColor','#829c90')
    with fitz.open(stream=svg.encode(),filetype='svg') as picture:
        return fitz.open(stream=picture.convert_to_pdf(),filetype='pdf')


def build_lesson(fonts,row,grids,scale):
    p=Sheet(fonts)
    d=row['day']; week=(d-1)//7+1
    p.frame(d+2,'每日教案',f'第 {week} 周 · {WEEKS[week-1]}','家长记录　□ 自己读　　□ 提示后读　　□ 下次再试')
    size=12*scale
    line=18.6*scale
    pad=10*scale
    p.text(L,80,f'第 {d} 天',12.5,RUST,True)
    title_size=min(23*scale, (WIDTH-83)*23 / max(p.width(row['title'],23,True),1))
    p.text(L+80,82,row['title'],title_size,FOREST,True)
    y=p.paragraph(L,96,'今天的小目标　'+row['goal'],size=size,line=line,color=MUTE)
    y=p.heading(y+pad,'一起玩',14*scale)
    separate = not row.get('envelopeReview') and d != 1
    if not separate:
        y=p.pair(y,'复习',row['review'],indent=43,size=size,line=line,gap=2*scale)
    for label,key in [('练习' if row.get('envelopeReview') else '新学','teach'),('游戏','game')]:
        y=p.pair(y,label,row[key],indent=43,size=size,line=line,gap=2*scale)
    if row.get('blends'):
        strip = '　'.join(' + '.join(b['parts'])+' → '+b['sound'] for b in row['blends'])
        y=p.pair(y,'换卡',strip,indent=43,size=size,line=line,gap=2*scale)
    if row.get('flips'):
        strip = '　'.join(f'{a} → {b}' for a,b in row['flips'])
        y=p.pair(y,'翻卡',strip,indent=43,size=size,line=line,gap=2*scale)
    if row.get('printChant'):
        y=p.pair(y,'口令',row['printChant'],indent=43,size=size,line=line,gap=2*scale)
    y+=pad
    readings=[(row['read'],row['meaning']),*row.get('extraPages',[])]
    story=row.get('book')
    if len(readings)>1: subtitle=f'《{story}》 · 共 {len(readings)} 页'
    elif story: subtitle=f'《{story}》 · 第 {row["page"]} 页'
    else: subtitle='先让孩子自己试一试'
    read_size = (17 if len(readings)>1 else 25)*scale
    read_line = read_size*1.48
    lines=[]
    for n,(read,_) in enumerate(readings,1):
        offset=36 if len(readings)>1 else 0
        strings=p.lines(read,WIDTH-26-offset,read_size,True)
        lines.append((n,strings))
    height=(28+sum(len(strings) for _,strings in lines)*read_line+7)
    p.box(L,y,R,y+height,fill=(.975,.985,.974),stroke=HAIR)
    p.rule(L+1,y+1,L+1,y+height-1,FOREST,1.5)
    p.text(L+12,y+16,'孩子指读',10.7,FOREST,True)
    p.text(R-12-p.width(subtitle,9),y+16,subtitle,9,MUTE)
    yy=y+24
    for n,strings in lines:
        if len(readings)>1: p.text(L+12,yy+read_size,f'第 {n} 页',8,MUTE)
        for string in strings:
            p.text(L+12+offset,yy+read_size,string,read_size,FOREST,True)
            yy+=read_line
    y+=height+4
    y=p.pair(y,'聊一聊',row['question'],indent=43,size=size,line=line,gap=2*scale)
    picks='  '.join(f'{chr(65+i)}. {v}' for i,v in enumerate(row['choices']))
    y=p.pair(y,'选一选',row['pick']+'　'+picks,indent=43,size=size,line=line,gap=2*scale)
    y=p.heading(y+pad,'写一写',14*scale)
    y=p.paragraph(L,y,row['write'],size=size,line=line)
    models = practice_models(row)
    aspects = [grids[model][0].rect.width / grids[model][0].rect.height for model in models]
    gh = min(68 * scale, WIDTH / sum(aspects))
    grid_end = L
    for model, aspect in zip(models, aspects):
        right_edge = grid_end + gh * aspect
        p.ops.append(('grid', fitz.Rect(grid_end, y+2, right_edge, y+2+gh), model))
        grid_end = right_edge
    # Continue the guides through the remaining width for another handwritten attempt.
    for k in (10,47,84,121):
        yy=y+2+k/131*gh
        p.rule(grid_end-0.5,yy,R,yy,HAIR,.54 if k==84 else .37)
    y+=gh+3
    y=p.heading(y+pad,'家长提示',14*scale)
    correct=row['correct']
    values=[('读文对照','　'.join(t[1] for t in readings)),
            ('回应参考',row['answer']+f'　选 {chr(65+correct)}（{row["choices"][correct]}）。'),
            ('独立试试',row['check']),('遇到卡点',row['help'])]
    if separate:
        values.append(('自选复习',row['review']))
    for a,b in values:
        y=p.pair(y,a,b,indent=57,size=size-.35,line=line-0.7,gap=1.5*scale)
    if y < 729:
        p.text(L,757,'孩子今天自己读出了',9,MUTE)
        p.rule(L+90,759,R,759)
    return p,y


def collect_text(days):
    # Include static copy as well as authored lesson text before font subsetting.
    source=Path(__file__).read_text(encoding='utf-8')
    plain=json.dumps(days,ensure_ascii=False)+source
    return ''.join(c for c in plain if c.isprintable() or c.isspace())


def main():
    parser=argparse.ArgumentParser(description='生成 112 天亲子教案 A4 手册')
    parser.add_argument('--output',type=Path,default=Path('pinyin-handbook.pdf'))
    parser.add_argument('--regular',type=Path)
    parser.add_argument('--bold',type=Path)
    args=parser.parse_args()
    days=load_days(ROOT/'data')
    phonics = json.loads((ROOT / 'data' / 'phonics.json').read_text(encoding='utf-8'))
    compile_practice({'days':days,'phonics':phonics})
    for row in days:
        if row.get('envelopeSound') or row.get('book'):
            continue
        targets = row.get('envelopeReview') or row.get('envelopeTargets') or [row.get('envelopeKey')]
        row['printChant'] = '　'.join(phonics[key]['chant'] for key in targets if key in phonics)
    chinese_text = ''.join(run for name, run in font_runs(collect_text(days), False) if name == 'Regular')
    data = {}
    for weight, path in [('Regular', args.regular), ('Bold', args.bold)]:
        bold = weight == 'Bold'
        data[weight] = font_data(font_path(path, bold), bold, chinese_text)
        data['Pinyin' + weight] = (ROOT / 'assets' / 'fonts' / f'PinyinPost-{weight}.ttf').read_bytes()
    fonts={k:fitz.Font(fontbuffer=blob) for k,blob in data.items()}
    tone_docs = {}
    for name in ('PinyinRegular', 'PinyinBold'):
        with TTFont(BytesIO(data[name])) as face:
            tone_docs.update({(name, vowel): tone_picture(face, vowel) for vowel in TONED_VOWELS})
    grid_docs={key:grid_document(svg) for key,svg in actual_grids(days).items()}
    pages=[build_guide(fonts),build_contents(fonts,days)]
    for row in days:
        for scale in [1,.96,.92,.88,.84,.8]:
            page,end=build_lesson(fonts,row,grid_docs,scale)
            if end<=777:
                pages.append(page)
                break
        else:
            raise ValueError(f"第 {row['day']} 天内容超过一页 ({end:.1f} pt)")
    output=args.output.resolve()
    output.parent.mkdir(parents=True,exist_ok=True)
    with fitz.open() as doc:
        for _ in pages:
            doc.new_page(width=W,height=H)
        for index,page in enumerate(pages):
            page.paint(doc[index],data,grid_docs,tone_docs)
        toc=[[1,'家长使用页',1],[1,'按周找课',2]]
        for i,title in enumerate(WEEKS):
            toc.append([1,f'第 {i+1} 周　{title}',i*7+3])
            for row in days[i*7:i*7+7]:
                toc.append([2,f"第 {row['day']} 天　{row['title']}",row['day']+2])
        doc.set_toc(toc)
        doc.set_metadata({'title':'拼音邮局 · 112 天亲子教学手册','subject':'5 岁亲子汉语拼音课程'})
        doc.save(output,garbage=4,deflate=True,deflate_fonts=True,use_objstms=1)
    for doc in grid_docs.values(): doc.close()
    for doc in tone_docs.values(): doc.close()
    print(f'已生成 {output}，共 {len(pages)} 页。')


if __name__=='__main__':
    main()
