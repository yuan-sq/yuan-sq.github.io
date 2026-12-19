(()=>{
'use strict';
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US'),pad=n=>String(n).padStart(2,'0');
const pages={
 home:['总览','CV Atlas',home],
 semantic:['语义散点图','Semantic space',cvSemantic],
 trend:['主题演化','Topic evolution',cvTrend],
 topics:['主题图鉴','Topic explorer',cvTopics],
 drift:['语义漂移','Semantic drift',cvDrift],
 terms:['术语趋势','Term dynamics',cvTerms],
 trajectory:['年度语义轨迹','Annual trajectory',cvTrajectory],
 predict:['发表年份预测','Year prediction',cvPredict],
 teams:['学者与社群','Research communities',cvTeam],
 scale:['合作规模','Team size',cvScale],
 relation:['语义关联矩阵','Semantic connections',cvRelation],
 bridge:['语义桥梁论文','Bridge papers',cvBridge],
 cases:['研究发现','Research notes',cases],
 method:['数据与方法','Data & methods',method]
};
const order=Object.keys(pages),groups={semantic:'主题与语言',trajectory:'时间与预测',teams:'合作与作者',relation:'语义网络',cases:'发现与查证'};
const colors={17:'#85afff',35:'#5ce1cf',56:'#f9ac86',57:'#b69bff',16:'#ef95d3',24:'#efe489',20:'#64d5ff',21:'#ffa083',10:'#95ecb4',8:'#f095ac',42:'#b1ceff',7:'#ffc89a',50:'#89b6ff',54:'#cf98fa'};
window.cvColor=t=>t<0?'#606e86':colors[t]||'hsl('+((t*137+51)%360)+' 74% 72%)';
let route,dispose;
function stateUrl(r){
 const q=new URLSearchParams;
 if(CV.topic!=null)q.set('topic',CV.topic);if(CV.year!==2025)q.set('year',CV.year);
 return '#'+r+(q.size?'?'+q:'')
}
function assign(obj){
 if('topic' in obj)CV.topic=Number.isInteger(obj.topic)&&obj.topic>=0&&obj.topic<58?obj.topic:null;
 if('year' in obj)CV.year=CV.annual.years.includes(obj.year)?obj.year:2025
}
window.cvPick=obj=>{
 assign(obj);if(location.hash!==stateUrl(route))history.replaceState(null,'',stateUrl(route));
 document.querySelectorAll('a[data-route]').forEach(a=>a.href=stateUrl(a.dataset.route))
};
window.cvGo=(r,params={})=>{
 if(!order.includes(r))return;assign(params);
 if(location.hash!==stateUrl(r))history.pushState(null,'',stateUrl(r));render(r)
};
const link=(r,html)=>'<a href="'+stateUrl(r)+'" data-route="'+r+'" aria-label="'+pages[r][0]+'" '+(r===route?'aria-current="page"':'')+'>'+html+'</a>';
function render(r){
 if(typeof dispose==='function')dispose();dispose=null;
 route=r;
 window.scrollTo(0,0);
 const i=order.indexOf(r),[title,en,draw]=pages[r],last=order[i-1],next=order[i+1]||'home';
 $('top').hidden=$('rail').hidden=!i;
 document.body.classList.toggle('reading',!!i);
 document.title=i?title+' · CV Atlas':'CV Atlas · 计算机视觉研究图谱';
 $('top').innerHTML=$('rail').innerHTML='';
 if(i){
  $('top').style.setProperty('--pos',(i+1)/order.length*100+'%');
  $('top').innerHTML='<a class="logo" href="'+stateUrl('home')+'" data-route="home"><img src="mark.svg" alt="">CV <span>Atlas</span></a><nav>'+link(last,'‹ <span>'+pages[last][0]+'</span>')+'<small>'+pad(i+1)+' / '+order.length+'</small>'+link(next,'<span>'+pages[next][0]+'</span> ›')+'</nav><div class="tools"><a href="../#projects">个人主页</a>'+link('method','关于')+'</div>';
  $('rail').innerHTML=order.map((k,j)=>(groups[k]?'<strong>'+groups[k]+'</strong>':'')+link(k,'<small>'+pad(j+1)+'</small>'+pages[k][0])).join('');
  const cur=$('rail').querySelector('[aria-current]');
  if(innerWidth<=990)$('rail').scrollLeft=cur.offsetLeft-($('rail').clientWidth-cur.clientWidth)/2;
  else if(cur.offsetTop+cur.clientHeight>$('rail').clientHeight||cur.offsetTop<$('rail').scrollTop)$('rail').scrollTop=cur.offsetTop-$('rail').clientHeight/2;
  $('app').innerHTML='<section class="page"><div class="heading"><div><div class="eyebrow">'+en+'</div><h1>'+title+'</h1></div><div id="context"></div></div><div id="scene"></div></section>';
 }
 dispose=draw()
}
function init(){
 const [name,v]=location.hash.slice(1).split('?'),q=new URLSearchParams(v);
 assign({topic:q.has('topic')?Number(q.get('topic')):null,year:Number(q.get('year'))});
 render(order.includes(name)?name:'home')
}
addEventListener('hashchange',init);
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-route]');if(!a||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
 e.preventDefault();cvGo(a.dataset.route)
});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.shiftKey||e.metaKey||e.altKey||e.ctrlKey||e.target.closest('input,select,textarea,[contenteditable],[role=slider],dialog')||document.querySelector('dialog[open]'))return;
 const dx=['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:['ArrowLeft','ArrowUp','PageUp'].includes(e.key)?-1:0;
 if(dx){e.preventDefault();if(!e.repeat)cvGo(order[(order.indexOf(route)+dx+order.length)%order.length])}
});
function home(){
 $('app').innerHTML='<section id="cover"><a class="return-site" href="../#projects">↖　个人主页</a><canvas id="iris" aria-hidden="true"></canvas><div class="intro"><div class="cover-kicker">CVPR　 /　 ICCV　 /　 ECCV</div><h1>CV <em>Atlas</em></h1><h2>计算机视觉研究图谱</h2><div class="stats"><div><b id="cumulative"></b>累计论文</div><div><b id="pubs"></b>当年论文</div><div><b id="mean"></b>篇均作者</div></div><div class="explore"><button id="start" class="primary"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="m16 7-2 7-6 3 2-7z"/></svg>探索图谱</button><small>←　→　方向键翻页</small></div></div><div class="timeline"><button id="play" aria-label="播放年份">▶</button><div class="track"><input type="range" aria-label="累计至年份" min="2013" max="2025" value="'+CV.year+'" id="year"><div>'+CV.annual.years.map(y=>'<span>'+y+'</span>').join('')+'</div></div><output id="yearLabel"></output></div></section>';
 let timer;
 const effect=cvLens($('iris'),(CV.year-2013)/12);
 function stop(){clearInterval(timer);timer=null;$('play').textContent='▶';$('play').ariaLabel='播放年份'}
 function show(y){
  const k=y-2013,a=CV.annual;
  $('year').value=y;$('yearLabel').textContent=y;
  $('year').style.setProperty('--at',k/12*100+'%');
  $('cumulative').textContent=fmt(a.papers.slice(0,k+1).reduce((a,b)=>a+b,0));
  $('pubs').textContent=fmt(a.papers[k]);$('mean').textContent=a.authors[k].toFixed(2);
  effect.set(k/12)
 }
 show(CV.year);
 $('play').onclick=()=>{
  if(timer)return stop();
  if(CV.year===2025){cvPick({year:2013});show(2013)}
  $('play').textContent='Ⅱ';$('play').ariaLabel='暂停';
  timer=setInterval(()=>{cvPick({year:CV.year+1});show(CV.year);if(CV.year===2025)stop()},950)
 };
 $('year').oninput=e=>{stop();cvPick({year:+e.target.value});show(CV.year)};
 $('year').onpointerup=e=>e.target.blur();
 $('start').onclick=()=>cvGo('semantic');
 return ()=>{clearInterval(timer);effect.destroy()}
}

function cases(){
 const items=[
 ['主题换位','从视频动作到视觉语言','2013 年，视频动作论文有 77 篇，视觉语言只有 9 篇。到 2025 年，两者的位置反了过来。只看篇数容易忽略会议规模的变化，切换到年度占比可以核对反转是否依然成立。','两类主题占当年全部论文的比例',[['2013　视频动作',77/925],['2013　视觉语言',9/925],['2025　视频动作',252/5130],['2025　视觉语言',428/5130]],'两年的论文总数分别为 925 篇和 5,130 篇。2025 年可能未完整收录。','trend',{topic:35,year:2025}],
 ['合作边界','团队扩大，跨社群合作占比却在下降','把 2013–2016 与 2022–2025 两个时期放在一起看，六人及以上的论文比例上升了 36.85 个百分点。同时，跨社群作者对的比例下降了 10.88 个百分点。','早期与近期的年度平均值',[['早期　六人及以上',.082],['近期　六人及以上',.4505],['早期　跨社群作者对',.4407],['近期　跨社群作者对',.3319]],'两组指标的分母分别是论文和作者对。社群按全期合著关系划分。','scale',{}],
 ['语义迁移','2024 年的变化在单一会议中仍然可见','从 2023 年到 2024 年，年度文本向量中心的移动幅度为全期最大。只看每年举办的 CVPR，峰值仍落在同一段时间。会议轮换难以独自解释这一变化。','相邻两年的余弦距离',[['2022 → 2023　全库',.00387],['2022 → 2023　CVPR',.00262],['2023 → 2024　全库',.00514],['2023 → 2024　CVPR',.00553]],'距离越大，年度语义重心变化越大。文体和摘要长度也可能产生影响。','trajectory',{year:2024}],
 ['术语兴衰','NeRF 和 diffusion 在 2025 年走向不同','2024 年，两者的提及量都接近或达到此前的高点。2025 年每千篇提及 NeRF 的论文数下降约 63%，而 diffusion 继续增加。可在术语趋势中对照两个词的完整轨迹。','每千篇论文中的提及数',[['2024　NeRF',42.44],['2025　NeRF',15.59],['2024　diffusion',197.05],['2025　diffusion',232.94]],'提及按文本子串统计，同一词在不同时期的含义也可能变化。','terms',{year:2025}]
 ];
 function show(i){
  const [tag,title,body,metric,rows,note,key,params]=items[i],max=Math.max(...rows.map(a=>a[1]));
  $('context').innerHTML='<div class="switch">'+items.map(([name],j)=>'<button class="'+(j===i?'active':'')+'" data-case="'+j+'">'+name+'</button>').join('')+'</div>';
  $('scene').innerHTML='<div class="case-wrap"><article><strong>0'+(i+1)+'　/　'+tag+'</strong><h2>'+title+'</h2><p>'+body+'</p><button id="review" class="primary">查看'+pages[key][0]+'　→</button></article><figure class="pane"><h3>'+metric+'</h3><div class="case-bars">'+rows.map(([k,n])=>'<div class="row"><span>'+k+'</span><b>'+(i<2?(100*n).toFixed(2)+'%':n.toFixed(i===2?5:2))+'</b></div><i style="width:'+n/max*100+'%"></i>').join('')+'</div><figcaption class="mini">'+note+'</figcaption></figure></div>';
  $('context').querySelectorAll('button').forEach(b=>b.onclick=()=>{CV.study=+b.dataset.case;show(CV.study)});
  $('review').onclick=()=>cvGo(key,params)
 }
 show(CV.study||0)
}
function method(){
 const rows=[
 ['会议与年份','CVPR 17,135 篇、ICCV 8,827 篇、ECCV 6,076 篇。24,384 条由原文解析年份，另 7,654 条根据文件顺序推断。ECCV 2020 与 2022 的分界是估计值，2025 年可能未收全。'],
 ['语义空间','用 Qwen3-Embedding-4B 编码标题和摘要，UMAP 降至 10 维后做 HDBSCAN 聚类，另取二维投影展示。58 个主题覆盖 25,893 篇。投影点仅含坐标和类别，无法直接对应题名。'],
 ['时间与主题','14 个主题有完整逐年篇数，58 个主题都能对照首末两个四年期的平均年度份额。年度分母含未归类论文。图鉴按已分类论文数分配面积，封面光圈仅作装饰。'],
 ['作者与社群','按原始姓名和共同署名构建 47,040 个作者节点与 303,478 条合著边。Louvain 划分出 847 个社群。同名可能被合并，社群也可能跨越多家机构。'],
 ['语义网络','每篇论文取 10 个文本近邻，共 320,380 条有向联系。没有参考文献数据，不能解读为引文。18 主题矩阵依据原报告图 11 的颜色重分档，仅说明相对强弱。'],
 ['数据来源','本图谱采用 CVpaper 分析项目的坐标、年度统计、社群案例、术语表与报告。原始论文来自 choucisan/CVpaper。年份预测散点含 4,000 对记录，完整实验采用 8,000 篇样本。']
 ];
 $('scene').innerHTML='<div class="method-grid">'+rows.map(([name,p],i)=>'<article class="pane"><h2><span>'+pad(i+1)+'</span>'+name+'</h2><p>'+p+'</p></article>').join('')+'</div><div class="method-btm"><a class="link" href="https://github.com/choucisan/CVpaper" target="_blank" rel="noopener">原始数据仓库 ↗</a><a class="link" href="../vis/">IEEE VIS 图谱 →</a><span class="mini">← ↑ 上一页　　→ ↓ 下一页</span></div>'
}
init()
})();