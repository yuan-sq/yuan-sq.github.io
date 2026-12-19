// A flat, ordered page registry. Only the active chapter mounts its visualization.
const chapters={
 home:['总览','VIS Atlas'],
 semantic:['语义散点图','Semantic space','semanticPage'],
 topics:['主题演化','Topic evolution','topicsView'],
 fusion:['主题融合与分化','Topic transitions','fusionPage'],
 bursts:['关键词突现','Keyword bursts','burstPage'],
 words:['关键词共现','Keyword constellations','wordsPage'],
 drift:['主题语义漂移','Semantic drift','driftPage'],
 teams:['合作网络','Co-authorship','teamsView'],
 compare:['社群对比','Community comparison','teamCompare'],
 teammap:['社群主题矩阵','Research profiles','communityMatrix'],
 tju:['天大研究社群','Tianjin University','tjuPage'],
 diversity:['作者多样性','Research breadth','diversityPage'],
 macro:['合作规模','Team size','macroPage'],
 cite:['双向引用','Citation flows','citeView'],
 matrix:['引用矩阵','Citation matrix','matrixPage'],
 bridges:['桥梁论文','Bridge papers','bridgePage'],
 neighbors:['引用邻域','Paper neighborhood','neighborView'],
 removal:['移除实验','Network resilience','removalPage'],
 age:['引用年代','Citation age','agePage'],
 similarity:['引用与语义','Text similarity','similarityPage'],
 awards:['获奖论文','Awarded papers','awardPage'],
 cases:['研究发现','Research notes','stories'],
 library:['论文检索','Paper library','libraryView'],
 method:['数据与方法','Data & methods','about']
};
const order=Object.keys(chapters);
const starts={semantic:'主题与语言',teams:'合作与作者',cite:'引用与知识',awards:'发现与查证'};
const chapterTones=['#8dcfff','#8aebe4','#bda6ff','#ffb298'];
function jump(k,caption=chapters[k][0]){
 return '<a aria-label="'+chapters[k][0]+'" data-go="nav" data-id="'+k+'" href="'+url(k)+'" '+(k===route?'aria-current="page" class="active"':'')+'>'+caption+'</a>'
}
function chapterList(){
 let group=-1;
 return order.map((k,i)=>{
  if(starts[k])group++;
  const tint=chapterTones[Math.max(group,0)];
  return (starts[k]?'<div class="divider" style="--group:'+tint+'"><span>'+starts[k]+'</span></div>':'')+jump(k,'<small style="--group:'+tint+'">'+String(i+1).padStart(2,'0')+'</small>'+chapters[k][0])
 }).join('')
}
function drawNavigation(){
 const onCover=route==='home', i=order.indexOf(route), nav=$('nav'),rail=$('rail');
 $('mast').hidden=onCover;
 document.body.classList.toggle('reading',!onCover);
 document.title=onCover?'VIS Atlas · 可视化研究图谱':chapters[route][0]+' · VIS Atlas';
 if(onCover){
  rail.innerHTML='';nav.innerHTML='';return
 }
 const prev=order[i-1],next=order[i+1]||'home';
 nav.innerHTML=jump(prev,'<small>上一页</small><span>'+sections[prev]+'</span>')+
 '<b>'+String(i+1).padStart(2,'0')+' <i>/</i> '+order.length+'</b>'+jump(next,'<span>'+sections[next]+'</span><small>'+(next==='home'?'回首页':'下一页')+'</small>');
 rail.innerHTML=chapterList();
 $('mast').style.setProperty('--complete',(i+1)/order.length*100+'%');
 const active=rail.querySelector('.active');
 if(active){if(rail.clientHeight>55){
  if(active.offsetTop<rail.scrollTop||active.offsetTop+active.offsetHeight>rail.scrollTop+rail.clientHeight)rail.scrollTop=active.offsetTop-rail.clientHeight*.45
 }else rail.scrollLeft=active.offsetLeft-(rail.clientWidth-active.offsetWidth)/2}
}
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||$('drawer').open||e.target.closest('input,select,textarea,[contenteditable],[role="slider"]'))return;
 if(e.key.toLowerCase()==='s'&&route!=='home'){e.preventDefault();snapshot();return}
 const dx=stepForKey(e.key);
 if(dx){e.preventDefault();if(!e.repeat)pageBy(dx)}
});
function stepForKey(key){
 return ['ArrowRight','ArrowDown','PageDown'].includes(key)?1:['ArrowLeft','ArrowUp','PageUp'].includes(key)?-1:0
}
function pageBy(dx){
 const r=order[(order.indexOf(route)+dx+order.length)%order.length];
 go(r,route==='home'&&dx>0&&homeYear<2025?{hi:homeYear,lo:Math.min(S.lo,homeYear)}:{})
}
function teamCompare(){
 const first=S.c??2,second=S.peer,scope=ids.filter(i=>valid(i)&&yearOK(i)&&matches(i));
 const columns=[first,second].map((c,j)=>{
  const m=T.teams[c],list=scope.filter(i=>teamsOf(i).includes(c)),joint=list.filter(i=>T.participants[i].length>1),r=list.length?joint.length/list.length:0;
  const ranked=countBy(list.filter(i=>P[i][2]>=0),i=>P[i][2]).slice(0,3);
  return '<article class="pane comparison" style="--tone:'+(j?'#ffb8a9':'#7ce1eb')+'"><select aria-label="'+(j?'右侧社群':'左侧社群')+'" id="side'+j+'">'+options(Object.keys(T.teams).map(Number),c,k=>'C'+k+' · '+T.teams[k].authors[0])+'</select><p class="mini">全期 '+m.size+' 名作者 · '+m.authors.slice(1).map(esc).join(' / ')+'</p><div class="gauge"><div style="--arc:'+360*r+'deg"><b>'+pct(joint.length,list.length)+'</b></div><p>跨社群合著<strong>'+joint.length+' / '+list.length+' 篇</strong>'+actions('inspectTeam','核查论文','link',c+'-'+Number(S.major))+'</p></div><div class="rank">'+ranked.map(([t,n])=>actions('groupCell','<span>'+short(t)+'</span><i><b style="background:'+color(t)+';width:'+n/list.length*100+'%"></b></i><span>'+n+' 篇</span>','barrow',c+','+t)).join('')+(ranked.length?'':'<p class="mini">当前范围没有已归类论文。</p>')+'</div></article>'
 }).join('');
 $('scene').innerHTML='<div class="row compareTop">'+teamSwitch()+'<p class="mini">'+(S.major?'归于署名人数最多的社群，平票取较小编号。':'只要有一名作者来自该社群，就计入一次。')+'</p></div><div class="duo">'+columns+'</div><p class="mini">环形图表示有多个社群共同署名的论文比例。下方条长表示各主题论文占该社群所选论文的比例。</p>';
 $('side0').onchange=e=>go(route,{c:+e.target.value,peer:+e.target.value===second?first:second});
 $('side1').onchange=e=>go(route,{peer:+e.target.value,c:+e.target.value===first?second:first})
}
function communityMatrix(){
 const list=ids.filter(i=>valid(i)&&yearOK(i)),members=countBy(list.flatMap(teamsOf),c=>c);
 const groups=[...new Set([S.c,...members.map(x=>x[0])].filter(c=>c!==null))].slice(0,8);
 const topics=[...new Set([S.t,...countBy(list.filter(i=>P[i][2]>=0),i=>P[i][2]).map(x=>x[0])].filter(t=>t!==null))].slice(0,9);
 const head='<span>参与社群</span>'+topics.map(t=>'<span style="color:'+color(t)+'">'+short(t)+'</span>').join('');
 const rows=groups.map(c=>{
 const a=list.filter(i=>teamsOf(i).includes(c)),author=T.teams[c].authors[0];
 return actions('community','C'+c+'　'+esc(author),'rowHead',c)+topics.map(t=>{
 const n=a.filter(i=>P[i][2]===t).length,r=a.length?n/a.length:0;
 return '<button '+(n?'':'disabled')+' data-go="groupCell" data-id="'+c+','+t+'" data-tip="C'+c+' · '+topicName(t)+' · '+n+' / '+a.length+' 篇" style="background:rgba(113,98,224,'+(.055+.92*Math.sqrt(r))+')">'+(n?pct(n,a.length,0):'·')+'</button>'
 }).join('')
 }).join('');
 $('scene').innerHTML='<div class="pane"><div class="row compareTop"><h3>社群内的论文占比</h3>'+teamSwitch()+'</div><div class="chartScroll"><div class="communityGrid" style="--cols:'+topics.length+'">'+head+rows+'</div><p class="mini">按篇数选取至多 8 个社群与 9 个主题，当前选项置顶。每行以该社群所选年份内的全部论文为分母。点击单元格查看对应论文。</p></div>'
}
function neighborView(){
 const scope=selected(),allowed=new Set(scope),list=B.map(x=>x[0]).filter(i=>allowed.has(i)),i=S.pid??list[0]??scope[0];
 if(i===undefined){$('scene').innerHTML='<div class="pane empty">当前筛选未匹配论文，请扩大年份或重置筛选。</div>';return}
 const center=P[i],incoming=E.filter(e=>e[1]===i).map(e=>e[0]),outgoing=E.filter(e=>e[0]===i).map(e=>e[1]);
 const candidates=[...new Set([i,...list.slice(0,30),...scope.slice(0,15)])];
 const column=(a,title,side)=>{
  const part=a.slice().sort((a,b)=>P[b][1]-P[a][1]||a-b).slice(0,5);
  return '<section class="nearcol '+side+'"><div class="row"><h3>'+title+'</h3>'+actions('adjacent',a.length+' 篇','link',side+','+i)+'</div>'+part.map(j=>actions('neighbor','<small style="color:'+color(P[j][2])+'">'+P[j][1]+' · '+short(P[j][2])+'</small><span>'+esc(P[j][0])+'</span>','neighborNode',j)).join('')+(a.length?'':'<p class="mini">暂无库内记录</p>')+'</section>'
 };
 $('scene').innerHTML='<div class="nearGrid">'+column(incoming,'引用它的论文','before')+'<article class="centerPaper"><small>中心论文 · '+center[1]+'</small><h2>'+esc(center[0])+'</h2><p class="mini">'+topicName(center[2])+'</p>'+actions('paper','论文详情','outline',i)+'<select id="chooseCenter" aria-label="更换中心论文">'+options(candidates,i,k=>P[k][1]+' · '+P[k][0])+'</select></article>'+column(outgoing,'它引用的论文','after')+'</div><p class="mini">分别显示施引和被引方向最近的 5 篇，点击篇数查看全部，点击论文将它移至中心。上方筛选仅限定备选中心论文。</p>';
 $('chooseCenter').onchange=e=>go(route,{pid:+e.target.value})
}
function libraryView(){
 $('scene').innerHTML='<div class="queryline"><input id="paperquery" type="search" placeholder="输入题名、作者或 DOI" aria-label="检索论文"><span id="matchesCount"></span></div><div id="hits"></div>';
 const pool=selected(),field=$('paperquery');let page=0;
 function refresh(){
 const q=field.value.trim().toLowerCase(),hit=q?pool.filter(i=>[P[i][0],P[i][3],...T.byline[i]].join(' ').toLowerCase().includes(q)):pool;
 $('matchesCount').textContent=fmt(hit.length)+' 篇';
 $('hits').innerHTML=hit.slice(page*6,page*6+6).map(i=>'<div class="book">'+paperRow(i)+actions('neighbor','引用邻域','link',i)+'</div>').join('')+(hit.length?'':'<p class="empty">没有匹配的论文。</p>')+(hit.length>6?'<div class="row bookPager"><button id="prevSet" class="link" '+(page===0?'disabled':'')+'>上一组</button><span>'+ (page+1)+' / '+Math.ceil(hit.length/6)+'</span><button id="nextSet" class="link" '+((page+1)*6>=hit.length?'disabled':'')+'>下一组</button></div>':'');
 if(hit.length>6){$('prevSet').onclick=()=>{page--;refresh()};$('nextSet').onclick=()=>{page++;refresh()}}
 }
 field.oninput=()=>{page=0;refresh()};refresh()
}
