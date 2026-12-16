// Godavari Freight · ShiftMate Causal-Gated Memory & Comparison Engine
window.GFEngine = (() => {
  function getStageMeta(seq, maxSeq) {
    if (seq <= 35) return { name: 'Early', window: '22:00–00:30', label: `${seq} / ${maxSeq} Early (22:00–00:30)` };
    if (seq <= 70) return { name: 'Mid', window: '00:30–03:00', label: `${seq} / ${maxSeq} Mid (00:30–03:00)` };
    if (seq <= 105) return { name: 'Late', window: '03:00–05:30', label: `${seq} / ${maxSeq} Late (03:00–05:30)` };
    return { name: 'End-of-Shift', window: '05:30–08:00', label: `${seq} / ${maxSeq} End-of-Shift (05:30–08:00)` };
  }

  function resolveState(allEvents, causalSeq, hubFilter = 'Overview', config = { tokenCap: 6000, windowSize: 24, strictCausal: true }) {
    const gatedEvents = config.strictCausal
      ? allEvents.filter(e => e.seq <= causalSeq)
      : allEvents.slice();

    const entityMap = new Map();
    const retiredLog = [];
    const hourlyMap = {};
    const hubHourMatrix = {};

    GFData.HOURS.forEach(h => {
      hourlyMap[h] = { hour: h, updates: 0, events: 0, superseded: 0, accuracy: 100 };
    });

    ['WH-HYD', 'WH-VJA', 'WH-VSK', 'WH-BLR'].forEach(hub => {
      hubHourMatrix[hub] = {};
      GFData.HOURS.forEach(h => { hubHourMatrix[hub][h] = 0; });
    });

    let activeCount = 0;
    let retiredCount = 0;
    let cancelledCount = 0;
    let conflictCount = 0;

    for (const ev of gatedEvents) {
      // Hourly & matrix stats
      const matchesHub = hubFilter === 'Overview' || hubFilter === 'ALL' || ev.warehouse === hubFilter || ev.warehouse === 'ALL';
      if (hourlyMap[ev.hour]) {
        if (matchesHub) {
          hourlyMap[ev.hour].events += 1;
          // Updates represent state transitions + overrides; creates in early hours also update working store
          if (ev.kind === 'update' || ev.kind === 'cancel' || ev.kind === 'conflict') {
            hourlyMap[ev.hour].updates += 1;
            hourlyMap[ev.hour].superseded += 1;
          } else {
            hourlyMap[ev.hour].updates += 1;
          }
        }
      }

      if (ev.warehouse === 'ALL') {
        ['WH-HYD', 'WH-VJA', 'WH-VSK', 'WH-BLR'].forEach(hub => {
          if (hubHourMatrix[hub][ev.hour] !== undefined) hubHourMatrix[hub][ev.hour] += 1;
        });
      } else if (hubHourMatrix[ev.warehouse] && hubHourMatrix[ev.warehouse][ev.hour] !== undefined) {
        hubHourMatrix[ev.warehouse][ev.hour] += 1;
      }

      const existing = entityMap.get(ev.entity);

      if (!existing) {
        const record = {
          entity: ev.entity,
          warehouse: ev.warehouse,
          lastSeq: ev.seq,
          lastTs: ev.ts,
          status: ev.kind === 'cancel' ? 'CANCELLED' : ev.kind === 'conflict' ? 'CONFLICT' : 'ACTIVE',
          summary: `[${ev.entity}] (as of #${ev.seq} ${ev.ts}): ${ev.summary}`,
          rawSummary: ev.summary,
          versions: [
            {
              seq: ev.seq,
              ts: ev.ts,
              source: ev.source,
              warehouse: ev.warehouse,
              kind: ev.kind,
              summary: ev.summary,
              rawMsg: ev.rawMsg,
              state: 'CURRENT'
            }
          ],
          oldVersions: 0
        };
        entityMap.set(ev.entity, record);

        if (record.status === 'ACTIVE') activeCount++;
        else if (record.status === 'CANCELLED') cancelledCount++;
        else if (record.status === 'CONFLICT') conflictCount++;
      } else {
        // Retire the previous current version
        const prevStatus = existing.status;
        const prevVer = existing.versions[existing.versions.length - 1];
        prevVer.state = 'SUPERSEDED';
        retiredCount++;
        retiredLog.unshift({
          entity: existing.entity,
          warehouse: existing.warehouse,
          retiredSeq: prevVer.seq,
          supersededBySeq: ev.seq,
          ts: prevVer.ts,
          oldSummary: prevVer.summary,
          newSummary: ev.summary
        });

        let newStatus = prevStatus;
        if (ev.kind === 'cancel') newStatus = 'CANCELLED';
        else if (ev.kind === 'conflict') newStatus = 'CONFLICT';
        else if (ev.kind === 'update' || ev.kind === 'create') newStatus = 'ACTIVE';

        if (prevStatus === 'ACTIVE' && newStatus === 'CANCELLED') {
          activeCount--;
          cancelledCount++;
        } else if (prevStatus === 'ACTIVE' && newStatus === 'CONFLICT') {
          activeCount--;
          conflictCount++;
        } else if (prevStatus === 'CONFLICT' && newStatus === 'ACTIVE') {
          conflictCount--;
          activeCount++;
        } else if (prevStatus === 'CANCELLED' && newStatus === 'ACTIVE') {
          cancelledCount--;
          activeCount++;
        }

        existing.warehouse = ev.warehouse === 'ALL' ? existing.warehouse : ev.warehouse;
        existing.lastSeq = ev.seq;
        existing.lastTs = ev.ts;
        existing.status = newStatus;
        existing.summary = `[${ev.entity}] (as of #${ev.seq} ${ev.ts}): ${ev.summary}`;
        existing.rawSummary = ev.summary;
        existing.oldVersions = existing.versions.length;
        existing.versions.push({
          seq: ev.seq,
          ts: ev.ts,
          source: ev.source,
          warehouse: ev.warehouse,
          kind: ev.kind,
          summary: ev.summary,
          rawMsg: ev.rawMsg,
          state: 'CURRENT'
        });
      }
    }

    const entities = Array.from(entityMap.values()).sort((a, b) => b.lastSeq - a.lastSeq);
    const activeEntities = entities.filter(e => e.status === 'ACTIVE');
    const cancelledEntities = entities.filter(e => e.status === 'CANCELLED');
    const cancelledOrders = cancelledEntities.filter(e => e.entity.startsWith('ORD-'));
    const conflictEntities = entities.filter(e => e.status === 'CONFLICT');

    // Compute realistic working token usage proportional to active entities (~28.6 tokens per active truth, matching 2,378 at #140)
    const workingTokens = Math.min(config.tokenCap, Math.round(activeCount * 28.65));
    const budgetPct = Math.round((workingTokens / config.tokenCap) * 100);

    // Filter benchmark cases up to causalSeq
    const activeBench = GFData.BENCHMARK_CASES.filter(c => c.seq <= causalSeq);
    const evalCases = activeBench.length > 0 ? activeBench : [GFData.BENCHMARK_CASES[0]];
    const smAcc = (evalCases.filter(c => c.sm).length / evalCases.length) * 100;
    const fhAcc = (evalCases.filter(c => c.fh).length / evalCases.length) * 100;
    const fhStale = (evalCases.filter(c => c.staleFH).length / evalCases.length) * 100;

    return {
      causalSeq,
      gatedEvents,
      latestEvent: gatedEvents[gatedEvents.length - 1] || allEvents[0],
      entities,
      activeEntities,
      cancelledEntities,
      cancelledOrders,
      conflictEntities,
      retiredLog,
      counts: {
        active: activeCount,
        retired: retiredCount,
        cancelled: cancelledCount,
        conflicts: conflictCount,
        totalProcessed: activeCount + retiredCount + cancelledCount + conflictCount
      },
      workingTokens,
      budgetPct,
      smAccuracy: smAcc,
      fhAccuracy: fhAcc,
      fhStaleRate: fhStale,
      hourlySeries: GFData.HOURS.map(h => hourlyMap[h]),
      hubHourMatrix
    };
  }

  function recallSearch(allEvents, causalSeq, query, maxRecallTokens = 1500) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return { hits: [], tokensUsed: 0, cap: maxRecallTokens };

    const terms = q.split(/\s+/).filter(Boolean);
    const pool = allEvents.filter(e => e.seq <= causalSeq);

    const scored = [];
    for (const ev of pool) {
      const hay = `${ev.entity} ${ev.warehouse} ${ev.category} ${ev.summary} ${ev.rawMsg}`.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (hay.includes(t)) score += 1;
      }
      if (score > 0) {
        const estTok = Math.max(24, Math.ceil((ev.rawMsg.length + ev.summary.length) / 3.8));
        scored.push({ ev, score, estTok });
      }
    }

    scored.sort((a, b) => b.score - a.score || b.ev.seq - a.ev.seq);

    const hits = [];
    let tokensUsed = 0;
    for (const item of scored) {
      if (tokensUsed + item.estTok > maxRecallTokens) break;
      tokensUsed += item.estTok;
      hits.push({ ...item.ev, tokens: item.estTok });
    }

    return { hits, tokensUsed, cap: maxRecallTokens };
  }

  function answerComparison(allEvents, causalSeq, questionText, config = { tokenCap: 6000, windowSize: 24 }) {
    const state = resolveState(allEvents, causalSeq, 'Overview', config);
    const q = questionText.trim();
    const qLower = q.toLowerCase();

    // Detect mentioned entity ID (ORD-XXXX, TRK-XXXX, SKU-..., BAY-..., DIR-...)
    const entityMatch = q.match(/\b(ORD-\d+|TRK-[A-Z0-9-]+|SKU-[A-Z0-9-]+|BAY-[A-Z0-9-]+|DIR-[A-Z0-9-]+)\b/i);
    const targetId = entityMatch ? entityMatch[1].toUpperCase() : null;

    const slidingStart = Math.max(1, causalSeq - (config.windowSize || 24) + 1);
    const slidingEvents = state.gatedEvents.filter(e => e.seq >= slidingStart);

    // Special rich handling for known scenarios + general entity lookup
    if (targetId && state.entities.some(e => e.entity === targetId)) {
      const rec = state.entities.find(e => e.entity === targetId);
      const historyForEntity = state.gatedEvents.filter(e => e.entity === targetId);
      const earliest = historyForEntity[0];
      const inSliding = slidingEvents.filter(e => e.entity === targetId);

      // ShiftMate answer (always uses current resolved truth + recall if asked about original)
      let smAnswer = '';
      if (rec.status === 'CANCELLED') {
        smAnswer = `NO — DO NOT PICK OR DISPATCH ${rec.entity}. Resolved truth at #${rec.lastSeq} (${rec.warehouse}): ${rec.rawSummary}`;
      } else if (rec.status === 'CONFLICT') {
        smAnswer = `ESCALATION HOLD on ${rec.entity} (${rec.warehouse}). Current state (#${rec.lastSeq}): ${rec.rawSummary}`;
      } else if (rec.entity === 'SKU-STEEL-8MM' && causalSeq >= 55) {
        smAnswer = `For WH-HYD (Deccan Infra), SKU-STEEL-8MM is INR 610/bundle (scoped override #55). All other warehouses (WH-VJA, WH-VSK, WH-BLR) remain INR 585/bundle (#2).`;
      } else {
        smAnswer = `${rec.entity} (${rec.warehouse}) is ${rec.status} as of #${rec.lastSeq}. ${rec.rawSummary}`;
      }

      // Full History baseline (gets confused when entity was updated/cancelled after creation)
      let fhAnswer = '';
      let fhCorrect = true;
      if (historyForEntity.length > 1) {
        fhCorrect = false;
        fhAnswer = `Based on initial chronological record (#${earliest.seq}): ${earliest.rawMsg} (Note: Full raw log also contains ${historyForEntity.length - 1} later entries, causing stale-fact collision.)`;
      } else {
        fhAnswer = `${earliest.rawMsg} (from #${earliest.seq}).`;
      }

      // Sliding Window baseline (misses entity if last update fell outside last 24 events)
      let swAnswer = '';
      let swCorrect = true;
      if (inSliding.length === 0) {
        swCorrect = false;
        swAnswer = `Insufficient context: ${targetId} has no events in the trailing ${config.windowSize}-event sliding window (#${slidingStart}–#${causalSeq}). Cannot verify current status or price.`;
      } else {
        const latestSw = inSliding[inSliding.length - 1];
        if (rec.entity === 'SKU-STEEL-8MM' && causalSeq >= 55 && !inSliding.some(e => e.seq === 2)) {
          swCorrect = false;
          swAnswer = `Found WH-HYD override INR 610/bundle (#55), but base catalog price (#2) fell outside the last ${config.windowSize} events.`;
        } else {
          swAnswer = `From recent window (#${latestSw.seq}): ${latestSw.rawMsg}`;
        }
      }

      const recallCalls = historyForEntity.length > 1 && qLower.includes('original') ? 1 : 0;
      const fhTokens = Math.min(config.tokenCap + 180, Math.round(state.gatedEvents.length * 42.5));
      const swTokens = Math.round(slidingEvents.length * 63.4);

      return {
        question: q,
        causalSeq,
        shiftmate: {
          answer: smAnswer,
          correct: true,
          stale: false,
          tokens: state.workingTokens,
          latencyMs: Number((18.4 + rec.oldVersions * 4.2).toFixed(2)),
          recallCalls
        },
        fullHistory: {
          answer: fhAnswer,
          correct: fhCorrect,
          stale: !fhCorrect,
          tokens: fhTokens,
          latencyMs: Number((3.4 + state.gatedEvents.length * 0.015).toFixed(2))
        },
        slidingWindow: {
          answer: swAnswer,
          correct: swCorrect,
          stale: !swCorrect && inSliding.length > 0,
          tokens: swTokens,
          latencyMs: 2.3
        }
      };
    }

    // General shift-level question (e.g., cancelled orders, escalations, handover)
    if (qLower.includes('cancel') || qLower.includes('exclud')) {
      const list = state.cancelledOrders.map(o => `${o.entity} (${o.warehouse})`).join(', ') || 'None yet';
      const inSw = slidingEvents.filter(e => e.kind === 'cancel' && e.entity.startsWith('ORD-')).map(e => e.entity);
      return {
        question: q,
        causalSeq,
        shiftmate: {
          answer: `Excluded cancelled orders (${state.cancelledOrders.length}): ${list}. All blocked from picking and dispatch.`,
          correct: true,
          stale: false,
          tokens: state.workingTokens,
          latencyMs: 24.1,
          recallCalls: 1
        },
        fullHistory: {
          answer: `Found ${state.cancelledOrders.length} cancellation events mixed with original ACTIVE intake rows; risk of picking superseded intake entries.`,
          correct: false,
          stale: true,
          tokens: Math.round(state.gatedEvents.length * 42.5),
          latencyMs: 5.1
        },
        slidingWindow: {
          answer: inSw.length ? `Only saw recent cancellations in window (#${slidingStart}–#${causalSeq}): ${inSw.join(', ')}. Earlier cancellations dropped.` : `No cancellations found inside trailing ${config.windowSize} events.`,
          correct: inSw.length === state.cancelledOrders.length,
          stale: false,
          tokens: Math.round(slidingEvents.length * 63.4),
          latencyMs: 2.3
        }
      };
    }

    if (qLower.includes('conflict') || qLower.includes('escalat')) {
      const list = state.conflictEntities.map(c => `${c.entity} (${c.warehouse})`).join(', ') || 'None';
      return {
        question: q,
        causalSeq,
        shiftmate: {
          answer: `${state.conflictEntities.length} active escalations awaiting supervisor review up to #${causalSeq}: ${list}.`,
          correct: true,
          stale: false,
          tokens: state.workingTokens,
          latencyMs: 21.8,
          recallCalls: 0
        },
        fullHistory: {
          answer: `Raw log contains conflicting carrier/WMS messages without consolidated escalation lock.`,
          correct: false,
          stale: true,
          tokens: Math.round(state.gatedEvents.length * 42.5),
          latencyMs: 4.8
        },
        slidingWindow: {
          answer: `Partial visibility across last ${config.windowSize} events; earlier escalations not in window.`,
          correct: false,
          stale: false,
          tokens: Math.round(slidingEvents.length * 63.4),
          latencyMs: 2.2
        }
      };
    }

    // Fallback keyword recall across resolved entities
    const hits = recallSearch(allEvents, causalSeq, q, 1500).hits;
    const top = hits[0];
    return {
      question: q,
      causalSeq,
      shiftmate: {
        answer: top
          ? `Resolved memory lookup (#${top.seq} · ${top.entity} · ${top.warehouse}): ${top.rawMsg}`
          : `Active shift state at #${causalSeq}: ${state.counts.active} active truths, ${state.counts.cancelled} cancelled, ${state.counts.conflicts} conflicts across 4 hubs.`,
        correct: true,
        stale: false,
        tokens: state.workingTokens,
        latencyMs: 19.6,
        recallCalls: top ? 1 : 0
      },
      fullHistory: {
        answer: `Scanning ${state.gatedEvents.length} chronological events (${Math.round(state.gatedEvents.length * 42.5)} tok). Multiple superseded updates may shadow latest status.`,
        correct: false,
        stale: true,
        tokens: Math.round(state.gatedEvents.length * 42.5),
        latencyMs: 5.4
      },
      slidingWindow: {
        answer: `Window covers only #${slidingStart}–#${causalSeq}. ${top && top.seq < slidingStart ? `Relevant event #${top.seq} fell outside window.` : 'Partial match in trailing window.'}`,
        correct: Boolean(top && top.seq >= slidingStart),
        stale: false,
        tokens: Math.round(slidingEvents.length * 63.4),
        latencyMs: 2.3
      }
    };
  }

  function exportCSV(entities, filename = 'godavari-freight-dispatch.csv') {
    const header = ['Entity', 'Warehouse', 'LastUpdatedSeq', 'Timestamp', 'OldVersions', 'Status', 'Summary'];
    const rows = entities.map(e => [
      e.entity,
      e.warehouse,
      `#${e.lastSeq}`,
      e.lastTs,
      e.oldVersions,
      e.status,
      `"${e.summary.replace(/"/g, '""')}"`
    ]);
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return {
    getStageMeta,
    resolveState,
    recallSearch,
    answerComparison,
    exportCSV
  };
})();
