// Titles may match several dictionaries. One hit per title and topic, including
// papers without a hit in the denominators. No vector features are involved.
(() => {
  'use strict';
  const views = (window.ML ||= {}).views ||= {};
  const settings = new WeakMap();
  const pct = (n,d) => d ? (100*n/d).toFixed(2)+'%' : '—';
  const signed = n => (n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(2);
  const lengthOf = n => Array.from({length:n},(_,i)=>i);
  const padded = i => String(i+1).padStart(2,'0');
  const bySize = (a,b) => b.total-a.total || a.id-b.id;

  function collect(el,M){
    const {D,S}=M;
    const ids=M.list({topic:null});
    // A missing year in the filtered corpus has no percentage, even when
    // neighbouring years include the selected topic.
    const years=lengthOf(S.hi-S.lo+1).map(i=>S.lo+i);
    const base=years.map(()=>0);
    const rows=D.topics.map((d,id)=>({
      id,label:M.esc(d.name),color:M.color(id),terms:d.terms,
      annual:years.map(()=>0),total:0
    }));
    let hit=0;
    for(const p of ids){
      const paper=D.papers[p],y=paper[0]-S.lo;
      base[y]++;
      const mask=paper[4];
      if(mask)hit++;
      for(let bits=mask;bits;bits&=bits-1){
        const row=rows[31-Math.clz32(bits&-bits)];
        row.annual[y]++;
        row.total++;
      }
    }
    if(!ids.length || !rows.length){
      el.innerHTML='<div class="panel mt-none">此范围内没有可分析的论文。请扩大年份范围，或清除作者和题名筛选。</div>';
      return;
    }
    const first=base.findIndex(Boolean),last=base.length-1-base.slice().reverse().findIndex(Boolean);
    const ranked=rows.slice().sort(bySize);
    const orderAt=i=>rows.slice().sort((a,b)=>b.annual[i]-a.annual[i] || bySize(a,b));
    const st=settings.get(D)||{metric:'share',order:'count',heat:'count'};
    settings.set(D,st);
    const scope=JSON.stringify([S.lo,S.hi,S.q,S.author]);
    if(st.scope!==scope){st.cursor=last;st.scope=scope;}
    const focus=rows[S.topic] || orderAt(last)[0];
    const other=rows[st.other]!==focus ? rows[st.other] : null;
    const options=(current,omit)=>ranked.filter(r=>r!==omit).map(r=>
      '<option value="'+r.id+'"'+(current===r?' selected':'')+'>'+r.label+'</option>').join('');
    const titleList=(list,limit=2)=>list.slice(0,limit).map(i=>
      '<button type="button" class="mt-record" data-mt-paper="'+i+'"><small>'+D.papers[i][0]+'</small><span lang="en">'+M.esc(D.papers[i][1])+'</span></button>').join('');
    const summary='共 '+M.f(ids.length)+' 篇，'+M.f(hit)+' 篇命中至少一个主题。主题可重叠。';
    const root=document.createElement('div');
    root.className='mt-layout';
    el.replaceChildren(root);
    return {D,S,st,ids,years,base,rows,ranked,orderAt,focus,other,options,first,last,root,summary,titleList};
  }

  function tabs(items,value,key) {
    return '<div class="mt-tabs">'+items.map(([id,name])=>
      '<button type="button" data-mt-'+key+'="'+id+'" aria-pressed="'+(value===id)+'">'+name+'</button>'
    ).join('')+'</div>';
  }

  // Split polylines on missing denominators; never interpolate data gaps.
  function segments(values,ceiling){
    const groups=[];
    let group;
    values.forEach((v,i)=>{
      if(v==null){group=null;return;}
      if(!group){group=[];groups.push(group);}
      group.push([values.length===1?50:100*i/(values.length-1),100-100*v/ceiling]);
    });
    return groups;
  }
  function layer(values,max,color,dashed=false) {
    const pieces=segments(values,max);
    const paths=pieces.filter(s=>s.length>1).map(s=>'M'+s.join(' L')).join(' ');
    return '<div class="mt-series'+(dashed?' mt-dash':'')+'" style="--tint:'+color+'">'+
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
      (!dashed?pieces.filter(s=>s.length>1).map(s=>
        '<path fill="url(#mt-area)" d="M'+s[0][0]+' 100 L'+s.join(' L')+' L'+s[s.length-1][0]+' 100 Z"/>'
      ).join(''):'')+
      (paths?'<path d="'+paths+'" stroke="currentColor" fill="none" vector-effect="non-scaling-stroke"/>':'')+
      '</svg>'+pieces.flat().map(([x,y])=>'<i style="left:'+x+'%;top:'+y+'%"></i>').join('')+
      '<b hidden></b></div>';
  }
  function nice(v,isCount){
    const k=Math.pow(10,Math.floor(Math.log10(v||1)));
    const step=[1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(d=>d*k>=v);
    const limit=(step||10)*k;
    return isCount ? Math.max(4,Math.ceil(limit/4)*4) : Math.min(limit,100);
  }
  function yearsAxis(years){
    const n=years.length,m=Math.min(n,7);
    return lengthOf(m).map(j=>{
      const i=m===1?0:Math.round(j*(n-1)/(m-1));
      return '<span class="mt-year'+(j!==m-1&&j%2&&m>4?' mt-narrow':'')+'" style="left:'+
          (n===1?50:100*i/(n-1))+'%">'+years[i]+'</span>';
    }).join('');
  }
  function scaleAxis(max,isCount){
    const precision=isCount?0:Math.max(0,Math.min(4,2-Math.floor(Math.log10(max))));
    return [0,1,2,3,4].map(i=>'<div class="mt-gridline" style="top:'+(25*i)+'%"><span>'+
      Number((max*(4-i)/4).toFixed(precision))+(isCount?'':'%')+'</span></div>').join('');
  }
  function trend(el,M){
    const c=collect(el,M);
    if(!c)return;
    const {D,S,st,ids,years,rows,orderAt,base,focus,options,root,titleList}=c;
    let cmp=c.other || orderAt(c.last).find(r=>r!==focus);
    if(!cmp){topics(el,M);return;}
    const f=M.f;
    let cursor=st.cursor, series, max;
    const rank=years.map((_,i)=>orderAt(i));
    function render(){
      const count=st.metric==='count';
      series=[focus,cmp].map(row=>row.annual.map((v,i)=>!base[i]?null:count?v:v/base[i]*100));
      max=nice(Math.max(...series.flat().filter(v=>v!=null)),count);
      root.innerHTML='<section class="panel mt-main">'+
        '<div class="mt-head"><h2>年度主题对照</h2>'+tabs([['share','占比'],['count','篇数']],st.metric,'metric')+'</div>'+
        '<div class="mt-lines">'+[focus,cmp].map((r,j)=>
          '<label style="--tint:'+r.color+'"><span>'+(j?'对照':'关注')+'</span>'+
          '<select aria-label="'+(j?'对照主题':'关注主题')+'" data-mt-select="'+j+'">'+options(r,j?focus:null)+'</select>'+
          '<output></output></label>').join('')+'</div>'+
        '<div class="mt-plot-frame"><div class="mt-plot" role="img" aria-label="'+focus.label+'与'+cmp.label+'的年度'+(count?'篇数':'占比')+'变化">'+
        '<svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="mt-area" x1="0" y1="0" x2="0" y2="1">'+
        '<stop offset="0" stop-color="'+focus.color+'" stop-opacity=".28"/><stop offset="1" stop-color="'+focus.color+'" stop-opacity=".01"/></linearGradient></defs></svg>'+
        scaleAxis(max,count)+yearsAxis(years)+
        layer(series[0],max,focus.color)+layer(series[1],max,cmp.color,true)+
        '<div class="mt-guide"></div></div></div>'+
        '<label class="mt-range"><span>定位年份</span><input type="range" aria-label="定位年份" min="'+S.lo+'" max="'+S.hi+'" value="'+years[st.cursor]+'" '+(years.length===1?'disabled':'')+'><output></output></label>'+
        '<p class="mt-caption">占比以当年符合年份、作者与题名条件的全部论文为分母。主题可重叠，无样本的年份留空。</p>'+
        '</section><aside class="panel mt-side"></aside>';
      const plot=root.querySelector('.mt-plot');
      const near=e=>{
        const rect=plot.getBoundingClientRect();
        const x=Math.max(0,Math.min(1,(e.clientX-rect.left)/Math.max(1,rect.width)));
        return Math.round(x*(years.length-1));
      };
      plot.onpointermove=e=>{if(e.pointerType!=='touch'){const i=near(e);if(i!==cursor)inspect(i);}};
      plot.onpointerleave=()=>{if(cursor!==st.cursor)inspect(st.cursor);};
      plot.onclick=e=>inspect(st.cursor=near(e));
      const range=root.querySelector('.mt-range input');
      range.oninput=()=>inspect(st.cursor=+range.value-S.lo);
      range.onkeydown=e=>e.stopPropagation();
      root.querySelectorAll('.mt-lines select').forEach((sel,j)=>{
        sel.onchange=()=>{
          const r=rows[+sel.value];
          if(!j){
            st.other=r===cmp?focus.id:cmp.id;
            M.pick({topic:r.id});
          }else{
            st.other=r.id;cmp=r;
            render();
            root.querySelector('[data-mt-select="1"]').focus({preventScroll:true});
          }
        };
      });
      inspect(st.cursor);
    }
    function inspect(i){
      cursor=i;
      const year=years[i],n=base[i];
      const left=(years.length===1?50:i*100/(years.length-1))+'%';
      const count=st.metric==='count';
      root.querySelector('.mt-range output').textContent=year;
      root.querySelector('.mt-range input').value=year;
      root.querySelector('.mt-guide').style.left=left;
      root.querySelectorAll('.mt-series b').forEach((b,j)=>{
        const v=series[j][i];b.hidden=v==null;
        if(v!=null){b.style.left=left;b.style.top=(100-100*v/max)+'%';}
      });
      root.querySelectorAll('.mt-lines output').forEach((out,j)=>{
        const v=[focus,cmp][j].annual[i];
        out.textContent=n?(count?f(v)+' 篇':pct(v,n)):'—';
      });
      const top=rank[i].filter(r=>r.annual[i]>0).slice(0,5);
      const papers=ids.filter(id=>D.papers[id][0]===year && D.papers[id][4]&(1<<focus.id));
      const current=focus.annual[i];
      root.querySelector('.mt-side').innerHTML=
        '<div class="mt-head"><h2>'+year+' 年</h2><span class="mt-hint">'+f(n)+' 篇样本</span></div>'+
        '<div class="mt-ranks">'+(top.map(r=>
          '<button type="button" class="mt-rank" data-mt-rank="'+r.id+'" style="--tint:'+r.color+'" aria-pressed="'+(r===focus)+'">'+
          '<span>'+r.label+'</span><strong>'+(count?f(r.annual[i])+' 篇':pct(r.annual[i],n))+'</strong>'+
          '<i><b style="width:'+(100*r.annual[i]/top[0].annual[i])+'%"></b></i></button>').join('')||
          '<p class="mt-caption">'+(n?'当年未命中任何主题。':'当前条件下，该年没有样本。')+'</p>')+'</div>'+
        '<div class="mt-rule"></div><div class="mt-head"><h3 style="color:'+focus.color+'">'+focus.label+'</h3><span class="mt-hint">'+
        (n?f(current)+' 篇 · '+pct(current,n):'—')+'</span></div>'+
        (current?'<div class="mt-records">'+titleList(papers)+'</div><button class="mt-open" type="button" data-mt-list>查看该年全部 '+f(current)+' 篇 →</button>':
        '<p class="mt-caption">'+(n?'当年没有该主题的匹配标题。':'可选择其他年份查看论文。')+'</p>');
    }
    root.onclick=e=>{
      const btn=e.target.closest('button');if(!btn)return;
      const d=btn.dataset;
      if(d.mtMetric){
        st.metric=d.mtMetric;render();
        root.querySelector('[data-mt-metric="'+st.metric+'"]').focus({preventScroll:true});
      }else if('mtPaper' in d)M.paper(+d.mtPaper);
      else if('mtList' in d)M.go('papers',{lo:years[cursor],hi:years[cursor],topic:focus.id});
      else if('mtRank' in d){
        const r=rows[+d.mtRank];
        st.other=r===cmp?focus.id:cmp.id;
        M.pick({topic:r.id});
      }
    };
    render();
  }

  function topics(el,M){
    const c=collect(el,M);
    if(!c)return;
    const {D,st,ranked,focus,years,base,ids,first,last,root,titleList}=c;
    const f=M.f;
    const change=r=>100*(r.annual[last]/base[last]-r.annual[first]/base[first]);
    const max=Math.max(.00001,...ranked.flatMap(r=>r.annual.map((n,i)=>base[i]?n/base[i]:0)));
    const compare=last!==first;
    const selected=ids.filter(i=>D.papers[i][4]&(1<<focus.id)).sort((a,b)=>D.papers[b][0]-D.papers[a][0]);
    const bars=r=>'<div class="mt-spark" aria-label="逐年占比">'+r.annual.map((n,i)=>
      '<i title="'+years[i]+' 年 · '+(base[i]?f(n)+' / '+f(base[i])+' 篇 · '+pct(n,base[i]):'无样本')+'" class="'+(base[i]?'':'mt-missing')+'">'+
      (n?'<b style="height:'+100*n/base[i]/max+'%"></b>':'')+'</i>').join('')+'</div>';
    root.classList.add('mt-gallery');
    function render(){
      const order=compare?st.order:'count',list=ranked.slice();
      if(order!=='count')list.sort((a,b)=>(order==='rise'?1:-1)*(change(b)-change(a))||bySize(a,b));
      root.innerHTML='<section class="mt-catalog"><div class="mt-head">'+
        '<h2>'+ranked.length+' 个主题</h2>'+
        (compare?tabs([['count','总篇数'],['rise','占比上升'],['fall','占比下降']],order,'order'):'')+
        '</div><p class="mt-caption">柱高为年度占比，各卡同尺。'+
        (compare?'变动按 '+years[first]+' 与 '+years[last]+' 年之差排序。':'')+
        '</p><div class="mt-cards">'+list.map(r=>
        '<button class="panel mt-tile" type="button" style="--tint:'+r.color+'" aria-pressed="'+(r===focus)+'" data-mt-tile="'+r.id+'">'+
        '<span class="mt-tile-name">'+r.label+'</span>'+bars(r)+
        '<span class="mt-tile-foot"><span>'+f(r.total)+' 篇</span><strong>'+
        (order==='count'?pct(r.total,ids.length):signed(change(r))+' 个百分点')+'</strong></span></button>').join('')+'</div></section>'+
        '<aside class="panel mt-side" style="--tint:'+focus.color+'"><div class="mt-head"><h2>'+focus.label+'</h2>'+
        '<strong class="mt-tag">'+f(focus.total)+' 篇</strong></div>'+
        '<p class="mt-caption">'+c.summary+'</p><div class="mt-rule"></div>'+
        '<h3>标题匹配词组</h3><div class="mt-terms">'+focus.terms.map(t=>'<span>'+M.esc(String(t))+'</span>').join('')+'</div>'+
        '<div class="mt-rule"></div><h3>匹配论文</h3>'+
        (selected.length?'<div class="mt-records">'+titleList(selected,3)+'</div>':'<p class="mt-caption">当前条件下没有匹配的论文。</p>')+
        '<div class="mt-detail-links"><button type="button" data-mt-go="trend">查看演化 →</button>'+
        '<button type="button" data-mt-go="papers" '+(!focus.total?'disabled':'')+'>论文清单 →</button></div></aside>';
    }
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if(d.mtOrder){st.order=d.mtOrder;render();root.querySelector('[data-mt-order="'+st.order+'"]').focus({preventScroll:true});}
      else if('mtTile' in d)M.pick({topic:+d.mtTile});
      else if('mtPaper' in d)M.paper(+d.mtPaper);
      else if(d.mtGo)M.go(d.mtGo,{topic:focus.id});
    };
    render();
  }

  function matrix(el,M){
    const c=collect(el,M);
    if(!c)return;
    const {D,S,st,ids,rows,ranked,root,options,titleList}=c;
    const f=M.f;
    if(rows.length<2){root.innerHTML='<p>至少需要两个主题才能查看交叉。</p>';return;}
    const count=rows.map(()=>rows.map(()=>0));
    // Increment both directions exactly once per paper.
    for(const id of ids){
      for(let a=D.papers[id][4];a;a&=a-1){
        const i=31-Math.clz32(a&-a);
        for(let b=a&(a-1);b;b&=b-1){
          const j=31-Math.clz32(b&-b);
          count[i][j]++;count[j][i]++;
        }
      }
    }
    let A=rows[S.topic] || null;
    let B=null;
    const pairN=(a,b)=>count[a.id][b.id];
    const overlap=(a,b)=>{
      const n=pairN(a,b),union=a.total+b.total-n;
      return union ? n/union : 0;
    };
    const sortPartners=a=>ranked.filter(b=>a!==b).sort((b,d)=>pairN(a,d)-pairN(a,b)||bySize(b,d));
    if(!A)A=ranked.reduce((best,r)=>Math.max(...count[r.id])>Math.max(...count[best.id])?r:best);
    B=S.topic!=null && c.other && c.other!==A ? c.other : sortPartners(A)[0];
    let page=0;
    function rowsShown(){
      const list=ranked.filter(r=>r!==A&&r!==B).slice(0,10).concat(A,B);
      return list.sort(bySize);
    }
    root.classList.add('mt-pairs');
    function render(){
      const list=rowsShown(),byN=st.heat==='count';
      const metric=byN?pairN:overlap;
      const high=Math.max(...list.flatMap(a=>list.map(b=>a===b?0:metric(a,b))));
      const cap=byN?f(high)+' 篇':pct(high,1);
      const cell=(a,b)=>{
        if(a===b)return '<div class="mt-diag" aria-hidden="true"></div>';
        const n=pairN(a,b),v=metric(a,b);
        const title=a.label+' × '+b.label+' · '+f(n)+' 篇 · 交并比 '+pct(n,a.total+b.total-n);
        const intensity=high?Math.sqrt(v/high):0;
        return '<button type="button" class="mt-cell" data-mt-row="'+a.id+'" data-mt-col="'+b.id+'" '+
        'aria-label="'+title+'" title="'+title+'" tabindex="-1" style="--level:'+(100*intensity).toFixed(2)+'%"></button>';
      };
      root.innerHTML='<section class="panel mt-main"><div class="mt-head"><h2>同一标题下的主题</h2>'+
        tabs([['count','共现篇数'],['overlap','交并比']],st.heat,'heat')+'</div>'+
        '<div class="mt-key"><span>'+f(ids.length)+' 篇样本</span><span>0</span><i></i><span>'+cap+'</span></div>'+
        '<div class="mt-scroll"><div class="mt-matrix" style="--cols:'+list.length+'"><span></span>'+
        list.map((r,i)=>'<span class="mt-col" data-mt-x="'+r.id+'" title="'+r.label+'">'+padded(i)+'</span>').join('')+
        list.map((a,i)=>'<span class="mt-row" data-mt-y="'+a.id+'" title="'+a.label+'"><span>'+a.label+'</span><small>'+padded(i)+'</small></span>'+
          list.map(b=>cell(a,b)).join('')).join('')+'</div></div>'+
        '<p class="mt-caption">横纵轴使用同一编号。'+(list.length<rows.length?'显示选中两项及其余篇数最多的 10 个主题。':'')+
        (byN?'每篇标题在同一主题对中最多计一次。':'交并比为同时命中两者的论文数除以命中任一者的论文数。')+
        '色阶按平方根缩放，斜纹为同一主题。</p></section>'+
        '<aside class="panel mt-side"><div class="mt-head"><h2>交叉论文</h2><span class="mt-hint">点选矩阵或更换主题</span></div>'+
        '<div class="mt-pickers"><select aria-label="行主题">'+options(A,null)+'</select><span>×</span>'+
        '<select aria-label="列主题">'+options(B,null)+'</select></div><div class="mt-pair-readout"></div></aside>';
      root.querySelectorAll('.mt-pickers select').forEach((sel,j)=>{
        sel.onchange=()=>{
          const r=rows[+sel.value];
          if(j){if(A===r)A=B;B=r;}else{if(B===r)B=A;A=r;}
          page=0;render();
          root.querySelectorAll('.mt-pickers select')[j].focus({preventScroll:true});
        };
      });
      const matrixEl=root.querySelector('.mt-matrix');
      matrixEl.onkeydown=e=>{
        const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
        if(!d)return;
        e.stopPropagation();e.preventDefault();
        let i=list.indexOf(A),j=list.indexOf(B);
        do {i=(i+d[0]+list.length)%list.length;j=(j+d[1]+list.length)%list.length;}while(i===j);
        A=list[i];B=list[j];page=0;inspect(true);
      };
      inspect(false);
    }
    function inspect(focus){
      const selects=root.querySelectorAll('.mt-pickers select');
      selects[0].value=A.id;selects[1].value=B.id;
      root.querySelectorAll('.mt-row').forEach(x=>x.classList.toggle('mt-mark',+x.dataset.mtY===A.id));
      root.querySelectorAll('.mt-col').forEach(x=>x.classList.toggle('mt-mark',+x.dataset.mtX===B.id));
      root.querySelectorAll('.mt-cell').forEach(b=>{
        const i=+b.dataset.mtRow,j=+b.dataset.mtCol,on=i===A.id&&j===B.id;
        b.tabIndex=on?0:-1;
        b.classList.toggle('mt-peer',j===A.id&&i===B.id);
        b.setAttribute('aria-pressed',String(on));
        if(on&&focus)b.focus();
      });
      const mask=(1<<A.id)|(1<<B.id),n=pairN(A,B);
      const subset=ids.filter(i=>(D.papers[i][4]&mask)===mask).sort((a,b)=>D.papers[b][0]-D.papers[a][0]);
      const size=3,pages=Math.max(1,Math.ceil(n/size));
      const share=r=>'<div class="mt-fraction"><span>'+r.label+' · '+f(r.total)+' 篇</span><strong>'+pct(n,r.total)+'</strong>'+
        '<i><b style="width:'+(r.total?100*n/r.total:0)+'%;background:'+r.color+'"></b></i></div>';
      root.querySelector('.mt-pair-readout').innerHTML=
        '<div class="mt-pair-total"><span><b>'+f(n)+'</b> 篇同时命中</span><span>交并比 '+pct(n,A.total+B.total-n)+'</span></div>'+
        '<h3>相交论文分别占两组的比例</h3>'+share(A)+share(B)+
        '<div class="mt-rule"></div>'+
        (n?'<div class="mt-records">'+titleList(subset.slice(page*size),size)+'</div>'+
          '<div class="mt-pages"><button type="button" class="mt-open" data-mt-compare>对照演化 →</button>'+
          (pages>1?'<div><button type="button" aria-label="上一页论文" data-mt-turn="-1" '+(!page?'disabled':'')+'>‹</button>'+
          '<span>'+(page+1)+' / '+pages+'</span><button type="button" aria-label="下一页论文" data-mt-turn="1" '+(page===pages-1?'disabled':'')+'>›</button></div>':'')+'</div>':
          '<p class="mt-caption">没有标题同时命中这两个主题。</p><button type="button" class="mt-open" data-mt-compare>对照演化 →</button>');
    }
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if(d.mtHeat){st.heat=d.mtHeat;render();root.querySelector('[data-mt-heat="'+st.heat+'"]').focus({preventScroll:true});}
      else if('mtRow' in d){A=rows[+d.mtRow];B=rows[+d.mtCol];page=0;inspect(false);}
      else if('mtTurn' in d){page+=+d.mtTurn;inspect(false);root.querySelector('[data-mt-turn="'+d.mtTurn+'"]')?.focus({preventScroll:true});}
      else if('mtPaper' in d)M.paper(+d.mtPaper);
      else if('mtCompare' in d){st.other=B.id;M.go('trend',{topic:A.id});}
    };
    render();
  }

  Object.assign(views,{trend,topics,matrix});
})();
