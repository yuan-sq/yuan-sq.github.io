// The comparison and the evidence list share ACL's dictionary, including for
// other venues whose own sites have different, ML-specific topic dictionaries.
(() => {
'use strict';
const M=window.ML, views=M.views;
const percent=(n,d)=>d?(100*n/d).toFixed(2)+'%':'—';
const all=(lo,hi,topic=null)=>({lo,hi,topic,q:'',author:null});
const hue={acl:'#ffb371',iclr:'#ff9ac6',neurips:'#82ceff',icml:'#5bedc3'};
const cache=new Map();
async function read(venue,file){
  if(!cache.has(file))cache.set(file,fetch('../'+venue+'/'+file).then(r=>{
    if(!r.ok)throw Error('Cannot open the proceedings');
    return r.json();
  }).catch(e=>{cache.delete(file);throw e}));
  return cache.get(file)
}
function matches(title,terms){
  const s=' '+title.toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ';
  return terms.some(t=>s.includes(' '+t+' '));
}
M.compareEvidence=async (v,year,t,count)=>{
  const modal=document.getElementById('detail'), sheet=document.getElementById('sheet');
  const topic=M.D.topics[t];
  sheet.innerHTML=`<div class="eyebrow">${v.name} · ${year}</div>
    <h2 id="docTitle">${topic.name} · ${M.f(count)} 篇</h2>
    <p class="ac-other-note">按 ACL 词表匹配标题。点击题名查看原始记录。</p>
    <div class="ac-other-list" aria-live="polite">正在查找对应论文…</div>`;
  const host=sheet.querySelector('.ac-other-list');
  modal.showModal();modal.scrollTop=0;
  let found;
  try{
    const parts=await Promise.all(v.ranges.filter(([,lo,hi])=>lo<=year&&hi>=year).map(([file])=>read(v.key,file)));
    found=parts.flat().filter(p=>p[0]===year&&matches(p[1],topic.terms));
    if(found.length!==count)throw Error('Snapshot out of sync');
  } catch(e) {
    host.innerHTML='<p>未能核对全部书目，请稍后重试。</p><button type="button" class="inline">重新读取</button>';
    host.querySelector('button').onclick=()=>{modal.close();M.compareEvidence(v,year,t,count)};
    return;
  }
  if(!host.isConnected || !modal.open)return;
  let page=0;
  function draw(){
    const begin=page*6;
    host.innerHTML=found.slice(begin,begin+6).map((p,i)=>`<a href="${M.esc(p[3])}" rel="noopener" target="_blank"><small>${begin+i+1}</small><span lang="en">${M.esc(p[1])}</span> ↗</a>`).join('')+
      `<div class="lib-end"><button data-move="-1" ${page?'':'disabled'}>上一页</button><span>${page+1} / ${Math.ceil(found.length/6)}</span><button data-move="1" ${begin+6<found.length?'':'disabled'}>下一页</button></div>`;
    modal.scrollTop=0;
  }
  host.onclick=e=>{const b=e.target.closest('button[data-move]');if(b){page+=+b.dataset.move;draw()}};
  draw();
};

function evidence({D,compare}){
  const group=(label,hue,select,hit)=>{
    let total=0,n=0;
    D.papers.forEach((p,i)=>{if(select(p,i)){total++;if(hit(p))n++}});
    return {label,hue,total,n};
  };
  const formatRows=[2023,2024].flatMap(y=>['l','s'].map(k=>
    group(y+(k==='l'?' · 长文':' · 短文'),k==='l'?hue.acl:hue.neurips,
      (p,i)=>p[0]===y&&D.formats[i]===k,p=>p[4]&1)));
  const chineseRows=[2011,2019].map(y=>group(y+'–'+(y+7),hue.acl,
    p=>p[0]>=y&&p[0]<=y+7,p=>(p[1].toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]).includes('chinese')));
  const four=compare.map(v=>{
    const [,total,counts]=v.rows.find(r=>r[0]===2025);
    return {label:v.name,n:counts[0],total,hue:hue[v.key]};
  }).sort((a,b)=>b.n/b.total-a.n/a.total);
  return [
    {tag:'长短文对照',title:'语言模型在长文和短文中的占比发生反转',
     detail:'2023 年，短文标题提及语言模型的占比比长文高 4.63 个百分点。2024 年，长文反超短文 10.89 个百分点。',
     rows:formatRows,page:'formats',params:all(D.first,2023,0),target:'长短文对照',instruction:'依次选 2023、2024 年，核对两类论文的分母。'},
    {tag:'语言版图',title:'标题提及 Chinese 的篇数增加，占比减半',
     detail:'比较两个相邻的八年，提及 Chinese 的标题多了 45 篇。同期主会收录量增长更快，这个词的占比从 2.85% 降到 1.29%。',
     rows:chineseRows,page:'languages',params:all(D.first,D.last),target:'语言版图',instruction:'在「汉语」一行点选最后两格，切换占比和篇数。'},
    {tag:'四会对照 · 2025',title:'语言模型标题数在 NeurIPS 最多，占比在 ACL 最高',
     detail:'NeurIPS 比 ACL 多 154 篇标题命中语言模型。用各会收录量作分母，ACL 的占比是 NeurIPS 的约 2.86 倍。',
     rows:four,page:'compare',params:all(2013,2025,0),target:'四会对照',instruction:'定位 2025 年，切换篇数与占比，点击排名查论文。'}
  ];
}

  views.cases = (el,M) => {
    const cards = evidence(M);
    el.innerHTML = '<div class="mn"><div class="mn-top"><p>每张图单独定标。右侧列出命中篇数、样本总数与占比。</p>'+
      '<div class="mn-switch" role="group" aria-label="条形长度表示">'+
      '<button type="button" data-mn-unit="share" aria-pressed="true">占比</button>'+
      '<button type="button" data-mn-unit="count" aria-pressed="false">篇数</button></div></div>'+
      '<div class="mn-grid">'+cards.map((c,i) =>
        '<article class="panel mn-case"><div class="mn-kicker"><span>0'+(i+1)+'</span>'+c.tag+'</div>'+
        '<h3>'+c.title+'</h3><p>'+c.detail+'</p>'+
        '<div class="mn-chart">'+c.rows.map(r =>
          '<div class="mn-row"><div><span>'+r.label+'</span><small>'+M.f(r.n)+' / '+M.f(r.total)+'</small>'+
          '<strong>'+percent(r.n,r.total)+'</strong></div>'+
          '<div class="mn-track" aria-hidden="true"><i style="background:'+r.hue+'"></i></div></div>'
        ).join('')+'</div>'+
        '<div class="mn-foot"><p>'+c.instruction+'</p>'+
        '<button type="button" class="mn-link" data-mn-card="'+i+'">复核'+c.target+' <span aria-hidden="true">→</span></button></div></article>'
      ).join('')+'</div><p class="mn-hint">主题按题名词组匹配，允许重叠。复核时会载入图中条件并清除其他筛选。</p></div>';
    const buttons = el.querySelectorAll('[data-mn-unit]');
    const charts = el.querySelectorAll('.mn-chart');
    function resize(unit) {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mnUnit===unit)));
      charts.forEach((chart,i) => {
        const xs = cards[i].rows.map(r => unit==='count' ? r.n : r.n/r.total);
        const high = Math.max(...xs) || 1;
        chart.querySelectorAll('i').forEach((bar,j) => {
          bar.style.width = (100 * xs[j]/high)+'%';
        });
      });
    }
    resize('share');
    buttons.forEach(b => b.onclick = () => resize(b.dataset.mnUnit));
    el.querySelectorAll('[data-mn-card]').forEach((b,i) => {
      b.onclick = () => M.go(cards[i].page, cards[i].params);
    });
  };

views.method=(el,{D,f})=>{
 const [,n,a,hit]=D.annual.at(-1),ref=window.ML_SUMMARY.ref;
 const link=(href,name)=>'<a target="_blank" rel="noopener" href="'+href+'">'+name+' ↗</a>';
 const card=(no,title,text)=>'<section class="panel mn-method"><h3><span>'+no+'</span>'+title+'</h3>'+text+'</section>';
 const repo='https://github.com/acl-org/acl-anthology/tree/'+ref+'/data/xml';
 const volume=(y,id,total)=>link('https://aclanthology.org/volumes/'+id+'/',id)+' · '+f(total);
 const yearTable=D.volumes.map(([y,id,total])=>'<div><span>'+y+'</span> '+volume(y,id,total)+'</div>').join('');
 const removed=D.retracted.map(href=>link(href,href.split('/').at(-2))).join('、');
 el.innerHTML='<div class="mn"><div class="mn-stats">'+
   [['1979–2026','ACL 主会'],[f(n),'论文记录'],[f(a),'不同署名'],[percent(hit,n),'题名词表覆盖率']].map(([value,k])=>
   '<div><strong>'+value+'</strong><small>'+k+'</small></div>').join('')+'</div><div class="mn-methods">'+
   card('01','收录范围',
    '<p>数据来自 '+link('https://aclanthology.org/venues/acl/','ACL Anthology')+' 的 '+link(repo,'官方 XML 书目')+'。逐年选取主会卷，包括联合办会、2006 年主会海报卷及分卷收录的短文。早期记录包含主会卷内的专题讨论。</p>'+
    '<p>不含 Findings、工业赛道、系统演示、学生研讨会或其他工作坊。只取论文条目，排除卷首材料。</p>'+
    '<details><summary>核对 '+D.volumes.length+' 卷的原始条目数</summary><div class="ac-volumes">'+yearTable+'</div></details>')+
   card('02','数据清洗与合著',
    '<p>从 '+f(D.original)+' 条原始记录剔除 '+D.retracted.length+' 条撤稿。同年、同题且完整署名顺序相同的 '+Object.keys(D.additional).length+' 组记录以页数较多的一条为主，详情中保留另一条链接。</p>'+
    '<p>规范空格、大小写和 Unicode 字符后按署名统计同篇合著。重名者可能被合并，署名变体可能被拆开。</p><details><summary>核对已剔除的撤稿</summary><p>'+removed+'</p></details>')+
   card('03','标题如何计数',
    '<p>将题名小写化，按英文字母和数字切分，匹配 26 组连续词语。每篇对每个主题最多计一次，不同主题可重叠。分母含未命中词表的 '+f(n-hit)+' 篇。标题可能包含歧义词，也可能省略主题。</p>'+
    '<p>语言版图另按 88 个英文语言名称匹配，仅反映标题提及。获奖信息来自原书目标注，以发表年统计，可能缺漏。</p>'+
    '<button class="mn-link" data-topics>查看主题词表 →</button>')+
   card('04','比较与复现',
    '<p>长短文比较限于两卷均明确标出类型的 13 年。四会对照取 2013—2025 年交集，用本页词表重新匹配各会题名。各会的收录范围有所不同。</p>'+
    '<p>数据处理和统计均无需 GPU 或向量嵌入。封面是示意图。AI 辅助编写程序、整理词表和撰写发现。</p>'+
    '<div class="mn-link">'+link('https://github.com/yuan-sq/yuan-sq.github.io/blob/main/acl/build.py','处理脚本')+' · '+link('../icml/#method','其他三会来源')+'</div>')+
   '</div></div>';
 el.querySelector('[data-topics]').onclick=()=>M.go('topics',all(D.first,D.last));
};
})();
