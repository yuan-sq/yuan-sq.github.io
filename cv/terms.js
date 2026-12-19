(() => {
  'use strict';
  // F4.2 in analysis_findings.json. Keep the single combined label used in
  // the report. Each observation is a dated interval, not a yearly series.
  const bursts = [
    ['CNN / convolutional', 2015, 2020, 2.40, '卷积网络'],
    ['adversarial', 2018, 2021, 1.82, '对抗学习'],
    ['transformer', 2022, 2023, 2.03, 'Transformer'],
    ['diffusion', 2024, 2025, 2.83, '扩散'],
    ['multimodal', 2024, 2025, 2.30, '多模态'],
    ['gaussian', 2024, 2025, 2.09, '高斯'],
    ['language', 2024, 2025, 2.04, '语言'],
    ['generation', 2024, 2025, 1.93, '生成'],
    ['zero-shot', 2024, 2025, 1.90, '零样本']
  ];
  // F4.3. Column two is the distance reported for the two periods.
  const contexts = [
    ['diffusion', .188, '早期论文常谈物理扩散与图像扩散，近期论文更多讨论生成模型和扩散概率模型。'],
    ['text', .089],
    ['language', .073, '研究从自然语言处理扩展到视觉与语言的结合，多模态任务成为新的使用场景。'],
    ['optimization', .071],
    ['face', .066],
    ['robust', .064]
  ];
  // Displayed numeric labels in fig04_topic_drift.png, from top to bottom.
  // Brief interpretations from report.md, sections 3.3 and 6.3.
  const topics = [
    ['目标检测与 DETR', .138, '早期代表方法包括 R-CNN、FPN，近期研究转向 DETR 与查询式检测。'],
    ['3D 重建与 NeRF', .134, '静态场景重建之外，研究还扩展到动态场景、生成方法与 3D 高斯。'],
    ['人体姿态估计与网格', .118, '研究对象从单人关键点扩展到全身网格和手物交互。'],
    ['视觉语言多模态与 VQA', .102],
    ['视频动作识别与理解', .099],
    ['语义与实例分割', .088],
    ['场景文本识别', .082],
    ['人脸识别与表情', .080],
    ['目标跟踪与人群计数', .074],
    ['图像超分辨率与复原', .071],
    ['半监督与主动学习', .068],
    ['特征匹配与对应关系', .067],
    ['深度估计与立体匹配', .062],
    ['视频目标分割', .057],
    ['光照、材质与光度立体', .057],
    ['光场、散焦与计算成像', .045],
    ['深度伪造与图像取证', .043],
    ['点云与 LiDAR 3D 检测', .038]
  ];
  const state = {annual:true, series:"diffusion", byValue: false, selected: 3, topic: false, expanded: false, focus: [0, 0]};
  const scene = () => document.getElementById('scene');
  const $ = selector => scene().querySelector(selector);

  function switchBar(labels, index) {
    return '<div class="switch cvw-switch">' + labels.map((label, k) =>
      '<button type="button" class="' + (k === index ? 'active' : '') + '" aria-pressed="' + (k === index) + '" data-cvw-mode="' + k + '">' + label + '</button>'
    ).join('') + '</div>';
  }
  function bindSwitch(change) {
    scene().querySelectorAll('[data-cvw-mode]').forEach(b => {
      b.onclick = () => {
        change(+b.dataset.cvwMode);
        $('[data-cvw-mode="' + b.dataset.cvwMode + '"]').focus({preventScroll:true});
      };
    });
  }
  function axis(labels, denominator, offset = 0) {
    return '<span class="cvw-axis">' + labels.map((label, i) =>
      '<span style="left:' + (100 * (i + offset) / denominator) + '%">' + label + '</span>'
    ).join('') + '</span>';
  }
  function colorOfBurst(start) {
    return start <= 2020 ? 'var(--mint)' : start === 2022 ? 'var(--violet)' : 'var(--rose)';
  }
  function intervalNote() {
    const [word, start, end, value, zh] = bursts[state.selected];
    const duration = end - start + 1;
    const count = bursts.filter(row => row[1] === start && row[2] === end).length;
    const note = count > 1
      ? '所列 9 组术语中，有 ' + count + ' 组在这两年同时突现。'
      : '该突现期与图中另外 ' + bursts.filter((row, i) => i !== state.selected && row[1] <= end && row[2] >= start).length + ' 组术语重叠。';
    const text = start === 2022 ? '这一时段介于对抗学习和扩散模型的突现期之间。' : note;
    const summary = $('.cvw-burst-summary');
    summary.style.setProperty('--cvw-tone', colorOfBurst(start));
    summary.innerHTML = '<div><span>' + zh + ' · ' + start + '–' + end + '</span><strong>' + value.toFixed(2) + '<small> 倍</small></strong></div>' +
      '<p><b>' + word + '</b> 的突现期持续 ' + duration + ' 年，论文年均份额达到自身基线的 ' + value.toFixed(2) + ' 倍。' + text + '</p>';
    scene().querySelectorAll('[data-cvw-burst]').forEach(b =>
      b.setAttribute('aria-pressed', String(+b.dataset.cvwBurst === state.selected)));
  }

  // xhs/data/term_trends.json. Annual mentions per thousand papers,
  // measured by substring matching. This series differs from TF-IDF bursts.
  const annual = {"years": [2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025], "terms": {"diffusion": [9.73, 9.26, 6.99, 1.63, 3.61, 2.31, 4.84, 1.77, 2.79, 8.43, 72.06, 197.05, 232.94], "nerf": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.35, 9.29, 22.75, 42.06, 42.44, 15.59], "transformer": [0.0, 0.0, 0.0, 3.25, 10.11, 5.21, 7.04, 17.71, 69.66, 167.13, 147.33, 120.45, 105.65], "gan": [0.0, 0.0, 0.0, 0.0, 27.44, 55.52, 48.37, 31.16, 28.79, 19.66, 10.45, 5.46, 3.7], "clip": [14.05, 7.41, 6.99, 22.76, 14.44, 15.62, 9.23, 15.23, 17.65, 32.87, 58.4, 66.9, 62.57], "llm": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.35, 0.0, 0.56, 6.96, 62.05, 95.52]}};
  const seriesColors = {diffusion:'#ffb285',transformer:'#73e6d5',llm:'#bca8ff',clip:'#86baff',nerf:'#ffd77c',gan:'#f592ce'};
  function termsSwitch(){
    return switchBar(['年度趋势','突现时间','相对强度'],state.annual?0:(state.byValue?2:1));
  }
  function bindTermsSwitch(){
    bindSwitch(k => {state.annual=k===0;state.byValue=k===2;cvTerms()});
  }
  function annualChart(){
    const start=annual.years[0], last=annual.years.at(-1);
    const viewed=Number(window.CV?.year);
    let year=annual.years.includes(viewed)?viewed:last;
    const names=Object.keys(seriesColors);
    const x=i=>46+628*i/(last-start), y=v=>302-1.1*v;
    const grid=[0,50,100,150,200,250].map(v=>
      '<path d="M46 '+y(v)+' H674" stroke="#b5bad830" stroke-dasharray="3 5"/><text x="34" y="'+(y(v)+5)+'" text-anchor="end">'+v+'</text>').join('');
    const ticks=annual.years.map((yr,k)=>k%2===0?
      '<text x="'+x(k)+'" y="328" text-anchor="middle">'+yr+'</text>':'').join('');
    function drawSeries(){
      const selected=state.series, vals=annual.terms[selected], col=seriesColors[selected];
      const series=names.filter(n=>n!==selected).concat(selected).map(name=>{
        const path=annual.terms[name].map((v,k)=>(k?'L':'M')+x(k)+' '+y(v)).join(' ');
        const fill=name===selected?'<path d="'+path+' L674 302 H46 Z" fill="url(#cvw-wash)"/>':'';
        return fill+'<path d="'+path+'" stroke="'+seriesColors[name]+'" stroke-linejoin="round" stroke-width="'+(name===selected?3:2)+'" opacity="'+(name===selected?1:.72)+'" fill="none"/>';
      }).join('');
      const pts=vals.map((v,k)=>'<circle r="4" cx="'+x(k)+'" cy="'+y(v)+'" fill="'+col+'" stroke="#11162c" stroke-width="1.5"/>').join('');
      $('.cvw-figure').innerHTML='<svg class="chart" viewBox="0 0 700 344" aria-label="各术语年度每千篇提及数折线图"><defs><linearGradient id="cvw-wash" x2="0" y2="1"><stop stop-color="'+col+'" stop-opacity=".24"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'+
        grid+ticks+series+pts+'<g id="cvw-mark"></g></svg>';
    }
    function updateYear() {
      const j=year-start, name=state.series, col=seriesColors[name], series=annual.terms[name], value=series[j];
      const maximum=Math.max(...series), when=annual.years[series.indexOf(maximum)];
      const difference=j?value-series[j-1]:0;
      const diff=j?'较上年'+(difference<-.0001?'减少 ':difference>.0001?'增加 ':'持平')+(Math.abs(difference)>.0001?Math.abs(difference).toFixed(2)+' 篇':''):'统计期首年';
      $('.cvw-annual-summary').innerHTML='<div style="--cvw-tone:'+col+'"><span>'+year+' · '+name+'</span><strong>'+value.toFixed(2)+'<small> 篇 / 千篇</small></strong></div><p>'+diff+'。该词在 <b>'+when+' 年</b> 达到'+(when===year?'全期最高值。':'峰值，每千篇中有 '+maximum.toFixed(2)+' 篇提及。')+'</p>';
      $('#cvw-mark').innerHTML='<path d="M'+x(j)+' 20 V302" stroke="'+col+'" opacity=".64" stroke-dasharray="5 4"/>'+
        '<circle cx="'+x(j)+'" cy="'+y(value)+'" r="13" fill="'+col+'" opacity=".2"/><circle cx="'+x(j)+'" cy="'+y(value)+'" r="6" stroke="#fff" stroke-width="1.8" fill="'+col+'"/>';
      $('.cvw-slider').value=year;
      $('.cvw-year').textContent=year+' 年';
      scene().querySelectorAll('[data-cvw-key]').forEach(b=>{
        const word=b.dataset.cvwKey;
        b.setAttribute('aria-pressed', String(word===state.series));
        b.querySelector('strong').textContent=annual.terms[word][j].toFixed(2);
      });
    }
    function choose(y){
      year=Math.min(last,Math.max(start,y));
      window.cvPick?.({year}); updateYear();
    }
    scene().innerHTML='<section class="pane cvw-panel"><div class="cvw-head"><h2>每千篇论文中，有多少篇提到它？</h2>'+termsSwitch()+'</div>'+
      '<div class="cvw-burst-summary cvw-annual-summary" aria-live="polite"></div>'+
      '<div class="cvw-year-grid"><div><div class="cvw-figure"></div><label class="cvw-scrub"><span>2013</span><input aria-label="所选年份" class="cvw-slider" type="range" min="2013" max="2025" step="1"><span>2025</span></label></div>'+
      '<div class="cvw-keys"><div><b class="cvw-year"></b><span>篇 / 千篇</span></div>'+
      names.map(name=>'<button type="button" data-cvw-key="'+name+'" style="--cvw-tone:'+seriesColors[name]+'"><i></i><span>'+name+'</span><strong></strong></button>').join('')+'</div></div>'+
      '<p class="mini cvw-note">拖动时间轴或点选年份对比六个词，点击词名突出趋势。统计采用子串匹配，早期 diffusion 包含经典扩散方法。突现分析另用自动抽取的术语。2025 年可能收录不全。</p></section>';
    drawSeries();updateYear();bindTermsSwitch();
    $('.cvw-slider').oninput=e=>choose(+e.target.value);
    $('.cvw-figure').onclick=e=>{
      const r=$('.cvw-figure svg').getBoundingClientRect();
      choose(start+Math.round(((e.clientX-r.left)*700/r.width-46)*12/628));
    };
    scene().querySelectorAll('[data-cvw-key]').forEach(b=>b.onclick=()=>{
      state.series=b.dataset.cvwKey;
      drawSeries(); updateYear();
    });
  }

  function cvTerms() {
    if(state.annual) return annualChart();
    const order = bursts.map((_, k) => k);
    if (state.byValue) order.sort((a,b) => bursts[b][3] - bursts[a][3]);
    const labels = state.byValue ? axis(['0', '1×', '2×', '3×'], 3)
      : axis(Array.from({length:13}, (_, i) => 2013 + i), 13, .5);
    const rows = order.map(k => {
      const [label,start,end,value] = bursts[k];
      const left = state.byValue ? 0 : (start - 2013) / 13;
      const width = state.byValue ? value / 3 : (end - start + 1) / 13;
      return '<button type="button" class="cvw-burst-row" data-cvw-burst="' + k + '" style="--cvw-tone:' + colorOfBurst(start) + '">' +
        '<b>' + label + '</b><span class="cvw-lane" aria-hidden="true"><i style="left:' + (left * 100) + '%;width:' + (width * 100) + '%"></i></span>' +
        '<span>' + start + '–' + end + '</span><strong>' + value.toFixed(2) + '×</strong></button>';
    });
    scene().innerHTML = '<section class="pane cvw-panel">' +
      '<div class="cvw-head"><h2>技术热词何时集中出现？</h2>' + termsSwitch() + '</div>' +
      '<div class="cvw-burst-summary" aria-live="polite"></div>' +
      '<div class="cvw-intervals' + (state.byValue ? ' cvw-byvalue' : '') + '">' +
      '<div class="cvw-burst-row cvw-columns"><span>术语</span>' + labels + '<span>突现期</span><span>相对强度</span></div>' +
      rows.join('') + '</div>' +
      '<p class="mini cvw-note">点击术语查看解读。颜色区分突现起始时期，条长表示' + (state.byValue ? '相对自身基线的倍数' : '持续年数') + '。术语由标题与摘要自动抽取，采用 Kleinberg 两状态模型和 3 年平滑。2025 年可能收录不全。</p></section>';
    intervalNote();
    bindTermsSwitch();
    scene().querySelectorAll('[data-cvw-burst]').forEach(b => {
      b.onclick = () => {state.selected = +b.dataset.cvwBurst; window.cvPick?.({year:bursts[state.selected][2]}); intervalNote()};
    });
  }

  function driftNote() {
    const set = state.topic ? topics : contexts;
    const idx = state.focus[+state.topic];
    const [label,d,explanation] = set[idx];
    const [other,base] = set[idx ? 0 : 1];
    const panel = $('.cvw-drift-note');
    const detail = explanation || (state.topic
      ? '同一主题的论文内容、用词与作者构成都可能改变语义中心的位置。'
      : '包含同一术语的论文可能分属不同研究方向，语境的变化也会受到论文构成影响。');
    panel.innerHTML = '<span class="cvw-period">' + (state.topic ? '各主题首末两个三年期' : '2013–2018 与 2021–2025') + '</span>' +
      '<h3>' + label + '</h3><strong>' + d.toFixed(3) + '</strong>' +
      '<p>约为 <b>' + other + '</b> 漂移距离的 <b>' + (d / base).toFixed(2) + '</b> 倍。</p>' +
      '<p class="cvw-detail">' + detail + '</p>';
    scene().querySelectorAll('[data-cvw-drift]').forEach(b => {
      b.setAttribute('aria-pressed', String(+b.dataset.cvwDrift === idx));
    });
  }
  function cvDrift() {
    const set = state.topic ? topics : contexts;
    const list = state.topic && state.expanded ? set : set.slice(0,6);
    const rows = list.map(([label, value], i) =>
      '<button type="button" data-cvw-drift="' + i + '" class="cvw-drift-row">' +
      '<span>' + label + '</span><span class="cvw-lane" aria-hidden="true"><i style="width:' + (value * 500) + '%"></i></span>' +
      '<b>' + value.toFixed(3) + '</b></button>').join('');
    const how = state.topic
      ? '比较各主题首末两个三年期的论文语义中心。每期至少 50 篇，两期相隔至少 4 年。'
      : '比较两个时期使用同一术语的论文语境。每个时期至少 30 篇。';
    const expand = state.topic ? '<button type="button" class="link cvw-more" aria-expanded="' + state.expanded + '">' +
      (state.expanded ? '收起至前 6 个主题' : '查看全部 18 个入选主题') + '</button>' : '';
    scene().innerHTML = '<section class="pane cvw-panel cvw-drift">' +
      '<div class="cvw-head"><h2>' + (state.topic ? '哪些主题的研究内容变化更大？' : '同一个词，语境变了多少？') + '</h2>' +
      switchBar(['术语语境','研究主题'], +state.topic) + '</div>' +
      '<div class="cvw-split"><div><div class="cvw-drift-row cvw-columns"><span>' + (state.topic ? '主题' : '术语') + '</span>' +
      axis(['0','.05','.10','.15','.20'],4) + '<span>距离</span></div>' + rows + expand + '</div>' +
      '<aside class="cvw-drift-note" aria-live="polite"></aside></div>' +
      '<p class="mini cvw-note">点击名称查看对照。' + how + ' 余弦距离越大，语义差异越大。两种分析的时间窗口不同，数值仅在同一视图内比较。</p></section>';
    bindSwitch(k => {state.topic = !!k; cvDrift()});
    driftNote();
    scene().querySelectorAll('[data-cvw-drift]').forEach(b => {
      b.onclick = () => {state.focus[+state.topic] = +b.dataset.cvwDrift; driftNote()};
    });
    if (expand) $('.cvw-more').onclick = () => {
      state.expanded = !state.expanded;
      if (!state.expanded && state.focus[1] >= 6) state.focus[1] = 0;
      cvDrift();
      $('.cvw-more').focus({preventScroll:true});
      if (!state.expanded) $('.cvw-panel').scrollIntoView({block:'nearest'});
    };
  }

  Object.assign(window, {cvTerms,cvDrift});
})();
