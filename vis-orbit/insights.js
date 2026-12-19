// Store the actual states behind comparisons so a step survives reloading the URL.
const trails=[
 [
  ['2016–2020 · 体渲染','topics',{lo:2016,hi:2020,t:7}],
  ['同期 · 语言模型','topics',{lo:2016,hi:2020,t:23}],
  ['2021–2025 · 体渲染','topics',{lo:2021,t:7}],
  ['同期 · 语言模型','topics',{lo:2021,t:23}]
 ],
 [['至少一人署名','compare',{c:2,peer:3}],['按主要社群归属','compare',{c:2,peer:3,major:true}]],
 [['只限制施引年份','cite',{t:23,b:32,lo:2021}],['同时限制两端年份','cite',{t:23,b:32,lo:2021,both:true}]],
 [10,25,50].map(budget=>['移除 '+budget+' 篇','removal',{budget}]),
 [[2011,false],[2021,false],[2011,true],[2021,true]].map(([lo,same])=>[lo+'–'+(lo+4)+' · '+(same?'只看 0–14 年':'全部年差'),'age',{lo,hi:lo+4,same}])
];
function playStep(story,step){
 const item=trails[story]?.[step];if(!item)return;
 go(item[1],{...defaults,...item[2],story,step})
}
function showTrail(){
 const k=S.story,a=trails[k],i=S.step;
 if(a[i]?.[1]!==route)return;
 const html='<section class="proof"><button data-go="study" data-id="'+k+'">研究发现　/　'+studies[k][0]+'</button><span>第 '+(i+1)+' 步　'+a[i][0]+'</span><div>'+
 a.map(([label],j)=>'<button data-go="follow" title="'+label+'" aria-label="复核第 '+(j+1)+' 步 '+label+'" data-id="'+j+'" class="'+(j===i?'current':'')+'">'+(j+1)+'</button>').join('')+'</div>'+
 actions('snapshot','保存画面','proofShot')+(i===a.length-1?actions('study','回到结论','proofNext',k):actions('follow','下一步','proofNext',i+1))+'</section>';
 $('scene').insertAdjacentHTML('beforebegin',html)
}
function ageData(){
 const used=E.filter(([i,j])=>valid(i)&&valid(j)&&yearOK(i)&&teamOK(i)&&matches(i));
 const bins=Array.from({length:S.same?15:36},()=>[]);let inverted=0;
 for(const [i,j] of used){
   const gap=P[i][1]-P[j][1];
   if(gap<0){inverted++;continue}
   if(bins[gap])bins[gap].push([i,j])
 }
 const n=bins.reduce((a,b)=>a+b.length,0),tail=bins.slice(S.ageCut).reduce((a,b)=>a+b.length,0);
 return {bins,inverted,n,tail}
}
function agePage(){
 const {bins,inverted,n,tail}=ageData();
 const max=Math.max(1,...bins.map(a=>a.length)),step=660/bins.length;
 let marks='',baseY=316,defs='<defs>';
 for(const [k,c] of [['new','#82b8ff'],['old','#fdb48f']]){
  defs+='<linearGradient id="age'+k+'" x2="0" y2="1"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+c+'" stop-opacity=".23"/></linearGradient>'
 }
 for(let i=0;i<=4;i++){
  const y=baseY-i*67;
  marks+='<path d="M56 '+y+' H716" stroke="#ffffff1a" stroke-dasharray="3 5"/>'+textAt(44,y+4,Math.round(i*max/4),'#98a7bf','end',14)
 }
 const bx=56+step*S.ageCut;
 marks+='<path d="M'+bx+' 34V316" stroke="#ffb39088" stroke-dasharray="4 5"/>'+textAt(bx,20,S.ageCut+' 年','#ffc5a6');
 bins.forEach((a,i)=>{
  const mid=56+step*(i+.5),h=268*a.length/max,c=i>=S.ageCut?'old':'new';
  if(a.length)marks+='<g data-go="ageEvidence" data-id="'+i+'" data-tip="相隔 '+i+' 年 · '+a.length+' 条 · '+pct(a.length,n,2)+'"><rect x="'+(mid-step*.38)+'" y="'+(baseY-h)+'" width="'+step*.76+'" height="'+h+'" fill="url(#age'+c+')" rx="3"/><rect x="'+(mid-step*.45)+'" y="35" height="281" width="'+step*.9+'" fill="transparent"/></g>';
  if(i%(S.same?2:5)===0)marks+=textAt(mid,340,i)
 });
 marks+=textAt(382,375,'施引年 − 被引年（年）','#c8cde2','middle',15);
 $('scene').innerHTML='<div class="pane kb-grid ageView"><div class="kb-field"><div class="row"><h2>引用集中在多早的论文？</h2><div class="switch">'+actions('ageWindow','全部年差',!S.same?'active':'',0)+actions('ageWindow','0–14 年',S.same?'active':'',1)+'</div></div><div class="chartScroll">'+svg(735,385,defs+'</defs>'+marks)+'</div><p class="mini">柱高为引用条数。点击柱子查看引用双方。'+(inverted?'有 '+inverted+' 条记录的被引年份晚于施引年份，已排除。':'')+'</p></div>'+
 '<aside class="kb-side"><h3>'+years()+' 年发表的论文</h3><div class="ageNumber">'+pct(tail,n,2)+'</div><p>'+fmt(n)+' 条引用中，'+fmt(tail)+' 条指向至少早 '+S.ageCut+' 年发表的论文。</p><div class="switch">'+[5,10,15].filter(i=>!S.same||i<=10).map(i=>actions('ageThreshold',i+' 年',i===S.ageCut?'active':'',i)).join('')+'</div>'+
 '<p class="mini">时间窗只限定施引论文。语料始于 1990 年，早期论文可引用的库内旧文更少。</p>'+actions('ageStudy','对照 2011–2015 与 2021–2025','link')+'</aside></div>'
}
function ageEvidence(i){
 const a=ageData().bins[i];if(!a?.length)return;
 panel('<div class="eyebrow">Reference age</div><h2>相隔 '+i+' 年 · '+fmt(a.length)+' 条</h2><p>'+years()+' 年的施引记录</p><div id="agePairs"></div><button class="link" id="ageMore">继续加载</button>');
 const target=$('agePairs'),more=$('ageMore');let offset=0;
 const add=()=>{target.insertAdjacentHTML('beforeend',a.slice(offset,offset+12).map(([u,v])=>'<div class="pairrow"><small>施引 · '+P[u][1]+'</small>'+actions('paper',esc(P[u][0]),'citeTitle',u)+'<small>被引 · '+P[v][1]+'</small>'+actions('paper',esc(P[v][0]),'citeTitle',v)+'</div>').join(''));offset+=12;more.hidden=offset>=a.length};
 more.onclick=add;add()
}
function similarityPage(){
 const m=SIMILARITY,all=['实际引用',m.edge_similarity_mean,m.citation_pairs,'#a99aff'],random=['随机配对',m.random_pair_similarity_mean,29993,'#73ddf5'],cross=['跨主题引用',m.cross_topic_similarity_mean,m.cross_topic_edges,'#ffb58e'],same=['同主题引用',m.same_topic_similarity_mean,m.same_topic_edges,'#aaa0ff'];
 const pairs=[[all,random],[same,cross],[cross,random]], [a,b]=pairs[S.sim];
 const x=60,y=354,r=298,pt=(angle,len)=>[x+Math.cos(angle)*len,y-Math.sin(angle)*len],rad=d=>d*Math.PI/180;
 let art='<defs><radialGradient id="simHalo"><stop stop-color="#8f80fa" stop-opacity=".2"/><stop offset="1" stop-color="#726af8" stop-opacity="0"/></radialGradient></defs><ellipse cx="239" cy="200" rx="245" ry="200" fill="url(#simHalo)"/>';
 for(let j=1;j<=5;j++){const d=r*j/5;art+='<path d="M'+(x+d)+' '+y+' A'+d+' '+d+' 0 0 0 '+x+' '+(y-d)+'" stroke="#cbbdf834" fill="none"/>'}
 for(let j=0;j<=90;j+=1){const [u,v]=pt(rad(j),j%15?r-4:0),[p,q]=pt(rad(j),r+4);
 art+='<path d="M'+u+' '+v+'L'+p+' '+q+'" stroke="#c7d3ff45"/>';if(j%15===0){const [xx,yy]=pt(rad(j),r+27);art+=textAt(xx,yy+4,j+'°','#adb5d1')}}
 for(const [i,[label,score,,c]] of [a,b].entries()){
   const alpha=Math.acos(score),[u,v]=pt(alpha,r),yy=i?68:185;
   art+='<path d="M'+x+' '+y+'L'+u+' '+v+'V'+y+'" stroke="'+c+'" stroke-opacity=".47" stroke-dasharray="3 5" fill="none"/><path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+c+'" stroke-width="2.5"/><path d="M'+u+' '+v+' L'+(u+65)+' '+(i?v-22:v+36)+' H368 L418 '+yy+' H441" fill="none" stroke="'+c+'" stroke-opacity=".6"/><circle cx="'+u+'" cy="'+v+'" r="13" fill="'+c+'" fill-opacity=".2"/><circle cx="'+u+'" cy="'+v+'" r="5" fill="'+c+'"/>'+textAt(448,yy-6,label,c,'start',16)+textAt(448,yy+23,score.toFixed(4),'#f6f7ff','start',24);
 }
 art+='<path d="M60 354H358" stroke="#a9b8eb"/><circle cx="60" cy="354" r="4" fill="#fff"/>';
 $('scene').innerHTML='<div class="pane kb-grid simView"><div class="kb-field"><div class="switch">'+['实际与随机','同主题与跨主题','跨主题与随机'].map((t,i)=>actions('simMode',t,i===S.sim?'active':'',i)).join('')+'</div>'+svg(604,392,art)+'<p class="mini">以平均余弦相似度换算示意夹角，角度越小，文本越相似。示意角不代表逐对夹角的均值。</p></div><aside class="kb-side"><h3>平均余弦相似度之差</h3><div class="ageNumber">+'+(a[1]-b[1]).toFixed(4)+'</div><p>'+[['存在引用关系的论文对，文本相似度高于随机配对。'],['即便有引用关系，同主题论文对也比跨主题论文对更相似。'],['分属不同主题且有引用关系的论文仍比随机配对更相似。不能仅凭相似度认定引用动机。']][S.sim]+'</p>'+[a,b].map(([t,,n,c])=>'<div class="row simKey"><span style="color:'+c+'">'+t+'</span>'+fmt(n)+' 对</div>').join('')+'<p class="mini">全期文本嵌入。'+(S.sim===1?'只比较两端均已归类的引用。':'随机抽取 30,000 对并排除自身配对，未按年份匹配。')+'</p></aside></div>';
}
