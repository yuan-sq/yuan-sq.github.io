'use strict';
const dataUrl=new URL('./data.json',document.currentScript.src);
const $=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US');
const ys=Array.from({length:36},(_,i)=>1990+i), P={yr:0,venue:1,tp:2,x:3,y:4,title:5,doi:6,in:7};
const s={a:1990,b:2025,t:'all',v:'all',y:null,pair:null,all:false,q:'',limit:8,paper:null};
let selectedCommunity=10;
let d,papers,names,short,topics,visible=[],lastPoints=[], bounds;
const palette=['#ef476f','#f28e2b','#00a890','#934bed','#184878','#cf5c2b','#637a2f','#ad4d77',
 '#3f7fb3','#904c2c','#287566','#d37c98','#7456a6','#287653','#9b8f20','#906c92','#ca5a58',
 '#5d67ac','#846832','#b350c1','#cc8520','#19838d','#506846','#00a890','#b13657','#6886ad',
 '#ae6d56','#865cb5','#2c6364','#84789d','#ad5a0d','#cc769c','#184878'];
palette[2]='#2caaa7';palette[4]='#2b5092'; // retain contrast with Q3 anchor colors
const color=t=>t<0?'#84949a':palette[t];
const node=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const focusYear=()=>s.y===null?[s.a,s.b]:[s.y,s.y];
const name=t=>names[t]?.name_zh??String(t);
const topicOrder=(arr)=>[...topics].sort((a,b)=>(arr.get(b)||0)-(arr.get(a)||0)||a-b);
const activeFilters=()=>{const out=[];if(s.t!=='all')out.push(name(s.t));if(s.v!=='all')out.push(s.v);if(s.pair)out.push(name(s.pair[0])+' → '+name(s.pair[1]));return out;};
function reset(next={}){
 Object.assign(s,{a:1990,b:2025,t:'all',v:'all',y:null,pair:null,all:false,q:'',limit:8,paper:null},next);$('query').value=s.q;refresh();
}
function clearDrill(){s.y=null;s.pair=null;s.paper=null;s.limit=8;}
function pickTopic(t){s.t=s.t===t?'all':t;clearDrill();refresh();}
function options(e,rows){e.replaceChildren(...rows.map(([v,l])=>{const o=node('option',l);o.value=v;return o;}));}
function canvasSetup(c){const r=c.getBoundingClientRect(), w=Math.round(r.width),h=Math.round(r.height),px=Math.min(window.devicePixelRatio||1,2);if(!w||!h)return null;
 if(c.width!==w*px||c.height!==h*px){c.width=w*px;c.height=h*px;}
 const ctx=c.getContext('2d');ctx.setTransform(px,0,0,px,0,0);ctx.clearRect(0,0,w,h);return [ctx,w,h];}
function points(c,isHero){
 const setup=canvasSetup(c);if(!setup)return [];const [ctx,w,h]=setup;const [x0,x1,y0,y1]=bounds,m=isHero?19:20;
 const dx=(w-2*m)/(x1-x0),dy=(h-2*m)/(y1-y0),scale=Math.min(dx,dy);
 const left=(w-(x1-x0)*scale)/2,top=(h-(y1-y0)*scale)/2;
 const ids=isHero?null:new Set(visible.map(p=>p.id)), hit=[];
 for(const row of papers){
  const [,,,x,y]=row.raw,t=row.raw[P.tp],on=isHero||ids.has(row.id),cx=left+(x-x0)*scale,cy=h-top-(y-y0)*scale;
  if(isHero&&t<0&&row.id%2)continue;
  ctx.beginPath();ctx.fillStyle=color(t);ctx.globalAlpha=on?(t<0?.41:isHero?.86:.77):.065;ctx.arc(cx,cy,on?(isHero?1.38:2.15):1.35,0,Math.PI*2);ctx.fill();
  if(on&&!isHero)hit.push({x:cx,y:cy,p:row});
 }
 if(!isHero&&s.paper!==null){const sel=hit.find(v=>v.p.id===s.paper);if(sel){ctx.globalAlpha=1;ctx.lineWidth=1.5;ctx.strokeStyle='#184878';ctx.beginPath();ctx.arc(sel.x,sel.y,5.8,0,Math.PI*2);ctx.stroke();}}
 return hit;
}
function renderTopicKey(){
 const n=new Map();for(const p of visible)n.set(p.raw[P.tp],(n.get(p.raw[P.tp])||0)+1);
 const rank=topicOrder(n).filter(t=>n.has(t)).slice(0,6), el=$('topic-key');el.replaceChildren();
 for(const t of rank){const b=node('button'), dot=node('i');dot.style.backgroundColor=color(t);b.append(dot,document.createTextNode(name(t)+' · '+n.get(t)));b.setAttribute('aria-pressed',s.t===t);b.onclick=()=>pickTopic(t);el.append(b);}
}
function svg(tag,attrs={},str){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(str!==undefined)n.textContent=str;return n;}
function timeline(candidates){
 const counts=new Map(ys.map(y=>[y,0])), baseline=new Map(ys.map(y=>[y,0]));
 for(const p of papers)if(s.v==='all'||p.raw[P.venue]===s.v)baseline.set(p.raw[P.yr],baseline.get(p.raw[P.yr])+1);
 for(const p of candidates)counts.set(p.raw[P.yr],counts.get(p.raw[P.yr])+1);
 const container=$('timeline'),W=560,H=300,left=37,right=9,top=21,bot=268,step=(W-left-right)/36;
 const peak=Math.max(1,...counts.values()), stepTick=peak>120?50:peak>55?20:peak>25?10:peak>10?5:peak>4?2:1;
 const max=Math.ceil(peak/stepTick)*stepTick, c=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':'点击柱形切换年份'});
 for(let n=0;n<=max;n+=stepTick){const yy=bot-(bot-top)*n/max;c.append(svg('line',{x1:left,x2:W-right,y1:yy,y2:yy,stroke:'#dfe5eb','stroke-width':1}),svg('text',{x:left-5,y:yy+3,'text-anchor':'end',fill:'#59687a','font-size':10},n));}
 ys.forEach((y,i)=>{
  const n=counts.get(y), enabled=y>=s.a&&y<=s.b, xx=left+i*step;
  const hh=n?(bot-top)*n/max:2;
  const label=y+'年 · '+n+' 篇'+(s.t!=='all'?' / 当年 '+baseline.get(y)+' 篇':'');
  const g=svg('g',{...(enabled?{role:'button',tabindex:0,'aria-pressed':y===s.y,'aria-label':label}:{}),'data-year':y});
  g.append(svg('title',{},label),svg('rect',{x:xx,y:top,width:step,height:bot-top,fill:'transparent'}),svg('rect',{x:xx+1.7,y:bot-hh,width:step-3.4,height:hh,rx:2,fill:y===s.y?'#ef476f':(s.t==='all'?'#00a890':color(s.t)),opacity:enabled?(s.y===null||s.y===y?'.94':'.36'):'.23',class:'bar'}));
  if(enabled){const f=()=>{s.y=s.y===y?null:y;s.pair=null;s.paper=null;s.limit=8;refresh();$('timeline').querySelector('[data-year="'+y+'"]')?.focus({preventScroll:true});};g.onclick=f;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f();}};}
  c.append(g);if(i%5===0||y===2025)c.append(svg('text',{x:xx+step/2,y:289,'text-anchor':'middle',fill:'#59687a','font-size':10},y));
 });container.replaceChildren(c);
 const [a,b]=focusYear();let num=0,den=0;for(let y=a;y<=b;y++){num+=counts.get(y);den+=baseline.get(y);}
 $('timeline-caption').textContent=(s.pair?'引用来源论文 · ':s.t==='all'?'当前范围 · ':name(s.t)+' · ')+(a===b?a:a+'–'+b)+'：'+fmt(num)+' / '+fmt(den)+' 篇'+(den?'（'+(num/den*100).toFixed(2)+'%）':'');
}
function matrix(eList){
 const flows=new Map(), n=new Map();
 for (const [i,j] of eList){const a=papers[i].raw[P.tp],b=papers[j].raw[P.tp],k=a+':'+b;flows.set(k,(flows.get(k)||0)+1);n.set(a,(n.get(a)||0)+1);n.set(b,(n.get(b)||0)+1);}
 let list=s.all?[...topics].sort((a,b)=>a-b):topicOrder(n).filter(t=>(n.get(t)||0)>0).slice(0,8);
 for(const t of [s.t,...(s.pair||[])])if(t!=='all'&&!list.includes(t))list.unshift(t);
 $('matrix-scope').textContent=fmt(eList.length)+' 条（'+(s.all?'全部主题':'显示引用最活跃主题')+'）';
 $('matrix-all').setAttribute('aria-expanded',s.all);$('matrix-all').textContent=s.all?'只看活跃主题':'全部主题';
 const outer=$('matrix');
 if(!list.length){outer.replaceChildren(node('p','当前条件下没有内部引用。','caption'));return;}
 const tbl=node('table'),head=node('thead'),hr=node('tr');let th=node('th','引 → 被引');hr.append(th);
 for(const b of list){th=node('th');const button=node('button',short[b]);button.type='button';button.title=name(b);button.setAttribute('aria-label','筛选主题 '+name(b));button.onclick=()=>pickTopic(b);th.append(button);hr.append(th);}head.append(hr);tbl.append(head);
 const body=node('tbody'),mx=Math.max(...flows.values(),1);
 for(const a of list){
  const row=node('tr');th=node('th');th.scope='row';const lb=node('button',short[a]);lb.type='button';lb.title=name(a);lb.setAttribute('aria-label','筛选主题 '+name(a));lb.onclick=()=>pickTopic(a);th.append(lb);row.append(th);
  for(const b of list){
   const count=flows.get(a+':'+b)||0,td=node('td'),bt=node('button',count?String(count):'·');bt.type='button';bt.disabled=!count;
   const intensity=Math.log1p(count)/Math.log1p(mx);bt.style.backgroundColor=count?'color-mix(in srgb, #184878 '+Math.round(intensity*100)+'%, #fff)':'#f6f8fa';bt.style.color=intensity>.62?'#fff':'#1f2b38';
   bt.title=name(a)+' → '+name(b)+' · '+count+' 条';bt.setAttribute('aria-label',bt.title);bt.setAttribute('aria-pressed',Boolean(s.pair&&s.pair[0]===a&&s.pair[1]===b));
   bt.onclick=()=>{s.pair=s.pair&&s.pair[0]===a&&s.pair[1]===b?null:[a,b];s.paper=null;s.limit=8;refresh();const match=Array.from($('matrix').querySelectorAll('button')).find(e=>e.title===bt.title);match?.focus({preventScroll:true});};
   td.append(bt);row.append(td);
  }body.append(row);
 }tbl.append(body);outer.replaceChildren(tbl);
}
function doiLink(p,txt){const a=node('a',txt);if(/^10\.\d{4,9}\//.test(p.raw[P.doi])){a.href='https://doi.org/'+p.raw[P.doi].split('/').map(encodeURIComponent).join('/');a.target='_blank';a.rel='noopener noreferrer';}return a;}
function paperDetail(){
 const clear=$('paper-detail');
 if(s.paper===null){clear.hidden=true;clear.replaceChildren();return;}
 const p=papers[s.paper], holder=node('div'), label=node('strong',p.raw[P.title]), meta=node('p',p.raw[P.yr]+' · '+name(p.raw[P.tp])+' · '+p.raw[P.in]+' 条语料内被引');
 holder.append(label,meta,node('p','来源：IEEE VIS papers 1990–2025 · Main dataset · DOI 已规范化'),doiLink(p,'打开 DOI ↗'));clear.replaceChildren(holder);clear.hidden=false;
}
function results(){
 const q=s.q.trim().toLowerCase(), list=visible.filter(r=>!q||r.search.includes(q));
 list.sort((a,b)=>b.raw[P.in]-a.raw[P.in]||b.raw[P.yr]-a.raw[P.yr]||a.id-b.id);
 const l=$('paper-list'), fragment=document.createDocumentFragment();
 if(!list.length)fragment.append(node('p','当前条件没有匹配论文。','caption'));
 for(const p of list.slice(0,s.limit)){const article=node('div',undefined,'paper'),d=node('div'),y=node('time',p.raw[P.yr]);
 d.append(doiLink(p,p.raw[P.title]),node('small',name(p.raw[P.tp])+' · '+p.raw[P.in]+' 次语料内被引'));article.append(y,d);fragment.append(article);}
 l.replaceChildren(fragment);$('more').hidden=list.length<=s.limit;$('more').textContent='显示更多（'+Math.min(s.limit,list.length)+' / '+fmt(list.length)+'）';paperDetail();
}
function refresh(){
 if(!d||deckSlides[deckIndex].id!=='explore')return;
 for(const [k,v] of [['start',s.a],['end',s.b],['topic',s.t],['venue',s.v]])$(k).value=v;
 const [a,b]=focusYear(), inYear=p=>p.raw[P.yr]>=a&&p.raw[P.yr]<=b, inBase=p=>s.v==='all'||p.raw[P.venue]===s.v;
 const fitsTopic=(i,j)=>s.t==='all'||papers[i].raw[P.tp]===s.t||papers[j].raw[P.tp]===s.t;
 const fitsPair=(i,j)=>!s.pair||papers[i].raw[P.tp]===s.pair[0]&&papers[j].raw[P.tp]===s.pair[1];
 const eList=d.edges.filter(([i,j])=>inBase(papers[i])&&inYear(papers[i])&&fitsTopic(i,j));
 const matches=s.pair?new Set(d.edges.filter(([i,j])=>fitsPair(i,j)).map(([i])=>i)):null;
 const filtered=papers.filter(p=>inBase(p)&&(matches?matches.has(p.id):(s.t==='all'||p.raw[P.tp]===s.t)));
 visible=filtered.filter(inYear);
 const nPair=s.pair?eList.filter(([i,j])=>fitsPair(i,j)).length:null;
 $('status').textContent=fmt(visible.length)+' 篇 · '+(a===b?a:a+'–'+b)+(activeFilters().length?' · '+activeFilters().join(' · '):'')+(nPair!==null?' · '+nPair+' 条所选方向引用':'');
 lastPoints=points($('atlas'),false);renderTopicKey();timeline(filtered);matrix(eList);results();
}
function near(e){
 const r=$('atlas').getBoundingClientRect(),xx=e.clientX-r.left,yy=e.clientY-r.top;let dist=49,p=null;
 for(const x of lastPoints){const z=(xx-x.x)**2+(yy-x.y)**2;if(z<dist){p=x.p;dist=z;}}
 return [p,xx,yy,r];
}
function drill(next){reset(next);goChapter('explore');if(next.q||next.paper!=null)$('workbench-papers').open=true;$('start').focus({preventScroll:true});}
function evidence(part){
 if(part==='teams'){
 const select=$('team'), renderTeam=()=>{
  const t=d.teams.find(r=>r[0]===Number(select.value))||d.teams[0], host=$('team-list');
  const [id,authors,all,assign,entropy,first,last,counts]=t;
  $('team-meta').textContent=first+'–'+last+' · '+authors+' 名作者 · '+assign+'/'+all+' 篇已分主题 · 归一化主题熵 '+entropy.toFixed(3);
  host.replaceChildren(...counts.slice(0,8).map(([topic,count,share])=>{
   const b=node('button',name(topic),'team-link'), n=node('span',count+' 篇 · '+(share*100).toFixed(1)+'%');
   b.type='button';b.style.setProperty('--share',(share*100).toFixed(2)+'%');b.append(n);b.onclick=()=>drill({t:topic});return b;
  }));
 };
 options(select,d.teams.map(t=>[t[0],'社区 '+t[0]+' · '+t[1]+' 名作者']));
 select.value=String(selectedCommunity);select.onchange=()=>{selectedCommunity=Number(select.value);renderTeam();drawTeamProfile();};renderTeam();drawTeamProfile();return;}
 if(part==='migration'){
 const ev=$('event-type'),renderEvents=()=>{
  const matches=d.events.filter(r=>ev.value==='全部'||ev.value===r.type);
  $('event-list').replaceChildren(...matches.map(r=>{
   const box=node('div',undefined,'evidence-row'), v=node('div',r.type+' · '+r.period_from+' → '+r.period_to,'evidence-tag');
   const mult=terms=>terms.map(ter=>ter.slice(0,3).join(' / ')).join('  +  ');
   const from=Array.isArray(r.source_terms[0])?mult(r.source_terms):r.source_terms.slice(0,3).join(' / ');
   const to=Array.isArray(r.target_terms[0])?mult(r.target_terms):r.target_terms.slice(0,3).join(' / ');
   box.append(v,node('strong',from+' → '+to),node('p','匹配相似度：'+r.similarities.map(x=>x.toFixed(2)).join('、')));return box;
  }));
 };
 ev.onchange=renderEvents;renderEvents();return;}
 if(part!=='bridges')return;
 $('bridge-list').replaceChildren(...d.bridges.map(([id,score,cross],i)=>{
  const row=papers[id].raw, b=node('button',row[P.title],'bridge-link');
  b.type='button';b.append(node('span','#'+(i+1)+' · '+row[P.yr]+' · BRIDGE '+score.toFixed(4)+' · 跨主题参考 '+(cross*100).toFixed(0)+'%'));
  b.onclick=()=>drill({t:row[P.tp],q:row[P.doi],paper:id});return b;
 }));
}
async function start(){
 const raw=await fetch(dataUrl);if(!raw.ok)throw Error(raw.status);d=await raw.json();names=d.topics;topics=Object.keys(names).map(Number);
 short=Object.fromEntries(topics.map(id=>[id,id<0?'U':String(id).padStart(2,'0')]));
 papers=d.papers.map((raw,id)=>({raw,id,search:(raw[P.title]+' '+raw[P.doi]).toLowerCase()}));
 bounds=['x','y'].flatMap(k=>{const vals=papers.map(x=>x.raw[P[k]]);return [Math.min(...vals),Math.max(...vals)];});
 $('stat-papers').textContent=fmt(papers.length);$('stat-topics').textContent=topics.length-1;$('stat-edges').textContent=fmt(d.edges.length);$('stat-years').textContent=ys.length;$('revision').textContent='RELEASE '+d.source.slice(0,8);
 options($('start'),ys.map(y=>[y,y]));options($('end'),ys.map(y=>[y,y]));options($('topic'),[['all','全部主题'],...topics.map(t=>[t,short[t]+' · '+name(t)])]);options($('venue'),[['all','全部会场'],...[...new Set(papers.map(r=>r.raw[P.venue]))].sort().map(v=>[v,v])]);
 $('start').onchange=e=>{s.a=+e.target.value;if(s.a>s.b)s.b=s.a;clearDrill();refresh();};
 $('end').onchange=e=>{s.b=+e.target.value;if(s.b<s.a)s.a=s.b;clearDrill();refresh();};
 $('topic').onchange=e=>{s.t=e.target.value==='all'?'all':+e.target.value;clearDrill();refresh();};
 $('venue').onchange=e=>{s.v=e.target.value;clearDrill();refresh();};
 $('reset').onclick=()=>reset();$('query').oninput=e=>{s.q=e.target.value;s.limit=8;results();};$('more').onclick=()=>{s.limit+=8;results();};
 $('matrix-all').onclick=()=>{s.all=!s.all;refresh();};
 $('atlas').onmousemove=e=>{const [p,x,y,r]=near(e), t=$('map-tip');t.hidden=!p;if(p){t.textContent=p.raw[P.yr]+' · '+p.raw[P.title];t.style.left=Math.max(5,Math.min(x+9,r.width-230))+'px';t.style.top=Math.max(5,y-35)+'px';}};
 $('atlas').onmouseleave=()=>{$('map-tip').hidden=true;};$('atlas').onclick=e=>{const [p]=near(e);if(!p)return;s.paper=p.id;$('workbench-papers').open=true;lastPoints=points($('atlas'),false);paperDetail();};
 for(const b of document.querySelectorAll('[data-story]')) b.onclick=()=>{if(b.dataset.story==='volume')reset({t:7,a:1990,b:2000});if(b.dataset.story==='llm')reset({t:23,a:2021,b:2025});if(b.dataset.story==='citation')reset({pair:[23,32]});goChapter('explore');$('start').focus({preventScroll:true});};
 const viewSize=new ResizeObserver(entries=>{for(const entry of entries){
   if(deckSlides[deckIndex].id==='overview'&&entry.target.id==='hero-map')points(entry.target,true);
   if(deckSlides[deckIndex].id==='explore'&&entry.target.id==='atlas')lastPoints=points(entry.target,false);
 }});
 viewSize.observe($('atlas'));viewSize.observe($('hero-map'));
 $('sources-download').onclick=downloadSources;
 mountActive();
}
start().catch(e=>{$('status').textContent='图谱加载失败，请刷新。';console.error(e);});

/* Full-height chapters with anchor, button and keyboard navigation. Long
 * data chapters can still scroll normally, including inside chart tables. */
const deckSlides=[...document.querySelectorAll('section[data-slide-index]')];
const deckLinks=[...document.querySelectorAll('.academic-header nav a')];
let deckIndex=0;
const mountedSlides=new Set();
function showCurrent(i){
 deckIndex=i;
 $('page-current').textContent=String(i+1).padStart(2,'0');
 $('page-total').textContent=String(deckSlides.length).padStart(2,'0');
 $('prev-slide').disabled=i===0;$('next-slide').disabled=i===deckSlides.length-1;
 const active=deckSlides[i].dataset.nav||deckSlides[i].id;
 deckLinks.forEach(a=>{if(a.hash==='#'+active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
 for(const a of $('deck-index').querySelectorAll('a')){if(a.hash==='#'+deckSlides[i].id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}
}
function deckGo(i,{hash=true}={}){
 const target=deckSlides[i];if(!target)return;
 for(const [j,slide] of deckSlides.entries())slide.hidden=j!==i;
 showCurrent(i);
 if(hash&&location.hash!=='#'+target.id)history.pushState(null,'','#'+target.id);
 window.scrollTo(0,0);
 mountActive();
}
function mountActive(){
 if(!d)return;
 const id=deckSlides[deckIndex].id;
 if(id==='overview'){points($('hero-map'),true);return;}
 if(id==='explore'){refresh();return;}
 if(mountedSlides.has(id))return;
 if(id==='questions')drawTrend();
 if(id==='migration'){initMigration();evidence('migration');}
 if(id==='teams')evidence('teams');
 if(id==='bridges'){drawCitationFlow($('citation-flow'));evidence('bridges');}
 if(id==='stories'||id==='finding-llm'||id==='finding-citation'||id==='closing')drawNarrative(id);
 drawExpansion(id);
 mountedSlides.add(id);
}
function goChapter(id){deckGo(deckSlides.findIndex(x=>x.id===id));}
function deckFromHash(){const i=deckSlides.findIndex(x=>location.hash==='#'+x.id);if(i>=0)deckGo(i,{hash:false,smooth:false});else if(!location.hash)deckGo(0,{hash:false,smooth:false});}
for(const a of document.querySelectorAll('a[href^="#"]'))a.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 const i=deckSlides.findIndex(s=>a.hash==='#'+s.id);if(i<0)return;e.preventDefault();deckGo(i);
});
$('prev-slide').onclick=()=>deckGo(deckIndex-1);$('next-slide').onclick=()=>deckGo(deckIndex+1);
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest?.('input,select,textarea,[contenteditable],.matrix,.evidence-scroll,[data-year]'))return;
 const k=e.key;
 if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(k)){
  const i=k==='Home'?0:k==='End'?deckSlides.length-1:deckIndex+(['ArrowDown','PageDown'].includes(k)?1:-1);
  if(i>=0&&i<deckSlides.length){e.preventDefault();deckGo(i);}
 }
});
window.addEventListener('hashchange',deckFromHash);
window.addEventListener('popstate',deckFromHash);
setupDeckMenu();
const initial=deckSlides.findIndex(x=>location.hash==='#'+x.id);
deckGo(initial>=0?initial:0,{hash:false});

function drawTrend(){
 const groups=[7,23,32], lines=['#ef476f','#00a890','#934bed'];
 const aggregate=ys.map(y=>{const records=papers.filter(p=>p.raw[P.yr]===y);
  return groups.map(t=>records.length?records.filter(p=>p.raw[P.tp]===t).length/records.length:0);
 });
 const W=540,H=275, left=43,right=520,top=18,bottom=238;
 const limit=Math.ceil(Math.max(...aggregate.flat())*20)/20;
 const y=v=>bottom-v/(limit||1)*(bottom-top);
 const x=i=>left+i/(ys.length-1)*(right-left);
 const plot=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'三种代表性研究主题按年占所有论文的份额'});
 for(let i=0;i<=4;i++){
  const value=limit*i/4;plot.append(svg('line',{x1:left,x2:right,y1:y(value),y2:y(value),stroke:'#dfe5eb'}),svg('text',{x:left-7,y:y(value)+4,'text-anchor':'end',fill:'#59687a','font-size':11},(100*value).toFixed(0)+'%'));
 }
 for(let i=0;i<ys.length;i++)if(i%5===0)plot.append(svg('text',{x:x(i),y:260,fill:'#59687a','font-size':11,'text-anchor':'middle'},ys[i]));
 groups.forEach((t,j)=>{
  plot.append(svg('path',{d:aggregate.map((a,i)=>(i?'L':'M')+x(i)+' '+y(a[j])).join(' '),stroke:lines[j],fill:'none','stroke-width':2.4,'vector-effect':'non-scaling-stroke'}));
  const b=node('button');const dot=node('i');dot.style.background=lines[j];b.type='button';b.append(dot,document.createTextNode(name(t)));b.onclick=()=>drill({t});$('compare-key').append(b);
 });
 $('trend-comparison').replaceChildren(plot);
}
function downloadSources(){
 const cell=v=>'"'+String(v).replaceAll('"','""')+'"';
 const rows=[['doi','source_workbook','source_sheet','source_release','public_record_url']];
 for(const p of papers){const id=p.raw[P.doi];
  rows.push([id,'IEEE VIS papers 1990-2025.xlsx','Main dataset',d.source,'https://doi.org/'+id]);
 }
 const u=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));
 const a=node('a');a.href=u;a.download='IEEE-VIS-record-sources.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
}

/* Figure-first narration. Chart lengths are all derived from the same records
   as the linked workbench, not separate presentation constants. */
const briefColors={red:'#ef476f',teal:'#00a890',violet:'#934bed',navy:'#184878',light:'#edf3f7',ink:'#1f2b38',dim:'#59687a',line:'#dfe5eb'};
function briefSVG(host,W,H,label){
 const g=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':label});
 host.replaceChildren(g);return g;
}
function caption(g,x,y,txt,opts={}){
 g.append(svg('text',{x,y,fill:briefColors.dim,'font-size':13,...opts},txt));
}
function exact(mark,txt){
 mark.append(svg('title',{},txt));return mark;
}
function topicSlice(topic,start,end){
 const window=papers.filter(p=>p.raw[P.yr]>=start&&p.raw[P.yr]<=end);
 return [window.filter(p=>p.raw[P.tp]===topic).length,window.length];
}
function countPair(from,to){
 return d.edges.reduce((n,[a,b])=>n+Number(papers[a].raw[P.tp]===from&&papers[b].raw[P.tp]===to),0);
}
function twoBars(host,records,{fill=briefColors.red,limit=Math.max(...records.map(r=>r[1])),suffix='',format=v=>String(v)}={}){
 const g=briefSVG(host,270,108,records.map(([l,v])=>l+' '+format(v)+suffix).join('，'));
 records.forEach(([label,value],i)=>{
  const y=18+i*45, width=221;
  caption(g,4,y,label);g.append(svg('rect',{x:4,y:y+8,width,height:12,rx:3,fill:briefColors.light}));
  g.append(exact(svg('rect',{x:4,y:y+8,width:width*value/(limit||1),height:12,rx:3,fill,opacity:i?'.66':'1'}),label+'：'+format(value)+suffix));
 });
 return g;
}
function activate(group,label,cb){
 group.setAttribute('tabindex','0');group.setAttribute('role','button');group.setAttribute('aria-label',label);
 group.classList.add('chart-pick');group.onclick=cb;group.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cb();}};
 return group;
}
function drawCitationFlow(host){
 const fr=countPair(23,32),rev=countPair(32,23),top=Math.max(fr,rev,1);
 const g=briefSVG(host,492,222,'两个论文主题之间的双向引用图');g.setAttribute('role','group');
 const z=[
  {y:72,fromX:125,toX:373,shade:briefColors.navy,n:fr,from:23,to:32},
  {y:151,fromX:373,toX:125,shade:briefColors.teal,n:rev,from:32,to:23},
 ];
 z.forEach(({y,fromX,toX,shade,n,from,to})=>{
  const direction=toX>fromX?1:-1,stroke=4+11*Math.sqrt(n/top),end=toX-direction*19;
  const label=name(from)+' → '+name(to)+'：'+n+' 条引用';
  const q=activate(exact(svg('g'),label),label,()=>drill({pair:[from,to]}));
  const arrow=[toX,y,end,y-11,end,y+11].join(' ');
  q.append(svg('path',{d:'M'+fromX+' '+y+' L'+toX+' '+y,stroke:'transparent','stroke-width':32}),
   svg('path',{d:'M'+fromX+' '+y+' L'+end+' '+y,stroke:shade,'stroke-width':stroke,'stroke-linecap':'round'}),
   svg('polygon',{points:arrow,fill:shade}));
  g.append(q);
 });
 for(const [x,t,sub,shade] of [[64,'大语言模型','自然语言接口',briefColors.navy],[428,'信息可视化','交互与评估',briefColors.teal]]){
  g.append(svg('circle',{cx:x,cy:111,r:39,fill:briefColors.light,stroke:shade,'stroke-width':2}));
  caption(g,x,113,t,{'text-anchor':'middle','font-size':16,fill:briefColors.ink,'font-weight':650});
  caption(g,x,177,sub,{'text-anchor':'middle'});
 }
}
function drawTeamProfile(){
 const host=$('team-profile');if(!host)return;
 const reference=d.teams.find(t=>t[0]===0);
 const comparison=d.teams.find(t=>t[0]===Number($('team').value))||d.teams.find(t=>t[0]===10);
 if(!reference||!comparison)return;
 const table=t=>new Map(t[7].map(([id,n,share])=>[id,{n,share}]));
 const a=table(reference),b=table(comparison);
 const ids=[...new Set([...reference[7].slice(0,3),...comparison[7].slice(0,3)].map(t=>t[0]))];
 const span=Math.max(.05,...ids.flatMap(id=>[a.get(id)?.share||0,b.get(id)?.share||0]));
 const rounded=Math.ceil(span*10)/10;
 const g=briefSVG(host,492,ids.length*51+41,'合作社区的主题占比：社区 0 与社区 '+comparison[0]);g.setAttribute('role','group');
 const plotX=203,width=264;
 for(const v of [0,rounded/2,rounded]){
  const vx=plotX+width*v/rounded;
  g.append(svg('line',{x1:vx,x2:vx,y1:22,y2:ids.length*51+15,stroke:briefColors.line}));
  caption(g,vx,15,(v*100).toFixed(0)+'%',{'text-anchor':'middle','font-size':11});
 }
 const q=[a,b],shades=[briefColors.violet,'#bd9aef'];
 ids.forEach((id,i)=>{
  const cy=38+i*51,name0=name(id);
  caption(g,4,cy+8,name0.length>14?name0.slice(0,13)+'…':name0,{fill:briefColors.ink});
  q.forEach((set,j)=>{
   const v=set.get(id)||{n:0,share:0}, label='社区 '+(j?comparison[0]:0)+'，'+name0+'：'+v.n+' 篇（'+(100*v.share).toFixed(1)+'%）';
   const mark=activate(exact(svg('g'),label),label,()=>drill({t:id}));
   mark.append(svg('rect',{x:plotX,y:cy+j*14,width:width*v.share/rounded,height:11,rx:2,fill:shades[j]}));
   if(v.share===0)mark.setAttribute('tabindex','-1');
   g.append(mark);
  });
 });
}
function drawNarrative(id){
 if(id==='stories'){
  const early=topicSlice(7,1990,2000),late=topicSlice(7,2021,2025);
  twoBars($('story-volume'),[['1990–2000',100*early[0]/early[1]],['2021–2025',100*late[0]/late[1]]],{fill:briefColors.red,limit:20,suffix:'%',format:v=>v.toFixed(2)});
  return;
 }
 if(id==='finding-llm'){
  const recent=topicSlice(23,2021,2025)[0], total=topicSlice(23,1990,2025)[0],g=briefSVG($('story-llm'),270,108,'语言模型主题：近年 '+recent+' 篇，占全期 '+total+' 篇');
  const k=255*recent/(total||1);
  g.append(exact(svg('rect',{x:4,y:28,width:255,height:26,rx:4,fill:briefColors.light}),'全期：'+total+' 篇'),
   exact(svg('rect',{x:4,y:28,width:k,height:26,rx:4,fill:briefColors.teal}),'2021–2025：'+recent+' 篇'),
   exact(svg('rect',{x:4+k,y:28,width:255-k,height:26,rx:2,fill:'#c0dcd7'}),'1990–2020：'+(total-recent)+' 篇'));
  caption(g,4,78,'近年 2021–2025');caption(g,261,78,'更早',{'text-anchor':'end'});return;
 }
 if(id==='finding-citation'){
  twoBars($('story-citation'),[['LLM → 交互',countPair(23,32)],['交互 → LLM',countPair(32,23)]],{fill:briefColors.violet,suffix:' 条'});return;
 }
 for(const [id2,shape,colorValue,label] of [
  ['recap-topic','M3 36 C26 35 38 17 58 24 S84 20 110 4',briefColors.red,'主题轨迹'],
  ['recap-team','M5 4 H44 M5 17 H103 M5 30 H68',briefColors.violet,'团队构成'],
  ['recap-flow','M5 10 H105 L93 3 M105 10 L93 17 M104 30 H5 L17 23 M5 30 L17 37',briefColors.navy,'引用方向']
 ]){
  const svg0=briefSVG($(id2),115,43,label);svg0.append(svg('path',{d:shape,stroke:colorValue,fill:'none','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}));
 }
}

/* Additional presentation chapters. Each chart is a new projection of data
   already loaded by the coordinated workbench. */
function setupDeckMenu(){
 const labels=['封面','数据与方法','演示路线','联动图谱','会场构成','主题演化','分期对比','核心团队','团队主题图','桥梁论文','引文邻域','体渲染发现','LLM 发现','引用发现','总结'];
 deckSlides.forEach((slide,i)=>{
  const li=node('li'),a=node('a',labels[i]);a.href='#'+slide.id;
  a.prepend(node('span',String(i+1).padStart(2,'0')));
  a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();$('deck-index').closest('details').open=false;deckGo(i);};
  li.append(a);$('deck-index').append(li);
 });
}
function drawExpansion(id){
 if(id==='walkthrough')document.querySelectorAll('[data-visit]').forEach(b=>b.onclick=()=>{
  const p=b.dataset.visit;
  drill(p==='early'?{a:1990,b:2000,t:7}:p==='late'?{a:2021,b:2025,t:7}:{});
 });
 if(id==='venues')initVenues();
 if(id==='community-gallery')drawCommunity();
 if(id==='citation-near')initNeighborhood();
}
function initVenues(){
 const venues=['Vis','InfoVis','SciVis','VAST'], shades=['#184878','#00a890','#f28e2b','#934bed'];
 const by=ys.map(y=>venues.map(v=>papers.filter(p=>p.raw[P.yr]===y&&p.raw[P.venue]===v).length));
 const host=$('venue-key');
 venues.forEach((v,j)=>{const bit=node('i');bit.style.background=shades[j];const b=node('button');b.type='button';b.append(bit,document.createTextNode(v));b.onclick=()=>drill({v});host.append(b);});
 function redraw(){
  const normalized=$('venue-mode').value==='share',W=900,H=315,left=51,top=19,base=278,step=23;
  const cap=normalized?1:Math.ceil(Math.max(...by.map(v=>v.reduce((a,b)=>a+b,0)))/50)*50;
  const g=briefSVG($('venue-chart'),W,H,'IEEE VIS 语料的年度会场构成');g.setAttribute('role','group');
  for(let i=0;i<=4;i++){const q=i*cap/4,Y=base-(base-top)*i/4;g.append(svg('line',{x1:left,x2:W-14,y1:Y,y2:Y,stroke:briefColors.line}));caption(g,left-8,Y+4,normalized?Math.round(q*100)+'%':Math.round(q),{'text-anchor':'end','font-size':12});}
  by.forEach((row,i)=>{
   const total=row.reduce((a,b)=>a+b,0),pos=left+4+i*step;
   const label=ys[i]+' 年 · '+row.map((v,j)=>venues[j]+' '+v+' 篇').join(' · ');
   const stack=activate(exact(svg('g',{'data-venue-year':ys[i]}),label),label,()=>drill({a:ys[i],b:ys[i]}));
   stack.append(svg('rect',{x:pos,y:top,width:step,height:base-top,fill:'transparent'}));
   let y=base;
   row.forEach((n,j)=>{const h=(base-top)*(normalized?n/(total||1):n)/cap;if(!n)return;y-=h;stack.append(svg('rect',{x:pos+1,y,width:step-4,height:h,fill:shades[j],stroke:'white','stroke-width':.3}));});
   g.append(stack);
   if(i%5===0)caption(g,pos+9,302,ys[i],{'text-anchor':'middle','font-size':11});
  });
 }
 $('venue-mode').onchange=redraw;redraw();
}
function initMigration(){
 const eras=[[1990,2000],[2001,2010],[2011,2020],[2021,2025]];
 for(const id of ['period-a','period-b'])options($(id),eras.map(([a,b],i)=>[i,a+'–'+b]));
 $('period-a').value=0;$('period-b').value=3;
 const host=$('migration-key');
 function redraw(change){
  let a=+$('period-a').value,b=+$('period-b').value;
  if(a===b){
   if(change?.target.id==='period-a'){b=(a+1)%eras.length;$('period-b').value=b;}
   else {a=(b+eras.length-1)%eras.length;$('period-a').value=a;}
  }
  const [A,B]=[eras[a],eras[b]], counts=t=>[topicSlice(t,...A),topicSlice(t,...B)];
  const M=topics.filter(t=>t>=0).map(t=>({t,v:counts(t)})).sort((x,y)=>(y.v[0][0]+y.v[1][0])-(x.v[0][0]+x.v[1][0])).slice(0,7);
  const g=briefSVG($('migration-chart'),900,338,'比较两个时期最活跃主题的论文份额');g.setAttribute('role','group');
  const L=192,R=730,Y0=40,Y1=280;
  const cap=Math.ceil(20*Math.max(...M.flatMap(x=>x.v.map(([n,total])=>n/(total||1)))))/20||.1;
  const y=v=>Y1-(Y1-Y0)*v/cap;
  for(let i=0;i<=4;i++){const v=i*cap/4,Y=y(v);g.append(svg('line',{x1:L,x2:R,y1:Y,y2:Y,stroke:briefColors.line}));caption(g,L-9,Y+4,Math.round(v*100)+'%',{'text-anchor':'end','font-size':12});}
  caption(g,L,318,A.join('–'),{'text-anchor':'middle','font-weight':700});caption(g,R,318,B.join('–'),{'text-anchor':'middle','font-weight':700});
  host.replaceChildren();
  for(const {t,v} of M){
   const q=v.map(([n,k])=>n/(k||1)),line='M'+L+' '+y(q[0])+'L'+R+' '+y(q[1]), action=()=>drill({t});
   const label=name(t)+'：'+v.map(([n,k],i)=>(i?B:A).join('–')+' '+n+'/'+k+'（'+(100*q[i]).toFixed(2)+'%）').join('；');
   const mark=activate(exact(svg('g'),label),label,action);
   mark.append(svg('path',{d:line,stroke:'transparent','stroke-width':20}),svg('path',{d:line,stroke:color(t),'stroke-width':2.8,fill:'none'}),
    ...[L,R].map((x,i)=>svg('circle',{cx:x,cy:y(q[i]),r:5,fill:color(t),stroke:'white','stroke-width':1.25})));
   g.append(mark);
   const bt=node('button'),bit=node('i');bt.type='button';bit.style.backgroundColor=color(t);bt.append(bit,document.createTextNode(name(t)));bt.onclick=action;host.append(bt);
  }
 }
 $('period-a').onchange=redraw;$('period-b').onchange=redraw;redraw();
}
function drawCommunity(){
 const rr=d.teams.slice(0,8),sum=new Map();
 rr.forEach(t=>t[7].forEach(([id,n])=>sum.set(id,(sum.get(id)||0)+n)));
 const cc=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,7).map(([id])=>id);
 const tbl=node('table'),head=node('thead'),hr=node('tr');hr.append(node('th','社区 / 主题'));
 for(const id of cc){const th=node('th',name(id));th.scope='col';hr.append(th);}head.append(hr);tbl.append(head);
 const tb=node('tbody');
 for(const [id,authors,paper,assigned,,, ,split] of rr){
  const row=node('tr'),label=node('th','社区 '+id);label.scope='row';label.title=authors+' 名作者；'+assigned+' / '+paper+' 篇已归类';row.append(label);
  const rrMap=new Map(split.map(([topic,n,p])=>[topic,[n,p]]));
  for(const t of cc){
   const td=node('td'),bt=node('button'),[n,p]=rrMap.get(t)||[0,0];
   const name0='社区 '+id+' · '+name(t)+' · '+n+' 篇（'+(p*100).toFixed(1)+'%）';
   bt.type='button';bt.title=name0;bt.setAttribute('aria-label',name0);
   bt.style.background='color-mix(in srgb, #934bed '+Math.round(Math.min(1,p/.55)*100)+'%, #f6f8fa)';
   bt.onclick=()=>{selectedCommunity=id;if($('team').options.length){$('team').value=String(id);$('team').dispatchEvent(new Event('change'));}drill({t});};
   td.append(bt);row.append(td);
  }tb.append(row);
 }tbl.append(tb);$('community-map').replaceChildren(tbl);
}
function initNeighborhood(){
 const bridges=d.bridges.slice(0,10).map(([id])=>papers[id]);
 options($('near-paper'),bridges.map(p=>[p.id,p.raw[P.title]]));
 function redraw(){
  const id=+$('near-paper').value,p=papers[id],outgoing=$('near-direction').value==='out';
  const nei=d.edges.filter(([a,b])=>outgoing?a===id:b===id).map(([a,b])=>papers[outgoing?b:a])
   .sort((a,b)=>b.raw[P.in]-a.raw[P.in]||a.id-b.id).slice(0,5);
  const media=window.matchMedia('(max-width:760px)');
  if(media.matches){drawSmallNeighborhood(p,nei,outgoing);return;}
  const g=briefSVG($('near-network'),900,Math.max(240,67*nei.length),'论文局部引文图');g.setAttribute('role','group');
  const cx=268,cy=Math.max(120,67*nei.length/2), R=566;
  if(!nei.length)caption(g,R,cy,'此方向无语料内论文',{fill:briefColors.ink});
  const link=row=>drill({t:row.raw[P.tp],q:row.raw[P.doi],paper:row.id});
  function shorten(s,n){return s.length>n?s.slice(0,n-1)+'…':s;}
  for(const [i,o] of nei.entries()){
   const y=34+i*67, shade=color(o.raw[P.tp]), end=outgoing?R-11:cx+10;
   g.append(svg('path',{d:'M'+cx+' '+cy+' C'+(cx+90)+' '+cy+' '+(R-92)+' '+y+' '+R+' '+y,stroke:shade,'stroke-opacity':.64,'stroke-width':2.6,fill:'none'}));
   if(outgoing)g.append(svg('polygon',{points:(end+10)+','+y+' '+(end-5)+','+(y-6)+' '+(end-5)+','+(y+6),fill:shade}));
   const choose=activate(exact(svg('g'),o.raw[P.title]),o.raw[P.title],()=>link(o));
   choose.append(svg('rect',{x:R-10,y:y-23,width:327,height:47,rx:5,fill:'#f6f8fa',stroke:'#dfe5eb'}),svg('circle',{cx:R,cy:y,r:7,fill:shade}));
   caption(choose,R+15,y-1,shorten(o.raw[P.title],44),{'font-size':12,fill:briefColors.ink,'font-weight':650});
   caption(choose,R+15,y+14,o.raw[P.yr]+' · '+shorten(name(o.raw[P.tp]),17),{'font-size':11});
   g.append(choose);
  }
  const self=activate(exact(svg('g'),p.raw[P.title]),p.raw[P.title],()=>link(p));
  self.append(svg('rect',{x:16,y:cy-40,width:250,height:80,rx:7,fill:'#edf3f7',stroke:'#184878'}));
  const t=p.raw[P.title],cut=t.length>31?t.lastIndexOf(' ',31):t.length;
  caption(self,28,cy-9,shorten(t.slice(0,Math.max(cut,28)),31),{'font-size':14,fill:briefColors.navy,'font-weight':700});
  if(t.length>Math.max(cut,28))caption(self,28,cy+11,shorten(t.slice(Math.max(cut,28)).trim(),31),{'font-size':14,fill:briefColors.navy,'font-weight':700});
  caption(self,28,cy+28,p.raw[P.yr]+' · 中心论文',{'font-size':11});
  if(!outgoing&&nei.length)self.append(svg('polygon',{points:'267,'+cy+' 280,'+(cy-6)+' 280,'+(cy+6),fill:briefColors.navy}));
  g.append(self);
 }
 $('near-paper').onchange=redraw;$('near-direction').onchange=redraw;window.matchMedia('(max-width:760px)').addEventListener('change',redraw);redraw();
}
function drawSmallNeighborhood(p,neighbors,outgoing){
 const link=row=>drill({t:row.raw[P.tp],q:row.raw[P.doi],paper:row.id});
 const g=briefSVG($('near-network'),390,Math.max(180,107+neighbors.length*64),'论文局部引文图');g.setAttribute('role','group');
 function wrapWords(t){
  const k=t.length>38?t.lastIndexOf(' ',38):t.length, first=t.slice(0,k>17?k:38);
  const rest=t.slice(first.length).trim();
  return [first,rest.length>37?rest.slice(0,36)+'…':rest];
 }
 function box(row,x,y,w,central){
  const shade=central?briefColors.navy:color(row.raw[P.tp]);
  const q=activate(exact(svg('g'),row.raw[P.title]),row.raw[P.title],()=>link(row));
  q.append(svg('rect',{x,y,width:w,height:53,rx:6,fill:central?'#edf3f7':'#f6f8fa',stroke:shade}));
  const [a,b]=wrapWords(row.raw[P.title]);
  caption(q,x+10,y+18,a,{fill:briefColors.ink,'font-size':12,'font-weight':700});
  if(b)caption(q,x+10,y+33,b,{fill:briefColors.ink,'font-size':12,'font-weight':700});
  caption(q,x+10,y+46,row.raw[P.yr]+' · '+(central?'中心论文':name(row.raw[P.tp])),{'font-size':10});
  g.append(q);
 }
 for(const [i,n] of neighbors.entries()){
  const y=94+i*64,shade=color(n.raw[P.tp]),endX=47,Y=y+24;
  g.append(svg('path',{d:'M 30 59 V '+Y+' H '+endX,fill:'none',stroke:shade,'stroke-width':2}));
  if(outgoing)g.append(svg('polygon',{points:endX+','+Y+' '+(endX-8)+','+(Y-5)+' '+(endX-8)+','+(Y+5),fill:shade}));
  box(n,endX,y,338,false);
 }
 if(!neighbors.length)caption(g,48,106,'此方向无语料内论文');
 if(!outgoing&&neighbors.length)g.append(svg('polygon',{points:'30,60 24,72 36,72',fill:briefColors.navy}));
 box(p,12,6,373,true);
}
