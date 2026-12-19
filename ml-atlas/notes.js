// Evidence is derived from the same conference snapshots used by the views.
(() => {
  'use strict';
  const views = (window.ML ||= {}).views ||= {};
  const percent = (n, d) => d ? (100 * n / d).toFixed(2) + '%' : '—';
  const reset = (lo, hi, topic = null) => ({lo, hi, topic, author:null, q:''});
  const palette = {icml:'#5bedc3', iclr:'#ff9ac6', neurips:'#82ceff'};
  function evidence(M) {
    const {D, compare, color, f} = M;
    function topic(year, id, label, key = D.key) {
      const venue = compare.find(v => v.key === key);
      const [,total,counts] = venue.rows.find(r => r[0] === year);
      return {label:label || year, n:counts[id], total, hue:label === venue.name ? palette[key] : color(id)};
    }
    function cohorts(labels, classify, matches) {
      const hues = D.key === 'iclr' ? ['#8abaff','#ffbe83','#ff97c7'] : ['#8abaff','#68e1cd','#d5a6ff'];
      const values = labels.map((label,i) => ({label,n:0,total:0,hue:hues[i]}));
      D.papers.forEach((p,i) => {
        const row = values[classify(p,i)];
        if (!row) return;
        row.total++;
        if (matches(p)) row.n++;
      });
      return values;
    }
    function largeTeams(years) {
      return cohorts(years, p => p[2].length ? years.indexOf(p[0]) : -1, p => p[2].length >= 6)
        .map(r => ({...r, hue:'#ffc282'}));
    }
    function change(id, phrase, detail) {
      const rows = [topic(2024,id),topic(2025,id)];
      return {tag:'年度变化', title:phrase, detail, rows, page:'trend', params:reset(2024,2025,id),
        target:'主题演化', instruction:'切换篇数与占比，逐年核对分母。'};
    }
    if (D.key === 'icml') {
      const sizes = largeTeams([2018,2022,2025]);
      const growth = (sizes[2].n/sizes[2].total) / (sizes[0].n/sizes[0].total);
      return [
        change(1,'强化学习篇数持平，占比下降','两年各有 182 篇题名命中强化学习。同期大会多收录了 723 篇论文，强化学习的占比下降约 1.51 个百分点。'),
        {tag:'三会对照  ·  2025', title:'隐私与联邦占比居首',
          detail:'这一年，NeurIPS 收录的相关论文比 ICML 多 45 篇。按各会论文总数折算后，ICML 的占比在三会中最高。',
          rows:compare.map(v => topic(2025,6,v.name,v.key)).sort((a,b) => b.n/b.total-a.n/a.total),
          page:'compare', params:reset(2025,2025,6), target:'三会对照', instruction:'切换篇数与占比，比较三会排序。'},
        {tag:'合作规模', title:'六人及以上署名占比增至三倍多',
          detail:'2018 年约每八篇有一篇由至少六人署名。到 2025 年，这类论文占比接近四成，达到 2018 年的 '+growth.toFixed(2)+' 倍。',
          rows:sizes, page:'scale', params:reset(2018,2025), target:'合作规模', instruction:'保持「6 人及以上」高亮，点选各年色块。'}
      ];
    }
    if (D.key === 'iclr') {
      const sizes = largeTeams([2023,2024,2025]);
      const extra = sizes[2].n - sizes[1].n, increase = sizes[2].total - sizes[1].total;
      const types = cohorts(['海报','亮点展示','口头报告'], (_,i) => 'pso'.indexOf(D.presentations[i]), p => p[4] & 1);
      return [
        {tag:'主题交替', title:'扩散模型题名数反超生成对抗网络',
          detail:'2022 年扩散模型比生成对抗网络少 4 篇。次年两者走势相反，前者增至 53 篇，后者降至 8 篇。',
          rows:[2022,2023].flatMap(y => [topic(y,2,y+' · 扩散'),topic(y,14,y+' · 生成对抗')]),
          page:'trend', params:reset(2022,2023,2), target:'主题演化', instruction:'对照选「生成对抗网络」，查看篇数。'},
        {tag:'合作规模', title:'六人及以上论文贡献过半增量',
          detail:'2024 到 2025 年，收录总数增加 '+f(increase)+' 篇。其中至少六人署名的论文增加 '+f(extra)+' 篇，占净增量的 '+percent(extra,increase)+'。',
          rows:sizes, page:'scale', params:reset(2023,2025), target:'合作规模', instruction:'保持「6 人及以上」高亮，比较末两年篇数。'},
        {tag:'展示类型  ·  2025', title:'口头报告中约四分之一涉及语言模型',
          detail:'海报中有 609 篇题名命中语言模型，口头报告仅 54 篇。以各组论文为分母，口头报告的命中率却最高。',
          rows:types, page:'tracks', params:reset(2025,2025,0), target:'展示类型', instruction:'选择「语言模型」，比较各组占比。'}
      ];
    }
    const tracks = cohorts(['主会','数据集与基准','立场论文'], p => {
      if (p[0] !== 2025) return -1;
      return ['Conference','Datasets_and_Benchmarks_Track','Position_Paper_Track']
        .findIndex(t => p[3].endsWith('-Paper-'+t+'.pdf'));
    }, p => p[4] & (1<<2));
    return [
      change(23,'评测与基准多了 8 篇，占比却下降','题名命中数从 432 篇增至 440 篇。同期各赛道合计多收录了 1,329 篇论文，这组题名占比下降约 2.06 个百分点。'),
      {tag:'长期变化', title:'神经科学和视觉的相对规模翻转',
        detail:'1987 年，神经科学的题名命中数是视觉与影像的 7 倍。到 2025 年，视觉与影像的命中数超过神经科学的 11 倍。',
        rows:[1987,2025].flatMap(y => [topic(y,19,y+' · 神经科学'),topic(y,13,y+' · 视觉')]),
        page:'trend', params:reset(1987,2025,19), target:'主题演化', instruction:'对照选「视觉与影像」，核对首尾年份。'},
      {tag:'论文赛道  ·  2025', title:'扩散模型题名几乎都在主会',
        detail:'367 篇扩散模型相关论文中，364 篇来自主会。按赛道内占比看，主会的命中率也超过数据集与基准赛道的十倍。',
        rows:tracks, page:'tracks', params:reset(2025,2025,2), target:'论文赛道', instruction:'选择「扩散模型」，比较各赛道占比。'}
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

  views.method = (el,M) => {
    const {D,f} = M;
    const [,n,authors,covered] = D.annual.at(-1);
    const {bibref,phref} = window.ML_SUMMARY;
    const link = (url,label) => '<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
    const bib = link('https://github.com/fabian-sp/ml-bib/blob/'+bibref+'/bib/'+D.key+'.bib','ml-bib');
    const ph = link('https://github.com/Yupu-Wang/paper-hub/blob/'+phref+'/data/raw/iclr-2025.json','paper-hub');
    const proceedings = link('https://proceedings.iclr.cc/paper_files/paper/2025','ICLR 官方论文集');
    const code = link('https://github.com/yuan-sq/yuan-sq.github.io/blob/main/ml-atlas/build.py','查看处理脚本');
    const trackNote = D.key==='neurips' ?
      'NeurIPS 包含论文集内附加赛道。2022 年起按论文链接区分主会和数据集与基准赛道，2025 年另含立场论文。' :
      D.key==='iclr' ? '2025 年的展示类型取自书目中的 presentation 字段，其他年份不作推断。' :
      '三会对照只统计共同收录年份。NeurIPS 含论文集内附加赛道，各会收录范围有差异。';
    const section = (id,title,text) => '<section class="panel mn-method"><h3><span>'+id+'</span>'+title+'</h3>'+text+'</section>';
    el.innerHTML = '<div class="mn"><div class="mn-stats">'+
      [[D.first+'–'+D.last,D.name+' 年份范围'],[f(n),'收录论文'],[f(authors),'去重署名'],[percent(covered,n),'题名词表覆盖率']].map(([v,k]) =>
        '<div><strong>'+v+'</strong><small>'+k+'</small></div>'
      ).join('')+'</div><div class="mn-methods">'+
      section('01','收录范围与版本',
        '<p>基础书目来自 Fabian Schaipp 的 '+bib+'（CC0）。三会数据中，ICLR 2025 单独采用 '+ph+' 整理的 OpenReview 记录，收录 3,703 篇，与'+proceedings+'总数一致。</p>'+
        '<p>'+trackNote+'</p>')+
      section('02','书目清洗与署名',
        '<p>统一转义符号、空格和姓名顺序。会内按原文链接或「年份、题名、署名序列」去重，共移除 '+f(D.dedup)+' 条重复记录。</p>'+
        '<p>合著按同篇共同署名计数。姓名忽略大小写，可能合并同名者或拆开异名者。'+
        (D.missing ? '缺少署名的 '+f(D.missing)+' 篇保留在主题统计中，合作分析排除这些论文。' : '每篇均有署名。')+'</p>')+
      section('03','题名匹配与占比',
        '<p>题名转为小写，以英文字母和数字分词。将相邻的 1 至 4 个词与 '+D.topics.length+' 组词表精确匹配。每篇在同一主题仅计一次，可同时命中多个主题。</p>'+
        '<p>主题占比以所选范围的全部论文为分母。全库有 '+f(n-covered)+' 篇未命中。多义词可能误判，近义表述也可能漏计。</p>'+
        '<button class="mn-link" type="button" data-mn-topics>查阅主题词表 →</button>')+
      section('04','复现与使用说明',
        '<p>处理脚本固定了两个来源的版本。全部分析使用题名与书目字段，无需 GPU 或向量嵌入。首页图形为示意，原始题名、署名和论文链接可在论文检索页核对。</p>'+
        '<p>AI 参与代码编写、词表整理和发现撰写。词表反映题名用语，无法据此判断研究质量或因果关系。</p><div class="mn-link">'+code+'</div>')+
      '</div></div>';
    el.querySelector('[data-mn-topics]').onclick = () => M.go('topics',reset(D.first,D.last));
  };
})();
