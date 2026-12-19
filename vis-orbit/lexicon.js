// Retain these local lens choices when moving among chapters. Period and topic
// restrictions from other chapters do not apply to precomputed full-corpus pairs.
const lexLens={word:'visual analytics',mode:'count',topic:7,min:4};
function wordNeighbors(word,mode) {
  const {terms,pairs}=LEXICON;
  return pairs.filter(([a,b])=>word===a||word===b).map(([a,b,n])=>{
    const label=word===a?b:a;
    return {label,n,total:terms[label],fraction:n/terms[label]};
  }).sort((a,b)=>(mode==='ratio'?b.fraction-a.fraction:0)||b.n-a.n||a.label.localeCompare(b.label));
}
function wordOrbit(word,links) {
  // Mirror two half-rings so labels face outward, independent of word length.
  const pos=links.map((link,i)=>{
    const side=i%2?1:-1;
    const count=side<0?Math.ceil(links.length/2):Math.floor(links.length/2);
    const angle=count<=1?0:((i>>1)/(count-1)-.5)*(count===2?1.1:2.15);
    return {x:350+side*151*Math.cos(angle),y:219+172*Math.sin(angle),
            hue:['#78e5fb','#ffb498','#c6a8ff','#94a9ff'][i%4],side,...link};
  });
  const defs=[],paths=[],nodes=[];
  pos.forEach(({x,y,hue,side,label,n,total},i)=>{
    const w=Math.sqrt(n)*1.04;
    const d='M350 219 Q'+((x+350)/2-(y-219)*.21)+' '+((y+219)/2+(x-350)*.21)+' '+x+' '+y;
    defs.push('<linearGradient id="lexPath'+i+'" gradientUnits="userSpaceOnUse" x1="350" y1="219" x2="'+x+'" y2="'+y+'"><stop stop-color="#9d8dff"/><stop offset="1" stop-color="'+hue+'"/></linearGradient>');
    paths.push('<g stroke="url(#lexPath'+i+')"><path d="'+d+'" stroke-width="'+w*3+'" opacity=".12"/><path d="'+d+'" stroke-width="'+w+'" opacity=".78"/><path d="'+d+'" stroke="#fff" stroke-width="1.1" stroke-dasharray=".8 9" opacity=".84"/></g>');
    const size=(25+Math.sqrt(total)*1.15);
    nodes.push('<button class="lx-node '+(side===1?'lx-east':'lx-west')+'" style="--lx:'+hue+';left:'+x/7+'%;top:'+y/4.38+'%;--lx-size:'+size+'px" data-lx="'+i+'" aria-label="'+esc(label)+'，共现 '+n+' 篇，设为中心词"><i>'+n+'</i><span>'+esc(label)+'</span></button>');
  });
  // The faint arcs are actual co-occurrences between visible peripheral terms.
  const chords=LEXICON.pairs.map(([a,b,n])=>{
    const u=pos.find(p=>p.label===a),v=pos.find(p=>p.label===b);
    if(!u||!v)return '';
    const cx=u.side===v.side?350+u.side*245:(u.x+v.x)/2;
    const cy=u.side===v.side?(u.y+v.y)/2:((u.y+v.y)>438?428:10);
    return '<path d="M'+u.x+' '+u.y+' Q'+cx+' '+cy+' '+v.x+' '+v.y+'" stroke="#a9b8ff" stroke-opacity=".33" stroke-width="'+.55*Math.sqrt(n)+'" stroke-dasharray="4 5"/>';
  });
  const orbit='<ellipse cx="350" cy="219" rx="151" ry="172" stroke="#b7bfff24"/><ellipse cx="350" cy="219" rx="160" ry="182" stroke="#b7bfff50" stroke-dasharray="1 9"/>';
  return '<div class="lx-orbit"><svg class="chart" aria-hidden="true" viewBox="0 0 700 438" preserveAspectRatio="none" fill="none"><defs>'+defs.join('')+'</defs>'+orbit+chords.join('')+paths.join('')+'</svg>'+
    '<div class="lx-core"><b>'+esc(word)+'</b><small>'+LEXICON.terms[word]+' 篇</small></div>'+nodes.join('')+'</div>';
}
function wordsPage(){
  const {terms,tagged}=LEXICON;
  const labels=Object.keys(terms).sort((a,b)=>terms[b]-terms[a]||a.localeCompare(b));
  $('scene').innerHTML='<section class="pane lx-pane"><div class="lx-head"><select id="lx-word" aria-label="中心关键词">'+options(labels,lexLens.word,w=>w+' · '+terms[w]+' 篇')+'</select>'+
    '<div class="switch"><button data-lx-mode="count">按共现篇数</button><button data-lx-mode="ratio">按条件占比</button></div></div>'+
    '<div class="lx-layout"><div id="lx-network"></div><aside id="lx-compare"></aside></div>'+
    '<p class="mini">全库有 '+fmt(tagged)+' 篇论文提供了关键词。入图的每个词至少出现 10 篇，两词至少共同出现 5 篇。节点数字和实线粗细表示与中心词共现的篇数，虚线连接彼此共现的邻词。</p></section>';
  function update(){
    const {word,mode}=lexLens;
    const all=wordNeighbors(word,mode), links=all.slice(0,8);
    $('lx-word').value=word;
    document.querySelectorAll('[data-lx-mode]').forEach(b=>{
      const on=b.dataset.lxMode===mode;
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
      b.onclick=()=>{lexLens.mode=b.dataset.lxMode;update()};
    });
    $('lx-network').innerHTML=wordOrbit(word,links);
    const comparison=links.slice(0,2);
    const [a,b]=comparison;
    const headline=b&&a.n>b.n&&a.fraction<b.fraction?'共现篇数多，占比却更低':
      b&&a.n<b.n&&a.fraction>b.fraction?'占比更高，共现篇数却更少':'哪些论文同时使用这两个词？';
    const compare=items=>{
      $('lx-compare').innerHTML='<small>1990–2025　·　'+(all.length>8?'显示前 8 个，共 '+all.length+' 个邻词':all.length+' 个邻词')+'</small><h3>'+headline+'</h3>'+
        '<p>含下列关键词的论文中，有多少也标注了 <b>'+esc(word)+'</b>？</p>'+
        items.map((e,i)=>'<div class="lx-rate" style="--lx:'+(i?'#ffb498':'#78e5fb')+'"><b>'+esc(e.label)+'</b><div><strong>'+pct(e.n,e.total)+'</strong><small>'+e.n+' / '+e.total+' 篇</small></div><i><em style="width:'+100*e.fraction+'%"></em></i></div>').join('')+
        '<p class="mini">点击外围词切换中心。占比的分母为使用该外围词的论文数。</p>';
    };
    compare(comparison);
    $('lx-network').querySelectorAll('[data-lx]').forEach(b=>{
      const e=links[+b.dataset.lx];
      b.onclick=()=>{lexLens.word=e.label;update()};
      b.onpointermove=ev=>tooltip(ev,'<small>'+esc(e.label)+'</small>共现 '+e.n+' 篇 · '+pct(e.n,e.total));
      b.onpointerleave=hideTip;b.addEventListener('click',hideTip);
    });
  }
  $('lx-word').onchange=e=>{lexLens.word=e.target.value;update()};
  update();
}

function driftSeries(t,minimum){
  return LEXICON.drift[t].filter(([y,d,a,b])=>Math.min(a,b)>=minimum);
}
function driftChart(points){
  const W=950,H=274,axis=245,left=53,right=925;
  const X=y=>left+(y-1990)*(right-left)/35,Y=d=>axis-d*950;
  const peak=points.reduce((a,b)=>a[1]>=b[1]?a:b);
  const avg=points.reduce((a,b)=>a+b[1],0)/points.length;
  const grid=[0,.05,.1,.15,.2].map(d=>'<path d="M'+left+' '+Y(d)+' H'+right+'" stroke="#b9bdff26" stroke-dasharray="'+(d===0?'0':'3 5')+'"/>'+textAt(40,Y(d)+5,d.toFixed(2),'#a9b4ce','end',14)).join('');
  const ticks=yrs.filter(y=>y%5===0).map(y=>textAt(X(y),269,y,'#a9b4ce','middle',14)).join('');
  const segments=[];
  points.forEach(([y,d])=>{
    const prev=segments.at(-1);
    if(!prev||prev.at(-1)[0]!==y-1)segments.push([]);
    segments.at(-1).push([y,d]);
  });
  const shapes=segments.map(group=>{
    const x1=X(group[0][0]),x2=X(group.at(-1)[0]);
    const path=group.map(([y,d],j)=>(j?'L':'M')+X(y)+' '+Y(d)).join(' ');
    return '<path d="'+path+' L'+x2+' '+axis+' H'+x1+' Z" fill="url(#lxFill)"/><path d="'+path+'" fill="none" stroke="url(#lxLine)" stroke-width="2.6"/>';
  }).join('');
  const marks=points.map(([y,d,a,b])=>{
    const x=X(y),v=Y(d),max=y===peak[0],c=max?'#ffb498':'#a8e6ff';
    const label=(y-1)+'–'+y+' · '+d.toFixed(5)+' · '+a+' 篇与 '+b+' 篇';
    return '<g class="lx-dot" role="button" tabindex="0" aria-label="'+label+'，查看论文" data-pair="'+y+'" data-value="'+label+'">'+
      '<circle cx="'+x+'" cy="'+v+'" r="'+(max?15:9)+'" fill="'+c+'" opacity=".12"/>'+
      '<circle cx="'+x+'" cy="'+v+'" r="'+(max?6.5:4.6)+'" fill="'+c+'" stroke="#14182e" stroke-width="1.6"/>'+
      '<circle cx="'+x+'" cy="'+v+'" r="12" fill="transparent"/>'+
      (max?textAt(x+(y>2022?-10:y<1994?10:0),v-18,(y-1)+'–'+y+'   '+d.toFixed(5),c,y>2022?'end':y<1994?'start':'middle',15):'')+'</g>';
  }).join('');
  const defs='<defs><linearGradient id="lxFill" x2="0" y2="1"><stop stop-color="#7edefb" stop-opacity=".41"/><stop offset=".85" stop-color="#7161f8" stop-opacity=".09"/><stop offset="1" stop-color="#5648df" stop-opacity=".01"/></linearGradient><linearGradient id="lxLine"><stop stop-color="#9a80fb"/><stop offset="1" stop-color="#78e5fb"/></linearGradient></defs>';
  const reference='<path d="M'+left+' '+Y(avg)+' H'+right+'" stroke="#dfb5ff" stroke-dasharray="7 5" opacity=".8"/>';
  return svg(W,H,defs+grid+ticks+shapes+reference+marks,'lx-annual');
}
function driftPage(){
  const topics=Object.keys(LEXICON.drift).map(Number).sort((a,b)=>LEXICON.drift[b].length-LEXICON.drift[a].length);
  $('scene').innerHTML='<section class="pane lx-pane"><div class="lx-head"><select id="lx-drift" aria-label="漂移主题">'+options(topics,lexLens.topic,topicName)+'</select>'+
    '<div class="switch"><button data-minimum="4">每年 ≥ 4 篇</button><button data-minimum="8">每年 ≥ 8 篇</button></div></div>'+
    '<div id="lx-time"></div><p class="mini">纵轴为 1 减去相邻两年论文语义中心的余弦相似度，越高代表变化越大。横轴取后一年的年份，缺口表示样本不足。点击圆点查看两年论文。</p></section>';
  function update(){
    const {topic:t,min}=lexLens,all=driftSeries(t,4),large=driftSeries(t,8),pts=min===8?large:all;
    document.querySelectorAll('[data-minimum]').forEach(b=>{
      const k=+b.dataset.minimum;
      b.classList.toggle('active',k===min);b.setAttribute('aria-pressed',String(k===min));
      b.disabled=k===8&&!large.length;
      b.onclick=()=>{lexLens.min=k;update()};
    });
    const max=rows=>rows.reduce((a,b)=>a[1]>=b[1]?a:b);
    const [year,d,a,b]=max(pts);
    const average=pts.reduce((s,row)=>s+row[1],0)/pts.length;
    let contrast='每年提高至 8 篇后，没有满足条件的相邻年份。';
    if(large.length){
      const [oy,od]=max(min===8?all:large);
      contrast=oy===year?'两种样本门槛下，峰值都出现在 '+(year-1)+'–'+year+' 年。':
        (min===8?'降至每年 4 篇，':'提高至每年 8 篇，')+'峰值变为 '+(oy-1)+'–'+oy+' 年的 '+od.toFixed(5)+'。';
    }
    $('lx-time').innerHTML='<div class="lx-observation"><div><strong>'+d.toFixed(5)+'</strong><span>'+(year-1)+'–'+year+' 年漂移峰值</span></div>'+
      '<p>这两年分别有 <b>'+a+'</b> 和 <b>'+b+'</b> 篇论文。'+contrast+'</p></div>'+
      '<div class="chartScroll">'+driftChart(pts)+'</div><div class="lx-baseline"><span>'+pts.length+' 对相邻年份</span><span>平均漂移 '+average.toFixed(5)+'</span></div>';
    $('lx-time').querySelectorAll('[data-pair]').forEach(dot=>{
      const y=+dot.dataset.pair;
      dot.onpointermove=e=>tooltip(e,esc(dot.dataset.value));dot.onpointerleave=hideTip;
      dot.onclick=()=>showList(ids.filter(i=>P[i][2]===t&&[y-1,y].includes(P[i][1])),topicName(t),dot.dataset.value);
      dot.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();dot.onclick()}};
    });
  }
  $('lx-drift').onchange=e=>{
    lexLens.topic=+e.target.value;
    if(!driftSeries(lexLens.topic,lexLens.min).length)lexLens.min=4;
    update();
  };
  update();
}
