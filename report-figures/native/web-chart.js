'use strict';
/* Browser presentation of the report scenes. Geometry, source marks, counts and
   chart-specific caveats are retained; the report PNG is an independent reference. */
window.ReportWebChart = (() => {
  const ns='http://www.w3.org/2000/svg';
  const meta=[
    ['流程示意','读三块之间的关系；本图不是论文样本。','diagram'],
    ['语义点图','一个点代表一篇论文，颜色区分主题。','map'],
    ['主题流图','在色带上沿年份移动；点图例可单独聚焦。','series'],
    ['两期比较','空心点是早期，实心点是近期；右侧是变化的百分点。','compare'],
    ['距离比较','条形越长，早期和近期的主题表征差别越大。','compare'],
    ['主题流向','带宽表示簇的规模或延续关系；点色带看连接。','flow'],
    ['合作网络','点选作者或连接，用「同组高亮」查看相关关系。','network'],
    ['团队矩阵','行是合作社群，列是主题；深色表示团队内份额更高。','matrix'],
    ['多维画像','一条线代表一个团队，各维度是社群间百分位。','series'],
    ['年度折线','高度表示年度发文量；点击图例可聚焦一个社群。','series'],
    ['合作案例','使用上方分区标签单独放大一个社群。','panels'],
    ['引用网络','点选论文看题名；用「同组高亮」追踪引用关系。','network'],
    ['引用矩阵','行是施引主题，列是被引主题；深色表示行内占比更高。','matrix'],
    ['引用流向','从左到右读施引和被引主题，带宽表示引用次数。','flow'],
    ['桥梁散点','点选论文看桥梁分数；点大小表示同年引用百分位。','map'],
    ['对照实验','对比移除桥梁与随机移除；两区使用不同纵轴。','panels'],
    ['年度折线','同一坐标中比较关键词份额，点击图例聚焦。','series'],
    ['词语网络','点大小表示文档频率；边连接常一起出现的词。','network'],
    ['突现时间轴','条带位置和长度显示时间窗口；色阶表示突现强度。','timeline'],
    ['距离比较','条形越长，关键词的上下文变化越大。','compare'],
    ['宏观小多图','四项指标各有刻度，可单独打开一个分区。','panels'],
    ['分布小多图','每格比较获奖与普通论文；可放大单个指标。','panels'],
    ['代际比较','按入行年代比较主题多样性；近年作者观察窗口更短。','compare']
  ];
  const panelNames={
    '01':['语义分布','主题演化','关系网络'],
    '11':['天津大学','Andrienko','Huamin Qu','Pascucci','Keim'],
    '16':['最大连通分量','连通分量数'],
    '21':['年度论文数','合作规模','跨领域程度','主题多样性'],
    '22':['同年引用百分位','Xplore 下载量','PageRank','内部被引次数']
  };
  const legendCharts=new Set(['02','03','10','17']);
  const plainTitles={
    '01':[23,24],'03':[],'04':[47],'05':[52],'06':[19],'09':[20],
    '10':[25],'11':[32,33],'13':[47],'14':[24],'15':[22],
    '16':[28,29],'19':[57],'20':[55],'21':[99,100],'22':[29,30],'23':[20]
  };
  const make=(tag,attrs={},text='')=>{const el=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    if(text)el.textContent=text;return el;};
  const matrixColor=(v,max)=>{
    const a=[239,246,254],b=[24,69,127],t=Math.sqrt(Math.max(0,Math.min(1,v/max)));
    return 'rgb('+a.map((q,i)=>Math.round(q+(b[i]-q)*t)).join(',')+')';
  };
  function styleMarks(svg,data,id,family){
    const art=svg.querySelector('#figure_1');
    if(!art)return;
    art.querySelector(':scope > [id="patch_1"]')?.classList.add('print-paper');
    for(const n of plainTitles[id]||[])art.querySelector(':scope > [id="text_'+n+'"]')?.classList.add('print-copy');
    const pageTitle=svg.parentElement.dataset.printTitle;
    for(const t of art.querySelectorAll('text')){
      if(t.textContent.trim()===pageTitle)t.classList.add('print-copy');
      if(family==='network'&&/^[A-Za-z][A-Za-z .–’'\u00c0-\u024f-]+$/.test(t.textContent)&&!t.closest('[id^="legend_"]'))t.classList.add('web-node-label');
      if(/^(主题份额的年度演化|IEEE VIS 论文语义地图|引用网络：前 150|关键词共现网络（)/.test(t.textContent))t.classList.add('print-copy');
      if(/^(按前 10 大主题内部归一化|节点颜色=主题，大小=网络内被引次数|节点大小=文档频率|节点 28，边 40)/.test(t.textContent))t.classList.add('print-copy');
      const size=parseFloat(t.style.fontSize)||10;
      const side=t.closest('[id^="matplotlib.axis"]');
      if(side){
        t.classList.add('web-axis-label');t.style.fontSize=String(Math.max(size,10.2))+'px';
        if(t.closest('[id^="xtick_"]') && /^(19|20)\d{2}$/.test(t.textContent))t.classList.add('web-year');
      }else{
        t.classList.add('web-annotation');t.style.fontSize=String(Math.max(size,10.1))+'px';
      }
    }
    for(const p of art.querySelectorAll('path,rect,line,polyline,polygon,use')){
      const mark=p.closest('[data-mark]'),s=p.style.stroke?.toLowerCase();
      if(p.closest('[id^="matplotlib.axis"]')){
        if(s==='rgb(221, 227, 234)'||s==='rgb(224, 229, 235)')p.classList.add('web-grid');
        else if(s==='rgb(0, 0, 0)'||s==='rgb(51, 51, 51)')p.classList.add('web-tick');
      }
      if(!mark)continue;
      const name=data.marks[mark.dataset.mark]?.[0]||'';
      if(family==='network'||id==='11'){
        if(name.includes(' ↔ ')||name.includes(' → '))mark.classList.add('web-edge');
        else mark.classList.add('web-node');
      }
      if(family==='flow'&&p.tagName==='path')p.classList.add('web-ribbon');
      if(family==='map'&&p.tagName==='use')p.classList.add('web-point');
      if(family==='series'&&p.tagName==='path'&&p.style.fill==='none'&&s&&s!=='none')p.classList.add('web-series-stroke');
    }
    if(legendCharts.has(id)&&id!=='09')for(const n of art.querySelectorAll('[id^="legend_"]'))n.classList.add('print-copy');
    svg.dataset.family=family;
  }
  function thickenMatrix(svg,data,id){
    const isCitation=id==='13',max=isCitation?100:Math.max(...Object.values(data.marks).map(([n])=>+(n.match(/([\d.]+)%/)||[])[1]||0));
    const cells=[...svg.querySelectorAll('[data-mark]')].filter(x=>data.marks[x.dataset.mark]?.[0].includes('%'));
    const shapeList=[];
    for(const cell of cells){
      const key=cell.dataset.mark,[name]=data.marks[key],p=cell.querySelector('path');
      if(!p)continue;
      const bbox=p.getBBox();
      if(!bbox.width||!bbox.height)continue;
      const value=+(name.match(/([\d.]+)%/)||[])[1];
      const rect=make('rect',{x:bbox.x+.65,y:bbox.y+.65,width:Math.max(.1,bbox.width-1.3),height:Math.max(.1,bbox.height-1.3),rx:2.1,fill:matrixColor(value,max)});
      const diagonal=isCitation&&name.split(' → ')[0]===name.split(' → ')[1]?.split(' · ')[0];
      if(diagonal)rect.classList.add('web-diagonal');
      p.replaceWith(rect);shapeList.push([rect,value]);
      cell.classList.add('web-cell');
    }
    svg.querySelector('#axes_2')?.classList.add('print-copy');
    return {max,cells:shapeList};
  }
  const el=(tag,cls,txt='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
  const btn=(txt,cb,cls='')=>{const b=el('button',cls,txt);b.type='button';b.onclick=cb;return b;};
  function makeLegend(svg,data,id,pick){
    if(!legendCharts.has(id))return null;
    const groups=Object.entries(data.marks).filter(([,m])=>Array.isArray(m[1])&&m[1].length>2);
    const box=el('div','web-legend');box.setAttribute('aria-label','交互图例');
    const seen=new Set();
    for(const [key,[name]] of groups){
      if(seen.has(name))continue;
      const mark=svg.querySelector('#'+key);
      if(!mark)continue;
      const paint=[...mark.querySelectorAll('path,use,rect')].map(p=>[p.style.fill,p.style.stroke]).flat().find(c=>c&&c!=='none'&&c!=='rgb(255, 255, 255)')||'#4e79a7';
      seen.add(name);
      const b=btn(name,()=>pick([name,mark,mark]),'web-legend-key');
      const dot=el('i','web-swatch');dot.style.background=paint;dot.setAttribute('aria-hidden','true');b.prepend(dot);
      b.dataset.markKey=key;b.setAttribute('aria-pressed','false');box.append(b);
    }
    return box.childElementCount?box:null;
  }
  const axesOf=(name,id)=>{
    if(id==='13'){const [a,b]=name.split(' → ');return [a,b?.split(' · ')[0]];}
    return name.split(' · ').slice(0,2);
  };
  function matrixLayout(data,id){
    const all=Object.entries(data.marks), tags=all.map(([,[name]])=>axesOf(name,id));
    const rows=[...new Set(tags.map(t=>t[0]))],cols=[...new Set(tags.map(t=>t[1]))];
    if(rows.length*cols.length!==all.length)return data;
    const x=202,y=55,cw=26,ch=24,w=x+cols.length*cw+17,h=y+rows.length*ch+18;
    const N=(tag,a={},c=[])=>[tag,a,c], group=[];
    const tx=(x,y,t,a={})=>N('text',{x,y,...a},t);
    const labels=N('g',{class:'matrix-headings'},[]);
    labels[2].push(tx(18,24,id==='13'?'施引主题':'作者社群',{class:'browser-head'}));
    labels[2].push(tx(x,24,id==='13'?'被引主题（列号对应左侧主题编号）':'研究主题（从下拉菜单查看全名）',{class:'browser-head'}));
    rows.forEach((label,r)=>{
      const ly=y+r*ch+15;
      labels[2].push(tx(18,ly,String(r+1).padStart(2,'0'),{class:'browser-tick'}));
      const short=label.length>15?label.slice(0,14)+'…':label;
      labels[2].push(tx(44,ly,short,{class:'browser-label'}));
    });
    cols.forEach((label,c)=>labels[2].push(tx(x+c*cw+cw/2,46,String(c+1).padStart(2,'0'),{'text-anchor':'middle',class:'browser-tick'})));
    group.push(labels);
    const max=id==='13'?100:Math.max(...all.map(([,[n]])=>+(n.match(/([\d.]+)%/)||[])[1]||0));
    all.forEach(([key,[name]],i)=>{
      const [r,c]=tags[i], a=rows.indexOf(r),b=cols.indexOf(c),v=+(name.match(/([\d.]+)%/)||[])[1];
      group.push(N('g',{id:key,class:'web-cell'},[
        N('rect',{x:x+b*cw+1,y:y+a*ch+1,width:cw-2,height:ch-2,rx:3,fill:matrixColor(v,max),class:id==='13'&&a===b?'web-diagonal':'web-grid-cell'})
      ]));
    });
    return {...data,width:w,height:h,nodes:[N('g',{id:'figure_1',class:'browser-rows'},group)],matrix:{rows,cols,max}};
  }
  function seriesLayout(data,id){
    if(id!=='03')return data;
    const entries=Object.entries(data.marks), stack=entries.map(([,m])=>m[1]);
    if(!stack[0]?.length||!stack.every(s=>s.length===stack[0].length))return data;
    const N=(tag,a={},c=[])=>[tag,a,c], g=[], x=44,y=19,w=570,h=310;
    const colors=['#d96b79','#ce84be','#8d67b8','#9b7c3c','#bacad8','#e7c382','#ba8d83','#92484d','#edb94d','#587e55'];
    for(let k=0;k<=5;k++){
      const pos=y+h-k*h/5;g.push(N('line',{x1:x,x2:x+w,y1:pos,y2:pos,stroke:'#d7e4f3'}));
      g.push(N('text',{x:x-8,y:pos+4,class:'browser-tick','text-anchor':'end'},20*k+'%'));
    }
    const xOf=i=>x+w*i/(stack[0].length-1);
    const acc=Array(stack[0].length).fill(0);
    entries.forEach(([mark,[,rows]],j)=>{
      const bottom=acc.map((a,i)=>[xOf(i),y+h-h*a/100]);
      rows.forEach((row,i)=>{acc[i]+=parseFloat(row[1]);});
      const top=acc.map((a,i)=>[xOf(i),y+h-h*Math.min(100,a)/100]);
      const d='M '+top.map(p=>p.join(' ')).join(' L ')+' L '+bottom.reverse().map(p=>p.join(' ')).join(' L ')+' Z';
      g.push(N('g',{id:mark,class:'web-river-band'},[N('path',{d,style:'fill:'+colors[j%colors.length]+'; stroke:#ffffff; stroke-opacity:.62; stroke-width:.7;'})]));
    });
    stack[0].forEach(([year],i)=>{if(Number(year)%5!==0)return;
      g.push(N('text',{x:xOf(i),y:y+h+21,class:'browser-tick','text-anchor':'middle'},year));});
    return {...data,width:631,height:365,nodes:[N('g',{id:'figure_1',class:'browser-rows'},g)]};
  }
  // These three wide print plots are rebuilt as browser-friendly ranked or
  // time-span rows. Their original values are read from mark metadata.
  function layout(data,id){
    if(id==='08'||id==='13')return matrixLayout(data,id);
    if(id==='03')return seriesLayout(data,id);
    if(!['04','05','19','20'].includes(id))return data;
    const timeline=id==='19',w=615, left=223,right=544,step=25, top=48;
    const oldTexts=[];
    const visit=(node)=>{if(node[0]==='text')oldTexts.push(node[2]);else if(Array.isArray(node[2]))node[2].forEach(visit);};
    data.nodes.forEach(visit);
    if(id==='04'){
      const rows=Object.entries(data.marks).filter(([,m])=>m[0]==='早期与近期份额');
      const names=oldTexts.slice(oldTexts.indexOf('平均论文份额（%）')+1).slice(0,rows.length);
      if(rows.length!==18||names.length!==18)return data;
      const node=(tag,a={},c=[])=>[tag,a,c], tx=(x,y,t,cls)=>node('text',{x,y,class:cls},t), g=[];
      const x=v=>left+v*(right-left)/20;
      [0,5,10,15,20].forEach(n=>{
        g.push(node('line',{x1:x(n),x2:x(n),y1:32,y2:top+rows.length*step-13,stroke:'#dbe6f3'}));
        g.push(tx(x(n)-5,20,n+'%','browser-tick'));
      });
      g.push(tx(20,20,'主题 · 按份额变化排序','browser-head'),tx(552,20,'变化（百分点）','browser-head'));
      const nextMarks={};
      rows.forEach(([key,[,detail]],j)=>{
        const [[a],[b]]=detail[0], y=top+j*step, n=names[j], v=Number(b)-Number(a);
        const name=n+' · 1990–2000：'+a+'% · 2021–2025：'+b+'% · 变化 '+(v>=0?'+':'')+v.toFixed(2)+' 个百分点';
        nextMarks[key]=[name];
        const late=v>=0?'#087e83':'#ae4468';
        g.push(node('g',{id:key,class:'browser-row'},[
          node('rect',{x:13,y:y-12,width:w-27,height:24,rx:4,fill:j%2===0?'#eaf2fb66':'transparent',class:'browser-hit'}),
          tx(21,y+4,n,'browser-label'),
          node('line',{x1:x(a),x2:x(b),y1:y,y2:y,stroke:late,'stroke-width':2,'stroke-opacity':.62}),
          node('circle',{cx:x(a),cy:y,r:4.6,stroke:'#5c7292','stroke-width':1.5,fill:'#f8fbff'}),
          node('circle',{cx:x(b),cy:y,r:4.3,fill:late}),
          tx(555,y+4,(v>=0?'+':'')+v.toFixed(2),'browser-value')
        ]));
      });
      g.push(node('circle',{cx:25,cy:top+rows.length*step+4,r:4.5,fill:'#fff',stroke:'#5c7292'}),
        tx(34,top+rows.length*step+8,'早期','browser-tick'),
        node('circle',{cx:83,cy:top+rows.length*step+4,r:4.5,fill:'#087e83'}),
        tx(92,top+rows.length*step+8,'近期（升）','browser-tick'),
        node('circle',{cx:167,cy:top+rows.length*step+4,r:4.5,fill:'#ae4468'}),
        tx(176,top+rows.length*step+8,'近期（降）','browser-tick'));
      return {...data,marks:nextMarks,width:w,height:top+rows.length*step+25,nodes:[node('g',{id:'figure_1',class:'browser-rows'},g)]};
    }
    const marks=Object.entries(data.marks),notes=oldTexts.filter(t=>/^\d+\.\d+（/.test(t));
    const rows=marks.map(([key,[raw]],i)=>{
      if(timeline){const m=raw.match(/^(.*?) · (\d{4})–(\d{4}) · 突现强度 ([\d.]+)$/);return m?[key,m[1],+m[4],m[4]+'×',+m[2],+m[3]]:null;}
      const m=raw.match(/^数值 · (.*)：([\d.]+)$/);
      return m?[key,m[1],+m[2],m[2],notes[i]?.split('（')[1]?.replace('）','')||'']:null;
    });
    if(rows.some(r=>!r))return data;
    if(!timeline)rows.reverse();
    const chartHeight=top+rows.length*step+30, lo=timeline?1990:0,hi=timeline?2025:(id==='05'?.175:.14);
    const lin=v=>left+(v-lo)/(hi-lo)*(right-left);
    const node=(tag,a={},c=[])=>[tag,a,c];
    const tx=(x,y,t,cls='',extra={})=>node('text',{x,y,class:cls,...extra},t);
    const g=[], span=rows.length*step;
    const band=node('rect',{x:12,y:29,width:w-25,height:span+12,rx:10,fill:'#f6f9fd'});
    g.push(band);
    const ticks=timeline?[1990,1995,2000,2005,2010,2015,2020,2025]:(id==='05'?[0,.05,.10,.15]:[0,.04,.08,.12]);
    ticks.forEach(v=>{
      g.push(node('line',{x1:lin(v),x2:lin(v),y1:35,y2:top+span-11,stroke:'#dbe6f3'}));
      g.push(tx(lin(v),22,timeline?v.toString():v.toFixed(2),'browser-tick',{'text-anchor':'middle'}));
    });
    g.push(tx(21,22,timeline?'关键词':'排序 · 从高到低','browser-head'));
    g.push(tx(558,22,timeline?'强度':'距离','browser-head'));
    rows.forEach(([key,name,value,valueText,extra,to],i)=>{
      const y=top+i*step;
      if(i%2===0)g.push(node('rect',{x:13,y:y-12,width:w-27,height:24,rx:4,fill:'#ffffff','fill-opacity':'.8'}));
      if(!timeline&&extra){
        data.marks[key]=[data.marks[key][0]+' · '+extra];
      }
      const color=timeline?(value>=3?'#a34373':'#617caf'):(i<3?'#197a80':'#547eaf');
      const x=timeline?lin(extra):left, end=timeline?lin(to):lin(value);
      const show=name.length>26?name.slice(0,25)+'…':name;
      g.push(node('g',{id:key,class:'browser-row'},[
        node('rect',{x:13,y:y-12,width:w-27,height:24,rx:4,fill:'transparent',class:'browser-hit'}),
        tx(21,y+4,show,'browser-label'),
        node('rect',{x,y:y-5.5,width:Math.max(2,end-x),height:11,rx:5.5,fill:color,class:'browser-bar'}),
        tx(558,y+4,timeline?value.toFixed(2)+'×':valueText,'browser-value')
      ]));
    });
    return {...data,width:w,height:chartHeight,nodes:[node('g',{id:'figure_1',class:'browser-rows'},g)]};
  }
  function readableLabels(svg,host){
    const original=[...svg.querySelectorAll('text')].filter(t=>t.textContent.trim()&&!t.closest('.print-copy'));
    if(!original.length)return;
    const scope=document.getElementById('figure-note');
    const disclosure=el('details','web-label-index');
    disclosure.append(el('summary','','查看完整图内标签'));
    const list=el('ul');
    const all=[...new Set(original.map(t=>t.textContent.trim()))];
    for(const label of all)list.append(el('li','',label));
    disclosure.append(list);scope.append(disclosure);

    const wire=(t)=>{
      if(t.classList.contains('browser-head'))return 1;
      if(t.classList.contains('browser-value'))return 5;
      if(t.closest('[id^="legend"]'))return 3;
      if(t.closest('[id^="xtick_"],[id^="ytick_"]')||t.classList.contains('browser-tick'))return 4;
      if(t.closest('[id^="matplotlib.axis"]'))return 0;
      return 2;
    };
    const prio=[...original].sort((a,b)=>wire(a)-wire(b));
    const overlaps=(a,b)=>a.left < b.right+3 && a.right+3 > b.left && a.top < b.bottom+1 && a.bottom+1 > b.top;
    let ticket=0;
    function measure(){
      ticket=0;
      const rem=parseFloat(getComputedStyle(document.documentElement).fontSize);
      const target=rem*(parseFloat(getComputedStyle(document.body).getPropertyValue('--chart-label-floor'))||.875);
      if(!target)return;
      const bounds=host.getBoundingClientRect();
      // Convert the established reading size to SVG units, accounting for both
      // the viewBox zoom factor and transforms on a label's ancestor groups.
      const candidates=[];
      for(const t of prio){
        t.classList.remove('web-label-collision');
        const matrix=t.getScreenCTM();
        if(!matrix||getComputedStyle(t).display==='none')continue;
        const scale=Math.hypot(matrix.c,matrix.d);
        if(!scale)continue;
        const emphasis=wire(t) <= 2 ? .85 : 0;
        t.style.setProperty('font-size',Math.ceil((target+emphasis+.18)/scale*100)/100+'px','important');
        candidates.push(t);
      }
      const kept=[];
      const hide=[];
      for(const t of candidates){
        const r=t.getBoundingClientRect();
        if(!r.width||!r.height||r.left<bounds.left+2||r.right>bounds.right-2||r.top<bounds.top+2||r.bottom>bounds.bottom-2||kept.some(k=>overlaps(r,k)))hide.push(t);
        else kept.push(r);
      }
      for(const t of hide)t.classList.add('web-label-collision');
      svg.dataset.labelSize=String(target);
    }
    const schedule=()=>{if(!ticket)ticket=requestAnimationFrame(measure);};
    new ResizeObserver(schedule).observe(host);
    new MutationObserver(schedule).observe(svg,{attributes:true,attributeFilter:['viewBox','class']});
    window.addEventListener('resize',schedule);
    document.fonts?.ready.then(schedule);
    schedule();
  }
  function fitToViewport(host){
    const card=host.closest('.report-chart'), heading=document.querySelector('.slide-heading');
    const rail=document.querySelector('.reading-rail'), note=document.getElementById('figure-note');
    const layout=card.parentElement, after=document.querySelector('.chapter-next');
    let ticket=0;
    function measure(){
      ticket=0;
      const height=document.documentElement.clientHeight, narrow=matchMedia('(max-width:760px)').matches;
      const y=host.getBoundingClientRect().top+scrollY;
      let tail=12+parseFloat(getComputedStyle(card).paddingBottom);
      for(let node=host.nextElementSibling;node;node=node.nextElementSibling){
        if(node.hidden||!node.getClientRects().length)continue;
        const css=getComputedStyle(node);
        tail+=node.getBoundingClientRect().height+(parseFloat(css.marginTop)||0)+(parseFloat(css.marginBottom)||0);
      }
      // Keep the main graphic and its source link in frame; additional reading
      // can still scroll. Exception: extremely short windows preserve a usable
      // minimum chart size rather than clipping data.
      const available=Math.floor(height-y-tail);
      const min=height>=680?124:145;
      const chart=Math.max(min,available);
      const value=chart+'px';
      if(host.style.getPropertyValue('--chart-budget')!==value)host.style.setProperty('--chart-budget',value);
      const top=layout.getBoundingClientRect().top+scrollY;
      const budget=Math.max(180,Math.floor(height-top-16))+'px';
      if(!narrow && rail.style.getPropertyValue('--rail-budget')!==budget)rail.style.setProperty('--rail-budget',budget);
    }
    const schedule=()=>{if(!ticket)ticket=requestAnimationFrame(measure);};
    const changes=new ResizeObserver(schedule);
    changes.observe(heading);
    for(const el of card.children)if(el!==host)changes.observe(el);
    if(after)changes.observe(after);
    window.addEventListener('resize',schedule);
    document.fonts?.ready.then(schedule);
    new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
    new MutationObserver(schedule).observe(note,{attributes:true,attributeFilter:['hidden']});
    measure();
  }
  function setup(svg,data,api){
    const id=document.body.dataset.figure,[label,,family]=meta[Number(id)-1],host=svg.parentElement;
    document.body.dataset.webChart=family;
    styleMarks(svg,data,id,family);
    const matrix=family==='matrix'?(data.matrix||thickenMatrix(svg,data,id)):null;
    const status=el('span','web-selected','未选中标记');status.setAttribute('aria-live','polite');
    const focus=btn('专注看图',()=>{
      const focused=document.body.classList.toggle('web-focus');
      focus.textContent=focused?'退出专注':'专注看图';
      focus.setAttribute('aria-pressed',String(focused));
      if(focused)host.closest('.report-chart').scrollIntoView({block:'start'});
    });
    focus.setAttribute('aria-pressed','false');
    document.getElementById('read-note').before(focus);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('web-focus'))focus.click();});
    const stage=el('div','web-stage-caption');
    const name=el('span','web-chart-type',label);stage.append(name);
    if(id==='06')stage.append(el('span','web-narrow-axis','1990–1994 → 2020–2025'));
    if(id==='14')stage.append(el('span','web-narrow-axis','施引主题 → 被引主题'));
    host.before(stage);
    if(family==='network'){
      const soften=btn('弱化连线',()=>{
        const active=svg.classList.toggle('web-soft-edges');soften.setAttribute('aria-pressed',String(active));
      },'web-inline');soften.setAttribute('aria-pressed','false');stage.append(soften);
      if(svg.querySelector('.web-node-label')){
        svg.classList.add('web-less-labels');
        const labels=btn('显示标签',()=>{
          const hidden=svg.classList.toggle('web-less-labels');labels.textContent=hidden?'显示标签':'隐藏标签';labels.setAttribute('aria-pressed',String(!hidden));
        },'web-inline');labels.setAttribute('aria-pressed','false');stage.append(labels);
      }
    }
    const footer=el('div','web-stage-footer');
    footer.append(status);
    const clear=btn('清除',()=>api.clear(),'web-clear');clear.hidden=true;footer.append(clear);
    host.after(footer);
    const legend=makeLegend(svg,data,id,summary=>{
      document.getElementById('mark-mode').value='group';api.pick(summary,false);
    });
    if(legend){
      const legendTitle=el('span','web-legend-title',legend.childElementCount>8?'主题图例 · 可横向滚动':'可点选图例');
      const wrapper=el('div','web-legend-wrap');wrapper.append(legendTitle,legend);footer.after(wrapper);
    }
    if(matrix){
      const scale=el('span','web-matrix-scale');
      scale.append(el('span','','0%'),el('i'),el('span','',matrix.max.toFixed(matrix.max%1?1:0)+'%'));
      scale.setAttribute('aria-label','颜色标尺：份额从 0 到 '+matrix.max+' percent');stage.append(scale);
      if(matrix.rows){
        const form=el('div','web-matrix-pair');form.setAttribute('aria-label','直接定位矩阵格');
        const create=(title,items)=>{
          const label=el('label','',title), select=el('select');
          select.append(new Option('请选择', ''));
          items.forEach((x,i)=>select.append(new Option((i+1)+'. '+x,x)));
          label.append(select);form.append(label);return select;
        };
        const r=create(id==='13'?'施引主题':'合作社群',matrix.rows);
        const c=create(id==='13'?'被引主题':'研究主题',matrix.cols);
        r.onchange=c.onchange=()=>{
          if(!r.value||!c.value)return;
          const entry=Object.entries(data.marks).find(([,m])=>{const [a,b]=axesOf(m[0],id);return a===r.value&&b===c.value;});
          const mark=entry&&svg.querySelector('#'+entry[0]);if(mark)api.pick([entry[1][0],mark,mark],false);
        };
        matrix.select=[r,c];stage.after(form);
      }
    }
    const panels=(panelNames[id]||[]).map((name,i)=>[name,svg.querySelector('#axes_'+(i+1))]).filter(([,part])=>part);
    if(panels.length>1){
      const opts=el('div','web-panel-tabs');opts.setAttribute('aria-label','切换子图');
      function set(on,part){
        for(const b of opts.children)b.setAttribute('aria-pressed',String(b===on));
        if(!part){api.frame([0,0,data.width,data.height]);return;}
        const b=part.getBBox(), x=Math.max(0,b.x-7), y=Math.max(0,b.y-7);
        api.frame([x,y,Math.min(data.width-x,b.width+14),Math.min(data.height-y,b.height+14)]);
      }
      const all=btn('全部',()=>set(all,null));all.setAttribute('aria-pressed','true');opts.append(all);
      for(const [name,part] of panels){const b=btn(name,()=>set(b,part));b.setAttribute('aria-pressed','false');opts.append(b);}
      stage.after(opts);
      document.getElementById('reset').addEventListener('click',()=>{for(const b of opts.children)b.setAttribute('aria-pressed',String(b===all));});
    }
    readableLabels(svg,host);
    fitToViewport(host);
    return {selection(summary,mark){
      status.textContent=summary||'未选中标记';status.title=summary||'';clear.hidden=!summary;
      if(matrix?.select){const [r,c]=summary?axesOf(summary,id):['',''];matrix.select[0].value=r||'';matrix.select[1].value=c||'';}
      if(legend)for(const b of legend.children)b.setAttribute('aria-pressed',String(b.dataset.markKey===mark?.dataset.mark));
    }};
  }
  return {setup,layout};
})();
