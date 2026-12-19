(() => {
  'use strict';

  // Title-only, document-frequency counts. A removed token is a boundary,
  // so "learning in networks" never creates the bigram "learning networks".
  const skip = new Set(('a an and as at be by can do does for from has have how in into is it its of on or our that the their this to are was were using use with without towards toward through via over than when why what which where we you your who whose not all between under out up beyond more no if too vs while yet about some so any new based approach').split(/\s+/));
  const normalize = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const usable = t => t.length >= 2 && /[a-z]/.test(t) && !skip.has(t);
  function counts(rows, size) {
    const totals = new Map(), seen = new Set();
    for (const r of rows) {
      seen.clear();
      let prev = '';
      for (const t of r.text.split(' ')) {
        if (!usable(t)) { prev = ''; continue; }
        if (size !== 2) seen.add(t);
        if (prev && size !== 1) seen.add(prev + ' ' + t);
        prev = t;
      }
      for (const t of seen) totals.set(t, (totals.get(t) || 0) + 1);
    }
    return totals;
  }
  const withWord = (rows, t) => rows.filter(r => r.text.includes(' ' + t + ' '));
  function sample(M) {
    return M.list().map(i => {
      const [year, title] = M.D.papers[i];
      return {i, year, text: ' ' + normalize(title) + ' '};
    });
  }
  const rate = (n, total) => total ? 100 * n / total : 0;
  const pct = value => value > 0 && value < .01 ? '<0.01%' : value.toFixed(2) + '%';
  const delta = d => (d > 0 ? '+' : d < 0 ? '−' : '') + (d && Math.abs(d) < .01 ? '&lt;0.01' : Math.abs(d || 0).toFixed(2));
  const range = (a,b) => a === b ? String(a) : a+'–'+b;
  const byCount = (a,b) => b.n - a.n || a.t.localeCompare(b.t);
  const sortRows = (a,b) => b.year - a.year || a.i - b.i;
  const get = (root, selector) => root.querySelector(selector);
  const btn = (text, key, value, active = false) => '<button type="button" data-lx-'+key+'="'+value+'" aria-pressed="'+active+'">'+text+'</button>';
  const press = (root,k,fn) => root.querySelectorAll('[data-lx-'+k+']').forEach(b => {
    const value = b.getAttribute('data-lx-'+k);
    b.onclick = () => {
      fn(value);
      if(!b.isConnected) get(root,'[data-lx-'+k+'="'+value+'"]')?.focus({preventScroll:true});
    };
  });
  const empty = msg => '<div class="lx-empty">'+msg+'</div>';
  const noRows = '<div class="panel lx">'+empty('没有符合筛选条件的论文，请扩大年份范围或清除筛选。')+'</div>';
  const pageSize = 9, perSheet = 3;
  const session = new WeakMap();
  function remember(M) {
    if (!session.has(M.D)) session.set(M.D, {});
    return session.get(M.D);
  }
  function pager(page, k, total, label) {
    const n = Math.ceil(total / k);
    if (n <= 1) return '';
    const move = (v,title,disabled) => '<button type="button" data-lx-page="'+v+'" aria-label="'+label+title+'" '+(disabled?'disabled':'')+'>'+(v<0?'‹':'›')+'</button>';
    return '<div class="lx-pager">'+move(-1,'上一页',!page)+'<span>'+(page+1)+' / '+n+'</span>'+move(1,'下一页',page>=n-1)+'</div>';
  }

  // Match the same token boundaries as normalize(), even across a hyphen.
  function marked(M, title, words) {
    const re = new RegExp('(^|[^a-z0-9])(' + words.map(w => w.replace(/ /g,'[^a-z0-9]+')).join('|')+ ')(?=$|[^a-z0-9])','ig');
    let last=0, html='';
    for (const hit of title.matchAll(re)) {
      const a = hit.index + hit[1].length;
      html += M.esc(title.slice(last, a))+'<mark>'+M.esc(hit[2])+'</mark>';
      last = hit.index + hit[0].length;
    }
    return html + M.esc(title.slice(last));
  }
  function evidence(host, M, words, denom, matched) {
    const {lo,hi}=M.S, span=hi-lo+1;
    const years=Array.from({length:span}, (_,k)=>({y:lo+k,n:0,h:0}));
    denom.forEach(r=>years[r.year-lo].n++);
    matched.forEach(r=>years[r.year-lo].h++);
    matched.sort(sortRows);
    const max = Math.max(...years.map(x=>rate(x.h,x.n)),.01);
    let year=null, page=0;
    const describe = x => x.y+' 年 · '+(x.n?M.f(x.h)+' / '+M.f(x.n)+' 篇 · '+pct(rate(x.h,x.n)):'无样本');
    const label = words.length===1 ? '占当年筛选论文的比例' : '占当年含中心词论文的比例';
    host.innerHTML='<div class="lx-series"><div class="lx-barhead"><strong>年度占比</strong><span>'+label+'</span></div>'+
      '<div class="lx-cursor"></div>'+
      '<div class="lx-plot" role="group" aria-label="'+label+'，点击年份筛选论文">'+
      '<div class="lx-y"><span>'+pct(max)+'</span><span>0%</span></div><div class="lx-cols">'+
      years.map(x=>'<button type="button" data-lx-year="'+x.y+'" aria-pressed="false" aria-label="'+describe(x)+'" '+(!x.n?'disabled':'')+'><i style="height:'+100*rate(x.h,x.n)/max+'%"></i></button>').join('')+
      '</div></div><div class="lx-x"><span>'+lo+'</span>'+(years.some(x=>!x.n)?'<span>斜线区无样本</span>':'')+(span>1?'<span>'+hi+'</span>':'')+'</div>'+
      (span>1?'<select class="lx-pickyear" aria-label="按年份查看论文"><option value="">全部年份</option>'+years.filter(x=>x.n).map(x=>'<option value="'+x.y+'">'+describe(x)+'</option>').join('')+'</select>':'')+'</div>'+
      '<div class="lx-records"></div>';
    const rec = get(host,'.lx-records');
    function readout(y) {
      const x=y==null?null:years[y-lo];
      get(host,'.lx-cursor').textContent=x?describe(x):range(lo,hi)+' 年 · '+M.f(matched.length)+' / '+M.f(denom.length)+' 篇 · '+pct(rate(matched.length,denom.length));
    }
    function renderList() {
      const data=year==null?matched:matched.filter(r=>r.year===year);
      rec.innerHTML='<div class="lx-recordhead"><h4 aria-live="polite">'+(year==null?'相关论文':year+' 年')+' · '+M.f(data.length)+' 篇</h4>'+
        (year==null?'':btn('全部年份','clear',1))+pager(page,perSheet,data.length,'论文')+'</div>'+
        (data.length?data.slice(page*perSheet,(page+1)*perSheet).map(({i,year:y})=>{
          const title=M.D.papers[i][1];
          return '<button type="button" data-lx-paper="'+i+'" title="'+M.esc(title).replaceAll('"','&quot;')+'"><small>'+y+'</small><span>'+marked(M,title,words)+'</span></button>';
        }).join(''):empty('该年没有命中论文。'));
      press(rec,'page',v=>{page+=+v;renderList()});
      press(rec,'paper',i=>M.paper(+i));
      press(rec,'clear',()=>choose(null));
    }
    function choose(y) {
      year=year===y?null:y; page=0;
      if(picker)picker.value=year??'';
      host.querySelectorAll('[data-lx-year]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.lxYear===year)));
      readout(year);renderList();
    }
    const picker=get(host,'.lx-pickyear');
    if(picker)picker.onchange=e=>choose(e.target.value?+e.target.value:null);
    host.querySelectorAll('[data-lx-year]').forEach(b=>{
      b.onpointerenter=b.onfocus=()=>readout(+b.dataset.lxYear);
      b.onpointerleave=b.onblur=()=>readout(year);
      b.onclick=()=>choose(+b.dataset.lxYear);
    });
    readout(null);renderList();
  }

  function layout(el, header) {
    el.innerHTML='<div class="lx"><div class="lx-grid"><section class="panel lx-main">'+header+
      '<div class="lx-ranking"></div></section><section class="panel lx-side"></section></div></div>';
  }
  const titleNote='以空格、连字符等分隔英文词，不区分大小写，去除停用词、纯数字和单字符，保留原词形。双词只取相邻两词，同篇去重。';
  function termView(el,M) {
    const rows=sample(M), history=remember(M), {lo,hi}=M.S;
    if(!rows.length){el.innerHTML=noRows;return}
    const years=[...new Set(rows.map(r=>r.year))].sort((a,b)=>a-b);
    const periods=years.length>1;
    let cut=years[Math.max(1,years.length-Math.min(3,Math.floor(years.length/2)))];
    let size=2, sort=periods?'rise':'freq', q='', page=0, chosen='', stats=[], leftN,rightN, threshold;
    const switcher= (labels,active,key)=>'<div class="lx-switch">'+labels.map(([label,k])=>btn(label,key,k,k===active)).join('')+'</div>';
    layout(el,'<div class="lx-head"><h3>标题中的术语</h3><div class="lx-gran"></div></div>'+
      '<div class="lx-options">'+(periods?'<select aria-label="选择前后期分界">'+years.slice(1).map(y=>'<option value="'+y+'" '+(y===cut?'selected':'')+'>'+range(lo,y-1)+'  →  '+range(y,hi)+'</option>').join('')+'</select>':'<span>可用年份仅 '+years[0]+' 年</span>')+
      '<input type="search" aria-label="筛选术语" placeholder="筛选术语" autocapitalize="off"></div><div class="lx-orders"></div>');
    const ranking=get(el,'.lx-ranking'), side=get(el,'.lx-side');
    function compute() {
      const first=periods?rows.filter(r=>r.year<cut):[];
      const second=periods?rows.filter(r=>r.year>=cut):rows;
      leftN=first.length;rightN=second.length;
      const earlier=counts(first,size), later=counts(second,size);
      stats=[];
      for(const t of new Set([...earlier.keys(),...later.keys()])) {
        const a=earlier.get(t)||0,b=later.get(t)||0,early=rate(a,leftN),late=rate(b,rightN);
        stats.push({t,a,b,n:a+b,early,late,d:late-early});
      }
      threshold=Math.min(10,Math.ceil(rows.length/400));
      if(size===2 && !stats.length && !get(el,'.lx-gran').innerHTML){size=1;return compute()}
      if(!stats.some(r=>r.n>=threshold))threshold=1;
      if(sort==='rise' && !stats.some(r=>r.d>0 && r.n>=threshold))sort='freq';
      get(el,'.lx-gran').innerHTML=switcher([['单词',1],['双词',2]],size,'size');
      press(get(el,'.lx-gran'),'size',v=>{if(size===+v)return;size=+v;page=0;compute()});
      render();
    }
    function render() {
      const limit=q?1:threshold;
      const filters={rise:r=>r.d>0,fall:r=>r.d<0,fresh:r=>!r.a,freq:()=>true};
      const matches=stats.filter(r=>r.n>=limit&&filters[sort](r)&&(!q||r.t.includes(q)));
      matches.sort(sort==='freq'? byCount :(a,b)=>(sort==='fall'?1:-1)*(a.d-b.d)||byCount(a,b));
      const visible=matches.slice(page*pageSize,(page+1)*pageSize);
      const top = Math.max(...visible.map(r=>Math.max(r.early,r.late)),.01);
      const options=get(el,'.lx-orders');
      options.innerHTML=periods?switcher([['上升','rise'],['下降','fall'],['仅后期','fresh'],['高频','freq']],sort,'order'):'';
      press(options,'order',v=>{sort=v;page=0;render()});
      const header='<div class="lx-rankline lx-column"><span>术语</span><span></span>'+(periods?'<span>前期</span><span>后期</span><span>百分点</span>':'<span>篇数</span><span>占比</span>')+'</div>';
      const lines=visible.map((r,i)=>{
        const a=100*r.early/top,b=100*r.late/top;
        return '<button type="button" data-lx-term="'+i+'" class="lx-rankline" title="'+r.t+' · '+M.f(r.n)+' 篇">'+
          '<b>'+r.t+'</b><span class="lx-gauge"><i style="left:'+Math.min(a,b)+'%;width:'+Math.abs(a-b)+'%"></i>'+
          (periods?'<em style="left:'+a+'%"></em>':'')+'<u style="left:'+b+'%"></u></span>'+
          (periods?'<span>'+pct(r.early)+'</span><span>'+pct(r.late)+'</span><strong class="'+(r.d<0?'lx-down':'')+'">'+delta(r.d)+'</strong>':'<span>'+M.f(r.n)+'</span><span>'+pct(r.late)+'</span>')+'</button>';
      }).join('');
      ranking.innerHTML='<div class="'+(periods?'lx-twice':'lx-once')+'">'+header+(lines||empty('无匹配术语，请换一个词或切换排序。'))+'</div>'+
        '<div class="lx-foot"><span>至少 '+limit+' 篇 · '+M.f(matches.length)+' 个术语</span>'+pager(page,pageSize,matches.length,'术语')+'</div>'+
        '<p class="lx-caption">'+(periods?'空心点和实心点表示前、后期论文占比。仅后期指前期未出现。':'该筛选只覆盖一年，按篇数排序。')+ titleNote +'</p>';
      function choose(index) {
        const r=visible[index]||visible[0];
        if(!r){side.innerHTML=empty('选取术语，查看年度变化和论文。');return}
        chosen=r.t;
        ranking.querySelectorAll('[data-lx-term]').forEach((b,i)=>b.setAttribute('aria-pressed',String(r===visible[i])));
        side.innerHTML='<div class="lx-focus"><div class="lx-head"><h3>'+r.t+'</h3>'+btn('看共现 ↗','jump',1)+'</div>'+
          '<div class="lx-meta">'+(periods?'前期 <b>'+M.f(r.a)+' / '+M.f(leftN)+'</b> 篇　→　后期 <b>'+M.f(r.b)+' / '+M.f(rightN)+'</b> 篇':'共 <b>'+M.f(r.n)+'</b> 篇')+'</div></div><div class="lx-proof"></div>';
        press(side,'jump',()=>{history.next=r.t;M.go('pairs',{})});
        evidence(get(side,'.lx-proof'),M,[r.t],rows,withWord(rows,r.t));
      }
      press(ranking,'term',i=>choose(+i));
      press(ranking,'page',v=>{page+=+v;render()});
      choose(visible.findIndex(r=>r.t===chosen));
    }
    if(periods)get(el,'.lx-options select').onchange=e=>{cut=+e.target.value;page=0;compute()};
    get(el,'.lx-options input').oninput=e=>{q=normalize(e.target.value);page=0;render()};
    compute();
  }

  // Count only the active word's neighbourhood. No all-to-all pair matrix.
  function pairView(el,M) {
    const rows=sample(M), history=remember(M);
    if(!rows.length){el.innerHTML=noRows;return}
    const totals=counts(rows,0), query=normalize(M.S.q);
    if(!totals.size){el.innerHTML='<div class="panel lx">'+empty('选中论文没有符合规则的英文术语。')+'</div>';return}
    const suggestions={iclr:['representation learning','neural networks','language models'],icml:['optimization','gradient descent','reinforcement learning'],neurips:['diffusion','neural networks','reinforcement learning']};
    const preferred=(suggestions[M.D.key] || []).find(t=>(totals.get(t)||0)>=Math.min(10,Math.ceil(rows.length/100)));
    let top='';
    for(const [t,n] of totals)if(n>(totals.get(top)||0))top=t;
    let centre=[history.next,query,preferred,top].find(t=>totals.has(t));
    delete history.next;
    let mode='count', neighbour='', page=0, eligible=[], origin=[], kind=1, min;
    layout(el,'<div class="lx-head"><h3>同一标题中的搭配</h3><div class="lx-sort"></div></div>'+
      '<div class="lx-options lx-fork-options"><details class="lx-choose"><summary></summary><div class="lx-menu">'+
      '<input type="search" placeholder="搜索单词或双词" aria-label="搜索中心词"><div class="lx-hits"></div></div></details>'+
      '<div class="lx-switch"></div></div>');
    const ranking=get(el,'.lx-ranking'), side=get(el,'.lx-side'), select=get(el,'.lx-choose'), search=get(select,'input');
    function setCentre(t) {
      select.open=false;centre=t;page=0;kind=1;neighbour='';group();
      get(select,'summary').focus({preventScroll:true});
    }
    function autocomplete() {
      const q=normalize(search.value), hits=[];
      for(const [t,n] of totals) {
        if(q && !t.includes(q))continue;
        if(hits.length===9 && t!==q && n<hits[8].n)continue;
        hits.push({t,n});
        hits.sort((a,b)=> Number(b.t===q)-Number(a.t===q)||byCount(a,b));
        if(hits.length>9)hits.pop();
      }
      const results=get(select,'.lx-hits');
      results.innerHTML=hits.map(({t,n},i)=>btn('<b>'+t+'</b><span>'+M.f(n)+'</span>','hit',i,t===centre)).join('')||empty('没有匹配词。');
      press(results,'hit',i=>setCentre(hits[i].t));
    }
    select.ontoggle=()=>{if(select.open){search.value='';autocomplete();search.focus({preventScroll:true})}};
    select.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();select.open=false;get(select,'summary').focus({preventScroll:true})}
      if(e.key==='Enter'&&e.target===search){e.preventDefault();get(select,'.lx-hits button')?.click()}
    };
    select.onfocusout=e=>{if(e.relatedTarget&&!select.contains(e.relatedTarget))select.open=false};
    search.oninput=autocomplete;
    function group(keepPair=false) {
      origin=withWord(rows, centre);
      get(select,'summary').textContent='中心词　'+centre;
      const forbidden = new Set(centre.split(' ')), shared=counts(origin,kind);
      const all=[];
      for(const [t,n] of shared) {
        if(t.split(' ').some(w=>forbidden.has(w)))continue;
        const base=totals.get(t), union=origin.length+base-n;
        all.push({t,n,base,union,j:n/union});
      }
      min=Math.min(5,Math.ceil(origin.length/100));
      if(!all.some(r=>r.n>=min) || (keepPair&&all.some(r=>r.t===neighbour&&r.n<min)))min=1;
      eligible=all.filter(r=>r.n>=min);
      const options=get(el,'.lx-fork-options .lx-switch');
      options.innerHTML=btn('搭配单词','kind',1,kind===1)+btn('搭配双词','kind',2,kind===2);
      press(options,'kind',v=>{kind=+v;page=0;group()});
      order(keepPair);
    }
    function order(keepPair=false) {
      const head=get(el,'.lx-sort');
      head.innerHTML='<div class="lx-switch">'+btn('共现篇数','order','count',mode==='count')+btn('交并比','order','jac',mode==='jac')+'</div>';
      press(head,'order',m=>{mode=m;page=0;order()});
      eligible.sort(mode==='count'?byCount:(a,b)=>b.j-a.j||byCount(a,b));
      if(keepPair)page=Math.floor(Math.max(0,eligible.findIndex(r=>r.t===neighbour))/pageSize);
      draw();
    }
    function draw() {
      const shown=eligible.slice(page*pageSize,(page+1)*pageSize), h=shown.length*42;
      const value=r=>mode==='count'?r.n:r.j;
      const step=eligible.length?value(eligible[0]):1;
      const svg='<div class="lx-stream" style="height:'+h+'px"><svg viewBox="0 0 180 '+h+'" preserveAspectRatio="none" aria-hidden="true"><defs>'+
        '<linearGradient id="lx-fibre" gradientUnits="userSpaceOnUse" x1="0" x2="180"><stop stop-color="var(--accent)"/><stop offset="1" stop-color="#9da8ff"/></linearGradient></defs>'+
        shown.map((r,i)=>'<path data-lx-flow="'+i+'" d="M0 '+h/2+' C84 '+h/2+' 94 '+(i*42+21)+' 180 '+(i*42+21)+'" stroke="url(#lx-fibre)" stroke-width="'+Math.max(1,20*value(r)/step)+'" fill="none"/>').join('')+'</svg></div>';
      const targets=shown.map((r,i)=>btn('<b>'+r.t+'</b><span>'+(mode==='count'?M.f(r.n):pct(100*r.j))+'</span>','node',i)).join('');
      ranking.innerHTML=(shown.length?'<div class="lx-fork"><div class="lx-src"><b>'+centre+'</b><span>'+M.f(origin.length)+' 篇</span></div>'+svg+'<div class="lx-targets">'+targets+'</div></div>':
        empty('没有符合条件的搭配。可换一个中心词或词长。'))+
        '<div class="lx-foot"><span>至少共现 '+min+' 篇 · '+M.f(eligible.length)+' 个搭配</span>'+pager(page,pageSize,eligible.length,'搭配')+'</div>'+
        '<p class="lx-caption">连线越宽，'+(mode==='count'?'同现篇数越多':'交并比越高')+'。交并比为同现篇数除以至少含一方的篇数。排除与中心词共享单词的搭配，单篇可有多组搭配。'+titleNote+'</p>';
      function choose(i) {
        const r=shown[i]||shown[0];
        if(!r) {side.innerHTML=empty('选取一个搭配，查看共同出现的论文。');return}
        neighbour=r.t;
        ranking.querySelectorAll('[data-lx-node]').forEach((b,j)=>b.setAttribute('aria-pressed',String(r===shown[j])));
        ranking.querySelectorAll('[data-lx-flow]').forEach((b,j)=>b.setAttribute('opacity',r===shown[j]?'.94':'.32'));
        side.innerHTML='<div class="lx-focus"><div class="lx-head"><h3>'+centre+' <span>×</span> '+r.t+'</h3>'+btn('交换中心','swap',1)+'</div>'+
          '<div class="lx-meta">共现 <b>'+M.f(r.n)+'</b> 篇　交并比 <b>'+pct(r.j*100)+'</b>（'+M.f(r.n)+' / '+M.f(r.union)+'）</div></div><div class="lx-proof"></div>';
        press(side,'swap',()=>{
          const prev=centre;centre=r.t;kind=prev.includes(' ')?2:1;neighbour=prev;
          group(true);
        });
        evidence(get(side,'.lx-proof'),M,[centre,r.t],origin,withWord(origin,r.t));
      }
      press(ranking,'node',j=>choose(+j));
      press(ranking,'page',v=>{page+=+v;draw()});
      choose(shown.findIndex(r=>r.t===neighbour));
    }
    group();
  }

  const ml=window.ML ||= {};
  const views=ml.views ||= {};
  views.terms=termView;
  views.pairs=pairView;
})();
