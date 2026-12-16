// Godavari Freight · Crisp Interactive SVG & DOM Charts
window.GFCharts = (() => {
  function renderKpiSparklines(state) {
    // 1. Accuracy 3-bar mini chart
    const accEl = document.getElementById('spark-accuracy');
    if (accEl) {
      accEl.innerHTML = `
        <svg viewBox="0 0 54 38" width="54" height="38" aria-hidden="true">
          <rect x="6" y="10" width="11" height="24" rx="4" fill="rgba(15,23,42,0.28)" />
          <rect x="22" y="10" width="11" height="24" rx="4" fill="rgba(15,23,42,0.45)" />
          <rect x="38" y="6" width="11" height="28" rx="4" fill="#0f172a" />
        </svg>`;
    }

    // 2. Current truths ascending line sparkline
    const trEl = document.getElementById('spark-truths');
    if (trEl) {
      trEl.innerHTML = `
        <svg viewBox="0 0 64 38" width="64" height="38" aria-hidden="true">
          <polyline points="4,30 22,22 40,16 58,7" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="22" cy="22" r="2.6" fill="#1e293b"/>
          <circle cx="40" cy="16" r="2.6" fill="#1e293b"/>
          <circle cx="58" cy="7" r="3" fill="#0f172a"/>
        </svg>`;
    }

    // 3. Budget used circular donut ring
    const budEl = document.getElementById('spark-budget');
    if (budEl) {
      const pct = Math.max(0, Math.min(100, state.budgetPct));
      const r = 16;
      const circ = 2 * Math.PI * r;
      const dash = (pct / 100) * circ;
      budEl.innerHTML = `
        <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
          <circle cx="22" cy="22" r="${r}" fill="none" stroke="rgba(15,23,42,0.12)" stroke-width="4"/>
          <circle cx="22" cy="22" r="${r}" fill="none" stroke="#111827" stroke-width="4" stroke-linecap="round"
            stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 22 22)"/>
          <text x="22" y="25.5" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">${pct}%</text>
        </svg>`;
    }

    // 4. Stale fact rate rising bars
    const stEl = document.getElementById('spark-stale');
    if (stEl) {
      const heights = [10, 12, 14, 17, 19, 24, 29];
      const bars = heights.map((h, i) => {
        const x = 4 + i * 8.5;
        const y = 34 - h;
        const fill = i >= 5 ? 'rgba(15,23,42,0.72)' : 'rgba(15,23,42,0.22)';
        return `<rect x="${x}" y="${y}" width="5.5" height="${h}" rx="2" fill="${fill}"/>`;
      }).join('');
      stEl.innerHTML = `<svg viewBox="0 0 66 36" width="66" height="36" aria-hidden="true">${bars}</svg>`;
    }
  }

  function renderIntegrityGauge(utilityScore, deltaPct) {
    const wrap = document.getElementById('integrity-gauge-wrap');
    if (!wrap) return;

    const score = Math.max(0, Math.min(100, Math.round(utilityScore)));
    const cx = 130;
    const cy = 112;
    const r = 76;

    // Angle from -195 deg to +15 deg (210 deg sweep)
    const startDeg = -195;
    const endDeg = 15;
    const sweep = endDeg - startDeg;
    const curDeg = startDeg + (score / 100) * sweep;

    function polar(deg, rad) {
      const a = (deg * Math.PI) / 180;
      return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
    }

    const pStart = polar(startDeg, r);
    const pEnd = polar(endDeg, r);
    const pCur = polar(curDeg, r);

    // Tick marks around outer ring
    let ticks = '';
    const numTicks = 28;
    for (let i = 0; i <= numTicks; i++) {
      const d = startDeg + (i / numTicks) * sweep;
      const inner = polar(d, r + 11);
      const outer = polar(d, r + (i % 4 === 0 ? 19 : 15));
      ticks += `<line x1="${inner.x.toFixed(1)}" y1="${inner.y.toFixed(1)}" x2="${outer.x.toFixed(1)}" y2="${outer.y.toFixed(1)}" stroke="rgba(255,255,255,0.45)" stroke-width="${i % 4 === 0 ? 1.5 : 1}"/>`;
    }

    const largeArcBg = sweep > 180 ? 1 : 0;
    const activeSweep = (score / 100) * sweep;
    const largeArcFg = activeSweep > 180 ? 1 : 0;

    wrap.innerHTML = `
      <svg viewBox="0 0 260 155" width="250" height="150" role="img" aria-label="Memory integrity utility ${score} of 100">
        <defs>
          <linearGradient id="gaugeGrad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="#2dd4bf"/>
            <stop offset="55%" stop-color="#86efac"/>
            <stop offset="100%" stop-color="#fde047"/>
          </linearGradient>
        </defs>
        ${ticks}
        <path d="M ${pStart.x.toFixed(1)} ${pStart.y.toFixed(1)} A ${r} ${r} 0 ${largeArcBg} 1 ${pEnd.x.toFixed(1)} ${pEnd.y.toFixed(1)}"
          fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="14" stroke-linecap="round"/>
        ${score > 0 ? `<path d="M ${pStart.x.toFixed(1)} ${pStart.y.toFixed(1)} A ${r} ${r} 0 ${largeArcFg} 1 ${pCur.x.toFixed(1)} ${pCur.y.toFixed(1)}"
          fill="none" stroke="url(#gaugeGrad)" stroke-width="14" stroke-linecap="round"/>` : ''}
        <circle cx="${pCur.x.toFixed(1)}" cy="${pCur.y.toFixed(1)}" r="7.5" fill="#1d5b79" stroke="#ffffff" stroke-width="3.5"/>
        <text x="${cx - 16}" y="${cy - 4}" text-anchor="middle" font-size="30" font-weight="700" fill="#ffffff">${score}</text>
        <rect x="${cx + 12}" y="${cy - 24}" width="48" height="20" rx="10" fill="rgba(167,228,197,0.22)"/>
        <text x="${cx + 36}" y="${cy - 10.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#a7f3d0">+${deltaPct.toFixed(1)}%</text>
        <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="11.5" fill="rgba(241,245,249,0.75)">of 100 utility</text>
      </svg>`;
  }

  function renderHourlyStreamChart(series, mode, selectedHour, onSelectHour) {
    const wrap = document.getElementById('hourly-stream-chart');
    if (!wrap) return;

    const isAcc = mode === 'accuracy';
    const values = series.map(d => (isAcc ? d.accuracy : mode === 'events' ? d.events : d.updates));
    const maxRaw = isAcc ? 100 : Math.max(16, Math.ceil(Math.max(...values, 4) / 4) * 4);
    const avgVal = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

    const W = 680;
    const H = 230;
    const padL = 34;
    const padR = 52;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const yTicks = isAcc ? [0, 25, 50, 75, 100] : [0, maxRaw * 0.25, maxRaw * 0.5, maxRaw * 0.75, maxRaw];

    const gridSvg = yTicks.map(t => {
      const y = padT + plotH - (t / maxRaw) * plotH;
      const lbl = isAcc ? `${Math.round(t)}%` : Math.round(t);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="3 3" stroke-width="1"/>
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#64748b">${lbl}</text>`;
    }).join('');

    const avgY = padT + plotH - (avgVal / maxRaw) * plotH;
    const avgLineSvg = `
      <line x1="${padL}" y1="${avgY.toFixed(1)}" x2="${W - padR}" y2="${avgY.toFixed(1)}" stroke="#e5735c" stroke-dasharray="4 4" stroke-width="1.3"/>
      <rect x="${W - padR + 4}" y="${(avgY - 10).toFixed(1)}" width="46" height="19" rx="9.5" fill="#dcebf6"/>
      <text x="${W - padR + 27}" y="${(avgY + 3).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" fill="#1d5b79">avg ${isAcc ? `${Math.round(avgVal)}%` : avgVal.toFixed(1)}</text>`;

    const barGap = plotW / series.length;
    const barW = Math.min(24, barGap * 0.44);

    let activeBarInfo = null;
    const barsSvg = series.map((d, idx) => {
      const val = values[idx];
      const h = Math.max(val > 0 ? 6 : 0, (val / maxRaw) * plotH);
      const cx = padL + idx * barGap + barGap / 2;
      const x = cx - barW / 2;
      const y = padT + plotH - h;
      const isSelected = d.hour === selectedHour;
      if (isSelected) activeBarInfo = { d, val, cx, y };

      return `
        <g class="stream-bar-g" data-hour="${d.hour}" style="cursor:pointer;">
          <rect x="${(cx - barGap / 2).toFixed(1)}" y="${padT}" width="${barGap.toFixed(1)}" height="${plotH + 22}" fill="transparent"/>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="10"
            fill="${isSelected ? '#1d5b79' : 'url(#diagHatch)'}" stroke="${isSelected ? '#1d5b79' : '#c5dced'}" stroke-width="1"/>
          <text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" font-weight="${isSelected ? '700' : '500'}" fill="${isSelected ? '#0f172a' : '#64748b'}">${d.hour}</text>
        </g>`;
    }).join('');

    let tooltipSvg = '';
    if (activeBarInfo) {
      const { d, val, cx, y } = activeBarInfo;
      const boxW = 124;
      const boxH = 58;
      const bx = Math.max(padL, Math.min(W - padR - boxW, cx - boxW / 2));
      const by = Math.max(4, y - boxH - 8);
      const metricLbl = isAcc ? 'Accuracy' : mode === 'events' ? 'Events' : 'Updates';
      const metricVal = isAcc ? `${val}%` : val;
      tooltipSvg = `
        <g pointer-events="none">
          <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${boxW}" height="${boxH}" rx="10" fill="#111827" opacity="0.96"/>
          <text x="${(bx + 12).toFixed(1)}" y="${(by + 18).toFixed(1)}" font-size="11" font-weight="700" fill="#ffffff">${d.hour} window</text>
          <text x="${(bx + 12).toFixed(1)}" y="${(by + 35).toFixed(1)}" font-size="10.5" fill="#cbd5e1">${metricLbl}</text>
          <text x="${(bx + boxW - 12).toFixed(1)}" y="${(by + 35).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="700" fill="#ffffff">${metricVal}</text>
          <text x="${(bx + 12).toFixed(1)}" y="${(by + 50).toFixed(1)}" font-size="10.5" fill="#cbd5e1">Superseded</text>
          <text x="${(bx + boxW - 12).toFixed(1)}" y="${(by + 50).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="700" fill="#ffffff">${d.superseded}</text>
        </g>`;
    }

    wrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="none">
        <defs>
          <pattern id="diagHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#edf4fa"/>
            <line x1="0" y1="0" x2="0" y2="6" stroke="#b9d6ec" stroke-width="2.2"/>
          </pattern>
        </defs>
        ${gridSvg}
        ${avgLineSvg}
        ${barsSvg}
        ${tooltipSvg}
      </svg>`;

    wrap.querySelectorAll('.stream-bar-g').forEach(g => {
      g.addEventListener('mouseenter', () => onSelectHour(g.dataset.hour));
      g.addEventListener('click', () => onSelectHour(g.dataset.hour));
    });
  }

  function renderHubHeatmap(matrix) {
    const wrap = document.getElementById('hub-heatmap-wrap');
    if (!wrap) return;

    const hours = GFData.HOURS;
    const hubs = ['WH-HYD', 'WH-VJA', 'WH-VSK', 'WH-BLR'];

    function lvlClass(count) {
      if (count <= 0) return 's0';
      if (count <= 2) return 's1';
      if (count <= 4) return 's2';
      if (count <= 6) return 's3';
      return 's4';
    }

    let html = `<div class="hm-row hm-head"><span></span>${hours.map(h => `<span class="hm-hour-lbl">${h}</span>`).join('')}</div>`;
    for (const hub of hubs) {
      const cells = hours.map(h => {
        const count = (matrix[hub] && matrix[hub][h]) || 0;
        return `<div class="hm-cell ${lvlClass(count)}" title="${hub} @ ${h}: ${count} events"></div>`;
      }).join('');
      html += `<div class="hm-row"><span class="hm-hub-lbl">${hub}</span>${cells}</div>`;
    }
    wrap.innerHTML = html;
  }

  function renderMemorySplitDonut(counts) {
    const totalEl = document.getElementById('split-total-num');
    const legEl = document.getElementById('split-legend-list');
    const donutEl = document.getElementById('memory-split-donut');
    if (!totalEl || !legEl || !donutEl) return;

    const total = Math.max(1, counts.totalProcessed);
    totalEl.textContent = counts.totalProcessed;

    const items = [
      { label: 'Active truths', val: counts.active, color: '#1d5b79' },
      { label: 'Superseded', val: counts.retired, color: '#86bee3' },
      { label: 'Cancelled', val: counts.cancelled, color: '#e36f4d' },
      { label: 'Conflicts', val: counts.conflicts, color: '#d89b38' }
    ];

    legEl.innerHTML = items.map(it => `
      <div class="split-leg-row">
        <span class="split-leg-left"><i class="split-dot" style="background:${it.color}"></i>${it.label}</span>
        <span class="split-leg-val">${it.val}</span>
      </div>`).join('');

    const r = 56;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const gap = 3.2;

    const segs = items.map(it => {
      if (it.val <= 0) return '';
      const segLen = Math.max(2, (it.val / total) * circ - gap);
      const dashArray = `${segLen.toFixed(2)} ${(circ - segLen).toFixed(2)}`;
      const el = `<circle cx="78" cy="78" r="${r}" fill="none" stroke="${it.color}" stroke-width="19"
        stroke-dasharray="${dashArray}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 78 78)">
        <title>${it.label}: ${it.val} (${Math.round((it.val / total) * 100)}%)</title>
      </circle>`;
      offset += (it.val / total) * circ;
      return el;
    }).join('');

    const activePct = Math.round((counts.active / total) * 100);
    donutEl.innerHTML = `
      <svg viewBox="0 0 156 156" width="156" height="156" role="img" aria-label="Memory split ${activePct}% active">
        ${segs}
        <text x="78" y="75" text-anchor="middle" font-size="21" font-weight="700" fill="currentColor">${activePct}%</text>
        <text x="78" y="92" text-anchor="middle" font-size="11.5" fill="#64748b">Active</text>
      </svg>`;
  }

  function renderBenchmarksCharts(benchResult) {
    const stageEl = document.getElementById('bench-stage-chart');
    if (stageEl) {
      const stages = benchResult.stages;
      const W = 560;
      const H = 225;
      const padL = 38;
      const padR = 16;
      const padT = 22;
      const padB = 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const grid = [0, 25, 50, 75, 100].map(pct => {
        const y = padT + plotH - (pct / 100) * plotH;
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
          <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#64748b">${pct}%</text>`;
      }).join('');

      const grpW = plotW / stages.length;
      const barW = 24;
      const gap = 8;

      const groups = stages.map((st, idx) => {
        const cx = padL + idx * grpW + grpW / 2;
        const bars = [
          { val: st.sm, color: '#1e9e75', dx: -(barW + gap) },
          { val: st.fh, color: '#e3724d', dx: 0 },
          { val: st.sw, color: '#d69e2e', dx: barW + gap }
        ].map(b => {
          const h = Math.max(b.val > 0 ? 12 : 2, (b.val / 100) * plotH);
          const x = cx + b.dx - barW / 2;
          const y = padT + plotH - h;
          return `
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="7" fill="${b.color}"/>
            <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" fill="#475569">${b.val}%</text>`;
        }).join('');

        return `${bars}<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="600" fill="#475569">${st.label}</text>`;
      }).join('');

      stageEl.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%">${grid}${groups}</svg>`;
    }

    const barsEl = document.getElementById('bench-bars-chart');
    if (barsEl) {
      const s = benchResult.summary;
      barsEl.innerHTML = `
        <div>
          <div class="bar-group-title">Superseded Fact Usage (%)</div>
          <div class="hbar-row">
            <span>ShiftMate</span>
            <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(1.5, s.smStale)}%;background:#1e9e75;"></div></div>
            <span class="hbar-val">${s.smStale}%</span>
          </div>
          <div class="hbar-row">
            <span>Full History</span>
            <div class="hbar-track"><div class="hbar-fill" style="width:${s.fhStale}%;background:#e3724d;"></div></div>
            <span class="hbar-val">${s.fhStale}%</span>
          </div>
          <div class="hbar-row">
            <span>Sliding Window</span>
            <div class="hbar-track"><div class="hbar-fill" style="width:${s.swStale}%;background:#d69e2e;"></div></div>
            <span class="hbar-val">${s.swStale}%</span>
          </div>
        </div>
        <div>
          <div class="bar-group-title">Avg Working Tokens (6,000 cap)</div>
          <div class="hbar-row">
            <span>ShiftMate</span>
            <div class="hbar-track"><div class="hbar-fill" style="width:${Math.round((s.smTokens / 6000) * 100)}%;background:#1d5b79;"></div></div>
            <span class="hbar-val">${Math.round(s.smTokens)} tok</span>
          </div>
          <div class="hbar-row">
            <span>Full History</span>
            <div class="hbar-track"><div class="hbar-fill" style="width:${Math.round((s.fhTokens / 6000) * 100)}%;background:#1d5b79;"></div></div>
            <span class="hbar-val">${Math.round(s.fhTokens)} tok</span>
          </div>
          <div class="hbar-row">
            <span>Sliding Window</span>
            <div class="hbar-track"><div class="hbar-fill" style="width:${Math.round((s.swTokens / 6000) * 100)}%;background:#1d5b79;"></div></div>
            <span class="hbar-val">${Math.round(s.swTokens)} tok</span>
          </div>
        </div>`;
    }
  }

  return {
    renderKpiSparklines,
    renderIntegrityGauge,
    renderHourlyStreamChart,
    renderHubHeatmap,
    renderMemorySplitDonut,
    renderBenchmarksCharts
  };
})();
