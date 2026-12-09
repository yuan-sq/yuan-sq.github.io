'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const host = $('chart'), tip = $('tip');
  const ns = 'http://www.w3.org/2000/svg';
  const tags = new Set(['g','defs','path','text','use','clipPath','rect','circle','line','polygon','polyline','style','linearGradient','stop']);
  const attr = /^[A-Za-z][A-Za-z0-9-]*$/;
  let svg, data, selected, box, base, drag, ui, moved = false;
  const kind=document.body.dataset.kind,mode=$('mark-mode'),search=$('mark-query'),res=$('search-results');
  const index=[];
  $('read-note').onclick = () => {
    const panel = $('figure-note');
    panel.hidden = !panel.hidden;
    $('read-note').setAttribute('aria-expanded', String(!panel.hidden));
  };
  function render([name, attrs, children]) {
    if (!tags.has(name)) throw Error('Unexpected SVG primitive: '+name);
    const el = document.createElementNS(ns,name);
    for(const [k,v] of Object.entries(attrs)) {
      if (!attr.test(k) || /^on/i.test(k) || (k === 'href' && !/^#[\w-]+$/.test(v))) continue;
      el.setAttribute(k,v);
    }
    if (typeof children === 'string') el.textContent = children;
    else for(const child of children || []) el.append(render(child));
    const m = data.marks[attrs.id];
    if (m) {
      el.dataset.mark = attrs.id;
      const title = document.createElementNS(ns,'title');
      title.textContent = m[0];
      el.prepend(title);
      const rows = m[1];
      if (Array.isArray(rows) && Array.isArray(rows[0])) {
        el.dataset.samples = 'band';
      } else if (Array.isArray(rows)) {
        el.dataset.samples = 'point';
        const uses = [...el.querySelectorAll('use')];
        if (rows.length === 1) el.dataset.index='0';
        if (uses.length === rows.length) uses.forEach((u,i) => { u.dataset.index=String(i); });
      }
    }
    return el;
  }
  function drawBox() {
    svg.setAttribute('viewBox',box.join(' '));
    svg.classList.toggle('is-zoomed',box[2] < base[2]-.001);
    $('zoom-out').disabled=box[2]>=base[2]-.001;
    $('zoom-in').disabled=box[2]<=base[2]/8+.001;
    $('reset').disabled=$('zoom-out').disabled && !selected;
  }
  function transform(x,y) {
    const mat=svg.getScreenCTM();
    return mat ? new DOMPoint(x,y).matrixTransform(mat.inverse()) : {x:0,y:0};
  }
  function fit() {
    box[0]=Math.max(base[0],Math.min(base[0]+base[2]-box[2],box[0]));
    box[1]=Math.max(base[1],Math.min(base[1]+base[3]-box[3],box[1]));
  }
  function zoom(amount,cx,cy) {
    if(!svg)return;
    let [x,y,w,h]=box;
    let scale=Math.max(.125,Math.min(1,w*amount/base[2]));
    const px=(cx-x)/w,py=(cy-y)/h; const nw=base[2]*scale,nh=base[3]*scale;
    box=[cx-px*nw,cy-py*nh,nw,nh];fit();drawBox();
  }
  function centerZoom(amount) { if(box)zoom(amount,box[0]+box[2]/2,box[1]+box[3]/2); }
  function hideTip(){tip.hidden=true;}
  function markOf(e) {
    const mark=e.target.closest?.('[data-mark]');
    if(!mark)return null;
    const [name,rows]=data.marks[mark.dataset.mark];
    let hit=e.target.closest?.('[data-index]');
    let item=hit && rows?.[Number(hit.dataset.index)];
    if(mark.dataset.samples==='band' && rows?.length){
      const shape=mark.querySelector('path'), bounds=shape?.getBBox();
      if(bounds && bounds.width) {
        const p=transform(e.clientX,e.clientY); const i=Math.min(rows.length-1,Math.max(0,Math.round((p.x-bounds.x)/bounds.width*(rows.length-1))));
        item=name+' · '+rows[i].join('：');
      }
    }
    return [item || name,hit || mark,mark];
  }
  function clear() {
    if(selected) selected.node.classList.remove('is-picked');
    selected=null; ui?.selection(); $('picked').hidden=true; if($('no-pick'))$('no-pick').hidden=false;
    focusMarks(); if(svg)drawBox();
  }
  let lastTouch=-Infinity;
  function matrixAxes(str){
    if(str.includes(' → ')){
      const [src,dst]=str.split(' → ');
      return [src,dst.split(' · ')[0]];
    }
    return str.split(' · ').slice(0,2);
  }
  function focusMarks(){
    if(!svg)return;
    const marks=[...svg.querySelectorAll('[data-mark]')];
    marks.forEach(m=>m.classList.remove('focus-group'));
    svg.removeAttribute('data-focus');
    if(!selected||mode.value==='single')return;
    const baseName=data.marks[selected.mark.dataset.mark]?.[0]||selected.summary;
    let matches=[];
    if(kind==='matrix'){
      const i=mode.value==='row'?0:1;
      const target=matrixAxes(baseName)[i];
      matches=marks.filter(m=>matrixAxes(data.marks[m.dataset.mark][0])[i]===target);
    }else if(kind==='network'){
      const picked=selected.summary.split(' · ')[0];
      const ids=picked.split(/ [↔→] /).map(x=>x.trim()).filter(Boolean);
      matches=marks.filter(m=>{
        const name=data.marks[m.dataset.mark][0].split(' · ')[0];
        return name.split(/ [↔→] /).some(x=>ids.includes(x.trim()));
      });
    }else matches=marks.filter(m=>data.marks[m.dataset.mark][0]===baseName);
    if(!matches.includes(selected.mark))matches.push(selected.mark);
    matches.forEach(m=>m.classList.add('focus-group'));svg.dataset.focus=mode.value;
  }
  function pick(match,toggle=true){
    if(!match){clear();return;}
    const [summary,node,mark]=match;
    if(toggle&&selected?.node===node && selected?.summary===summary){clear();return;}
    clear(); selected={node,summary,mark}; node.classList.add('is-picked');
    ui?.selection(summary,mark); $('picked-text').textContent=summary; $('picked').hidden=false; $('no-pick').hidden=true;
    const reverse=$('reverse-cell');
    if(reverse){const [a,b]=matrixAxes(summary);reverse.hidden=!(a&&b&&a!==b);}
    focusMarks();drawBox();
  }
  if($('reverse-cell'))$('reverse-cell').onclick=()=>{
    const [a,b]=matrixAxes(selected?.summary||'');
    const match=index.find(item=>{const [x,y]=matrixAxes(item[0]);return x===b&&y===a;});
    if(match)pick(match,false);
  };
  mode.onchange=focusMarks;
  function refreshSearch(){
    const q=search.value.trim().toLocaleLowerCase();
    res.replaceChildren();res.hidden=!q;if(!q)return;
    const seen=new Set(); let count=0;
    for(const item of index){
      if(!item[0].toLocaleLowerCase().includes(q)||seen.has(item[0]))continue;
      seen.add(item[0]);
      const b=document.createElement('button');b.type='button';b.textContent=item[0];
      b.onclick=()=>{pick(item,false);res.hidden=true;};
      res.append(b);if(++count>=8)break;
    }
    if(!count){const p=document.createElement('p');p.textContent='没有匹配，试试更短的关键词，或直接点图。';res.append(p);}
  }
  search.oninput=refreshSearch;
  document.querySelectorAll('.jump-chip').forEach(b=>b.onclick=()=>{
    search.value=b.dataset.query;refreshSearch();
    const hit=res.querySelector('button');
    if(hit){hit.focus({preventScroll:true});hit.click();}
  });
  function touchMark(e){
    const x=e.clientX,y=e.clientY;
    return markOf(e) || [[0,0],[4,0],[-4,0],[0,4],[0,-4],[8,0],[-8,0],[0,8],[0,-8]]
      .map(([dx,dy])=>markOf({clientX:x+dx,clientY:y+dy,target:document.elementFromPoint(x+dx,y+dy)||svg}))
      .find(Boolean);
  }
  function includeLabels(){
    const ctm=svg.getScreenCTM();
    if(!ctm)return;
    const inv=ctm.inverse();
    let x0=0,y0=0,x1=data.width,y1=data.height;
    for(const text of svg.querySelectorAll('text')){
      if(!text.getClientRects().length)continue;
      const r=text.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      const a=new DOMPoint(r.left,r.top).matrixTransform(inv);
      const b=new DOMPoint(r.right,r.bottom).matrixTransform(inv);
      x0=Math.min(x0,a.x);y0=Math.min(y0,a.y);x1=Math.max(x1,b.x);y1=Math.max(y1,b.y);
    }
    const full=box.every((n,i)=>n===base[i]);
    base=[x0-4,y0-4,x1-x0+8,y1-y0+8];
    host.style.setProperty('--scene-ratio',base[2]+' / '+base[3]);
    if(full){box=[...base];drawBox();}
  }
  function start() {
    host.replaceChildren(svg);
    ui = window.ReportWebChart?.setup(svg,data,{clear,pick,frame(next){box=next[0]===0&&next[1]===0&&next[2]===data.width&&next[3]===data.height?[...base]:next;drawBox();hideTip();}});
    for(const m of svg.querySelectorAll('[data-mark]')){
      const [name,rows]=data.marks[m.dataset.mark];
      index.push([name,m,m]);
      if(!rows||m.dataset.samples!=='point')continue;
      for(const point of m.querySelectorAll('[data-index]')){
        const item=rows[Number(point.dataset.index)];
        if(item)index.push([item,point,m]);
      }
      if(m.dataset.index==='0'&&rows[0])index.push([rows[0],m,m]);
    }
    svg.addEventListener('pointermove',e => {
      if(drag){
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(Math.abs(dx)+Math.abs(dy)>4)moved=true;
        if(moved){
          box[0]=drag.box[0]-dx*drag.scale;
          box[1]=drag.box[1]-dy*drag.scale;
          fit();drawBox();
        }
        return;
      }
      if(e.pointerType==='touch')return;
      const found=markOf(e);
      if(!found){hideTip();return;}
      tip.textContent=found[0];tip.hidden=false;
      tip.style.left=Math.max(5,Math.min(e.clientX+13,innerWidth-tip.offsetWidth-5))+'px';
      tip.style.top=Math.max(5,Math.min(e.clientY+14,innerHeight-tip.offsetHeight-5))+'px';
    });
    svg.addEventListener('pointerleave',hideTip);
    svg.addEventListener('pointerdown',e => {
      moved=false;
      if (box[2]>=base[2]-.001 || e.button!==0)return;
      const scale=1/(svg.getScreenCTM()?.a || 1);
      drag={x:e.clientX,y:e.clientY,scale,box:[...box]};
      svg.classList.add('is-panning');hideTip();
    });
    function stop(){drag=null;svg.classList.remove('is-panning');}
    window.addEventListener('pointerup',stop);
    window.addEventListener('pointercancel',stop);
    svg.addEventListener('pointerup',e => {
      if(e.pointerType!=='touch'||moved)return;
      lastTouch=performance.now();
      pick(touchMark(e));
    });
    svg.addEventListener('click',e => {
      if(performance.now()-lastTouch<650)return;
      if(moved){moved=false;return;}
      pick(markOf(e));
    });
    svg.addEventListener('wheel',e => {
      if(!e.ctrlKey&&!e.metaKey)return;
      e.preventDefault(); const p=transform(e.clientX,e.clientY);
      zoom(e.deltaY>0?1.2:.83,p.x,p.y);
    },{passive:false});
    drawBox();includeLabels();
    document.fonts?.ready.then(includeLabels);
  }
  $('zoom-in').onclick=()=>centerZoom(.75);
  $('zoom-out').onclick=()=>centerZoom(1/.75);
  $('clear-pick').onclick=clear;
  $('reset').onclick=()=>{if(!svg)return;box=[...base];clear();hideTip();drawBox();};
  document.addEventListener('keydown', e => {
    if(e.key==='Escape'){clear();hideTip();res.hidden=true;}
  });
  async function init() {
    const zipped=typeof DecompressionStream==="function";
    if(!zipped)throw Error("This browser does not support compressed vector data");
    const url=host.dataset.scene;
    const response=await fetch(url);
    if(!response.ok)throw Error('HTTP '+response.status);
    if(zipped) {
      const bytes=new Uint8Array(await response.arrayBuffer());
      data=bytes[0]===0x1f && bytes[1]===0x8b
        ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
        : JSON.parse(new TextDecoder().decode(bytes));
    } else data=await response.json();
    if(data.version!==1||!data.width||!data.height)throw Error('Invalid chart data');
    if(document.body.dataset.figure==='18')for(const mark of Object.values(data.marks))mark[0]=mark[0].replace(/合著 ([\d.]+) 次/,'边权重 $1');
    if(window.ReportWebChart)data=window.ReportWebChart.layout(data,document.body.dataset.figure);
    host.style.setProperty('--scene-ratio',data.width+' / '+data.height);
    base=[0,0,data.width,data.height];box=[...base];
    svg=document.createElementNS(ns,'svg');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-labelledby','figure-title figure-caption');
    const group=document.createDocumentFragment();
    for(const item of data.nodes)group.append(render(item));
    svg.append(group);start();
  }
  init().catch(e => {
    console.error(e);const p=document.createElement('p');
    p.className='loading';p.setAttribute('role','alert');
    p.textContent='图表没有加载成功。请刷新页面，或从下方打开报告原图。';
    host.replaceChildren(p);
  });
})();
