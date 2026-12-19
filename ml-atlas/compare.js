// Compare title matches using each conference-year's own denominator.
(() => {
  'use strict';
  const ML = window.ML = window.ML || {};
  const views = ML.views = ML.views || {};
  const hues = {acl:'#ffb371',icml:'#5bedc3', iclr:'#ff9ac6', neurips:'#82ceff'};
  const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
  const fixed = n => n === 0 ? '0' : n < .01 ? n.toFixed(3) : n.toFixed(2);
  const pct = n => fixed(n)+'%';
  const yearsText = yrs => yrs.length===1 ? yrs[0] : yrs[0]+'–'+yrs[yrs.length-1];
  const point = (key,x,y,r,color) => {
    const attrs = ' fill="'+color+'" stroke="#0d1727" stroke-width="1.1"';
    if (key==='acl') return '<path d="M'+x+' '+(y-1.42*r)+'l'+(1.35*r)+' '+(2.32*r)+'h'+(-2.70*r)+'Z"'+attrs+'/>';
    if (key==='iclr') return '<path d="M'+x+' '+(y-r*1.24)+'l'+(r*1.24)+' '+(r*1.24)+' -'+(r*1.24)+' '+(r*1.24)+' -'+(r*1.24)+' -'+(r*1.24)+'Z"'+attrs+'/>';
    if (key==='neurips') return '<rect x="'+(x-r*.9)+'" y="'+(y-r*.9)+'" width="'+r*1.8+'" height="'+r*1.8+'" rx=".7"'+attrs+'/>';
    return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+attrs+'/>';
  };
  const symbol = v => '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">'+point(v.key,8,8,5.8,hues[v.key])+'</svg>';
  const stepFor = (peak,share) => {
    if (!peak) return share ? .25 : 1;
    const raw=peak/4, base=10**Math.floor(Math.log10(raw));
    const step=base*[1,1.5,2,2.5,3,4,5,6,8,10].find(x=>base*x>=raw);
    return share ? step : Math.max(1,Math.ceil(step));
  };
  const chosen = new Map();

  views.compare = (el,M) => {
    const {D,S,esc,f}=M;
    const sources = (M.compare || []).map(v => ({
      ...v, byYear:new Map(v.rows.filter(r=>r[1]>0).map(r=>[r[0],r]))
    }));
    const label=sources.length===4?'四会':'三会';
    const common = sources.length>=3 ? sources[0].rows.map(r=>r[0]).filter(y=>sources.every(v=>v.byYear.has(y))) : [];
    const years = common.filter(y=>y>=S.lo && y<=S.hi);
    if (!years.length) {
      el.innerHTML='<div class="mxc panel mxc-empty"><h3>这一时段缺少'+label+'共同记录</h3>'+
        (common.length ? '<p>'+label+'共同收录的年份为 '+yearsText(common)+'。未收录年份不能按零篇处理。</p>'+
          '<button type="button">查看 '+yearsText(common)+' 年</button>' : '<p>未能读取'+label+'汇总数据。</p>')+'</div>';
      const reset=el.querySelector('.mxc-empty button');
      if (reset) reset.onclick=()=>M.pick({lo:common[0],hi:common[common.length-1]});
      return;
    }

    const t = S.topic ?? 0, topic = D.topics[t], name=esc(topic.name);
    const state = chosen.get(D.key) || {year:null, share:true};
    chosen.set(D.key,state);
    const last=years[years.length-1];
    if (state.end!==last || !years.includes(state.year)) state.year=last;
    state.end=last;
    const single=years.length===1;
    const restricted=years[0]!==S.lo || last!==S.hi;
    const matches = (v,year,topicId) => {
      const [,total,counts]=v.byYear.get(year), n=counts[topicId];
      return {key:v.key,name:v.name,n,total,share:100*n/total,value:state.share ? 100*n/total : n};
    };
    const rank = (year,topicId) => sources.map(v=>matches(v,year,topicId)).sort((a,b)=>b.value-a.value);
    const measure = x => state.share ? pct(x) : f(x)+' 篇';
    const gapText = x => state.share ? fixed(x)+' 个百分点' : f(x)+' 篇';
    const paperLink = (v,y) => '../'+v.key+'/#papers?lo='+y+'&amp;hi='+y+'&amp;topic='+t;
    const span = yearsText(years);
    const legend=sources.map(v=>'<span>'+symbol(v)+esc(v.name)+'</span>').join('');
    el.innerHTML='<div class="mxc"><div class="mxc-grid">'+
      '<section class="panel mxc-plot"><div class="mxc-heading"><h3>'+name+' <small>'+span+'</small></h3>'+
      '<div class="mxc-modes" role="group" aria-label="对照指标">'+
      '<button type="button" data-mxc-unit="share">占比</button><button type="button" data-mxc-unit="count">篇数</button></div></div>'+
      '<div class="mxc-key">'+legend+'</div><div class="mxc-chart"></div>'+
      (single?'':'<label class="mxc-cursor"><span>选定年份</span><input type="range" aria-label="对照年份" min="0" max="'+(years.length-1)+'" step="1" value="'+years.indexOf(state.year)+'"><output>'+state.year+'</output></label>')+
      '<p class="mxc-note">'+(S.topic==null?'未选主题时展示「'+name+'」。':'')+
      (restricted?'仅比较共同收录的 '+span+' 年。':'')+
      (single?'':'点击图中年份锁定对照。')+
      (D.key==='acl'?'四会统一使用 ACL 题名词表。':'')+
      '占比为题名命中篇数除以该会当年收录总数。'+(last>=2022?'本库 NeurIPS 自 2022 年起含数据集与基准赛道。':'')+'</p></section>'+
      '<section class="panel mxc-detail"></section></div>'+
      '<section class="panel mxc-bottom"></section></div>';
    const root=el.querySelector('.mxc');
    const find=sel=>root.querySelector(sel), chart=find('.mxc-chart'), detail=find('.mxc-detail');
    const bottom=find('.mxc-bottom'), range=find('input'), output=find('output');
    const modes=root.querySelectorAll('[data-mxc-unit]');
    let geometry, previewYear;

    function plot() {
      const width=Math.max(230,Math.round(chart.clientWidth || 540)), height=chart.clientHeight||242;
      const vals=sources.map(v=>years.map(y=>matches(v,y,t).value));
      const peak=Math.max(...vals.flat()), step=stepFor(peak,state.share);
      const intervals=Math.max(3,Math.ceil(peak/step)), limit=intervals*step;
      const left=width<400 && step>=.1 ? 44 : 52, right=width-20, span=right-left, top=15, floor=height-31;
      const x=i=>single ? left+span*(i+.5)/sources.length : left+span*i/(years.length-1);
      const y=n=>floor-(floor-top)*n/limit;
      const grid=[], paths=[];
      for(let i=0;i<=intervals;i++){
        const v=+(step*i).toFixed(5);
        grid.push('<line class="mxc-gridline" x1="'+left+'" x2="'+right+'" y1="'+y(v)+'" y2="'+y(v)+'"'+(i?' stroke-dasharray="3 5"':'')+'/>'+
          '<text x="'+(left-9)+'" y="'+(y(v)+4)+'" text-anchor="end">'+(state.share ? v+'%' : f(v))+'</text>');
      }
      if (single) {
        const w=Math.min(72,span*.2);
        sources.forEach((v,i)=>{
          const value=vals[i][0], c=hues[v.key], sy=y(value);
          paths.push('<rect x="'+(x(i)-w/2)+'" y="'+sy+'" width="'+w+'" height="'+(floor-sy)+'" fill="'+c+'" opacity=".8"/>'+
            '<text x="'+x(i)+'" y="'+(floor+21)+'" text-anchor="middle">'+esc(v.name)+'</text>');
        });
      } else {
        const every=Math.ceil(47*(years.length-1)/span);
        years.forEach((year,i)=>{
          if (i===0 || i===years.length-1 || (i%every===0 && years.length-1-i>=every*.73)) {
            grid.push('<text x="'+x(i)+'" y="'+(floor+21)+'" text-anchor="middle">'+year+'</text>');
          }
        });
        sources.forEach((v,j)=>{
          const c=hues[v.key], points=vals[j].map((n,i)=>[x(i),y(n)]);
          const d='M'+points.map(p=>p.join(',')).join(' L');
          paths.push('<path d="'+d+'" fill="none" stroke="'+c+'" stroke-linejoin="round" stroke-width="2.3"/>'+
            points.map(p=>point(v.key,...p,width<430?3:3.6,c)).join(''));
        });
      }
      geometry={x,y,left,span,floor,top,vals,width};
      chart.innerHTML='<svg role="img" viewBox="0 0 '+width+' '+height+'" aria-label="'+name+'，'+yearsText(years)+' 年'+label+
        (state.share?'占比':'篇数')+(single?'柱状图':'折线图')+'">'+grid.join('')+paths.join('')+'<g class="mxc-guide"></g></svg>';
      chart.classList.toggle('mxc-single',single);
      guide(previewYear ?? state.year);
    }
    function guide(year) {
      if (single) return;
      const {x,y,floor,top,vals}=geometry, i=years.indexOf(year), xx=x(i);
      find('.mxc-guide').innerHTML='<path d="M'+xx+' '+top+'V'+floor+'" stroke="currentColor" stroke-opacity=".52" stroke-dasharray="3 3"/>'+
        sources.map((v,j)=>point(v.key,xx,y(vals[j][i]),5.6,hues[v.key])).join('');
    }
    function read(year) {
      const list=rank(year,t), high=list[0], low=list.at(-1), diff=high.value-low.value;
      const note=state.share?'占比':'篇数';
      const anySmall=list.some(d=>d.total<100);
      const other=v=>state.share?v.n:v.share;
      const rawTop=list.slice().sort((a,b)=>other(b)-other(a));
      const flip=high.value>list[1].value && other(rawTop[0])>other(rawTop[1]) && rawTop[0].key!==high.key;
      let order=1;
      const rows=list.map((v,i)=>{
        if (i && v.value!==list[i-1].value) order=i+1;
        const title=esc(v.name)+' '+year+' 年，'+name+'，'+f(v.n)+' 篇，共 '+f(v.total)+' 篇，占 '+pct(v.share);
        const markup='<span class="mxc-rank">'+order+'</span><div><div class="mxc-venue">'+symbol(v)+esc(v.name)+
          '<b>'+measure(v.value)+'</b></div><div class="mxc-track"><i style="width:'+(high.value?100*v.value/high.value:0)+'%"></i></div>'+
          '<div class="mxc-values"><span>'+f(v.n)+' / '+f(v.total)+' 篇'+(state.share?'':' · '+pct(v.share))+'</span>'+
          (v.n?'<span>查论文 ↗</span>':'<span>无命中</span>')+'</div></div>';
        const attrs='class="mxc-row" style="--mxc-c:'+hues[v.key]+'" aria-label="'+title+(v.n?'，查看论文':'')+'"';
        if (v.n && M.compareEvidence && v.key!==D.key) return '<button type="button" '+attrs+' data-venue-id="'+v.key+'" data-compare-year="'+year+'" data-matches="'+v.n+'">'+markup+'</button>';
        return v.n ? '<a '+attrs+' href="'+paperLink(v,year)+'">'+markup+'</a>' : '<div '+attrs+'>'+markup+'</div>';
      });
      detail.innerHTML='<div class="mxc-heading"><h3>'+year+' 年 · '+note+'排名</h3><small>命中 / 收录</small></div>'+
        '<div class="mxc-rows">'+rows.join('')+'</div>'+
        '<p class="mxc-summary">'+(!diff?label+note+'相同。':'最高与最低相差 <strong>'+gapText(diff)+'</strong>。')+
        (flip?'<br>'+esc(rawTop[0].name)+' 的'+(state.share?'篇数最多。':'占比最高。'):'')+
        (anySmall?'<br>部分会议不足百篇，占比易受少量论文影响。':'')+'</p>';
      const ranked=D.topics.map((topic,i)=>{
        const vs=rank(year,i);
        return {i,label:topic.name,lead:vs[0],other:vs[1],diff:vs[0].value-vs.at(-1).value};
      }).filter(d=>d.diff>0).sort((a,b)=>b.diff-a.diff||a.i-b.i).slice(0,4);
      bottom.innerHTML='<div class="mxc-heading"><h3>'+year+' 年 · '+label+note+'差距最大的主题</h3>'+
        '<small>点选主题查看历年走势</small></div>'+
        (ranked.length ? '<div class="mxc-choices">'+ranked.map(d=>{
          const top=d.lead.value===d.other.value?'并列最高':esc(d.lead.name)+' 最高';
          return '<button type="button" data-mxc-topic="'+d.i+'" aria-pressed="'+(d.i===t)+'">'+
            '<b>'+esc(d.label)+'</b><span>'+gapText(d.diff)+'</span>'+
            '<small style="--mxc-c:'+hues[d.lead.key]+'">'+top+'</small></button>';
        }).join('')+'</div>':'<p class="mxc-note">这一年各主题在'+label+'的'+note+'均相同。</p>');
    }
    function focusYear(year,preview=false) {
      if (preview && previewYear===year) return;
      previewYear=preview ? year : null;
      if (!preview) state.year=year;
      if (range) {
        range.value=years.indexOf(year);
        range.setAttribute('aria-valuetext',year+' 年');
        output.textContent=year;
        root.querySelector('.mxc-cursor span').textContent=preview?'预览年份':'选定年份';
      }
      guide(year);
      read(year);
    }
    function setUnit(share){
      state.share=share;
      modes.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mxcUnit==='share')===share)));
      plot();
      focusYear(state.year);
    }
    modes.forEach(b=>b.onclick=()=>setUnit(b.dataset.mxcUnit==='share'));
    if (M.compareEvidence) detail.onclick=e=>{
      const b=e.target.closest('[data-venue-id]');
      if(b)M.compareEvidence(sources.find(v=>v.key===b.dataset.venueId),+b.dataset.compareYear,t,+b.dataset.matches);
    };
    bottom.onclick=e=>{
      const button=e.target.closest('button[data-mxc-topic]');
      if (button) M.pick({topic:+button.dataset.mxcTopic});
    };
    if (range) {
      range.oninput=()=>focusYear(years[+range.value]);
      const at=e=>{
        const r=chart.getBoundingClientRect(),g=geometry;
        const ratio=((e.clientX-r.left)*g.width/r.width-g.left)/g.span;
        return years[clamp(Math.round(ratio*(years.length-1)),0,years.length-1)];
      };
      chart.onpointermove=e=>{ if(e.pointerType==='mouse' && !e.buttons) focusYear(at(e),true); };
      chart.onpointerleave=()=>{ if(previewYear!=null) focusYear(state.year); };
      chart.onclick=e=>focusYear(at(e));
    }
    setUnit(state.share);
    if (typeof ResizeObserver!=='undefined') {
      const ro=new ResizeObserver(()=>{ if(root.isConnected) plot(); else ro.disconnect(); });
      ro.observe(chart);
      return ()=>ro.disconnect();
    }
  };
})();
