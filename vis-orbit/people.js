// Each cluster represents a full-period Louvain community, not an institution.
function tjuPage() {
  const data = PEOPLE.tju, groups = [71,35,42,68];
  const cohort = c => data.filter(a=>a[0]===c);
  const publications = rows => [...new Set(rows.flatMap(a=>a[2]))].sort((a,b)=>P[a][1]-P[b][1]||b-a);
  const papers = publications(data), tone = ['#81ede7','#c8adff','#ffb294','#96baff'];
  $('scene').innerHTML =
    '<div class="pane ppl-study"><div><h2>31 位天大署名作者分布在 4 个社群</h2>'+
    '<div class="ppl-key"><span>天大署名作者</span><span>社群其他成员</span><span>署名论文</span></div>'+
    '<div id="ppl-figure"></div>'+
    '<p class="mini">选择圆形社群查看成员，点击下方方点核对论文。连线只表示作者以天津大学为单位署名，年份按论文排序排列。</p></div>'+
    '<div class="ppl-info"><div id="ppl-brief" aria-live="polite"></div>'+
    '<p class="mini">全库逐篇匹配署名单位 Tianjin University，排除 Tianjin University of …。社群来自全期合著网络，归属与任职单位可能不同。</p></div></div>';
  const w = Math.max(275,Math.min($('ppl-figure').clientWidth,710));
  const compact = w < 450, mid = compact ? 108 : 136, level = compact ? 233 : 306;
  const scale = w/645, sx = (w - 36)/(papers.length-1), px = i=>18+papers.indexOf(i)*sx;
  const radius = (x,y,r,fill,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
  const measure = (v)=>v.toFixed(2);
  let marks='',threads='',labels='',defs='';
  groups.forEach((c,j)=>{
    const n=T.teams[c].size, members=cohort(c), col=tone[j];
    const cx=w*[.114,.36,.633,.878][j];
    const R=scale*8.9*Math.sqrt(n);
    const pos=Array.from({length:n},(_,k)=>{
      const theta=k*Math.PI*(3-Math.sqrt(5)), rad=(R-6*scale)*Math.sqrt((k+.5)/n);
      return [cx+rad*Math.cos(theta),mid+rad*Math.sin(theta)];
    }).sort((a,b)=>b[1]-a[1]);
    defs+='<radialGradient id="ppl-orb'+j+'"><stop stop-color="'+col+'" stop-opacity=".145"/><stop offset="1" stop-color="'+col+'" stop-opacity=".02"/></radialGradient>';
    const name='C'+c+' 社群，'+n+' 人中有 '+members.length+' 位天大署名作者';
    marks+='<g role="button" tabindex="0" aria-label="'+name+'" data-ppl-c="'+c+'" style="--ppl-hue:'+col+'">'+
      radius(cx,mid,R+2,'url(#ppl-orb'+j+')','class="ppl-ring" stroke="'+col+'"')+
      textAt(cx,18,'C'+c,col,'middle',compact?14:16)+
      textAt(cx,38,members.length+' / '+n,'#d0d8f0','middle',compact?12:14);
    pos.forEach(([x,y],i)=>{
      const author=members[i];
      if(author){
        for(const pid of author[2]){
          const start=measure(y),end=px(pid);
          threads+='<path class="ppl-line" data-ppl-line="'+c+'" stroke="'+col+'" d="M'+measure(x)+' '+start+
            ' C'+measure(x)+' '+(mid+104)+' '+end+' '+(level-77)+' '+end+' '+level+'"/>';
        }
        marks+='<g data-ppl-a="'+data.indexOf(author)+'">'+radius(x,y,7*scale,col,'opacity=".14"')+
          radius(x,y,Math.max(1.9,4.7*scale),col,'stroke="#ffffffbb" stroke-width=".8"')+'</g>';
      }else marks+=radius(x,y,Math.max(1.2,3.2*scale),'#697699');
    });
    marks+='</g>';
  });
  const yearSet = [...new Set(papers.map(i=>P[i][1]))];
  yearSet.forEach((year,j)=>{
    const a=papers.filter(i=>P[i][1]===year), l=px(a[0]),r=px(a.at(-1));
    labels+='<path stroke="#b0bbe369" d="M'+(l-6)+' '+(level+13)+' h'+(r-l+12)+'"/>'+
       textAt((l+r)/2,level+32+(compact&&j%2?19:0),year,'#c8cee6','middle',compact?11:13);
  });
  for(const pid of papers){
    const c=data.find(a=>a[2].includes(pid))[0];
    const tip=P[pid][1]+' · '+P[pid][0];
    labels+='<g data-go="paper" data-id="'+pid+'" data-tip="'+esc(tip)+'" transform="translate('+px(pid)+' '+level+')">'+
      '<rect x="-9" y="-12" width="18" height="24" fill="transparent"/>'+
      '<rect class="ppl-paper" data-ppl-p="'+c+'" x="-5" y="-5" width="10" height="10" rx="2" fill="'+tone[groups.indexOf(c)]+'"/></g>';
  }
  $('ppl-figure').innerHTML=svg(w,level+(compact?57:41),'<defs>'+defs+'</defs><g fill="none">'+threads+'</g>'+marks+labels,'ppl-net');
  function focus(c){
    const authors=cohort(c), count=T.teams[c].size, hit=publications(authors), tint=tone[groups.indexOf(c)];
    $('ppl-brief').style.setProperty('--ppl-hue',tint);
    $('ppl-brief').innerHTML='<h3>C'+c+' · 天大署名作者占比</h3>'+
       '<div class="ppl-number">'+pct(authors.length,count)+'</div>'+
       '<p>社群 '+count+' 人中有 '+authors.length+' 位曾以天大署名，涉及全库 13 篇天大论文中的 '+hit.length+' 篇。</p>'+
       '<div class="ppl-names">'+authors.slice(0,3).map(([id,name,a],j)=>
         '<button data-ppl-name="'+j+'"><span>'+esc(name)+'</span><span>'+a.length+' 篇　↗</span></button>').join('')+'</div>'+
       '<div class="ppl-buttons"><button id="ppl-all" class="outline">查看 '+authors.length+' 位作者</button>'+
       '<button id="ppl-list" class="link">核对 '+hit.length+' 篇论文 ↗</button></div>';
    const chooseAuthor=([,name,items],back=false)=>showList(items,esc(name),'C'+c+' · 在本语料中以天津大学为单位署名的论文。',back);
    for(const item of $('ppl-brief').querySelectorAll('[data-ppl-name]'))item.onclick=()=>chooseAuthor(authors[+item.dataset.pplName]);
    $('ppl-list').onclick=()=>showList(hit,'C'+c+' 的天大署名论文','该社群至少一位作者在这篇论文上署名天津大学。');
    $('ppl-all').onclick=()=>{
      panel('<h2>C'+c+' 的天大署名作者</h2><p>点选作者查看以天津大学为单位署名的论文。</p>'+
        authors.map(([,name,a],i)=>'<button class="entry row" data-ppl-id="'+i+'">'+esc(name)+'<small>'+a.length+' 篇</small></button>').join(''));
      for(const e of $('inside').querySelectorAll('[data-ppl-id]'))e.onclick=()=>chooseAuthor(authors[+e.dataset.pplId],true);
    };
    for(const e of $('ppl-figure').querySelectorAll('[data-ppl-c]'))e.setAttribute('aria-pressed',String(+e.dataset.pplC===c));
    for(const e of $('ppl-figure').querySelectorAll('[data-ppl-line]'))e.classList.toggle('lit',+e.dataset.pplLine===c);
    for(const e of $('ppl-figure').querySelectorAll('[data-ppl-p]'))e.classList.toggle('lit',+e.dataset.pplP===c);
  }
  for(const e of $('ppl-figure').querySelectorAll('[data-ppl-c]')){
    e.onclick=()=>{hideTip();focus(+e.dataset.pplC)};
    e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();e.onclick()}};
    e.onpointermove=ev=>{
      const dot=ev.target.closest('[data-ppl-a]'),a=dot&&data[+dot.dataset.pplA];
      tooltip(ev,a?esc(a[1])+' · 天大署名 '+a[2].length+' 篇':e.getAttribute('aria-label'));
    };
    e.onpointerleave=hideTip;
  }
  focus(71);
}

// Compare equal-paper estimates with the original author-level diversity.
function diversityPage(){
  const rows=PEOPLE.diversity;
  const title=d=>d.year+'–'+Math.min(d.year+9,2025);
  let idx=0, cohort=0;
  $('scene').innerHTML='<div class="pane ppl-study ppl-entropy"><div>'+
    '<div class="row"><h2>统一每人论文数后，年代差距有多大？</h2>'+
    '<div class="switch"><button data-agg="0">均值</button><button data-agg="1">中位数</button></div></div>'+
    '<div class="ppl-key"><span>每人取 3 篇的期望</span><span>全期已分类论文</span></div>'+
    '<div id="ppl-range"></div><p class="mini">按作者在库首次发文年代分组，仅纳入至少 3 篇已分类论文的 850 人。横轴为标准化主题熵，越高表示研究主题越多且越均衡。</p></div>'+
    '<div class="ppl-info"><div id="ppl-delta" aria-live="polite"></div>'+
    '<p class="mini">固定篇数可减小发文量的影响，近年作者仍受观察时间较短的限制。</p>'+
    '<button class="link" id="ppl-method">查看计算方法 ↗</button></div></div>';
  function summary(){
    const gap=k=>Math.abs(rows[0][k][idx]-rows[3][k][idx]);
    const r=rows[cohort];
    $('ppl-delta').innerHTML='<h3>首末两组的'+(idx?'中位数':'均值')+'差距缩小</h3>'+
      '<div class="ppl-number">'+(idx?'&gt;99%':pct(gap('raw')-gap('matched'),gap('raw'),0))+'</div>'+
      '<p>1990–1999 与 2020–2025 两组的差距从 '+gap('raw').toFixed(4)+' 降至 '+(gap('matched')<.0001?'不足 0.0001':gap('matched').toFixed(4))+'。</p>'+
      '<div class="ppl-focus"><h3>'+title(r)+' · '+r.n+' 人</h3><p>人均 '+r.papers.toFixed(2)+' 篇已分类论文</p>'+
      '<div class="row"><span>全期</span><b>'+r.raw[idx].toFixed(4)+'</b></div>'+
      '<div class="row"><span>每人取 3 篇</span><b>'+r.matched[idx].toFixed(4)+'</b></div></div>';
    for(const e of $('ppl-range').querySelectorAll('button'))e.setAttribute('aria-pressed',String(+e.dataset.dec===cohort));
  }
  function draw(){
    for(const e of $('scene').querySelectorAll('[data-agg]')){
      e.classList.toggle('active',+e.dataset.agg===idx);
      e.setAttribute('aria-pressed',String(+e.dataset.agg===idx));
    }
    const position=v=>100*(v-.1)/.22;
    const marker=(p,kind)=>'<span class="ppl-marker '+kind+'" style="left:'+position(p)+'%">'+p.toFixed(3)+'</span>';
    $('ppl-range').innerHTML=rows.map((r,i)=>{
      const a=r.matched[idx], b=r.raw[idx], x=position(Math.min(a,b)),width=Math.abs(position(a)-position(b));
      return '<button data-dec="'+i+'"><span class="ppl-cohort">'+title(r)+'<small>'+r.n+' 人</small></span>'+
        '<span class="ppl-track"><span class="ppl-stem" style="left:'+x+'%;width:'+width+'%"></span>'+
        marker(a,'matched')+marker(b,'raw')+'</span></button>';
    }).join('')+'<div class="ppl-axis"><div></div><div>'+[.10,.15,.20,.25,.30].map(t=>
      '<span style="left:'+position(t)+'%">'+t.toFixed(2)+'</span>').join('')+'</div>';
    for(const e of $('ppl-range').querySelectorAll('button'))e.onclick=()=>{cohort=+e.dataset.dec;summary()};
    summary();
  }
  for(const e of $('scene').querySelectorAll('[data-agg]'))e.onclick=()=>{idx=+e.dataset.agg;draw()};
  $('ppl-method').onclick=()=>panel('<div class="eyebrow">Diversity</div><h2>怎样比较不同年代的作者？</h2>'+
    '<p>用全库首次署名的年份分组。先剔除未归类论文，再保留至少 3 篇已分类论文的作者。作者的主题多样性取香农熵除以 ln(33)，0 表示论文均属于一个主题，1 表示在 33 个主题间均分。</p>'+
    '<h3>每人取 3 篇</h3><p>在每位作者的论文中不放回地取 3 篇。按三个主题都相同、仅两个相同、三个各异三种情况，计算所有组合的平均标准化熵。穷举组合的权重可直接算出，无需随机模拟。</p>'+
    '<h3>按年代汇总</h3><p>分别对每位作者的全期熵和取 3 篇时的期望熵求组内均值或中位数，每位作者权重相同。差距为首末两组统计量之差的绝对值。原表的全期个人熵仅保留四位小数，接近零的差异受舍入影响。</p>'+
    '<p>来源为主工作簿署名信息、论文主题表、作者主题多样性与首次发表年统计。全期指标基于每位作者全部已分类论文。</p>');
  draw();
}
