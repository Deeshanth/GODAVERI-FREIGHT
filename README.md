# Godavari Freight · ShiftMate Dashboard

Interactive night-shift operations & causal-memory dashboard for **Godavari Freight** across 4 regional hubs (`WH-HYD`, `WH-VJA`, `WH-VSK`, `WH-BLR`). Built as a zero-dependency HTML5 / CSS3 / JavaScript web application that runs directly in any modern browser or via a local static HTTP server.

## Project Structure

- `index.html` — Application shell, floating left dock, top navigation bar, shared causal-gate replay timeline, and view containers (`Dashboard`, `Chatbot`, `Dispatch`, `Memory`, `Benchmarks`, `Settings`).
- `styles.css` — Visual design tokens, pastel KPI cards, dark slate-teal Memory Integrity panel, responsive grid layouts, tables, slide-over Version Timeline drawer, and light/dark theme variables.
- `data.js` — Deterministic 140-event night-shift stream (`22:00` to `08:00`), 5 verified SKUs, 7 staff question presets, and 36 benchmark evaluation cases across `Early`, `Mid`, `Late`, and `End-of-Shift` stages.
- `engine.js` — Causal-gated truth resolution engine (`resolveState`), bounded historical recall search (`recallSearch`), 3-strategy Q&A comparator (`answerComparison`), and CSV export (`exportCSV`).
- `charts.js` — Interactive SVG/DOM visualizations: KPI sparklines, Memory Integrity semi-circular gauge, Hourly Shift Stream bar chart (`Updates`, `Events`, `Accuracy`), Activity by Hub heatmap matrix, Memory Split donut chart, and Benchmarks stage/budget charts.
- `app.js` — View routing, replay playback, causal-gate timeline slider, live event simulator, Dispatch filters and entity timeline drawer, Memory filters and recall search, Benchmark re-run, and Settings management.

## Views & Capabilities

1. **Dashboard**
   - Hub filtering (`Overview`, `WH-HYD`, `WH-VJA`, `WH-VSK`, `WH-BLR`) and CSV export.
   - Pastel KPI cards for **ShiftMate accuracy**, **Current truths**, **Budget used**, and **Stale fact rate**.
   - **Memory integrity** utility gauge, interactive **Hourly shift stream** bar chart (`Updates | Events | Accuracy`), **Activity by hub** hourly heatmap (`22h`–`07h`), and **Memory split** donut breakdown.
2. **Chatbot**
   - Staff question presets (auto-sets the causal gate step, e.g. `Q-E02` at `#24`, `Q-M01` at `#42`, `Q-M04` at `#55`) plus free-text queries.
   - Side-by-side comparison of **ShiftMate (Resolved Memory)** vs. **Baseline 1: Full History** vs. **Baseline 2: Sliding Window**.
   - **Live event simulator** to inject new cancellations, scoped price overrides, dock updates, or conflicting escalations into the shift stream in real time.
3. **Dispatch**
   - Live status breakdown (`Active entities`, `Cancelled excluded`, `Escalations`, `Verified SKUs`), status/hub filtering, search, and CSV export.
   - Click any row to open the **Version Timeline Sheet** showing supersession history and supervisor conflict resolution.
4. **Memory**
   - **Truth store & old-vs-new diffs** with `All`, `Active`, `Cancelled`, `Conflicts`, and `Superseded Log` filters.
   - **Historical recall search** constrained to the configurable recall token budget (`1,500` tokens default).
   - **Incoming shift stream** filtered by hub and current causal gate `seq`.
5. **Benchmarks**
   - 36-case evaluation summary comparing ShiftMate (`100%`, `36/36`) against Full History and Sliding Window across `Early`, `Mid`, `Late`, and `End-of-Shift` stages.
   - **Operating constraints scorecard** tracking 6 operational checks (context budget, recall calls, recall token cap, latency, causal isolation, and fixed answering model).
6. **Settings**
   - Configure working context token cap, recall token budget, sliding window size, replay interval, strict causal isolation, and reset injected live events.

## Running Locally

### Option 1: Local Static HTTP Server (Recommended)
From the project directory, run any static server—for example with Python:

```bash
python -m http.server 8765
```

Then open [http://localhost:8765](http://localhost:8765) in your browser.

### Option 2: Open Directly
Open `index.html` directly in your browser (all assets load cleanly without a build step or package manager).
