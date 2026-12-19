// A stylised codex. Lines of type, page geometry and their sparks are decorative.
(() => {
  'use strict';
  const {max,min,abs,floor,sqrt,sin,cos,PI,exp}=Math;
  const tau=2*PI,clamp=x=>min(1,max(0,Number(x)||0));
  const instances=new WeakMap();
  function glow(c,x,y,r,col,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(.15,col+'92');g.addColorStop(.52,col+'20');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.globalAlpha=clamp(alpha);c.fillRect(x-r,y-r,2*r,2*r);
  }
  function stars(c,x,y,r,col,alpha=1){
    glow(c,x,y,r*7,col,alpha*.42);glow(c,x,y,r*2.5,col,alpha);
    c.beginPath();c.arc(x,y,.52*r,0,tau);c.globalAlpha=clamp(alpha);c.fillStyle='#fffae9';c.fill();
  }
  function draw(c,small){
    let seed=19620916;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const jitter=()=>rand()+rand()+rand()-1.5;
    const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
    const lights=[],traces=[];
    const gold='#ffdc8a',coral='#ff5c6e',flame='#ffa44f',rose='#fd477d',berry='#c74295';
    const spectrum=[berry,coral,'#ff8952',gold,'#ffd670',flame,'#ff753b','#ff506e'];
    const color=(x,y)=>spectrum[floor(clamp(.495+x*.00089+y*.00028)*(spectrum.length-.01))];
    const hue=c.createLinearGradient(-536,-90,506,210);
    spectrum.forEach((col,i)=>hue.addColorStop(i/(spectrum.length-1),col));
    c.lineJoin='round';c.lineCap='round';
    const add=()=>{c.globalCompositeOperation='lighter'};
    function line(path,col,w,a){
      c.globalAlpha=clamp(a);c.lineWidth=w;c.strokeStyle=col;
      c.beginPath();c.moveTo(...path[0]);for(let j=1;j<path.length;j++)c.lineTo(...path[j]);c.stroke();
    }
    function page(path,col,a){
      c.globalCompositeOperation='source-over';c.globalAlpha=clamp(a);c.fillStyle=col;
      c.beginPath();c.moveTo(...path[0]);for(let j=1;j<path.length;j++)c.lineTo(...path[j]);
      c.closePath();c.fill();add();
    }
    function dot(x,y,size,col,a){
      c.globalAlpha=clamp(a);c.fillStyle=col;c.fillRect(x-size/2,y-size/2,size,size);
    }
    function pulse(path,speed){
      traces.push({path,speed,phase:rand()});
    }
    function glint(x,y,r,col,a=1){
      glow(c,x,y,r*14,col,a*.32);stars(c,x,y,r,col,a);
      c.save();c.translate(x,y);c.rotate(-.105);c.scale(1,.032);
      glow(c,0,0,r*17,col,a*.84);c.restore();
    }
    function dust(path,n,r,opacity){
      for(let i=0;i<n;i++){
        const t=rand()*(path.length-1),j=floor(t),u=t-j,d=r*(.12+rand()**3);
        const x=path[j][0]*(1-u)+path[j+1][0]*u+jitter()*d;
        const y=path[j][1]*(1-u)+path[j+1][1]*u+jitter()*d;
        const col=color(x,y),size=.8+rand()**6*3.5;
        dot(x,y,size,col,opacity*(.17+.88*rand()**2));
        if(i%101===1)lights.push([x,y,3+6*rand(),col,1.8+rand()*2,tau*rand()]);
      }
    }
    add();
    for(let j=0;j<2250;j++){
      const x=jitter()*780,y=jitter()*590;
      dot(x,y,.51+rand()**5*2.1,color(x,y),.07+.36*rand()**2);
    }
    for(const a of [[-293,-16,498,rose,.18],[244,-52,450,flame,.19],[28,103,474,flame,.16]])
      glow(c,...a);
    // u measures distance from the binding, v the distance along it. p indexes
    // the fanned sheets. The bulge at the centre is strongest in the open leaf.
    function leaf(side,u,v,p){
      const bulge=sin(PI*u),rise=1-(1-u)**1.6;
      const w=(410+49*v)*(1-.069*p);
      const x=50-113*v+side*(u*w+9*bulge*p);
      const y=5+283*v+side*u*33-(64+13*v)*u+21*(1-p)
        -(27+75*p)*bulge-(29+69*rise)*p;
      return [x,y];
    }
    // Fine paths extend past the edges of the book.
    for(let j=0;j<28;j++){
      const side=j%2?1:-1,k=rand(),shift=rand()*145,bias=rand()*tau;
      const wire=sample(64,t=>{
        const [x,y]=leaf(side,t,k,j%3?.08:1);
        return [x+side*shift*t,y+shift*.67*sin(t*5+bias)+40*t];
      });
      line(wire,hue,.77,.093);dust(wire,22,8,.44);
    }
    for(const side of [-1,1]){
      const f=(u,v,p)=>leaf(side,u,v,p);
      for(let j=0;j<=13;j++){
        const p=j/13;
        const tip=(u,v)=>f(u,v,p);
        const back=sample(56,t=>tip(t,0)),front=sample(56,t=>tip(t,1));
        const edge=sample(30,v=>tip(1,v)),crease=[tip(0,1),tip(0,0)];
        const sheet=[...back,...edge,...front.slice().reverse()];
        if(j===0||j===13){
          const tint=c.createLinearGradient(...tip(0,1),...tip(1,1));
          tint.addColorStop(0,'#572e1e');tint.addColorStop(.11,'#291622');tint.addColorStop(.55,'#130f1d');
          tint.addColorStop(1,side===1?'#52261d':'#4b1527');
          page(sheet,tint,j?.93:.76);
        }
        const bright=j===0||j===13;
        for(const path of [front,back,edge]){
          line(path,hue,bright?2.2:.73,bright?.89:.38);
          if(bright){line(path,hue,8,.09);dust(path,200,12,.93)}
        }
        if(bright)line(crease,gold,j?1.75:.9,.8);
        if(j===13||j===5){
          pulse(side===1?front:front.slice().reverse(),.104+rand()*.065);
          pulse(edge,.105+rand()*.084);
        }
        if(j===13)continue;
        for(let z=0;z<8;z++){
          const portion=.15+rand()*.85,depth=p+rand()/13;
          const path=sample(33,t=>f(t*portion,1,depth));
          line(path,hue,.53,.064+rand()*.24);
          if(z%3===0)dust(path,15,5,.73);
        }
      }
      // Typographic texture follows the curved sheet. Groups of strokes leave
      // generous paragraph breaks and wide margins on all four sides.
      const open=(u,v)=>f(u,v,1);
      for(let k=0;k<33;k++){
        const v=.115+k*.024;
        if(k%11===10)continue;
        const a=k%11===0?.17:.1,b=k%11===9?.53+rand()*.18:.90;
        let pos=a;
        while(pos<b){
          const word=min(b-pos,.025+.119*rand());
          const path=sample(7,t=>open(pos+word*t,v));
          line(path,hue,k===0?3.35:.81+rand()*.64,.29+rand()*.49);
          if(rand()<.28)line(path,hue,4.5,.067);
          if(rand()<.084)stars(c,...path[0],1+rand()*1.7,color(...path[0]),.71);
          pos+=word+.015+rand()*.024;
        }
      }
      for(let j=0;j<22;j++){
        const y=rand(),p=sample(68,t=>open(t,y));
        if(j%4===0)pulse(p,.072+rand()*.041);
        dust(p,small?65:130,16,.86);
      }
      for(const [u,v,r] of [[1,0,5],[1,1,5],[.59,1,4],[.36,0,4]]){
        const pt=open(u,v);glint(...pt,r,color(...pt));
      }
    }
    // Raised leaves taper into filaments of light. Distinct turn angles and
    // radii keep the two fans asymmetrical.
    const lifted=(s,u,v,k)=>{
      const [x,y]=leaf(s,u,v,1);
      const drift=sin(u*PI)*sin(v*PI);
      return [x-s*(k*(138+95*u)*u**1.7+20*drift),
        y-k*(s>0?158:118)*u**1.45-k*30*drift+7*k*sin(v*PI)];
    };
    for(const s of [-1,1]){
      const curve=(v,k)=>sample(72,t=>lifted(s,t,v,k));
      for(let z=0;z<5;z++){
        const k=.2*z+.12,top=curve(0,k),bottom=curve(1,k);
        for(const path of [top,bottom]){
          line(path,hue,z%2===0?1.45:.71,.51);
          line(path,hue,5,.046);dust(path,small?140:270,11,.9);
        }
        if(z===4||z===1)pulse(top,.095+rand()*.073);
        const arch=sample(65,t=>lifted(s,1,t,k));
        line(arch,hue,.75,.22);dust(arch,small?40:90,15,.56);
        if(z%2)stars(c,...top.at(-1),3.6,color(...top.at(-1)),.88);
        for(let j=0;j<(small?12:19);j++){
          const v=rand()**3*.86,delta=.25*jitter(),w=rand()**4;
          const path=curve(v,k+delta);
          line(path,hue,.5+w*.84,.037+w*.113);
          if(j===0)pulse(path,.092+rand()*.06);
          dust(path,small?24:53,28+rand()*20,.75);
        }
      }
    }
    for(let j=0;j<58;j++){
      const side=j%2?1:-1,v=rand(),k=.14+rand()*1.13,u=rand()**.66;
      const pt=lifted(side,u,v,k),col=color(...pt),r=1.8+rand()**4*5;
      if(j%8===2)glint(...pt,r,col);else stars(c,...pt,r,col,.89);
    }
    for(let i=0;i<34;i++){
      const a=rand()*tau,q=rand(),x=26+jitter()*110;
      const path=sample(66,t=>[x*t+48*(1-t)+sin(4*t+a)*t*92, -22-t*(206+109*q)+sin(t*4)*16]);
      line(path,gold,.67,.104);dust(path,58,42,.72);
      if(i%6===0)pulse(path,.099+rand()*.046);
    }
    for(const v of [0,.49,1]){
      const a=leaf(1,0,v,1);
      glint(...a,v===0?8:5,gold,.95);
    }
    return {lights,traces,color};
  }
  window.aclArt=function aclArt(canvas,key,{card=false,progress=1}={}){
    instances.get(canvas)?.destroy();
    const ctx=canvas.getContext('2d');
    const base=document.createElement('canvas'),still=base.getContext('2d');
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let w,h,cx,cy,s,art,raf=0,observerFrame=0,last=0,time=0;
    let alpha=clamp(progress),target=alpha,visible=true,disposed=false;
    function paint(){
      if(disposed||!art)return;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.drawImage(base,0,0);
      ctx.globalCompositeOperation='source-over';
      if(alpha<1){
        ctx.globalAlpha=(1-alpha)*.62;ctx.fillStyle='#060a14';ctx.fillRect(0,0,w,h);
      }
      ctx.setTransform(s,0,0,s,cx,cy);
      ctx.globalCompositeOperation='lighter';
      const intensity=.32+.68*alpha;
      for(const [x,y,r,col,rate,phase] of art.lights){
        const v=sin(phase+time*rate+alpha*PI);
        if(v>.45)glow(ctx,x,y,r,col,intensity*v*v*.84);
      }
      for(const {path,speed,phase} of art.traces){
        const t=(time*speed+phase+.47*alpha)%1,pos=t*(path.length-1),i=floor(pos),u=pos-i;
        const x=path[i][0]*(1-u)+path[i+1][0]*u,y=path[i][1]*(1-u)+path[i+1][1]*u;
        const col=art.color(x,y),k=sin(t*PI)**2*intensity;
        glow(ctx,x,y,20,col,k*.68);glow(ctx,x,y,6,'#fffdda',k);
        ctx.beginPath();ctx.moveTo(x,y);
        for(let j=i;j>=max(0,i-3);j--)ctx.lineTo(...path[j]);
        ctx.lineWidth=1.6;ctx.strokeStyle=col;ctx.globalAlpha=k*.88;ctx.stroke();
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }
    function schedule(){
      if(!raf&&art&&!card&&!disposed&&!reduce?.matches&&visible&&!document.hidden)
        raf=requestAnimationFrame(frame);
    }
    function frame(now){
      raf=0;
      if(disposed||reduce?.matches||document.hidden||!visible)return;
      const dt=min(120,now-last);
      if(dt>40){
        last=now;time+=dt*.001;
        alpha+=(target-alpha)*(1-exp(-dt*.013));
        if(abs(target-alpha)<.001)alpha=target;
        paint();
      }
      schedule();
    }
    function build(){
      observerFrame=0;
      if(disposed||!visible)return;
      const x=canvas.clientWidth,y=canvas.clientHeight;
      if(!x||!y)return;
      const dpr=card?min(3,max(2,530/x)):min(window.devicePixelRatio||1,2,sqrt(3800000/(x*y)));
      const width=Math.round(x*dpr),height=Math.round(y*dpr);
      if(w===width&&h===height)return;
      w=canvas.width=base.width=width;h=canvas.height=base.height=height;
      const stacked=!card&&x<=720;
      cx=w*(card?.515:stacked?.52:.726);cy=h*(card?.51:stacked?.65:.48);
      s=min(w*(card?.96:stacked?.995:.54)/1100,h*(card?.97:stacked?.41:.78)/733);
      still.fillStyle='#060a14';still.fillRect(0,0,w,h);
      still.save();still.setTransform(s,0,0,s,cx,cy);
      art=draw(still,card||x<720);still.restore();
      if(!card){
        const shade=stacked?still.createLinearGradient(0,0,0,h):still.createLinearGradient(0,0,w,0);
        shade.addColorStop(0,'#060a14');shade.addColorStop(stacked?.34:.34,'#060a14ee');
        shade.addColorStop(stacked?.50:.49,'#060a1400');
        still.fillStyle=shade;still.fillRect(0,0,w,h);
      }
      paint();schedule();
    }
    const resize=()=>{if(!observerFrame&&!disposed)observerFrame=requestAnimationFrame(build)};
    function wake(){
      if(disposed)return;
      if(card||reduce?.matches){alpha=target;paint()}
      if(!visible||document.hidden||reduce?.matches){cancelAnimationFrame(raf);raf=0}
      else schedule();
    }
    const ro=window.ResizeObserver?new ResizeObserver(resize):null;
    const io=window.IntersectionObserver?new IntersectionObserver(([entry])=>{
      if(disposed)return;
      visible=entry.isIntersecting;
      if(visible)build();
      wake();
    },{rootMargin:card?'140px 0px':'0px'}):null;
    const api={
      set(value){
        target=clamp(value);
        if(!disposed&&target!==alpha)wake();
      },
      destroy(){
        if(disposed)return;
        disposed=true;io?.disconnect();ro?.disconnect();
        cancelAnimationFrame(raf);cancelAnimationFrame(observerFrame);
        window.removeEventListener('resize',resize);
        document.removeEventListener('visibilitychange',wake);
        reduce?.removeEventListener?.('change',wake);
        art=null;base.width=base.height=1;
        instances.delete(canvas);
      }
    };
    instances.set(canvas,api);
    if(card&&io)visible=false;
    io?.observe(canvas);ro?.observe(canvas);
    if(!ro)window.addEventListener('resize',resize);
    if(!card){
      document.addEventListener('visibilitychange',wake);
      reduce?.addEventListener?.('change',wake);
    }
    build();
    return api;
  };
})();
