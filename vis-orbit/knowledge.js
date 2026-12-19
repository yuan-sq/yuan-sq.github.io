/* Knowledge-flow pages. Each chart is rebuilt directly from the shared selection. */
function matrixPage() {
  const all = edges(null);
  const totals = new Map(), links = new Map();
  for (const [source, target] of all) {
    const a = P[source][2], b = P[target][2];
    totals.set(a, (totals.get(a)||0)+1);
    const k = a+','+b;
    links.set(k, (links.get(k)||0)+1);
  }
  const ranked = countBy(base().filter(i=>P[i][2]>=0),i=>P[i][2]).map(([t])=>t);
  const extra = countBy(all.filter(([,i])=>P[i][2]>=0),([,i])=>P[i][2]).map(([t])=>t);
  const focus = S.t===null?[]:[S.t,S.b];
  const topics = [...new Set([...focus,...ranked,...extra])].slice(0,9);
  const count = (a,b)=>links.get(a+','+b)||0;
  const pairs = topics.flatMap(a=>topics.map(b=>[a,b,count(a,b)]));
  const max = Math.max(1,...pairs.map(p=>p[2]));
  if (!all.length || topics.length<2 || !pairs.some(p=>p[2])) {
    $('scene').innerHTML='<div class="pane kb-empty">当前范围内没有可比较的主题引用。试试扩大年份范围，或取消社群筛选。</div>';
    return;
  }
  const lead = pairs.filter(([a,b])=>a!==b && (S.t===null || a===S.t)).sort((a,b)=>b[2]-a[2])[0];
  const start = S.t!==null && S.t!==S.b && topics.includes(S.b) && count(S.t,S.b) ? [S.t,S.b] : lead;
  const cell = (a,b) => {
    const n = count(a,b), z = Math.log1p(n)/Math.log1p(max);
    const bg = n ? 'hsl('+(248-61*z)+' 65% '+(19+58*z)+'%)' : '#ffffff06';
    const ink = !n?'#838ba6':z>.61?'#080e24':'#f4f5ff';
    const attrs = 'class="kb-tile" style="background:'+bg+';color:'+ink+'" aria-label="'+short(a)+'引用'+short(b)+' '+n+' 条"';
    return a===b
      ? '<span '+attrs+' title="同主题引用">'+n+'</span>'
      : '<button '+attrs+' data-kpair="'+a+','+b+'">'+(n||'·')+'</button>';
  };
  $('scene').innerHTML = '<div class="pane kb-grid kb-matrix">'+
    '<div class="kb-field"><div class="row"><h2>行主题引用列主题</h2><div class="kb-legend">0<i></i>'+fmt(max)+' 条</div></div>'+
    '<div class="kb-tablewrap"><div class="kb-cells" style="--n:'+topics.length+'"><span></span>'+
    topics.map(t=>'<span class="kb-col" title="'+topicName(t)+'">'+short(t)+'</span>').join('')+
    topics.map(a=>'<span class="kb-row" title="'+topicName(a)+'">'+short(a)+'</span>'+topics.map(b=>cell(a,b)).join('')).join('')+
    '</div></div><p class="mini">优先显示所选主题对，再按发文量补足至多 9 个主题。亮度按条数的对数变化，圆点表示零。</p></div>'+
    '<div class="kb-side"><h3>双向对照</h3><div id="kb-readout"></div>'+
    '<p class="mini">'+years()+' · '+(S.both?'两端都在时间窗内':'按施引年份筛选')+'。占比以该行主题的全部库内引文为分母，含未归类。</p>'+
    '<p class="mini">悬停对比两个方向，点击非对角单元进入双向引用图。</p></div></div>';
  const cells = [...$('scene').querySelectorAll('[data-kpair]')];
  function show(a,b) {
    const row = (s,t,col) => '<div class="kb-duo" style="--tone:'+col+'"><p>'+short(s)+' 引用 '+short(t)+'</p>'+
      '<strong>'+count(s,t)+'</strong> 条　'+pct(count(s,t),totals.get(s),2)+
      '<i style="width:'+100*count(s,t)/Math.max(count(a,b),count(b,a),1)+'%"></i></div>';
    $('kb-readout').innerHTML = row(a,b,'#86ecf2')+row(b,a,'#ffb899');
    for (const btn of cells) {
      btn.classList.toggle('kb-from',btn.dataset.kpair===a+','+b);
      btn.classList.toggle('kb-to',btn.dataset.kpair===b+','+a);
    }
  }
  for (const btn of cells) {
    const [a,b] = btn.dataset.kpair.split(',').map(Number);
    btn.onpointerenter=btn.onfocus=()=>show(a,b);
    btn.onclick=()=>go('cite',{t:a,b});
  }
  show(...start);
}

function bridgePage() {
  const rows = B.filter(([i])=>valid(i)&&yearOK(i)&&teamOK(i)&&matches(i));
  if (!rows.length) {
    $('scene').innerHTML='<div class="pane kb-empty">当前范围没有进入原始桥梁榜的论文。可切换主题或扩大年份范围。</div>';
    return;
  }
  const degree = new Uint16Array(P.length);
  for (const [,b] of E) degree[b]++;
  const max = Math.max(12,...rows.map(([i])=>degree[i]));
  // The horizontal log scale separates the low-degree papers.
  const x = n=>55+493*Math.log(n/3)/Math.log(max/3);
  const y = score=>303-276*score;
  let axes='',dots='';
  for (const n of [0,.25,.50,.75,1]) {
    axes+='<path d="M55 '+y(n)+'H548" stroke="#d0dfff22" stroke-dasharray="4 5"/>'+
      textAt(44,y(n)+5,n.toFixed(2),'#abb5cd','end',14);
  }
  for (const n of [3,6,12,24,48,96,192].filter(n=>n<=max)) {
    axes+=textAt(x(n),328,n,'#abb5cd','middle',14);
  }
  for(let j=rows.length-1;j>=0;j--){
    const [i,score] = rows[j], c=color(P[i][2]);
    const cx=x(degree[i]).toFixed(2),cy=y(score).toFixed(2);
    const title=esc(P[i][0]+' · 桥梁分 '+score.toFixed(3)+' · 库内被引 '+degree[i]+' 次');
    dots+='<circle class="kb-dot" data-kpaper="'+i+'" cx="'+cx+'" cy="'+cy+'" r="'+(j<5?5.5:3.2)+'" fill="'+c+'" fill-opacity="'+(j<5?.98:.63)+'" stroke="'+(j<5?'white':'none')+'" stroke-width="1.1" data-tip="'+title+'"/>';
  }
  const rank = rows.slice(0,50).map(([i,s],j)=>
    '<button class="kb-paper" data-kpaper="'+i+'" title="'+esc(P[i][0])+'"><span class="kb-rank" style="color:'+color(P[i][2])+'">'+String(j+1).padStart(2,'0')+'</span><span><b>'+esc(P[i][0])+'</b><small>'+P[i][1]+'　'+short(P[i][2])+'　被引 '+degree[i]+' 次</small></span><span>'+s.toFixed(3)+'</span></button>').join('');
  $('scene').innerHTML='<div class="pane kb-grid kb-bridge"><div class="kb-field"><h2>高被引论文的桥梁分也高吗？</h2>'+
    '<p class="mini">'+fmt(rows.length)+' 篇候选 · 颜色区分主题，白边标出当前前五名</p>'+
    '<div class="kb-plot">'+svg(574,367,axes+textAt(55,14,'桥梁分','#c8cce6','start',15)+
    textAt(310,359,'全期库内被引次数（对数轴）','#c8cce6','middle',15)+dots+
    '<circle id="kb-halo" cx="0" cy="0" r="10" fill="none" stroke="#fff" stroke-width="2" visibility="hidden" pointer-events="none"/>','kb-scatter')+
    '</div><p class="mini">筛选只改变候选范围。全期桥梁分综合近似介数百分位、跨主题引用率和同年被引百分位。</p></div>'+
    '<div class="kb-side"><h3>桥梁分排名</h3><p class="mini">显示前 '+Math.min(rows.length,50)+' 篇，点击查看论文邻域。</p><div class="kb-ranking">'+rank+'</div></div></div>';
  const circles = new Map([...$('scene').querySelectorAll('.kb-dot')].map(el=>[el.dataset.kpaper,el]));
  const labels = new Map([...$('scene').querySelectorAll('.kb-paper')].map(el=>[el.dataset.kpaper,el]));
  const halo = $('kb-halo');
  for(const el of [...circles.values(),...labels.values()]){
    const i=el.dataset.kpaper, dot=circles.get(i), label=labels.get(i);
    el.onpointerenter=el.onfocus=()=>{
      halo.setAttribute('cx',dot.getAttribute('cx'));
      halo.setAttribute('cy',dot.getAttribute('cy'));
      halo.setAttribute('visibility','visible');
      if(label)label.classList.add('kb-selected');
    };
    el.onpointerleave=el.onblur=()=>{
      halo.setAttribute('visibility','hidden');
      if(label)label.classList.remove('kb-selected');
    };
    el.onclick=()=>go('neighbors',{pid:+i});
  }
}

function removalPage() {
  const r=EXTRA.removal, budgets=[0,10,25,50], base=r.baseline.lcc_ratio*100;
  const control=k=>'<button data-kbudget="'+k+'">'+k+' 篇</button>';
  $('scene').innerHTML='<div class="pane kb-grid kb-removal"><div class="kb-field">'+
    '<h2>移除桥梁论文，网络会变得多分散？</h2>'+
    '<div class="kb-key"><span>移除高分桥梁</span><span>随机移除均值</span></div>'+
    '<div id="kb-experiment" class="kb-plot"></div>'+
    '<p class="mini">1990–2025 年全库 · 忽略引用方向，比较最大连通分量在剩余论文中的占比。纵轴放大了细小差异。</p></div>'+
    '<div class="kb-side"><h3>移除数量</h3><div class="switch">'+budgets.slice(1).map(control).join('')+'</div>'+
    '<div id="kb-loss" aria-live="polite"></div>'+
    '<p class="mini">来自原始网络移除实验，随机组仅提供均值，无法据此判断统计显著性。</p></div></div>';
  const x=k=>78+k*9.1, y=p=>286-(p-91.15)*830;
  const v=(k,key)=>k?r.by_k[k][key].lcc_ratio*100:base;
  const buttons=[...$('scene').querySelectorAll('[data-kbudget]')];
  function show(k){
    for(const b of buttons){
      b.classList.toggle('active',+b.dataset.kbudget===k);
      b.setAttribute('aria-pressed',String(+b.dataset.kbudget===k));
    }
    const top=v(k,'top_bridge'), rand=v(k,'random_mean');
    $('kb-loss').innerHTML='<div class="kb-duo"><p>与随机移除相比，占比低</p><strong>'+(rand-top).toFixed(2)+'</strong> 个百分点</div>'+
      '<div class="row"><span>原始网络</span><b>'+base.toFixed(2)+'%</b></div>'+
      '<div class="row"><span>高分桥梁</span><b style="color:var(--rose)">'+top.toFixed(2)+'%</b></div>'+
      '<div class="row"><span>随机均值</span><b style="color:var(--mint)">'+rand.toFixed(2)+'%</b></div>';
    let d='<path d="M'+x(k)+' 24V286" stroke="#c3bcffaa" stroke-dasharray="4 4"/>';
    for(const n of [91.15,91.20,91.25,91.30,91.35,91.40,91.45]){
      d+='<path d="M78 '+y(n)+'H533" stroke="#b6b2f92d"/>'+textAt(66,y(n)+5,n.toFixed(2)+'%','#b6beda','end',14);
    }
    for(const [key,c] of [['random_mean','#82e7ea'],['top_bridge','#ffb39f']]){
      const pts=budgets.map(b=>[x(b),y(v(b,key))]);
      d+='<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="3"/>';
      pts.forEach(([u,w],i)=>{
        const chosen=budgets[i]===k;
        d+='<circle cx="'+u+'" cy="'+w+'" r="'+(chosen?7:5)+'" fill="'+c+'" stroke="#15182c" stroke-width="2"/>';
        if(chosen)d+=textAt(u,w+(key==='top_bridge'?24:-15),v(k,key).toFixed(2)+'%',c,'middle',15);
      });
    }
    for(const b of budgets) d+=textAt(x(b),316,b+' 篇',b===k?'#fff':'#adb5cf','middle',15);
    $('kb-experiment').innerHTML=svg(576,330,d);
  }
  for(const b of buttons)b.onclick=()=>go(route,{budget:+b.dataset.kbudget});
  show(S.budget);
}
