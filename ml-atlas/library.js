(() => {
'use strict';
const M=window.ML, V=M.views;
const pct=(x,n)=>n?(100*x/n).toFixed(2)+'%':'—';
const trend=(n,old)=>old?(n>=old?'+':'')+((n/old-1)*100).toFixed(1)+'%':'—';
const titles=(ids,{D,esc})=>ids.map(i=>`<button class="ar-paper" data-id="${i}"><span>${esc(D.papers[i][1])}</span><b>↗</b></button>`).join('');
const empty='<p class="empty-note">未找到符合条件的论文，试试放宽年份或重置筛选。</p>';
V.annual=(el,M)=>{
 const {D,S,list,f,color}=M, base=list({topic:null}), ids=list();
 if(!ids.length){el.innerHTML=empty;return}
 const rows=Array.from({length:S.hi-S.lo+1},(_,i)=>({y:S.lo+i,ids:[],total:0}));
 for(const i of base)rows[D.papers[i][0]-S.lo].total++;
 for(const i of ids)rows[D.papers[i][0]-S.lo].ids.push(i);
 let sel=rows.findLastIndex(d=>d.ids.length),share=false;
 el.innerHTML=`<div class="ar-grid"><div class="panel ar-left">
 <div class="ar-head"><h2>${S.topic==null?'年度收录量':D.topics[S.topic].name+' · 年度变化'}</h2>
 ${S.topic==null?`<span>共 ${f(ids.length)} 篇</span>`:'<div class="ar-mode"><button aria-pressed="true">篇数</button><button aria-pressed="false">占比</button></div>'}</div>
 <div id="ar-plot"></div><div class="ar-footer">选择年份，联动查看署名、主题与论文</div><div id="ar-stat"></div></div>
 <aside class="panel ar-right"><h2 id="ar-y"></h2><div id="ar-topics"></div><div class="ar-footer">标题可命中多个主题，点击查看历年变化</div></aside>
 <section class="panel ar-base"><div class="ar-head"><h2 id="ar-sample"></h2><button class="inline" id="ar-all">查看当年全部 →</button></div><div id="ar-records"></div></section></div>`;
 const $=sel=>el.querySelector(sel);
 function detail(){
  const {y,ids:sub,total}=rows[sel],n=sub.length;
  const a=new Set(),t=D.topics.map((x,i)=>({n:0,i,name:x.name}));
  for(const index of sub){
   const p=D.papers[index];p[2].forEach(i=>a.add(i));
   t.forEach(r=>{if(p[4]&(1<<r.i))r.n++});
  }
  const top=t.filter(r=>r.n&&r.i!==S.topic).sort((a,b)=>b.n-a.n).slice(0,6);
  $('#ar-stat').innerHTML=[[y+' 年论文',f(n)+' 篇'],['较上一年',trend(n,rows[sel-1]?.ids.length)],['不同署名',f(a.size)],S.topic==null?['命中主题',t.filter(x=>x.n).length+' 个']:['年内占比',pct(n,total)]].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('#ar-y').textContent=y+' 年 · '+(S.topic==null?'高频主题':'同篇出现的其他主题');
  $('#ar-topics').innerHTML=top.map(r=>`<button data-i="${r.i}" style="--col:${color(r.i)}"><span>${r.name}</span><em>${f(r.n)} 篇</em><i><b style="width:${r.n*100/top[0].n}%"></b></i></button>`).join('')||'<p class="empty-note">该年没有对应主题</p>';
  $('#ar-sample').textContent=y+' 年 · '+f(n)+' 篇论文';
  $('#ar-all').disabled=!n;
  $('#ar-records').innerHTML=n?titles(sub.slice(0,3),M):empty;
  el.querySelectorAll('[data-year]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.year===sel))
 }
 function draw(){
  const value=r=>share?(r.total?r.ids.length/r.total*100:0):r.ids.length;
  const max=Math.max(...rows.map(value)),step=10**Math.floor(Math.log10(max)),peak=Math.ceil(max/step*2)*step/2;
  const label=v=>share?+v.toFixed(2)+'%':f(Math.round(v));
  const interval=Math.ceil(rows.length/7);
  $('#ar-plot').innerHTML=`<div class="ar-chart">${[0,.25,.5,.75,1].filter((x,i)=>share||!i||Math.round(peak*x)>Math.round(peak*(i-1)/4)).map(x=>`<div class="ar-tick" style="bottom:${x*100}%"><span>${label(peak*x)}</span></div>`).join('')}<div class="ar-bars">${rows.map((r,i)=>{
   const tick=i===0||i===rows.length-1||(i%interval===0&&rows.length-i>interval*.65);
   const alt=r.y+' 年 · '+f(r.ids.length)+' 篇'+(share?' · '+pct(r.ids.length,r.total):'');
   return `<button type="button" data-year="${i}" title="${alt}" aria-label="${alt}"><i style="height:${value(r)/peak*100}%"></i>${tick?`<span>${r.y}</span>`:''}</button>`
  }).join('')}</div></div>`;
  detail()
 }
 $('#ar-plot').onclick=e=>{const b=e.target.closest('[data-year]');if(b){sel=+b.dataset.year;detail()}};
 $('#ar-topics').onclick=e=>{const b=e.target.closest('[data-i]');if(b)M.go('trend',{topic:+b.dataset.i})};
 $('#ar-records').onclick=e=>{const b=e.target.closest('[data-id]');if(b)M.paper(+b.dataset.id)};
 $('#ar-all').onclick=()=>M.go('papers',{lo:rows[sel].y,hi:rows[sel].y});
 el.querySelectorAll('.ar-mode button').forEach((b,i,all)=>b.onclick=()=>{share=i===1;all.forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
 draw()
};
V.papers=(el,M)=>{
 const {D,S,esc,f}=M;let order=M.list(),page=0,per=10;
 el.innerHTML=`<div class="panel ml-library"><div class="ar-head"><h2>${f(order.length)} 篇论文</h2><div class="lib-actions"><select id="lib-sort" aria-label="排序"><option>最新发表</option><option>最早发表</option><option>标题顺序</option><option>署名最多</option></select><button id="lib-save" class="inline">导出筛选结果 ↓</button></div></div><div id="lib-results"></div><div class="lib-end"></div></div>`;
 const $=sel=>el.querySelector(sel);
 if(!order.length){$('#lib-results').innerHTML=empty;$('#lib-save').disabled=true;return}
 const pages=Math.ceil(order.length/per);
 function draw(){
  $('#lib-results').innerHTML=order.slice(page*per,page*per+per).map(i=>{
   const [y,name,by,href,mask]=D.papers[i];
   const author=by.slice(0,4).map(j=>D.authors[j]).join(', ')+(by.length>4?' 等 '+by.length+' 人':'');
   const topics=D.topics.flatMap((g,j)=>mask&(1<<j)?[j]:[]).sort((a,b)=>a===S.topic?-1:b===S.topic?1:0);
   return `<div class="lib-row"><time>${y}</time><button class="lib-doc" data-paper="${i}"><b>${esc(name)}</b><span>${esc(author||'缺少署名')}</span></button><div class="lib-tags">${topics.slice(0,2).map(t=>`<button data-t="${t}" style="color:${M.color(t)}">${D.topics[t].name}</button>`).join('')||'未命中词表'}</div><a href="${esc(href)}" target="_blank" rel="noopener">原文 ↗</a></div>`;
  }).join('');
  $('.lib-end').innerHTML=`<button data-p="0" ${page?'':'disabled'}>首页</button><button data-p="${page-1}" ${page?'':'disabled'}>上一页</button><span>${page+1} / ${pages}</span><button data-p="${page+1}" ${page+1<pages?'':'disabled'}>下一页</button><button data-p="${pages-1}" ${page+1<pages?'':'disabled'}>末页</button>`;
 }
 function sort(){
  const ix=$('#lib-sort').selectedIndex,P=D.papers;
  order.sort((a,b)=>[()=>P[b][0]-P[a][0],()=>P[a][0]-P[b][0],()=>P[a][1].localeCompare(P[b][1]),()=>P[b][2].length-P[a][2].length][ix]()||a-b);
  page=0;draw()
 }
 $('#lib-sort').onchange=sort;
 $('#lib-results').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-paper'))M.paper(+b.dataset.paper);
  else M.pick({topic:+b.dataset.t});
 };
 $('.lib-end').onclick=e=>{const b=e.target.closest('button[data-p]');if(b){page=+b.dataset.p;draw();window.scrollTo(0,0)}};
 $('#lib-save').onclick=()=>{
  const blob=new Blob([JSON.stringify(order.map(i=>{
   const [year,title,by,url,mask]=D.papers[i];
   return {conference:D.name,year,title,authors:by.map(a=>D.authors[a]),url,topics:D.topics.filter((_,t)=>mask&(1<<t)).map(t=>t.name)}
  }),null,2)],{type:'application/json'}),link=document.createElement('a');
  link.href=URL.createObjectURL(blob);link.download=`${D.key}-${S.lo}-${S.hi}-${order.length}.json`;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),15000)
 };
 sort()
};
})();
