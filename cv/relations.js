/* CV Atlas · report §5. No paper-to-paper links have been reconstructed.
   Figure 11 / fig10_topic_semantic_matrix.png. For each cell the centre RGB
   was matched to the nearest RGB on the colour bar (x 2892, bottom 1523 to
   top 113). The average matching position was rounded to a percentage of the
   plotted log scale. Nonempty levels break at 60, 70 and 85. A zero marks
   the background colour in the figure, not a recovered edge count. */
(function(){
  'use strict';
  const el = id=>document.getElementById(id);
  const names=['视频动作','视觉语言','三维重建','点云检测','图像复原','人体姿态','扩散生成','域适应','人脸识别','目标跟踪','光照材质','深度估计','医学图像','对抗攻击','图像翻译','行人重识别','语义分割','架构搜索'];
  const full=['视频动作识别与理解','视觉-语言多模态与 VQA','3D 重建与 NeRF','点云与 LiDAR 3D 检测','图像超分辨率与复原','人体姿态估计与网格','扩散模型与文本到图像','域适应与域泛化','人脸识别与表情','目标跟踪与人群计数','光照、材质与光度立体','深度估计与立体匹配','医学图像分割与病理','对抗攻击与鲁棒性','GAN 与图像翻译','行人重识别','语义与实例分割','神经架构搜索与剪枝'];
  const matrix=[
    '040003000200000101','400200430000200100','000413201033001000',
    '014000020201000010','003000310030212001','303000203100001200',
    '033021000000003000','030200000000012000','002014000000003300',
    '310201000000000200','003020000001000000','003200000010000010',
    '011020130100001030','000000000000000000','002011322000000000',
    '000001001000000000','000100000000200001','000010000000000010'
  ];
  const strength=['未显示','较弱','中等','较强','最强档'];
  function gridCell(i,j) {
    if (i===j) return '<i class="cvr-self" title="同主题已隐藏"></i>';
    const v=+matrix[i][j];
    return '<button type="button" class="cvr-cell cvr-l'+v+'" data-r="'+i+'" data-c="'+j+'" tabindex="-1" aria-label="'+names[i]+'选中'+names[j]+'，'+strength[v]+'"></button>';
  }
  window.cvRelation=function(){
    const scene=el('scene');
    const colors=[1,2,3,4].map(n=>'<i class="cvr-l'+n+'"></i>').join('');
    scene.innerHTML='<section class="pane cvr-grid cvr-relation"><div class="cvr-main">'+
      '<div class="row cvr-heading"><h2>哪些主题互为语义近邻？</h2><span class="cvr-legend">弱'+colors+'强</span></div>'+
      '<div class="cvr-table-wrap"><div class="cvr-table"><span></span>'+
      names.map((n,i)=>'<span class="cvr-col" title="'+full[i]+'">'+n+'</span>').join('')+
      names.map((n,i)=>'<span class="cvr-row" title="'+full[i]+'">'+n+'</span>'+names.map((_,j)=>gridCell(i,j)).join('')).join('')+
      '</div></div><p class="mini">行主题的论文选取列主题的论文作为近邻。每篇取余弦相似度最高的 10 篇，斜纹隐藏同主题。</p></div>'+
      '<aside class="cvr-side"><div class="cvr-eyebrow">双向语义关联</div><div id="cvr-pair"></div>'+
      '<p class="mini">点选色块比较两个方向。跨主题近邻占比从 2013–2016 年的 10.2% 降至 2022–2025 年的 7.9%。</p>'+
      '<p class="mini cvr-source">原报告图 11 · 前 18 个主题。按原图对数色标重分四档，暗格表示原图未显示关联。没有逐边明细，无法读取确切条数或推断引用。</p></aside></section>';
    const cells=[...scene.querySelectorAll('.cvr-cell')], rows=[...scene.querySelectorAll('.cvr-row')],cols=[...scene.querySelectorAll('.cvr-col')];
    let active;
    function show(i,j,focus=false) {
      function pair(a,b,cls){
        const n=+matrix[a][b];
        return '<div class="cvr-path '+cls+'"><p>'+names[a]+' 选取 '+names[b]+'</p><b>'+strength[n]+'</b><div class="cvr-level">'+[1,2,3,4].map(v=>'<i'+(v<=n?' class="cvr-l'+v+'"':'')+'></i>').join('')+'</div></div>';
      }
      el('cvr-pair').innerHTML='<h3>'+full[i]+'<br><span>与</span> '+full[j]+'</h3>'+pair(i,j,'cvr-forward')+pair(j,i,'cvr-reverse');
      rows.forEach((r,k)=>r.classList.toggle('cvr-mark',k===i));
      cols.forEach((c,k)=>c.classList.toggle('cvr-mark',k===j));
      for (const b of cells) {
        const a=+b.dataset.r,d=+b.dataset.c,same=a===i&&d===j;
        b.classList.toggle('cvr-forward',same);
        b.classList.toggle('cvr-reverse',a===j&&d===i);
        b.tabIndex=same?0:-1;
        if(same) active=b;
      }
      if (focus) active.focus();
    }
    for(const cell of cells){
      const i=+cell.dataset.r,j=+cell.dataset.c;
      cell.onclick=()=>show(i,j);
      cell.onpointerenter=e=>{if(e.pointerType==='mouse')show(i,j)};
      cell.onkeydown=e=>{
        const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
        if(!d)return;
        e.preventDefault();e.stopPropagation();
        let a=i,b=j;
        do {a=(a+d[0]+18)%18;b=(b+d[1]+18)%18} while(a===b);
        show(a,b,true);
      };
    }
    show(2,3);
  };

  // Each pair is (cross-topic neighbour ratio, semantic bridge score).
  // Six individually reported examples in §5.3. No inferred centrality scores.
  const examples=[
    ['联合目标搜索','Collaborative Deep Reinforcement Learning for Joint Object Search',2017,.875,.855],
    ['模型迁移','Do Better ImageNet Models Transfer Better?',2019,.833,.827],
    ['少样本分割','Visual Prompting for Generalized Few-shot Segmentation',2024,.857,.807],
    ['端侧视频推理','Real-Time Video Inference on Edge Devices',2021,.800,.780],
    ['视觉表征反演','Inverting Visual Representations',2016,.778,.778],
    ['二维与三维处理','Covariance Trees for 2D and 3D Processing',2014,.900,.762]
  ];
  // §5.1 has abbreviated names for several papers. Keep the reported labels.
  const centers=[
    ['NeRF',250],['Latent Diffusion',214],['NeRF in the Wild',210],['PointNet',175],
    ['On the Efficacy of Knowledge Distillation',141],['Point Transformer',140],
    ['PointConv',137],['S³Net',134],['DeepFool',134],['ViViT',132]
  ];
  window.cvBridge=function(){
    const scene=el('scene');
    scene.innerHTML='<section class="pane cvr-grid cvr-bridge"><div class="cvr-main">'+
      '<div class="row cvr-heading"><h2 id="cvr-question"></h2><div class="switch"><button type="button" id="cvr-bmode">桥梁案例</button><button type="button" id="cvr-imode">语义入度</button></div></div>'+
      '<div id="cvr-plot"></div></div><aside class="cvr-side" id="cvr-detail"></aside></section>';
    let selection=0,metric=4,chosen=0;
    function bridge(){
      el('cvr-question').textContent='跨主题比例最高，桥梁分也最高吗？';
      const order=examples.map((_,i)=>i).sort((a,b)=>examples[b][metric]-examples[a][metric]);
      const pos=v=>(v-.70)/.30*100;
      const key=(k,c,label)=>'<button type="button" data-sort="'+k+'" class="cvr-key '+c+'" aria-pressed="'+(metric===k)+'">'+label+'</button>';
      el('cvr-plot').innerHTML='<div class="cvr-keys">'+key(4,'cvr-score','桥梁分')+key(3,'cvr-ratio','跨主题近邻比例')+'<span>点图例排序</span></div>'+
        '<div class="cvr-scale"><span>0.70</span><span>0.80</span><span>0.90</span><span>1.00</span></div>'+
        order.map(i=>{
          const [name,,year,ratio,score]=examples[i],a=pos(score),b=pos(ratio);
          return '<button type="button" class="cvr-record" data-example="'+i+'" aria-label="'+name+'，桥梁分 '+score.toFixed(3)+'，跨主题比例 '+ratio.toFixed(3)+'">'+
            '<span class="cvr-title">'+name+'<small>'+year+'</small></span><span class="cvr-track"><i style="left:'+a+'%;width:'+(b-a)+'%"></i><em style="left:'+a+'%"></em><b style="left:'+b+'%"></b></span>'+
            '<span class="cvr-num">'+examples[i][metric].toFixed(3)+'</span></button>';
        }).join('')+
        '<p class="mini">在这六个案例中，二维与三维处理的跨主题近邻比例最高，桥梁分却最低。桥梁分还取决于论文在语义网络中的位置。</p>';
      const buttons=[...scene.querySelectorAll('[data-example]')];
      function pick(i){
        selection=i;
        const [name,title,year,ratio,score]=examples[i];
        for(const button of buttons)button.setAttribute('aria-pressed',String(+button.dataset.example===i));
        el('cvr-detail').innerHTML='<div class="cvr-eyebrow">'+year+' · '+name+'</div><h3 lang="en">'+title+'</h3>'+
          '<div class="cvr-values"><div><b>'+score.toFixed(3)+'</b>桥梁分</div><div><b>'+ratio.toFixed(3)+'</b>跨主题比例</div></div>'+
          '<p class="mini">桥梁分等于介数百分位乘以跨主题近邻比例。介数衡量节点出现在网络最短路径上的程度。</p>'+
          '<p class="mini cvr-source">原报告 §5.3 · 仅比较正文给出具体数值的六篇论文。邻近依据标题与摘要的语义相似性，不能说明实际引用或方法传承。</p>';
      }
      for(const b of buttons)b.onclick=()=>pick(+b.dataset.example);
      for(const b of scene.querySelectorAll('[data-sort]'))b.onclick=()=>{metric=+b.dataset.sort;bridge()};
      pick(selection);
    }
    function center(){
      el('cvr-question').textContent='哪些论文常被选为近邻？';
      el('cvr-plot').innerHTML='<div class="cvr-centers">'+centers.map(([name,v],i)=>
        '<button type="button" data-center="'+i+'"><span>'+name+'</span><i><b style="width:'+v/250*100+'%"></b></i><strong>'+v+'</strong></button>').join('')+
        '</div><p class="mini">每篇论文选取 10 篇语义近邻。条长表示被其他论文选中的次数，刻度从零开始。</p>';
      const buttons=[...scene.querySelectorAll('[data-center]')];
      function inspect(i){
        chosen=i;
        for(const b of buttons)b.setAttribute('aria-pressed',String(+b.dataset.center===i));
        const [title,n]=centers[i];
        el('cvr-detail').innerHTML='<div class="cvr-eyebrow">语义中心</div><h3 lang="en">'+title+'</h3>'+
          '<div class="cvr-count"><b>'+n+'</b> 次入选</div>'+
          '<p class="mini">全图有 32,038 篇论文与 320,380 条有向近邻关系，平均入度为 10。此例为平均值的 '+(n/10).toFixed(1)+' 倍。</p>'+
          '<p class="mini cvr-source">原报告 §5.1 · 仅列正文中的十个语义入度案例。入度反映内容邻近程度，不能据此判断被引次数或桥梁分。</p>';
      }
      for(const b of buttons)b.onclick=()=>inspect(+b.dataset.center);
      inspect(chosen);
    }
    function mode(isBridge){
      el('cvr-bmode').classList.toggle('active',isBridge);
      el('cvr-imode').classList.toggle('active',!isBridge);
      if(isBridge)bridge();else center();
    }
    el('cvr-bmode').onclick=()=>mode(true);
    el('cvr-imode').onclick=()=>mode(false);
    mode(true);
  };
})();
