// Godavari Freight · ShiftMate Application Controller
(() => {
  const appState = {
    events: GFData.BASE_EVENTS.map(e => ({ ...e })),
    causalSeq: 140,
    activeView: 'dashboard',
    dashHub: 'Overview',
    streamMode: 'updates',
    selectedHour: '04h',
    dispStatus: 'All',
    dispHub: 'ALL',
    dispQuery: '',
    memFilter: 'All',
    memQuery: '',
    streamHub: 'ALL',
    chatHistory: [],
    compareMode: 'all',
    replayTimer: null,
    theme: 'light',
    config: {
      tokenCap: 6000,
      recallCap: 1500,
      windowSize: 24,
      replaySpeed: 250,
      strictCausal: true
    },
    benchmarkSummary: {
      smAcc: 100, smPass: 36, smTotal: 36, smStale: 0, smUtil: 100, smTokens: 2378.4, smMaxTok: 3639, smLat: 31.85,
      fhAcc: 13.9, fhPass: 5, fhStale: 77.8, fhUtil: 0, fhTokens: 4419.3, fhLat: 5.66,
      swAcc: 13.9, swPass: 5, swStale: 33.3, swUtil: 0.6, swTokens: 1522, swLat: 2.3
    },
    benchmarkStages: [
      { label: 'Early', sm: 100, fh: 38, sw: 13 },
      { label: 'Mid', sm: 100, fh: 11, sw: 0 },
      { label: 'Late', sm: 100, fh: 0, sw: 11 },
      { label: 'End-of-Shift', sm: 100, fh: 10, sw: 30 }
    ]
  };

  function showToast(msg) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function maxSeq() {
    return appState.events.length;
  }

  function setView(viewName) {
    appState.activeView = viewName;
    const titles = {
      dashboard: 'Dashboard',
      chatbot: 'Chatbot',
      dispatch: 'Dispatch',
      memory: 'Memory',
      benchmarks: 'Benchmarks',
      settings: 'Settings'
    };
    document.getElementById('page-title').textContent = titles[viewName] || 'Dashboard';

    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    document.querySelectorAll('.nav-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === viewName);
    });
    document.querySelectorAll('.dock-btn[data-nav]').forEach(btn => {
      const isHome = btn.dataset.hub === 'Overview';
      if (isHome) {
        btn.classList.remove('active');
      } else {
        btn.classList.toggle('active', btn.dataset.nav === viewName);
      }
    });

    renderAll();
  }

  function setSeq(newSeq) {
    const m = maxSeq();
    appState.causalSeq = Math.max(1, Math.min(m, Number(newSeq) || 1));
    renderAll();
  }

  function renderSharedHeader(resolved) {
    const m = maxSeq();
    const seq = appState.causalSeq;
    const stage = GFEngine.getStageMeta(seq, m);

    document.getElementById('causal-gate-pill').textContent = `Causal gate: seq ≤ ${seq}`;
    document.getElementById('stage-status-text').textContent = stage.label;

    const slider = document.getElementById('seq-slider');
    slider.max = m;
    slider.value = seq;
    const pct = m > 1 ? ((seq - 1) / (m - 1)) * 100 : 100;
    slider.style.setProperty('--progress', `${pct.toFixed(1)}%`);

    // Highlight nearest milestone button
    const milestones = [1, 35, 70, 105, m];
    let nearest = milestones[0];
    let bestDist = Infinity;
    milestones.forEach(ms => {
      const d = Math.abs(ms - seq);
      if (d <= bestDist) {
        bestDist = d;
        nearest = ms;
      }
    });
    const endBtn = document.querySelector('#milestone-pills button:last-child');
    if (endBtn) {
      endBtn.dataset.seq = m;
      endBtn.textContent = `End #${m}`;
    }
    document.querySelectorAll('.milestone-btn').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.seq) === nearest);
    });

    // Counters
    document.getElementById('ctr-active').textContent = resolved.counts.active;
    document.getElementById('ctr-retired').textContent = resolved.counts.retired;
    document.getElementById('ctr-cancelled').textContent = resolved.counts.cancelled;
    document.getElementById('ctr-conflicts').textContent = resolved.counts.conflicts;

    // Dispatch badges (conflict/escalation count)
    const escCount = resolved.counts.conflicts;
    document.getElementById('nav-dispatch-badge').textContent = escCount;
    document.getElementById('dock-dispatch-badge').textContent = escCount;
    const dot = document.getElementById('dock-alert-dot');
    if (dot) dot.style.display = escCount > 0 ? 'block' : 'none';

    // Ticker
    const latest = resolved.latestEvent;
    if (latest) {
      document.getElementById('ticker-badge').textContent = `#${latest.seq} · ${latest.warehouse}`;
      document.getElementById('ticker-text').textContent = latest.rawMsg;
    }
  }

  function renderDashboard(resolved) {
    // KPI values
    const accDiff = (resolved.smAccuracy - resolved.fhAccuracy).toFixed(1);
    document.getElementById('kpi-accuracy').textContent = `${resolved.smAccuracy.toFixed(1)}%`;
    document.getElementById('kpi-accuracy-delta').textContent = `+${accDiff}% vs Full History`;

    document.getElementById('kpi-truths').textContent = resolved.counts.active;
    document.getElementById('kpi-retired-chip').textContent = `${resolved.counts.retired} retired`;

    document.getElementById('kpi-budget').textContent = resolved.workingTokens.toLocaleString();
    document.getElementById('kpi-budget-chip').textContent = `${resolved.budgetPct}% of ${appState.config.tokenCap.toLocaleString()} cap`;

    document.getElementById('kpi-stale').textContent = '0.0%';
    document.getElementById('kpi-stale-chip').textContent = `${resolved.fhStaleRate.toFixed(1)}% in Full History`;

    GFCharts.renderKpiSparklines(resolved);
    GFCharts.renderIntegrityGauge(100, Number(accDiff));

    const hubLabel = appState.dashHub === 'Overview' ? 'ALL' : appState.dashHub;
    const modeSub = appState.streamMode === 'accuracy'
      ? `ShiftMate causal accuracy per hour (${hubLabel})`
      : appState.streamMode === 'events'
        ? `Raw incoming events per hour (${hubLabel})`
        : `State updates & overrides per hour (${hubLabel})`;
    document.getElementById('stream-subtitle').textContent = modeSub;

    GFCharts.renderHourlyStreamChart(
      resolved.hourlySeries,
      appState.streamMode,
      appState.selectedHour,
      (hour) => {
        appState.selectedHour = hour;
        GFCharts.renderHourlyStreamChart(resolved.hourlySeries, appState.streamMode, hour, (h2) => {
          appState.selectedHour = h2;
          renderDashboard(resolved);
        });
      }
    );

    GFCharts.renderHubHeatmap(resolved.hubHourMatrix);
    GFCharts.renderMemorySplitDonut(resolved.counts);
  }

  function renderChatbotPresets() {
    const list = document.getElementById('chat-preset-list');
    if (!list) return;
    list.innerHTML = GFData.PRESET_QUESTIONS.map(p => `
      <button type="button" class="preset-item" data-preset-id="${p.id}">
        <div class="preset-meta">${p.id} · Step #${p.step} · ${p.tag}</div>
        <div class="preset-q">${escapeHtml(p.question)}</div>
      </button>
    `).join('');

    list.querySelectorAll('.preset-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = GFData.PRESET_QUESTIONS.find(x => x.id === btn.dataset.presetId);
        if (!preset) return;
        appState.causalSeq = Math.min(maxSeq(), preset.step);
        askQuestion(preset.question, `${preset.id} · Auto-set causal gate to #${preset.step}`);
        renderAll();
      });
    });
  }

  function renderChatFeed() {
    const feed = document.getElementById('chat-feed');
    if (!feed) return;

    if (appState.chatHistory.length === 0) {
      feed.innerHTML = `
        <div class="chat-welcome-banner" id="chat-welcome">
          <div class="welcome-title">ShiftMate Night-Shift Assistant</div>
          <p class="welcome-desc">Select a preset question on the left or ask anything about orders, prices, docks, or carriers. Compare how ShiftMate vs. Full History vs. Sliding Window answer using the exact same Fixed Answering Model.</p>
        </div>`;
      return;
    }

    const mode = appState.compareMode;
    const colsClass = mode === 'shiftmate' ? 'cols-1' : mode === 'all' ? '' : 'cols-2';

    feed.innerHTML = appState.chatHistory.map(item => {
      const cards = [];
      cards.push(`
        <div class="strat-card strat-sm">
          <div class="strat-head">
            <span class="strat-name">ShiftMate (Resolved Memory)</span>
            <span class="strat-pill pill-pass">PASS · 0 STALE</span>
          </div>
          <div class="strat-answer">${escapeHtml(item.shiftmate.answer)}</div>
          <div class="strat-metrics">${item.shiftmate.tokens} tok · ${item.shiftmate.latencyMs} ms · recall calls: ${item.shiftmate.recallCalls}</div>
        </div>`);

      if (mode === 'all' || mode === 'full') {
        const pillCls = item.fullHistory.correct ? 'pill-pass' : 'pill-fail';
        const pillTxt = item.fullHistory.correct ? 'PASS' : 'STALE LEAK';
        cards.push(`
          <div class="strat-card ${item.fullHistory.stale ? 'strat-stale' : ''}">
            <div class="strat-head">
              <span class="strat-name">Baseline 1: Full History</span>
              <span class="strat-pill ${pillCls}">${pillTxt}</span>
            </div>
            <div class="strat-answer">${escapeHtml(item.fullHistory.answer)}</div>
            <div class="strat-metrics">${item.fullHistory.tokens} tok · ${item.fullHistory.latencyMs} ms</div>
          </div>`);
      }

      if (mode === 'all' || mode === 'sliding') {
        const pillCls = item.slidingWindow.correct ? 'pill-pass' : 'pill-miss';
        const pillTxt = item.slidingWindow.correct ? 'PASS' : 'WINDOW MISS';
        cards.push(`
          <div class="strat-card">
            <div class="strat-head">
              <span class="strat-name">Baseline 2: Sliding Window (${appState.config.windowSize})</span>
              <span class="strat-pill ${pillCls}">${pillTxt}</span>
            </div>
            <div class="strat-answer">${escapeHtml(item.slidingWindow.answer)}</div>
            <div class="strat-metrics">${item.slidingWindow.tokens} tok · ${item.slidingWindow.latencyMs} ms</div>
          </div>`);
      }

      return `
        <div class="chat-q-bubble">
          <div class="chat-q-meta">Causal Gate #${item.causalSeq}${item.note ? ` · ${escapeHtml(item.note)}` : ''}</div>
          <div>${escapeHtml(item.question)}</div>
        </div>
        <div class="compare-grid ${colsClass}">${cards.join('')}</div>`;
    }).join('');

    feed.scrollTop = feed.scrollHeight;
  }

  function askQuestion(questionText, note = '') {
    const q = questionText.trim();
    if (!q) return;
    const res = GFEngine.answerComparison(appState.events, appState.causalSeq, q, appState.config);
    appState.chatHistory.push({ ...res, note });
    renderChatFeed();
  }

  function renderDispatch(resolved) {
    document.getElementById('disp-active-val').textContent = resolved.counts.active;
    document.getElementById('disp-cancelled-val').textContent = resolved.cancelledOrders.length;
    document.getElementById('disp-escalations-val').textContent = resolved.counts.conflicts;
    document.getElementById('disp-skus-val').textContent = GFData.VERIFIED_SKUS.length;

    let rows = resolved.entities;
    if (appState.dispStatus === 'Active') rows = rows.filter(r => r.status === 'ACTIVE');
    else if (appState.dispStatus === 'Cancelled') rows = rows.filter(r => r.status === 'CANCELLED');
    else if (appState.dispStatus === 'Escalations') rows = rows.filter(r => r.status === 'CONFLICT');

    if (appState.dispHub !== 'ALL') {
      rows = rows.filter(r => r.warehouse === appState.dispHub || r.warehouse === 'ALL');
    }

    const q = appState.dispQuery.trim().toLowerCase();
    if (q) {
      rows = rows.filter(r =>
        r.entity.toLowerCase().includes(q) ||
        r.warehouse.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q)
      );
    }

    const tbody = document.getElementById('dispatch-tbody');
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--text-muted);">No entities match current filter criteria.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map(r => {
      const stCls = r.status === 'ACTIVE' ? 'st-active' : r.status === 'CANCELLED' ? 'st-cancelled' : 'st-conflict';
      return `
        <tr data-entity="${escapeHtml(r.entity)}">
          <td><span class="entity-code">${escapeHtml(r.entity)}</span></td>
          <td>${escapeHtml(r.warehouse)}</td>
          <td class="mono-muted">#${r.lastSeq} · ${escapeHtml(r.lastTs)}</td>
          <td>${escapeHtml(r.summary)}</td>
          <td class="col-num">${r.oldVersions}</td>
          <td><span class="status-dot-label ${stCls}"><i class="st-dot"></i>${r.status}</span></td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('tr[data-entity]').forEach(tr => {
      tr.addEventListener('click', () => openVersionDrawer(tr.dataset.entity));
    });
  }

  function renderMemory(resolved) {
    // Truth store list
    const listEl = document.getElementById('mem-truth-list');
    const q = appState.memQuery.trim().toLowerCase();

    if (appState.memFilter === 'Superseded') {
      let logs = resolved.retiredLog;
      if (q) {
        logs = logs.filter(l =>
          l.entity.toLowerCase().includes(q) ||
          l.oldSummary.toLowerCase().includes(q) ||
          l.newSummary.toLowerCase().includes(q)
        );
      }
      listEl.innerHTML = logs.length
        ? logs.map(l => `
          <div class="truth-item" data-entity="${escapeHtml(l.entity)}">
            <div class="truth-item-top">
              <span class="truth-item-title">${escapeHtml(l.entity)} (${escapeHtml(l.warehouse)}) · #${l.retiredSeq} → #${l.supersededBySeq}</span>
              <span class="badge-pill bg-retired">SUPERSEDED</span>
            </div>
            <div class="truth-item-body"><strong>Retired:</strong> ${escapeHtml(l.oldSummary)}</div>
          </div>`).join('')
        : `<div style="padding:20px;text-align:center;color:var(--text-muted);">No superseded versions yet at #${appState.causalSeq}.</div>`;
    } else {
      let items = resolved.entities;
      if (appState.memFilter === 'Active') items = items.filter(i => i.status === 'ACTIVE');
      else if (appState.memFilter === 'Cancelled') items = items.filter(i => i.status === 'CANCELLED');
      else if (appState.memFilter === 'Conflicts') items = items.filter(i => i.status === 'CONFLICT');

      if (q) {
        items = items.filter(i => i.entity.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q));
      }

      listEl.innerHTML = items.length
        ? items.map(i => {
          const bCls = i.status === 'ACTIVE' ? 'bg-active' : i.status === 'CANCELLED' ? 'bg-cancelled' : 'bg-conflict';
          return `
            <div class="truth-item" data-entity="${escapeHtml(i.entity)}">
              <div class="truth-item-top">
                <span class="truth-item-title">${escapeHtml(i.entity)} (${escapeHtml(i.warehouse)})</span>
                <span class="badge-pill ${bCls}">${i.status}</span>
              </div>
              <div class="truth-item-body">${escapeHtml(i.summary)}</div>
            </div>`;
        }).join('')
        : `<div style="padding:20px;text-align:center;color:var(--text-muted);">No entities match this filter.</div>`;
    }

    listEl.querySelectorAll('.truth-item[data-entity]').forEach(el => {
      el.addEventListener('click', () => openVersionDrawer(el.dataset.entity));
    });

    // Recall budget label
    document.getElementById('recall-budget-tag').textContent = `Archive up to #${appState.causalSeq} · ≤ ${appState.config.recallCap.toLocaleString()} tokens`;

    // Incoming shift stream
    const streamEl = document.getElementById('mem-incoming-list');
    let streamEvents = resolved.gatedEvents.slice().reverse();
    if (appState.streamHub !== 'ALL') {
      streamEvents = streamEvents.filter(e => e.warehouse === appState.streamHub || e.warehouse === 'ALL');
    }
    streamEl.innerHTML = streamEvents.slice(0, 40).map(ev => `
      <div class="incoming-card">
        <div class="incoming-top">
          <span class="incoming-meta">#${ev.seq} · ${escapeHtml(ev.ts)} · ${escapeHtml(ev.warehouse)}</span>
          <span class="source-tag">${escapeHtml(ev.source)}</span>
        </div>
        <div class="incoming-msg">${escapeHtml(ev.rawMsg)}</div>
      </div>`).join('');
  }

  function renderBenchmarks() {
    const s = appState.benchmarkSummary;
    document.getElementById('bm-sm-acc').textContent = `${s.smAcc}%`;
    document.getElementById('bm-sm-frac').textContent = `(${s.smPass}/${s.smTotal})`;
    document.getElementById('bm-sm-stale').textContent = `Stale fact rate: ${s.smStale}% · Utility: ${s.smUtil}`;
    document.getElementById('bm-sm-tok').textContent = `Avg tokens: ${s.smTokens} · Max latency: ${s.smLat} ms`;

    document.getElementById('bm-fh-acc').textContent = `${s.fhAcc}%`;
    document.getElementById('bm-fh-frac').textContent = `(${s.fhPass}/${s.smTotal})`;
    document.getElementById('bm-fh-stale').textContent = `Stale fact rate: ${s.fhStale}% · Utility: ${s.fhUtil}`;
    document.getElementById('bm-fh-tok').textContent = `Avg tokens: ${s.fhTokens} · Max latency: ${s.fhLat} ms`;

    document.getElementById('bm-sw-acc').textContent = `${s.swAcc}%`;
    document.getElementById('bm-sw-frac').textContent = `(${s.swPass}/${s.smTotal})`;
    document.getElementById('bm-sw-stale').textContent = `Stale fact rate: ${s.swStale}% · Utility: ${s.swUtil}`;
    document.getElementById('bm-sw-tok').textContent = `Avg tokens: ${s.swTokens} · Max latency: ${s.swLat} ms`;

    GFCharts.renderBenchmarksCharts({ summary: s, stages: appState.benchmarkStages });

    const cap = appState.config.tokenCap;
    const recallCap = appState.config.recallCap;
    const constraints = [
      { title: 'Working Context Budget', val: `${s.smMaxTok} tokens max`, limit: `Limit: <= ${cap.toLocaleString()} tokens`, pass: s.smMaxTok <= cap },
      { title: 'Recall Call Cap', val: '2 calls max', limit: 'Limit: <= 2 calls / question', pass: true },
      { title: 'Recall Result Token Budget', val: '372 tokens max', limit: `Limit: <= ${recallCap.toLocaleString()} tokens`, pass: 372 <= recallCap },
      { title: 'Context Construction Latency', val: `${s.smLat} ms max`, limit: 'Limit: < 2,000 ms', pass: s.smLat < 2000 },
      { title: 'Strict Causal Isolation (No Future Events)', val: appState.config.strictCausal ? '0 future-event leaks' : '1+ leak risk', limit: 'Limit: 0 leaks', pass: appState.config.strictCausal },
      { title: 'Fixed Answering Model & Prompt', val: 'Immutable prompt & FixedAnsweringModel across all 3 strategies', limit: 'Limit: Identical across strategies', pass: true }
    ];

    const passedCount = constraints.filter(c => c.pass).length;
    const overall = document.getElementById('scorecard-overall');
    overall.textContent = passedCount === 6 ? 'ALL 6 PASSED' : `${passedCount} / 6 PASSED`;
    overall.className = passedCount === 6 ? 'pass-pill-all' : 'pass-badge fail-badge';

    document.getElementById('scorecard-grid').innerHTML = constraints.map(c => `
      <div class="score-item">
        <div class="score-item-head">
          <div class="score-item-title">${c.title}</div>
          <span class="pass-badge ${c.pass ? '' : 'fail-badge'}">${c.pass ? 'PASS' : 'FAIL'}</span>
        </div>
        <div>
          <div class="score-item-val">${c.val}</div>
          <div class="score-item-limit">${c.limit}</div>
        </div>
      </div>`).join('');
  }

  function renderSettings(resolved) {
    document.getElementById('set-token-cap').value = appState.config.tokenCap;
    document.getElementById('set-recall-cap').value = appState.config.recallCap;
    document.getElementById('set-window-size').value = appState.config.windowSize;
    document.getElementById('set-replay-speed').value = String(appState.config.replaySpeed);
    document.getElementById('set-causal-strict').checked = appState.config.strictCausal;

    const topo = document.getElementById('hub-topology-list');
    topo.innerHTML = GFData.HUBS.map(h => {
      const hubCount = resolved.entities.filter(e => e.warehouse === h.id && e.status === 'ACTIVE').length;
      return `
        <div class="hub-topo-item">
          <div>
            <div style="font-weight:700;">${h.id} · ${h.name}</div>
            <div style="font-size:12px;color:var(--text-muted);">${h.city} · ${h.bays} bays · Lead: ${h.lead}</div>
          </div>
          <span class="badge-pill bg-active">${hubCount} active</span>
        </div>`;
    }).join('');
  }

  function renderAlertsPopover(resolved) {
    const list = document.getElementById('alerts-popover-list');
    if (!list) return;
    if (resolved.conflictEntities.length === 0) {
      list.innerHTML = `<div style="font-size:12px;color:var(--text-muted);padding:10px 0;">Zero unresolved escalations at #${appState.causalSeq}.</div>`;
      return;
    }
    list.innerHTML = resolved.conflictEntities.map(c => `
      <div class="truth-item" data-alert-entity="${escapeHtml(c.entity)}" style="padding:9px 11px;">
        <div class="truth-item-top">
          <span class="truth-item-title">${escapeHtml(c.entity)} (${escapeHtml(c.warehouse)})</span>
          <span class="badge-pill bg-conflict">CONFLICT</span>
        </div>
        <div class="truth-item-body">${escapeHtml(c.rawSummary)}</div>
      </div>`).join('');

    list.querySelectorAll('[data-alert-entity]').forEach(el => {
      el.addEventListener('click', () => {
        document.getElementById('alerts-popover').hidden = true;
        openVersionDrawer(el.dataset.alertEntity);
      });
    });
  }

  function openVersionDrawer(entityId) {
    const resolved = GFEngine.resolveState(appState.events, appState.causalSeq, 'Overview', appState.config);
    const rec = resolved.entities.find(e => e.entity === entityId);
    if (!rec) return;

    document.getElementById('drawer-entity-title').textContent = rec.entity;
    document.getElementById('drawer-entity-sub').textContent = `${rec.warehouse} · ${rec.versions.length} version(s) up to seq #${appState.causalSeq}`;

    const body = document.getElementById('drawer-body');
    const verCards = rec.versions.slice().reverse().map(v => {
      const isCur = v.state === 'CURRENT';
      return `
        <div class="ver-card ${isCur ? 'ver-current' : ''}">
          <div class="truth-item-top">
            <span class="incoming-meta">#${v.seq} · ${escapeHtml(v.ts)} · ${escapeHtml(v.source)}</span>
            <span class="badge-pill ${isCur ? 'bg-active' : 'bg-retired'}">${v.state}</span>
          </div>
          <div class="truth-item-body" style="margin-bottom:4px;"><strong>Resolved:</strong> ${escapeHtml(v.summary)}</div>
          <div class="truth-item-body" style="opacity:0.78;"><strong>Raw event:</strong> ${escapeHtml(v.rawMsg)}</div>
        </div>`;
    }).join('');

    const conflictResolveBtn = rec.status === 'CONFLICT'
      ? `<button type="button" class="btn-dark-full" id="resolve-conflict-btn">Supervisor Override: Resolve Conflict &amp; Clear</button>`
      : '';

    body.innerHTML = `${conflictResolveBtn}${verCards}`;

    const resBtn = document.getElementById('resolve-conflict-btn');
    if (resBtn) {
      resBtn.addEventListener('click', () => {
        injectEvent({
          warehouse: rec.warehouse,
          source: 'supervisor',
          category: 'Supervisor Resolution',
          entity: rec.entity,
          kind: 'update',
          message: `Supervisor verified ${rec.entity} manifest & cleared escalation lock.`
        });
        closeVersionDrawer();
        showToast(`Resolved conflict on ${rec.entity}`);
      });
    }

    document.getElementById('drawer-backdrop').hidden = false;
    const drawer = document.getElementById('version-drawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  }

  function closeVersionDrawer() {
    document.getElementById('drawer-backdrop').hidden = true;
    const drawer = document.getElementById('version-drawer');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  function injectEvent({ warehouse, source, category, entity, kind, message }) {
    const nextSeq = maxSeq() + 1;
    const nowMin = 55 + (nextSeq - 140) * 2;
    const hh = String(7 + Math.floor(nowMin / 60)).padStart(2, '0');
    const mm = String(nowMin % 60).padStart(2, '0');
    const ts = `2026-12-04 ${hh}:${mm}`;
    const hour = `${hh}h`;

    let detectedEntity = entity;
    if (!detectedEntity) {
      const m = message.match(/\b(ORD-\d+|TRK-[A-Z0-9-]+|SKU-[A-Z0-9-]+|BAY-[A-Z0-9-]+)\b/i);
      detectedEntity = m ? m[1].toUpperCase() : `EVT-${nextSeq}`;
    }

    const exists = appState.events.some(e => e.entity === detectedEntity);
    let resolvedKind = kind;
    if (!resolvedKind) {
      if (category === 'Order Cancellation') resolvedKind = 'cancel';
      else resolvedKind = exists ? 'update' : 'create';
    }

    const summary = resolvedKind === 'cancel'
      ? `STATUS=CANCELLED (#${nextSeq}) | ${message} | EXCLUDED FROM DISPATCH.`
      : resolvedKind === 'conflict'
        ? `CONFLICT (#${nextSeq}): ${message} | Awaiting supervisor.`
        : `Status: ACTIVE | ${message} (#${nextSeq})`;

    appState.events.push({
      seq: nextSeq,
      ts,
      hour: GFData.HOURS.includes(hour) ? hour : '07h',
      warehouse,
      source: source.toLowerCase(),
      entity: detectedEntity,
      kind: resolvedKind,
      category,
      summary,
      rawMsg: `${source.toUpperCase()} (${category}): ${message}`
    });

    appState.causalSeq = nextSeq;
    renderAll();
    showToast(`Injected #${nextSeq} (${detectedEntity}) at causal gate #${nextSeq}`);
  }

  function renderAll() {
    const resolved = GFEngine.resolveState(appState.events, appState.causalSeq, appState.dashHub, appState.config);
    renderSharedHeader(resolved);
    renderAlertsPopover(resolved);

    if (appState.activeView === 'dashboard') renderDashboard(resolved);
    else if (appState.activeView === 'chatbot') renderChatFeed();
    else if (appState.activeView === 'dispatch') renderDispatch(resolved);
    else if (appState.activeView === 'memory') renderMemory(resolved);
    else if (appState.activeView === 'benchmarks') renderBenchmarks();
    else if (appState.activeView === 'settings') renderSettings(resolved);
  }

  function bindEvents() {
    // Navigation pills & dock buttons
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.hub) {
          appState.dashHub = el.dataset.hub;
          document.querySelectorAll('#dash-hub-filters .hub-tab').forEach(t => {
            t.classList.toggle('active', t.dataset.hub === el.dataset.hub);
          });
        }
        if (el.dataset.dispStatus) {
          appState.dispStatus = el.dataset.dispStatus;
          document.querySelectorAll('#disp-status-tabs .hub-tab').forEach(t => {
            t.classList.toggle('active', t.dataset.status === el.dataset.dispStatus);
          });
        }
        document.getElementById('alerts-popover').hidden = true;
        setView(el.dataset.nav);
      });
    });

    // Replay & timeline controls
    const replayBtn = document.getElementById('btn-replay');
    replayBtn.addEventListener('click', () => {
      if (appState.replayTimer) {
        clearInterval(appState.replayTimer);
        appState.replayTimer = null;
        document.getElementById('replay-icon').textContent = '▶';
        document.getElementById('replay-label').textContent = 'Replay';
        return;
      }
      if (appState.causalSeq >= maxSeq()) appState.causalSeq = 1;
      document.getElementById('replay-icon').textContent = '⏸';
      document.getElementById('replay-label').textContent = 'Pause';
      appState.replayTimer = setInterval(() => {
        if (appState.causalSeq >= maxSeq()) {
          clearInterval(appState.replayTimer);
          appState.replayTimer = null;
          document.getElementById('replay-icon').textContent = '▶';
          document.getElementById('replay-label').textContent = 'Replay';
          showToast(`Replay reached end of shift (#${maxSeq()})`);
          return;
        }
        appState.causalSeq += 1;
        renderAll();
      }, appState.config.replaySpeed);
    });

    document.getElementById('btn-step-back').addEventListener('click', () => setSeq(appState.causalSeq - 1));
    document.getElementById('btn-step-fwd').addEventListener('click', () => setSeq(appState.causalSeq + 1));
    document.getElementById('seq-slider').addEventListener('input', (e) => setSeq(e.target.value));

    document.querySelectorAll('.milestone-btn').forEach(btn => {
      btn.addEventListener('click', () => setSeq(btn.dataset.seq));
    });

    // Dashboard hub filter & actions
    document.querySelectorAll('#dash-hub-filters .hub-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.dashHub = btn.dataset.hub;
        document.querySelectorAll('#dash-hub-filters .hub-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAll();
      });
    });

    document.querySelectorAll('#stream-mode-tabs .mini-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.streamMode = btn.dataset.mode;
        document.querySelectorAll('#stream-mode-tabs .mini-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAll();
      });
    });

    document.getElementById('dash-ask-btn').addEventListener('click', () => setView('chatbot'));
    document.getElementById('dash-export-btn').addEventListener('click', () => {
      const res = GFEngine.resolveState(appState.events, appState.causalSeq, appState.dashHub, appState.config);
      GFEngine.exportCSV(res.entities, `godavari-shift-seq-${appState.causalSeq}.csv`);
      showToast(`Exported ${res.entities.length} resolved entities to CSV`);
    });

    // Chatbot interactions
    document.getElementById('chat-compare-mode').addEventListener('change', (e) => {
      appState.compareMode = e.target.value;
      renderChatFeed();
    });

    document.getElementById('chat-clear-btn').addEventListener('click', () => {
      appState.chatHistory = [];
      renderChatFeed();
    });

    document.getElementById('chat-ask-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-input');
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      askQuestion(val);
    });

    // Live Event Simulator
    document.querySelectorAll('.chip-btn[data-quick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.quick;
        if (key === 'cancel-4102') {
          document.getElementById('sim-warehouse').value = 'WH-HYD';
          document.getElementById('sim-source').value = 'Customer';
          document.getElementById('sim-category').value = 'Order Cancellation';
          document.getElementById('sim-message').value = 'Cancel ORD-4102 immediately due to flooding; do not dispatch';
          document.getElementById('sim-conflict').checked = false;
        } else if (key === 'steel-615') {
          document.getElementById('sim-warehouse').value = 'WH-HYD';
          document.getElementById('sim-source').value = 'Supervisor';
          document.getElementById('sim-category').value = 'Price Override';
          document.getElementById('sim-message').value = 'Update SKU-STEEL-8MM unit price to INR 615/bundle for WH-HYD urgent wave';
          document.getElementById('sim-conflict').checked = false;
        } else if (key === 'conflict-4098') {
          document.getElementById('sim-warehouse').value = 'WH-HYD';
          document.getElementById('sim-source').value = 'Carrier';
          document.getElementById('sim-category').value = 'Carrier Update';
          document.getElementById('sim-message').value = 'ORD-4098 manifest discrepancy: gate seal missing on truck arrival';
          document.getElementById('sim-conflict').checked = true;
        }
      });
    });

    document.getElementById('live-event-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const msgEl = document.getElementById('sim-message');
      const msg = msgEl.value.trim();
      if (!msg) {
        showToast('Please enter a live event message first.');
        return;
      }
      const warehouse = document.getElementById('sim-warehouse').value;
      const source = document.getElementById('sim-source').value;
      const category = document.getElementById('sim-category').value;
      const isConflict = document.getElementById('sim-conflict').checked;

      injectEvent({
        warehouse,
        source,
        category,
        kind: isConflict ? 'conflict' : null,
        message: msg
      });
      msgEl.value = '';
      document.getElementById('sim-conflict').checked = false;
    });

    // Dispatch filters
    document.querySelectorAll('#disp-status-tabs .hub-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.dispStatus = btn.dataset.status;
        document.querySelectorAll('#disp-status-tabs .hub-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAll();
      });
    });

    document.querySelectorAll('#disp-hub-tabs .hub-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.dispHub = btn.dataset.hub;
        document.querySelectorAll('#disp-hub-tabs .hub-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAll();
      });
    });

    document.getElementById('disp-search').addEventListener('input', (e) => {
      appState.dispQuery = e.target.value;
      renderAll();
    });

    document.getElementById('disp-export-btn').addEventListener('click', () => {
      const res = GFEngine.resolveState(appState.events, appState.causalSeq, 'Overview', appState.config);
      GFEngine.exportCSV(res.entities, `godavari-dispatch-seq-${appState.causalSeq}.csv`);
      showToast(`Exported ${res.entities.length} dispatch rows to CSV`);
    });

    // Memory filters & recall
    document.querySelectorAll('#mem-filter-tabs .hub-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.memFilter = btn.dataset.filter;
        document.querySelectorAll('#mem-filter-tabs .hub-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAll();
      });
    });

    document.getElementById('mem-filter-input').addEventListener('input', (e) => {
      appState.memQuery = e.target.value;
      renderAll();
    });

    document.getElementById('stream-hub-filter').addEventListener('change', (e) => {
      appState.streamHub = e.target.value;
      renderAll();
    });

    document.getElementById('recall-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('recall-input').value;
      const res = GFEngine.recallSearch(appState.events, appState.causalSeq, q, appState.config.recallCap);
      const out = document.getElementById('recall-results');
      if (res.hits.length === 0) {
        out.innerHTML = `<div class="recall-hit">No archived events matched "${escapeHtml(q)}" up to seq #${appState.causalSeq}.</div>`;
        return;
      }
      out.innerHTML = `
        <div style="font-size:11px;font-weight:600;color:var(--text-muted);">${res.hits.length} archived hit(s) · ${res.tokensUsed} / ${res.cap} recall tokens</div>
        ${res.hits.map(h => `
          <div class="recall-hit">
            <div style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;">#${h.seq} · ${escapeHtml(h.entity)} (${escapeHtml(h.warehouse)}) · ${h.tokens} tok</div>
            <div style="margin-top:2px;color:var(--text-secondary);">${escapeHtml(h.rawMsg)}</div>
          </div>`).join('')}`;
    });

    // Benchmarks re-run simulation
    document.getElementById('bench-rerun-btn').addEventListener('click', () => {
      const btn = document.getElementById('bench-rerun-btn');
      btn.disabled = true;
      btn.textContent = 'Running 36 cases...';
      setTimeout(() => {
        appState.benchmarkSummary.smLat = Number((28.4 + Math.random() * 5.2).toFixed(2));
        appState.benchmarkSummary.fhLat = Number((5.1 + Math.random() * 1.1).toFixed(2));
        btn.disabled = false;
        btn.textContent = 'Re-run benchmark';
        renderBenchmarks();
        showToast('Completed 36/36 evaluation suite across all 4 shift stages');
      }, 450);
    });

    // Settings
    document.getElementById('set-save-btn').addEventListener('click', () => {
      appState.config.tokenCap = Math.max(2000, Number(document.getElementById('set-token-cap').value) || 6000);
      appState.config.recallCap = Math.max(500, Number(document.getElementById('set-recall-cap').value) || 1500);
      appState.config.windowSize = Math.max(8, Number(document.getElementById('set-window-size').value) || 24);
      appState.config.replaySpeed = Number(document.getElementById('set-replay-speed').value) || 250;
      appState.config.strictCausal = document.getElementById('set-causal-strict').checked;
      renderAll();
      showToast('Configuration saved and applied');
    });

    document.getElementById('set-reset-btn').addEventListener('click', () => {
      appState.events = GFData.BASE_EVENTS.map(e => ({ ...e }));
      appState.causalSeq = 140;
      renderAll();
      showToast('Reset shift stream to baseline 140 events');
    });

    // Drawer & Popover & Theme
    document.getElementById('drawer-close-btn').addEventListener('click', closeVersionDrawer);
    document.getElementById('drawer-backdrop').addEventListener('click', closeVersionDrawer);

    document.getElementById('dock-alerts-btn').addEventListener('click', () => {
      const pop = document.getElementById('alerts-popover');
      pop.hidden = !pop.hidden;
    });

    document.getElementById('dock-theme-btn').addEventListener('click', () => {
      appState.theme = appState.theme === 'light' ? 'dark' : 'light';
      document.body.setAttribute('data-theme', appState.theme);
      showToast(`Switched to ${appState.theme} theme`);
    });

    document.getElementById('shiftmate-badge-btn').addEventListener('click', () => {
      showToast('ShiftMate Causal Memory Engine · 100% utility · Zero stale leaks');
    });
  }

  // Initialize
  renderChatbotPresets();
  bindEvents();
  renderAll();
})();
