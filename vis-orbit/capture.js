// Reproduce the current rendered selection locally. Nothing is sent to a server.
let flashTimer;
function flash(message){
 const box=$('feedback');box.textContent=message;box.hidden=false;
 clearTimeout(flashTimer);flashTimer=setTimeout(()=>box.hidden=true,3600)
}
function preparePicture(source){
 const section=route,bookmark=url(),pageTitle=chapters[section][0],path=trails[S.story]?.[S.step];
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
  // The outer SVG only transports HTML. Keep icon rules from propagating
  // a white stroke to labels and transparent hit targets inside chart SVGs.
  const markup='<svg style="stroke:none;stroke-width:1;stroke-linecap:butt;stroke-linejoin:miter;fill:black" xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><foreignObject width="100%" height="100%">'+xml+'</foreignObject></svg>';
  return {width,height,markup,bookmark,pageTitle,section,path,step:S.step,story:S.story}
}
async function paintPicture({width,height,markup,bookmark,pageTitle,path,story},quality=2){
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);await img.decode();
  const out=document.createElement('canvas'),scale=Math.min(quality,6000/Math.max(width,height+114));
  out.width=width*scale;out.height=(height+114)*scale;const c=out.getContext('2d');c.scale(scale,scale);
  c.fillStyle='#070912';c.fillRect(0,0,width,height+114);c.drawImage(img,0,46,width,height);
  c.fillStyle='#b8b1ff';c.font='bold 15px sans-serif';c.fillText('VIS ATLAS     /     '+pageTitle+(path?'     ·     '+path[0]:''),24,30,width-48);
  c.font='14px sans-serif';c.fillStyle='#a7b0cd';c.fillText('IEEE VIS  1990–2025     ·     '+(path?studies[story][3]:'图中范围与当前页面一致'),24,height+68,width-48);
  c.font='13px monospace';c.fillText('yuan-sq.github.io/'+bookmark,24,height+92,width-48);
  return out
}
function saveBlob(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function snapshot(){
 const source=$('app').querySelector('.page'),button=$('capture');
 if(!source||button.disabled)return;
 const section=route;button.disabled=true;
 try{
  await document.fonts.ready;
  if(!source.isConnected)return;
  const input=preparePicture(source),out=await paintPicture(input);
  const blob=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
  if(!blob)throw Error('No PNG');
  saveBlob(blob,'VIS-'+section+(input.path?'-'+(input.step+1):'')+'.png');
  flash('已生成当前页面的 PNG 证据图')
 }catch{
  flash('此浏览器无法导出 PNG，可在打印窗口另存为 PDF');
  if(section===route)window.print()
 }finally{button.disabled=false}
}

// Reuse the site's renderers. No navigation, history or user filters are changed.
// The off-screen view exists only during synchronous serialization.
function prepareStep(story,step){
 const active=$('app'),temp=document.createElement('div'),saved={route,S,implicitCite};
 const [,chapter,params]=trails[story][step];
 try{
  active.id='bookSource';
  temp.id='app';temp.inert=true;
  temp.style.cssText='position:fixed;top:0;left:-8000px;width:1280px;pointer-events:none';
  document.body.append(temp);
  S={...defaults,...params,story,step};implicitCite=false;route=chapter;
  render();
  return preparePicture(temp.querySelector('.page'))
 }finally{
  temp.remove();active.id='app';
  ({route,S,implicitCite}=saved)
 }
}
function bookSection(k,frames){
 const [name,title,text,path,note]=studies[k];
 return '<section><small>VIS ATLAS　 /　0'+(k+1)+'　 /　'+name+'</small><h2>'+title+'</h2><p>'+text+'</p><p>'+path+'</p><p>'+note+'</p>'+
 frames.map(({src,bookmark,label},i)=>'<figure><figcaption>第 '+(i+1)+' 步　'+esc(label)+'　<a href="https://yuan-sq.github.io/'+esc(bookmark)+'" target="_blank" rel="noopener">打开交互页面 ↗</a></figcaption><img alt="'+esc(label)+'" src="'+src+'"></figure>').join('')+'</section>'
}
function saveBook(sheets,name){
 const styles='*{box-sizing:border-box}body{margin:0 auto;background:#080b15;color:#f5f6ff;font:16px/1.8 system-ui,sans-serif;max-width:1140px;padding:4vw}section{margin:30px 0 80px}small,a{color:#a3dfff}h2{font-weight:550;font-size:clamp(24px,3vw,38px);line-height:1.35}p{color:#c5d1e6}figure{break-inside:avoid;margin:30px 0}figcaption{padding:10px 0}img{width:100%;border:1px solid #b0b9ff35;border-radius:14px}@media print{body{padding:0;background:white}h2,small,p,a,figcaption{color:#112441}section{break-before:page;margin:0}figure{margin:10pt 0}img{max-height:195mm;object-fit:contain}}';
 const html='<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VIS Atlas · 研究发现证据册</title><style>'+styles+'</style><body>'+sheets.join('')+'</body></html>';
 saveBlob(new Blob([html],{type:'text/html;charset=utf-8'}),'VIS-Atlas-'+name+'.html')
}
async function openBooklet(k){
 panel('<div class="eyebrow">Research evidence</div><h2>'+studies[k][1]+'</h2><p>'+studies[k][3]+'</p><div class="bookButtons"><button class="outline" id="bookSingle" disabled>保存本组</button><button id="bookAll" class="link" disabled>保存全部 5 组</button><span id="bookStatus" role="status"></span></div><div id="bookGrid"></div>');
 const grid=$('bookGrid'),single=$('bookSingle'),all=$('bookAll'),status=$('bookStatus');
 const active=()=>grid.isConnected&&$('drawer').open;
 const generate=async (story,preview)=>{
  const frames=[];
  for(let i=0;i<trails[story].length;i++){
   if(!active())return '';
   const {path:[label],bookmark,...rest}=prepareStep(story,i);
   const out=await paintPicture({...rest,path:[label],bookmark},1.5);
   if(!active())return '';
   const src=out.toDataURL('image/png');out.width=0;out.height=0;
   if(src.length<10000)throw Error('Incomplete image');
   frames.push({label,src,bookmark});
   if(preview){
    const card=document.createElement('figure');
    card.innerHTML='<figcaption>0'+(i+1)+'　'+esc(label)+'</figcaption><a download="VIS-'+(story+1)+'-'+(i+1)+'.png" title="保存 PNG"><img alt="'+esc(label)+'"></a>';
    card.querySelector('img').src=src;card.querySelector('a').href=src;grid.append(card);
    status.textContent='已生成 '+(i+1)+' / '+trails[story].length+' 张'
   }
  }
  return bookSection(story,frames)
 };
 try{
  status.textContent='正在生成证据图…';
  await document.fonts.ready;
  const current=await generate(k,true);
  if(!active())return;
  status.textContent='点图保存 PNG，整组保存为离线网页';
  single.disabled=false;all.disabled=false;
  single.onclick=()=>saveBook([current],'evidence-'+(k+1));
  all.onclick=async()=>{
   all.disabled=true;
   try{
    const sheets=[];
    for(let j=0;j<studies.length;j++){
     if(!active())return;
     status.textContent='正在整理第 '+(j+1)+' / 5 组…';
     sheets.push(j===k?current:await generate(j,false))
    }
    if(!active())return;
    saveBook(sheets,'evidence');
    status.textContent='已生成 5 组证据，共 15 张图'
   }catch{status.textContent='无法保存整册，请分组保存。'}finally{all.disabled=false}
  }
 }catch{status.textContent='此浏览器无法生成图像，请用逐步复核查看原图。'}
}
