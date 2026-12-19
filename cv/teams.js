/* Source: CVpaper_analysis report §§4.2–4.3, Table 2, and xhs/data/scholar_cases.json.
   A row represents one Louvain community in the full coauthor graph. */
(() => {
  'use strict';
  const groups = [
    { id:72, people:271, papers:259, ext:0.5797, entropy:0.772, hue:'#8adffb', scholar:'Kaiming He',
      field:'视频动作、视觉与语言、3D 重建与目标检测',
      note:'Kaiming He、Yann LeCun 与 Ross Girshick 同在这一社群。三位学者的合作者还可能分布在其他社群。',
      names:[['Yann LeCun',16],['Ross Girshick',50],['Kaiming He',46]],
      topics:[["视频动作识别与理解", 31], ["视觉-语言多模态与 VQA", 21], ["3D 重建与 NeRF", 20]] },
    { id:21, people:413, papers:319, ext:0.5726, entropy:0.7882, hue:'#efc58f', scholar:'Li Fei-Fei',
      field:'视频动作、视觉与语言、轨迹预测',
      note:'C21 的作者比 C72 多 142 人，两个社群的外部合作比却只相差 0.71 个百分点。',
      names:[['Li Fei-Fei',79],['Silvio Savarese',50],['Juan Carlos Niebles',43]],
      topics:[["视频动作识别与理解", 54], ["视觉-语言多模态与 VQA", 29], ["3D 重建与 NeRF", 18]] },
    { id:31, people:371, papers:237, ext:0.5204, entropy:0.7836, hue:'#79e4d8', scholar:'Geoffrey Hinton',
      field:'3D 重建与几何视觉',
      note:'同属 C31，Geoffrey Hinton 在库中署名 3 篇，Ping Tan 署名 61 篇。',
      names:[['Geoffrey Hinton',3],['Ping Tan',61],['Andrea Tagliasacchi',40]],
      topics:[["3D 重建与 NeRF", 32], ["人体姿态估计与网格", 20], ["人脸识别与表情", 12]] },
    { id:11, people:449, papers:483, ext:0.5974, entropy:0.8354, hue:'#b8a5ff', scholar:'Ziwei Liu',
      field:'人体姿态、视频理解、3D 重建与点云',
      note:'C11 的作者数、论文数、外部合作比和主题熵在五个案例中均居首。',
      names:[['Chen Change Loy',143],['Ziwei Liu',141],['Dahua Lin',128]],
      topics:[["人体姿态估计与网格", 45], ["视频动作识别与理解", 31], ["3D 重建与 NeRF", 26]] },
    { id:84, people:245, papers:118, ext:0.2587, entropy:0.7535, hue:'#ff9eb2', scholar:'Yoshua Bengio',
      field:'视觉与语言、图像分割',
      note:'C84 与 C72 只相差 26 位作者，外部合作比却低 32.10 个百分点。Yoshua Bengio 在库中署名 5 篇。',
      names:[['Yoshua Bengio',5],['Ismail Ben Ayed',27],['Yuri Boykov',25]],
      topics:[["视觉-语言多模态与 VQA", 15], ["语义与实例分割", 7], ["视频动作识别与理解", 5]] }
  ];
  const pairSwitch = (a,b) => '<div class="switch cvt-switch"><button type="button">'+a+'</button><button type="button">'+b+'</button></div>';
  function hookSwitch(scene, callback) {
    const buttons = scene.querySelectorAll('.cvt-switch button');
    function activate(i) {
      buttons.forEach((btn,j)=>{
        btn.classList.toggle('active', i===j);
        btn.setAttribute('aria-pressed', String(i===j));
      });
      callback(i);
    }
    buttons.forEach((b,j)=>b.onclick=()=>activate(j));
    activate(0);
  }
  const percent = v=>(100*v).toFixed(2)+'%';
  const groupTitle = g=>'C'+g.id+' · '+g.scholar+' 所在社群';
  const axis = (ticks,fmt) => ticks.map((v,i)=>'<span style="left:'+100*i/(ticks.length-1)+'%">'+fmt(v)+'</span>').join('');
  window.cvTeam = function cvTeam() {
    const scene=document.getElementById('scene');
    let active=72, dimension=0, topicList=false;
    scene.innerHTML='<div class="pane cvt-grid"><section class="cvt-figure">'+
      '<div class="cvt-top"><h2>五个合作社群的规模与分工</h2>'+pairSwitch('外部合作比','主题熵')+'</div>'+
      '<div class="cvt-legend"><span class="cvt-area">圆面积表示社群论文数</span><span>2013–2025 · 五个社群</span></div>'+
      '<div id="cvt-scatter" class="cvt-scatter"></div>'+
      '<div class="cvt-chips">'+groups.map(g=>'<button type="button" data-cvt-pick="'+g.id+'" style="--cvt-c:'+g.hue+'">C'+g.id+'</button>').join('')+'</div>'+
      '<p class="mini">选择圆点或编号核对成员。作者按合著关系划分为 847 个社群，论文按作者多数归属。五个案例只代表所选社群。</p>'+
      '</section><section id="cvt-team-note" class="cvt-note" aria-live="polite"></section></div>';
    const chart=scene.querySelector('#cvt-scatter'), note=scene.querySelector('#cvt-team-note');
    function draw() {
      const ticks=dimension?[.72,.75,.78,.81,.84]:[.2,.3,.4,.5,.6];
      const min=ticks[0], max=dimension ? .86 : .65;
      const y = n=>100*(n-min)/(max-min);
      const value=g=>dimension?g.entropy:g.ext;
      const format=n=>dimension?n.toFixed(4):percent(n);
      chart.innerHTML='<div class="cvt-ys">'+ticks.map(v=>'<span style="bottom:'+y(v)+'%"><b>'+(dimension?v.toFixed(2):Math.round(v*100)+'%')+'</b></span>').join('')+'</div>'+
        '<div class="cvt-xs">'+axis([200,250,300,350,400,450,500],v=>v)+'</div>'+
        '<div class="cvt-caption">社群作者数（人）</div>'+
        groups.map(g=>{
          const x=(g.people-200)/3, h=y(value(g)), label=groupTitle(g)+'，'+g.people+' 人，'+g.papers+' 篇，'+(dimension?'主题熵':'外部合作比')+format(value(g));
          return '<button type="button" class="cvt-spot cvt-c'+g.id+'" style="left:'+x+'%;bottom:'+h+'%;--cvt-c:'+g.hue+';--cvt-r:'+Math.sqrt(g.papers/483)+'" data-cvt-pick="'+g.id+'" title="'+label+'" aria-label="'+label+'"><i></i><span>C'+g.id+'</span></button>';
        }).join('');
      scene.querySelectorAll('[data-cvt-pick]').forEach(b=>b.onclick=()=>select(Number(b.dataset.cvtPick)));
      select(active);
    }
    function select(id) {
      active=id;
      const g=groups.find(x=>x.id===id);
      scene.querySelectorAll('[data-cvt-pick]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.cvtPick===id)));
      note.style.setProperty('--cvt-c',g.hue);
      const detail = dimension?'纵轴为社群主题熵，值越高，各主题发文越多样、越均衡。':'纵轴为外部合作比，衡量社群与其他社群之间的合著权重占比。';
      note.innerHTML='<div class="cvt-kicker">C'+g.id+'　/　'+g.people+' 位作者 · '+g.papers+' 篇</div>'+
        '<div class="cvt-stat"><strong>'+(dimension?g.entropy.toFixed(4):percent(g.ext))+'</strong><span>'+(dimension?'主题熵':'外部合作比')+'</span></div>'+
        '<p class="cvt-explain">'+detail+'</p><h3>'+g.field+'</h3><p>'+g.note+'</p>'+
        '<div class="cvt-list"><div class="cvt-choices"><button aria-pressed="'+!topicList+'">成员署名</button><button aria-pressed="'+topicList+'">主要主题</button></div>'+
        (topicList?g.topics:g.names).map(([name,num])=>'<div><span>'+name+'</span><b>'+num+' 篇</b></div>').join('')+'</div>'+
        '<p class="mini">'+(topicList?'按社群归属论文计数，仅列前三个主题。':'个人署名数按全库统计，同名记录可能合并。社群不代表实验室。')+'</p>';
      note.querySelectorAll('.cvt-choices button').forEach((b,i)=>b.onclick=()=>{
        topicList=Boolean(i);select(active);note.querySelectorAll('.cvt-choices button')[i].focus({preventScroll:true});
      });
    }
    hookSwitch(scene,i=>{dimension=i;draw()});
  };

  // xhs/data/macro_summary.json, period aggregates, not interpolation.
  const scaleData=[
    {title:'6 人及以上论文',a:8.20,b:45.05,d:2,denom:'全部论文',noun:'6 人及以上的论文占比',
     insight:'篇均作者由 3.636 人升至 5.536 人，单人论文占比由 1.40% 降至 0.47%。',
     guide:'按每篇论文的作者人数分组。作者人数衡量合作规模，无法单独判断合作是否跨越社群。'},
    {title:'跨社群合作对',a:44.07,b:33.19,d:2,denom:'全部作者合作对',noun:'跨社群作者合作对占比',
     insight:'在 6 人及以上论文占比上升的同时，分属不同社群的合作对占比下降。',
     guide:'社群由全期合著网络的 Louvain 算法识别。按作者对统计，无法推断有多少篇论文跨机构。'},
    {title:'跨主题语义邻居',a:10.16,b:7.91,d:2,denom:'语义近邻关系',noun:'跨主题语义邻居占比',
     insight:'同期，年度主题的归一化熵由 0.8015 升至 0.8888。整体主题更均衡，局部近邻仍更集中。',
     guide:'每篇论文选取语义上最近的 10 篇论文，比较主题归属。相似度反映文本关联，不能据此推断引用。'}
  ];
  window.cvScale = function cvScale() {
    const scene=document.getElementById('scene');
    let selected=0;
    const val=(x,r)=>x.toFixed(r.d)+'%';
    const delta=r=>(r.b>r.a?'+':'−')+Math.abs(r.b-r.a).toFixed(r.d);
    const tint=r=>r.b>r.a?'var(--mint)':'var(--rose)';
    scene.innerHTML='<div class="pane cvt-grid"><section class="cvt-figure">'+
      '<div class="cvt-top"><h2>团队扩大，跨界比例却下降</h2>'+pairSwitch('两期占比','变化量')+'</div>'+
      '<div id="cvt-scale"></div><p class="mini">点击任一行查看指标定义。各行分母不同，适合在同一行内对照两个时期。图中展示首末两个四年窗口的汇总值。</p>'+
      '</section><section id="cvt-scale-note" aria-live="polite" class="cvt-note"></section></div>';
    const chart=scene.querySelector('#cvt-scale'), aside=scene.querySelector('#cvt-scale-note');
    function choose(i) {
      selected=i;
      const r=scaleData[i];
      chart.querySelectorAll('[data-cvt-row]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.cvtRow===i)));
      aside.style.setProperty('--cvt-c',tint(r));
      aside.innerHTML='<div class="cvt-kicker">'+r.noun+'</div><div class="cvt-stat"><strong>'+delta(r)+'</strong><span>个百分点</span></div>'+
        '<p>'+r.insight+'</p>'+
        '<div class="cvt-list"><div><span>2013–2016</span><b>'+val(r.a,r)+'</b></div><div><span>2022–2025</span><b>'+val(r.b,r)+'</b></div></div>'+
        '<h3>分母为'+r.denom+'</h3><p>'+r.guide+'</p>'+
        '<p class="mini">部分年份由记录顺序推断。会议构成发生变化，且 2025 年收录可能不全。</p>';
    }
    function draw(diff){
      const ticks=diff?[-20,-10,0,10,20,30,40]:[0,10,20,30,40,50];
      const legend=diff?'<span>2022–2025 减去 2013–2016</span><span>单位为百分点</span>':
        '<span class="cvt-pre">2013–2016</span><span class="cvt-post">2022–2025</span>';
      const dots=(r)=>{
        const lo=Math.min(r.a,r.b)*2, span=Math.abs(r.a-r.b)*2;
        return '<i class="cvt-interval" style="left:'+lo+'%;width:'+span+'%;--cvt-direction:'+(r.a<r.b?'90deg':'270deg')+'"></i>'+
          '<span class="cvt-pin cvt-a" style="left:'+r.a*2+'%">'+val(r.a,r)+'</span>'+
          '<span class="cvt-pin cvt-b" style="left:'+r.b*2+'%">'+val(r.b,r)+'</span>';
      };
      const bar=(r)=>{
        const gap=(r.b-r.a)/.6, zero=100/3;
        return '<span class="cvt-gap" style="left:'+(zero+Math.min(0,gap))+'%;width:'+Math.abs(gap)+'%"></span>'+
          '<span class="cvt-gap-label" style="left:'+(zero+gap)+'%">'+delta(r)+'</span>';
      };
      chart.innerHTML='<div class="cvt-legend">'+legend+'</div><div class="cvt-comparison '+(diff?'cvt-deltas':'')+'">'+
        scaleData.map((r,i)=>'<button type="button" class="cvt-period" data-cvt-row="'+i+'" style="--cvt-c:'+tint(r)+'">'+
          '<span>'+r.title+'</span><span class="cvt-rail">'+(diff?bar(r):dots(r))+'</span></button>').join('')+
        '<div class="cvt-axis"><span></span><div>'+axis(ticks,x=>diff?x:x+'%')+'</div></div></div>';
      chart.querySelectorAll('[data-cvt-row]').forEach(b=>b.onclick=()=>choose(+b.dataset.cvtRow));
      choose(selected);
    }
    hookSwitch(scene,draw);
  };
})();
