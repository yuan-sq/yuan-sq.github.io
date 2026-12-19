// Main-conference long and short papers, tagged by ACL Anthology volume.
(() => {
  'use strict';
  const views = (window.ML ||= {}).views ||= {};
  const names = {l:'长文', s:'短文'}, types = Object.keys(names);
  const perPage = 4;
  const pct = rate => rate === null ? '—' : rate.toFixed(2)+'%';

  // Match token boundaries used by the title dictionary, even across hyphens.
  function markTitle(text, terms, esc) {
    const tokens = Array.from(text.matchAll(/[a-zA-Z0-9]+/g));
    let last=0, html='';
    for (let i=0; i<tokens.length; i++) {
      for (let length=Math.min(tokens.length-i,4); length; length--) {
        const words=tokens.slice(i,i+length).map(m=>m[0].toLowerCase()).join(' ');
        if (!terms.has(words)) continue;
        const end=tokens[i+length-1], pos=end.index+end[0].length;
        html+=esc(text.slice(last,tokens[i].index))+'<mark>'+esc(text.slice(tokens[i].index,pos))+'</mark>';
        last=pos; i+=length-1;
        break;
      }
    }
    return html+esc(text.slice(last));
  }

  // Keep whole denominators, including papers that fail every topic test.
  function index(D) {
    const group=()=>({n:0, hits:D.topics.map(()=>[])});
    const rows=Array.from({length:D.last-D.first+1},(_,i)=>({year:D.first+i,l:group(),s:group()}));
    D.papers.forEach((paper,id)=>{
      const type=D.formats?.[id], row=rows[paper[0]-D.first];
      if (!row||!types.includes(type)) return;
      const set=row[type];set.n++;
      D.topics.forEach((_,t)=>{if (paper[4]&(1<<t)) set.hits[t].push(id);});
    });
    // Keep the two joint volumes as gaps on the time axis, not as 0% points.
    const available=rows.filter(r=>r.l.n&&r.s.n);
    return {available,rows:available.length?rows.slice(available[0].year-D.first,available.at(-1).year-D.first+1):[]};
  }

  function ticks(high, share) {
    const target=Math.max(high/4,share ? .01 : 1);
    const decade=10**Math.floor(Math.log10(target));
    const step=decade*[1,2,2.5,5,10].find(x=>x*decade>=target && (share||Number.isInteger(x*decade)));
    const n=Math.max(2,Math.ceil(high/step));
    return Array.from({length:n+1},(_,i)=>+(step*i).toFixed(3));
  }

  views.formats = (el,M) => {
    const {D,S,esc,f}=M, {rows,available}=index(D);
    if (!available.length) {
      el.innerHTML='<p class="empty-note">没有可区分长短文的主会记录。</p>';return;
    }
    const at=y=>rows[y-rows[0].year];
    const requested=S.hi??D.last;
    const nearest=available.reduce((prev,r)=>Math.abs(r.year-requested)<=Math.abs(prev.year-requested)?r:prev);
    let year=nearest.year, topic=D.topics[S.topic]?S.topic:0;
    let type='l', share=true, page=0;
    const stats=g=>({total:g.n, ids:g.hits[topic], n:g.hits[topic].length,
      rate:g.n?100*g.hits[topic].length/g.n:null});
    const label=t=>`<span class="af-kind af-${t}"><i></i>${names[t]}</span>`;
    const termOptions=D.topics.map((t,i)=>`<option value="${i}" ${topic===i?'selected':''}>${esc(t.name)}</option>`).join('');
    el.innerHTML=`<div class="af">
      <div class="af-grid">
        <section class="panel af-analysis">
          <div class="af-row">
            <h3>同一主题在长短文中的变化</h3>
            <div class="af-unit" role="group" aria-label="纵轴指标">
              <button type="button" data-af-unit="share">组内占比</button><button type="button" data-af-unit="count">篇数</button>
            </div>
          </div>
          <div class="af-row af-key">
            <select aria-label="长短文对照主题" class="af-topic">${termOptions}</select>
            <div>${label('l')}${label('s')}</div>
          </div>
          <div class="af-plot" role="group" aria-label="点选年份查看长短文对照"></div>
          <div class="af-row af-yearbar">
            <select aria-label="对照年份" class="af-year">${available.map(r=>`<option value="${r.year}" ${r.year===year?'selected':''}>${r.year} 年</option>`).join('')}</select>
            <strong class="af-gap" aria-live="polite"></strong>
          </div>
          <p class="af-desc"></p>
        </section>
        <section class="panel af-details">
          <h3 class="af-title"></h3>
          <div class="af-choose" role="group" aria-label="选择对应论文类型"></div>
          <div class="af-evidence"></div>
        </section>
      </div>
      <p class="af-note">仅比较 ACL 主会论文集明确标注长文、短文两个分卷的 ${available.length} 年。2019、2020 年合卷，图中留空。组内占比为该年该类标题命中篇数除以该类收录总数。
        本页独立选择主题与年份，不应用作者或标题筛选。</p>
    </div>`;
    const root=el.querySelector('.af'), get=q=>root.querySelector(q);
    const plot=get('.af-plot');
    function graph(){
      root.querySelectorAll('[data-af-unit]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.afUnit==='share')===share));
      const value=g=>!g.n?null:share?stats(g).rate:g.hits[topic].length;
      const peak=Math.max(...available.flatMap(r=>types.map(t=>value(r[t]))));
      const scale=ticks(peak,share), max=scale.at(-1);
      const grid=scale.map(v=>`<div class="af-tick" style="bottom:${v*100/max}%"><small>${share?v+'%':f(v)}</small></div>`).join('');
      const lines=types.map(t=>{
        let active=false, path='';
        rows.forEach((r,i)=>{
          const v=value(r[t]);
          if (!r.l.n||!r.s.n) {active=false;return;}
          path+=(active?'L':'M')+(i+.5)*100/rows.length+','+100*(1-v/max);
          active=true;
        });
        return `<path class="af-${t}" d="${path}" stroke="var(--af-color)" stroke-width="2.3" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>`;
      }).join('');
      const targets=rows.map((r,i)=>{
        if (!r.l.n||!r.s.n) return `<div class="af-break" aria-label="${r.year} 年合卷">${r.year===2019?'<span>合卷</span>':''}</div>`;
        const edge=i===0||i===rows.length-1;
        const tick=edge||r.year%2===0;
        const hint=r.year+' 年，'+types.map(t=>{
          const g=stats(r[t]);return names[t]+(g.total?f(g.n)+' / '+f(g.total)+' 篇，'+pct(g.rate):'无记录');
        }).join('，');
        const markers=types.map(t=>{
          const v=value(r[t]);return v===null?'':`<i class="af-${t}" style="bottom:${v*100/max}%"></i>`;
        }).join('');
        const minor=!edge&&r.year%6!==0;
        return `<button type="button" data-af-year="${r.year}" aria-label="${hint}" title="${hint}">${markers}${tick?`<small class="${minor?'af-minor':''}">${r.year}</small>`:''}</button>`;
      }).join('');
      plot.innerHTML=grid+`<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg><div class="af-years">${targets}</div>`;
    }

    function detail(){
      const row=at(year), l=stats(row.l), s=stats(row.s);
      get('.af-year').value=year;
      root.querySelectorAll('[data-af-year]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.afYear===year));
      const diff=share?l.rate-s.rate:l.n-s.n;
      const number=Math.abs(diff), same=number<(share ? .005 : 1);
      const leader=diff>0?'l':'s', gap=get('.af-gap');
      if (!l.total||!s.total) gap.textContent='该年缺少可对照的类别';
      else if (same) gap.textContent=share?'两类占比持平':'两类篇数相同';
      else gap.innerHTML=`<b class="af-${leader}">${names[leader]}</b>${share?'占比高 '+number.toFixed(2)+' 个百分点':'多 '+f(number)+' 篇'}`;
      const picked=esc(D.topics[topic].name);
      const reversed=(l.rate-s.rate)*(l.n-s.n)<0;
      const insight=reversed?`本年${l.n>s.n?'长文':'短文'}命中篇数更多，${l.n>s.n?'短文':'长文'}组内占比更高。`:'';
      get('.af-desc').textContent=insight+'点选年份，再选长文或短文查看论文。';
      get('.af-title').innerHTML=`${year} 年 · ${picked}`;
      get('.af-choose').innerHTML=types.map(t=>{
        const g=stats(row[t]);
        return `<button type="button" class="af-${t}" data-af-type="${t}" aria-pressed="${type===t}">
          ${label(t)}<strong>${pct(g.rate)}</strong><small>${g.total?f(g.n)+' / '+f(g.total)+' 篇':'无记录'}</small>
        </button>`;
      }).join('');
      evidence();
    }
    function evidence(){
      const group=stats(at(year)[type]), total=group.ids.length;
      const pages=Math.ceil(total/perPage), start=page*perPage, terms=new Set(D.topics[topic].terms);
      const head=`<div class="af-row af-listbar"><span>${names[type]} · ${f(total)} 篇命中</span>
        ${pages<2?'':`<div class="af-pager">
          <button type="button" data-af-step="-1" aria-label="上一页论文" ${!page?'disabled':''}>‹</button>
          <small>${page+1} / ${pages}</small>
          <button type="button" data-af-step="1" aria-label="下一页论文" ${page+1>=pages?'disabled':''}>›</button>
        </div>`}</div>`;
      const list=group.ids.slice(start,start+perPage).map((id,k)=>{
        const title=D.papers[id][1];
        return `<button type="button" data-af-paper="${id}" title="${esc(title)}">
          <small>${start+k+1}</small><span lang="en">${markTitle(title,terms,esc)}</span>
        </button>`;
      }).join('');
      get('.af-evidence').innerHTML=`<div class="af-${type}">${head}${list||`<p>${group.total?'本组没有题名命中。可切换论文类型或更换年份。':'没有该类收录记录，无法计算占比。'}</p>`}</div>`;
    }
    function choose(y,t){
      year=y;topic=t;page=0;
      const row=at(year);
      const other=type==='l'?'s':'l';
      if (!row[type].hits[t].length && row[other].hits[t].length) type=other;
      detail();
    }
    get('.af-topic').onchange=e=>{topic=+e.target.value;graph();choose(year,topic);};
    get('.af-year').onchange=e=>choose(+e.target.value,topic);
    root.onclick=e=>{
      const b=e.target.closest('button');if (!b||b.disabled) return;
      const d=b.dataset;
      if ('afPaper' in d) return M.paper(+d.afPaper);
      if ('afYear' in d) return choose(+d.afYear,topic);
      if ('afUnit' in d) {share=d.afUnit==='share';graph();detail();return;}
      if ('afType' in d) {
        type=d.afType;page=0;
        root.querySelectorAll('[data-af-type]').forEach(t=>t.setAttribute('aria-pressed',type===t.dataset.afType));
        evidence();return;
      }
      if ('afStep' in d) {
        page+=+d.afStep;evidence();
        const focus=get(`[data-af-step="${d.afStep}"]:enabled`)||get('[data-af-step]:enabled');
        focus?.focus({preventScroll:true});
      }
    };
    graph();choose(year,topic);
  };
})();
