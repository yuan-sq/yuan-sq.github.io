;(() => {
  'use strict';
  const fmt = n => n.toLocaleString('en-US');
  const distance = n => n == null ? '—' : n.toFixed(5);
  const percent = ratio => (ratio > 0 ? '+' : ratio < 0 ? '−' : '') + Math.abs(100 * ratio).toFixed(1) + '%';
  const delta = (a, i) => i ? '同比 ' + percent(a[i] / a[i - 1] - 1) : '起始年';
  const mint = '#60e7dd', violet = '#b19cff', rose = '#ffb285', blue = '#86b6ff';

  window.cvTrajectory = function cvTrajectory() {
    const { emb, annual } = window.CV;
    const years = emb.years;
    const dist = emb.distance_from_2013;
    // Interval i−1 → i is always shown at its end year. A missing first interval
    // is distinct from the distance of 2013 from itself, which is exactly zero.
    const full = [null, ...emb.annual_centroid_cosine_drift];
    const cvpr = [null, ...emb.cvpr_only_annual_drift];
    const n = years.length;
    const papers = years.map(y => annual.papers[annual.years.indexOf(y)]);
    const authors = years.map(y => annual.authors[annual.years.indexOf(y)]);
    const peak = a => a.indexOf(Math.max(...a.slice(1)));
    const largest = peak(full), largestCVPR = peak(cvpr);
    const divergence = peak(full.map((v, i) => i ? Math.abs(v - cvpr[i]) : null));
    let selected = years.indexOf(Number(window.CV.year));
    if (selected < 0) selected = n - 1;
    let visible = selected;
    let metric = 0;
    const scene = document.getElementById('scene');
    scene.innerHTML = `
      <div class="cvj">
        <div class="cvj-layout">
          <section class="pane cvj-main">
            <div class="cvj-title"><h2>摘要语义的年度变化</h2><span>悬停对照 · 点击选年</span></div>
            <div class="cvj-chart">
              <div class="cvj-band cvj-a"><h3>距 2013 年的语义距离</h3><span class="cvj-trace"><i></i>全部会议</span></div>
              <div class="cvj-band cvj-b"><h3>相邻年份的漂移</h3><span class="cvj-trace"><i></i>全部会议</span><span class="cvj-trace cvj-cvpr"><i></i>仅 CVPR</span></div>
              <div class="cvj-band cvj-c">
                <div class="switch cvj-mode"><button type="button" class="active" aria-pressed="true">论文篇数</button><button type="button" aria-pressed="false">篇均作者</button></div>
                <span class="cvj-unit"></span>
              </div>
              <svg class="chart" aria-hidden="true"></svg>
              <div class="cvj-picks">${years.map((y, i) => `<button type="button" aria-label="${y} 年，距 2013 年 ${distance(dist[i])}，${papers[i]} 篇论文，篇均 ${authors[i].toFixed(2)} 人"></button>`).join('')}</div>
            </div>
          </section>
          <aside class="pane cvj-side">
            <div class="cvj-title">
              <h2 class="cvj-year"></h2>
              <div class="cvj-nav"><button type="button" aria-label="上一年">‹</button><button type="button" aria-label="下一年">›</button></div>
            </div>
            <div class="cvj-stats" aria-live="polite"></div>
            <div class="cvj-prompt">
              <div><button type="button" data-jump="${largest}">漂移峰值</button><button type="button" data-jump="${divergence}">最大差距</button></div>
              <p></p>
            </div>
            <button type="button" class="link cvj-next">用摘要预测发表年份 →</button>
          </aside>
        </div>
        <p class="cvj-note">把每篇摘要的向量归一化，按年取平均，再归一化，得到每年的语义重心。两点的距离等于 1 减去余弦相似度。第一幅图始终与 2013 年比较，第二幅图只与上一年比较。仅看 CVPR 可以减少会议构成的影响。数值变大表示摘要内容或写法发生变化，不能据此衡量研究质量。</p>
      </div>`;
    const root = scene.querySelector('.cvj');
    const $ = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)];
    const svg = $('.cvj-chart svg'), chart = $('.cvj-chart');
    const cells = all('.cvj-picks button'), nav = all('.cvj-nav button'), modes = all('.cvj-mode button');
    const jumps = all('.cvj-prompt button');
    let x, yDist, yDrift;

    function plot() {
      const W = chart.clientWidth, H = chart.clientHeight;
      if (!W || !H) return;
      const l = W > 450 ? 46 : 36, r = W - 2, step = (r - l) / n;
      const y1 = H * .355, y2 = H * .685, y3 = H - 34;
      const heights = [y1 - 38, y2 - H * .37 - 36, y3 - H * .705 - 45];
      const bars = metric ? authors : papers;
      const barMax = metric ? 7 : 6000;
      x = i => l + (i + .5) * step;
      yDist = v => y1 - v / .13 * heights[0];
      yDrift = v => y2 - v / .006 * heights[1];
      const yCount = v => y3 - v / barMax * heights[2];
      const line = (series, scale, offset) => series.slice(offset).map((v, i) =>
        (i ? 'L' : 'M') + x(i + offset) + ',' + scale(v)).join(' ');
      const rules = (ticks, scale, format) => ticks.map(v => `
        <path d="M${l},${scale(v)}H${r}" stroke="#b8ceff20" stroke-dasharray="${v ? '3 4' : 'none'}"/>
        <text x="${l - 6}" y="${scale(v) + 3.6}" text-anchor="end" fill="#a5b5ce">${format(v)}</text>
      `).join('');
      const series = (values, scale, off, color, dashed = false) => `
        <path d="${line(values, scale, off)}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${dashed ? 'stroke-dasharray="5 4"' : ''}/>
        ${values.slice(off).map((v, j) => dashed
          ? `<path d="M${x(j + off)},${scale(v)-3.9}l3.9,3.9 -3.9,3.9 -3.9,-3.9Z" fill="#111a2f" stroke="${color}" stroke-width="1.6"/>`
          : `<circle cx="${x(j + off)}" cy="${scale(v)}" r="3.7" fill="${color}" stroke="#141c32" stroke-width="1.5"/>`
        ).join('')}`;
      const topPath = line(dist, yDist, 0);
      const width = Math.min(31, step * .58);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      $('.cvj-picks').style.left = l + 'px';
      $('.cvj-unit').textContent = metric ? '人 / 篇' : '篇';
      svg.innerHTML = `
        <defs>
          <linearGradient id="cvj-sea" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="${mint}" stop-opacity=".30"/><stop offset="1" stop-color="${mint}" stop-opacity=".025"/>
          </linearGradient>
          <linearGradient id="cvj-column" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="${blue}" stop-opacity=".87"/><stop offset="1" stop-color="${blue}" stop-opacity=".3"/>
          </linearGradient>
        </defs>
        ${rules([0,.06,.12], yDist, v => v.toFixed(2))}
        ${rules([0,.003,.006], yDrift, v => v.toFixed(3))}
        ${rules(metric ? [0, 3, 6] : [0,3000,6000], yCount, fmt)}
        <g class="cvj-shade"></g>
        <path d="${topPath}L${x(n-1)},${y1}H${x(0)}Z" fill="url(#cvj-sea)"/>
        ${series(dist, yDist, 0, mint)}
        ${series(cvpr, yDrift, 1, rose, true)}
        ${series(full, yDrift, 1, violet)}
        ${bars.map((v,i) => `<rect class="cvj-bar" x="${x(i) - width/2}" y="${yCount(v)}" rx="${Math.min((y3-yCount(v))/2, 3)}" width="${width}" height="${y3-yCount(v)}" fill="url(#cvj-column)"/>`).join('')}
        ${years.map((yr,i) => `<text class="cvj-tick" text-anchor="middle" x="${x(i)}" y="${H-10}">${step < 25 ? '’' + String(yr).slice(2) : yr}</text>`).join('')}
        <g class="cvj-halo"></g>`;
      highlight(visible);
    }

    function highlight(i) {
      if (!$('.cvj-shade')) return;
      const H = chart.clientHeight, step = x(1)-x(0), cx = x(i);
      const segments = [[32, H * .355], [H * .37 + 30, H * .685], [H * .705 + 40, H - 32]];
      $('.cvj-shade').innerHTML = segments.map(([t,b]) => `
        <rect x="${cx-step/2}" y="${t}" width="${step}" height="${b-t}" rx="4" fill="#adceff0d"/>
        <path d="M${cx},${t}V${b}" stroke="#bcd5ff56" stroke-width="1" stroke-dasharray="2 3"/>`).join('');
      const ring = (cy, c) => `<circle cx="${cx}" cy="${cy}" r="9" fill="${c}" opacity=".14"/><circle cx="${cx}" cy="${cy}" r="5.3" fill="${c}" stroke="#eefaff" stroke-width="1.4"/>`;
      $('.cvj-halo').innerHTML = ring(yDist(dist[i]), mint) + (i ?
        ring(yDrift(cvpr[i]), rose) + ring(yDrift(full[i]), violet) : '');
      all('.cvj-bar').forEach((b, j) => b.setAttribute('fill', i === j ? '#b8d6ff' : 'url(#cvj-column)'));
      all('.cvj-tick').forEach((label, j) => {
        const skip = step < 34 && (j % 2 || i % 2 && Math.abs(i-j) === 1);
        label.setAttribute('fill', j === i ? '#fff' : skip ? 'transparent' : '#a7b7d1');
        label.setAttribute('font-weight', j === i ? '650' : '400');
      });
    }

    function detail(i) {
      visible = i;
      $('.cvj-year').textContent = years[i] + ' 年';
      $('.cvj-stats').innerHTML = `
        <div class="cvj-number"><span>相对 2013 年的距离</span><strong>${distance(dist[i])}</strong></div>
        <div class="cvj-pair">
          <div><span>论文篇数</span><b>${fmt(papers[i])}</b><small>${delta(papers, i)}</small></div>
          <div><span>篇均作者</span><b>${authors[i].toFixed(2)} 人</b><small>${delta(authors, i)}</small></div>
        </div>
        <div class="cvj-readout">
          <span>${i ? years[i-1] + ' → ' + years[i] + ' 的语义漂移' : '起始年份，无上年对照'}</span>
          <div><span class="cvj-trace"><i></i>全部会议</span><b>${distance(full[i])}</b></div>
          <div><span class="cvj-trace cvj-cvpr"><i></i>仅 CVPR</span><b>${distance(cvpr[i])}</b></div>
        </div>`;
      const note = $('.cvj-prompt p');
      if (!i) note.textContent = '2013 年是距离基准。从 2014 年开始，才可以计算相邻两年之间的漂移。';
      else if (i === largest && i === largestCVPR) note.textContent =
        `${years[i-1]} 至 ${years[i]} 年，两种口径下的语义漂移都达到全期最高值。`;
      else if (i === divergence) note.textContent =
        `这一年的两种口径相差 ${distance(Math.abs(full[i] - cvpr[i]))}，是全期最大的差距。会议构成可能影响这一判断。`;
      else if (i > 1 && full[i] < full[i-1] && dist[i] > dist[i-1]) note.textContent =
        `距 2013 年更远，但与上年相比，年度漂移缩小了 ${((1 - full[i] / full[i-1]) * 100).toFixed(1)}%。`;
      else note.textContent =
        `这一年仅看 CVPR 的漂移比全部会议${cvpr[i] > full[i] ? '高' : '低'} ${distance(Math.abs(cvpr[i]-full[i]))}。`;
      jumps.forEach(b => b.classList.toggle('cvj-hot', +b.dataset.jump === i));
      highlight(i);
    }
    function select(i) {
      if (i < 0 || i >= n) return;
      selected = i;
      window.cvPick({year: years[i]});
      cells.forEach((b,j) => b.setAttribute('aria-pressed', i === j));
      nav[0].disabled = i === 0;
      nav[1].disabled = i === n-1;
      detail(i);
    }
    cells.forEach((button, i) => {
      button.onpointerenter = ev => { if (ev.pointerType === 'mouse') detail(i); };
      button.onclick = () => select(i);
      button.onkeydown = ev => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)) return;
        ev.preventDefault();
        const at = ev.key === 'Home' ? 0 : ev.key === 'End' ? n-1 : i + (ev.key === 'ArrowRight' ? 1 : -1);
        if (cells[at]) { cells[at].focus(); select(at); }
      };
    });
    $('.cvj-picks').onpointerleave = () => { if (visible !== selected) detail(selected); };
    modes.forEach((button,i) => button.onclick = () => {
      metric = i;
      modes.forEach((b, j) => {
        b.classList.toggle('active', i === j);
        b.setAttribute('aria-pressed', i === j);
      });
      plot();
    });
    jumps.forEach(b => b.onclick = () => select(+b.dataset.jump));
    nav.forEach((b,j) => b.onclick = () => select(selected + (j ? 1 : -1)));
    $('.cvj-next').onclick = () => window.cvGo('predict');
    const watch = new ResizeObserver(plot);
    watch.observe(chart);
    plot();
    select(selected);
    return () => watch.disconnect();
  };
})();
