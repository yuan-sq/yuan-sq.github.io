/* ICML only. A cohort consists of distinct name IDs first seen in a given
   sample year. Unobservable windows stay null even after a partial return. */
(() => {
  'use strict';
  const views=(window.ML ||= {}).views ||= {};
  const cache=new WeakMap();
  const periods=[1,2,3,4,5,0]; // Zero is the union of the next two years.
  const describe=k=>k?'第 '+k+' 年':'两年内';
  const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const percent=(n,d,precision=1)=>(100*n/d).toFixed(precision)+'%';
  const signed=n=>(n>0?'+':'')+n.toFixed(2);

  function groupAuthors(D){
    if(cache.has(D))return cache.get(D);
    const records=new Map(), rows=new Map();
    for(let y=D.first;y<=D.last;y++)rows.set(y,{year:y,ids:[],returns:[]});
    D.papers.forEach(([y,,authors],index)=>{
      for(const id of new Set(authors)){
        if(!D.authors[id])continue;
        if(!records.has(id))records.set(id,{first:y,papers:new Map()});
        const a=records.get(id);
        a.first=Math.min(a.first,y);
        if(!a.papers.has(y))a.papers.set(y,[]);
        a.papers.get(y).push(index);
      }
    });
    for(const [id,a] of records)rows.get(a.first).ids.push(id);
    let max=0;
    for(const row of rows.values()){
      const y=row.year;
      for(const lag of periods){
        const observed=row.ids.length&&y+(lag||2)<=D.last;
        row.returns[lag]=observed?row.ids.filter(id=>{
          const visits=records.get(id).papers;
          return lag?visits.has(y+lag):visits.has(y+1)||visits.has(y+2);
        }):null;
        if(observed)max=Math.max(max,row.returns[lag].length/row.ids.length);
      }
    }
    const data={records,rows,ceiling:Math.max(10,Math.ceil(max*10)*10)};
    cache.set(D,data);
    return data;
  }

  views.cohorts=(el,M)=>{
    const {D,f}=M, {records,rows,ceiling}=groupAuthors(D);
    const available=[...rows.values()].filter(r=>r.ids.length);
    if(!available.length){
      el.innerHTML='<div class="panel mh-empty">本样本没有可用于回访统计的署名。</div>';
      return;
    }
    let row=available.filter(r=>r.returns[0]!==null).at(-1)||available.at(0);
    let lag=0, subset=-1, author=null;
    const key=(r,k)=>r.year+'-'+k;
    const cell=(r,k)=>{
      const ids=r.returns[k];
      const label=r.year+' 年首次署名 · '+describe(k)+' · '+(ids===null?'观察期未满':
        f(ids.length)+' / '+f(r.ids.length)+' · '+percent(ids.length,r.ids.length,2));
      const ratio=ids===null?null:100*ids.length/r.ids.length/ceiling;
      const style=ids===null?'':' style="--mh-level:'+(5+ratio*90).toFixed(1)+'%"';
      return '<td><button type="button" data-mh-cell="'+key(r,k)+'" aria-label="'+label+'" title="'+label+
        '" class="'+(ids===null?'mh-absent':ratio>.53?'mh-bright':'')+'"'+style+'>'+
        (ids===null?'—':(100*ids.length/r.ids.length).toFixed(1))+'</button></td>';
    };
    el.innerHTML='<div class="mh"><div class="mh-grid"><section class="panel mh-chart">'+
      '<div class="mh-bar"><h3>首次署名后再次发表的比例</h3><div class="mh-legend"><span>0%</span><i></i>'+ceiling+'%</div></div>'+
      '<div class="mh-scroll"><table aria-label="各年首次署名队列的回访百分比，横杠表示尚未到观察期">'+
      '<thead><tr><th scope="col">首次</th><th scope="col">署名数</th>'+
      periods.map(k=>'<th scope="col">'+(k?'+'+k+'<span> 年</span>':'两年内')+'</th>').join('')+
      '</tr></thead><tbody>'+available.map(r=>
        '<tr><th scope="row"><button type="button" data-mh-year="'+r.year+'">'+r.year+'</button></th><td>'+f(r.ids.length)+'</td>'+
        periods.map(k=>cell(r,k)).join('')+'</tr>').join('')+
      '</tbody></table></div>'+
      '<p>每行以当年首次在样本出现的署名数为分母，数值单位为 %。+2 指第二年有署名，两年内则取后两年的并集。斜纹表示观察期未满。</p>'+
      '</section><section class="panel mh-details"><div class="mh-stat" aria-live="polite"></div><div class="mh-review"></div></section></div>'+
      '<p>按 ICML 全部样本计算。姓名归一后去重，同名可能合并，异写可能拆分。'+D.first+' 年是样本起点，之前已发表过的作者也可能被计入首年队列。</p></div>';
    const host=el.querySelector('.mh'),stats=host.querySelector('.mh-stat'),review=host.querySelector('.mh-review');
    function authorReview(){
      const y=row.year, observed=row.returns[lag]!==null;
      const years=observed?[y,...(lag?[y+lag]:[y+1,y+2])]:[y];
      review.querySelector('.mh-pubs').innerHTML=years.map(yr=>{
        const ids=records.get(author).papers.get(yr);
        const label=yr+' · '+(yr===y?'首次':'回访');
        if(!ids)return '<div><small>'+label+'</small><p>该年未见署名</p></div>';
        const choice=ids[0];
        return '<div><small>'+label+'　'+f(ids.length)+' 篇</small><button type="button" data-mh-paper="'+choice+
          '" title="'+esc(D.papers[choice][1])+'">'+esc(D.papers[choice][1])+'</button></div>';
      }).join('');
    }
    function show(){
      const y=row.year, total=row.ids.length, active=row.returns[lag];
      host.querySelectorAll('[data-mh-cell]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mhCell===key(row,lag))));
      host.querySelectorAll('[data-mh-year]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.mhYear===y)));
      const title='<h3>'+y+' 年首次署名 · '+describe(lag)+'</h3>';
      const targets=lag?[y+lag]:[y+1,y+2];
      const complete=active!==null;
      let ranked,groupLabels,groups;
      if(!complete){
        stats.innerHTML=title+'<div class="mh-unseen">观察期未满</div><p>需有 '+targets.at(-1)+' 年的记录。样本截至 '+D.last+
          ' 年，暂不计算这项比例。</p>';
        ranked=row.ids.slice();
      }else{
        const prev=rows.get(y-1);
        const delta=prev?.returns[lag]?100*(active.length/total-prev.returns[lag].length/prev.ids.length):null;
        if(!lag){
          groupLabels=['仅 '+(y+1)+' 年','仅 '+(y+2)+' 年','两年都有'];
          groups=active.map(id=>{
            const by=records.get(id).papers;
            return by.has(y+1)?(by.has(y+2)?2:0):1;
          });
        }else if(lag===1){
          groupLabels=['次年 1 篇','次年 2 篇及以上'];
          groups=active.map(id=>+(records.get(id).papers.get(y+1).length>1));
        }else{
          groupLabels=['首次回访','此前已回访'];
          groups=active.map(id=>{
            const by=records.get(id).papers;
            for(let j=1;j<lag;j++)if(by.has(y+j))return 1;
            return 0;
          });
        }
        const counts=groupLabels.map((_,idx)=>groups.filter(k=>k===idx).length);
        stats.innerHTML=title+'<div class="mh-value"><strong>'+percent(active.length,total,2)+'</strong><span>'+
          f(active.length)+' / '+f(total)+' 个署名</span></div><p>'+
          (delta===null?'观察年度为 '+targets.join('、')+' 年':'比 '+(y-1)+' 年队列 '+signed(delta)+' 个百分点')+
          '</p><div class="mh-split">'+groupLabels.map((name,j)=>
            '<button type="button" data-mh-group="'+j+'" aria-pressed="'+(subset===j)+'"'+(counts[j]?'':' disabled')+'>'+
            '<span>'+name+'</span><i><b style="width:'+(active.length?100*counts[j]/active.length:0)+'%"></b></i>'+
            '<span>'+f(counts[j])+'</span></button>').join('')+'</div>';
        ranked=active.filter((id,k)=>subset<0||groups[k]===subset);
      }
      if(!ranked.length){
        author=null;
        review.innerHTML='<p>这一观察窗口没有回访记录。</p>';
        return;
      }
      const score=new Map(ranked.map(id=>[id,(complete?targets:[y]).reduce((n,yr)=>n+(records.get(id).papers.get(yr)?.length||0),0)]));
      ranked.sort((a,b)=>score.get(b)-score.get(a)||a-b);
      author=ranked[0];
      review.innerHTML='<div class="mh-bar"><h4>'+(complete?(subset<0?'回访署名':groupLabels[subset]):'首次署名')+' · '+f(ranked.length)+
        '</h4><button type="button" data-mh-network>合作网络 ↗</button></div>'+
        '<select aria-label="按署名篇数降序选择作者">'+ranked.slice(0,60).map(id=>'<option value="'+id+'">'+esc(D.authors[id])+
          ' · '+score.get(id)+' 篇</option>').join('')+'</select><div class="mh-pubs"></div>'+
        '<p>按'+(complete?'观察期':'首年')+'署名篇数降序'+(ranked.length>60?'列前 60 位':'')+'。每年列一篇，点击查看详情。</p>';
      const select=review.querySelector('select');
      select.onchange=()=>{author=+select.value;authorReview()};
      authorReview();
    }
    host.addEventListener('click',ev=>{
      const b=ev.target.closest('button');
      if(!b)return;
      const d=b.dataset;
      if('mhPaper'in d)return M.paper(+d.mhPaper);
      if('mhNetwork'in d)return M.go('teams',{author,lo:D.first,hi:D.last,topic:null,q:''});
      if('mhGroup'in d){
        subset=subset===+d.mhGroup?-1:+d.mhGroup;
        show();stats.querySelector('[data-mh-group="'+d.mhGroup+'"]')?.focus({preventScroll:true});
        return;
      }
      if('mhYear'in d)row=rows.get(+d.mhYear);
      else if('mhCell'in d){
        const [yr,k]=d.mhCell.split('-').map(Number);
        row=rows.get(yr);lag=k;
      }else return;
      subset=-1;show();
    });
    show();
  };
})();
