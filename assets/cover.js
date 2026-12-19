function renderVisCover(canvas){
 const ctx=canvas.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2);
 const w=canvas.clientWidth,h=canvas.clientHeight,small=false, cx=w*(small?.52:.71), cy=h*(small?.64:.521), radius=small?Math.min(w*.435,h*.315):Math.min(w*.28,h*.50);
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
 for(let j=0;j<420;j++){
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
 for(let j=0;j<14000;j++){
   const a=rand()*tau, xtra=rand()**4, [x,y]=point(a,rand(),gauss()*(.026+xtra*.245),gauss()*xtra*1.2);
   ctx.globalAlpha=.09+.57*rand()**2;ctx.fillStyle=gradient;
   const r=.22+.94*rand()**4;
   ctx.fillRect(x,y,r,r);
   if(j%350===0)glints.push([x,y])
 }

for(let i=0;i<1850;i++){
 const [x,y]=point(rand()*tau,rand(),.052*gauss()),r=.28+rand()**4*1.04;
 ctx.globalAlpha=.74;ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
 if(r>1.05){halo(x,y,6,'#c9d5fe',.4);ctx.globalAlpha=.89;ctx.fillStyle='#fafaff';ctx.fillRect(x-.6,y-.6,1.2,1.2)}
}
}
