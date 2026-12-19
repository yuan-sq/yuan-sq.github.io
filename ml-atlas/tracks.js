// Presentation and track metadata cover different years in each conference.
(() => {
  'use strict';
  const ML=window.ML=window.ML||{}, views=ML.views=ML.views||{};
  const ICLR=[
    ['p','Poster','海报','#8abaff'],
    ['s','Spotlight','亮点展示','#ffbe83'],
    ['o','Oral','口头报告','#ff97c7']
  ];
  const NIPS=[
    ['c','主会','Conference','#8abaff'],
    ['b','数据集与基准','Datasets & Benchmarks','#68e1cd'],
    ['p','立场论文','Position Paper','#d5a6ff']
  ];
  const track=url=>{
    const path=url.split(/[?#]/)[0];
    if (path.endsWith('-Paper-Conference.pdf')) return 'c';
    if (/-Paper-Datasets_and_Benchmarks(_Track)?\.pdf$/.test(path)) return 'b';
    if (path.endsWith('-Paper-Position_Paper_Track.pdf')) return 'p';
    return '';
  };
  const percent=n=>n==null?'—':n===0?'0%':n.toFixed(2)+'%';
  const button=(action,text,opts='')=>'<button type="button" '+action+' '+opts+'>'+text+'</button>';
  function pager(kind,page,size,total,label){
    const end=Math.ceil(total/size);
    return end<2 ? '' : '<div class="mxt-pager">'+
      button('data-mxt-'+kind+'="-1"','‹','aria-label="上一页'+label+'"'+(!page?' disabled':''))+
      '<span>'+(page+1)+' / '+end+'</span>'+
      button('data-mxt-'+kind+'="1"','›','aria-label="下一页'+label+'"'+(page+1>=end?' disabled':''))+'</div>';
  }
  // Mirror the title tokenizer so punctuation and hyphenated phrases remain legible.
  function marked(title,terms,esc){
    const tokens=[...title.matchAll(/[a-zA-Z0-9]+/g)],hits=new Set(terms);
    let pos=0,out='';
    for (let i=0;i<tokens.length;i++){
      for(let n=Math.min(4,tokens.length-i);n>=1;n--){
        if(!hits.has(tokens.slice(i,i+n).map(m=>m[0].toLowerCase()).join(' ')))continue;
        const end=tokens[i+n-1],start=tokens[i].index;
        out+=esc(title.slice(pos,start));pos=end.index+end[0].length;
        out+='<mark>'+esc(title.slice(start,pos))+'</mark>';i+=n-1;break;
      }
    }
    return out+esc(title.slice(pos));
  }

  views.tracks=(el,M)=>{
    const {D,S={},esc,f}=M,{papers,topics}=D,iclr=D.key==='iclr';
    const years=iclr?[2025]:[2022,2023,2024,2025];
    const pageSize=7, hitSize=3;
    let year=years.includes(S.hi)?S.hi:2025;
    let topic=S.topic??(iclr?0:topics.findIndex(x=>x.name==='多模态学习'));
    if (!topics[topic])topic=0;
    let selected=iclr?'o':'b',groups,ranked,totals,yearN,unassigned,limit,page=0,hitPage=0;
    const sourceNote=iclr
      ? '仅 2025 年具备本页所用的展示类型标记。数据取自 OpenReview 公开清单。'
      : '按论文集文件名区分赛道，仅比较 2022–2025 年。立场论文在本库仅有 2025 年标记，其他年份不计为零。';

    function prepare(){
      groups=(iclr?ICLR:year===2025?NIPS:NIPS.slice(0,2)).map(([id,label,full,color])=>({
        id,label,full,color,n:0,matches:topics.map(()=>[])
      }));
      const byID=new Map(groups.map(g=>[g.id,g]));
      if (!byID.has(selected)) selected='b';
      totals=topics.map(()=>0);yearN=unassigned=0;
      for(let i=0;i<papers.length;i++){
        const p=papers[i];
        if(p[0]!==year)continue;
        const id=iclr?D.presentations?.[i]:track(p[3]);
        const group=byID.get(id);
        if(!group){unassigned++;continue;}
        group.n++;yearN++;
        for(let j=0;j<topics.length;j++)if(p[4]&(1<<j)){group.matches[j].push(i);totals[j]++;}
      }
      for(const g of groups)g.shares=g.matches.map(list=>g.n?100*list.length/g.n:null);
      if(!byID.get(selected).n)selected=groups.find(g=>g.n)?.id;
      ranked=topics.map((_,i)=>i).sort((a,b)=>totals[b]-totals[a]||a-b);
      limit=Math.max(5,5*Math.ceil(Math.max(...groups.flatMap(g=>g.shares))/5));
      page=Math.floor(ranked.indexOf(topic)/pageSize);hitPage=0;
    }

    function grid(){
      const header=groups.map(g=>button('data-mxt-group="'+g.id+'"',
        '<span>'+esc(g.label)+'</span><small>'+(g.n?f(g.n)+' 篇':'无记录')+'</small>',
        'style="--mxt-c:'+g.color+'" title="'+esc(g.full)+'" aria-pressed="'+(selected===g.id)+'"'+(!g.n?' disabled':''))).join('');
      const body=ranked.slice(page*pageSize,(page+1)*pageSize).map(i=>{
        const label=esc(topics[i].name);
        return '<div class="mxt-row'+(topic===i?' mxt-open':'')+'">'+
          button('data-mxt-topic="'+i+'"',label,'class="mxt-label" aria-pressed="'+(topic===i)+'"')+
          groups.map(g=>{
            const share=g.shares[i],n=g.matches[i].length,active=topic===i&&selected===g.id;
            const hint=label+' · '+esc(g.label)+' · '+f(n)+' / '+f(g.n)+' 篇，'+percent(share);
            return button('data-mxt-topic="'+i+'" data-mxt-group="'+g.id+'"',
              '<i style="width:'+(100*(share||0)/limit)+'%"></i><span>'+percent(share)+'</span>',
              'class="mxt-cell" aria-pressed="'+active+'" title="'+hint+'" aria-label="'+hint+
              '" style="--mxt-c:'+g.color+'"'+(!g.n?' disabled':''));
          }).join('')+'</div>';
      }).join('');
      return '<div class="mxt-table" style="--mxt-cols:'+groups.length+'">'+
        '<div class="mxt-row mxt-head"><small>按命中量排序</small>'+header+'</div>'+body+'</div>'+
        '<div class="mxt-between mxt-foot"><span>条长共用 0–'+limit+'% 刻度</span>'+
        pager('rows',page,pageSize,topics.length,'主题')+'</div>';
    }
    function evidence(){
      const g=groups.find(x=>x.id===selected),hits=g.matches[topic];
      const p=g.shares[topic],mean=100*totals[topic]/yearN,delta=p-mean;
      const change=Math.abs(delta)<.005?'与全年相近':(delta>0?'高 ':'低 ')+Math.abs(delta).toFixed(2)+' 个百分点';
      const title=esc(topics[topic].name);
      const list=hits.slice(hitPage*hitSize,(hitPage+1)*hitSize).map((id,k)=>button('data-mxt-paper="'+id+'"',
        '<small>'+(hitPage*hitSize+k+1)+'</small><span>'+marked(papers[id][1],topics[topic].terms,esc)+'</span>',
        'class="mxt-paper" title="'+esc(papers[id][1])+'"')).join('');
      return '<div class="mxt-focus" style="--mxt-c:'+g.color+'"><h3>'+title+' <span>· '+esc(g.label)+'</span></h3>'+
        '<div class="mxt-stat"><strong>'+percent(p)+'</strong><span>'+f(hits.length)+' / '+f(g.n)+' 篇</span></div>'+
        '<p>全年 '+f(totals[topic])+' / '+f(yearN)+' 篇（'+percent(mean)+'）<br>所选组'+(change.startsWith('与')?'':'比全年')+change+'。'+
        (g.n<100?'本组每增减一篇，比例变动 '+(100/g.n).toFixed(2)+' 个百分点。':'')+'</p>'+
        '<div class="mxt-between mxt-ehead"><b>命中论文</b>'+pager('hits',hitPage,hitSize,hits.length,'论文')+'</div>'+
        (list||'<p>本组没有题名命中这一主题的论文。</p>')+'</div>';
    }
    function draw(){
      if (!yearN) {
        el.innerHTML='<div class="panel mxt mxt-empty">所选年份没有可识别的分组记录。</div>';
        return;
      }
      const choices=years.map(y=>button('data-mxt-year="'+y+'"',y,'aria-pressed="'+(year===y)+'"')).join('');
      const select='<select aria-label="查看专题中的主题">'+topics.map((t,i)=>
        '<option value="'+i+'"'+(topic===i?' selected':'')+'>'+esc(t.name)+'</option>').join('')+'</select>';
      el.innerHTML='<div class="mxt"><div class="mxt-grid">'+
        '<section class="panel mxt-compare"><div class="mxt-between"><h3>'+year+' 年 · 组内命中占比</h3>'+
        (iclr?select:'<div class="mxt-years">'+choices+'</div>')+'</div>'+
        '<div class="mxt-between mxt-caption"><p>点选比例，核对对应的论文。</p>'+(iclr?'':select)+'</div>'+grid()+
        '</section><section class="panel mxt-detail" aria-live="polite">'+evidence()+'</section></div>'+
        '<p class="mxt-note">'+sourceNote+' 分母为各组收录篇数，同篇可命中多个主题。各组样本量不同，组内占比不能解释为录用率或论文质量。'+
        (unassigned?'当年有 '+f(unassigned)+' 篇缺少分组标记，已排除。':'')+'</p></div>';
      const root=el.querySelector('.mxt');
      root.querySelector('select').onchange=e=>{
        topic=+e.target.value;page=Math.floor(ranked.indexOf(topic)/pageSize);hitPage=0;
        draw();el.querySelector('.mxt select').focus({preventScroll:true});
      };
      root.onclick=e=>{
        const b=e.target.closest('button');
        if (!b||b.disabled)return;
        const d=b.dataset;
        if (d.mxtPaper!=null) return M.paper(+d.mxtPaper);
        if (d.mxtYear!=null) {year=+d.mxtYear;prepare();}
        else if (d.mxtRows!=null) page+=+d.mxtRows;
        else if (d.mxtHits!=null) hitPage+=+d.mxtHits;
        else {
          if(d.mxtTopic!=null)topic=+d.mxtTopic;
          if(d.mxtGroup!=null)selected=d.mxtGroup;
          if(d.mxtTopic==null)page=Math.floor(ranked.indexOf(topic)/pageSize);
          hitPage=0;
        }
        const selector='button'+[...b.attributes].filter(a=>a.name.startsWith('data-mxt-')).map(a=>'['+a.name+'="'+a.value+'"]').join('');
        draw();
        const focus=el.querySelector(selector+':not(:disabled)')||el.querySelector(d.mxtRows?'[data-mxt-rows]:not(:disabled)':'[data-mxt-hits]:not(:disabled)');
        focus?.focus({preventScroll:true});
      };
    }
    prepare();draw();
  };
})();
