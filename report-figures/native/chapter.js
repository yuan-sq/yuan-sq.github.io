'use strict';
(() => {
 const root=document.body.dataset.cover==='true';
 const aliases={q1:3,q2:7,q3:13,q4:16,other:16,explore:2,walkthrough:2,venues:3,questions:3,migration:4,teams:7,'community-gallery':8,bridges:13,'citation-near':13,stories:17,'finding-llm':3,'finding-citation':13,closing:23};
 function redirect(){const h=location.hash.slice(1), m=/^figure-(0[1-9]|1[0-9]|2[0-3])$/.exec(h);const n=aliases[h]||(m&&Number(m[1]));
 if(n&&![1,9,12,15,18].includes(n))location.replace('./report-figures/figure-'+String(n).padStart(2,'0')+'.html');}
 if(root){redirect();window.addEventListener('hashchange',redirect);}
 document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest?.('input,textarea,select,button,[contenteditable],summary'))return;
    const key=['ArrowUp','ArrowLeft','PageUp'].includes(e.key)?'prev-slide':['ArrowDown','ArrowRight','PageDown'].includes(e.key)?'next-slide':null;
    const href=key&&document.getElementById(key)?.href;
    if(href){e.preventDefault();location.assign(href);}
 });
 const current=document.querySelector('.academic-header nav a[aria-current]');
 if(current&&innerWidth<760){const nav=current.parentElement; nav.scrollLeft=Math.max(0,current.offsetLeft-nav.offsetLeft-nav.clientWidth/2+current.clientWidth/2);}
 const canvas=document.getElementById('hero-map');
 if(!canvas)return;
 fetch('./vis26271/data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(d=>{
   const cols=['#ef476f','#f28e2b','#00a890','#934bed','#184878'];
   const rows=d.papers,xs=rows.map(p=>p[3]),ys=rows.map(p=>p[4]);
   const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),e=Math.max(...ys);
   const ctx=canvas.getContext('2d');
   function draw(){
     const w=canvas.clientWidth,h=canvas.clientHeight,m=19,px=Math.min(devicePixelRatio,2);
     if(!w||!h)return;
     canvas.width=Math.round(w*px);canvas.height=Math.round(h*px);
     ctx.setTransform(px,0,0,px,0,0);
     const s=Math.min((w-2*m)/(b-a),(h-2*m)/(e-c)),l=(w-(b-a)*s)/2,t=(h-(e-c)*s)/2;
     rows.forEach((p,i)=>{const k=p[2];if(k<0&&i%2)return;
       ctx.globalAlpha=k<0?.41:.86;ctx.fillStyle=k<0?'#cbd3dc':cols[k%cols.length];ctx.beginPath();
       ctx.arc(l+(p[3]-a)*s,h-t-(p[4]-c)*s,1.38,0,Math.PI*2);ctx.fill();
     });
     canvas.dataset.drawn='true';
   }
   draw();new ResizeObserver(draw).observe(canvas);
 }).catch(()=>{canvas.insertAdjacentText('afterend','语义预览暂不可用。请从图 02 查看完整语义地图。');});
})();
