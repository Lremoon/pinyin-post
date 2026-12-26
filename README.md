# 拼音邮局

给 5～6 岁孩子和家长的家庭拼音课，共 16 周、112 课。每次约 15～20 分钟，可以分两次。读完一页陌生的拼音，能拿对物品、做出动作或讲出发生了什么，就能看到孩子把读音和意思连起来了。

## 网慢时怎么上课

- 用[原网址](https://lremoon.github.io/pinyin-post/)就能继续学。信封、拼音、笔顺和教案先打开，图和声音按课准备。联网打开或刷新会重新获取网页和当课素材。普通上课只在当前页面复用图和声音，学习进度仍保留。没下完时点课号旁的「重试」。
- 提前备一周，在网络好时打开[第 3 周课程表](https://lremoon.github.io/pinyin-post/#weeks/3)，选好周次，点「保存本周」。看到「本周已存好」后，用同一台设备、同一个浏览器打开原网址，断网也能上这一周的课。保存课程不会推进学习记录。浏览器清理网站数据或回收空间后，可能需要重新保存。无痕窗口不适合长期保存。
- 如果上课的电脑连原网址也很难打开，可以提前在「家长手册」里下载[整套离线版](https://lremoon.github.io/pinyin-post/offline.html)（约 18 MB），把这个 HTML 文件拷到电脑上双击。单独的文件与网址各自记录进度，可以在家长手册导出、导入。家长示范、点词和小书整页朗读都随课程提供。外部真人视频和参考链接仍需联网。

## 今天怎样开始

- 刚开始学，从[第 1 课](https://lremoon.github.io/pinyin-post/#lesson/1/cover)打开信封。读过六个单韵母，可从[第 15 课](https://lremoon.github.io/pinyin-post/#lesson/15/cover)接上。u 和 ü 还容易混时，先试[第 13 课听辨](https://lremoon.github.io/pinyin-post/#lesson/13/listen)。
- 把一支笔和一块布放在手边。[第 15 课的换卡页](https://lremoon.github.io/pinyin-post/#lesson/15/blend)固定 b，让孩子自己点 ā、ō、ǐ、ù，也可以先把 b 拖到卡片上。拼完再点喇叭，听发音、看图。盖住图，读 bǐ 拿笔，读 bù 拿布。能自己换韵母就可以收工。
- 新课直接开始。第 15 课打开信封就看 b 的情境图，再看口形、换卡拼读、换声调。点口形图或「看真人示范」都能在卡内看视频，用下方的「下一张」翻页。
- 想回头练，从课程表进入[复习课](https://lremoon.github.io/pinyin-post/#reviews)。例如打开[第 14 课六个单韵母](https://lremoon.github.io/pinyin-post/#review/14)或[第 19 课 b、p、m、f](https://lremoon.github.io/pinyin-post/#review/19)。点「回原课」回到先前那一张卡。这条路径不会改写原课进度。新课教案里的复习建议收在「另选时间复习」里。
- 家长可以[对比 ō 和 ōu、试听六个单韵母的四声](https://lremoon.github.io/pinyin-post/#guide/sounds)。教单韵母 o 时，嘴唇保持圆形，结尾不用往 u 滑。bō 可以听完整音节。
- 想多玩，在听音页点右下角的回转箭头，换成同一声调的 bǎ、bǒ、bǐ、bǔ。同课的 ba、bo、bi、bu 还能各自换声调。第 16～18 课按同样的方法练 p、m、f，me 在「什么」里听轻声，fo 选常用的 fó。
- 第 53～55 课用翻卡重学 yi、wu、yu。试试[第 55 课](https://lremoon.github.io/pinyin-post/#lesson/55/flip)，点左边听 ǘ，点问号翻开 yú，再按喇叭比较两次。翻到下一组听 ǚ 和 yǔ。第 56 课读 yǔyī，帮小熊找雨衣。

孩子可按问号重听玩法，按喇叭听示范或问题。绿色圆箭头进入下一题，信封下方可以直接换活动。不会录音，也不自动判断口头发音。大人可在信封下方查看目标、讲法、小游戏和遇到困难时的提示，或直接点进某一张卡。课堂和教案里的笔顺每点一次写一笔，停住等孩子跟写。

小书先显示拼音。点一次词看音节，再点听整词。汉字和插图都可读完再开。听完问题，孩子自己选拼音答案。第 91、98、105、112 课初读时信封不显示内容插画。小书架共 12 本、31 页，见[插画说明](docs/story-illustrations.md)。最后可以讲讲《猫的帽子》，把三幅图按顺序排好。

[家长打印手册](docs/pinyin-handbook.pdf)共 114 页，包含用法、周目录和逐课教案。[前 84 课剪贴字卡](docs/pinyin-cards.pdf)每课一张 A4 纸，页码与课号相同。也可在教案上方点「打印字卡」单独印当天的卡。沿虚线剪开，先打乱再读。第 53～55 课把对应的卡片背靠背贴好再翻。查看[人教社修订说明](https://www.pep.com.cn/bks/xxyw/jzjd/202505/W020250531415592673618.pdf#page=5)和[本课的顺序、口诀与例字依据](docs/teaching-sources.md)。教材的 14 组拼音内容安排在前 12 周，课时、示例和家庭活动由本课程编排。

## 用 Mac 当家庭服务器

在终端进入解压后的 `pinyin-post` 目录。有 Python 3 的 Mac 可以运行：

```sh
python3 tools/serve.py --lan
```

Mac 浏览器打开 `http://localhost:8000`。手机或平板连同一个 Wi-Fi，打开终端显示的家庭地址。如果设备无法解析 Mac 名称，可在 Mac 的网络设置中查看当前 Wi-Fi 的 IPv4 地址，然后访问 `http://该地址:8000`。若端口已在使用，添加 `--port 8001`。按 Control-C 结束服务。只在本机使用时可省略 `--lan`，也可直接双击网页。

点「来上课」回到上次的卡片。题目会重新排，描写笔迹只在本次页面里保留。在「家长手册 → 在电脑上接着学」导入、导出进度，能在手机、Mac 和不同网址间接着学。局域网 HTTP 地址可以按课加载，浏览器的离线重开功能需要 HTTPS 或 localhost。直接双击仓库里的 `index.html` 会打开同目录的 `offline.html`，只拷走一个文件时请选 `offline.html`。

首次升级保留原浏览器的 v1 记录。旧第 11～18 课和 43～56 课的观察归入手册里的旧版记录，新版不自动勾选这些课。上次停在旧第 11～18 课的家庭，从「来上课」进入新版第 15 课。旧 43～49 课回到第 43 课，旧 50～56 课回到第 47 课。其余课保留原进度。

已有 v2 记录会在打开或导入时对齐到去掉课前复习后的卡片。原来停在复习题时直接进入本课第一张卡，停在换卡拼读时仍回到换卡拼读。已下载的整套离线版需要重新下载，需要离线使用的周次请重新点「保存本周」。

## 课程进度

| 周 | 孩子接触什么 | 在生活里怎么用 |
| --- | --- | --- |
| 1–2 | a、o、e、i、u、ü 和四声 | 听音选卡，对照口形区分 u、ü |
| 3–4 | b、p、m、f，d、t、n、l，两拼与轻声 | 叫家人名字，读懂两封取物信 |
| 5–6 | g、k、h，j、q、x，三拼和 ü 的拼写 | 读 guā、huā，比较 nǚ 和 jú |
| 7–8 | z、c、s，zh、ch、sh、r，最后 y、w 和 yi、wu、yu | 按“四只狮子”摆座位，读出雨衣 |
| 9–12 | 复韵母、特殊韵母 er、前后鼻韵母、标调 | 读懂开灯和影子动的两幕小戏 |
| 13–16 | 连词成句、跨页找线索、预测、复述、独读 | 读完整故事，回到原文说明理由，再换实体书 |

## 在 Git 仓库中继续

在 Mac 的终端运行 `git clone https://github.com/Lremoon/pinyin-post.git`，再用编辑器打开下载的目录。GitHub Pages 从 main 分支根目录发布。

- `data/days-*.json` 保存逐课内容，按每 28 天一份组织。修改教案和拼音小书优先编辑这些文件。
- `data/course.json` 保存 16 周的主题、目标、资料原文链接，以及每份资料怎样影响教学设计。
- `data/practice.json` 配置拼卡、听辨、选图、翻卡和语音提示。`tools/practice.py` 校验教材顺序并组装练习，`src/blend.js` 和 `src/practice.css` 负责儿童操作和显示。
- `src/app.js`、`src/style.css`、`src/template.html` 分别负责互动、排版、页面骨架。
- `src/envelope.js` 和 `src/envelope.css` 定义信封翻页、复习和收信动画。
- `src/handwriting.js` 定义小写拼音、四线三格和笔顺动画。`src/scenes.js` 和 `src/mouth.js` 保存情境插画与口形图。
- `data/phonics.json` 保存口诀和四声例字卡。每张例字卡的 `art` 对应一幅插画，例如 `set3/28` 表示第三组图集中从 0 起算的第 28 号图。
- `assets/examples/` 保存例字、小书封面和故事内页的 WebP 图集。`data/course.json` 的 `storyIllustrations` 按页关联故事与插画。
- `index.html` 内含全部教案、交互和拼音字体。`tools/web_media.py` 按首次使用的顺序把原音和单幅插图写入 `assets/media/`。每份 ZIP 存放约两周的新素材，共用提示和复习项目只存一次。`src/media.js` 通过 HTTP Range 合并读取本课所需的连续片段，边接收边按长度和 CRC 校验，在本页按需复用。不支持分段的服务器可回退到读取对应的完整压缩包。
- `sw.js` 联网优先获取新页面。只有点击「保存本周」才写入离线页面和图音。网络请求失败时才能使用已保存的副本，音频长度和校验值需要和页面清单相符。`offline.html` 单独嵌入全部音频和原始图集，双击不依赖服务器。

修改后在项目根目录运行：

```sh
python3 tools/build.py
git diff
```

日常构建用 Python 3.10 以上的标准库，会复用现有 ZIP 里来源和位置未变的图片，同时检查 112 天是否连续、每课字段、选择题答案和最后一本读本的页数。提交时一并保存源文件、两个生成的 HTML 和变动的素材包。开发时可直接查看 `offline.html`，或用 `python3 tools/serve.py` 在 localhost 验证按课加载。

替换原始图集、修改切图规则或从零重建 ZIP 时，`tools/web_tiles.cjs` 需要 Node.js 和 sharp。可临时安装到仓库外。

```sh
tile_deps="$(mktemp -d)"
npm install --prefix "$tile_deps" --no-save --no-package-lock sharp@0.34.5
NODE_PATH="$tile_deps/node_modules" python3 tools/build.py
```

更新字体时，在安装了 `fonttools[woff]` 的环境运行 `python3 tools/subset_pinyin_fonts.py /path/to/andika`，同时生成手册使用的 TTF 和网页使用的 WOFF2。

### 录音与练习检查

单韵母及其第一声使用大阪大学的真人示范，单韵母的二至四声和其余练习单音节选用密歇根州立大学 Tone Perfect 的真人录音。对比用的 ō、ōu 来自同一位发音人。i、u、ü 与写作 yi、wu、yu 的同调音共用录音。选段、署名、许可和制作步骤见[发音素材说明](docs/teaching-sources.md#单韵母真人录音)。素材仅用于非商业教学。

普通构建直接使用已收录的 MP3。需要重制真人录音时，安装 `numpy` 和支持 MP3 的 `soundfile`，按发音素材说明准备源文件。下列三条命令可以分开使用。没有指定的组保留原录音。完成后运行 `python3 tools/build.py`。

```sh
python3 tools/make_practice_audio.py --vowels /path/to/vowel-sources
python3 tools/make_practice_audio.py --syllables /path/to/tone-perfect
python3 tools/make_practice_audio.py --story-syllables /path/to/tone-perfect
```

可另装 `praat-parselmouth`，用 `python3 tools/check_pronunciation.py` 筛查练习单音节的声调走势、重复录音和部分声母的送气时长。检查针对本组发音人的录音，不能代替人工听辨或用于给孩子评分。

妈妈、爸爸、什么、音乐、雨衣、蝴蝶、狐狸七个整词使用 [Audio-CMN](https://github.com/hugolpz/audio-cmn/tree/3b48e380c5eb5d23c1d3d815d52c182a812c81c8) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez。录音来自 `64k/hsk`，原始 MP3 未改动，以 Base64 收入 `assets/audio/practice-clips.json` 和网页。“毛笔”、其余词句和口头问题使用预先制作的音频。合成部分来自 [Kokoro 中文模型](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 和 [MeloTTS](https://github.com/myshell-ai/MeloTTS)。制作时按词句指定发音，核对轻声、变调和多音字。个别词组由 Tone Perfect 单音依次示范。

构建时会把教案和小书中的每一页与录音对应起来。修改指读条或问句时，请同时核对 `assets/audio/reading-plan.json` 与实际音频。`printed` 保留课本写法，`pinyin` 记录连读的实际读音，`prefix` 列出先单独示范的音节。第 18 课的 fà、fó、fú 等单音按卡片直接播放，不交给设备临时猜读。

重建七个整词时，先准备 Audio-CMN 和解压的 [vits-melo-tts-zh_en](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-melo-tts-zh_en.tar.bz2)，在安装了 `numpy`、`soundfile` 和 `sherpa-onnx` 的环境重建。可选 `--asr` 指向解压的 `sherpa-onnx-paraformer-zh-small-2024-03-09`，需另装 `pypinyin`。命令默认保留“毛笔”、提示语和问题。显式使用 `--refresh-prompts` 会重新合成提示与问题，需要复核并更新朗读稿。`--asr` 只在制作时筛查漏音和混音，不处理孩子的声音。

```sh
python3 tools/make_practice_audio.py /path/to/audio-cmn /path/to/vits-melo-tts-zh_en
python3 tools/build.py
python3 tools/check_practice.py
python3 tools/check_reading.py
python3 tools/check_loading.py
python3 tools/check_stroke_playback.py
```

浏览器检查依赖 Playwright 和 Chromium，笔顺测试还需 Pillow。可加 `--browser "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` 指定本机 Chrome。安装了 Playwright WebKit 时，可另跑 `python3 tools/check_practice.py
python3 tools/check_reading.py --webkit`。检查包括旧版记录、听音重播、选错重试、拼读结果、初读遮盖及手机和电脑布局。

`check_loading.py` 会启动临时本机服务并验证第 15 课的请求大小、普通刷新不自动缓存、断网新开标签、整周保存、恢复联网、半途断线和代理忽略分段请求。Chromium 的首次打开按 1 Mbps、150 毫秒延迟模拟，WebKit 用 `--webkit` 验证功能。加 `--url https://lremoon.github.io/pinyin-post/` 可再验一次公网。运行 `check_practice.py --url http://localhost:8000/` 可逐课核对实际用到的图和声音是否都列入保存清单。

### 逐课字段

`goal` 是当天可观察的目标，`review / teach / game / write` 是家长可直接使用的指引。`trace` 是四线格范字。一课有多个要写的范字时，用 `writeModels` 按教学顺序列出，两个书写入口和打印教案都会读取。`read / meaning` 是拼音和对应意思，`spoken` 用于指定普通话语音朗读的汉字（空值表示家长示范，读本使用完整中文正文）。`question / answer` 是读后问题与可接受的回答。`pick / choices / correct` 定义选卡游戏，答案索引从 0 开始。`check / help` 分别是独立尝试与遇到困难时的提示。

`challenge` 保存口头问题、正确拼音和干扰项，展示时打乱顺序。`transfer` 是同声调的选练，`join` 用短横线标出拼读前的各部分，`flip` 保存同音的两种写法。

第 85 天起，`book` 和 `page` 把日课串成故事。第 112 天的 `extraPages` 按顺序存放独读小书的后续三页。课堂有意把教学卡拆出的音与读本正常的连写形式区分开。带调正文使用 Unicode，将数据保存为 UTF-8。

### 重新生成手册和字卡（可选）

上课和运行网页只用上面的成品。若要重新制作打印手册，准备 Node.js、支持简体中文和拼音的字体，以及安装 PyMuPDF 和 FontTools 的 Python 环境：

```sh
python3 tools/make_handbook.py --output docs/pinyin-handbook.pdf
python3 tools/make_cards.py
```

字卡脚本用 Playwright 和 PyMuPDF 逐课导出网页版的打印布局，需要先生成网页。可用 `--browser` 指定 Chrome。手册脚本优先查找 Noto Sans CJK 或 macOS 系统中文字体，也可用 `--regular` 和 `--bold` 指定字体路径。PDF 的前两页是家长使用指南和周目录，此后第 N 天在 PDF 第 N+2 页。

