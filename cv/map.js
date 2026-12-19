(()=>{
'use strict';
const $=id=>document.getElementById(id),num=n=>n.toLocaleString('en-US'),pct=x=>(x*100).toFixed(2)+'%';
const topics=CV.topics,byId=new Map(topics.map(t=>[t.topic,t]));
const points=Array.from({length:59},()=>[]);
for(const [x,y,t] of CV.points)points[t+1].push([x,y]);
const median=v=>v.sort((a,b)=>a-b)[v.length>>1];
const centres=points.map(ps=>[median(ps.map(p=>p[0])),median(ps.map(p=>p[1]))]);
const brief={17:'视频动作',35:'视觉语言',56:'3D / NeRF',57:'点云检测',16:'图像复原',24:'人体姿态',20:'扩散模型',21:'人脸识别',10:'域适应',8:'目标跟踪',26:'光照材质',45:'医学图像'};
const swatch=(t)=>'<i style="--hue:'+cvColor(t)+'"></i>';
function selectBox(){
 $('context').innerHTML='<select id="mapTopic" aria-label="选择研究主题"><option value="">全部 58 个主题</option>'+topics.map(t=>'<option value="'+t.topic+'">'+t.topic_name+'</option>').join('')+'</select>';
 $('mapTopic').value=CV.topic??'';
}
function detail(other){
 const t=byId.get(CV.topic);
 if(!t){
  return '<div class="map-count"><b>25,893</b> 篇已归类</div><p class="mini">58 个主题，另有 6,145 篇未归类。</p><div class="map-list">'+topics.slice(0,6).map(a=>'<button data-topic="'+a.topic+'">'+swatch(a.topic)+'<span>'+brief[a.topic]+'</span><b>'+num(a.total_papers)+'</b></button>').join('')+'</div><button class="link" data-route="'+other+'">'+(other==='topics'?'浏览全部主题':'返回语义散点图')+'　→</button>'
 }
 const a=t.mean_share_2013_2016,b=t.mean_share_2022_2025,d=(b-a)*100,delta=(d>0?'+':'')+d.toFixed(2);
 return '<div class="row"><span style="color:'+cvColor(t.topic)+'">T'+String(t.topic).padStart(2,'0')+'</span><button class="link" id="clearMap">清除</button></div><h2>'+t.topic_name+'</h2><div class="map-count"><b>'+num(t.total_papers)+'</b> 篇</div><p class="mini">占已归类论文 '+pct(t.share_overall)+'</p><div class="map-rates">'+[[a,'2013–16'],[b,'2022–25']].map(([n,s])=>'<div class="row"><span>'+s+'</span><b>'+pct(n)+'</b></div><div><i style="width:'+n/Math.max(a,b,.0001)*100+'%;background:'+cvColor(t.topic)+'"></i></div>').join('')+'</div><p class="mini">占每年全部论文的平均份额变化 '+delta+' 个百分点。</p><div class="map-links"><button class="link" data-route="trend">查看主题演化 →</button><button class="link" data-route="'+other+'">'+(other==='topics'?'对照其他主题':'定位语义图')+' →</button></div>'
}
function side(other,choose){
 $('mapDetail').innerHTML=detail(other);
 if($('clearMap'))$('clearMap').onclick=()=>choose(null);
 $('mapDetail').querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>choose(+b.dataset.topic));
 $('mapTopic').value=CV.topic??'';
 $('mapTopic').onchange=e=>choose(e.target.value===''?null:+e.target.value)
}
window.cvSemantic=()=>{
 selectBox();
 $('scene').innerHTML='<div class="map-grid"><article class="map-main pane"><div class="row"><h2>32,038 篇论文</h2><div class="map-zoom"><button id="zoomOut" aria-label="缩小">−</button><button id="zoomDefault" aria-label="还原缩放">100%</button><button id="zoomIn" aria-label="放大">+</button></div></div><div id="cloud"><canvas id="dots" aria-label="2013 至 2025 年全期 UMAP 投影，点击彩色点或选择右上方主题查看详情"></canvas><div id="tags"></div><div id="hover" hidden></div></div><p class="mini">全期 UMAP 投影。每个点代表一篇论文，颜色表示主题，灰点未归类。拖动画布或滚轮缩放，点击聚焦主题。</p></article><aside class="pane map-aside" id="mapDetail"></aside></div>';
 const canvas=$('dots'),ctx=canvas.getContext('2d'),cloud=$('cloud'),hover=$('hover');
 let w,h,zoom=1,ox=0,oy=0,start=null,drawId=0;
 const X=x=>(x-3.675)*((w-37)/15.79)*zoom+w/2+ox;
 const Y=y=>(6.42-y)*((h-36)/15.52)*zoom+h/2+oy;
 function choose(t){cvPick({topic:t});side('topics',choose);zoom=1;ox=oy=0;requestDraw()}
 function requestDraw(){cancelAnimationFrame(drawId);drawId=requestAnimationFrame(draw)}
 function draw(){
  w=cloud.clientWidth;h=cloud.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.scale(dpr,dpr);
  const r=Math.min(2.7,(w<510?.77:1.07)*Math.sqrt(zoom));
  const selected=CV.topic;
  ctx.globalCompositeOperation='lighter';
  for(const group of [-1,...topics.map(d=>d.topic)]){
    const ps=points[group+1],focus=group===selected;
    ctx.fillStyle=cvColor(group);
    const alpha=group<0?.27:.54;
    ctx.globalAlpha=selected==null?alpha:focus?.75:.075;
    const d=group<0?r*.69:r*(focus?1.28:1);
    for(const [x,y] of ps){const u=X(x),v=Y(y);if(u<0||u>w||v<0||v>h)continue;ctx.fillRect(u-d*.81,v-d*.81,d*1.62,d*1.62)}
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  $('zoomDefault').textContent=Math.round(zoom*100)+'%';
  const boxes=[];let marks='';
  const keys=selected==null?topics.slice(0,w<540?5:9).map(t=>t.topic):[selected];
  for(const key of keys){
   const xy=centres[key+1],x=X(xy[0]),y=Y(xy[1]),name=brief[key]||byId.get(key).topic_name;
   if(x<0||x>w||y<0||y>h)continue;
   const size=Math.min(w-4,name.length*13+32);
   const spots=[[0,-48],[0,45],[size*.57,-27],[-size*.57,-27],[size*.57,38],[-size*.57,38],[0,73],[0,-79]];
   for(const [dx,dy] of spots){
    const a=Math.max(2,Math.min(w-size-2,x+dx-size/2)),b=y+dy-12;
    if(b<0||b+27>=h||boxes.some(([u,v,s])=>a+size+3>=u&&u+s+3>=a&&Math.abs(v-b)<30))continue;
    boxes.push([a,b,size]);ctx.strokeStyle=cvColor(key);ctx.globalAlpha=.7;ctx.lineWidth=.75;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a+size/2,b+12);ctx.stroke();
    marks+='<button data-topic="'+key+'" style="left:'+a+'px;top:'+b+'px;width:'+size+'px">'+swatch(key)+name+'</button>';break
   }
  }
  $('tags').innerHTML=marks
 }
 $('tags').onclick=e=>{const b=e.target.closest('button');if(b)choose(+b.dataset.topic)};
 const zoomBy=(ratio,u=w/2,v=h/2)=>{
  const next=Math.max(1,Math.min(7,zoom*ratio)),f=next/zoom;
  ox=(u-w/2)*(1-f)+ox*f;oy=(v-h/2)*(1-f)+oy*f;zoom=next;
  if(zoom===1)ox=oy=0;hover.hidden=true;requestDraw()
 };
 $('zoomDefault').onclick=()=>zoomBy(0);
 $('zoomOut').onclick=()=>zoomBy(1/1.4);
 $('zoomIn').onclick=()=>zoomBy(1.4);
 canvas.onwheel=e=>{if(e.ctrlKey||e.metaKey||innerWidth<=760)return;e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0017),e.offsetX,e.offsetY)};
 function nearest(u,v){
  let dist=95,key;
  for(let i=0;i<points.length;i++)for(const [x,y] of points[i]){
   const dx=X(x)-u;if(Math.abs(dx)>10)continue;
   const d=dx*dx+(Y(y)-v)**2;
   if(d<dist){dist=d;key=i-1}
  }
  return key
 }
 canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,ox,oy];hover.hidden=true};
 canvas.onpointermove=e=>{
  if(start){
   const m=zoom*.46;
   ox=Math.max(-w*m,Math.min(w*m,start[2]+e.clientX-start[0]));
   oy=Math.max(-h*m,Math.min(h*m,start[3]+e.clientY-start[1]));
   requestDraw();return
  }
  if(e.pointerType==='touch')return;
  const key=nearest(e.offsetX,e.offsetY);hover.hidden=key==null;
  if(key==null)return;
  hover.textContent=(key<0?'未归类':byId.get(key).topic_name)+' · '+num(points[key+1].length)+' 篇';
  hover.style.left=Math.max(0,Math.min(w-hover.offsetWidth,e.offsetX+10))+'px';
  hover.style.top=Math.max(0,e.offsetY-40)+'px'
 };
 canvas.onpointerleave=()=>hover.hidden=true;
 canvas.onpointerup=e=>{
  if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<5){
   const key=nearest(e.offsetX,e.offsetY);if(key>=0)choose(key);else if(key==null)choose(null)
  }
  start=null
 };
 canvas.onpointercancel=()=>start=null;
 const ro=new ResizeObserver(requestDraw);ro.observe(cloud);side('topics',choose);requestDraw();
 return ()=>{ro.disconnect();cancelAnimationFrame(drawId)}
};
window.cvTopics=()=>{
 selectBox();
 $('scene').innerHTML='<div class="map-grid"><div class="pane"><div class="row"><h2>58 个研究主题</h2><div class="switch"><button class="active" id="area">主题色</button><button id="change">份额变化</button></div></div><div id="mosaic"></div><p class="mini" id="guide"></p></div><aside class="pane map-aside" id="mapDetail"></aside></div>';
 let change=false;
 function choose(t){cvPick({topic:t});side('semantic',choose);layout()}
 const root=$('mosaic');
 function layout(){
  $('area').classList.toggle('active',!change);$('change').classList.toggle('active',change);
  $('guide').textContent='面积表示全期已归类论文的篇数。'+(change?'比较 2013–2016 与 2022–2025 的年度平均份额，青为增加，橙为减少，颜色越深变化越大。':'颜色区分主题。点击矩形查看篇数、首末期份额与语义位置。');
  const html=[];
  function split(set,x,y,w,h){
   if(set.length===1){
    const a=set[0],key=a.topic,delta=a.mean_share_2022_2025-a.mean_share_2013_2016;
    const name=a.topic_name,c=change?(delta>=0?'#31c9b7':'#ff996b'):cvColor(key),alpha=change?.13+Math.sqrt(Math.abs(delta)*14)*.46:.36;
    const bg='color-mix(in srgb,'+c+' '+Math.round(alpha*100)+'%,#0b1428)';
    html.push('<button data-topic="'+key+'" title="'+name+' · '+a.total_papers+' 篇" aria-label="'+name+' '+a.total_papers+' 篇" aria-pressed="'+(key===CV.topic)+'" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;background:'+bg+'"><span>'+(w>65&&h>=36?(brief[key]||name):'T'+key)+'</span>'+(h>63&&w>66?'<small>'+num(a.total_papers)+'</small>':'')+'</button>');return
   }
   const sum=set.reduce((v,t)=>v+t.total_papers,0);let n=1,v=set[0].total_papers;
   while(n<set.length-1&&v+set[n].total_papers/2<sum/2)v+=set[n++].total_papers;
   const r=v/sum;
   if(w>h){split(set.slice(0,n),x,y,w*r,h);split(set.slice(n),x+w*r,y,w*(1-r),h)}
   else{split(set.slice(0,n),x,y,w,h*r);split(set.slice(n),x,y+h*r,w,h*(1-r))}
  }
  split(topics,0,0,root.clientWidth,root.clientHeight);root.innerHTML=html.join('')
 }
 root.onclick=e=>{const b=e.target.closest('[data-topic]');if(b)choose(+b.dataset.topic)};
 $('area').onclick=()=>{change=false;layout()};$('change').onclick=()=>{change=true;layout()};
 const ro=new ResizeObserver(layout);ro.observe(root);side('semantic',choose);layout();
 return ()=>ro.disconnect()
}
})();