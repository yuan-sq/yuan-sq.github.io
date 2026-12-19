/* CV topic trends. Exact counts from 14 annual series, and published four-year
   mean shares for all 58 topics. No annual samples are inferred from means. */
(() => {
  'use strict';
  const short = {17:'视频动作',35:'视觉语言',56:'3D / NeRF',57:'点云检测',16:'图像复原',
    24:'人体姿态',20:'扩散模型',21:'人脸识别',10:'域适应',8:'目标跟踪',
    50:'语义分割',54:'相机标定',42:'3D 高斯',7:'视频生成'};
  const pct = bp => (bp/100).toFixed(2)+'%';
  const signed = bp => (bp>0?'+':bp<0?'−':'') + (Math.abs(bp)/100).toFixed(2);
  const fmt = n => n.toLocaleString('en-US');
  const svg = (box,body,caption,cls='') =>
    '<svg class="chart cvh-svg '+cls+'" viewBox="0 0 '+box+'" role="img" aria-label="'+caption+'">'+body+'</svg>';
  const poly = (points, first='M') => {
    let s = first + points[0];
    for (let i=1;i<points.length;i++) {
      const [x,y]=points[i], [u,v]=points[i-1], dx=(x-u)*.38;
      s+='C'+(u+dx)+','+v+' '+(x-dx)+','+y+' '+x+','+y;
    }
    return s;
  };
  const sum = xs=>xs.reduce((x,y)=>x+y,0);
  const clamp = (x,min,max) => Math.min(max,Math.max(min,x));
  const color = t=>window.cvColor ? window.cvColor(t) : cvColor(t);
  const switcher = (items,selected,key) => '<div class="switch cvh-switch">'+
    items.map(([keyValue,label])=>'<button type="button" data-'+key+'="'+keyValue+'" class="'+(selected===keyValue?'active':'')+'" aria-pressed="'+(selected===keyValue)+'">'+label+'</button>').join('')+'</div>';

  window.cvTrend = function () {
    const scene=document.getElementById('scene');
    const CV=window.CV, totals=CV.annual.papers, years=CV.annual.years;
    const annual=new Map(CV.series.map(d=>[d.topic,d.counts]));
    const topics=CV.topics.map(t=>{
      const a=Math.round(t.mean_share_2013_2016*10000), b=Math.round(t.mean_share_2022_2025*10000);
      return {id:t.topic,name:t.topic_name,n:t.total_papers,a,b,delta:b-a,
        peak:t.peak_year_3y_smooth,counts:annual.get(t.topic)};
    });
    const lookup = new Map(topics.map(t=>[t.id,t]));
    const max=12, pageSize=8;
    let current=lookup.get(CV.topic)||lookup.get(35);
    let view=current.counts?'annual':'pairs', metric='share', order='move', page=0;
    let cursor=clamp((CV.year||2025)-2013,0,max);
    const rank=()=>[...topics].sort((u,v)=>order==='move'?
      Math.abs(v.delta)-Math.abs(u.delta)||v.delta-u.delta : v.n-u.n);
    function locate() { page=Math.floor(rank().indexOf(current)/pageSize); }
    locate();
    function activate(t,idx=cursor,focus=''){
      current=t;
      cursor=clamp(idx,0,max);
      cvPick({topic:t.id,year:years[cursor]});
      locate();
      render(focus);
    }
    function river(){
      const wanted=[17,35,56,57,16,24,20];
      if(!wanted.includes(current.id)) wanted[5]=current.id;
      const rows=wanted.map(id=>lookup.get(id));
      const values=rows.map(t=>t.counts.map((n,i)=>metric==='share'?n/totals[i]:n));
      const sums=years.map((_,i)=>sum(values.map(v=>v[i])));
      const k=287/Math.max(...sums), x=i=>26+56*i;
      const top=sums.map(n=>178-k*n/2), centers=[];
      let defs='', paths='';
      for (const [j,t] of rows.entries()){
        const c=color(t.id), h=values[j].map(n=>k*n), base=[...top];
        base.forEach((y,i)=>{top[i]=y+h[i];});
        const line=r=>base.map((v,i)=>[x(i),+(v+r*h[i]).toFixed(2)]);
        const path=poly(line(0))+poly(line(1).reverse(),'L')+'Z';
        const selected=t===current;
        if(selected)centers.push(...base.map((v,i)=>v+.5*h[i]));
        defs+='<linearGradient id="cvh-g'+j+'" x1="0" x2="1" y1="0" y2=".15">'+
          '<stop stop-color="'+c+'" stop-opacity=".68"/><stop offset=".45" stop-color="'+c+'" stop-opacity=".95"/>'+
          '<stop offset="1" stop-color="'+c+'" stop-opacity=".76"/></linearGradient>';
        paths+='<g class="cvh-ribbon '+(selected?'cvh-chosen':'')+'" data-band="'+t.id+'">'+
          '<path d="'+path+'" fill="url(#cvh-g'+j+')" stroke="'+c+'" stroke-width=".7"/>'+
          [0.19,0.39,0.56,0.8].map((r,i)=>'<path d="'+poly(line(r))+'" fill="none" stroke="'+(i%2?'#effcff':'#0b1538')+'" opacity=".17" stroke-width=".8"/>').join('')+
          '<path d="'+poly(line(0))+'" fill="none" stroke="#fff" opacity="'+(selected ? .82 : .34)+'" stroke-width="1.2"/></g>';
      }
      const grid=years.map((y,i)=>'<path d="M'+x(i)+' 24V338" stroke="#d4e7ff21" stroke-dasharray="2 5"/>'+
        '<text x="'+x(i)+'" y="360" font-size="14" text-anchor="middle" fill="#acbcd7" class="cvh-tick '+(i%2?'cvh-alt':'')+'" data-tick="'+i+'">'+y+'</text>').join('');
      const guide='<g class="cvh-guide" pointer-events="none" data-centers="'+centers.join(',')+'"><path d="M0 24V338" stroke="#f3f9ff" stroke-opacity=".66" stroke-width="1.2" stroke-dasharray="3 4"/>'+
        '<g class="cvh-indicator"><circle r="11" fill="#e6fbff42"/><circle r="5" fill="#fff" stroke="#1b2545" stroke-width="1.8"/></g></g>';
      return '<div class="cvh-legend">'+rows.map(t=>'<button data-select="'+t.id+'" aria-pressed="'+(t===current)+'" style="--cvh-c:'+color(t.id)+'" title="'+t.name+'"><i></i>'+short[t.id]+'</button>').join('')+'</div>'+
        '<div class="cvh-stage">'+svg('724 376','<defs>'+defs+'</defs>'+grid+paths+guide,
          '2013 至 2025 年的七个主题，带宽按年度'+(metric==='share'?'份额':'篇数')+'绘制','cvh-river')+'</div>'+
        '<div class="cvh-control"><label for="cvh-time">锁定年份</label><input id="cvh-time" type="range" min="2013" max="2025" value="'+years[cursor]+'"><output for="cvh-time">'+years[cursor]+'</output></div>'+
        '<p class="mini cvh-note">点击色带选主题，移动指针读数。带宽表示'+(metric==='share'?'占当年全部论文的比例':'年度论文篇数')+'，展示 14 条年度序列中的 7 条。</p>';
    }
    function comparison(){
      const subjects=rank().slice(page*pageSize,(page+1)*pageSize);
      const pages=Math.ceil(topics.length/pageSize);
      return '<div class="cvh-explain"><span><i></i>2013–2016</span><span><i></i>2022–2025</span><span>年均份额</span></div>'+
        '<div class="cvh-list">'+subjects.map(t=>{
          const p=t.a/9,q=t.b/9, c=t.delta>=0?'var(--mint)':'var(--rose)';
          return '<button class="cvh-line" data-select="'+t.id+'" aria-pressed="'+(t===current)+'" style="--cvh-c:'+c+'" aria-label="'+t.name+'，'+pct(t.a)+' 到 '+pct(t.b)+'">'+
            '<span title="'+t.name+'">'+t.name+'</span><span class="cvh-track"><i style="left:'+Math.min(p,q)+'%;width:'+Math.abs(p-q)+'%"></i>'+
            '<b style="left:'+p+'%"></b><b style="left:'+q+'%"></b></span><span>'+signed(t.delta)+'<small> pt</small></span></button>';
        }).join('')+'</div>'+
        '<div class="cvh-pages"><span>统一刻度 0–9% · 差值为百分点</span>'+
        '<div><button data-skip="-1" aria-label="前一组" '+(!page?'disabled':'')+'>‹</button>'+(page+1)+' / '+pages+
        '<button data-skip="1" aria-label="后一组" '+(page===pages-1?'disabled':'')+'>›</button></div></div>';
    }
    function sidePlot(t,i){
      const values=t.counts.map((n,j)=>metric==='share'?n/totals[j]:n);
      const high=Math.max(...values), c=color(t.id);
      const pts=values.map((v,j)=>[7+j*23,76-(65*v/high)]);
      const path=poly(pts);
      const graph='<defs><linearGradient id="cvh-area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".45"/><stop offset="1" stop-color="'+c+'" stop-opacity=".015"/></linearGradient></defs>'+
        '<path d="M7 76H283" stroke="#ffffff30"/><path d="'+path+' V76 H7Z" fill="url(#cvh-area)"/>'+
        '<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="2.3"/>'+
        pts.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(j===i?4.6:2.2)+'" fill="'+(j===i?'#fff':c)+'" stroke="'+c+'"/>').join('')+
        '<text x="7" y="94" fill="#b4bfd7" font-size="11.5">2013</text><text x="283" y="94" text-anchor="end" fill="#b4bfd7" font-size="11.5">2025</text>';
      return svg('290 98',graph,t.name+'历年'+(metric==='share'?'份额':'篇数')+'变化','cvh-spark');
    }
    function details(i){
      const t=current,delta=t.delta;
      const summary='<div class="cvh-stat"><div class="cvh-label">首末四年 · 年均份额</div>'+
        '<div class="cvh-change" style="color:'+(delta>=0?'var(--mint)':'var(--rose)')+'">'+signed(delta)+' <small>个百分点</small></div>'+
        [t.a,t.b].map((n,j)=>'<div class="cvh-compare"><span>'+(j?'2022–25':'2013–16')+'</span><span><b style="width:'+(n/9)+'%"></b></span><strong>'+pct(n)+'</strong></div>').join('')+'</div>';
      const annualRank = t.counts ? 1 + [...annual.values()].filter(v=>v[i]>t.counts[i]).length : null;
      const primary=view==='annual'?
        '<div class="cvh-read"><div class="cvh-label">'+years[i]+' 年 · '+fmt(t.counts[i])+' / '+fmt(totals[i])+' 篇</div>'+
        '<div class="cvh-value">'+(metric==='share'?pct(t.counts[i]/totals[i]*10000):fmt(t.counts[i])+' <small>篇</small>')+'</div><p class="cvh-fact">当年 14 个可查主题中排名第 '+annualRank+'</p></div>'+sidePlot(t,i):
        '<div class="cvh-read"><div class="cvh-label">全期累计 · 2013–2025</div><div class="cvh-value">'+fmt(t.n)+' <small>篇</small></div>'+
        '<p class="mini">三年平滑后的份额峰值出现在 '+t.peak+' 年。</p></div>';
      return primary+summary;
    }
    function inspect(i){
      const g=scene.querySelector('.cvh-guide');
      if(!g) return;
      g.setAttribute('transform','translate('+(26+56*i)+' 0)');
      g.querySelector('.cvh-indicator').setAttribute('transform','translate(0 '+g.dataset.centers.split(',')[i]+')');
      scene.querySelectorAll('[data-tick]').forEach(n=>n.classList.toggle('cvh-now',Number(n.dataset.tick)===i));
      scene.querySelector('.cvh-details').innerHTML=details(i);
    }
    function render(focus=''){
      const annualMode=view==='annual';
      const options=topics.filter(t=>!annualMode||t.counts).map(t=>'<option value="'+t.id+'" '+(current===t?'selected':'')+'>'+t.name+'</option>').join('');
      scene.innerHTML='<section class="cvh-root"><div class="pane cvh-panel"><div class="cvh-toolbar">'+
        switcher([['annual','年度主题流'],['pairs','58 个主题对照']],view,'view')+
        (annualMode?switcher([['share','占比'],['count','篇数']],metric,'metric'):
          switcher([['move','变化幅度'],['size','总篇数']],order,'order'))+'</div>'+
        (annualMode?river():comparison())+'</div>'+
        '<aside class="pane cvh-side" style="--cvh-c:'+color(current.id)+'"><label class="cvh-label" for="cvh-topic">主题细读 · '+(annualMode?'14':'58')+' 个可选</label>'+
        '<select id="cvh-topic" aria-label="选择主题">'+options+'</select>'+
        '<div class="cvh-details">'+details(cursor)+'</div>'+
        '<div class="cvh-actions">'+(annualMode?'<span>全期 '+fmt(current.n)+' 篇</span>':current.counts?'<button class="link" data-view="annual">查看逐年变化</button>':'<span>仅有分期统计</span>')+
        '<button class="link" data-map>定位语义图 ↗</button></div></aside></section>'+
        '<p class="mini cvh-source">年度占比以当年全部论文为分母。分期对照取各年占比的算术平均。7,654 篇的年份由文件顺序推断，2025 年可能收录不全。</p>';
      const box=scene.querySelector('.cvh-root');
      const select=box.querySelector('#cvh-topic');
      select.onchange=()=>activate(lookup.get(Number(select.value)),cursor,'#cvh-topic');
      box.onclick=e=>{
        const button=e.target.closest('button');
        if(!button)return;
        const d=button.dataset;
        if('map' in d){cvPick({topic:current.id,year:years[cursor]});cvGo('semantic');return;}
        if('select' in d){activate(lookup.get(Number(d.select)),cursor,'[data-select="'+d.select+'"]');return;}
        if(d.skip){
          page+=Number(d.skip);
          activate(rank()[page*pageSize],cursor,'[data-skip="'+d.skip+'"]');
          return;
        }
        if(d.view){
          view=d.view;
          if(view==='annual'&&!current.counts){
            current=lookup.get(35);
            cvPick({topic:current.id,year:years[cursor]});
          }
          locate();
        }
        if(d.metric)metric=d.metric;
        if(d.order){order=d.order;locate();}
        const key=Object.keys(d)[0];
        render('[data-'+key+'="'+d[key]+'"]');
      };
      if(annualMode){
        const chart=box.querySelector('.cvh-river'), slider=box.querySelector('#cvh-time');
        const getIdx=e=>{const r=chart.getBoundingClientRect();return clamp(Math.round(((e.clientX-r.left)*724/r.width-26)/56),0,max);};
        let prev=cursor;
        chart.onpointermove=e=>{const idx=getIdx(e);if(idx!==prev){prev=idx;inspect(idx);}};
        chart.onpointerleave=()=>{prev=cursor;inspect(cursor);};
        chart.onclick=e=>{
          const band=e.target.closest('[data-band]');
          activate(band?lookup.get(Number(band.dataset.band)):current,getIdx(e));
        };
        slider.oninput=()=>{
          cursor=prev=Number(slider.value)-2013;
          box.querySelector('output').textContent=slider.value;
          inspect(cursor);
          cvPick({topic:current.id,year:years[cursor]});
        };
        inspect(cursor);
      }
      if(focus)box.querySelector(focus)?.focus({preventScroll:true});
    }
    render();
  };
})();
