function options(keys,chosen,fn){return keys.map(k=>'<option value="'+k+'" '+(k===chosen?'selected':'')+'>'+esc(fn(k))+'</option>').join('')}
function topicSelect(k,t,all=false){return '<select aria-label="'+(k==='b'?'对照主题':'研究主题')+'" data-key="'+k+'">'+(all?'<option value="">全部主题</option>':'')+options(Object.keys(L).map(Number),t,topicName)+'</select>'}
function toolbar(){
 if(['method','fusion','bursts','removal'].includes(route))return '';
 const theme=route==='cite'?'':topicSelect('t',S.t,true);
 const community=route==='compare'?'':actions('pickTeam',S.c===null?'全部社群 ▾':'C'+S.c+' · '+(S.major?'主要归属':'参与署名')+' ▾','filter');
 return '<div class="bar">'+actions('range',years()+' ▾','filter')+theme+community+
 actions('cohort',S.cohort?'课程共有集':'完整语料','filter '+(S.cohort?'on':''))+actions('reset','重置','link')+'</div>'
}
function render(){
 hideTip();
 if(route==='cases')return stories();
 const [title,en]=chapters[route];
 $('app').innerHTML='<section class="page"><div class="heading"><div><div class="eyebrow">'+en+'</div><h1>'+title+'</h1></div>'+toolbar()+'</div><div id="scene"></div></section>';
 const pages={semantic:semanticPage,topics:topicsView,fusion:fusionPage,bursts:burstPage,teams:teamsView,compare:teamCompare,teammap:communityMatrix,cite:citeView,matrix:matrixPage,bridges:bridgePage,neighbors:neighborView,removal:removalPage,library:libraryView,method:about};
 pages[route]();
 document.querySelectorAll('[data-tip]').forEach(el=>{el.onpointermove=e=>tooltip(e,esc(el.dataset.tip));el.onpointerleave=hideTip});
 document.querySelectorAll('svg [data-go]').forEach(el=>{el.setAttribute('tabindex',0);el.setAttribute('role','button');el.setAttribute('aria-label',el.dataset.tip||el.textContent);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.dispatchEvent(new MouseEvent('click',{bubbles:true}))}}})
}
const svg=(w,h,body,cls='')=>'<svg class="chart '+cls+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
function textAt(x,y,txt,fill='#abb5cd',anchor='middle',size=14){return '<text x="'+x+'" y="'+y+'" fill="'+fill+'" text-anchor="'+anchor+'" font-size="'+size+'">'+esc(txt)+'</text>'}
function line(points){let d='M'+points[0].join(',');for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i],m=(a[0]+b[0])/2;d+=' C'+m+','+a[1]+' '+m+','+b[1]+' '+b.join(',')}return d}
function stream(){
 const all=ids.filter(i=>valid(i)&&teamOK(i)),top=countBy(all.filter(i=>P[i][2]>=0),i=>P[i][2]).map(a=>a[0]);
 let keys=[...new Set([S.t,...top.slice(0,5)].filter(t=>t!==null))].slice(0,5);
 const rows=yrs.slice(0,S.cohort?35:36).map(y=>{let a=all.filter(i=>P[i][1]===y);return {y,n:a.length,cs:keys.map(t=>a.filter(i=>P[i][2]===t).length)}});
 const sum=a=>a.reduce((s,n)=>s+n,0),vals=rows.map(r=>r.cs.map(k=>S.share?100*k/(r.n||1):k)),max=Math.max(1,...vals.map(sum)),ceiling=Math.ceil(max/4)*4;
 const X=j=>47+j*695/(rows.length-1),Y=v=>295-v/ceiling*262;
 let d='',lev=rows.map(()=>0),defs='';
 for(let j=0;j<5;j++){
  const y=Y(j*ceiling/4);d+='<path d="M47 '+y+'H742" stroke="#ffffff1c" stroke-dasharray="3 5"/>'+textAt(36,y+5,j*ceiling/4+(S.share?'%':''),'#939cb6','end',13)
 }
 keys.forEach((t,k)=>{
  const low=lev.map((q,j)=>[X(j),Y(q)]);lev=lev.map((q,j)=>q+vals[j][k]);const high=lev.map((q,j)=>[X(j),Y(q)]),c=color(t);
  defs+='<linearGradient id="g'+k+'" x2="0" y2="1"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+c+'" stop-opacity=".48"/></linearGradient>';
  d+='<path class="band" data-topic="'+t+'" d="'+line(high)+line(low.reverse()).replace('M','L')+'Z" fill="url(#g'+k+')" stroke="'+c+'" stroke-width="1.3" opacity="'+(S.t===null||S.t===t?.97:.44)+'"/>'
 });
 const start=X(S.lo-1990),end=X(S.hi-1990);
 d+='<path d="M47 26H'+start+'V296H47Z M'+end+' 26H742V296H'+end+'Z" fill="#080a16" opacity=".6" pointer-events="none"/>';
 rows.forEach((r,j)=>{if(j%5===0||j===rows.length-1)d+=textAt(X(j),321,r.y,'#a8b5d1','middle',14)});
 d+='<rect id="brushed" y="24" height="274" width="0" fill="#c9b6ff33" pointer-events="none"/><path id="hair" stroke="#fff9" pointer-events="none"/>';
 const legend=keys.map(t=>actions('toggle','<i style="background:'+color(t)+'"></i>'+short(t),'legend '+(S.t===t?'on':''),t)).join('');
 return {chart:svg(780,337,'<defs>'+defs+'</defs>'+d,'stream'),legend,keys,rows,X}
}
function attachBrush({keys,rows,X}){
 const el=document.querySelector('.stream'),rect=$('brushed'),hair=$('hair');let down=null;
 const idx=e=>Math.max(0,Math.min(rows.length-1,Math.round(((e.clientX-el.getBoundingClientRect().left)*780/el.clientWidth-47)*(rows.length-1)/695)));
 el.onpointerdown=e=>{if(e.button!==0)return;down=[idx(e),e.target.dataset.topic];el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{
   const j=idx(e),r=rows[j];hair.setAttribute('d','M'+X(j)+' 25V296');
   if(down){rect.setAttribute('x',X(Math.min(j,down[0])));rect.setAttribute('width',Math.abs(X(j)-X(down[0])))}
   tooltip(e,'<small>'+r.y+' · 共 '+r.n+' 篇</small>'+keys.map((t,k)=>'<div style="color:'+color(t)+'">'+short(t)+'　'+r.cs[k]+' 篇 · '+pct(r.cs[k],r.n)+'</div>').join(''))
 };
 el.onpointerleave=()=>{hideTip();hair.setAttribute('d','')};
 el.onpointercancel=()=>{down=null;rect.setAttribute('width',0)};
 el.onpointerup=e=>{if(!down)return;let j=idx(e),[start,t]=down;down=null;if(j!==start)go(route,{lo:1990+Math.min(j,start),hi:1990+Math.max(j,start)});else if(t!=null)go(route,{t:+t===S.t?null:+t});else go(route,{lo:1990+j,hi:1990+j})}
}
function topicsView(){
 const trend=stream(),list=selected(),total=base(),ed=edges(),rank=countBy(ed.filter(([i,j])=>P[i][2]!==P[j][2]&&P[j][2]>=0&&(S.t!==null||P[i][2]>=0)),e=>P[e[1]][2]).slice(0,3);
 $('scene').innerHTML='<div class="layout"><div class="pane mainplot"><div class="row"><h2>主题流</h2><div class="switch">'+actions('share','年度占比',S.share?'active':'','1')+actions('share','篇数',S.share?'':'active','0')+'</div></div>'+
 '<p class="summary"><strong>'+fmt(list.length)+'</strong> 篇　'+(S.t!==null?topicName(S.t)+' · 占所选范围 '+pct(list.length,total.length,2):years()+' · '+(S.cohort?'课程共有集':'完整语料'))+'</p><div class="legends">'+trend.legend+'</div><div class="chartScroll">'+trend.chart+'</div>'+
 '<p class="mini">横向拖选年份，点击色带聚焦主题。带宽表示'+(S.share?'该年全部入选论文中的占比':'论文数')+'，仅绘制图例中的主题。</p></div>'+
 '<div class="stack"><div class="pane"><div class="row"><h3>合作社群</h3></div>'+network(list,true)+'<p class="mini">节点大小表示参与篇数，连线表示共同署名。</p></div><div class="pane"><div class="row"><h3>跨主题引用去向</h3></div><div class="rank">'+bars(rank,'target',' 条')+'</div><p class="mini">'+(S.t===null?'点击查看最大施引来源':'按已归类的被引主题计数')+' · '+(S.both?'双端同期':'施引方在窗口内')+'</p></div></div></div>';
 attachBrush(trend)
}
function bars(entries,action,unit=' 篇'){
 return entries.map(([t,n])=>actions(action,'<span>'+short(t)+'</span><i><b style="width:'+n/entries[0][1]*100+'%;background:'+color(t)+'"></b></i><span>'+n+unit+'</span>','barrow',t)).join('')||'<p class="empty">当前范围没有匹配记录，试试扩大年份范围。</p>'
}
function network(list,mini=false){
 let counts=countBy(list.flatMap(i=>T.participants[i]),x=>x),links={};
 for(const i of list){const m=T.participants[i];for(const a of m)for(const b of m)if(a<b){let key=a+'-'+b;links[key]=(links[key]||0)+1}}
 const weight=(a,b)=>links[Math.min(a,b)+'-'+Math.max(a,b)]||0;
 if(!counts.length)return '<p class="empty">没有可用的社群信息。</p>';
 const root=S.c??counts[0][0],get=new Map(counts),topicMap=new Map();
 for(const i of list)if(P[i][2]>=0)for(const c of T.participants[i]){if(!topicMap.has(c))topicMap.set(c,[]);topicMap.get(c).push(P[i][2])}
 const around=counts.filter(([c])=>c!==root).sort(([a,n],[b,m])=>weight(root,b)-weight(root,a)||m-n);
 const nodes=[root,...around.slice(0,mini?6:15).map(a=>a[0])];
 const w=mini?420:720,h=mini?180:442;
 let defs='',lines='',dots='';
 const pos=nodes.map((c,i)=>{
   let n=get.get(c)||0,r=(mini?5:9)+(mini?14:21)*Math.sqrt(n/counts[0][1]),ring=i<=6?0:1,angle=ring?(i-7)*2*Math.PI/9+.24:(i-1)*2*Math.PI/6+.13;
   return [w/2+(i?Math.cos(angle)*(mini?148:ring?290:148):0),h/2+(i?Math.sin(angle)*(mini?68:ring?182:99):0),r]
 });
 nodes.forEach((c,i)=>{
   const [x,y,r]=pos[i],n=get.get(c)||0,dominant=countBy(topicMap.get(c)||[],t=>t)[0]?.[0]??-1,co=color(dominant);
   nodes.slice(0,i).forEach((b,j)=>{const k=weight(c,b);if(!k)return;
    let [u,v]=pos[j];lines+='<path d="M'+x+' '+y+' Q'+((u+x)/2+.13*(v-y))+' '+((v+y)/2-.13*(u-x))+' '+u+' '+v+'" stroke="'+(j?'#718ac3':'#bca9ff')+'" opacity="'+(j?.46:.8)+'" stroke-width="'+Math.min(8,.7+Math.sqrt(k)*.72)+'" fill="none" data-tip="C'+c+' 与 C'+b+' 共同署名 '+k+' 篇"/>'
   });
   defs+='<radialGradient id="dot'+i+'" cx=".34" cy=".24" r=".8"><stop stop-color="#fff"/><stop offset=".4" stop-color="'+co+'"/><stop offset="1" stop-color="'+co+'" stop-opacity=".36"/></radialGradient>';
   dots+='<g data-go="community" data-id="'+c+'" data-tip="C'+c+' · '+esc(T.teams[c].authors[0])+' · '+short(dominant)+' · 参与 '+n+' 篇"><circle cx="'+x+'" cy="'+y+'" r="'+(r+6)+'" stroke="'+co+'" fill="'+co+'" stroke-opacity=".43" fill-opacity=".08"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#dot'+i+')"/>'+textAt(x,y+(y>h*.76?-r-11:r+21),'C'+c,'#ecedff','middle',mini?14:16)+'</g>'
 });
 return svg(w,h,'<defs>'+defs+'</defs>'+lines+dots,mini?'miniNet':'net')
}
function teamsView(){
 const list=selected(),rank=countBy(list.flatMap(i=>T.participants[i]),x=>x),c=S.c??rank[0]?.[0]??2,team=T.teams[c];
 const own=list.filter(i=>teamsOf(i).includes(c)),joint=own.filter(i=>T.participants[i].length>1),stats=countBy(own.filter(i=>P[i][2]>=0),i=>P[i][2]).slice(0,4);
 $('scene').innerHTML='<div class="layout"><div class="pane"><div class="row"><h2>社群合作网络</h2></div><div class="chartScroll">'+network(list)+'</div><p class="mini">围绕 C'+c+' 展开至多 15 个社群。优先展示与中心合作最多的社群，其余按参与篇数补充。颜色代表当前最常见的已分类主题，节点随参与篇数增大，连线越粗，共同署名越多。</p></div>'+
 '<div class="pane profile"><div class="row"><h2>C'+c+' · '+team.size+' 名作者</h2></div><p>'+team.authors.map(esc).join(' · ')+'</p><p class="mini">全期合作网络中 PageRank 靠前的成员</p>'+teamSwitch()+
 '<div class="summary"><strong>'+pct(joint.length,own.length)+'</strong> 跨社群合著</div><p>'+joint.length+' / '+own.length+' 篇有多个社群参与</p><hr><h3>主要研究方向</h3><div class="rank">'+bars(stats,'teamtopic')+'</div><div class="foot">'+actions('joint','核对跨社群合著','link',c)+'</div></div></div>'
}
function teamSwitch(){return '<div class="switch">'+actions('major','参与署名',S.major?'':'active','0')+actions('major','主要归属',S.major?'active':'','1')+'</div>'}
function citeView(){
 const a=S.t,b=S.b,ab=edges(a),ba=edges(b),left=ab.filter(e=>P[e[1]][2]===b),right=ba.filter(e=>P[e[1]][2]===a);
 const flow=(n,d,u,y,rev)=>{
  const col=color(u),start=rev?564:136,end=700-start,sign=rev?1:-1,h=4+Math.sqrt(n/Math.max(left.length,right.length,1))*35;
  return '<g data-go="pairs" data-id="'+(+rev)+'" data-tip="核对 '+n+' 条引用">'+
  '<path d="M'+start+' 185 Q350 '+(185+sign*230)+' '+end+' 185" fill="none" stroke="'+col+'" stroke-linecap="round" opacity="'+(n?.68:.08)+'" stroke-width="'+h+'"/>'+
  '<path d="M'+(350+sign*8)+' '+(y-9)+' l'+(-sign*13)+' 9 '+sign*13+' 9" fill="none" stroke="#fff" stroke-width="3"/>'+
  textAt(350,y+sign*41+3,n+' 条 · '+pct(n,d,2),col,'middle',20)+'</g>'
 };
 let art='<circle cx="136" cy="185" r="43" fill="#15172b" stroke="'+color(a)+'"/><circle cx="564" cy="185" r="43" fill="#15172b" stroke="'+color(b)+'"/>'+textAt(136,191,short(a),color(a),'middle',16)+textAt(564,191,short(b),color(b),'middle',16);
 
 $('scene').innerHTML='<div class="citeLayout"><div class="pane"><div class="row"><h2>引用时间范围</h2><div class="switch">'+actions('both','按施引年份',S.both?'':'active','0')+actions('both','双端同期',S.both?'active':'','1')+'</div></div>'+
 '<div class="pair">'+topicSelect('t',a)+'<span>与</span>'+topicSelect('b',b)+'</div><div class="chartScroll">'+svg(700,370,flow(left.length,ab.length,a,70,false)+flow(right.length,ba.length,b,300,true)+art,'flows')+'</div>'+
 '<p class="mini">箭头从施引方指向被引方。线宽随条数平方根增大。比例分母分别为两个方向的全部库内引文（'+ab.length+'、'+ba.length+' 条），含未归类主题。点击弧线查看每一对论文。</p></div></div>'
}
const studies=[
 ['新旧主题','体渲染与语言模型的份额发生逆转','2016–2020 年，体渲染有 31 篇，语言模型与自然语言接口有 5 篇。随后五年，两者的发文次序反转。','限定 2016–2020 年，分别点选两个主题记录占比。将年份改为 2021–2025，再做一次比较。','每期分母包含全部论文。这里的语言模型主题也涵盖早期自然语言接口。','topics',{t:23,lo:2021}],
 ['社群边界','规模相近，跨社群合作差出一倍多','C2 和 C3 分别有 169 和 168 位作者，参与论文数仅差两篇。C2 的论文却更常有其他社群参与。','进入社群对比，选择 C2 和 C3。对照跨社群合著占比，再把参与署名切换成主要归属，观察差距是否保持。','基于全期 Louvain 划分，社群并不等同于实验室。','teams',{c:2}],
 ['引用年代','八成正向引用指向更早的文献','2021–2025 年，语言模型与自然语言接口方向有 76 条引用指向交互评估。其中 62 条引用了 2021 年以前的论文。','固定这两个主题和年份。先按施引年份统计，再切换双端同期。点开弧线检查被引论文年份。','时间窗改变了可见的论文和分母，不能直接用方向差距推断影响力。','cite',{t:23,b:32,lo:2021}],
 ['网络韧性','高分桥梁移除后，大部分论文仍相连','移除排名前 50 的桥梁论文后，最大弱连通分量占比仅比同规模随机移除均值低 0.15 个百分点。','打开移除实验，依次选择 10、25、50 篇，对照最大弱连通分量。','仅展示原实验的随机均值，不据此判断统计显著性。','cite',{t:24}]
];
function stories(){
 const k=S.story,[,title,p,path,note]=studies[k];
 const cells=[
 [['2016–20 · 体渲染',31,642],['2016–20 · 语言模型',5,642],['2021–25 · 体渲染',16,616],['2021–25 · 语言模型',38,616]],
 [['C2 · 参与署名',101,137],['C3 · 参与署名',45,139],['C2 · 主要归属',47,83],['C3 · 主要归属',25,119]],
 [['施引年份 · 正向',76,391],['施引年份 · 反向',6,499],['双端同期 · 正向',14,155],['双端同期 · 反向',4,84]],
 [['原始网络',91.42,100],['移除桥梁论文',91.18,100],['随机移除均值',91.33,100]]
 ][k],max=k===3?1:Math.max(...cells.map(x=>x[1]/x[2]));
 $('app').innerHTML='<section class="page cases"><div class="heading"><div><div class="eyebrow">Research notes</div><h1>研究发现</h1></div><div class="switch">'+studies.map(([n],i)=>actions('study',n,k===i?'active':'',i)).join('')+'</div></div><div class="article"><article><h2>'+title+'</h2><p>'+p+'</p><h3>复核步骤</h3><p>'+path+'</p><div class="actions">'+actions('verify','复核数据','primary')+actions('evidence','保存证据图','outline')+'</div></article><figure class="pane"><h3>'+['主题占同期论文的比例','跨社群合著比例 · 1990–2025','语言模型引用交互评估（正向）及反向 · 2021–2025','最大弱连通分量占比 · 移除 50 篇'][k]+'</h3>'+cells.map(([label,n,d],j)=>'<div class="casebar"><div class="row"><span>'+label+'</span><span>'+(k===3?'':n+' / '+d+'　　 ')+pct(n,d,2)+'</span></div><i style="width:'+100*n/d/max+'%;background:'+(j%2?'var(--rose)':'var(--mint)')+'"></i></div>').join('')+'<p class="mini">'+note+'</p></figure></div></section>';
 document.querySelector('[data-go=evidence]').onclick=()=>saveCase(k,cells)
}
function saveCase(k,cells){
 const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=1120;const c=canvas.getContext('2d');c.scale(2,2);c.fillStyle='#0c1020';c.fillRect(0,0,900,560);
 const label=(str,x,y,size,color='#eff0ff')=>{c.fillStyle=color;c.font=size+'px sans-serif';c.fillText(str,x,y,810)};
 const [,title,p,path,note]=studies[k];label('VIS ATLAS   /   IEEE VIS     1990 – 2025',45,53,15,'#bdb2ff');label(title,45,105,30);label(p,45,148,16);
 label(document.querySelector('.cases figure h3').textContent,45,190,16,'#bdb2ff');
 const max=k===3?1:Math.max(...cells.map(x=>x[1]/x[2]));
 cells.forEach(([s,n,d],i)=>{const y=240+i*53;label(s,45,y,15);label((k===3?'':n+' / '+d+'    ')+pct(n,d,2),665,y,16);c.fillStyle=i%2?'#ffb39f':'#82e7ea';c.fillRect(235,y-11,390*n/d/max,10)});
 label('复核步骤　'+path,45,463,15);label(note,45,500,14,'#acb4ce');label('数据来源　IEEE VIS papers 1990–2025  /  final/output · '+['paper_metrics','community membership','citation_edges','bridge_removal'][k],45,532,13,'#aaaac4');
 const a=document.createElement('a');a.download='VIS-Atlas-'+(k+1)+'.png';a.href=canvas.toDataURL();a.click()
}
function about(){
 $('scene').innerHTML='<div class="methodGrid">'+
 [['语料与来源','主表 IEEE VIS papers 1990-2025.xlsx 共 4,008 篇。对课程 vispubs.xlsx 的 5,823 条记录做 DOI 解码、去前缀和小写归一化，得到 3,876 篇交集。未重跑聚类。共有集止于 2024，筛选时引文两端都必须位于交集。每条论文详情均提供 DOI。'+actions('csv','导出来源清单','link')],
 ['主题与时间','文本经 Qwen3-Embedding-4B 表征，在 UMAP 十维空间用 HDBSCAN 聚成 33 个主题，1,153 篇未归类。主题流纵向厚度表示数量或年度份额，分母包含未归类论文。主图固定显示所选主题及全期高频主题，跨期候选事件另由分期聚类得到。首页光点按发表年和主题排布，纤维与微尘仅作装饰。'],
 ['合作社群','7,502 位作者，26,411 条不同合作边。使用 Louvain 全期划分的 493 个社群。1 篇无作者信息。网络按参与署名显示，同一篇论文可以连接多个社群。主要归属按署名人数最多的社群确定，平票选较小编号。'],
 ['引用和桥梁','23,713 条有向库内引用。年份与社群筛选默认约束施引论文，双端同期再限制被引年。入度至少为 3 且有跨主题引用比例的候选，原始桥梁分为近似介数百分位、跨主题引用率与同年被引百分位的乘积。详情根据边表重计已分类的引用数，原表有 9 篇候选的比例与重计不一致，榜单保留原始分数。'],
 ['如何复核','在「主题演化」中拖选年份后，合作社群、引用去向和论文清单同步更新。可用左右方向键翻页。跨页保留筛选，融合、突现和移除实验均采用完整语料。若未指定施引主题，引用页默认从语言模型与自然语言接口开始。复制当前网址可恢复筛选条件。研究发现使用独立的固定对照条件。'],
 ['与已有系统的对照','原报告以 VitaLITy 的语义检索和 VisPubs 的书目浏览为参照。本系统关注另一项任务：从主题份额定位社群，再沿实际引文核对论文，并比较只限制施引年和限制双方年份时的差异。此处沿用报告中的对比范围。'],
 ['AI 使用说明','AI 协助读取已有分析、编写本网站和数据导出代码、设计交互、计算补充对照与起草发现。主表、原始分析脚本与聚类、社群、桥梁指标来自项目已有成果。组员的设计决策和实际分工需由组员在报告中据实说明。']].map(([q,d],i)=>'<article><h3>'+q+'</h3><p>'+d+'</p></article>').join('')+'</div>'
}
function act(a,v,x,el){
 switch(a){
 case 'about':return go('method');
 case 'reset':return go(route,{...defaults});
 case 'range':{
  panel('<h2>年份范围</h2><p>起止年份均包含在内。共有集最晚到 2024 年。</p><div class="pair">'+['lo','hi'].map((k,i)=>'<label>'+(i?'结束':'起始')+'<select id="'+k+'">'+options(yrs.filter(y=>!S.cohort||y<=2024),S[k],y=>y)+'</select></label>').join('')+'</div><div class="actions">'+actions('setYears','应用','primary')+actions('allYears','全部年份','outline')+'</div>');break}
 case 'setYears':return go(route,{lo:Math.min(+$('lo').value,+$('hi').value),hi:Math.max(+$('lo').value,+$('hi').value)});
 case 'allYears':return go(route,{lo:1990,hi:S.cohort?2024:2025});
 case 'cohort':return go(route,{cohort:!S.cohort,hi:S.cohort&&S.hi===2024?2025:S.hi});
 case 'pickTeam':{
  panel('<h2>选择社群</h2><p>按全期作者数排序 · 代表作者按合作网络 PageRank 选取。</p><input type="search" placeholder="社群编号或代表作者" id="teamquery" aria-label="社群检索">'+actions('clearteam','全部社群','entry')+'<div id="matches"></div>');
  const f=$('teamquery');function find(){const q=f.value.toLowerCase().trim();$('matches').innerHTML=Object.entries(T.teams).filter(([id,t])=>('c'+id+' '+t.authors.join(' ').toLowerCase()).includes(q)).sort(([a],[b])=>Number(b==q)-Number(a==q)||T.teams[b].size-T.teams[a].size).map(([id,t])=>actions('setteam','C'+id+' · '+esc(t.authors[0])+' <small>'+t.size+' 位作者</small>','entry',id)).join('')||'<p>没有找到对应社群。</p>'}f.oninput=find;find();break}
 case 'clearteam':return go(route,{c:null});
 case 'setteam':return go(route,{c:x});
 case 'toggle':return go(route,{t:x===S.t?null:x});
 case 'share':case 'major':case 'both':return go(route,{[a]:!!x});
 case 'list':return go('library');
 case 'target':{const src=countBy(edges().filter(e=>P[e[1]][2]===x&&P[e[0]][2]!==x&&P[e[0]][2]>=0),e=>P[e[0]][2]);return go('cite',{t:S.t??src[0][0],b:x})}
 case 'teamtopic':return go('topics',{t:x,c:S.c??countBy(selected().flatMap(i=>T.participants[i]),v=>v)[0]?.[0]??null});
 case 'teamlist':case 'joint':return showList(selected().filter(i=>teamsOf(i).includes(x)&&(a==='teamlist'||T.participants[i].length>1)),'C'+x+' · '+(a==='joint'?'跨社群合著':'社群论文'),years());
 case 'compare':return go('compare');
 case 'groupCell':{let [c,t]=v.split(',').map(Number);return go('library',{c,t})}
 case 'adjacent':{let [side,pid]=v.split(',');let incoming=side==='before';return showList(E.filter(e=>e[incoming?1:0]===+pid).map(e=>e[incoming?0:1]),incoming?'引用它的论文':'它引用的论文',esc(P[+pid][0]))}
 case 'inspectTeam':{let [c,m]=v.split('-').map(Number);return showList(ids.filter(i=>valid(i)&&yearOK(i)&&matches(i)&&(m?T.membership:T.participants)[i].includes(c)&&T.participants[i].length>1),'C'+c+' · 跨社群合著',years(),true)}
 
 case 'cluster':return showList(EXTRA.clusters[v],v,'分期聚类 · 簇内全部论文',true);
 case 'matrix':case 'bridges':return go(a);
 case 'remove':return go('removal');
 case 'pairs':{
  const [t,b]=x?[S.b,S.t]:[S.t,S.b],pairs=edges(t).filter(e=>P[e[1]][2]===b);
  panel('<div class="eyebrow">Citation paths</div><h2>'+short(t)+' 引用 '+short(b)+'</h2><p>'+years()+' · '+(S.both?'双端同期':'按施引年份')+' · '+pairs.length+' 条，来自 '+new Set(pairs.map(e=>e[0])).size+' 篇论文。其中 '+pairs.filter(e=>P[e[1]][1]<S.lo).length+' 条指向 '+S.lo+' 年以前的论文。</p>'+pairs.map(([i,j])=>'<div class="pairrow"><small>施引　'+P[i][1]+'</small>'+actions('paper',esc(P[i][0]),'citeTitle',i)+'<small>被引　'+P[j][1]+'</small>'+actions('paper',esc(P[j][0]),'citeTitle',j)+'</div>').join(''));break}
 case 'study':return go('cases',{story:x});
 case 'verify':{const k=S.story;return go(k===1?'compare':k===3?'removal':studies[k][5],{...defaults,...studies[k][6],story:k})}
 case 'csv':{
  const csv='\ufeffSource,Sheet,DOI,Year,InVisPubs\r\n'+P.map((p,i)=>['IEEE VIS papers 1990-2025.xlsx','Main dataset','"'+p[3].replaceAll('"','""')+'"',p[1],shared.has(i)].join(',')).join('\r\n');
  const a=document.createElement('a');a.download='VIS-sources.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);break}
 }
}
document.addEventListener('change',e=>{const k=e.target.dataset.key;if(!k)return;
 const val=e.target.value===''?null:+e.target.value;let patch={[k]:val};
 if(route==='cite'&&k==='b'&&val===S.t)patch.t=S.b;
 if(route==='cite'&&k==='t'&&val===S.b)patch.b=S.t;
 go(route,patch)
})
