// ACL Anthology can attach several award labels to the same paper. Group
// variants for navigation only, and keep every original name in the results.
(() => {
  'use strict';
  const views = (window.ML ||= {}).views ||= {};
  const kinds = [
    ['杰出论文', /^Outstanding Paper/i],
    ['领域主席奖与推荐', /^(SAC |Area Chair )/i],
    ['时间检验奖', /Test[ -]of[ -]Time/i],
    ['荣誉提名', /Honorable Mention/i],
    ['资源奖', /Resource/i],
    ['社会影响奖', /Social Impact/i],
    ['主题论文奖', /Theme/i],
    ['最佳论文', /^Best (Overall |Short |Long )?Paper/i],
    ['其他奖项', /.*/]
  ];
  const typeOf = name => kinds.findIndex(([,pattern]) => pattern.test(name));

  views.awards = (el,M) => {
    const {D,f,esc} = M;
    const records = [];
    for (const i of M.list()) {
      const labels = D.awards?.[i];
      if (!labels?.length) continue;
      const [year,title] = D.papers[i];
      records.push({i,year,title,labels,types:new Set(labels.map(typeOf))});
    }
    if (!records.length) {
      el.innerHTML='<p class="panel empty-note">当前范围内未找到带获奖标注的论文。可放宽年份、主题或题名筛选。书目未标注的论文仍可能获奖。</p>';
      return;
    }
    records.sort((a,b)=> b.year-a.year || b.labels.length-a.labels.length || a.i-b.i);
    const multi=records.filter(r=>r.labels.length>1);
    let onlyMulti=false, kind=null, year=null, page=0;
    const perPage=3;
    const first=records.at(-1).year,last=records[0].year;
    const years=Array.from({length:last-first+1},(_,i)=>first+i);

    el.innerHTML=`<div class="awa">
      <div class="awa-grid">
        <section class="panel awa-bytype">
          <div class="awa-head"><h3>按奖项归类</h3><button type="button" data-aw="multi" aria-pressed="false" ${multi.length?'':'disabled'}>仅看多项标注</button></div>
          <div class="awa-counts" aria-live="polite"></div>
          <div class="awa-types"></div>
          <p>按原始奖名合并同类表述。每篇在同一类只计一次，可同时计入多类。</p>
        </section>
        <div class="awa-results">
          <section class="panel">
            <div class="awa-head"><h3 class="awa-name"></h3><select aria-label="筛选论文发表年"></select></div>
            <div class="awa-plot"></div>
          </section>
          <section class="panel awa-source">
            <div class="awa-head"><h3 aria-live="polite"></h3>
              <div class="awa-page"><button type="button" data-aw="prev" aria-label="上一页获奖论文">‹</button><span></span><button type="button" data-aw="next" aria-label="下一页获奖论文">›</button></div>
            </div>
            <div class="awa-papers"></div>
          </section>
        </div>
      </div>
      <p class="awa-note">按论文发表年统计，追授的奖项也归入原发表年。ACL Anthology 的奖项标注覆盖不一，未标注不代表未获奖。</p>
    </div>`;

    const root=el.querySelector('.awa');
    const find=s=>root.querySelector(s);
    const choose=find('select');
    let filtered=[], shown=[];
    function categories() {
      const source=onlyMulti?multi:records;
      const counts=kinds.map(([name],k)=>({name,k,n:source.filter(r=>r.types.has(k)).length})).filter(r=>r.n).sort((a,b)=>b.n-a.n);
      find('[data-aw="multi"]').setAttribute('aria-pressed',String(onlyMulti));
      const n=source.reduce((sum,r)=>sum+r.labels.length,0);
      find('.awa-counts').innerHTML=`<strong>${f(source.length)} 篇</strong><span>共 ${f(n)} 条标注 · ${f(multi.length)} 篇有多项</span>`;
      find('.awa-types').innerHTML=[{k:-1,name:'全部奖项',n:source.length},...counts].map(row=>
        `<button type="button" data-aw-kind="${row.k}"><span>${row.name}</span><em>${f(row.n)}</em>
           <i><b style="width:${row.n/source.length*100}%"></b></i></button>`
      ).join('');
      filterKind();
    }
    function filterKind() {
      const source=onlyMulti?multi:records;
      filtered=kind===null?source:source.filter(r=>r.types.has(kind));
      root.querySelectorAll('[data-aw-kind]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.awKind===(kind??-1))));
      const counts=years.map(y=>filtered.filter(r=>r.year===y).length);
      const high=Math.max(...counts);
      const tick=Math.max(1,Math.ceil(years.length/6));
      find('.awa-name').textContent=(kind===null?'全部奖项':kinds[kind][0])+' · '+f(filtered.length)+' 篇';
      choose.innerHTML='<option value="">全部发表年</option>'+years.map((y,i)=>counts[i]?`<option value="${y}">${y} 年 · ${counts[i]} 篇</option>`:'').reverse().join('');
      find('.awa-plot').innerHTML=years.map((y,i)=>{
        const n=counts[i], text=y+' 年发表 · '+n+' 篇有标注';
        const label=i===years.length-1 || (i%tick===0 && years.length-1-i>=tick*.8);
        return `<button type="button" aria-label="${text}" data-aw-year="${y}" ${n?'':'disabled'}>
          <i style="height:${100*n/high}%"></i>${n===high?'<strong>'+n+'</strong>':''}
          ${label?'<small>'+y+'</small>':''}<span>${y} · ${n} 篇</span></button>`;
      }).join('');
      filterYear(null);
    }
    function filterYear(y) {
      year=y;page=0;
      choose.value=year??'';
      root.querySelectorAll('[data-aw-year]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.awYear===year)));
      shown=year===null?filtered:filtered.filter(r=>r.year===year);
      results();
    }
    function results() {
      const pages=Math.ceil(shown.length/perPage);
      find('.awa-source h3').textContent=(year===null?'论文与奖项原名':year+' 年发表')+' · '+f(shown.length)+' 篇';
      find('.awa-page').hidden=pages<2;
      find('.awa-page span').textContent=(page+1)+' / '+pages;
      find('[data-aw="prev"]').disabled=page===0;
      find('[data-aw="next"]').disabled=page+1>=pages;
      find('.awa-papers').innerHTML=shown.slice(page*perPage,page*perPage+perPage).map(r=>{
        const names=r.labels.map(s=>`<span class="${kind===null||typeOf(s)===kind?'awa-hit':''}">${esc(s)}</span>`).join(' · ');
        return `<button type="button" data-aw-paper="${r.i}"><time>${r.year}</time><span><b lang="en">${esc(r.title)}</b><small lang="en">${names}</small></span><i aria-hidden="true">↗</i></button>`;
      }).join('');
    }
    choose.onchange=()=>filterYear(+choose.value||null);
    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||b.disabled)return;
      const d=b.dataset;
      if('awPaper' in d)return M.paper(+d.awPaper);
      if('awKind' in d){kind=+d.awKind<0?null:+d.awKind;filterKind();return;}
      if('awYear' in d){filterYear(+d.awYear===year?null:+d.awYear);return;}
      if(d.aw==='multi'){onlyMulti=!onlyMulti;kind=null;categories();return;}
      if(d.aw==='prev'||d.aw==='next'){page+=d.aw==='prev'?-1:1;results();}
    };
    categories();
  };
})();
