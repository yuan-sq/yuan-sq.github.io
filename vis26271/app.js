'use strict';
const $=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US');
const ys=Array.from({length:36},(_,i)=>1990+i), P={yr:0,venue:1,tp:2,x:3,y:4,title:5,doi:6,in:7};
const s={a:1990,b:2025,t:'all',v:'all',y:null,pair:null,all:false,q:'',limit:8,paper:null};
let d,papers,names,short,topics,visible=[],lastPoints=[], bounds;
const palette=['#53dbcb','#d7fa76','#ff976c','#9dacff','#f4ca74','#78ceff','#e5b1e7','#ffaeaa','#96d6a2','#a9bdd1','#d0bcfc','#a5e7e9'];
const color=t=>t<0?'#84949a':palette[(t*7)%palette.length];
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
 if(!isHero&&s.paper!==null){const sel=hit.find(v=>v.p.id===s.paper);if(sel){ctx.globalAlpha=1;ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(sel.x,sel.y,5.8,0,Math.PI*2);ctx.stroke();}}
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
 for(let n=0;n<=max;n+=stepTick){const yy=bot-(bot-top)*n/max;c.append(svg('line',{x1:left,x2:W-right,y1:yy,y2:yy,stroke:'#32464b','stroke-width':1}),svg('text',{x:left-5,y:yy+3,'text-anchor':'end',fill:'#a7bbb9','font-size':10},n));}
 ys.forEach((y,i)=>{
  const n=counts.get(y), enabled=y>=s.a&&y<=s.b, xx=left+i*step;
  const hh=n?(bot-top)*n/max:2;
  const label=y+'年 · '+n+' 篇'+(s.t!=='all'?' / 当年 '+baseline.get(y)+' 篇':'');
  const g=svg('g',{...(enabled?{role:'button',tabindex:0,'aria-pressed':y===s.y,'aria-label':label}:{}),'data-year':y});
  g.append(svg('title',{},label),svg('rect',{x:xx,y:top,width:step,height:bot-top,fill:'transparent'}),svg('rect',{x:xx+1.7,y:bot-hh,width:step-3.4,height:hh,rx:2,fill:y===s.y?'#d6fa76':(s.t==='all'?'#59dece':color(s.t)),opacity:enabled?(s.y===null||s.y===y?'.94':'.36'):'.23',class:'bar'}));
  if(enabled){const f=()=>{s.y=s.y===y?null:y;s.pair=null;s.paper=null;s.limit=8;refresh();$('timeline').querySelector('[data-year="'+y+'"]')?.focus({preventScroll:true});};g.onclick=f;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f();}};}
  c.append(g);if(i%5===0||y===2025)c.append(svg('text',{x:xx+step/2,y:289,'text-anchor':'middle',fill:'#a7bbb9','font-size':10},y));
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
   const intensity=Math.log1p(count)/Math.log1p(mx);bt.style.backgroundColor=count?'rgb('+Math.round(16+100*intensity)+' '+Math.round(31+117*intensity)+' '+Math.round(40+78*intensity)+')':'#0e1a20';bt.style.color=intensity>.76?'#091616':'#eaf5f3';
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
 holder.append(label,meta,doiLink(p,'打开 DOI ↗'));clear.replaceChildren(holder);clear.hidden=false;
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
function drill(next){reset(next);$('explore').scrollIntoView();$('start').focus({preventScroll:true});}
function evidence(){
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
 select.onchange=renderTeam;renderTeam();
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
 ev.onchange=renderEvents;renderEvents();
 $('bridge-list').replaceChildren(...d.bridges.map(([id,score,cross],i)=>{
  const row=papers[id].raw, b=node('button',row[P.title],'bridge-link');
  b.type='button';b.append(node('span','#'+(i+1)+' · '+row[P.yr]+' · BRIDGE '+score.toFixed(4)+' · 跨主题参考 '+(cross*100).toFixed(0)+'%'));
  b.onclick=()=>drill({t:row[P.tp],q:row[P.doi],paper:id});return b;
 }));
}
async function start(){
 const raw=await fetch('./vis26271/data.json');if(!raw.ok)throw Error(raw.status);d=await raw.json();names=d.topics;topics=Object.keys(names).map(Number);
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
 $('atlas').onmouseleave=()=>{$('map-tip').hidden=true;};$('atlas').onclick=e=>{const [p]=near(e);if(!p)return;s.paper=p.id;lastPoints=points($('atlas'),false);paperDetail();};
 for(const b of document.querySelectorAll('[data-story]')) b.onclick=()=>{if(b.dataset.story==='volume')reset({t:7});if(b.dataset.story==='llm')reset({t:23});if(b.dataset.story==='citation')reset({pair:[23,32]});$('explore').scrollIntoView();$('start').focus({preventScroll:true});};
 new ResizeObserver(()=>{points($('hero-map'),true);lastPoints=points($('atlas'),false);}).observe($('atlas'));
 points($('hero-map'),true);refresh();evidence();
}
start().catch(e=>{$('status').textContent='图谱加载失败，请刷新。';console.error(e);});
