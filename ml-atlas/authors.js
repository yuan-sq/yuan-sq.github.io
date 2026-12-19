/* The network is a one-hop view of co-signatures, recomputed for the active window. */
(() => {
  'use strict';
  const ML = window.ML = window.ML || {};
  const views = ML.views = ML.views || {};
  const e = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const lower = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const pct = (n,total) => total ? (100*n/total).toFixed(1)+'%' : '—';
  const btn = (action,text,attr='') => '<button type="button" '+action+' '+attr+'>'+text+'</button>';
  const yearsOf = S => Array.from({length:S.hi-S.lo+1},(_,i)=>S.lo+i);
  const caption = s => '<p class="ma-help">'+s+'</p>';
  const yearLabel = (i,n) => {
    const step=Math.ceil(n/6);
    return !i || i===n-1 || (i%step===0 && n-i>step);
  };
  const empty = (el,M) => {
    el.innerHTML='<div class="mac panel ma-empty">当前筛选下没有可用的署名记录。'+
      btn('data-ma-reset','查看全时段')+'</div>';
    el.querySelector('[data-ma-reset]').onclick=()=>M.pick({lo:M.D.first,hi:M.D.last,author:null,topic:null,q:''});
  };

  // Three rows at a time, with access to the complete selected set.
  function bibliography(box,M,ids,heading){
    const P=M.D.papers, len=ids.length, limit=3;
    let start=0;
    const sorted=ids.slice().sort((a,b)=>P[b][0]-P[a][0] || a-b);
    function draw(){
      box.innerHTML='<div class="ma-header"><h4>'+heading+' · '+M.f(len)+' 篇</h4>'+
        (len>limit?'<div class="ma-pager">'+
          btn('data-ma-back','‹','aria-label="上三篇"'+(start?'':' disabled'))+
          '<span>'+(1+start/limit)+' / '+Math.ceil(len/limit)+'</span>'+
          btn('data-ma-next','›','aria-label="下三篇"'+(start+limit<len?'':' disabled'))+'</div>':'')+
        '</div>'+(len ? sorted.slice(start,start+limit).map(i=>btn('data-ma-paper="'+i+'"',
          '<span>'+P[i][0]+'<small>'+P[i][2].length+' 人</small></span><span>'+e(P[i][1])+'</span>',
          'class="ma-title" title="'+e(P[i][1])+'"')).join(''):caption('没有符合这一组合的论文，可改选其他年份或人数。'));
    }
    box.onclick=ev=>{
      const b=ev.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-ma-paper'))return M.paper(+b.dataset.maPaper);
      if(!b.hasAttribute('data-ma-next')&&!b.hasAttribute('data-ma-back'))return;
      const forward=b.hasAttribute('data-ma-next');
      start+=forward?limit:-limit;
      draw();
      box.querySelector('[data-ma-'+(forward?'next':'back')+']:not(:disabled),button.ma-title')?.focus({preventScroll:true});
    };
    draw();
  }

  function graph(M,root,ids,partners){
    const names=M.D.authors, fmt=M.f;
    if(!partners.length)return '<div class="ma-alone"><strong>'+e(names[root])+'</strong>'+caption('当前记录均为独立署名。')+'</div>';
    const pos = partners.map(([id,common],i)=>{
      const side=i%2,n=Math.ceil((partners.length-side)/2),t=(Math.floor(i/2)+.5)/n;
      const shift=31-5.5*Math.sin(Math.PI*t);
      return {id,ct:common.length,left:!side,x:side?100-shift:shift,shift,y:100*t};
    });
    const top=partners[0][1].length;
    const links=[], spokes=[],nodes=[];
    for(const [i,p] of pos.entries()){
      const a=p.x*6,b=p.y*3.4;
      for(let j=0;j<i;j++){
        const q=pos[j];
        const both=partners[i][1].filter(k=>M.D.papers[k][2].includes(q.id)).length;
        if(!both)continue;
        const bend=p.left===q.left?(p.left?1:-1)*Math.abs(q.y-p.y)*.95:0;
        links.push('<path d="M '+a+' '+b+' Q '+((a+q.x*6)/2+bend)+' '+((b+q.y*3.4)/2-18)+' '+(q.x*6)+' '+(q.y*3.4)+'" class="ma-mutual"/>');
      }
      const label=e(names[p.id]), strength=Math.sqrt(p.ct/top);
      spokes.push('<path data-ma-edge="'+p.id+'" class="ma-spoke" stroke-width="'+(.7+strength*3.2)+
        '" d="M 300 170 Q '+(300+(a-300)*.73)+' 170 '+a+' '+b+'"/>');
      nodes.push(btn('data-ma-peer="'+p.id+'"',
        '<span><b>'+label+'</b><small>'+fmt(p.ct)+' 篇</small></span><i></i>',
        'class="ma-peer '+(p.left?'ma-left':'ma-right')+'" title="'+label+' · 合作 '+fmt(p.ct)+' 篇" style="top:'+p.y+'%;width:'+p.shift+'%;--ma-r:'+(10+strength*11)+'px"'));
    }
    return '<div class="ma-web"><svg viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">'+
      '<g class="ma-orbits"><ellipse cx="300" cy="170" rx="88" ry="82"/><ellipse cx="300" cy="170" rx="136" ry="129"/></g>'+
      links.join('')+spokes.join('')+'</svg>'+nodes.join('')+
      btn('data-ma-peer="-1"','<b>'+fmt(ids.length)+'</b><span>'+e(names[root])+'</span>',
        'class="ma-center" title="'+e(names[root])+' · 查看全部署名论文"')+'</div>';
  }

  views.teams = (el,M) => {
    const {papers:P,authors:names}=M.D, S=M.S, fmt=M.f;
    const pool=M.list({author:null}), counts=new Map();
    for(const i of pool)for(const a of new Set(P[i][2]))if(names[a])counts.set(a,1+(counts.get(a)||0));
    if(!counts.size)return empty(el,M);
    const ranked=Array.from(counts.keys()).sort((a,b)=>counts.get(b)-counts.get(a)||a-b);
    const root=S.author??ranked[0], all=pool.filter(i=>P[i][2].includes(root));
    if(!all.length)return empty(el,M);
    const other=new Map();
    for(const i of all)for(const p of new Set(P[i][2])){
      if(p===root||!names[p])continue;
      if(!other.has(p))other.set(p,[]);
      other.get(p).push(i);
    }
    const partners=Array.from(other.entries()).sort((a,b)=>b[1].length-a[1].length||a[0]-b[0]).slice(0,10);
    const years=yearsOf(S);
    const authorButton=id=>btn('data-ma-root="'+id+'"','<span>'+e(names[id])+'</span><small>'+fmt(counts.get(id))+'</small>',
      'title="'+e(names[id])+' · '+fmt(counts.get(id))+' 篇" aria-pressed="'+(root===id)+'"');
    el.innerHTML='<div class="mac"><div class="ma-grid">'+
      '<section class="panel ma-figure"><div class="ma-header"><h3>共同署名网络</h3>'+
      '<div class="ma-search"><input type="search" placeholder="查找作者姓名" aria-label="在当前时段和主题中查找作者" autocomplete="off">'+
      '<div class="ma-results" hidden></div></div></div>'+
      '<div class="ma-leaders"><span>高频署名</span>'+ranked.slice(0,3).map(authorButton).join('')+'</div>'+
      graph(M,root,all,partners)+
      '<div class="ma-across"><span>合作署名 <b>'+fmt(other.size)+'</b> 位，图中展示前 <b>'+partners.length+'</b> 位</span>'+
      btn('data-ma-catalog','全部 '+fmt(all.length)+' 篇 ↗')+'</div>'+
      caption('外圈姓名旁的数字及连向中心的线宽反映合著篇数。细弧表示三人共同署名过。点选外圈查合作论文，点中心看全部。')+
      '</section><section class="panel ma-focus"><div class="ma-pair"></div><div class="ma-evidence"></div></section></div>'+
      caption('作者按数据中的姓名识别，可能合并同名或拆分异写。搜索和高频署名仅保留年份、主题与标题条件。')+'</div>';
    const host=el.querySelector('.mac'), pair=host.querySelector('.ma-pair');
    const search=host.querySelector('input'), results=host.querySelector('.ma-results');
    const within=host.querySelector('.ma-search');
    const searchKeys=new Map();
    function suggest(){
      const query=lower(search.value.trim()).split(/\s+/);
      const hit=[];
      for(const id of ranked){
        if(!searchKeys.has(id))searchKeys.set(id,lower(names[id]));
        if(query.every(t=>searchKeys.get(id).includes(t)))hit.push(id);
        if(hit.length===8)break;
      }
      results.innerHTML=hit.length?hit.map(authorButton).join(''):caption('未找到匹配的作者');
      results.hidden=false;
    }
    search.oninput=search.onfocus=suggest;
    within.onfocusout=ev=>{if(!within.contains(ev.relatedTarget))results.hidden=true};
    // Retain input focus until the click reaches a result, including Safari.
    results.onmousedown=ev=>ev.preventDefault();
    within.onkeydown=ev=>{
      if(ev.key==='Escape'){results.hidden=true;search.blur()}
      else if(ev.key==='Enter'&&ev.target===search&&!results.hidden){
        ev.preventDefault();results.querySelector('button')?.click();
      }
      else if(['ArrowUp','ArrowDown'].includes(ev.key)){
        ev.preventDefault();ev.stopPropagation();
        if(results.hidden)suggest();
        const items=[search,...results.querySelectorAll('button')];
        items[(items.indexOf(ev.target)+(ev.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
      }
    };
    let peer=partners[0]?.[0]??-1,year=null;
    function detail(){
      const shared=peer===-1?all:other.get(peer), bins=new Map();
      shared.forEach(i=>bins.set(P[i][0],(bins.get(P[i][0])||0)+1));
      const max=Math.max(...bins.values(),1);
      host.querySelectorAll('[data-ma-peer]').forEach(n=>n.setAttribute('aria-pressed',String(+n.dataset.maPeer===peer)));
      host.querySelectorAll('[data-ma-edge]').forEach(n=>n.classList.toggle('ma-hot',+n.dataset.maEdge===peer));
      pair.innerHTML='<div class="ma-header"><h4>'+(peer===-1?'中心作者':'共同署名')+'</h4>'+
        (peer===-1?btn('data-ma-root="'+root+'"','联动此作者'):btn('data-ma-root="'+peer+'"','以合作者为中心 →'))+'</div>'+
        '<h3>'+e(names[root])+(peer===-1?'':' <em>×</em> '+e(names[peer]))+'</h3>'+
        '<div class="ma-score"><strong>'+fmt(shared.length)+'</strong>篇 <span>覆盖 '+bins.size+' 个年份</span></div>'+
        '<div class="ma-spark">'+years.map((y,k)=>{
          const num=bins.get(y)||0;
          return btn('data-ma-yr="'+y+'"','<i style="height:'+(100*num/max)+'%"></i>'+
            (yearLabel(k,years.length)?'<small>'+y+'</small>':''),
            'aria-label="'+y+' 年 '+num+' 篇" title="'+y+' 年 · '+num+' 篇" aria-pressed="'+(y===year)+'"'+(num?'':' disabled'));
        }).join('')+'</div>';
      bibliography(host.querySelector('.ma-evidence'),M,shared.filter(i=>year===null||P[i][0]===year),
        year===null?'全部年份':year+' 年 '+btn('data-ma-clear','×','aria-label="清除年份"'));
    }
    host.addEventListener('click',ev=>{
      const b=ev.target.closest('button');if(!b)return;
      const d=b.dataset;
      if('maRoot'in d)return M.pick({author:+d.maRoot});
      if('maCatalog'in d)return M.go('papers',{author:root});
      if('maPeer'in d){peer=+d.maPeer;year=null;detail()}
      if('maYr'in d||'maClear'in d){
        const next=+d.maYr;
        year=!next||year===next?null:next;detail();
        pair.querySelector('[data-ma-yr="'+next+'"]')?.focus({preventScroll:true});
      }
    });
    detail();
  };

  const sizes=['1 人','2 人','3 人','4–5 人','6 人及以上'];
  const group=n=>n>=6?4:n>=4?3:n-1;
  const colors=['#7d91be','#7bbfe9','#67d7b3','#baa6ff','#ffc282'];
  views.scale = (el,M) => {
    const {papers:P}=M.D, fmt=M.f, all=M.list();
    const years=yearsOf(M.S), rows=years.map(y=>({y,ids:[],counts:[0,0,0,0,0],sum:0}));
    const byYear=new Map(rows.map(x=>[x.y,x]));
    let known=0;
    for(const i of all){
      const p=P[i],n=p[2].length,row=byYear.get(p[0]);
      if(!n||!row)continue;
      row.ids.push(i);row.counts[group(n)]++;row.sum+=n;known++;
    }
    const valid=rows.filter(row=>row.ids.length);
    if(!known)return empty(el,M);
    const first=valid[0], last=valid.at(-1);
    let selected=last, bin=4, share=true;
    const amount=row=>bin<0?row.ids.length:row.counts[bin];
    const keyColor=()=>bin<0?'var(--accent)':colors[bin];
    const legend=sizes.map((l,j)=>btn('data-ma-bin="'+j+'"','<i></i>'+l,'style="--ma-c:'+colors[j]+'"')).join('');
    el.innerHTML='<div class="mac"><div class="ma-grid">'+
      '<section class="panel ma-figure"><div class="ma-header"><h3>每篇论文有多少人署名</h3>'+
      '<div class="ma-toggle">'+btn('data-ma-unit="share"','占比')+btn('data-ma-unit="count"','篇数')+'</div></div>'+
      '<div class="ma-legend">'+btn('data-ma-bin="-1"','全部')+legend+'</div>'+
      '<div class="ma-bars"></div><div class="ma-note"></div>'+
      caption('点选色块查看该年、该组的论文。占比按当年筛选后有署名的论文计算，空列表示无记录。')+
      '</section><section class="panel ma-focus"><div class="ma-header"><select aria-label="查看年份">'+
      valid.map(r=>'<option value="'+r.y+'">'+r.y+' 年</option>').join('')+'</select>'+btn('data-ma-limit','联动此年 →')+'</div>'+
      '<div class="ma-distribution"></div><div class="ma-evidence"></div></section></div>'+
      caption('按每篇论文的署名数量分组，合作规模无法直接说明机构数量。'+(all.length===known?'':('当前排除 '+fmt(all.length-known)+' 篇署名缺失的论文。')))+'</div>';
    const host=el.querySelector('.mac'), select=host.querySelector('select');
    const bars=host.querySelector('.ma-bars'), dist=host.querySelector('.ma-distribution');
    function trend(){
      const peak=Math.max(...rows.map(r=>r.ids.length)),step=Math.ceil(peak/4);
      const max=share?100:4*step;
      bars.innerHTML='<div class="ma-axis">'+[4,3,2,1,0].map(j=>'<div style="bottom:'+(j*25)+'%"><small>'+
        (share?j*25+'%':fmt(j*step))+'</small></div>').join('')+'</div><div class="ma-cols">'+
        rows.map((r,i)=>{
          const total=r.ids.length;
          const title=r.y+' 年 · '+fmt(total)+' 篇';
          return btn('data-ma-col="'+r.y+'"', r.counts.map((n,j)=>n?'<i data-ma-segment="'+j+'" style="--ma-c:'+colors[j]+
            ';height:'+(share?100*n/total:100*n/max)+'%" title="'+r.y+' 年 · '+sizes[j]+' · '+fmt(n)+' 篇 · '+pct(n,total)+'"></i>':'').join('')+
            (yearLabel(i,years.length)?'<small>'+r.y+'</small>':''),'title="'+title+'" aria-label="'+title+'"'+(total?'':' disabled'));
        }).join('')+'</div>';
      host.querySelectorAll('[data-ma-unit]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.maUnit==='share')===share)));
    }
    function detail(){
      const y=selected.y,total=selected.ids.length;
      select.value=String(y);
      dist.innerHTML='<div class="ma-score"><strong>'+fmt(total)+'</strong>篇 <span>篇均 '+(selected.sum/total).toFixed(2)+' 人</span></div>'+
        sizes.map((name,j)=>{
          const n=selected.counts[j];
          return btn('data-ma-bin="'+j+'"','<span>'+name+'</span><i><b style="width:'+(100*n/total)+'%"></b></i><span>'+fmt(n)+'</span><span>'+pct(n,total)+'</span>','style="--ma-c:'+colors[j]+'"');
        }).join('');
      host.querySelectorAll('[data-ma-bin]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.maBin===bin)));
      bars.querySelectorAll('[data-ma-col]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.maCol===y)));
      bars.querySelectorAll('[data-ma-segment]').forEach(b=>b.classList.toggle('ma-faint',bin>=0&&+b.dataset.maSegment!==bin));
      const shareAt=r=>amount(r)/r.ids.length;
      const comparison=bin<0 || !share ? r=>fmt(amount(r))+' 篇' : r=>pct(amount(r),r.ids.length);
      const delta=bin<0 || !share ? amount(last)-amount(first):100*(shareAt(last)-shareAt(first));
      const change=(delta>0?'+':'')+(bin<0||!share?fmt(delta)+' 篇':delta.toFixed(1)+' 个百分点');
      const label=bin<0?'所有规模':sizes[bin];
      host.querySelector('.ma-note').innerHTML='<span>'+label+' · '+first.y+(first===last?'':' — '+last.y)+'</span><div>'+
        '<strong>'+comparison(first)+'</strong>'+(first===last?'':' <em>→</em> <strong>'+comparison(last)+'</strong> <b>'+change+'</b>')+'</div>';
      host.style.setProperty('--ma-choice',keyColor());
      bibliography(host.querySelector('.ma-evidence'),M,selected.ids.filter(i=>bin<0||group(P[i][2].length)===bin),label);
    }
    select.onchange=()=>{selected=byYear.get(+select.value);detail()};
    host.addEventListener('click',ev=>{
      const b=ev.target.closest('button');if(!b)return;
      const d=b.dataset,restoreFocus=dist.contains(b);
      if('maLimit'in d)return M.pick({lo:selected.y,hi:selected.y});
      if('maCol'in d){
        selected=byYear.get(+d.maCol);
        const seg=ev.target.closest('[data-ma-segment]');
        if(seg)bin=+seg.dataset.maSegment;
      } else if('maBin'in d){
        bin=+d.maBin===bin?-1:+d.maBin;
      } else if('maUnit'in d){
        share=d.maUnit==='share';trend();
      } else return;
      detail();
      if(restoreFocus&&'maBin'in d)
        dist.querySelector('[data-ma-bin="'+d.maBin+'"]')?.focus({preventScroll:true});
    });
    trend();detail();
  };
})();
