"use strict";
const $=id=>document.getElementById(id), {papers:P,edges:E,labels:L,bridges:B}=CORPUS, T=TEAMS, shared=new Set(SHARED), ids=P.map((_,i)=>i);
const sections=Object.fromEntries(Object.entries(chapters).map(([key,value])=>[key,value[0]]));
const yrs=Array.from({length:36},(_,i)=>1990+i), esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>n.toLocaleString('en-US'),pct=(n,d,digits=1)=>d?(100*n/d).toFixed(digits)+'%':'—',topicName=t=>L[t]||'全部主题';
const abbr=['体育数据','蛋白质','生物信息','神经影像','纤维追踪','张量场','拓扑分析','体渲染','几何处理','地图制图','气象预报','图与网络','仿真参数','流场','地震声学','软件性能','网络安全','社交媒体','文本分析','沉浸式分析','城市轨迹','时间序列','事件序列','语言模型','机器学习','鱼眼导航','树图','颜色感知','高维降维','统计图形','可视分析','感知叙事','交互评估'];
const short=t=>abbr[t]||topicName(t),color=t=>({[-1]:'#7c859d',7:'#6ed9fe',8:'#6b95ef',13:'#56d5c1',23:'#ffa58d',24:'#f386b1',31:'#d08bf8',32:'#ab9aff',30:'#e8d896',11:'#8ec2ff'}[t]||'hsl('+((t*137+54)%360)+' 70% 72%)');
const countBy=(arr,fn)=>{const m=new Map;for(let i of arr){let k=fn(i);if(k!=null)m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1]||a[0]-b[0])};
const defaults={lo:1990,hi:2025,t:null,c:null,cohort:false,both:false,b:32,share:true,major:false,story:0,peer:3,pid:null,step:-1,budget:50,ageCut:10,same:false,sim:0};
let implicitCite=false,S={...defaults},route='home',homeYear=2025,drawArt,timer,delay,backList=[];
const icon=(d)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>', playIcon=icon('<path d="M6 3 20 12 6 21Z"/>'),compass=icon('<circle cx="12" cy="12" r="9.7"/><path d="m16.4 7.6-2.8 6-6 2.8 2.8-6z"/>');
function tooltip(e,html){const b=$('tip');b.innerHTML=html;b.hidden=false;b.style.left=Math.min(innerWidth-b.offsetWidth-10,e.clientX+16)+'px';b.style.top=Math.max(4,Math.min(innerHeight-b.offsetHeight-10,e.clientY+18))+'px'}
function hideTip(){$('tip').hidden=true}
const paperTip=i=>'<small>'+P[i][1]+' · '+topicName(P[i][2])+'</small>'+esc(P[i][0]);
const actions=(id,text,cls='outline',val='')=>'<button class="'+cls+'" data-go="'+id+'" data-id="'+val+'">'+text+'</button>';
const years=()=>S.lo+'–'+S.hi, yearOK=i=>P[i][1]>=S.lo&&P[i][1]<=S.hi, valid=i=>!S.cohort||shared.has(i),teamsOf=i=>S.major?T.membership[i]:T.participants[i], teamOK=i=>S.c===null||teamsOf(i).includes(S.c);
const matches=(i,t=S.t)=>t===null||P[i][2]===t, base=()=>ids.filter(i=>valid(i)&&yearOK(i)&&teamOK(i)), selected=()=>base().filter(i=>matches(i));
const edges=(t=S.t)=>E.filter(([i,j])=>yearOK(i)&&teamOK(i)&&matches(i,t)&&valid(i)&&valid(j)&&(!S.both||yearOK(j)));
function home(){
 $('app').innerHTML='<section id="universe"><canvas id="silk" aria-label="论文光轨。亮点代表论文，细丝是装饰。悬停亮点可查看题名。"></canvas><div class="intro"><div class="eyebrow">1990 — <span id="heroYear">2025</span></div><h1>IEEE <em>VIS</em></h1><h2>可视化研究图谱</h2><div class="facts"><div><b id="np">4,008</b><span>研究论文</span></div><div><b id="nt">33</b><span>研究主题</span></div><div><b id="ne">23,713</b><span>引用关系</span></div></div><div class="actions">'+actions('start',compass+'探索图谱','primary')+'<span class="keyGuide"><kbd>←</kbd><kbd>→</kbd> 方向键翻页</span></div></div><div class="timeline"><button class="play" id="play" aria-label="播放年代演变" data-go="play">'+playIcon+'</button><div class="track" id="track"><div class="rail">'+yrs.map((y,i)=>'<i style="left:'+i/35*100+'%" class="tick '+(i%5===0?'big':'')+'">'+(i%5?'':'<span>'+y+'</span>')+'</i>').join('')+'</div><input type="range" id="time" aria-label="累计至年份" min="1990" max="2025" value="'+homeYear+'"></div><output class="readout" id="now" title="累计至该年">'+homeYear+'</output></div></section>';
 drawArt=orbit();$('time').onpointerup=e=>e.target.blur();$('time').oninput=e=>{stopPlay();setTime(+e.target.value)};if(homeYear!==2025)setTime(homeYear)
}
function setTime(y){
 homeYear=y;$('track').style.setProperty('--x',((y-1990)/35*100)+'%');$('time').value=y;$('now').textContent=y;$('heroYear').textContent=y;
 const all=P.filter(p=>p[1]<=y);$('np').textContent=fmt(all.length);$('nt').textContent=new Set(all.map(p=>p[2]).filter(t=>t>=0)).size;
 $('ne').textContent=fmt(E.filter(([i,j])=>P[i][1]<=y&&P[j][1]<=y).length);drawArt(y)
}
function stopPlay(){clearInterval(timer);timer=null;if($('play')){$('play').innerHTML=playIcon;$('play').ariaLabel='播放年代演变'}}
function play(){if(timer)return stopPlay();if(homeYear===2025)setTime(1990);$('play').innerHTML=icon('<path d="M6 4h3v16H6zM15 4h3v16h-3z"/>');$('play').ariaLabel='暂停';timer=setInterval(()=>{setTime(homeYear+1);if(homeYear===2025)stopPlay()},550)}
function url(r=route){const q=new URLSearchParams;for(const k of Object.keys(defaults))if(S[k]!==defaults[k]&&!(implicitCite&&k==='t'))q.set(k,+S[k]);return '#'+r+(q.size?'?'+q:'')}
function go(r,patch={},push=true){
 closePanel();stopPlay();hideTip();
 if(push&&patch.step===undefined)S.step=-1;
 if(r==='neighbors'&&patch.pid===undefined&&['t','c','lo','hi','cohort'].some(k=>Object.hasOwn(patch,k)))S.pid=null;
 Object.assign(S,patch);
 if(route==='cite'&&r!=='cite'&&implicitCite&&patch.t===undefined)S.t=null;
 if(r!=='cite'||patch.t!==undefined)implicitCite=false;
 if(r==='cite'&&S.t===null)implicitCite=true;
 if(S.same&&S.ageCut===15)S.ageCut=10;
 if(S.cohort){S.hi=Math.min(S.hi,2024);S.lo=Math.min(S.lo,S.hi)}
 if(r==='cite'){if(S.t===null)S.t=S.b===23?32:23;if(S.b===S.t)S.b=S.t===32?23:32}
 if(r!==route)window.scrollTo(0,0);
 if(r==='compare'&&(S.c??2)===S.peer)S.peer=S.peer===3?2:3;
 route=r;
 if(location.hash!==url())history[push?'pushState':'replaceState'](null,'',url());
 drawNavigation();
 if(route==='home'){homeYear=S.hi;home()}else render()
}
function readURL(){
 const [r,q]=location.hash.slice(1).split('?');S={...defaults};implicitCite=false;
 for(const [k,v] of new URLSearchParams(q)){
  const x=Number(v);if(!Number.isInteger(x)||!Object.hasOwn(S,k))continue;
  if(typeof S[k]==='boolean')S[k]=!!x;
  else if((['lo','hi'].includes(k)&&yrs.includes(x))||(['t','b'].includes(k)&&L[x])||(['c','peer'].includes(k)&&T.teams[x])||(k==='pid'&&P[x])||(k==='story'&&x>=0&&x<=4)||(k==='step'&&x>=0&&x<=3)||(k==='budget'&&[10,25,50].includes(x))||(k==='ageCut'&&[5,10,15].includes(x))||(k==='sim'&&x>=0&&x<=2))S[k]=x
 }
 if(S.lo>S.hi)S.lo=S.hi;go(Object.hasOwn(sections,r)?r:'home',{},false)
}
function closePanel(){if($('drawer').open)$('drawer').close();$('inside').innerHTML='';backList=[];hideTip()}
function panel(html,back=false){
 stopPlay();hideTip();const old=$('inside');
 if(back&&$('drawer').open){const saved=old.cloneNode(false);while(old.firstChild)saved.append(old.firstChild);backList.push([saved,$('drawer').scrollTop])}else backList=[];
 old.innerHTML=(backList.length?actions('back','返回上一层','link back'):'')+html;
 if(!$('drawer').open)$('drawer').showModal();$('drawer').scrollTop=0;
}
function showList(list,title,sub='',back=false){
 panel('<div class="eyebrow">Library</div><h2>'+title+'</h2><p>'+sub+'</p><input id="search" type="search" placeholder="检索题名、作者或 DOI" aria-label="检索题名、作者或 DOI"><div id="result"></div>',back);
 const input=$('search'),result=$('result');let limit=20;
 function show(){let q=input.value.trim().toLowerCase();const hit=q?list.filter(i=>[P[i][0],P[i][3],...T.byline[i]].join(' ').toLowerCase().includes(q)):list;
 result.innerHTML='<p class="mini">'+hit.length+' 篇论文</p>'+hit.slice(0,limit).map(paperRow).join('')+(hit.length>limit?'<button class="outline">继续加载</button>':'');const more=result.querySelector('.outline');if(more)more.onclick=()=>{limit+=25;show()}}
 input.oninput=()=>{limit=20;show()};show();if(list===ids)input.focus()
}
const paperRow=i=>actions('paper',paperTip(i),'entry',i);
function paper(i){
 const [title,y,t,doi,v]=P[i],s=B.find(r=>r[0]===i),ins=E.filter(e=>e[1]===i).map(e=>e[0]),outs=E.filter(e=>e[0]===i).map(e=>e[1]),classified=outs.filter(j=>P[j][2]!==-1);
 panel('<div class="eyebrow">'+y+' / '+esc(v)+'</div><h2>'+esc(title)+'</h2><p>'+esc(T.byline[i].join(' · ')||'缺少作者信息')+'</p><p>'+actions('focus',topicName(t),'link',t)+' · '+(T.participants[i].map(c=>actions('community','C'+c,'link',c)).join(' / ')||'社群未知')+'</p><a class="doi" href="https://doi.org/'+encodeURI(doi).replaceAll('#','%23')+'" target="_blank" rel="noopener">'+esc(doi)+'</a><hr><div class="row"><h3>全库引用邻域</h3>'+actions('neighbor','展开关系图','link',i)+'</div><p>引用 '+outs.length+' 篇 · 被引 '+ins.length+' 次</p>'+(s?'<p>原始桥梁分 '+s[1].toFixed(3)+' · '+(t<0?'主题未归类':'引用的 '+classified.length+' 篇已分类论文中有 '+classified.filter(j=>P[j][2]!==t).length+' 篇属于其他主题')+'</p>':'')+'<div class="switch"><button id="out" class="active">它引用的论文</button><button id="in">引用它的论文</button></div><div id="neighbours"></div>',true);
 const out=$('out'),inc=$('in'),n=$('neighbours');function local(a){out.classList.toggle('active',a===outs);inc.classList.toggle('active',a===ins);n.innerHTML=a.map(paperRow).join('')||'<p>库内没有对应记录。</p>'}
 out.onclick=()=>local(outs);inc.onclick=()=>local(ins);local(outs.length?outs:ins)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-go]');if(!el)return;const a=el.dataset.go,v=el.dataset.id,x=Number(v);
 if(el.tagName==='A'&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;
 e.preventDefault();hideTip();
 switch(a){
 case 'snapshot':return snapshot();
 case 'play':return play();
 case 'menu':return panel('<h2>全部页面</h2><div class="contents">'+chapterList()+'</div>');
 case 'nav':return go(v);
 case 'start':return go('semantic',{...defaults,hi:homeYear});
 case 'focus':return go('topics',route==='home'?{...defaults,t:x,hi:homeYear}:{t:x});
 case 'community':return go('teams',{c:x});
 case 'paper':return paper(x);
 case 'neighbor':return go('neighbors',{pid:x});
 case 'close':return closePanel();
 case 'back':{const [old,y]=backList.pop();$('inside').replaceWith(old);$('drawer').scrollTop=y;return}
 case 'search':return go('library',{...defaults});
 default:act(a,v,x,el)
 }
});
$('drawer').addEventListener('click',e=>{if(e.target===$('drawer')&&e.clientX<$('drawer').getBoundingClientRect().left)closePanel()});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!$('drawer').open&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();go('library',{...defaults});$('paperquery').focus()}});
window.addEventListener('hashchange',readURL);
window.addEventListener('resize',()=>{clearTimeout(delay);delay=setTimeout(()=>{if(route==='home')drawArt=orbit();else if(!$('drawer').open)render()},180)});
readURL()
