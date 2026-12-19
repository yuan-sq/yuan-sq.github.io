// Shared coordinate system. Each series has its own explicitly labelled denominator.
function maFrame(max, count, xAxis) {
  let d='';
  for (let n=0;n<=max;n+=10) {
    const y=305-255*n/max;
    d+='<path d="M55 '+y+'H671" stroke="#b8c6fc2b" stroke-dasharray="'+(n?'3 5':'none')+'"/>'+
      textAt(44,y+5,n+'%','#acb7d4','end',14);
  }
  for(let i=0;i<count;i++)d+=xAxis(i);
  return d;
}
function maGradient(id, color) {
  return '<linearGradient id="'+id+'" x1="0" x2="0" y1="0" y2="1">'+
   '<stop offset="0" stop-color="'+color+'" stop-opacity=".96"/>'+
   '<stop offset="1" stop-color="'+color+'" stop-opacity=".16"/></linearGradient>';
}
function maStat(label,num,total,color,action) {
  return '<div class="ma-stat" style="--series:'+color+'"><div><b>'+label+'</b>'+
    '<button class="link" data-ma-list="'+action+'" '+(!num?'disabled':'')+'>查看论文</button></div>'+
    '<strong>'+pct(num,total)+'</strong><span>'+fmt(num)+' / '+fmt(total)+' 篇</span></div>';
}
function maControls(n,pick) {
  for(const el of $('scene').querySelectorAll('[data-ma-index]')) {
    el.onclick=()=>{hideTip();pick(+el.dataset.maIndex)};
    el.onpointermove=e=>tooltip(e,esc(el.dataset.tip));
    el.onpointerleave=hideTip;
  }
  const region=$('ma-chart');
  region.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const index=+region.getAttribute('aria-valuenow');
    pick(e.key==='Home'?0:e.key==='End'?n-1:Math.min(n-1,Math.max(0,index+(e.key==='ArrowRight'?1:-1))));
  };
}
function maReadout(i,txt,caption,body) {
  const chart=$('ma-chart');
  chart.setAttribute('aria-valuenow',i);
  chart.setAttribute('aria-valuetext',txt);
  if(chart.scrollWidth>chart.clientWidth){
    const x=(i+.5)*chart.scrollWidth/(+chart.getAttribute('aria-valuemax')+1);
    if(x<chart.scrollLeft+22 || x>chart.scrollLeft+chart.clientWidth-22)chart.scrollLeft=x-chart.clientWidth/2;
  }
  $('ma-detail').innerHTML='<h3>'+caption+'</h3>'+body;
}

function macroPage(){
  const rows=MACRO.time, series=['#8ce9ef','#ffb19f'];
  const X=i=>55+i*616/35, Y=(v,n)=>305-510*v/n;
  let d='<defs>'+maGradient('ma-many',series[0])+maGradient('ma-one',series[1])+'</defs>';
  d+=maFrame(50,36,i=>i%5?'':textAt(X(i),332,rows[i][0],'#acb7d4','middle',14));
  const cut=X(14);
  d+='<path d="M'+cut+' 37V305" stroke="#d3c2ff7a" stroke-dasharray="4 4"/>'+
    textAt(cut,22,'2004 年起持续领先','#d4caff','middle',15);
  for(const [k,c,id] of [[2,series[1],'ma-one'],[3,series[0],'ma-many']]){
    const pts=rows.map((r,i)=>[X(i),Y(r[k],r[1])]);
    const line='M'+pts.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join('L');
    d+='<path d="'+line+'L671 305H55Z" fill="url(#'+id+')" opacity=".33"/>'+
      '<path d="'+line+'" fill="none" stroke="'+c+'" stroke-width="2.6" stroke-linejoin="round"/>'+
      pts.map(([x,y])=>'<circle r="3.2" cx="'+x+'" cy="'+y+'" fill="'+c+'" stroke="#1a203a" stroke-width="1.2"/>').join('');
  }
  d+='<g id="ma-ring" pointer-events="none"></g>'+rows.map(([y,n,one,six],j)=>
    '<rect x="'+(X(j)-8.8)+'" y="39" width="17.6" height="302" fill="transparent" data-ma-index="'+j+'" data-tip="'+
    y+' 年 · 六人及以上 '+six+' 篇 · 独著 '+one+' 篇 · 共 '+n+' 篇"/>').join('');
  $('scene').innerHTML='<div class="pane ma-panel"><div class="ma-main">'+
    '<h2>六人及以上合著何时超过独著？</h2>'+
    '<div class="ma-keys"><span>六人及以上</span><span>独著</span></div>'+
    '<div class="ma-plot" id="ma-chart" tabindex="0" role="slider" aria-label="论文发表年" aria-valuemin="0" aria-valuemax="35">'+svg(706,350,d)+'</div>'+
    '<p class="mini">2004 年，两类论文只差 1 篇（18 对 17）。此后每年，六人及以上合著都更多。</p></div>'+
    '<div class="ma-side"><div id="ma-detail" aria-live="polite"></div>'+
    '<p class="mini">点选年份查看论文。分母为当年全部论文，含 2003 年 1 篇缺少署名的记录。</p></div></div>';
  function pick(i){
    const [y,n,one,six]=rows[i];
    $('ma-ring').innerHTML='<path d="M'+X(i)+' 45V305" stroke="#ffffffc0"/>'+
      [six,one].map((a,j)=>'<circle fill="'+series[j]+'" opacity=".22" cx="'+X(i)+'" cy="'+Y(a,n)+'" r="12"/>'+
      '<circle fill="'+series[j]+'" stroke="#fff" stroke-width="1.4" cx="'+X(i)+'" cy="'+Y(a,n)+'" r="5"/>').join('');
    maReadout(i,String(y),y+' 年　共 '+n+' 篇',maStat('六人及以上',six,n,series[0],0)+maStat('独著',one,n,series[1],1));
    for(const b of $('ma-detail').querySelectorAll('[data-ma-list]'))b.onclick=()=>{
      const single=+b.dataset.maList===1;
      const list=ids.filter(p=>P[p][1]===y&&(single?T.byline[p].length===1:T.byline[p].length>=6));
      showList(list,y+' 年 · '+(single?'独著':'六人及以上合著'),'全部论文中占 '+pct(list.length,n)+'，按作者署名数统计。');
    };
  }
  maControls(rows.length,pick);
  pick(rows.length-1);
}

function awardPage(){
  const {awards,deciles}=MACRO, series=['#8ce9ef','#ffb19f'];
  const X=i=>55+i*61.6,Y=v=>305-v*850;
  const label=i=>10*i+'–'+10*(i+1);
  const all=ids.filter(i=>deciles[i]>=0);
  let skip=false,current=9;
  $('scene').innerHTML='<div class="pane ma-panel"><div class="ma-main">'+
    '<h2>获奖论文在同年被引排名中有多靠前？</h2>'+
    '<div class="ma-top"><div class="ma-keys"><span>有奖项标记</span><span>无奖项标记</span></div>'+
    '<div class="switch"><button id="ma-all">全部奖项</button><button id="ma-skip">剔除回溯奖</button></div></div>'+
    '<div class="ma-plot" id="ma-chart" tabindex="0" role="slider" aria-label="同年被引百分位区间" aria-valuemin="0" aria-valuemax="9"></div>'+
    '<p class="mini" id="ma-note"></p></div><div class="ma-side"><div id="ma-detail" aria-live="polite"></div>'+
    '<p class="mini">按组内有效论文数计算，排除 1 篇无百分位记录。TT 属于回溯授奖，剔除时连同双奖论文一起去掉。差异不能解释为获奖效应。</p></div></div>';
  function update(){
    const groups=[all.filter(i=>awards[i]&&(!skip||!awards[i].split(';').includes('TT'))),
      all.filter(i=>!awards[i])];
    const bins=groups.map(group=>Array.from({length:10},(_,q)=>group.filter(i=>deciles[i]===q)));
    const flags=[$('ma-all'),$('ma-skip')];
    flags.forEach((b,i)=>{b.classList.toggle('active',!!i===skip);b.setAttribute('aria-pressed',String(!!i===skip))});
    let d='<defs>'+maGradient('ma-award',series[0])+maGradient('ma-control',series[1])+'</defs>';
    d+=maFrame(30,11,i=>textAt(X(i),329,10*i,'#acb7d4','middle',14));
    d+=textAt(363,358,'同年被引百分位　·　越靠右，排名越高','#b3bcd5','middle',14);
    d+='<rect width="58" height="285" rx="8" y="20" fill="#ada2ff14" stroke="#c3b8ff70" id="ma-band"/>';
    for(let q=0;q<10;q++){
      groups.forEach((group,j)=>{
        const rate=bins[j][q].length/group.length, x=X(q)+10+j*23, y=Y(rate);
        d+='<rect x="'+x+'" y="'+y+'" width="18" height="'+(305-y)+'" rx="3" fill="url(#'+(j?'ma-control':'ma-award')+')"/>';
        if(q===9)d+=textAt(x+9,y-10,pct(rate,1),series[j],'middle',14);
      });
      d+='<rect fill="transparent" x="'+X(q)+'" width="61.6" y="20" height="306" data-ma-index="'+q+'" data-tip="'+label(q)+' · 有奖 '+pct(bins[0][q].length,groups[0].length)+' · 无奖标记 '+pct(bins[1][q].length,groups[1].length)+'"/>';
    }
    $('ma-chart').innerHTML=svg(706,370,d);
    const ratio=j=>pct(bins[j][9].length,groups[j].length);
    $('ma-note').textContent='1990–2025 年，'+(skip?'剔除 40 篇含 TT 的论文后，':'')+'同年被引百分位达到 90 的论文占获奖组 '+ratio(0)+'，占无奖项标记组 '+ratio(1)+'。';
    function pick(q){
      current=q;
      $('ma-band').setAttribute('x',X(q)+1.8);
      maReadout(q,label(q),'百分位 '+label(q),
        maStat('有奖项标记',bins[0][q].length,groups[0].length,series[0],0)+
        maStat('无奖项标记',bins[1][q].length,groups[1].length,series[1],1));
      for(const b of $('ma-detail').querySelectorAll('[data-ma-list]'))b.onclick=()=>{
        const j=+b.dataset.maList;
        showList(bins[j][q],j?'无奖项标记':'有奖项标记'+(skip?' · 已剔除 TT':''),
          '同年被引百分位 '+label(q)+'，包含下界'+(q===9?'和上界。':'，不含上界。'));
      };
    }
    maControls(10,pick);pick(current);
  }
  $('ma-all').onclick=()=>{skip=false;update()};
  $('ma-skip').onclick=()=>{skip=true;update()};
  update();
}
