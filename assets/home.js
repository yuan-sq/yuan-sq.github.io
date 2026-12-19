(()=>{
 const album=[['32','Landscape','云层下的草原和湖泊'],['35','City','城市摄影作品'],['03','People','人物摄影作品']];
 const caption=document.querySelector('#albumLink'),count=document.querySelector('.counter'),image=document.querySelector('.landscape');
 let index=0,seq=0;
 for(const b of document.querySelectorAll('[data-step]'))b.onclick=()=>{
    const pending=++seq;
    index=(index+Number(b.dataset.step)+album.length)%album.length;
    const [num,name,alt]=album[index],n=new Image();
    n.onload=()=>{
      if(seq!==pending)return;
      image.src=n.src;image.alt=alt;
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches)image.animate([{opacity:.66},{opacity:1}],{duration:460});
      caption.href='photos.html?category='+name.toLowerCase();caption.textContent=name;count.textContent='0'+(index+1)+' / 03';
    };
    n.onerror=()=>{if(seq===pending)count.textContent='加载失败'};
    n.src='photos/album-'+num+'.jpg'
 };
 const vis=document.getElementById('visArt'),cv=document.getElementById('cvArt');
 if(typeof cvLens==='function')cvLens(cv);
 if(typeof renderVisCover==='function'){
   let last=-1;
   const resize=()=>{if(last!==vis.clientWidth){last=vis.clientWidth;renderVisCover(vis)}};
   resize();new ResizeObserver(resize).observe(vis)
 }
})();