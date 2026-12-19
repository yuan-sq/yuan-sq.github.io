(() => {
'use strict';
const $=id=>document.getElementById(id),M=window.ML,D=window.ML_DATA,summary=window.ML_SUMMARY;
D.topics=summary.topics;
const V=M.views,venue=D.key,acl=venue==='acl',focus=acl?'formats':venue==='icml'?'cohorts':'tracks';
const zh={acl:'计算语言学协会年会',icml:'国际机器学习大会',iclr:'国际学习表征会议',neurips:'神经信息处理系统大会'}[venue];
const pages={
 home:['总览','Overview'],annual:['年度纵览','Annual review'],trend:['主题演化','Topic evolution'],
 topics:['主题图鉴','Topic index'],matrix:['主题交叉','Topic intersections'],
 terms:['术语消长','Term dynamics'],pairs:['词组共现','Word co-occurrence'],
 teams:['合作网络','Coauthorship'],scale:['合作规模','Team size'],
 [focus]:({acl:['长短文对照','Long & short papers'],icml:['作者回访','Author cohorts'],iclr:['展示类型','Presentation formats'],neurips:['论文赛道','Publication tracks']})[venue],
 ...(acl?{languages:['语言版图','Languages in titles'],awards:['获奖论文','Awarded papers']}:{}),
 compare:[acl?'四会对照':'三会对照','Across conferences'],papers:['论文检索','Paper library'],
 cases:['研究发现','Findings'],method:['数据与方法','Data & methods']
};
const groups={annual:'时间与主题',terms:'论文语言',teams:'作者与团队',[focus]:'会议专题',papers:'发现与查证'};
const order=Object.keys(pages),pad=n=>String(n).padStart(2,'0'),f=n=>Number(n).toLocaleString('en-US');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const palette=['#8db9ff','#68e6c3','#ff99c7','#ffbf88','#b39cff','#72d6ff','#e2ea8b','#f58b82','#98abff','#ceaaf7','#b6ebdc','#6ecae7','#e9a8f4','#75dacb','#fac987','#9dceff','#fc9baa','#9aebe6','#aaacfb','#fcdf82','#c5ee98','#85d6fd','#ff9d91','#d9beff','#98d8a3','#ec9aeb'];
const color=t=>palette[t]||'#b8c8de';
const defaults={lo:D.first,hi:D.last,topic:null,author:null,q:''};
const S={...defaults};
const num=(x,last)=>x!==null&&x!==''&&Number.isInteger(+x)&&+x>=0&&+x<last?+x:null;
const year=(x,alt)=>x!=null&&Number.isInteger(+x)&&+x>=D.first&&+x<=D.last?+x:alt;
let route,stop,gen=0,loadPromise,titles=[];
function set(patch){
 const s={...S,...patch};
 S.lo=year(s.lo,D.first);S.hi=year(s.hi,D.last);
 if(S.lo>S.hi)[S.lo,S.hi]=[S.hi,S.lo];
 S.topic=num(s.topic,D.topics.length);S.author=num(s.author,D.annual.at(-1)[2]);
 S.q=String(s.q||'').trim().slice(0,160);
}
function url(path){
 const params=new URLSearchParams();
 for(const [k,v] of Object.entries(S))if(v!==defaults[k])params.set(k,v);
 return '#'+path+(params.size?'?'+params:'');
}
const norm=x=>x.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function list(overrides={}){
 const {lo,hi,topic,author,q}={...S,...overrides};
 const phrase=norm(q),ids=[];
 for(let i=0;i<D.papers.length;i++){
  const [y,,a,,m]=D.papers[i];
  if(y<lo||y>hi||(topic!=null&&!(m&(1<<topic)))||(author!=null&&!a.includes(author)))continue;
  if(phrase&&!titles[i].includes(phrase))continue;
  ids.push(i);
 }
 return ids
}
function go(path,patch={}){
 if(!order.includes(path))return;
 if($('detail').open)$('detail').close();
 set(patch);
 if(location.hash!==url(path))history.pushState(null,'',url(path));
 render(path,true)
}
function pick(patch){
 set(patch);history.replaceState(null,'',url(route));render(route,false)
}
function sync(){
 const raw=location.hash.slice(1),i=raw.indexOf('?'),path=i<0?raw:raw.slice(0,i);
 set({...defaults,...Object.fromEntries(new URLSearchParams(i<0?'':raw.slice(i+1)))});
 if($('detail').open)$('detail').close();
 render(order.includes(path)?path:'home',true)
}
Object.assign(M,{D,S,compare:summary.compare,f,esc,color,go,pick,paper,list});
const link=(p,body)=>`<a data-ml-nav="${p}" href="${esc(url(p))}" aria-label="${pages[p][0]}" ${p===route?'aria-current="page"':''}>${body}</a>`;
function hero(){
 const app=$('app'),labels=D.annual.filter((a,i)=>i%(D.last-D.first>20?5:2)===0&&a[0]<D.last-(acl?3:1)||a[0]===D.last);
 const hl=acl?'A<em>CL</em>':D.name==='NeurIPS'?'Neur<em>IPS</em>':D.name.slice(0,2)+'<em>'+D.name.slice(2)+'</em>';
 app.innerHTML=`<section id="cover"><canvas id="sky" aria-hidden="true"></canvas>
 <a class="return-site" href="../#projects">↖　个人主页</a>
 <div class="intro"><div class="cover-kicker">${D.first} — <span id="endLabel"></span></div>
 <h1 aria-label="${D.name}">${hl}</h1><h2>${zh}论文图谱</h2>
 <div class="stats"><div><b id="pubN"></b>研究论文</div><div><b id="byN"></b>不同署名</div><div><b id="spanN"></b>收录年份</div></div>
 <div class="explore"><button type="button" class="primary" id="start">探索图谱 <span>→</span></button><small><kbd>←</kbd> <kbd>→</kbd>　方向键翻页</small></div></div>
 <div class="timeline"><button type="button" id="play" aria-label="按年播放">▶</button><div class="track">
 <input id="year" type="range" min="${D.first}" max="${D.last}" value="${S.hi}" aria-label="累计至年份">
 <div>${labels.map(([y])=>`<span style="left:${100*(y-D.first)/(D.last-D.first)}%">${y}</span>`).join('')}</div></div>
 <output id="yearLabel" for="year"></output></div></section>`;
 let timer;
 const art=(acl?window.aclArt:window.atlasArt)($('sky'),venue,{progress:(S.hi-D.first)/(D.last-D.first)});
 function show(y){
  const index=y-D.first,[,n,a]=D.annual[index],p=index/(D.last-D.first);
  $('year').value=y;$('year').style.setProperty('--at',(100*p)+'%');$('endLabel').textContent=$('yearLabel').textContent=y;
  $('pubN').textContent=f(n);$('byN').textContent=f(a);$('spanN').textContent=index+1;
  art.set(p)
 }
 const halt=()=>{clearInterval(timer);timer=null;$('play').textContent='▶';$('play').ariaLabel='按年播放'};
 function choose(y){set({hi:y,lo:Math.min(y,S.lo)});show(y);history.replaceState(null,'',url('home'))}
 $('play').onclick=()=>{
  if(timer)return halt();if(S.hi===D.last)choose(D.first);
  $('play').textContent='Ⅱ';$('play').ariaLabel='暂停';
  timer=setInterval(()=>{choose(S.hi+1);if(S.hi>=D.last)halt()},570)
 };
 $('year').oninput=e=>{halt();choose(+e.target.value)};
 $('year').onpointerup=e=>e.target.blur();
 $('start').onclick=()=>go('annual',{...defaults,hi:S.hi});
 show(S.hi);return ()=>{clearInterval(timer);art.destroy()}
}
async function getData(){
 if(D.papers)return;
 if(!loadPromise){
  loadPromise=(async()=>{
   const read=async name=>{
    let r=await fetch(name);if(!r.ok)throw Error('Data '+r.status);return r.json()
   };
   const pieces=await Promise.all([...D.authorFiles,...D.paperFiles].map(read));
   const people=pieces.splice(0,D.authorFiles.length).flat(),papers=pieces.flat();
   if(papers.length!==D.annual.at(-1)[1]||people.length!==D.annual.at(-1)[2])throw Error('Missing data');
   D.authors=people;D.papers=papers;titles=papers.map(x=>norm(x[1]));
  })().catch(err=>{loadPromise=null;throw err})
 }
 return loadPromise
}
function filters(){
 const nav=$('filters'),compare=route==='compare';
 if(['cases','method',focus].includes(route)){nav.hidden=true;return}
 const possible=compare&&acl&&S.hi>=2013&&S.lo<=2025?D.annual.filter(([y])=>summary.compare.every(v=>v.rows.some(r=>r[0]===y))):D.annual;
 const years=which=>possible.map(([y])=>`<option ${Math.min(possible.at(-1)[0],Math.max(S[which],possible[0][0]))===y?'selected':''}>${y}</option>`).join('');
 nav.innerHTML=`<div class="date-pair"><select id="lo" aria-label="起始年">${years('lo')}</select><span>—</span><select id="hi" aria-label="结束年">${years('hi')}</select></div>
 <select id="topic" aria-label="研究主题">${compare?'':'<option value="">全部主题</option>'}${D.topics.map(({name},i)=>`<option value="${i}" ${S.topic===i?'selected':''}>${name}</option>`).join('')}</select>
 ${compare?'':`<form id="find"><input type="search" id="query" value="${esc(S.q)}" maxlength="160" placeholder="检索论文标题" aria-label="检索论文标题"><button type="submit" aria-label="应用标题检索">↵</button></form>
 ${S.author===null?'':`<button id="untag" title="清除作者筛选">${esc(D.authors[S.author])} ×</button>`}`}
 <button id="reset">重置</button>`;
 $('lo').onchange=e=>pick({lo:+e.target.value,hi:Math.max(S.hi,+e.target.value)});
 $('hi').onchange=e=>pick({hi:+e.target.value,lo:Math.min(S.lo,+e.target.value)});
 $('topic').onchange=e=>pick({topic:e.target.value===''?null:+e.target.value});
 if($('find')){
  $('find').onsubmit=e=>{e.preventDefault();pick({q:$('query').value})};
  $('query').onsearch=e=>{if(!e.target.value&&S.q)pick({q:''})};
 }
 if($('untag'))$('untag').onclick=()=>pick({author:null});
 $('reset').onclick=()=>pick(defaults)
}
async function render(path,scroll){
 const ticket=++gen;
 if(typeof stop==='function')stop();stop=null;route=path;
 if(scroll)window.scrollTo(0,0);
 const i=order.indexOf(path),[title,en]=pages[path],last=order[i-1],next=order[i+1]||'home';
 $('top').hidden=$('rail').hidden=!i;
 document.body.classList.toggle('reading',!!i);
 document.title=i?title+' · '+D.name+' Atlas':D.name+' Atlas · '+zh+'论文图谱';
 $('top').innerHTML=$('rail').innerHTML='';
 if(!i){stop=hero();return}
 $('top').style.setProperty('--pos',(i+1)/order.length*100+'%');
 $('top').innerHTML=`<a class="logo" href="${esc(url('home'))}" data-ml-nav="home"><i></i>${D.name} <span>Atlas</span></a><nav>${link(last,'‹ <span>'+pages[last][0]+'</span>')}<small>${pad(i+1)} / ${order.length}</small>${link(next,'<span>'+pages[next][0]+'</span> ›')}</nav><div class="tools"><a href="../#projects">个人主页</a>${link('method','关于')}</div>`;
 $('rail').innerHTML=order.map((key,j)=>(groups[key]?'<strong>'+groups[key]+'</strong>':'')+link(key,'<small>'+pad(j+1)+'</small>'+pages[key][0])).join('');
 const cur=$('rail').querySelector('[aria-current]'),rail=$('rail');
 if(innerWidth<=990)rail.scrollLeft=cur.offsetLeft-(rail.clientWidth-cur.clientWidth)/2;
 else if(cur.offsetTop+cur.clientHeight>rail.clientHeight+rail.scrollTop||cur.offsetTop<rail.scrollTop)rail.scrollTop=cur.offsetTop-rail.clientHeight/2;
 $('app').innerHTML=`<section class="page"><div class="heading"><div><div class="eyebrow">${en}</div><h1>${title}</h1></div><div id="filters"></div></div><div id="scene"></div></section>`;
 const el=$('scene');
 if(!D.papers){
  el.innerHTML='<p class="empty-note" role="status">正在读取 '+D.name+' 论文索引…</p>';
  try{await getData()}catch(e){
   if(ticket!==gen)return;
   el.innerHTML='<div class="empty-note">没有读到完整书目。<button class="inline" type="button">重新载入</button></div>';
   el.querySelector('button').onclick=()=>render(path,false);return
  }
 }
 if(ticket!==gen)return;
 el.innerHTML='';filters();stop=V[path](el,M)
}
function paper(i){
 const p=D.papers[i];if(!p)return;
 const [y,title,authors,href,mask]=p;
 const origin=acl?'ACL Anthology':href.startsWith('https://arxiv.org')?'arXiv':venue==='iclr'?'OpenReview':venue==='icml'?'PMLR':'NeurIPS';
 const matches=D.topics.map((g,t)=>mask&(1<<t)?`<button data-tag="${t}" style="--chip:${color(t)}">${g.name}</button>`:'').join('');
 const format=acl?({l:' · 长文',s:' · 短文'}[D.formats[i]]||''):'';
 const awards=D.awards?.[i],extra=D.additional?.[i];
 $('sheet').innerHTML=`<div class="eyebrow">${D.name} · ${y}${format}</div><h2 id="docTitle">${esc(title)}</h2><h3>论文署名</h3>
 <div class="paper-chips">${authors.map(a=>`<button data-person="${a}">${esc(D.authors[a])}</button>`).join('')||'原始记录缺署名'}</div><h3>题名命中的主题</h3><div class="paper-chips">${matches||'未命中当前词表'}</div>
 ${awards?`<h3>获奖标注</h3><p class="acl-prize">${awards.map(esc).join(' · ')}</p>`:''}
 ${extra?extra.map(url=>`<a class="acl-extra" href="${esc(url)}" target="_blank" rel="noopener">查看合并的同题记录 ↗</a>`).join(''):''}
 <a class="primary" rel="noopener" target="_blank" href="${esc(href)}">在 ${origin} 查看原文 ↗</a>`;
 $('sheet').querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>go('teams',{...defaults,author:+b.dataset.person}));
 $('sheet').querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>go('trend',{...defaults,topic:+b.dataset.tag}));
 $('detail').showModal();$('detail').scrollTop=0
}
$('close').onclick=()=>$('detail').close();
$('detail').onclick=e=>{if(e.target===$('detail')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
addEventListener('hashchange',sync);
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-ml-nav]');
 if(!a||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
 e.preventDefault();go(a.dataset.mlNav)
});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||$('detail').open||e.target.closest('input,select,textarea,[contenteditable],[role=slider],[role=grid]'))return;
 const d=['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:['ArrowLeft','ArrowUp','PageUp'].includes(e.key)?-1:0;
 if(d){e.preventDefault();if(!e.repeat)go(order[(order.indexOf(route)+d+order.length)%order.length])}
});
sync()
})();
