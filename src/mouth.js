/* Original teaching drawings. Paths and diagrams are authored for 拼音邮局.
 * Geometric poses show typical gestures, not measured anatomical contours.
 * The published research and external demonstrations are listed below.
 */
(() => {
  'use strict';

  const sources = [
    {title:'大阪大学 · 真人口形示范（正面和侧面）', url:'https://el.minoh.osaka-u.ac.jp/flit/public/zh/pncat/index.html', use:'世界语言研究中心制作，郭修静监修。点表格里的音，再播放视频，可切换男女示范。声母放在音节中演示，如 b 用 ba；i、u、ü 分别点 yi、wu、yu。原站标注 CC BY-NC-SA 2.1 JP。'},
    {title:'《语言艺术训练》第二版 · 单韵母', url:'https://www.tup.tsinghua.edu.cn/upload/books/yz/074983-03.pdf#page=30', use:'清华大学出版社。六个基础元音、舌尖元音及 er 的舌位与唇形。'},
    {title:'《普通话职业能力培训教程》· 普通话基础知识', url:'https://www.tup.tsinghua.edu.cn/upload/books/yz/084825-01.pdf#page=19', use:'清华大学出版社。声母的发音部位、方法及复韵母连续滑动的动作。'},
    {title:'《普通话语音系统小常识》', url:'https://thyy.sthu.edu.cn/27/74/c945a10100/page.htm', use:'上海师范大学天华学院。单韵母对比、复韵母动程以及 iu、ui 的省写。'},
    {title:'《普通话语音基础知识（6）——鼻韵母的发音》', url:'https://www.gsjtxy.edu.cn/jcjxb/content/169/t202427-169-17083.html', use:'甘肃交通职业技术学院。前、后鼻音收尾，ian、iong 等韵母的实际口腔动作。'},
    {title:'《汉语普通话发音教程》原版介绍', url:'https://hkupress.hku.hk/Books/Series/d-HKU?limit=80&order=ASC&product_id=1513&sort=p.price', use:'孔江平编。北京大学实验室 X 光资料制作的动作教材，涵盖 21 个声母和 39 个韵母。此链接为香港大学出版社发行页面。'},
    {title:'现代教育研究社 · 真人与动画示范介绍', url:'https://www.mers.hk/resource/primary/chinese/chin_mandarin.php', use:'原出版者的资料页介绍含 6 个单韵母、2 个特殊韵母及 21 个声母的真人影片与模拟动画。'}
  ];

  // The sagittal section faces left. Coordinates share the same upper palate.
  // Each open contour runs from the tongue tip to its posterior slope.
  const contours = {
    low:'M54 94 Q77 100 96 96 Q120 91 131 97 Q146 101 148 116',
    midBack:'M54 77 Q76 82 96 68 Q114 49 129 52 Q144 54 147 81 L149 115',
    highBack:'M54 75 Q76 79 99 62 Q117 46 129 46 Q144 47 147 77 L149 115',
    highFront:'M54 75 Q62 74 70 57 Q80 44 92 43 Q112 42 128 60 Q146 73 149 115',
    openFront:'M54 80 Q68 74 82 62 Q98 53 116 65 Q143 77 149 115',
    midFront:'M54 76 Q65 75 76 59 Q91 48 105 53 Q134 61 149 115',
    central:'M54 79 Q72 81 88 68 Q108 57 125 68 Q145 82 149 115',
    neutral:'M54 78 Q76 79 94 70 Q116 61 130 75 Q147 91 149 115',
    dentalTouch:'M55 66 Q65 74 86 75 Q107 64 125 72 Q142 81 149 115',
    dentalGap:'M55 70 Q70 74 86 75 Q108 64 125 71 Q143 82 149 115',
    ridgeTouch:'M65 52 Q62 61 71 68 Q85 72 101 64 Q127 55 140 81 Q149 98 149 115',
    retroTouch:'M85 41 Q81 48 74 57 Q71 63 82 69 Q91 73 105 66 Q132 58 143 89 L149 115',
    retroGap:'M85 46 Q82 53 76 59 Q72 66 85 70 Q99 71 110 66 Q136 63 149 115',
    bladeTouch:'M54 77 Q65 71 72 52 Q80 42 95 39 Q112 37 124 55 Q145 72 149 115',
    bladeGap:'M54 77 Q65 71 72 55 Q82 45 96 43 Q114 41 128 60 Q146 77 149 115',
    velarTouch:'M54 75 Q77 82 100 62 Q120 43 134 46 Q142 48 145 57 Q149 77 149 115',
    velarGap:'M54 78 Q77 81 100 66 Q120 49 134 51 Q145 54 147 70 L149 115',
    rhotic:'M84 50 Q78 54 76 61 Q74 66 84 70 Q99 75 113 68 Q139 64 149 115'
  };

  // Half-width and half-height of the visible opening, plus closure type.
  const lipShapes = {
    wide:[35,26], round:[21,14], tinyRound:[12,9], spread:[37,4], loose:[32,8],
    open:[35,17], middle:[29,10], parted:[28,5], shut:[32,0], teeth:[28,3]
  };
  // Pose = front lip shape, sagittal contour, jaw opening, focus, child cue.
  const poses = {
    a:['wide','low',32,'嘴张大，舌头低','放松下巴，让嘴巴张大。舌头平平地躺在下面。'],
    o:['round','midBack',17,'嘴唇圆，舌后部抬起','把嘴唇围成一个圆。舌头后半部抬一点，保持这个口形。'],
    e:['loose','midBack',13,'嘴唇自然展开','嘴唇自然放松，留一道缝。舌头后半部轻轻抬起。'],
    i:['spread','highFront',8,'嘴角展开，舌前部抬高','像微笑一样把嘴角向两边展开。舌面前部抬高，留一道小缝。'],
    u:['tinyRound','highBack',7,'小圆嘴，舌后部高','把嘴唇向前拢成小孔，让舌头后半部抬高。'],
    ü:['tinyRound','highFront',7,'小圆嘴，舌前部高','先摆好 i 的舌头，保持舌面前部抬高，再把嘴唇轻轻撮圆。'],
    'ê':['open','openFront',19,'嘴打开，舌头靠前','嘴打开一些，舌面在前面，像“耶”的后半段。'],
    eiStart:['loose','midFront',12,'嘴角自然展开','舌面前半部轻轻抬起，嘴角放松。'],
    ouStart:['round','midBack',15,'嘴唇略圆','从半开的圆唇起步，注意嘴唇接下来的变化。'],
    center:['loose','central',14,'嘴唇和舌头放松','嘴唇自然分开一点，舌头居中，声音轻轻滑过。'],
    ongStart:['round','highBack',11,'嘴略圆，舌后部抬起','嘴唇保持圆形，从接近 u 的声音往后鼻音滑。'],
    er:['loose','rhotic',15,'舌尖轻轻上翘','嘴巴自然打开一点，舌尖向上轻翘，一口气发出“儿”。'],
    nEnd:['parted','ridgeTouch',7,'舌尖贴上齿龈','舌尖贴住上门牙后面的小坡，声音从鼻子出来，到这里收住。','nose'],
    ngEnd:['parted','velarTouch',8,'舌后部贴软腭','舌尖放松，舌头后面抬起来贴住软腭，让声音从鼻子出来。','nose'],
    dentalVowel:['parted','dentalGap',6,'舌尖平着，留小缝','保持平舌的位置，让声音接着响，整读这个音节。'],
    retroVowel:['parted','retroGap',8,'舌尖微翘，留小缝','保持翘舌的位置，让声音接着响，整读这个音节。']
  };
  const initials = {
    b:['shut','neutral',0,'双唇合起','两片嘴唇先碰在一起，再很轻地打开，气一下就出来。'],
    p:['shut','neutral',0,'双唇合起，再送一口气','先合上双唇，突然打开。把手放在嘴前，能感觉到比 b 强的气。'],
    m:['shut','neutral',0,'闭嘴唇，从鼻子发声','轻轻合上双唇，哼一声。鼻子附近会有一点振动。','nose'],
    f:['teeth','neutral',5,'上牙轻挨下唇','上门牙轻轻挨着下嘴唇，让气从它们之间的缝里擦出来。'],
    d:['parted','ridgeTouch',7,'舌尖贴上齿龈','舌尖碰上门牙后面的小坡，随即松开，送出轻短的一声。'],
    t:['parted','ridgeTouch',7,'舌尖贴住，再送气','舌尖碰上门牙后面的小坡，松开时送出一口明显的气。'],
    n:['parted','ridgeTouch',7,'舌尖贴住，声音走鼻子','舌尖贴上门牙后面的小坡，先让气从鼻子出来。','nose'],
    l:['parted','ridgeTouch',7,'舌尖贴住，气从两边走','舌尖贴在上门牙后面的小坡，舌头两侧放开，让气从旁边出来。'],
    g:['parted','velarTouch',8,'舌后部贴软腭','抬起舌头后半部碰一碰嘴巴后面的软腭，再轻轻放开。'],
    k:['parted','velarTouch',8,'舌后部贴住，再送气','抬起舌头后半部贴住软腭，放开时送一口明显的气。'],
    h:['parted','velarGap',10,'舌后部和软腭留缝','让舌头后半部靠近软腭，留一道小缝，让气流擦过。'],
    j:['spread','bladeTouch',6,'舌面前部靠上','舌尖轻抵下门牙内侧，舌面前部贴近硬腭前部，松开一条小缝，让气擦出来。'],
    q:['spread','bladeTouch',6,'舌面前部靠上，再送气','舌尖轻抵下门牙内侧，舌面前部贴近硬腭前部，放开时送出较强的气流。'],
    x:['spread','bladeGap',7,'舌面前部留小缝','舌尖在下门牙里侧，舌面前部靠近硬腭前部，留一道窄缝让气出来。'],
    z:['parted','dentalTouch',6,'舌尖平着碰上齿背','舌尖平着碰一下上门牙背面，再松开一条窄缝，让气轻轻挤出来。'],
    c:['parted','dentalTouch',6,'舌尖平着触齿，再送气','舌尖平着碰上门牙背面，打开一条缝时，送出比 z 强的气。'],
    s:['parted','dentalGap',6,'舌尖平着留细缝','舌尖接近上门牙背面，留出细缝，让气一直擦出来。'],
    zh:['parted','retroTouch',8,'舌尖翘起，触及上腭','舌尖轻翘，碰到上齿龈后方，再松开一条缝让气擦出来。'],
    ch:['parted','retroTouch',8,'舌尖翘起，再送气','舌尖轻翘，碰到上齿龈后方，松开时送出一口较强的气。'],
    sh:['parted','retroGap',8,'舌尖翘起，留一道缝','舌尖轻翘，靠近上齿龈后方，留出一条缝让气擦出来。'],
    r:['parted','retroGap',8,'舌尖微翘，喉咙发声','可试着把舌尖轻轻抬起，靠近上齿龈后方。让喉咙振动发声。']
  };

  const paths = {
    ai:['a','i'], ei:['eiStart','i'], ao:['a','u'], ou:['ouStart','u'],
    iu:['i','ouStart','u'], ui:['u','eiStart','i'], ie:['i','ê'], üe:['ü','ê'],
    ia:['i','a'], ua:['u','a'], uo:['u','o'], iao:['i','a','u'], uai:['u','a','i'],
    an:['a','nEnd'], en:['center','nEnd'], in:['i','nEnd'], un:['u','center','nEnd'], ün:['ü','nEnd'],
    ang:['a','ngEnd'], eng:['center','ngEnd'], ing:['i','ngEnd'], ong:['ongStart','ngEnd'],
    ian:['i','ê','nEnd'], uan:['u','a','nEnd'], üan:['ü','ê','nEnd'], iang:['i','a','ngEnd'],
    uang:['u','a','ngEnd'], ueng:['u','center','ngEnd'], iong:['ü','ngEnd']
  };
  const spelling = {
    y:'i', w:'u', yi:'i', wu:'u', yu:'ü', ye:'ie', yue:'üe', yuan:'üan', yin:'in', yun:'ün', ying:'ing',
    ya:'ia', yao:'iao', you:'iu', yan:'ian', yang:'iang', yong:'iong',
    wa:'ua', wo:'uo', wai:'uai', wei:'ui', wan:'uan', wen:'un', wang:'uang', weng:'ueng',
    iou:'iu', uei:'ui', uen:'un'
  };
  const special = {
    zi:['z','dentalVowel'],ci:['c','dentalVowel'],si:['s','dentalVowel'],
    zhi:['zh','retroVowel'],chi:['ch','retroVowel'],shi:['sh','retroVowel'],ri:['r','retroVowel']
  };
  const notes = {
    ai:'从张开滑向较扁的口形，尾音轻轻收住。',ei:'从轻轻展开的嘴形滑向 i，尾音很短。',
    ao:'从张开的口形滑向圆唇，结尾轻轻收圆。',ou:'先把嘴唇围成圆，再把圆口轻轻收小。',
    iu:'这个韵母的完整写法是 iou。嘴角先展开，经过圆唇，再轻轻收小。',
    ui:'这个韵母的完整写法是 uei。嘴唇从圆到展，中间的声音短，最后轻收。',
    un:'这个韵母的完整写法是 uen。圆唇起步，最后用舌尖收住。',
    ie:'从 i 自然滑开，结尾像“耶”的后半段，舌头靠前。',üe:'从 ü 自然滑开，结尾像“月”的后半段。',
    iong:'起头舌面前部高、嘴唇圆，舌位往后滑动，舌后部抬起收住鼻音。',
    y:'y 在这里用 yi 的开头口形来示范。嘴角展开，舌面前部抬起。',
    w:'w 在这里用 wu 的开头口形来示范。嘴唇撮圆，舌面后部抬起。',
    yi:'整体读“衣”，嘴角展开。',wu:'整体读“乌”，嘴唇向前围成小圆。',yu:'整体读“鱼”，里面的 u 表示 ü，发音保持小圆唇、前高舌。',
    ye:'整体读“椰”，嘴角先展开，再自然滑开。',yue:'整体读“月”，从 ü 的小圆唇自然滑开。',
    yuan:'整体读“圆”。起头嘴唇圆，稍稍展开，最后舌尖收住。',yin:'整体读“音”，最后让舌尖收住。',
    yun:'整体读“云”，从 ü 的圆唇起步，最后让舌尖收住。',ying:'整体读“英”，最后让舌后部抬起收住。'
  };
  const pose = key => initials[key] || poses[key];
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function normalized(value) {
    return String(value || '').toLowerCase().trim().replace(/ɑ/g,'a').replace(/ɡ/g,'g')
      .replace(/u:/g,'ü').replace(/v/g,'ü').normalize('NFD')
      .replace(/[\u0304\u0301\u030c\u0300]/g,'').normalize('NFC');
  }
  function sequence(key) {
    if (key==='ng') return ['ngEnd'];
    if (special[key]) return special[key];
    const word = spelling[key] || key;
    if (pose(word)) return [word];
    if (paths[word]) return paths[word];
    const split = /^(zh|ch|sh|[bpmfdtnlgkhjqxzcsr])(.+)$/.exec(word);
    if (!split || !initials[split[1]]) return [];
    const initial = split[1];
    let ending = split[2];
    if (['j','q','x'].includes(initial) && ending.startsWith('u')) ending = 'ü' + ending.slice(1);
    if (poses[ending]) return [initial,ending];
    return paths[ending] ? [initial,...paths[ending]] : [];
  }

  function frontImage(shape, title) {
    const [w,h] = lipShapes[shape];
    const ink='#774454',lip='#da737a',edge='#934d5a',inside='#683646';
    const left=84-w, right=84+w, y=61;
    const seam=`M${left} ${y} Q67 ${y-2} 84 ${y+1} Q101 ${y-2} ${right} ${y}`;
    let anatomy;
    if (shape==='shut') {
      anatomy=`<path d="M44 59 Q61 53 75 51 Q82 53 84 54 Q92 50 97 51 Q111 54 124 59 Q106 76 85 76 Q61 76 44 59Z" fill="${lip}" stroke="${edge}" stroke-width="1.9"/><path d="${seam}" fill="none" stroke="${ink}" stroke-width="2.7"/>`;
    } else if (shape==='teeth') {
      anatomy=`<path d="M45 58 Q68 48 83 51 Q100 47 123 58 Q110 76 84 76 Q57 76 45 58Z" fill="${lip}" stroke="${edge}" stroke-width="2"/><path d="M55 58 Q84 53 113 58 L110 64 Q83 72 58 64Z" fill="#fffaf1" stroke="${ink}" stroke-width="1.4"/><path d="M73 56v9m12-9v10m12-10v9" stroke="#bda995" stroke-width="1.2"/><path d="M53 63 Q82 67 115 62 Q99 75 82 74 Q63 73 53 63Z" fill="${lip}" stroke="${edge}" stroke-width="1.6"/>`;
    } else {
      const halfWidth = w + (w<24?9:6);
      const hole=`M${left} ${y} C${left+w*.16} ${y-h*1.22} ${right-w*.16} ${y-h*1.22} ${right} ${y} C${right-w*.14} ${y+h*1.32} ${left+w*.14} ${y+h*1.32} ${left} ${y}Z`;
      anatomy=`<path d="M${84-halfWidth} 61 C${84-halfWidth+4} ${56-h*1.18} 72 ${54-h} 84 ${57-h} C98 ${53-h} ${84+halfWidth-4} ${56-h*1.15} ${84+halfWidth} 61 C${84+halfWidth-4} ${73+h} ${84-halfWidth+4} ${73+h} ${84-halfWidth} 61Z" fill="${lip}" stroke="${edge}" stroke-width="2"/><path d="${hole}" fill="${inside}"/>`;
      if (shape==='wide' || shape==='open') {
        anatomy+=`<path d="M${left+w*.30} ${y-h*.66} Q84 ${y-h*1.15} ${right-w*.30} ${y-h*.66} Q83 ${y-h*.37} ${left+w*.30} ${y-h*.66}Z" fill="#fff9ec"/><path d="M${left+w*.30} ${y+h*.63} Q85 ${y+h*.22} ${right-w*.31} ${y+h*.63} Q85 ${y+h*1.12} ${left+w*.30} ${y+h*.63}Z" fill="#e89194"/>`;
      } else if (shape==='spread') {
        anatomy+=`<path d="M${left+10} 60 Q84 56.5 ${right-10} 60 Q84 62.5 ${left+10} 60Z" fill="#fff8eb"/>`;
      }
    }
    return `<svg role="img" aria-label="${escapeHtml(title)}，正面唇形" width="100%" viewBox="0 0 168 112" xmlns="http://www.w3.org/2000/svg"><title>正面唇形</title><path d="M17 8 Q15 68 48 93 Q64 104 84 106 Q104 104 120 93 Q153 68 151 8" fill="#ffead7" stroke="#cfaa91" stroke-width="1.8"/><path d="M69 20 Q77 26 84 22 Q92 26 99 20" stroke="#c0957f" stroke-width="2.5" fill="none" stroke-linecap="round"/>${anatomy}</svg>`;
  }
  function sideImage(p,title) {
    const [shape,contour,gap,,,route]=p;
    const bottom=67+gap, round=['tinyRound','round'].includes(shape), out=round?23:32;
    const tongue=contours[contour];
    const frontTip=Number(tongue.match(/^M(\d+)/)[1]);
    const tongueTipHeight=Number(tongue.match(/^M\d+ (\d+)/)[1]);
    const curled=['retroTouch','retroGap','rhotic'].includes(contour);
    const tongueBase=curled
      ? `Q139 127 124 117 Q95 97 69 88 Q55 83 62 68 Q68 53 ${frontTip} ${tongueTipHeight}Z`
      : `Q141 125 129 119 Q109 ${bottom+17} 82 ${bottom+11} Q${frontTip+3} ${bottom+7} ${frontTip} ${tongueTipHeight}Z`;
    const lipLower=shape==='teeth'?61:bottom;
    const nose=route==='nose'
      ? '<path d="M153 98 Q161 79 157 61 Q153 42 139 34 Q106 16 77 29 Q57 35 41 41" fill="none" stroke="#167d83" stroke-width="2.7" stroke-dasharray="4 3"/><path d="m47 34-8 8 11 1" fill="none" stroke="#167d83" stroke-width="2.7" stroke-linecap="round"/>' : '';
    return `<svg role="img" aria-label="${escapeHtml(title)}，口腔侧面，嘴唇朝左，红色为舌头" width="100%" viewBox="0 0 190 130" xmlns="http://www.w3.org/2000/svg"><title>侧面看舌头</title><g stroke-linejoin="round" stroke-linecap="round"><path d="M59 3 C60 16 52 22 46 30 Q41 35 29 37 Q21 42 29 46 Q35 48 42 44 L43 53 Q38 57 ${out} 60 Q${out-5} 65 ${out+4} 67 L42 67 L41 ${bottom} Q${out+1} ${bottom-1} ${out} ${bottom+3} Q${out+4} ${bottom+8} 43 ${bottom+9} Q42 ${bottom+17} 50 ${bottom+19} Q69 ${bottom+28} 93 ${bottom+20} Q119 ${bottom+16} 128 127 L176 127 L175 6 Q127 1 59 3Z" fill="#ffe5ce" stroke="#b58a72" stroke-width="2"/><path d="M43 43 Q61 37 73 27 Q92 15 119 21 Q143 27 151 43 Q137 34 118 31 Q94 28 79 35 Q63 42 43 43Z" fill="#efc1a8" stroke="#c89983" stroke-width="1.2"/><path d="M${out+3} 67 L49 65 Q57 63 62 55 C74 40 96 36 112 38 Q131 38 142 47 Q151 51 153 60 Q155 64 157 60 Q161 54 158 48 Q166 64 164 81 L157 120 Q140 125 117 ${bottom+17} Q83 ${bottom+14} 54 ${bottom+5} L${out+3} ${lipLower}Z" fill="#fffaf0"/><path d="M56 65 C61 51 77 39 96 38 Q124 34 142 47 Q151 51 153 60 Q156 65 157 59" fill="none" stroke="#986a73" stroke-width="2.6"/><path d="M48 59 Q52 56 57 58 L57 65 Q55 69 51 69 L49 66Z" fill="#fffef6" stroke="#a89686" stroke-width="1.2"/><path d="M48 ${bottom+2} L52 ${bottom-2} Q55 ${bottom-4} 57 ${bottom} L58 ${bottom+6} L50 ${bottom+7}Z" fill="#fffef6" stroke="#a89686" stroke-width="1.2"/><path d="${tongue} ${tongueBase}" fill="#de838a" stroke="#984b60" stroke-width="2.5"/><path d="M42 56 Q35 61 ${out+2} 62 Q${out-1} 64 ${out+4} 66 L48 64" fill="#d67c7f" stroke="#a25763" stroke-width="1.7"/><path d="M${out+3} ${lipLower} Q${out+5} ${lipLower+4} 48 ${lipLower+3}" fill="none" stroke="#ad5965" stroke-width="2.4"/>${nose}</g></svg>`;
  }

  for (const table of [poses,initials,paths,special,notes,spelling]) Object.setPrototypeOf(table,null);

  function stagePose(stages,index) {
    const name=stages[index];
    const p=pose(name).slice();
    if (index>0 && (name==='nEnd'||name==='ngEnd')) {
      const previous=stages[index-1];
      if (previous==='ongStart'||previous==='ü') p[0]=previous==='ü'?'tinyRound':'round';
      if (previous==='i') p[0]='spread';
    }
    return p;
  }

  function childDiagram(key,stages) {
    const single=stages.length===1;
    const columns=stages.length<=3?`repeat(${stages.length}, minmax(0,1fr))`:'repeat(auto-fit,minmax(min(100%,7.5rem),1fr))';
    const viewStyle='display:grid;min-width:0;align-content:end;justify-items:center';
    const labelStyle='font-size:.88rem;line-height:1.35;color:#625059';
    const cards=stages.map((stage,i)=>{
      const p=stagePose(stages,i);
      const name=single?'':i===0?'开始':i===stages.length-1?'收尾':'滑过';
      const views=single?'minmax(0,1fr) minmax(0,1.12fr)':'minmax(0,1fr)';
      return `<div style="min-width:0;box-sizing:border-box;border:1px solid #e6d6c9;border-radius:.8rem;background:#fffaf3;padding:.4rem;text-align:center">${name?`<div style="font-size:.92rem;font-weight:700;line-height:1.35;margin-bottom:.15rem;color:#51444c">${name}</div>`:''}<div style="display:grid;grid-template-columns:${views};align-items:end;gap:.16rem"><div style="${viewStyle}">${frontImage(p[0],p[3])}${single?`<span style="${labelStyle}">正面</span>`:''}</div><div style="${viewStyle}">${sideImage(p,p[3])}${single?`<span style="${labelStyle}">侧面</span>`:''}</div></div></div>`;
    }).join('');
    return `<figure class="articulation-diagram articulation-child" aria-label="${escapeHtml(key)} 的发音动作，课程自绘正面和侧面示意" style="box-sizing:border-box;display:grid;grid-template-columns:${columns};gap:.28rem;width:100%;max-width:${single?'30rem':'44rem'};min-width:0;margin:.2rem auto">${cards}</figure>`;
  }

  function mouthDiagram(value,options={}) {
    const key = normalized(value);
    if (!/^[a-züê]+$/.test(key)) return '';
    const stages=sequence(key);
    if (!stages.length) return '';
    if (options && options.child) return childDiagram(key,stages);
    const isSpecial=Boolean(special[key]);
    const nasal=stages.at(-1)==='nEnd' || stages.at(-1)==='ngEnd';
    const fallback=stages.length===1 ? '' : nasal ? '一口气往后读，最后让鼻音轻轻收住。' : '把前后的动作连起来，中间不停顿，读出一个音节。';
    const cue=notes[key] || (isSpecial?'看完动作，合在一起读整个音节。这里的 i 随前面的舌位发音。':fallback);
    const grid='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);align-items:end;gap:.35rem;text-align:center;color:#51464b';
    const cards=stages.map((s,i)=>{
      const p=stagePose(stages,i);
      const heading=stages.length>1?`${i+1} · ${p[3]}`:p[3];
      const labels=s==='nEnd'||s==='ngEnd'?'鼻音收尾':'口腔侧面';
      const caption= (s==='i'||s==='u') && i>0 && i===stages.length-1 && (['ai','ei','ui','iu','ao','ou','iao','uai','uei','iou'].includes(spelling[key]||key))
        ? '朝这个口形轻轻收尾，声音连在一起。' : p[4];
      return `<section style="min-width:0;padding:.72rem .7rem .6rem;border:1px solid #e6d6c9;border-radius:.85rem;background:#fffaf3"><strong style="color:#362c36">${heading}</strong><div style="${grid}"><div>${frontImage(p[0],p[3])}<small>正面嘴形</small></div><div>${sideImage(p,p[3])}<small>${labels}</small></div></div><p style="margin:.55rem 0 .1rem;font-size:1rem;line-height:1.6">${caption}</p></section>`;
    }).join('');
    return `<figure class="articulation-diagram" style="margin:.65rem 0" aria-label="${escapeHtml(key)} 的发音口形"><figcaption style="margin-bottom:.45rem"><strong>${escapeHtml(key)} 的发音动作</strong> · 课程自绘示意</figcaption>${cue?`<p style="margin:.2rem 0 .65rem">${cue}</p>`:''}<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:.5rem">${cards}</div><small style="display:block;color:#594d51;margin:.4rem 0">侧面图中，嘴唇朝左，粉红色是舌头。${stages.some(s=>pose(s)[5]==='nose')?'蓝色虚线表示鼻腔气流。':''}</small></figure>`;
  }

  // The original public catalogue is data/movie/movielist.js on the Osaka
  // University course page. IDs are its file IDs, not phonetic guesses.
  // Match the speaker in the isolated vowel examples and the parent comparison.
  const osakaSamples = new Map();
  const vowelDemos = new Set(["a","o","e","yi","wu","yu","ou"]);
  const osakaRoot='https://el.minoh.osaka-u.ac.jp/flit/public/zh/pncat/data/movie/flv/';
  const consonantSamples='ba pa ma fa da ta na la ga ka ha ji qi xi zhi chi shi ri zi ci si'.split(' ');
  const finalSamples='a ai ao an ang e er ei en eng o ou ong yi ya yao yan yang ye yin ying you yong wu wa wai wan wang wei wen weng wo yu yuan yue yun'.split(' ');
  for (const [prefix,samples] of [['s',consonantSamples],['y',finalSamples]]) {
    samples.forEach((sample,i)=>osakaSamples.set(sample,`${vowelDemos.has(sample)?"m":"f"}-${prefix}${String(i+1).padStart(2,'0')}`));
  }
  const sourceAliases=Object.assign(Object.create(null),{
    b:'ba',p:'pa',m:'ma',f:'fa',d:'da',t:'ta',n:'na',l:'la',g:'ga',k:'ka',h:'ha',
    j:'ji',q:'qi',x:'xi',zh:'zhi',ch:'chi',sh:'shi',r:'ri',z:'zi',c:'ci',s:'si',
    i:'yi',y:'yi',u:'wu',w:'wu',ü:'yu',ia:'ya',iao:'yao',ian:'yan',iang:'yang',
    ie:'ye',in:'yin',ing:'ying',iu:'you',iou:'you',iong:'yong',ua:'wa',uai:'wai',uan:'wan',
    uang:'wang',ui:'wei',uei:'wei',un:'wen',uen:'wen',ueng:'weng',uo:'wo',üan:'yuan',üe:'yue',ün:'yun'
  });
  function mouthMedia(key) {
    const sound=normalized(key);
    const sample=sourceAliases[sound] || sound;
    const file=osakaSamples.get(sample);
    return file?{url:`${osakaRoot}${file}.mp4`,kind:'video',sample}:null;
  }
  window.mouthMedia=mouthMedia;
  mouthDiagram.sources = sources;
  mouthDiagram.keys = [...new Set([...Object.keys(initials),'ng','y','w','a','o','e','i','u','ü','er',...Object.keys(paths),...Object.keys(spelling),...Object.keys(special)])];
  window.mouthDiagram=mouthDiagram;
  window.mouthSources=sources;
})();
