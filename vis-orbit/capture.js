// Reproduce the current rendered selection locally. Nothing is sent to a server.
let flashTimer;
function flash(message){
 const box=$('feedback');box.textContent=message;box.hidden=false;
 clearTimeout(flashTimer);flashTimer=setTimeout(()=>box.hidden=true,3600)
}
async function snapshot(){
 const source=$('app').querySelector('.page'),button=$('capture');
 if(!source||button.disabled)return;
 button.disabled=true;
 const section=route,bookmark=url(),pageTitle=chapters[section][0],path=trails[S.story]?.[S.step];
 try{
  await document.fonts.ready;
  const width=source.offsetWidth,height=Math.ceil(Math.max(source.offsetHeight,source.scrollHeight));
  const clone=source.cloneNode(true),sel='select,input,canvas,.chartScroll';
  const nodes=clone.querySelectorAll(sel);
  source.querySelectorAll(sel).forEach((n,i)=>{
   const q=nodes[i];
   if(n.tagName==='CANVAS'){
    const image=new Image();image.src=n.toDataURL();image.id=n.id;image.style.cssText=n.style.cssText;image.style.width=n.clientWidth+'px';image.style.height=n.clientHeight+'px';q.replaceWith(image)
   }else if(n.tagName==='INPUT')q.setAttribute('value',n.value);
   else if(n.tagName==='SELECT'){
    const v=document.createElement('span'),s=getComputedStyle(n);
    v.textContent=n.selectedOptions[0]?.textContent||'';
    v.style.cssText='white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:'+n.offsetWidth+'px;display:inline-block;text-align:left;color:'+s.color+';background:'+s.backgroundColor+';border:1px solid #ffffff24;border-radius:10px;font-size:'+s.fontSize+';padding:'+s.paddingTop+' 12px';
    q.replaceWith(v)
   }else if(n.scrollLeft&&q.firstElementChild)q.firstElementChild.style.marginLeft=-n.scrollLeft+'px'
  });
  const root=document.createElement('div');root.className='reading';
  const style=document.createElement('style');
  style.textContent=Array.from(document.styleSheets,s=>Array.from(s.cssRules,r=>r.cssText).join('\n')).join('\n')+
   '\n*{animation:none!important;transition:none!important} .reading .page{width:'+width+'px!important;min-height:'+height+'px!important} .proofShot,.proofNext{visibility:hidden}';
  const bodyStyle=getComputedStyle(document.body);
  root.style.cssText='background:#070912;color:#f5f6ff;font-family:'+bodyStyle.fontFamily+';font-size:16px;line-height:1.6;width:'+width+'px;';
  root.append(style,clone);
  const xml=new XMLSerializer().serializeToString(root);
  const markup='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><foreignObject width="100%" height="100%">'+xml+'</foreignObject></svg>';
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);await img.decode();
  const out=document.createElement('canvas'),scale=Math.min(2,6000/Math.max(width,height+114));
  out.width=width*scale;out.height=(height+114)*scale;const c=out.getContext('2d');c.scale(scale,scale);
  c.fillStyle='#070912';c.fillRect(0,0,width,height+114);c.drawImage(img,0,46,width,height);
  c.fillStyle='#b8b1ff';c.font='bold 15px sans-serif';c.fillText('VIS ATLAS     /     '+pageTitle+(path?'     ·     '+path[0]:''),24,30,width-48);
  c.font='14px sans-serif';c.fillStyle='#a7b0cd';c.fillText('IEEE VIS  1990–2025     ·     '+(path?studies[S.story][3]:'图中范围与当前页面一致'),24,height+68,width-48);
  c.font='13px monospace';c.fillText('yuan-sq.github.io/'+bookmark,24,height+92,width-48);
  const blob=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
  if(!blob)throw Error('No PNG');
  const a=document.createElement('a');a.download='VIS-'+section+(path?'-'+(S.step+1):'')+'.png';a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);flash('已生成当前页面的 PNG 证据图')
 }catch{
  flash('此浏览器无法导出 PNG，可在打印窗口另存为 PDF');
  if(section===route)window.print()
 }finally{button.disabled=false}
}
