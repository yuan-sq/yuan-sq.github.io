// Brief labels translated from the leading terms of independently fitted period clusters.
const periodNames = {
  1990: [,'虚拟三维模型','曲面算法','体渲染算法','科学绘图工具','显示与色彩'],
  1995: [,'虚拟仿真','空间与文本布局','曲面重建','体渲染与等值面','多变量探索','图像渲染与显示','体渲染与曲面','网格简化'],
  2000: ['等值面提取','多维数据集','虚拟仿真界面','曲面纹理','体渲染与硬件',,'虚拟体渲染','网格渲染与简化','曲面与网格算法','色彩显示','向量流场','模型与探索工具'],
  2005: ['可视分析工具','向量流场','文本与社交探索','体渲染与传递函数','时变仿真',,'VAST 挑战赛',,'时序网络','色彩与交互评估',,'等值面与网格','曲面与拓扑'],
  2010: ['标量场与拓扑','交互与大屏显示',,'分析模型与交互','集合仿真',,'时间模式分析','图像探索','流场与医学体数据','直接体渲染',,'感知与任务评估'],
  2015: ['城市轨迹','数据模式探索','时序事件分析','不确定性与色彩','体数据与拓扑结构','色彩与时间对比','交互分析','文本主题分析','沉浸式交互',,'集合气象预报',,'图网络布局'],
  2020: ['文本与设计理解','图网络布局',,,'细胞与临床分析','分析与探索工具','不确定性图表',,'图表创作','时间序列分析',,'大语言模型','标量场拓扑','神经体渲染','体育战术分析']
};
function periodName(id){
  return periodNames[id.slice(0,4)]?.[+id.split('_C')[1]] || id.split('_')[1];
}

let chosenEvent = 28;
function fusionPage(){
  const events=EXTRA.events;
  const menu=events.map((e,i)=>{
    const central=e.source||e.target;
    return '<option value="'+i+'" '+(i===chosenEvent?'selected':'')+'>'+e.period_from.slice(0,4)+'–'+e.period_to.slice(-4)+' · '+e.type+' · '+periodName(central)+'</option>';
  });
  $('scene').innerHTML='<section class="pane lang-pane"><div class="lang-top"><h2 id="matchSummary"></h2><select id="matchSelect" aria-label="选择跨期匹配案例">'+menu.join('')+'</select></div><div id="matchFlow"></div><p class="mini">连线表示相邻时期的聚类匹配，数字为语义中心的余弦相似度。点击词组可查看论文。</p><p class="mini">中文名根据代表词概括。各期单独聚类，匹配仅提示可能的融合与分化。</p></section>';
  function show(){
    const e=events[chosenEvent], left=e.sources||[e.source], right=e.targets||[e.target];
    const merge=left.length>1, n=Math.max(left.length,right.length);
    const main=periodName(e.source||e.target);
    $('matchSummary').textContent=merge?n+' 个早期主题与「'+main+'」相近':'「'+main+'」与后期 '+n+' 个主题相近';
    const palette=['#7ee0ef','#a89bff','#ffaf9f','#d9a4ff','#8fbcff'];
    const y=(list,j)=>list.length===1?50:100*(j+.5)/n;
    const terms=[e.sources?e.source_terms:[e.source_terms],e.targets?e.target_terms:[e.target_terms]];
    function bank(nodes,side){
      return '<div class="lang-bank">'+nodes.map((id,j)=>{
        const t=terms[side][j].slice(0,3).join(' · '), col=nodes.length===1?'#cbc5ff':palette[j];
        return actions('cluster','<span style="--c:'+col+'"><b>'+periodName(id)+'</b><small>'+esc(t)+'</small><em>'+id.split('_')[1]+' · '+EXTRA.clusters[id].length+' 篇</em></span>','lang-node',id)
      }).join('')+'</div>';
    }
    // Equal widths avoid implying that a similarity is a count of transferred papers.
    let defs='',curves='',scores='';
    for(let i=0;i<n;i++){
      const a=y(left,i),b=y(right,i),c1=merge?palette[i]:'#b7aeff',c2=merge?'#b7aeff':palette[i];
      const path='M0 '+a+' C46 '+a+' 54 '+b+' 100 '+b;
      defs+='<linearGradient id="langG'+i+'" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0"><stop stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient>';
      curves+='<g stroke="url(#langG'+i+')"><path d="'+path+'" stroke-width="7" opacity=".12"/><path d="'+path+'" stroke-width="3.6" opacity=".27"/><path d="'+path+'" stroke-width=".42"/><path class="lang-dashes" d="'+path+'" stroke-width=".54" stroke-dasharray="1 4"/></g>';
      scores+='<span class="lang-score" style="top:'+((a+b)/2)+'%;--c:'+palette[i]+'">'+e.similarities[i].toFixed(3)+'</span>';
    }
    const time='<div class="lang-time"><b>'+e.period_from.replace('-','–')+'</b><span>'+e.type+'候选</span><b>'+e.period_to.replace('-','–')+'</b></div>';
    const flow='<div class="lang-curves"><svg class="chart" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><defs>'+defs+'</defs>'+curves+'</svg>'+scores+'</div>';
    $('matchFlow').innerHTML=time+'<div class="lang-plot" style="--n:'+n+'">'+bank(left,0)+flow+bank(right,1)+'</div>';
  }
  $('matchSelect').onchange=e=>{chosenEvent=+e.target.value;show()};
  show();
}

let burstOrder='start', burstShowAll=false;
function burstPage(){
  const full=EXTRA.bursts.filter(row=>row.length===7).sort((a,b)=>+b[5]-a[5]);
  const buttons=[['start','按起始年'],['strength','按强度']];
  $('scene').innerHTML='<section class="pane lang-pane"><div class="lang-top"><h2 id="burstHeading"></h2><div class="switch">'+buttons.map(([id,title])=>'<button data-sortburst="'+id+'">'+title+'</button>').join('')+'</div></div><div id="langTimeline"></div><div class="lang-bottom"><p class="mini">区间长度表示持续时间，倍数为突现期强度与基线之比。点击某行，查看该时段的全库主题流。</p><button class="link" id="burstMore"></button></div></section>';
  function draw(){
    const rows=full.slice(0,burstShowAll?full.length:10);
    if(burstOrder==='start')rows.sort((a,b)=>a[1]-b[1]);
    const ticks=[1990,1995,2000,2005,2010,2015,2020,2025];
    const marks=ticks.map(y=>'<i style="left:'+((y-1989.5)/36*100)+'%"><span>'+y+'</span></i>').join('');
    $('burstHeading').textContent=burstShowAll?'全部 '+full.length+' 个突现词':'相对强度最高的 10 个词';
    $('burstMore').textContent=burstShowAll?'仅看前 10 个':'查看全部 '+full.length+' 个';
    document.querySelectorAll('[data-sortburst]').forEach(b=>{
      const active=b.dataset.sortburst===burstOrder;
      b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))
    });
    const heading='<div class="lang-brow lang-head"><span>关键词</span><span class="lang-years">'+marks+'</span><span>突现期</span><span>相对强度</span></div>';
    const bar=([word,start,end,len,docs,intensity,within])=>{
      const hue=184+(+start-1996)*3.5;
      const style='left:'+((start-1990)/36*100)+'%;width:'+(len/36*100)+'%;--h:'+hue;
      return '<button class="lang-brow" data-burststart="'+start+'" data-burstend="'+end+'" title="全期 '+docs+' 篇，其中 '+within+' 篇发表于突现期"><b>'+esc(word)+'</b><span class="lang-years">'+marks+'<em style="'+style+'"></em></span><span>'+start+'–'+end+'</span><strong>'+(+intensity).toFixed(2)+'×</strong></button>'
    };
    $('langTimeline').innerHTML=heading+rows.map(bar).join('');
    document.querySelectorAll('[data-burststart]').forEach(b=>{
      b.onclick=()=>go('topics',{...defaults,lo:+b.dataset.burststart,hi:+b.dataset.burstend})
    });
  }
  document.querySelectorAll('[data-sortburst]').forEach(b=>{
    b.onclick=()=>{burstOrder=b.dataset.sortburst;draw()}
  });
  $('burstMore').onclick=()=>{burstShowAll=!burstShowAll;draw();if(!burstShowAll)$('burstHeading').scrollIntoView({block:'nearest'})};
  draw();
}
