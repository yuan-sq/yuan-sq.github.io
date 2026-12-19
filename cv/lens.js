// Decorative optical study. None of its filaments or highlights encode records.
(() => {
  'use strict';
  const { PI, sin, cos, pow, min, max, floor, sqrt, exp } = Math;
  const turn = 2 * PI;
  const clamp = n => max(0, min(1, Number(n) || 0));
  const instances = new WeakMap();
  const palette = [
    [0,  [48, 209, 237]],
    [.11,[26, 134, 235]],
    [.21,[91, 112, 235]],
    [.32,[43, 191, 225]],
    [.42,[44, 245, 204]],
    [.53,[42, 163, 233]],
    [.64,[72, 110, 249]],
    [.73,[71, 208, 255]],
    [.81,[66, 247, 215]],
    [.865,[238, 225, 173]],
    [.91,[255, 162, 92]],
    [.95,[250, 210, 163]],
    [1,  [48, 209, 237]]
  ];
  const colors = Array.from({length:512}, (_, i) => {
    const f=i/512, j=palette.findIndex(([k]) => k>f);
    const [a,c]=palette[j-1], [b,d]=palette[j];
    return '#'+c.map((v,k)=>Math.round(v+(d[k]-v)*(f-a)/(b-a)).toString(16).padStart(2,'0')).join('');
  });
  const tint = a => colors[floor(512*a/turn)&511];

  window.cvLens = function cvLens(canvas, progress=1) {
    instances.get(canvas)?.destroy();
    const out = canvas.getContext('2d');
    const cache = document.createElement('canvas');
    const still = cache.getContext('2d');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let w=0, h=0, cx, cy, R, dpr, small, stacked;
    let seed, lamps, waves, aperture=clamp(progress), target=aperture;
    let disposed=false, visible=true, frame=0, resizeFrame=0, t=0, last=0;
    function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
    function normal(){return sqrt(-2*Math.log(1-rand()))*cos(turn*rand())}

    // Canvas units are radii. Hairline widths retain their screen size.
    function haze(c,x,y,r,col,alpha){
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,col);
      grad.addColorStop(.22,col+'91');
      grad.addColorStop(.58,col+'29');
      grad.addColorStop(1,col+'00');
      c.fillStyle=grad;c.globalAlpha=alpha;
      c.fillRect(x-r,y-r,r*2,r*2);
    }
    function rim(c,r,a,b,color,width,alpha){
      c.beginPath();c.arc(0,0,r,a,b);
      c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width/R;c.stroke();
    }
    function sparkle(c,x,y,rad,color,alpha){
      c.save();
      c.translate(x,y);
      haze(c,0,0,rad*2.8,color,.32*alpha);
      haze(c,0,0,rad*.82,'#e4ffff',.94*alpha);
      c.rotate(-.13);
      c.scale(1,.035);
      haze(c,0,0,rad*5,color,.58*alpha);
      c.restore();
    }
    function field(a,r) {
      const v=r-.43;
      return a-.25*v+.68*v*v
        +.032*sin(a*10+3.2*r)+.012*cos(31*a-7*r)
        +.007*sin(22*r+6*cos(7*a))+.006*sin(50*r+32*a);
    }
    function irisTexture(){
      seed=3141592;
      const c=still;
      c.setTransform(dpr,0,0,dpr,0,0);
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
      c.fillStyle='#050b16';c.fillRect(0,0,w,h);
      c.globalCompositeOperation='lighter';
      haze(c,cx,cy,2.13*R,'#063156',.78);
      haze(c,cx-.76*R,cy+.3*R,1.48*R,'#005555',.32);
      for(let i=0;i<min(5000,w*h/270);i++){
        const x=rand()*w,y=rand()*h,fade=stacked?clamp(y/h*1.6-.3):clamp(1.65*x/w-.16);
        c.fillStyle=rand()<.3?'#75f9e3':'#aad5ff';c.globalAlpha=pow(rand(),4)*.67*fade;
        const s=.33+rand()**3*(small?.9:1.2);c.fillRect(x,y,s,s);
      }
      c.translate(cx,cy);c.scale(R,R);
      // A fixed gradient of angular hues keeps the iris asymmetric.
      for(let i=0;i<84;i++){
        const a=turn*i/84, r=.58+.105*cos(4*a);
        haze(c,r*cos(a),r*sin(a),.46,tint(a),.055+.028*sin(5*a+1));
      }
      // Precision rings and fragmented calibration marks around the glass.
      for(let k=0;k<14;k++) {
        const r=.91+.015*k+.012*rand();
        rim(c,r,0,turn,k%3?'#759bd9':'#b2fff3',k%4?.48:.86,k%4?.15:.27);
        for(let i=0;i<4;i++){
          const a=rand()*turn;
          rim(c,r,a,a+.055+rand()*.55,tint(a),.6+rand()*.66,.19+rand()*.4);
        }
      }
      for(let i=0,n=small?200:480;i<n;i++){
        const a=turn*i/n, u=cos(a),v=sin(a);
        const r=i%10?1.052:i%30?1.071:1.088;
        c.beginPath();c.moveTo(1.037*u,1.037*v);c.lineTo(r*u,r*v);
        c.strokeStyle=tint(a);c.lineWidth=(i%10?.67:1.2)/R;c.globalAlpha=i%10?.38:.81;c.stroke();
      }
      // Rare long caustics, attenuated toward the title.
      for(let i=0;i<(small?320:720);i++){
        const a=rand()*turn, r=.74+.23*rand(), end=1+rand()**4*.9;
        const col=tint(a),u=cos(a),v=sin(a);
        const g=c.createLinearGradient(u*r,v*r,u*end,v*end);
        g.addColorStop(0,col+'00');g.addColorStop(.24,col);g.addColorStop(1,col+'00');
        c.lineWidth=(.25+rand()*.66)/R;
        c.strokeStyle=g;c.globalAlpha=(.04+rand()**4*.28);
        c.beginPath();c.moveTo(r*u,r*v);c.lineTo(end*u,end*v);c.stroke();
      }
      // Radial folds have multiple scales of roughness and a torn outer edge.
      const N=small?1300:3550;
      for(let i=0;i<N;i++){
        const a=turn*rand(), wind=normal()*.043, rough=rand()*.023, phi=rand()*turn;
        const lo=.135+rand()**2*.48;
        const hi=.832+.062*sin(10*a)+.045*cos(21*a)+normal()*.066;
        const stroke=tint(a+.054*normal());
        c.strokeStyle=stroke;
        c.lineWidth=(.28+1.1*rand()**3)*(small?.72:1)/R;
        c.globalAlpha=(.032+.214*rand()**3)*(.76+.22*cos(4*a)+.19*sin(17*a+1));
        c.beginPath();
        for(let j=0;j<=25;j++){
          const r=lo+(hi-lo)*j/25;
          const b=field(a,r)+wind*(r-.42)+rough*sin(phi+6*r)+.002*normal();
          const x=r*cos(b),y=r*sin(b);
          if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
        }
        c.stroke();
      }
      // Braided, translucent strands. Broken ridges accent the iris collarette.
      for(let i=0;i<(small?150:400);i++){
        const a=rand()*turn, base=[.422,.537,.752,.912][i%4]+.014*normal();
        const length=.04+rand()**2*.66;
        c.beginPath();
        for(let j=0;j<=32;j++){
          const b=a+length*j/32, r=base+.024*sin(b*9+base*8)+.016*cos(29*b)+.006*sin(b*71+i);
          const x=r*cos(b),y=r*sin(b);
          if(!j)c.moveTo(x,y);else c.lineTo(x,y);
        }
        c.strokeStyle=tint(a+length/2);c.globalAlpha=.07+.28*rand()**3;
        c.lineWidth=(.25+rand()*.55)/R;c.stroke();
      }
      lamps=[];
      for(let j=0;j<(small?8000:27500);j++){
        const a=turn*rand();
        let r=.19+rand()*.75+.057*normal();
        if(j%8===0)r=.9+rand()**3*.56;
        if(j%7===0)r=.52+.04*sin(11*a)+.039*normal();
        const b=field(a,r)+normal()*.02, x=r*cos(b),y=r*sin(b);
        const s=(.24+1.75*rand()**6)*(small?.72:1)/R;
        c.globalAlpha=(.14+.81*rand()**2)*(r>1?1-(r-1)*1.7:1);
        c.fillStyle=j%5?tint(b):'#e2fcff';c.fillRect(x,y,s,s);
        if(j%93===0&&r>.4)lamps.push([x,y,b,rand()*turn,rand()*1.8+.58,rand()*.021+.006]);
      }
      for(let j=0;j<lamps.length;j+=4){
        const [x,y,a]=lamps[j];sparkle(c,x,y,.01+.022*rand(),tint(a),.9);
      }
      for(const [a,r,s] of [[5.54,.876,.124],[2.68,.92,.091],[.41,.965,.052],[4.13,.79,.06]]){
        sparkle(c,r*cos(a),r*sin(a),s,tint(a),.96);
      }
      waves=Array.from({length:small?12:30},()=>[rand()*turn,.1+rand()*.15,rand()*turn,.67+.19*rand()]);
      c.setTransform(1,0,0,1,0,0);
    }
    function paint(){
      const c=out;
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
      c.setTransform(1,0,0,1,0,0);
      c.drawImage(cache,0,0);
      c.setTransform(R*dpr,0,0,R*dpr,cx*dpr,cy*dpr);
      c.globalCompositeOperation='lighter';
      for(const [x,y,b,p,v,s] of lamps){
        const fade=.5+.5*sin(t*v+p);
        if(fade>.3)haze(c,x,y,s,tint(b),fade**3*.81);
      }
      for(const [a,rate,seed,r0] of waves){
        const u=(seed+t*rate)%1,r=.33+(r0-.33)*u,angle=field(a,r);
        const col=tint(a), alpha=sin(PI*u)**2;
        const x=r*cos(angle),y=r*sin(angle);
        haze(c,x,y,.027,col,alpha*.8);haze(c,x,y,.007,'#ffffff',alpha);
        c.beginPath();
        for(let i=0;i<=7;i++){
          const rr=r-.042*i/7,aa=field(a,rr);
          if(!i)c.moveTo(x,y);else c.lineTo(rr*cos(aa),rr*sin(aa));
        }
        c.strokeStyle=col;c.lineWidth=.9/R;c.globalAlpha=.67*alpha;c.stroke();
      }
      // The aperture changes continuously. It also seals the ends of the fibres.
      const radius=.17+.166*aperture;
      c.globalCompositeOperation='source-over';c.globalAlpha=1;
      const glass=c.createRadialGradient(0,0,0,0,0,radius*1.21);
      glass.addColorStop(0,'#010411');glass.addColorStop(.65,'#020b16');
      glass.addColorStop(.79,'#063042');glass.addColorStop(.83,'#042739cb');
      glass.addColorStop(1,'#021a3200');
      c.fillStyle=glass;c.fillRect(-.5,-.5,1,1);
      c.globalCompositeOperation='lighter';
      for(let j=0;j<12;j++){
        const a=j*turn/12+.43*aperture+.014*t;
        const hue=tint(a);
        rim(c,radius,a,a+turn/12,hue,small?.9:1.1,.78);
        rim(c,radius*.897,a+.01,a+.38,hue,.65,.32);
        rim(c,radius*1.085,a,a+.23,hue,.75,.44);
        const x=radius*cos(a),y=radius*sin(a);
        haze(c,x,y,.061,hue,.39);
      }
      // Thin refraction arcs across the dark optical centre.
      const a=4.47+.05*cos(t*.38),q=radius*.56;
      rim(c,radius*.76,2.9,4.7,'#5ebbec',.7,.35);
      rim(c,radius*.72,-.73,.72,'#7dfff2',.55,.34);
      rim(c,radius*.58,a-.2,a+.59,'#7bcff6',1.4,.45);
      haze(c,q*cos(a),q*sin(a),radius*.46,'#349ce2',.22);
      sparkle(c,q*cos(a-.52),q*sin(a-.52),.016,'#6dd9ff',.78);
      const flare=5.35+.032*sin(t*.38);
      sparkle(c,radius*cos(flare),radius*sin(flare),.072,tint(flare+.22),.87);
      c.setTransform(dpr,0,0,dpr,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
      const veil=stacked?c.createLinearGradient(0,0,0,h):c.createLinearGradient(0,0,w,0);
      veil.addColorStop(0,'#050b16b9');veil.addColorStop(stacked?.31:.34,'#050b1695');
      veil.addColorStop(stacked?.49:.502,'#050b1600');c.fillStyle=veil;
      c.fillRect(0,0,w,h);
    }
    function schedule(){
      if(!frame&&!disposed&&!reduce?.matches&&!document.hidden&&visible&&w&&h)
        frame=requestAnimationFrame(animate);
    }
    function animate(now){
      frame=0;
      if(disposed||!visible||document.hidden||reduce?.matches)return;
      if(now-last>=(small?54:39)){
        const dt=min(.12,(now-last)*.001);
        t+=dt;last=now;
        aperture+=(target-aperture)*(1-exp(-dt*10));
        paint();
      }
      schedule();
    }
    function resize(){
      resizeFrame=0;
      if(disposed)return;
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width||!height)return;
      const ratio=min(2,window.devicePixelRatio||1,sqrt(5100000/(width*height)));
      if(w===width&&h===height&&dpr===ratio)return;
      w=width;h=height;dpr=ratio;
      stacked=h>w&&canvas.dataset.lensMode!=='card';
      cx=w*(stacked?.5:.73);cy=h*(stacked?.67:.49);
      R=stacked?min(.394*w,.27*h):min(.255*w,.448*h);
      small=R<200;
      canvas.width=cache.width=Math.round(w*dpr);canvas.height=cache.height=Math.round(h*dpr);
      irisTexture();paint();schedule();
    }
    function onResize(){
      if(!resizeFrame)resizeFrame=requestAnimationFrame(resize);
    }
    function wake(){
      if(disposed)return;
      if(reduce?.matches&&w&&h){aperture=target;paint()}
      schedule();
    }
    const sizeWatcher=window.ResizeObserver?new ResizeObserver(onResize):null;
    const observer=window.IntersectionObserver?new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;schedule();
    }):null;
    sizeWatcher?.observe(canvas);observer?.observe(canvas);
    window.addEventListener('resize',onResize);
    document.addEventListener('visibilitychange',wake);
    reduce?.addEventListener?.('change',wake);
    const api={
      set(value){
        if(disposed)return;
        target=clamp(value);wake();
      },
      destroy(){
        if(disposed)return;
        disposed=true;
        if(frame)cancelAnimationFrame(frame);
        if(resizeFrame)cancelAnimationFrame(resizeFrame);
        sizeWatcher?.disconnect();observer?.disconnect();
        window.removeEventListener('resize',onResize);
        document.removeEventListener('visibilitychange',wake);
        reduce?.removeEventListener?.('change',wake);
        cache.width=cache.height=1;
        instances.delete(canvas);
      }
    };
    instances.set(canvas,api);
    resize();
    return api;
  };
})();
