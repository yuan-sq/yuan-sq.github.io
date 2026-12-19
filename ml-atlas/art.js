// Conference cover studies. The shapes, paths and glints are illustrative, not data.
(() => {
  'use strict';
  const {PI, sin, cos, pow, sqrt, min, max, exp, floor, abs} = Math;
  const tau=2*PI, unit=x=>max(0,min(1,Number(x)||0));
  const active=new WeakMap();
  const themes={
    icml:    ['#299bd2','#1ed8bf','#21efad','#84ffae','#ffd761','#ff8b24'],
    iclr:    ['#7880ff','#b46aff','#ff7ed2','#ff6c99','#ffa262','#ffe1a3'],
    neurips: ['#1daef1','#65efff','#8fcbff','#8884ff','#ae76ff','#de8cff']
  };

  function illustration(c,key,compact){
    let seed={icml:948838,iclr:770343,neurips:291124}[key];
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const jitter=()=>rnd()+rnd()+rnd()-1.5;
    const colors=themes[key];
    const palette=Array.from({length:256},(_,i)=>{
      const p=i/255*(colors.length-1),a=min(floor(p),colors.length-2);
      return '#'+[1,3,5].map(j=>{
        const x=parseInt(colors[a].slice(j,j+2),16);
        const y=parseInt(colors[a+1].slice(j,j+2),16);
        return Math.round(x+(y-x)*(p-a)).toString(16).padStart(2,'0');
      }).join('');
    });
    const color=t=>palette[Math.round(unit(t)*255)];
    const particles=[],trails=[];
    const add=()=>c.globalCompositeOperation='lighter';
    const ink=(col,alpha)=>{c.fillStyle=col;c.globalAlpha=unit(alpha)};
    function gradient(x1,y1,x2,y2,stops){
      const g=c.createLinearGradient(x1,y1,x2,y2);
      stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
      return g;
    }
    function line(path,col,width,alpha){
      c.beginPath();
      c.moveTo(path[0][0],path[0][1]);
      for(let i=1;i<path.length;i++)c.lineTo(path[i][0],path[i][1]);
      c.strokeStyle=col;c.lineWidth=width;c.globalAlpha=unit(alpha);c.stroke();
    }
    const sample=(steps,fn)=>Array.from({length:steps+1},(_,i)=>fn(i/steps));
    function pearl(x,y,r,col,a=1){
      ink(col,a);c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
    function spot(x,y,r,col,a,flare=false){
      glow(c,x,y,r*6,col,.34*a);
      glow(c,x,y,r*2,col,a);
      pearl(x,y,r*.5,'#f2ffff',a);
      if(flare){
        c.save();c.translate(x,y);c.rotate(-.13);c.scale(1,.032);
        glow(c,0,0,r*17,col,.72*a);c.restore();
      }
    }
    function pulse(path,tint,speed){
      trails.push({path,tint:typeof tint==='string'?tint:null,speed,phase:rnd()});
    }
    function flicker(x,y,r,tint){
      particles.push([x,y,r,tint,2+rnd()*2.6,tau*rnd()]);
    }
    c.lineCap='round';c.lineJoin='round';add();
    // Sparse distant stars remain behind the subject.
    for(let j=0;j<1850;j++){
      const x=jitter()*720, y=jitter()*670,rad=rnd()**5*2+.48;
      ink(color(rnd()),.08+.34*rnd()**2);c.fillRect(x,y,rad,rad);
    }

    // Quantised wireframe cross-sections of a smooth multi-peak height field.
    function manifold(){
      const xy=(u,v)=>{
        const a=u-.105+.14*v,b=v+.32;
        const z=320*exp(-10*a*a-6.2*b*b)
          +215*exp(-8.3*(u+.72)**2-4.5*(v+.12)**2)
          +226*exp(-8*(u-.73)**2-5.7*(v-.33)**2)
          -145*exp(-6*(u+.15)**2-7.7*(v-.45)**2)
          +25*sin(4*u+2*v+1.7)+15*cos(6*v+3*u);
        return [375*u-161*v,96*u+160*v-z+54];
      };
      const tone=(x,y)=>.41+x*.00074-y*.00128;
      const g=gradient(-335,315,240,-315,colors);
      for(const [x,y,r,t] of [[-250,20,485,.21],[245,82,407,.5],[112,-275,335,.87]]){
        glow(c,x,y,r,color(t),.23);
      }
      // Faint echoes below the surface exaggerate the folds at the edge.
      for(let j=0;j<21;j++){
        const v=-.9+1.88*rnd();
        const path=sample(115,t=>{
          const [x,y]=xy(t*2-1,v);return [x,y+43+j*4];
        });
        line(path,g,.86,.066);
      }
      for(let j=0;j<90;j++){
        const [x,y]=xy(2*rnd()-1,2*rnd()-1),d=(rnd()-.46)*345;
        const k=color(tone(x,y));
        line([[x,y],[x,y+d]],k,.64,.14+.15*rnd());
        pearl(x,y+d,.65+1.2*rnd(),k,.55);
      }
      const N=compact?63:83, M=compact?66:95;
      let prev;
      for(let i=0;i<=N;i++){
        const v=i/N*2-1,row=sample(M,t=>xy(t*2-1,v));
        if(prev){
          c.globalCompositeOperation='source-over';
          c.beginPath();c.moveTo(...prev[0]);for(const p of prev)c.lineTo(...p);
          for(let k=M;k>=0;k--)c.lineTo(...row[k]);
          ink('#031c26',.38);c.fill();add();
          c.beginPath();
          for(let k=0;k<=M;k++){c.moveTo(...prev[k]);c.lineTo(...row[k])}
          c.strokeStyle=g;c.lineWidth=compact?.96:.75;c.globalAlpha=.48;c.stroke();
        }
        line(row,g,i%7===0?1.45:.72,i%7===0?.78:.56);
        if(i%7===0)line(row,g,5,.085);
        for(let j=0;j<=M;j++){
          const [x,y]=row[j],k=color(tone(x,y));
          if(i%3===0&&j%3===0)pearl(x,y,1.12,k,.8);
          if(rnd()<.018)spot(x,y,1.6+2*rnd()**3,k,.93);
        }
        prev=row;
      }
      // Gossamer threads fan out of the grid. Some are used by travelling highlights.
      for(let i=0;i<(compact?72:125);i++){
        const u=rnd()*2-1,wave=rnd()*tau,gap=jitter()**3*40,phase=tau*rnd();
        const path=sample(111,t=>{
          const [x,y]=xy(2*t-1,u+.054*sin(2*PI*t+wave));
          return [x,y+gap*sin(PI*t)+.9*cos(14*t+phase)];
        });
        line(path,g,.42+1.15*rnd()**4,.08+.13*rnd());
        if(i%8===0)pulse(path,g,.063+rnd()*.057);
      }
      for(let j=0;j<(compact?8200:17200);j++){
        const u=rnd()*2-1,v=rnd()*2-1,[sx,sy]=xy(u,v);
        const spread=4+rnd()**5*133,x=sx+jitter()*spread,y=sy+jitter()*spread;
        const k=color(tone(x,y)+jitter()*.07);
        const size=.87+3.0*rnd()**6;
        ink(k,(.23+.74*rnd()**2)*(1-.63*spread/137));c.fillRect(x,y,size,size);
        if(j%79===0)flicker(x,y,3+7*rnd(),k);
      }
      for(let i=0;i<43;i++){
        const [x,y]=xy(rnd()*1.92-.96,rnd()*1.92-.96);
        const col=color(tone(x,y));
        glow(c,x,y,65,col,.105);spot(x,y,2+rnd()**3*6,col,.86,i%3===0);
      }
      for(const [u,v] of [[.14,-.32],[-.72,-.1],[.71,.3],[-.18,.52]]){
        const [x,y]=xy(u,v),k=color(tone(x,y));
        glow(c,x,y,112,k,.24);spot(x,y,8,k,1,true);
      }
    }

    // Two ribbons in opposite phase share a softly bowed longitudinal axis.
    function helix(){
      const point=(t,k,r=0,f=0)=>{
        const s=sin(PI*t),a=8.29*t+.22+PI*k+f;
        const radius=(153+r)*(.38+.69*s);
        const z=radius*cos(a),v=radius*sin(a)+34*sin(2*PI*t-.6)-10;
        const u=1040*(t-.5)+.16*z;
        return [.836*u+.549*v,-.549*u+.836*v];
      };
      const g=gradient(-394,351,394,-351,colors);
      const tint=t=>color(t+.05*sin(t*PI*3));
      for(let k=0;k<2;k++)for(let i=0;i<33;i++){
        const t=(i+.5)/33,[x,y]=point(t,k);
        glow(c,x,y,168+67*rnd(),tint(t),.058);
      }
      for(let j=0;j<94;j++){
        const t=(j+.5)/94, p=point(t,0),q=point(t,1);
        const wire=sample(12,v=>[p[0]+v*(q[0]-p[0])+sin(v*PI)*12,p[1]+v*(q[1]-p[1])+sin(v*PI)*20]);
        line(wire,tint(t),j%6?.55:1.35,j%6?.16:.39);
        if(j%3===0){
          const [x,y]=wire[2+floor(rnd()*8)];
          pearl(x,y,1.55,tint(t),.8);
        }
      }
      for(let j=0;j<(compact?300:520);j++){
        const k=j%2,s=rnd(),p=tau*rnd(),r=(s-.5)*114+(j%8?18:134)*jitter();
        const start=rnd()**3*.32, end=1-rnd()**3*.32;
        const path=sample(120,t=>{
          const u=start+t*(end-start);
          return point(u,k,r+10*sin(12*u+p),.81*(s-.5)+.077*cos(u*13+p));
        });
        const energy=j%8?.043+rnd()**5*.137:.06;
        line(path,g,.5+1.25*rnd()**3,energy);
        if(j%19===0)pulse(path,g,.044+.055*rnd());
      }
      for(const k of [0,1]){
        for(let j=0;j<5;j++){
          const s=j/4-.5;
          const path=sample(171,t=>point(t,k,s*118,.8*s));
          line(path,g,8,.079);
          line(path,g,j%2?1.7:.8,j%2?.47:.81);
        }
        for(let j=0;j<85;j++){
          const t=rnd(),s=j%2?.48:-.48,a=tau*rnd();
          const [x,y]=point(t,k,120*s+jitter()*25,s*.71+.062*cos(9*t+a));
          spot(x,y,1.6+rnd()**4*4.8,tint(t),.94,j%8===0);
        }
      }
      for(let j=0;j<(compact?13900:27200);j++){
        const t=rnd(),k=j%2,s=rnd()-.5,spread=7+177*rnd()**5;
        const [u,v]=point(t,k,s*139,s*.72+jitter()*.18);
        const x=u+jitter()*spread,y=v+jitter()*spread,size=.74+2.92*rnd()**6;
        const hue=color(t+jitter()*.073);
        ink(j%8?hue:'#f1dbff',(.17+.66*rnd()**2)*(1-.46*spread/140));
        c.fillRect(x,y,size,size);
        if(j%90===0)flicker(x,y,3+7*rnd(),hue);
      }
      for(const [t,k] of [[.14,1],[.27,0],[.56,1],[.68,0],[.91,0]]){
        const [x,y]=point(t,k);
        spot(x,y,6+rnd()*5,tint(t),1,true);
      }
    }

    // Tapered arbors in several focal planes. Junctions seed the synaptic mesh.
    function neurons(){
      const sites=[];
      const shade=(x,y)=>.43+.00077*x-.00046*y;
      function arbor(ox,oy,scale,turn,arms,strength,depth){
        const local=color(shade(ox,oy));
        glow(c,ox,oy,450*scale,local,.29*strength);
        function branch(x0,y0,dir,len,r,q,l){
          let a=dir,x=x0,y=y0;
          const path=[[x,y]], bend=jitter()*.55, n=l===depth?28:13;
          const col=color(shade(x,y)+jitter()*.39+q);
          for(let k=1;k<=n;k++){
            a+=(dir+bend*k/n-a)*.28+.445*jitter();
            x+=cos(a)*len/n;y+=sin(a)*len/n;path.push([x,y]);
          }
          line(path,col,r*3.4,strength*.053);
          line(path,col,r*1.25,strength*.19);
          line(path,col,max(.6,r*.22),strength*(l?.37:.23));
          if(l>0&&strength>.4){
            for(let j=0;j<min(28,4+floor(r*3));j++){
              const m=jitter(),phase=rnd()*tau;
              const strands=path.map(([x,y],i)=>{
                const d=r*(m*.8+.23*sin(i*.43+phase))*(1.44-i/n);
                return [x+sin(dir)*d,y-cos(dir)*d];
              });
              line(strands,col,.58+1.1*rnd(),.158*strength);
            }
            if(l===depth||rnd()<.42)pulse(path,col,.094+.16*rnd());
          }
          const grains=44;
          for(let j=0;j<grains;j++){
            const v=path[floor(rnd()*n)],offset=(1+rnd()**4*5)*(r+3);
            const px=v[0]+offset*jitter(),py=v[1]+offset*jitter(),s=.79+2.79*rnd()**5;
            ink(col,strength*(.14+.68*rnd()**3));c.fillRect(px,py,s,s);
          }
          if(!l||rnd()<.49)sites.push([x,y,col,strength]);
          if(!l)return;
          const split=2+floor(rnd()*(n-3)),p=path[split];
          if(l>1){
            branch(p[0],p[1],dir+(rnd()>.5?1:-1)*(.4+rnd()*.79),
              len*(.35+.36*rnd()),r*.33,q,l-1);
          }
          for(const s of [-1,1]){
            branch(x,y,a+s*(.13+.59*rnd()),len*(.47+rnd()*.28),r*(.34+rnd()*.24),q,l-1);
          }
        }
        for(let i=0;i<arms;i++){
          const d=i*tau/arms+turn+.21*jitter();
          branch(ox,oy,d,scale*(142+rnd()*86)*(1-.21*abs(sin(d))),
            (4+rnd()*6)*scale,.14*jitter(),depth);
        }
        // Striated fluorescent cell body and nucleus.
        for(let j=0;j<35;j++){
          const r=scale*(12+rnd()*40),p=rnd()*tau;
          const capsule=sample(60,t=>{
            const a=t*tau,rr=r*(1+.17*cos(4*a+turn)+.11*sin(9*a+p));
            return [ox+rr*cos(a),oy+rr*.8*sin(a)];
          });
          line(capsule,local,.91,.082*strength);
        }
        glow(c,ox,oy,133*scale,local,.78*strength);
        spot(ox,oy,14*scale,local,strength,true);
      }
      arbor(271,-202,.58,.16,7,.62,2);
      arbor(-311,167,.45,-.36,6,.46,2);
      arbor(293,195,.39,.26,5,.38,2);
      arbor(-48,-15,1.05,.06,10,1,3);
      for(let j=0;j<172;j++){
        const x=jitter()*479,y=jitter()*360;
        sites.push([x,y,color(shade(x,y)),.48+.48*rnd()]);
      }
      for(let j=0;j<sites.length;j++){
        const [x,y,col,s]=sites[j];
        let n=0;
        for(let k=j+1;k<sites.length&&n<7;k++){
          const [u,v]=sites[k],d=(x-u)**2+(y-v)**2;
          if(d>16384||d<720)continue;
          line([[x,y],[u,v]],col,.76,s*.32*(1-d/16384));
          n++;
        }
        const r=1.1+rnd()**5*6.3;
        if(j%3===0)spot(x,y,r,col,s,r>5);
        else pearl(x,y,r*.56,col,s);
        if(j%4===0)flicker(x,y,6+8*rnd(),col);
      }
    }
    ({icml:manifold,iclr:helix,neurips:neurons})[key]();
    return {particles,trails};
  }

  function glow(c,x,y,r,color,a){
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(.18,color+'96');
    light.addColorStop(.52,color+'30');light.addColorStop(1,color+'00');
    c.globalAlpha=unit(a);c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
  }
  window.atlasArt=function atlasArt(canvas,key,{card=false,progress=1}={}){
    active.get(canvas)?.destroy();
    const ctx=canvas.getContext('2d');
    const base=document.createElement('canvas'),still=base.getContext('2d');
    const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let w=0,h=0,s=0,cx,cy,details,alpha=unit(progress),target=alpha;
    let raf=0,nextSize=0,t=0,last=0,visible=true,disposed=false;
    function paint(){
      if(!details||disposed)return;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.globalCompositeOperation='copy';ctx.globalAlpha=1;ctx.drawImage(base,0,0);
      ctx.globalCompositeOperation='source-over';
      if(alpha<1){
        ctx.globalAlpha=.62*(1-alpha);ctx.fillStyle='#060a14';ctx.fillRect(0,0,w,h);
      }
      ctx.setTransform(s,0,0,s,cx,cy);ctx.globalCompositeOperation='lighter';
      const intensity=.36+.64*alpha;
      for(const [x,y,r,col,v,p] of details.particles){
        const k=sin(p+t*v+4*alpha);
        if(k>.37)glow(ctx,x,y,r,col,k*k*intensity);
      }
      for(const {path,tint,speed,phase} of details.trails){
        const a=(t*speed+phase+alpha*.35)%1,b=a*(path.length-1),i=floor(b);
        const u=path[i],v=path[i+1];
        const x=u[0]+(b-i)*(v[0]-u[0]),y=u[1]+(b-i)*(v[1]-u[1]);
        const k=sin(a*PI)**2*intensity;
        const col=tint||themes[key][min(5,floor(a*6))];
        glow(ctx,x,y,22,col,.68*k);glow(ctx,x,y,7,'#ecffff',k);
        ctx.beginPath();ctx.moveTo(x,y);
        const tail=max(1,floor(path.length*.043));
        for(let m=i;m>=max(0,i-tail);m--)ctx.lineTo(...path[m]);
        ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.globalAlpha=.88*k;ctx.stroke();
      }
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    }
    function schedule(){
      if(!raf&&!card&&!disposed&&!motion?.matches&&visible&&!document.hidden&&details)
        raf=requestAnimationFrame(animate);
    }
    function animate(now){
      raf=0;
      if(disposed||document.hidden||!visible||motion?.matches)return;
      const dt=min(120,now-last);
      if(dt>39){
        t+=dt*.001;last=now;alpha+=(target-alpha)*(1-exp(-dt*.013));
        if(abs(target-alpha)<.001)alpha=target;
        paint();
      }
      schedule();
    }
    function rebuild(){
      nextSize=0;
      if(disposed||!visible)return;
      const x=canvas.clientWidth,y=canvas.clientHeight;
      if(!x||!y)return;
      const scale=card?min(3,max(2,528/x)):min(window.devicePixelRatio||1,2,sqrt(4000000/(x*y)));
      const W=Math.round(x*scale),H=Math.round(y*scale);
      if(w===W&&h===H)return;
      w=canvas.width=base.width=W;h=canvas.height=base.height=H;
      const stacked=!card&&x<=720;
      cx=w*(card?.5:stacked?.5:.72);cy=h*(card?.5:stacked?.65:.48);
      const [rw,rh]=key==='iclr'?[1070,798]:key==='icml'?[1120,730]:[1080,842];
      s=min(w*(card?.96:stacked?.99:.54)/rw,h*(card?.944:stacked?.41:.79)/rh);
      still.fillStyle='#060a14';still.fillRect(0,0,w,h);
      still.setTransform(s,0,0,s,cx,cy);
      details=illustration(still,key,card||w<720);
      still.setTransform(1,0,0,1,0,0);
      if(!card){
        still.globalCompositeOperation='source-over';still.globalAlpha=1;
        const veil=stacked?still.createLinearGradient(0,0,0,h):still.createLinearGradient(0,0,w,0);
        veil.addColorStop(0,'#060a14');veil.addColorStop(stacked?.34:.333,'#060a14de');
        veil.addColorStop(stacked?.5:.505,'#060a1400');
        still.fillStyle=veil;still.fillRect(0,0,w,h);
      }
      paint();schedule();
    }
    function resize(){if(!nextSize&&!disposed)nextSize=requestAnimationFrame(rebuild)}
    function wake(){
      if(disposed)return;
      if(motion?.matches||card){alpha=target;paint()}
      if(!visible||document.hidden||motion?.matches){cancelAnimationFrame(raf);raf=0}
      else schedule();
    }
    const ro=window.ResizeObserver?new ResizeObserver(resize):null;
    const io=window.IntersectionObserver?new IntersectionObserver(([entry])=>{
      if(disposed)return;
      visible=entry.isIntersecting;
      if(visible)rebuild();
      wake();
    },{rootMargin:card?'160px 0px':'0px'}):null;
    const api={
      set(value){
        target=unit(value);
        if(!disposed&&alpha!==target)wake();
      },
      destroy(){
        if(disposed)return;
        disposed=true;ro?.disconnect();io?.disconnect();details=null;
        window.removeEventListener('resize',resize);
        document.removeEventListener('visibilitychange',wake);
        motion?.removeEventListener?.('change',wake);
        cancelAnimationFrame(raf);cancelAnimationFrame(nextSize);
        base.width=base.height=1;active.delete(canvas);
      }
    };
    active.set(canvas,api);
    // Defer off-screen thumbnails so they never block the homepage title.
    if(card&&io)visible=false;
    ro?.observe(canvas);io?.observe(canvas);
    if(!ro)window.addEventListener('resize',resize);
    if(!card){
      document.addEventListener('visibilitychange',wake);
      motion?.addEventListener?.('change',wake);
    }
    rebuild();
    return api;
  };
})();
