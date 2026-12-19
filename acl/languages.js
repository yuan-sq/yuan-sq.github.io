// Lexical evidence only. Every entry is a separate whole-word English name.
// A title can name several languages, but repeating one name adds no weight.
(() => {
  'use strict';
  const views = (window.ML ||= {}).views ||= {};
  const dictionary = [
    ['English','英语'],['Chinese','汉语'],['German','德语'],['French','法语'],
    ['Arabic','阿拉伯语'],['Japanese','日语'],['Korean','韩语'],['Hindi','印地语'],
    ['Spanish','西班牙语'],['Italian','意大利语'],['Dutch','荷兰语'],['Portuguese','葡萄牙语'],
    ['Russian','俄语'],['Hebrew','希伯来语'],['Turkish','土耳其语'],['Persian','波斯语'],
    ['Mandarin','普通话'],['Cantonese','粤语'],['Tibetan','藏语'],['Uyghur','维吾尔语'],
    ['Mongolian','蒙古语'],['Bengali','孟加拉语'],['Tamil','泰米尔语'],['Thai','泰语'],
    ['Urdu','乌尔都语'],['Vietnamese','越南语'],['Sanskrit','梵语'],['Czech','捷克语'],
    ['Romanian','罗马尼亚语'],['Polish','波兰语'],['Norwegian','挪威语'],['Hungarian','匈牙利语'],
    ['Danish','丹麦语'],['Greek','希腊语'],['Latin','拉丁语'],['Swedish','瑞典语'],
    ['Finnish','芬兰语'],['Estonian','爱沙尼亚语'],['Catalan','加泰罗尼亚语'],['Basque','巴斯克语'],
    ['Serbian','塞尔维亚语'],['Ukrainian','乌克兰语'],['Bulgarian','保加利亚语'],['Slovak','斯洛伐克语'],
    ['Croatian','克罗地亚语'],['Slovenian','斯洛文尼亚语'],['Georgian','格鲁吉亚语'],['Icelandic','冰岛语'],
    ['Irish','爱尔兰语'],['Welsh','威尔士语'],['Armenian','亚美尼亚语'],['Latvian','拉脱维亚语'],
    ['Lithuanian','立陶宛语'],['Albanian','阿尔巴尼亚语'],['Afrikaans','南非荷兰语'],['Malay','马来语'],
    ['Indonesian','印尼语'],['Javanese','爪哇语'],['Tagalog','他加禄语'],['Filipino','菲律宾语'],
    ['Burmese','缅甸语'],['Khmer','高棉语'],['Lao','老挝语'],['Nepali','尼泊尔语'],
    ['Punjabi','旁遮普语'],['Marathi','马拉地语'],['Gujarati','古吉拉特语'],['Telugu','泰卢固语'],
    ['Kannada','卡纳达语'],['Assamese','阿萨姆语'],['Malayalam','马拉雅拉姆语'],['Sinhala','僧伽罗语'],
    ['Pashto','普什图语'],['Kurdish','库尔德语'],['Kazakh','哈萨克语'],['Uzbek','乌兹别克语'],
    ['Swahili','斯瓦希里语'],['Amharic','阿姆哈拉语'],['Hausa','豪萨语'],['Igbo','伊博语'],
    ['Yoruba','约鲁巴语'],['Zulu','祖鲁语'],['Xhosa','科萨语'],['Somali','索马里语'],
    ['Quechua','克丘亚语'],['Navajo','纳瓦霍语'],['Inuktitut','因纽特语'],['Esperanto','世界语']
  ].map(([word,name],i)=>({word,name,i}));
  const tokens = /[\p{L}\p{M}\p{N}]+/gu;
  const lookup = new Map(dictionary.map(d=>[d.word.toLowerCase(),d.i]));
  const cache = new WeakMap();
  function names(D) {
    if (!cache.has(D)) cache.set(D,D.papers.map(p=>{
      const found=new Set();
      for (const t of p[1].match(tokens)||[]) {
        const id=lookup.get(t.toLowerCase());
        if (id!==undefined) found.add(id);
      }
      return [...found];
    }));
    return cache.get(D);
  }
  function mark(title,key,partner,esc) {
    let out='',last=0;
    for (const m of title.matchAll(tokens)) {
      const id=lookup.get(m[0].toLowerCase());
      if (id!==key && id!==partner) continue;
      out+=esc(title.slice(last,m.index))+'<mark class="'+(id===key?'al-hit':'al-peer')+'">'+esc(m[0])+'</mark>';
      last=m.index+m[0].length;
    }
    return out+esc(title.slice(last));
  }
  const percent=(n,total)=>total?(100*n/total).toFixed(2)+'%':'—';
  const span=(a,b)=>a===b?String(a):a+'–'+b;
  function intervals(lo,hi) {
    const n=hi-lo+1,k=Math.min(6,n);
    return Array.from({length:k},(_,j)=>{
      const a=lo+Math.floor(n*j/k), b=lo+Math.floor(n*(j+1)/k)-1;
      return {a,b,label:span(a,b),n:0};
    });
  }
  function collect(M) {
    const {D,S}=M, ids=M.list(), tags=names(D), periods=intervals(S.lo,S.hi);
    const rows=dictionary.map(d=>({...d,all:[],bins:periods.map(()=>[])}));
    let hits=0;
    for(const i of ids) {
      const j=periods.findIndex(x=>D.papers[i][0]<=x.b);
      periods[j].n++;
      if(tags[i].length) hits++;
      for(const id of tags[i]) {rows[id].all.push(i);rows[id].bins[j].push(i);}
    }
    const order=rows.filter(r=>r.all.length).sort((a,b)=>b.all.length-a.all.length||a.word.localeCompare(b.word));
    return {periods,rows,order,hits,tags,n:ids.length};
  }
  function pager(dir,i,count,label) {
    if(count<=1)return '';
    return '<div class="al-pager"><button type="button" data-al-'+dir+'="-1" aria-label="上一页'+label+'" '+(!i?'disabled':'')+'>‹</button>'+
      '<small>'+(i+1)+' / '+count+'</small><button type="button" data-al-'+dir+'="1" aria-label="下一页'+label+'" '+(i>=count-1?'disabled':'')+'>›</button></div>';
  }
  views.languages = (el,M)=>{
    const {D,S,esc,f}=M, {periods,rows,order,hits,tags,n}=collect(M);
    const scope=span(S.lo,S.hi);
    const hints='<p class="al-note">每格按当期筛选论文计算。同一名称每篇只计一次，同篇可命中多项。标题提及可能指国家、文化或数据集，无法据此认定论文用语或实验语种。</p>'+
      '<details><summary>查看 '+dictionary.length+' 个名称及匹配规则</summary>'+
      '<p>按英文字词完整匹配，忽略大小写，连字符视为分隔符。逐词单列，不推断语种和别名。例如 Chinese 和 Mandarin 分开统计。词表未覆盖所有语言，歧义词和缩写会带来误差。</p>'+
      '<div class="al-dict">'+rows.slice().sort((a,b)=>a.word.localeCompare(b.word)).map(d=>'<span>'+d.name+' · '+d.word+'</span>').join('')+'</div></details>';
    if(!hits){
      el.innerHTML='<div class="al"><div class="panel empty-note">'+(n?'当前 '+f(n)+' 篇论文的标题未命中名称表。':'没有符合当前筛选的论文。')+'可放宽年份或清除筛选。</div>'+hints+'</div>';
      return;
    }
    let active=order[0], period=-1, partner=-1, share=true, page=0, paperPage=0;
    const per=8, perDoc=4;
    const options=order.map(r=>'<option value="'+r.i+'">'+r.name+' · '+r.word+' ('+r.all.length+')</option>').join('');
    el.innerHTML='<div class="al"><div class="al-grid"><section class="panel al-main">'+
      '<div class="al-row"><h3>标题中的语言名称</h3><div class="al-switch" role="group" aria-label="热力图指标">'+
      '<button type="button" data-al-mode="share">占比</button><button type="button" data-al-mode="count">篇数</button></div></div>'+
      '<div class="al-row al-sub"><span>共 '+f(n)+' 篇，'+f(hits)+' 篇提及 '+order.length+' 个名称中的至少一个</span>'+
      '<select aria-label="定位语言名称" class="al-jump">'+options+'</select></div>'+
      '<div class="al-heat"></div><div class="al-row al-bottom"></div></section>'+
      '<section class="panel al-detail" aria-label="语言名称与论文"></section></div>'+hints+'</div>';
    const root=el.querySelector('.al'), get=q=>root.querySelector(q), heat=get('.al-heat'), detail=get('.al-detail');
    function matrix(){
      const value=(r,j)=>share?100*r.bins[j].length/periods[j].n:r.bins[j].length;
      const peak=Math.max(...order.flatMap(r=>periods.map((d,j)=>d.n?value(r,j):0)));
      root.querySelectorAll('[data-al-mode]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.alMode==='share')===share)));
      get('.al-jump').value=active.i;
      const header='<div class="al-line al-head"><span>名称 · 总篇数</span>'+periods.map(p=>
        '<span title="'+p.label+' 年 · '+f(p.n)+' 篇">'+p.a+(p.a===p.b?'':'<br>–'+p.b)+'</span>').join('')+'</div>';
      heat.style.setProperty('--al-k',periods.length);
      heat.innerHTML=header+order.slice(page*per,page*per+per).map(r=>
        '<div class="al-line'+(r===active?' al-active':'')+'">'+
        '<button type="button" data-al-row="'+r.i+'" title="'+r.name+' · '+r.word+'" aria-pressed="'+(r===active&&period<0)+'"><span>'+r.name+'</span><b>'+f(r.all.length)+'</b></button>'+
        periods.map((p,j)=>{
          const count=r.bins[j].length, v=p.n?value(r,j):0;
          const label=!p.n?'—':!count?'0':!share?f(count):v<.05?'&lt;0.1':+v.toFixed(1)+'';
          const alt=r.name+' · '+p.label+' 年 · '+(p.n?f(count)+' / '+f(p.n)+' 篇，'+percent(count,p.n):'无样本');
          return '<button type="button" data-al-cell="'+r.i+'" data-al-col="'+j+'" title="'+alt+'" aria-label="'+alt+'" aria-pressed="'+(active===r&&period===j)+'"'+
            (!p.n?' disabled':'')+' style="--al-v:'+100*v/peak+'%" class="'+(!p.n?'al-na':!count?'al-zero':v/peak>.45?'al-dark':'')+'">'+label+'</button>';
        }).join('')+'</div>').join('');
      get('.al-bottom').innerHTML='<div class="al-legend">0<i></i>'+(share?peak.toFixed(2)+'%':f(peak)+' 篇')+'</div>'+
        '<small>点名称看全期，点色块看分期</small>'+pager('page',page,Math.ceil(order.length/per),'名称');
    }
    function evidence(){
      const p=periods[period], ids=p?active.bins[period]:active.all, total=p?p.n:n;
      const pairs=new Map();
      for(const i of ids) for(const id of tags[i]) if(id!==active.i)pairs.set(id,(pairs.get(id)||0)+1);
      const related=[...pairs].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,3);
      const docs=ids.filter(i=>partner<0||tags[i].includes(partner)).sort((a,b)=>D.papers[b][0]-D.papers[a][0]||a-b);
      detail.innerHTML='<div class="al-row"><h3>'+active.name+' · '+active.word+'</h3><span class="al-scope">'+(p?p.label:scope)+'</span></div>'+
        '<div class="al-metric"><b>'+percent(ids.length,total)+'</b><span>'+f(ids.length)+' / '+f(total)+' 篇</span></div>'+
        (related.length?'<div class="al-pairs"><small>同篇还提及</small>'+related.map(([id,c])=>
          '<button type="button" data-al-other="'+id+'" aria-pressed="'+(partner===id)+'">'+rows[id].name+' '+f(c)+'</button>').join('')+'</div>':'')+
        '<div class="al-row al-dochead"><h3>'+(partner<0?'命中论文':'同时提及'+rows[partner].name)+' · '+f(docs.length)+'</h3>'+
        pager('paperpage',paperPage,Math.ceil(docs.length/perDoc),'论文')+'</div>'+
        (docs.length?docs.slice(paperPage*perDoc,paperPage*perDoc+perDoc).map(i=>{
          const [year,title]=D.papers[i];
          return '<button type="button" data-al-doc="'+i+'"><small>'+year+'</small><span lang="en">'+mark(title,active.i,partner,esc)+'</span></button>';
        }).join(''):'<p class="al-blank">此期间没有匹配的题名。</p>')+
        (p?'<button type="button" class="inline" data-al-full>查看 '+scope+' 年全部命中 →</button>':'');
    }
    function choose(id,j=-1){
      active=rows[id];page=Math.floor(order.indexOf(active)/per);period=j;partner=-1;paperPage=0;
      matrix();evidence();
    }
    get('.al-jump').onchange=e=>choose(+e.target.value);
    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||b.disabled)return;
      const d=b.dataset;
      if('alDoc' in d)return M.paper(+d.alDoc);
      if('alFull' in d)return choose(active.i);
      if('alCell' in d)return choose(+d.alCell,+d.alCol);
      if('alRow' in d)return choose(+d.alRow);
      if('alPage' in d)return choose(order[(page+Number(d.alPage))*per].i);
      if('alMode' in d){share=d.alMode==='share';matrix();return;}
      if('alOther' in d){partner=partner===+d.alOther?-1:+d.alOther;paperPage=0;}
      if('alPaperpage' in d)paperPage+=Number(d.alPaperpage);
      evidence();
    };
    matrix();evidence();
  };
})();
