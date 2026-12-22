(function runCourse(){
"use strict";
// WebKit may finish parsing index.html while the offline edition is opening.
if(location.protocol==="file:" && document.getElementById("media-index"))return;
const data=JSON.parse(document.getElementById("content-data").textContent);
const lessons=data.days, weeks=data.weeks;
const main=document.getElementById("main"), dialog=document.getElementById("reader");
const legacyKey="pinyin-post.progress.v1", storageKey="pinyin-post.progress.v2";
const recordNames={viewed:"已看完",solo:"自己会了",together:"一起做了",again:"下次再玩"};
const stageName=(d,i)=>i===1 && d.envelopeReview?"一起练":["复习","学新的","玩一玩","写一写","读一读"][i];
const stageIcons=["back","leaf","play","pencil","book"];
const icons={
 envelope:'<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 book:'<path d="M12 6c-3-2-6-2.4-10-1v14c4-1.4 7-1 10 1 3-2 6-2.4 10-1V5c-4-1.4-7-1-10 1Zm0 0v14"/>',
 guide:'<path d="M12 7C9 3 5 3 3 4v14c3-1 6 0 9 3 3-3 6-4 9-3V4c-3-1-6 0-9 3Zm0 0v14M6 9l3 1M15 10l3-1"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 flag:'<path d="M5 21V4c4-3 9 3 14 0v10c-5 3-10-3-14 0"/>',
 back:'<path d="M3 6v5h5M4 10a8 8 0 1 1 .5 6"/>',
 leaf:'<path d="M3 19C3 8 8 4 21 3c0 13-5 18-14 17M4 21 16 9"/>',
 play:'<path d="m9 5 10 7-10 7z"/>',
 pencil:'<path d="m4 16 12-12a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1zM14 6l4 4"/>',
 print:'<path d="M6 9V3h12v6M6 17H3v-8h18v8h-3"/><path d="M6 14h12v7H6zM17 12h1"/>',
 sound:'<path d="M3 10h4l5-5v14l-5-5H3zM15 8c3 2 3 6 0 8M18 5c5 4 5 10 0 14"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 flower:'<path d="M12 3c3-4 7 1 5 4 5-1 7 5 2 7 3 4-2 8-6 5-3 4-8 2-7-3-5 1-7-5-2-7-1-4 5-6 8-2z"/><circle cx="12" cy="12" r="2.5"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 move:'<path d="M8 3 4 7l4 4M4 7h10a6 6 0 0 1 6 6M16 21l4-4-4-4m4 4H10a6 6 0 0 1-6-6"/>',
 mark:'<path d="M6 3h12v18l-6-4-6 4z"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'
};
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lessonText=value=>window.markToneLists(esc(value));
const ico=name=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${icons[name]||""}</svg>`;
const num=n=>String(n).padStart(2,"0");
const button=(label,action,classes="smallbtn",attrs="")=>`<button type="button" class="${classes}" data-action="${action}" ${attrs}>${label}</button>`;
let storageOK=true, printingCards=false;
function loadState(){
 try{
  const raw=localStorage.getItem(storageKey);
  if(raw) return cleanState(JSON.parse(raw));
  const old=localStorage.getItem(legacyKey);
  return old?migrate(JSON.parse(old)):cleanState({});
 }catch{storageOK=false;return cleanState({});}
}
function cleanRecords(input){
 const records={};
 for(const [key,value] of Object.entries(input||{})){
  const day=Number(key);
  if(Number.isInteger(day)&&day>=1&&day<=112&&Object.hasOwn(recordNames,value)) records[day]=value;
 }
 return records;
}
function cleanState(input){
 const day=Number(input?.last), pos=Number(input?.page);
 const last=Number.isInteger(day)&&day>0&&day<=112?day:1;
 let page=Number.isInteger(pos)&&pos>0&&pos<24?pos:0;
 // Older decks inserted a warm-up immediately after the cover. Move the
 // bookmark with the card, or open the first new card if that was the bookmark.
 if(!input?.deck && last>=3 && last<=84 && !lessons[last-1].envelopeReview && page>1) page--;
 return {last,page,deck:2,
  records:cleanRecords(input?.records),legacy:cleanRecords(input?.legacy)};
}
// Old lesson numbers in these ranges now teach different material.
// Keep past observations available without marking the new lesson as mastered.
function migrate(input){
 const next=cleanState(input);
 for(const [key,value] of Object.entries(next.records)){
  const n=Number(key);
  if((n>=11&&n<=18)||(n>=43&&n<=56)){
   next.legacy[n]=value;
   delete next.records[n];
  }
 }
 if(next.last>=11&&next.last<=18) next.last=15;
 if(next.last>=43&&next.last<=56) next.last=next.last<50?43:47;
 next.page=0;
 return next;
}
function oldProgress(){
 const entries=Object.entries(state.legacy);
 if(!entries.length)return "";
 const topics={11:"y · yi",12:"w · wu",13:"yu",14:"yi wu yu",15:"b · bā",16:"p · pá",17:"m · māma",18:"f · fā",
   43:"z",44:"c",45:"s",46:"z c s",47:"cì",48:"sì",49:"zi ci si",50:"zh",51:"ch",52:"sh",53:"r",54:"zh ch sh r",55:"cā chā",56:"sì shī"};
 return `<details><summary>查看旧版的 ${entries.length} 条记录</summary><p>这些课换了内容或顺序。上次的观察保留在这里，新课可以重新试。</p>
   <ul>${entries.map(([n,status])=>`<li>旧第 ${n} 课　${topics[n]||""}　${recordNames[status]}</li>`).join("")}</ul></details>`;
}
let state=loadState(), current=state.last, tab=0, activeWeek=1, currentView="lesson", resultChoice=null, reviewing=false;
let readerBook=null, readerPage=0, activeUtterance=null;
const strokes=new Map();
let writingModel;
const pageData=d=>[[d.read,d.meaning],...(d.extraPages||[])];
const books=[];
for(const d of lessons.filter(d=>d.book)){
 let book=books.find(b=>b.name===d.book);
 if(!book){book={name:d.book,start:d.day,week:Math.ceil(d.day/7),pages:[]};books.push(book);}
 for(const [index,[read,meaning]] of pageData(d).entries()){
  book.pages.push({read,meaning,art:data.storyIllustrations[d.book][d.page-1+index]});
 }
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{storageOK=false;}}
const lesson=()=>lessons[current-1];
const currentBook=d=>books.find(b=>b.name===d.book);
const weekOf=d=>Math.ceil(d/7);
const delayReviewDay=()=>Object.keys(state.records).map(Number).filter(n=>n<current&&["together","again"].includes(state.records[n])).sort((a,b)=>b-a)[0];
const statusText=id=>recordNames[state.records[id]]||"";
const usesColdRead=d=>d.day>=85&&d.day%7===0;
const stageOrder=d=>usesColdRead(d)?[4,1,2,3]:d.envelopeReview || d.day===1?[0,1,2,3,4]:[1,2,3,4];
const joinHint=(pinyin,hanzi)=>`<div class="book-text"><p class="pin" lang="zh-Latn-pinyin">${lessonText(pinyin)}</p></div><details><summary>看看汉字或读音提示</summary><p>${esc(hanzi)}</p></details>`;
const storySpread=({read,meaning,art})=>`<div class="story-spread"><div class="book-text story-words">${window.storyWordText(read,meaning)}</div>${window.storyIllustration(art,meaning)}</div>`;
function nav(){
 const items=[["today","lesson","envelope","来上课"],["weeks","catalog","grid","课程表"],["books","books","book","小书架"],["guide","guide","guide","家长手册"]];
 document.getElementById("nav").innerHTML=items.map(([hash,key,icon,label])=>`<a class="navitem" href="#${hash}" ${currentView===key?'aria-current="page"':""}>${ico(icon)}${label}</a>`).join("");
}
function stopAudio(){window.stopLessonClip();if(activeUtterance&&window.speechSynthesis)window.speechSynthesis.cancel();activeUtterance=null;}
function setRoute(){
 stopAudio();if(dialog.open)dialog.close();
 main.querySelector("video")?.pause();
 const [view,param,card]=location.hash.slice(1).split("/");
 const candidate=Number(param);
 reviewing=view==="review" && Number.isInteger(candidate) && Boolean(lessons[candidate-1]?.envelopeReview);
 current=state.last;
 if(["weeks","reviews","books","guide"].includes(view))window.courseMedia?.open(0);
 if(view==="weeks"){currentView="catalog";activeWeek=Math.min(16,Math.max(1,Math.trunc(Number(param))||weekOf(current)));showCatalog();}
 else if(view==="reviews"){currentView="catalog";showReviews();}
 else if(view==="books"){currentView="books";showShelf();}
 else if(view==="guide"){currentView="guide";if(param==="sounds")showSounds();else showGuide();}
 else{
  currentView="lesson";
  if(reviewing || (view==="lesson" && Number.isInteger(candidate) && candidate>=1 && candidate<=112))current=candidate;
  const resume=current===state.last&&!card&&!reviewing?state.page:0;
  tab=stageOrder(lesson())[0];resultChoice=null;
  showLesson(reviewing?(card||"group"):view==="lesson"?card:undefined,resume);
 }
 nav();window.scrollTo(0,0);
}
function activityLinks(d){
 const steps=[["cover","从头打开"],["group","复习卡"],["mouth","口形示范"],["flip","翻一翻"],["blend","换卡拼读"],["tones","换声调"],["listen","听音选卡"],["reading","自己读"],["pictures","读音找图"],["challenge","听问选答"]];
 const available={cover:true,group:d.envelopeReview,mouth:!d.book&&!d.envelopeReview&&!d.envelopeSound,flip:d.flips,blend:d.blends,tones:d.toneRows,listen:d.listen,reading:true,pictures:d.pictures,challenge:d.challenge};
 return `<nav class="actions lesson-shortcuts" aria-label="直接打开练习">${steps.filter(([k])=>available[k]).map(([k,label])=>
  `<a href="#${reviewing?"review":"lesson"}/${d.day}/${k}" class="smallbtn" data-action="card">${label}</a>`).join("")}</nav>`;
}
function showLesson(startAt,resume=0){
 const d=lesson(), count=Object.keys(state.records).length;
 writingModel=window.writingModels(d)[0];
 main.innerHTML=`<div id="envelope-host"></div>
 <div class="course-bar"><span>${ico("clock")}15～20 分钟 · 可分两次</span>${window.courseMedia?'<span id="media-status" role="status"></span>':""}<span><span class="prog" aria-hidden="true"><i style="width:${100*count/112}%"></i></span>已记录 ${count} / 112 课</span></div>
 <section class="work" id="work" aria-label="今日教案"><div class="work-head"><h2>家长陪课教案</h2><div class="print-actions">${!d.book?button(ico("grid")+"打印字卡","print-cards"):""}${button(ico("print")+"打印本课","print")}</div></div><p class="lesson-goal">${lessonText(d.goal)}</p>${activityLinks(d)}<div class="tabs" aria-label="教学环节">${stageOrder(d).map(i=>button(ico(stageIcons[i])+stageName(d,i),"tab","tab",`data-tab="${i}" aria-pressed="${i===tab}"`)).join("")}</div><div id="activity"></div>
 ${stageOrder(d).includes(0)?"":`<details><summary>另选时间复习</summary><p>${lessonText(d.review)}</p><a href="#reviews">打开复习课</a></details>`}</section>
 ${storageOK?"":'<p class="minor divider">这个浏览器没有保存进度的权限，可在家长手册导出本次记录。</p>'}`;
 window.mountEnvelope(document.getElementById("envelope-host"), d, data.phonics, () => {
  if (reviewing) return;
  if (!state.records[current]) {
   state.records[current] = "viewed";
   persist();
   const bar = main.querySelector(".course-bar > span:last-child");
   const total = Object.keys(state.records).length;
   if (bar) bar.innerHTML = `<span class="prog" aria-hidden="true"><i style="width:${100*total/112}%"></i></span>已记录 ${total} / 112 课`;
  }
 }, {startAt,resume,reviewing,illustrations:data.illustrations,onPage:page=>{
   if (reviewing) return;
   state.last=d.day;
   state.page=page;
   persist();
 },bookArt:usesColdRead(d)?null:data.bookIllustrations[d.book],storyArt:data.storyIllustrations[d.book]});
 window.courseMedia?.open(d.day);
 renderStage();document.title=`第 ${current} 课 · ${d.title} | 拼音邮局`;
}
function stagePanel(d){
 if(tab===0){const old=delayReviewDay();
  return `<article class="task"><h3>${d.day===1?"先玩个口形游戏":"从熟悉的音开始"}</h3><p>${lessonText(d.review)}</p>${old?`<details><summary>加一张上次还想玩的卡</summary><p><strong>${esc(lessons[old-1].focus)}</strong> · 第 ${old} 课。${esc(lessons[old-1].help)}</p></details>`:""}</article>`;}
 if(tab===1){const entry=data.phonics[d.envelopeSound || d.envelopeKey];return `<article class="task"><h3>${d.day>=85?"今天的阅读办法":"大人示范，孩子试一试"}</h3><p>${lessonText(d.teach)}</p>${d.blends?`<p class="parent-models">${d.blends.map(item=>`<span>${esc(item.parts.join(" + "))} → ${esc(item.sound)}</span>`).join("")}</p>`:""}${entry?.note?`<p>${esc(entry.note)}</p>`:""}<details><summary>遇到困难怎么帮</summary><p>${lessonText(d.help)}</p></details></article>`;}
 if(tab===2)return `<article class="task"><h3>一起做游戏</h3><p>${lessonText(d.game)}</p>${d.transfer?`<p>再玩一次时，点听音页右下角的回转箭头。换成同声调的 ${esc(d.transfer.join("、"))}，听听她能否分清。</p>`:""}<div class="quiz"><h3>选一张卡</h3><p>${lessonText(d.pick)}</p><div class="choices">${d.choices.map((c,i)=>button(window.firstGameChoice(d.day,c) || esc(c),"choose","option",`data-index="${i}"`)).join("")}</div><div id="feedback" class="feedback" role="status"></div></div></article>`;
 if(tab===3)return `<article class="task"><h3>写一写</h3><p>${lessonText(d.write)}</p><div class="stroke-player practice-demo"></div><h3>动手描一描</h3><div class="board"></div><div class="row-split"><span class="minor">左侧描，右侧自己写。</span>${button("擦掉重写","erase")}</div><details><summary>看看书写提示</summary><p class="writing-hint"></p></details></article>`;
 if(d.extraPages)return `<article class="task"><h3>独读这封四页小书</h3><p>先让孩子自己翻页，最后请孩子讲讲整件事。</p><div class="actions">${button(ico("book")+"翻开小书","read-current-book","btn primary")}</div><details><summary>读完再聊</summary><p>${esc(d.question)}</p><details><summary>家长参考</summary><p>${esc(d.answer)}</p></details></details></article>`;
 return `<article class="task"><h3>${d.book?`${esc(d.book)} · 第 ${d.page} 页`:"孩子指着读"}</h3>${d.book?storySpread(currentBook(d).pages[d.page-1]):joinHint(d.read,d.meaning)}<p class="section-label"><strong>读完再问</strong>　${esc(d.question)}</p><details><summary>家长参考</summary><p>${esc(d.answer)}</p>${d.spoken||d.book?button(ico("sound")+"听词句示范","speak-lesson"):""}<div class="feedback" id="voice-message" role="status"></div></details></article>`;
}
function renderStage(){
 stopAudio();const d=lesson(),ordered=stageOrder(d),where=ordered.indexOf(tab);
 document.querySelectorAll("button[data-tab]").forEach(el=>el.setAttribute("aria-pressed",String(Number(el.dataset.tab)===tab)));
 const area=document.getElementById("activity");
 const last=where===ordered.length-1;
 area.innerHTML=stagePanel(d)+`<div class="stepfoot"><span class="minor">${["约 2 分钟","约 4 分钟","约 4～6 分钟","约 2～3 分钟","约 3～5 分钟"][tab]}</span><div>${where>0?button("上一步","prev-stage"):""}${last?"":button(`下一步 · ${stageName(d,ordered[where+1])}`,"next-stage","smallbtn primary")}</div></div>${last?logLesson(d):""}`;
 if(tab===3){
  const models=window.writingModels(d);
  window.mountStrokePlayer(area.querySelector(".stroke-player"),models,writingModel,showPracticeBoard);
  showPracticeBoard(writingModel);
 }
 if(tab===2&&resultChoice!==null)showQuizReply();
}
function logLesson(d){
 return `<div class="log"><h3>今天收信前</h3><p>${lessonText(d.check)}</p><details><summary>如果需要帮忙</summary><p>${lessonText(d.help)}</p></details><p class="section-label minor">家长记一笔，下次可以再玩。</p><div class="choices">${Object.entries(recordNames).filter(([key])=>key!=="viewed").map(([key,name])=>button(esc(name),"log",`log-choice${state.records[current]===key?" chosen":""}`,`data-value="${key}" aria-pressed="${state.records[current]===key}"`)).join("")}</div><div id="log-response" role="status" class="minor">${state.records[current]?`已记录 · ${esc(statusText(current))}`:""}</div><div class="actions">${current<112?`<a class="btn" href="#lesson/${current+1}">打开第 ${current+1} 课</a>`:'<a class="btn" href="#books">去小书架再读一本</a>'}<a class="smallbtn" href="#weeks/${weekOf(current)}">回课程表</a></div></div>`;
}
function showQuizReply(){
 const d=lesson(), correct=resultChoice===d.correct;
 document.querySelectorAll(".option").forEach((b,i)=>{b.classList.toggle("yes",i===resultChoice&&correct);b.classList.toggle("retry",i===resultChoice&&!correct);b.setAttribute("aria-pressed",String(i===resultChoice));});
 document.getElementById("feedback").textContent=correct?`收到了！再指给家人看看：${d.choices[d.correct]}。`:`再听或看一次。${d.help}`;
}
function showPracticeBoard(model) {
 writingModel=model;
 document.querySelector("#activity .board").innerHTML=window.makeCopybook(model)+'<canvas id="ink" aria-label="手指或鼠标描写区，也可以在纸上写"></canvas>';
 document.querySelector(".writing-hint").textContent=window.strokeHint(model);
 enableWriting();
}
function inkKey(){return current+"/"+writingModel;}
function enableWriting(){
 const canvas=document.getElementById("ink"); if(!canvas)return;
 const lines=strokes.get(inkKey())||[];strokes.set(inkKey(),lines);
 const ctx=canvas.getContext("2d");if(!ctx)return;
 const paint=()=>{const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;const ratio=Math.min(devicePixelRatio||1,3);
  canvas.width=Math.round(box.width*ratio);canvas.height=Math.round(box.height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=Math.max(3,box.height*.025);ctx.strokeStyle="#1e7251";ctx.fillStyle=ctx.strokeStyle;
  for(const line of lines){if(!line.length)continue;ctx.beginPath();ctx.moveTo(line[0][0]*box.width,line[0][1]*box.height);for(const [x,y] of line.slice(1))ctx.lineTo(x*box.width,y*box.height);ctx.stroke();ctx.beginPath();ctx.arc(line[0][0]*box.width,line[0][1]*box.height,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();}};
 let drawing=null;
 const pos=ev=>{const b=canvas.getBoundingClientRect();return [(ev.clientX-b.left)/b.width,(ev.clientY-b.top)/b.height];};
 canvas.onpointerdown=ev=>{if(drawing!==null||ev.button!==0)return;ev.preventDefault();drawing=ev.pointerId;canvas.setPointerCapture(ev.pointerId);lines.push([pos(ev)]);paint();};
 canvas.onpointermove=ev=>{if(drawing===ev.pointerId){lines[lines.length-1].push(pos(ev));paint();}};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=ev=>{if(drawing===ev.pointerId)drawing=null;};
 if(window.ResizeObserver){const observer=new ResizeObserver(()=>{if(canvas.isConnected)paint();else observer.disconnect();});observer.observe(canvas);}
 paint();
}
function showCatalog(){
 const wk=weeks[activeWeek-1],start=(activeWeek-1)*7;
 main.innerHTML=`<div class="section-head"><div><div class="eyebrow"><span class="small-line"></span>16 周 · 每周 7 课</div><h1>课程表</h1><p class="lead">按周选新课，也可以单独打开复习卡。</p></div><a class="smallbtn primary" href="#reviews">${ico("back")}复习课</a></div><section class="pagepanel"><h2>选一周</h2><div class="weeks">${weeks.map((_,i)=>button(`第 ${i+1} 周`,"week",`weekbtn${i+1===activeWeek?" sel":""}`,`data-week="${i+1}" aria-pressed="${i+1===activeWeek}"`)).join("")}</div><div class="eyebrow">${esc(wk[1])}</div><h2>${esc(wk[0])}</h2><p class="lead">${esc(wk[2])}</p><div class="lessonlist">${lessons.slice(start,start+7).map(d=>`<a class="lessonrow" href="#lesson/${d.day}"><span class="daynum">${num(d.day)}</span><span><strong>${esc(d.title)}</strong><small>${esc(d.focus)}</small></span><span class="status">${esc(statusText(d.day)||"打开")}</span></a>`).join("")}</div></section>`;
 if(window.courseMedia)window.courseMedia.weekControl(activeWeek,main.querySelector(".lessonlist"));
 document.title="课程表 | 拼音邮局";
}
function showReviews(){
 const rows=lessons.filter(d=>d.envelopeReview).map(d=>
  `<a class="lessonrow" href="#review/${d.day}"><span class="daynum">${num(d.day)}</span><span><strong>${esc(d.title)}</strong><small>${esc(d.focus)}</small></span><span class="status">复习</span></a>`);
 main.innerHTML=`<div class="section-head"><div><h1>复习课</h1><p class="lead">挑一组卡片，想练几张都可以。原课会停在刚才那一页。</p></div>
 <a href="#today" class="smallbtn primary">回到第 ${state.last} 课</a></div>
 <section class="pagepanel"><div class="lessonlist">${rows.join("")}</div></section>`;
 document.title="复习课 | 拼音邮局";
}
function showShelf(){
 const colors=["#ead5ad","#c9dfce","#d5dfef","#f4d29d","#f1d0c3","#dcd9e9"];
 main.innerHTML=`<div class="section-head"><div><div class="eyebrow"><span class="small-line"></span>第 13–16 周</div><h1>小书架</h1><p class="lead">每本都能从头翻到尾。标着「初读」的小书，留到当天再打开。</p></div></div><div class="shelf">${books.map((b,i)=>`<button type="button" class="book" data-action="open-book" data-index="${i}"><span class="book-cover" style="--cover:${colors[i%colors.length]}"><span class="cover-motif">${window.coursePicture(data.bookIllustrations[b.name],b.name)}</span><strong class="book-title">${esc(b.name)}</strong></span><span class="book-meta">第 ${b.start} 课 · ${b.pages.length} 页${b.start%7===0?" · 初读":""}</span></button>`).join("")}</div>`;document.title="小书架 | 拼音邮局";
}
function openBook(book,start=0){readerBook=book;readerPage=start;paintBook();if(!dialog.open)dialog.showModal();}
function paintBook(){stopAudio();const b=readerBook, p=b.pages[readerPage];
 const retell=b.name==="猫的帽子" && readerPage===b.pages.length-1 ? button("排图讲故事","retell-cat") : "";
 document.getElementById("reader-body").innerHTML=`<div class="row-split"><span class="eyebrow">${esc(b.name)} · 第 ${readerPage+1} / ${b.pages.length} 页</span>${button(ico("close")+"合上","close-book")}</div>${storySpread(p)}<div class="reader-tools">${button(ico("sound")+"听这页","speak-page")}<p id="reader-voice" class="feedback" role="status"></p></div><div class="stepfoot">${button("上一页","prev-page","smallbtn",readerPage===0?"disabled":"")}${retell}${readerPage+1<b.pages.length?button("下一页","next-page","smallbtn primary"):button("读完合上","close-book","smallbtn primary")}</div>`;
 dialog.scrollTop=0;
}
function speak(text,id){
 const node=document.getElementById(id);if(!node)return;
 const synth=window.speechSynthesis,voices=synth?.getVoices()||[];
 const voice=voices.find(v=>/^(zh[-_]CN|cmn[-_](Hans[-_])?CN)/i.test(v.lang))||voices.find(v=>/^(zh[-_]Hans|zh[-_]SG|cmn[-_]Hans)/i.test(v.lang));
 if(!voice||!window.SpeechSynthesisUtterance){node.textContent="当前浏览器未提供可用的普通话语音。请家长按上面的汉字示范，再让孩子读一次。";return;}
 stopAudio();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.84;activeUtterance=u;node.textContent="正在读…";
 u.onend=()=>{if(activeUtterance===u){activeUtterance=null;node.textContent="听完了，换孩子试一试。";}};
 u.onerror=()=>{if(activeUtterance===u){activeUtterance=null;node.textContent="语音未播放。请家长读给孩子听。";}};
 synth.speak(u);
}
function showSounds(){
 const sample=(py,hint="")=>button(
  `<span>${ico("sound")} <b lang="zh-Latn-pinyin">${py}</b></span>${hint?`<small>${hint}</small>`:""}`,
  "sample","sample",`data-py="${py}" aria-label="听 ${py} ${hint}"`);
 const vowels=["āáǎà","ōóǒò","ēéěè","īíǐì","ūúǔù","ǖǘǚǜ"];
 main.innerHTML=`<div class="section-head sound-head"><div><div class="eyebrow"><a href="#guide">‹ 家长手册</a></div><h1>听听 o 和 ou</h1>
 <p class="lead">同一个人读，都是第一声。听听声音的结尾，再对着镜子试一试。</p></div></div>
 <section class="pagepanel sound-check">
 <div class="sound-pair">${sample("ō","嘴唇拢圆，保持不动")}${sample("ōu","像“欧”，向 u 收拢")}</div>
 <p role="status" class="sound-status"></p>
 <p>刚学 o，只跟着左边读就好。学到 b 时，再听一听完整的音节。</p>
 <div class="sound-word">${sample("bō")}<span>菠萝的“菠”</span></div>
 <h2>六个单韵母的四声</h2>
 <div class="sound-table">${vowels.map(row=>[...row].map(py=>sample(py)).join("")).join("")}</div>
 <div class="actions"><a href="#review/14" class="smallbtn">复习六个单韵母</a><a href="#today" class="smallbtn primary">回到第 ${state.last} 课</a></div>
 <details><summary>真人录音来源</summary>
 <p>单韵母、一声和对比用的 ōu 选自<a href="https://el.minoh.osaka-u.ac.jp/flit/public/zh/pncat/index.html">大阪大学世界语言研究中心《ウェブカメラで学ぶ中国語発音入門》</a>，郭修静监修。节选、调节音量并转为 MP3，片段沿用 <a href="https://creativecommons.org/licenses/by-nc-sa/2.1/jp/">CC BY-NC-SA 2.1 JP</a>。</p>
 <p>单韵母二、三、四声来自密歇根州立大学 <a href="https://tone.lib.msu.edu/">Tone Perfect</a>，Catherine Ryu 与普通话声调研究团队、校图书馆制作。取自 <a href="https://levelupmandarin.com/sound-chart/">Level Up Mandarin</a> 的 MV3 真人录音，调整音量和首尾留白并转码，按其标注的 <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a> 用于非商业教学。</p>
 <p>bō 来自 <a href="https://github.com/hugolpz/audio-cmn">Audio-CMN</a>，Chen Wang 等录制，沿用 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。</p></details>
 </section>`;
 document.title="单韵母试听 | 拼音邮局";
}
async function playSample(b){
 const status=main.querySelector(".sound-status");
 const pending=window.playLessonClip("py-"+b.dataset.py);
 b.playback=pending;
 const loading=setTimeout(()=>{status.textContent="正在加载声音…";},350);
 status.textContent="";
 b.classList.add("playing");
 try{
  if(await pending)status.textContent="";
 }catch{
  status.textContent="这段声音没能播放，联网后请再点一次。";
 }finally{
  clearTimeout(loading);
  if(b.playback===pending){
   b.classList.remove("playing");
   delete b.playback;
  }
 }
}
function showGuide(){
 main.innerHTML=`<div class="section-head"><div><div class="eyebrow"><span class="small-line"></span>给陪孩子读书的大人</div><h1>家长手册</h1><p class="lead">先听孩子怎么读，再请她按拼音拿一样东西，或讲一讲刚才读到的事。</p></div></div>
 <section class="pagepanel"><a href="#guide/sounds" class="smallbtn primary sound-link">${ico("sound")}听听 o 和 ou · 单韵母四声</a><div class="guide-grid">
 <article><h3>第一天怎么开始</h3><p>点第 1 课右上角「全屏」，请孩子点屏幕中央的大信封。先看图跟读“张大嘴巴 a a a”，再一起照镜子。看完两笔示范，可以用手指空写一次。第一天的四声只需听和模仿，第 5、6 课再练辨别。</p></article>
 <article><h3>学过 yi、wu、yu 怎么接</h3><p>已经学过六个单韵母，可以从<a href="#lesson/15">第 15 课</a>开始。若 u 和 ü 还混淆，先用<a href="#lesson/13/listen">第 13 课听音卡</a>玩一轮。第 53、54、55 课依次重学 yi、wu、yu。读 ǘ 时保持口形，翻开 yú，再换 yǔ 听听。</p></article>
 <article><h3>一课可以分两次</h3><p>新授约 4 分钟，游戏 4～6 分钟，写画 2～3 分钟，指读 3～5 分钟。第 15 课直接学 b，右边换成 ā、ō、ǐ、ù，顺序由孩子挑。想停就先停，下次点“来上课”接着这张卡。想温习旧内容，可以另选<a href="#reviews">复习课</a>，原课的进度会保留。</p></article>
 <article><h3>把操作交给孩子</h3><p>点信封开始。看见手指，点一张卡。请她先读，再按喇叭听示范。听音选卡和读音找图时，问号可以重听玩法，答对后点绿色圆钮进下一题。下方的“下一张”可直接换活动。想离开屏幕时，在教案点“打印字卡”，把同组卡片打乱。没有话筒录音或发音评分，读得怎样由大人听一听。</p></article>
 <article><h3>孩子卡住时</h3><p>比如把 bā 拼成 pā，先把手掌放嘴前，比较轻轻发音和送气，再只换回一个音。明天从同一张卡开始。若反复需要示范，可把同一课分两天玩，后面的课顺延。</p></article>
 <article><h3>什么时候算能读书</h3><p>翻一页没听过的拼音书，先盖住汉字，等孩子拼。读完请她指出是谁、做了什么，或演出来。把“自己会了 / 一起做了 / 下次再玩”记在课末；隔天换一页再看。16 周是安排进度，孩子的表现决定下一步。</p></article></div>
 <details><summary>新版人教版的 14 组拼音学到哪一课</summary>
 <p>按统编语文一年级上册修订后的顺序学习。前 12 周分开练发音、拼写和阅读，后 4 周读小书。每组的课时、练习和图画由本课程安排。</p>
 <div class="lessonlist">${data.units.map(([n,group],i)=>`<a class="lessonrow" href="#lesson/${n}"><span class="daynum">${i+1}</span><strong>${esc(group)}</strong><small>第 ${n}～${(data.units[i+1]?.[0]||85)-1} 课</small></a>`).join("")}</div>
 <p><a href="docs/pinyin-handbook.pdf">下载 112 课打印手册</a>　·　<a href="docs/pinyin-cards.pdf">下载前 84 课字卡</a>　·　<a href="https://www.pep.com.cn/bks/xxyw/jzjd/202505/W020250531415592673618.pdf#page=5" target="_blank" rel="noopener noreferrer">人教社修订说明</a></p></details>
 ${oldProgress()}
 <details open><summary>四个阶段怎么观察</summary><div class="lessonlist">${[[28,"从认音到短指令","请孩子照拼音给两个家人分笔和布。"],[56,"从音节到词组","读 yǔyī，帮小熊挑出下雨天要穿的衣服。"],[84,"从词组到连句","读两句陌生拼音，说清先后发生什么。"],[112,"从课程到自己的书","读一本新的四页小书，再试家里一本注音书的陌生页。"]].map(([n,t,c])=>`<a class="lessonrow" href="#lesson/${n}"><span class="daynum">${n}</span><span><strong>${t}</strong><small>${c}</small></span></a>`).join("")}</div></details>
 <details class="pinyin-guide"><summary>给大人的拼读与发音备忘</summary><p>示范声母时读得轻、短，连上带调韵母时一口气滑过去。单独练第三声可以走一个低谷再上来；说词和句子时用日常普通话，例如 nǐ hǎo 两个三声相连，前一个实际读得像二声。轻声短轻、没有调号。</p><p>小学教学常用 23 个声母（含 y、w）、24 个韵母（含特殊韵母 er）与 16 个整体认读音节。后者分别是 zhi、chi、shi、ri、zi、ci、si、yi、wu、yu、ye、yue、yuan、yin、yun、ying。遇到它们可以整个认读。</p><p>看书遇到陌生拼法时，一次只挑一个词。例：niú 和 yǒu 都能听到 iou 的韵，guī 和 wěi 都能听到 uei 的韵，lún 和 wén 都能听到 uen 的韵。拿 xiǎo xióng（小熊）示范较长音节，先说孩子熟悉的词，再给他看 xióng 的写法。Xī’ān（西安）的小撇号提示从 ā 开始读下一个音节。</p><p>读本逐渐使用大写句首、词间空格和标点。比如 Māma 里的 M 就是熟悉的 m。读完一个词，再把整句连起来。连续正文里的“一、不”通常写原调；自然说话时照平时的音读。故事页先给拼音。点一个词先分音节，再点一次听读。读完再展开汉字或插图，听问题，指一指答案。</p></details>
 <details class="pinyin-guide"><summary>口诀、插图和口形图来自哪里</summary><p>“张大嘴巴 a a a”见于华语教学出版社样页和上水宣道小学一年级工作纸。课堂采用一年级常见的女孩唱歌、公鸡啼鸣、白鹅游水情境，插图为本课程重新绘制。<a href="https://github.com/Lremoon/pinyin-post/blob/main/docs/teaching-sources.md" target="_blank" rel="noopener noreferrer">查看口诀原文、不同版本及四声例字的出处</a></p><p>课堂正面图和口腔侧面图依照下列教材绘制。第一项真人示范教材可点选发音。</p><ol class="sources">${[...(window.mouthSources||[])].sort((a,b)=>Number(b.url.includes("osaka-u"))-Number(a.url.includes("osaka-u"))).map(s=>`<li>${esc(s.use)} <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join("")}</ol></details><details><summary>发音参考与课程依据</summary><p>换卡、听辨、图卡和问题的示范音已随课程保存。普通话音节及部分词语取自 <a href="https://github.com/hugolpz/audio-cmn" target="_blank" rel="noopener noreferrer">Audio-CMN</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez。录音按原样收录。操作提示与问题由 <a href="https://github.com/myshell-ai/MeloTTS" target="_blank" rel="noopener noreferrer">MeloTTS</a> 合成。小书的词语可点读，整页朗读仍需设备支持普通话。单独的声母请跟家长轻短地读，真人口形视频需要联网。</p><ol class="sources">${data.sources.map(([t,tag,ex,url])=>`<li><strong>${esc(tag)}</strong> · ${esc(ex)} <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>`).join("")}</ol></details>
 <details><summary>在电脑上接着学</summary><p>当前课和卡片位置保存在这个浏览器。换练习时会从新一轮开始。换电脑或从下载文件改到 Mac 网址时，先导出记录，再到新设备导入。导入会合并记录，同一课采用导入的结果。</p><div class="actions">${button(ico("download")+"导出记录","export")}<label class="smallbtn" for="import-file" tabindex="0" role="button">导入记录</label><input class="sr" type="file" id="import-file" accept=".json,application/json"></div><p class="feedback" role="status" id="transfer-state"></p></details></section>`;
 if(window.courseMedia)main.querySelector(".guide-grid").insertAdjacentHTML("beforebegin",
  `<section class="offline-guide"><h2>网慢时，提前把课存好</h2>
  <p>打开一课就会准备这课的图和声音。也可以趁网络好时在<a href="#weeks/${weekOf(current)}">课程表</a>点「保存本周」，等提示已存好。用同一台设备、同一个浏览器打开原网址，就能离线接着学。无痕模式或清理浏览器数据后可能需要重新保存。真人口形视频仍需联网。</p>
  <p>电脑还可以<a href="offline.html" download="拼音邮局.html">下载整套离线版</a>（约 17 MB），双击文件就能上课。单独下载的文件有自己的进度，可在本页下方导出、导入记录。</p></section>`);
 document.title="家长手册 | 拼音邮局";
}
function cardGroups(d){
 if(d.book)return [];
 const groups=[];
 const add=(title,items,kind="glyph")=>{if(items?.length)groups.push({title,items,kind});};
 let words;
 if(d.flips){
  add("先读上面一行，翻卡时保持口形",d.flips.map(pair=>pair[0]));
  words=d.flips.map(pair=>pair[1]);
 }else if(d.blends){
  const parts=[...new Set(d.blends.flatMap(row=>row.parts))];
  const number=d.blends.every(row=>row.parts.length===2)?"两":d.blends.every(row=>row.parts.length===3)?"三":"两三";
  add(`按示范挑出${number}张，靠拢读一声`,parts);
  words=d.blends.map(row=>row.sound);
 }else if(d.day===1){
  add("看卡做口形，听音选口形",["a"]);
  words=["ā","á","ǎ","à"];
 }else if(d.challenge && !d.listen){
  add("把词卡打乱，听一句，摆一句",d.read.split(/\s+/),"word");
  add(d.pick,d.choices);
  return groups;
 }else{
  if(d.envelopeReview && d.envelopeReview.join()!==d.listen?.join())add("复习卡 · 看卡读，听音找",d.envelopeReview);
  words=d.day===14?d.read.split(/\s+/):d.pictures || d.listen;
 }
 add(d.flips?"整张读，和上一组背靠背贴好":"打乱顺序，自己读一张",words);
 if([1,2,5].includes(d.day))add(d.day===5?"声音走哪条路？":"嘴巴是什么形状？",d.choices,"first");
 add("选练 · 同一个声调，听音找卡",d.transfer);
 const images=words.filter(word=>data.illustrations[word]);
 if(images.length>=2 && d.day>=15)add("图卡 · 剪开后找对应的拼音",images.reverse(),"art");
 return groups;
}
async function printCards(){
 const d=lesson();
 const groups=cardGroups(d);
 if(!groups.length)return;
 function cell(py,kind){
  const content=kind==="art"?window.coursePicture(...data.illustrations[py]):
    kind==="first"?window.firstGameChoice(d.day,py):
    kind==="word"?esc(py):window.makeLetterArt(py)||esc(py);
  return `<div class="cut-card" data-type="${kind}">${content}</div>`;
 }
 const guide=d.flips?"把两行对应的卡片贴成正反面。":d.blends?
   d.blends.map(({parts,sound})=>parts.join(" + ")+" → "+sound).join("　　 "):
   d.challenge && !d.listen?d.read:"大人读一个音，孩子递一张卡。交换角色再玩。";
 const area=document.getElementById("print-area");
 area.innerHTML=`<div class="cut-sheet"><div class="print-head"><p>拼音邮局　·　第 ${d.day} 课　/　沿虚线剪开</p>
 <h1>${esc(d.title)}</h1><p>${esc(guide)}</p></div>
 ${groups.map(({title,items,kind})=>`<section><h2>${esc(title)}</h2><div class="cut-row" style="--columns:${[5,6].includes(items.length)?items.length:4}">${items.map(py=>cell(py,kind)).join("")}</div></section>`).join("")}</div>`;
 const sheet=area.firstElementChild;
 try {await window.prepareCardPictures(sheet);}
 catch {
  const status=document.getElementById("media-status");
  if(status && d===lesson())status.textContent="字卡插图没下完，请联网后重新打印。";
  return;
 }
 if(!sheet.isConnected || d!==lesson() || currentView!=="lesson")return;
 printingCards=true;
 window.print();
}
function preparePrint(){const d=lesson();const row=(t,v)=>`<section><h2>${t}</h2><p>${lessonText(v)}</p></section>`;
 document.getElementById("print-area").innerHTML=`<div class="print-head"><p>拼音邮局　·　第 ${weekOf(current)} 周　/　第 ${current} 课</p><h1>${esc(d.title)}</h1><p>${lessonText(d.goal)}</p></div>${stageOrder(d).includes(0)?row("复习",d.review):""}${row(stageName(d,1),d.teach)}${row("游戏",d.game)}${row("亲子选卡",d.pick+"　"+d.choices.join("　/　"))}${row("写一写",d.write)}<div class="print-models">${(d.writeModels || [d.trace]).map(window.makeCopybook).join("")}</div><section><h2>${d.book?esc(d.book):"指读条"}</h2>${pageData(d).map(([py],i)=>`<p class="pin">${d.extraPages?`${i+1}. `:""}${lessonText(py)}</p>`).join("")}</section>${row("读完再问",d.question)}${row("家长看这里","对应意思："+pageData(d).map(p=>p[1]).join(" ")+"　可以这样回答："+d.answer+"　选卡："+d.choices[d.correct])}${row("收信前",d.check)}${row("卡住时",d.help)}${stageOrder(d).includes(0)?"":row("自选复习",d.review)}`;

}
function goStage(i){tab=i;renderStage();}
function action(ev){
 const b=ev.target.closest("[data-action]");if(!b)return;
 const a=b.dataset.action, steps=stageOrder(lesson());
 switch(a){
 case "sample":playSample(b);break;
 case "card":if(b.hash===location.hash){ev.preventDefault();setRoute();}break;
 case "start":goStage(steps[0]);document.getElementById("work").scrollIntoView({block:"start"});document.querySelector(`[data-tab="${tab}"]`).focus({preventScroll:true});break;
 case "cold-start":goStage(4);document.getElementById("work").scrollIntoView();if(lesson().extraPages)openBook(currentBook(lesson()));break;
 case "tab":goStage(Number(b.dataset.tab));break;
 case "next-stage":case "prev-stage":goStage(steps[steps.indexOf(tab)+(a==="next-stage"?1:-1)]);document.querySelector(`[data-tab="${tab}"]`).focus({preventScroll:true});break;
 case "choose":resultChoice=Number(b.dataset.index);showQuizReply();break;
 case "erase":strokes.delete(inkKey());showPracticeBoard(writingModel);break;
 case "week":location.hash=`weeks/${b.dataset.week}`;break;
 case "print-cards":printCards();break;
 case "print":printingCards=false;preparePrint();window.print();break;
 case "log":state.records[current]=b.dataset.value;persist();showLesson();document.querySelector(".log-choice.chosen")?.focus({preventScroll:true});break;
 case "open-book":openBook(books[Number(b.dataset.index)]);break;
 case "read-current-book":openBook(currentBook(lesson()));break;
 case "close-book":dialog.close();break;
 case "next-page":if(readerPage+1<readerBook.pages.length){readerPage++;paintBook();}break;
 case "prev-page":if(readerPage>0){readerPage--;paintBook();}break;
 case "speak-page":speak(readerBook.pages[readerPage].meaning,"reader-voice");break;
 case "retell-cat":stopAudio();window.openCatRetell(document.getElementById("reader-body"),readerBook.pages,paintBook);break;
 case "speak-lesson":speak(lesson().spoken||lesson().meaning,"voice-message");break;
 case "export":{const url=URL.createObjectURL(new Blob([JSON.stringify({format:"pinyin-post-2",...state},null,2)],{type:"application/json"}));const link=document.createElement("a");link.href=url;link.download="pinyin-progress.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);break;}
 }
}
document.addEventListener("click",action);
document.addEventListener("keydown",ev=>{if(ev.target.matches("label[for=import-file]")&&["Enter"," "].includes(ev.key)){ev.preventDefault();document.getElementById("import-file").click();}});
document.addEventListener("change",async ev=>{if(ev.target.id!=="import-file")return;const message=document.getElementById("transfer-state");
 try{const file=ev.target.files[0];if(!file)return;if(file.size>150000)throw Error();const raw=JSON.parse(await file.text());if(!["pinyin-post-1","pinyin-post-2"].includes(raw.format)||!raw.records||typeof raw.records!=="object"||Array.isArray(raw.records))throw Error();if(Object.keys(cleanRecords(raw.records)).length!==Object.keys(raw.records).length)throw Error();
 const clean=raw.format==="pinyin-post-1"?migrate(raw):cleanState(raw);
 state={...clean,records:{...state.records,...clean.records},legacy:{...state.legacy,...clean.legacy}};
 current=state.last;persist();
 message.textContent=`已合并 ${Object.keys(clean.records).length} 条记录，保留 ${Object.keys(state.legacy).length} 条旧版记录。点“来上课”回到第 ${state.last} 课。`;}
 catch{message.textContent="这份文件无法导入，请选择本课程导出的进度 JSON。";}ev.target.value="";});
dialog.addEventListener("close",stopAudio);
document.querySelector(".skip").addEventListener("click", ev => {
 ev.preventDefault();
 main.focus();
});
window.addEventListener("afterprint",()=>{printingCards=false;});
window.addEventListener("beforeprint", () => {
 if (printingCards)return;
 if (dialog.open && readerBook) {
  const pages = readerBook.pages.map((p, index) =>
   `<section><h2>第 ${index + 1} 页</h2><p class="pin">${esc(p.read)}</p><p lang="zh-Hans">${esc(p.meaning)}</p></section>`);
  document.getElementById("print-area").innerHTML = `<h1>${esc(readerBook.name)}</h1>${pages.join("")}`;
 } else preparePrint();
});
window.addEventListener("storage", ev => {
 if (ev.key === storageKey) state = loadState();
});
window.addEventListener("hashchange",setRoute);
window.speechSynthesis?.getVoices();
setRoute();
})();

