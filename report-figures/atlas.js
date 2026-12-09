'use strict';
const id=x=>document.getElementById(x);
if(document.body.dataset.home==='yes'){
 const name=location.hash.slice(1);
 if(/^(explore|overview|method|walkthrough|venues|questions|migration|teams|community-gallery|bridges|citation-near|stories|finding-llm|finding-citation|closing)$/.test(name))
  location.replace(new URL('workbench.html#'+name,location.href));
}
id('figure-choice').addEventListener('change',e=>location.assign(e.target.value));
id('zoom').addEventListener('click',()=>{
 const active=id('image-viewport').classList.toggle('pixel');
 id('zoom').setAttribute('aria-pressed',String(active));
 id('zoom').textContent=active?'适合屏幕':'原始像素';
 if(!active){id('image-viewport').scrollLeft=0;id('image-viewport').scrollTop=0;}
});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest?.('select,button,input,textarea'))return;
 if(id('image-viewport').classList.contains('pixel')&&e.key.startsWith('Arrow'))return;
 const k=['ArrowUp','ArrowLeft','PageUp'].includes(e.key)?'prev':['ArrowDown','ArrowRight','PageDown'].includes(e.key)?'next':null;
 const u=k&&id(k)?.href;if(u){e.preventDefault();location.assign(u);}
});
