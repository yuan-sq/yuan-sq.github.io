// Fixed candidate positions keep labels clear while connected groups cluster.
function constellation(list,mini=false){
  const counts=countBy(list.flatMap(i=>T.participants[i]),x=>x);
  if(!counts.length)return '<p class="empty">没有可用的社群信息。</p>';
  const root=S.c??counts[0][0], total=new Map(counts), topics=new Map(), edges=new Map();
  const key=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
  const weight=(a,b)=>edges.get(key(a,b))||0;
  for(const i of list){
    const groups=T.participants[i], t=P[i][2];
    for(const a of groups){
      if(t>=0){
        if(!topics.has(a))topics.set(a,[]);
        topics.get(a).push(t);
      }
      for(const b of groups)if(a<b)edges.set(key(a,b),weight(a,b)+1);
    }
  }
  const ranked=counts.filter(([a])=>a!==root).sort(([a,n],[b,m])=>weight(root,b)-weight(root,a)||m-n);
  const nodes=[root,...ranked.slice(0,mini?6:15).map(k=>k[0])];
  const w=mini?420:760,h=mini?200:464,id=mini?'mc':'lc';
  const slots=mini
    ? [[210,92],[104,43],[315,45],[291,144],[121,146],[40,95],[382,102]]
    : [[380,217],[529,183],[456,297],[248,271],[211,149],[375,99],[99,217],
       [84,62],[252,39],[512,46],[667,85],[672,213],[628,348],[390,394],[218,380],[80,332]];
  // Spread thin selections across the field, without drawing invented links.
  if(nodes.length<7&&!mini){
    const outer=[[582,158],[174,275],[495,350],[236,79],[618,312],[95,151]];
    for(let i=1;i<nodes.length;i++)slots[i]=outer[i-1];
  }
  // Within each rank tier, reduce total distance between collaborating pairs.
  function energy(){
    let sum=0;
    for(let i=1;i<nodes.length;i++)for(let j=1;j<i;j++){
      const k=weight(nodes[i],nodes[j]);
      if(k)sum+=Math.sqrt(k)*Math.hypot(slots[i][0]-slots[j][0],slots[i][1]-slots[j][1]);
    }
    return sum;
  }
  const swap=(a,b)=>{[slots[a],slots[b]]=[slots[b],slots[a]]};
  let best=energy();
  for(let pass=0;pass<2;pass++)for(let i=1;i<nodes.length;i++)for(let j=1;j<i;j++){
    if((i>6)!==(j>6))continue;
    swap(i,j);
    const score=energy();
    if(score<best-.1)best=score;else swap(i,j);
  }
  const positions=nodes.map((c,i)=>{
    const [x,y]=slots[i],n=total.get(c)||0,t=countBy(topics.get(c)||[],v=>v)[0]?.[0]??-1;
    const r=(mini?5:8)+(mini?12:18)*Math.sqrt(n/counts[0][1]);
    const author=T.teams[c].authors[0]||'';
    return {x,y,c,n,t,r,author,co:color(t)};
  });
  let defs='',paths='',orbs='';
  const backdrop='<g pointer-events="none">'+[.42,.7,.96].map((f,i)=>
    '<ellipse cx="'+slots[0][0]+'" cy="'+slots[0][1]+'" rx="'+w*.475*f+'" ry="'+h*.43*f+'" fill="none" stroke="#b5bde8" stroke-opacity=".15" stroke-width=".8" stroke-dasharray="'+(i===1?'2 8':'1 5')+'"/>'
  ).join('')+'</g>';
  for(const [i,p] of positions.entries()){
    const {x,y,c,n,t,r,author,co}=p;
    for(let j=0;j<i;j++){
      const q=positions[j],k=weight(c,q.c);
      if(!k)continue;
      const bend=(i+j)%2 ? .135 : -.105;
      const mx=(x+q.x)/2+(q.y-y)*bend,my=(y+q.y)/2+(x-q.x)*bend;
      const edge=id+'line'+i+'-'+j;
      defs+='<linearGradient id="'+edge+'" gradientUnits="userSpaceOnUse" x1="'+x+'" y1="'+y+'" x2="'+q.x+'" y2="'+q.y+'"><stop stop-color="'+co+'"/><stop offset="1" stop-color="'+q.co+'"/></linearGradient>';
      const d='M'+x+' '+y+' Q'+mx+' '+my+' '+q.x+' '+q.y;
      const stroke=.53+Math.sqrt(k)*(mini?.48:.61);
      paths+='<path d="'+d+'" stroke="url(#'+edge+')" opacity="'+(j ? (mini ? .37 : .30) : .82)+'" stroke-width="'+stroke+'" fill="none"/>'+
        '<path d="'+d+'" fill="none" stroke="transparent" stroke-width="'+Math.max(stroke,6)+'" data-tip="C'+c+' 与 C'+q.c+' 共同署名 '+k+' 篇"/>';
    }
    const dot=id+'dot'+i,halo=id+'halo'+i;
    defs+='<radialGradient id="'+dot+'" cx=".33" cy=".25" r=".78"><stop stop-color="#fff"/><stop offset=".39" stop-color="'+co+'"/><stop offset="1" stop-color="'+co+'" stop-opacity=".4"/></radialGradient>'+
      '<radialGradient id="'+halo+'"><stop stop-color="'+co+'" stop-opacity=".48"/><stop offset="1" stop-color="'+co+'" stop-opacity="0"/></radialGradient>';
    const attr=' data-go="community" data-id="'+c+'" data-tip="C'+c+' · '+esc(author)+' · '+short(t)+' · 参与 '+n+' 篇"';
    orbs+='<g'+attr+' transform="translate('+x+' '+y+')">'+
      '<circle r="'+r*(i?2.2:3.3)+'" fill="url(#'+halo+')" pointer-events="none"/>'+
      '<circle r="'+(r+4)+'" fill="#0e1329" fill-opacity=".52" stroke="'+co+'" stroke-opacity=".51"/>'+
      (!i?'<circle r="'+(r+9)+'" fill="none" stroke="'+co+'" stroke-dasharray="1 4" stroke-opacity=".8"/>':'')+
      '<circle r="'+r+'" fill="url(#'+dot+')"/>'+
      '<circle cx="'+(-r*.25)+'" cy="'+(-r*.33)+'" r="'+r*.145+'" fill="#ffffff8a"/>';
    const surname=author.trim().split(/\s+/).pop();
    const abbr=surname.length>9?surname.slice(0,8)+'…':surname;
    const label='C'+c+(mini||!abbr?'':'  '+abbr);
    const baseline=r+(mini?20:23);
    orbs+='<g style="paint-order:stroke;stroke:#101428;stroke-width:5px;stroke-linejoin:round">'+
      textAt(0,baseline,label,i?'#e0e7ff':'#fff','middle',mini?16:15)+'</g></g>';
  }
  return svg(w,h,'<defs>'+defs+'</defs>'+backdrop+paths+orbs,mini?'miniNet':'net');
}
