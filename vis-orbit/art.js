// A year's papers occupy a stable subset of the luminous points on the cover.
function orbit(){
 const canvas=$('silk'),stage=$('universe'),ctx=canvas.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2);
 const w=canvas.clientWidth,h=canvas.clientHeight,small=w<760, cx=w*(small?.52:.693), cy=h*(small?.64:.521), radius=small?Math.min(w*.435,h*.315):Math.min(w*.28,h*.47);
 canvas.width=w*dpr; canvas.height=h*dpr;
 ctx.scale(dpr,dpr);
 let seed=26071;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {sin,cos,PI}=Math,tau=PI*2,gauss=()=>Math.sqrt(-2*Math.log(1-rand()))*cos(tau*rand());
 const colors=['#ffb993','#ff9cc1','#f18af7','#b288ff','#7592ff','#608bff','#4ccaff','#78faff','#739aff','#9880ff','#b582fe','#ffc1ba'];
 function point(a,u,v,band=0){
   const m=u*2*PI, r= .76+.113*cos(a*3+.66)+.062*sin(2*a+1)+(.183+.082*cos(a*2-1.2))*cos(m+a*2)+v,
   z=.25*sin(m+2*a)+.2*sin(2*a+.25)+.09*cos(3*a+1)+band*.09;
   const x=r*cos(a)*1.14, y=r*sin(a)*.638+z*.78;
   return [cx+radius*(.896*x+.445*y),cy+radius*(-.445*x+.896*y)];
 }
 function halo(x,y,r,c,alpha){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,c);g.addColorStop(1,c+'00');ctx.fillStyle=g;ctx.globalAlpha=alpha;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 ctx.globalCompositeOperation='lighter';
 halo(cx,cy,radius*1.55,'#302277',.16);
 for(let j=0;j<450;j++){
   const a=rand()*tau,p=point(a,rand(),.04*gauss());
   halo(...p,radius*(.05+.24*rand()),colors[Math.floor(a/tau*12)],.011);
 }
 for(let j=0;j<5400;j++){
  const x=rand()*w,y=rand()*h;
  ctx.fillStyle='#a3b7ff';ctx.globalAlpha=rand()**4*.51*(small?1:Math.min(1,x/w*1.45));ctx.beginPath();ctx.arc(x,y,rand()**5*.87+.24,0,7);ctx.fill()
 }
 const gradient=ctx.createLinearGradient(cx-radius*.87,cy+radius*.45,cx+radius*.94,cy-radius*.54);
 ['#57ecff','#4785ff','#8862ff','#cb85ff','#ff8eaa','#ffc99b'].forEach((c,i)=>gradient.addColorStop(i/5,c));
 ctx.strokeStyle=gradient;
 for(let j=0;j<18;j++){
   ctx.beginPath();ctx.ellipse(cx,cy,radius*(1.08+.52*rand()),radius*(.38+.5*rand()),-.25-.49*rand(),0,tau);ctx.lineWidth=.48;ctx.globalAlpha=.07+rand()*.24;ctx.stroke()
 }
 // Offset filaments wrap around a twisted tube. Density is ornamental.
 for(let j=0;j<770;j++){
   const group=j%5, u=[.1,.31,.54,.7,.93][group]+.052*gauss(), v=gauss()*(j%11?.023:.12),phase=rand()*tau,
   start=rand()*tau, length=tau*(.18+.8*rand()), jitter=rand()*.014;
   ctx.beginPath();
   for(let i=0;i<=185;i++){
    const a=start+length*i/185;
    const p=point(a,u+.035*sin(3*a+phase),v+sin(4*a+phase)*jitter,(group-2)*.32);
    if(!i)ctx.moveTo(...p);else ctx.lineTo(...p)
   }
   ctx.globalAlpha=(.043+.21*rand()**4)*(j%11?1:.46);ctx.lineWidth=.25+rand()*.46;ctx.stroke()
 }
 const glints=[];
 for(let j=0;j<34500;j++){
   const a=rand()*tau, xtra=rand()**4, [x,y]=point(a,rand(),gauss()*(.026+xtra*.245),gauss()*xtra*1.2);
   ctx.globalAlpha=.09+.57*rand()**2;ctx.fillStyle=gradient;
   const r=.22+.94*rand()**4;
   ctx.fillRect(x,y,r,r);
   if(j%350===0)glints.push([x,y])
 }
 const base=document.createElement('canvas');base.width=canvas.width;base.height=canvas.height;base.getContext('2d').drawImage(canvas,0,0);
 const stars=P.map((p,i)=>{
  const a=(.93-(p[1]-1990)/36+rand()*.035)*tau, u=((p[2]+1)*.618)%1;
  return [...point(a,u+rand()*.04,.064*gauss()),i,.56+rand()**3*1.52]
 });
 const anchors=[[7,3.37,.6,'体渲染'],[32,4.65,.62,'交互与评估'],[23,.22,.26,'语言模型']];
 stage.querySelectorAll('.beacon').forEach(n=>n.remove());
 anchors.forEach(([t,a,u,label],i)=>{
  const [x,y]=point(a,u,0);
  stage.insertAdjacentHTML('beforeend','<button class="beacon b'+i+'" style="left:'+x+'px;top:'+y+'px;--hue:'+['#79edff','#cfb4ff','#ffb6a1'][i]+'" data-go="focus" data-id="'+t+'"><i></i><span>'+label+'</span></button>')
 });
 function draw(end){
   ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);ctx.globalAlpha=end===2025?1:.51;ctx.drawImage(base,0,0,w,h);ctx.globalCompositeOperation='lighter';
   for(let j=0;j<stars.length;j++){
     const [x,y,i,r]=stars[j];if(P[i][1]>end)continue;
     ctx.globalAlpha=P[i][1]===end?.99:.62;ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
     if(r>1.85){halo(x,y,r*5,'#c8cdff',.32);ctx.globalAlpha=1;ctx.fillStyle='#f3f5ff';ctx.fillRect(x-.83,y-.83,1.66,1.66)}
   }
   for(const [x,y] of glints){halo(x,y,9,'#dcdcfa',.37);ctx.globalAlpha=.8;ctx.fillStyle='#fff';ctx.fillRect(x-.7,y-.7,1.4,1.4)}
   document.querySelectorAll('.beacon').forEach(b=>b.hidden=!P.some(p=>p[2]===+b.dataset.id&&p[1]<=end))
 }
 let hovered;
 function nearestPoint(e){
   const rect=canvas.getBoundingClientRect();let best=e.pointerType==='touch'?225:72;hovered=null;
   for(const [x,y,i] of stars){if(P[i][1]>homeYear)continue;const d=(e.clientX-rect.left-x)**2+(e.clientY-rect.top-y)**2;if(d<best){best=d;hovered=i}}
   canvas.style.cursor=hovered===null?'':'pointer';if(hovered!==null)tooltip(e,paperTip(hovered));else hideTip()
 };
 canvas.onpointermove=e=>{if(e.pointerType!=='touch')nearestPoint(e)};
 canvas.onpointerleave=hideTip;
 canvas.onclick=e=>{nearestPoint(e);if(hovered!=null){stopPlay();paper(hovered)}};
 draw(homeYear);
 // Slow travelling glints trace the same parametric filaments. They never represent papers.
 const old=$('aurora');if(old?.remove)old.remove();
 if(typeof matchMedia==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const overlay=document.createElement('canvas');overlay.id='aurora';overlay.setAttribute('aria-hidden','true');
  const scale=Math.min(1.6,dpr);overlay.width=w*scale;overlay.height=h*scale;
  stage.append(overlay);
  const brush=overlay.getContext('2d');brush.scale(scale,scale);brush.globalCompositeOperation='lighter';
  const ribbons=Array.from({length:21},(_,i)=>[rand()*tau,.04+rand()*.078,[.1,.31,.54,.7,.93][i%5],rand()*.052-.026]);
  let last=-1000;
  function shimmer(ms){
   if(!overlay.isConnected)return;
   requestAnimationFrame(shimmer);
   if(ms-last<42)return;last=ms;brush.clearRect(0,0,w,h);
   if(document.hidden||homeYear!==2025)return;
   for(const [offset,rate,u,v] of ribbons){
    const a=(offset+ms*.001*rate)%tau,c=colors[Math.floor(a/tau*12)],p=point(a,u,v);
    const q=point(a-.17,u,v),light=brush.createLinearGradient(...q,...p);
    light.addColorStop(0,c+'00');light.addColorStop(.85,c+'70');light.addColorStop(1,'#fafbff');
    brush.strokeStyle=light;brush.lineWidth=1;brush.beginPath();
    for(let j=0;j<=22;j++){const b=point(a-(22-j)*.17/22,u,v);if(!j)brush.moveTo(...b);else brush.lineTo(...b)}
    brush.stroke();const aura=brush.createRadialGradient(...p,0,...p,13);
    aura.addColorStop(0,'#f8faff');aura.addColorStop(.14,c+'aa');aura.addColorStop(1,c+'00');brush.fillStyle=aura;brush.fillRect(p[0]-13,p[1]-13,26,26)
   }
  }
  requestAnimationFrame(shimmer)
 }
 return draw
}
