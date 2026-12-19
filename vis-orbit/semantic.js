// Keep the same rigid rotation and scale for every subset on a given viewport.
function semanticPage() {
  const chosen = selected(), active = new Set(chosen);
  const classified = chosen.filter(i => P[i][2] >= 0);
  const rank = countBy(classified, i => P[i][2]);
  const info = S.t === null ? rank.length+' 个主题' : esc(topicName(S.t));
  $('scene').innerHTML = `
    <figure class="sm-map">
      <div class="sm-head">
        <div class="sm-count"><strong>${fmt(chosen.length)}</strong> 篇论文 <span>·　${info}</span></div>
        <div class="sm-zoom">
          <button type="button" id="sm-out" aria-label="缩小" title="缩小">−</button>
          <button type="button" id="sm-fit" title="恢复全貌" aria-label="恢复全貌">100%</button>
          <button type="button" id="sm-in" aria-label="放大" title="放大">+</button>
        </div>
      </div>
      <div class="sm-stage" id="sm-stage">
        <canvas id="sm-cloud" tabindex="0" aria-label="论文语义分布。加减号缩放，Shift 加方向键平移，数字 0 恢复全貌。"></canvas>
        <div id="sm-tags"></div>
        ${chosen.length ? '' : '<p class="sm-blank">该范围内无论文，请调整年份或主题。</p>'}
      </div>
      <figcaption class="sm-note">
        <span>每个点代表一篇论文，位置相近表示文本可能相似。<span class="sm-key">灰点未归类${chosen.length < P.length ? '，暗点在筛选范围外' : ''}。</span></span>
        <span class="sm-help">缩放或拖动画布，点选主题或论文</span>
      </figcaption>
    </figure>`;

  const canvas = $('sm-cloud'), tags = $('sm-tags');
  if (!canvas.clientWidth || !canvas.clientHeight) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2.5,window.devicePixelRatio || 1);
  canvas.width = Math.round(w*dpr);
  canvas.height = Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const narrow = w < 580, compact = w < 850;
  // A rotation preserves point distances and uses the available width.
  const theta = w>h*1.35 ? Math.PI/9 : 0, cos = Math.cos(theta), sin = Math.sin(theta);
  const X = P.map(p=> p[5]*cos-p[6]*sin), Y = P.map(p=> -p[5]*sin-p[6]*cos);
  const [x0,x1,y0,y1] = [Math.min(...X),Math.max(...X),Math.min(...Y),Math.max(...Y)];
  const unit = Math.min((w-(narrow?28:64))/(x1-x0),(h-48)/(y1-y0));
  const data = ids.map(i=>({
    x:(X[i]-(x0+x1)/2)*unit, y:(Y[i]-(y0+y1)/2)*unit,
    t:P[i][2], lit:active.has(i)
  }));
  const dots = new Map();
  for(const key of Object.keys(L)){
    const t = Number(key), shade = color(t);
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
    const brush = sprite.getContext('2d');
    // Falloff is drawn with the same hue, via a separate low-opacity halo pass.
    brush.fillStyle=shade; brush.globalAlpha=.055;
    for(const r of [31,21,15,11]){brush.beginPath();brush.arc(32,32,r,0,Math.PI*2);brush.fill()}
    brush.globalAlpha=.95; brush.beginPath();brush.arc(32,32,7.3,0,Math.PI*2);brush.fill();
    dots.set(t,sprite);
  }
  let zoom = 1, dx = 0, dy = 0, frame = 0;
  const positions = data.map(()=>[0,0]);
  const box = (x,y,width,height)=>({x,y,w:width,h:height});
  const group = new Map();
  for(const i of classified){
    const key = data[i].t;
    if(!group.has(key)) group.set(key,[]);
    group.get(key).push(i);
  }
  function annotate() {
    // Choose sparse label positions. Zero-overlap is mandatory for labels.
    const taken = [], fragment = document.createDocumentFragment();
    const cap = narrow ? 4 : compact ? 6 : 8;
    for(const [t,n] of rank){
      if(taken.length >= cap) break;
      const visible = group.get(t).filter(i=>{
        const [x,y]=positions[i];return x>=0&&y>=0&&x<=w&&y<=h
      });
      if(!visible.length)continue;
      const [u,v] = [0,1].map(k=>visible.map(i=>positions[i][k]).sort((a,b)=>a-b)[Math.floor(visible.length*.5)]);
      const best = visible.reduce((a,i)=>{
        const [x,y]=positions[i], d=(x-u)**2+(y-v)**2;
        return d<a.d?{d,x,y}:a
      },{d:Infinity});
      const {x,y} = best, title=short(t), width=title.length*(narrow?13:14)+26, height=30;
      let bestCost=Infinity, chosenBox;
      const heading=Math.atan2(y-h/2,x-w/2);
      for(const r of (narrow?[34,57]:[46,76,104])){
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6, side=Math.sign(Math.cos(a)), above=Math.sin(a);
          let left=x+Math.cos(a)*r-width/2;
          if(Math.abs(Math.cos(a))>.4)left+=side*width/2;
          const top=y+above*r-height/2;
          const b=box(left,top,width,height);
          if(left<6||top<4||left+width>w-6||top+height>h-4)continue;
          if(taken.some(c=>!(c.x+c.w+6<left||left+width+6<c.x||c.y+c.h+7<top||top+height+7<c.y)))continue;
          let cost=r/20+2*(1-Math.cos(a-heading));
          for(const i of chosen){
            const [px,py]=positions[i];
            if(px>left-3&&px<left+width+3&&py>top-3&&py<top+height+3)cost+=1.2;
            if(cost>=bestCost)break;
          }
          if(cost<bestCost){bestCost=cost;chosenBox=b}
        }
      }
      if(!chosenBox)continue;
      taken.push(chosenBox);
      const b=chosenBox, c=color(t);
      ctx.globalAlpha=.69;ctx.strokeStyle=c;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(b.x+width/2,b.y+height/2);ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,4.4,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
      const button=document.createElement('button');
      button.className='sm-tag';
      button.style.cssText='left:'+b.x+'px;top:'+b.y+'px;width:'+width+'px;--ink:'+c;
      button.textContent=title;
      button.title=topicName(t)+' · '+n+' 篇'+(S.t===t?' · 清除主题':'');
      button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-pressed',String(S.t===t));
      button.onclick=()=>go('semantic',{t:S.t===t?null:t});
      fragment.append(button);
    }
    tags.replaceChildren(fragment);
  }
  function draw(){
    frame=0;
    ctx.clearRect(0,0,w,h);
    const r = Math.min(4.4,(narrow?1.35:1.85)*Math.sqrt(zoom)*(chosen.length<350?1.45:1));
    ctx.fillStyle='#838da9';ctx.globalAlpha=.21;
    for(const i of ids){
      const p=data[i],xy=positions[i];
      xy[0]=w/2+p.x*zoom+dx;xy[1]=h/2+p.y*zoom+dy;
      if(!p.lit)ctx.fillRect(xy[0]-1,xy[1]-1,2,2);
    }
    ctx.globalCompositeOperation='source-over';
    for(const i of chosen){
      const [x,y]=positions[i], t=data[i].t;
      if(x<-16||x>w+16||y<-16||y>h+16)continue;
      const size=r*(t<0&&S.t===null?2.75:4.35);
      ctx.globalAlpha=t<0&&S.t===null ? .54 : .92;
      ctx.drawImage(dots.get(t),x-size,y-size,2*size,2*size);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    annotate();
    $('sm-fit').textContent=Math.round(100*zoom)+'%';
    $('sm-out').disabled=zoom<=1;$('sm-in').disabled=zoom>=12;
  }
  function adjust(x,y,next,panX=0,panY=0){
    hideTip();canvas.style.cursor='grab';
    const z=Math.max(1,Math.min(12,next)), k=z/zoom;
    const clamp=(n,m)=>Math.min(m,Math.max(-m,n));
    dx=clamp(dx*k+(x-w/2)*(1-k)+panX,(z-1)*w/2);
    dy=clamp(dy*k+(y-h/2)*(1-k)+panY,(z-1)*h/2);
    zoom=z;
    if(!frame)frame=requestAnimationFrame(()=>{if(canvas.isConnected)draw()});
  }
  $('sm-in').onclick=()=>adjust(w/2,h/2,zoom*1.5);
  $('sm-out').onclick=()=>adjust(w/2,h/2,zoom/1.5);
  $('sm-fit').onclick=()=>adjust(w/2,h/2,1);
  canvas.onkeydown=e=>{
    const steps={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]};
    if(steps[e.key]&&!e.shiftKey)return;
    if(!['+','=','-','0',...Object.keys(steps)].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    adjust(w/2,h/2,e.key==='0'?1:e.key==='-'?zoom/1.4:steps[e.key]?zoom:zoom*1.4,...(steps[e.key]||[]));
  };
  const point=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  function nearest(x,y,gap){
    let best=null,dist=gap*gap;
    for(const i of chosen){
      const [u,v]=positions[i],d=(u-x)**2+(v-y)**2;
      if(d<dist){dist=d;best=i}
    }
    return best;
  }
  const pointers=new Map();
  let start=null,tap=false;
  function gesture(){
    const [a,b]=pointers.values();
    if(!b)return [a[0],a[1],0];
    return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    hideTip();canvas.setPointerCapture(e.pointerId);
    start=point(e);pointers.set(e.pointerId,start);tap=pointers.size===1;
  };
  canvas.onpointermove=e=>{
    const [x,y]=point(e);
    if(pointers.has(e.pointerId)){
      const [u,v,r]=gesture();pointers.set(e.pointerId,[x,y]);
      const [a,b,s]=gesture();
      if(Math.hypot(x-start[0],y-start[1])>5)tap=false;
      if(!tap){adjust(u,v,r>1?zoom*s/r:zoom,a-u,b-v);canvas.style.cursor='grabbing'}
    }else if(e.pointerType!=='touch'){
      const i=nearest(x,y,8);
      canvas.style.cursor=i!==null?'pointer':zoom>1?'grab':'default';
      if(i===null)hideTip();else tooltip(e,paperTip(i));
    }
  };
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(tap){const i=nearest(...point(e),e.pointerType==='touch'?15:8);if(i!==null)paper(i)}
    tap=false;canvas.style.cursor=zoom>1?'grab':'default';
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointers.delete(e.pointerId))tap=false};
  canvas.onpointerleave=hideTip;
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||!e.deltaY)return;
    if(e.deltaY>0&&zoom<=1)return;
    e.preventDefault();
    adjust(...point(e),zoom*Math.exp(-Math.max(-150,Math.min(150,e.deltaY*(e.deltaMode?18:1)))*.0025));
  },{passive:false});
  draw();
}
