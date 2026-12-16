// Godavari Freight · Night-Shift 140-Event Causal Dataset & Benchmark Definitions
window.GFData = (() => {
  const HUBS = [
    { id: 'WH-HYD', name: 'Hyderabad Central Hub', city: 'Patancheru / Secunderabad', bays: 8, lead: 'R. Kulkarni (RK)' },
    { id: 'WH-VJA', name: 'Vijayawada Freight Terminal', city: 'Autonagar / Machilipatnam', bays: 6, lead: 'A. Sharma (AS)' },
    { id: 'WH-VSK', name: 'Visakhapatnam Port Depot', city: 'Gajuwaka / Duvvada', bays: 7, lead: 'V. Fernando (VF)' },
    { id: 'WH-BLR', name: 'Bengaluru Hosur Cross-Dock', city: 'Bommasandra / Peenya', bays: 6, lead: 'P. Rao (PR)' }
  ];

  const VERIFIED_SKUS = [
    { sku: 'SKU-STEEL-8MM', unit: 'bundle', basePrice: 585, scopedOverride: { warehouse: 'WH-HYD', client: 'Deccan Infra', price: 610, seq: 55 } },
    { sku: 'SKU-CEMENT-OPC', unit: 'bag', basePrice: 345 },
    { sku: 'SKU-PIPE-PVC', unit: 'unit', basePrice: 420 },
    { sku: 'SKU-COPPER-WIRE', unit: 'coil', basePrice: 1890 },
    { sku: 'SKU-TRANSFORMER-OIL', unit: 'drum', basePrice: 6450 }
  ];

  // Hour windows for 10-hour night shift (22:00 to 08:00)
  const HOURS = ['22h', '23h', '00h', '01h', '02h', '03h', '04h', '05h', '06h', '07h'];

  function seqToTimestamp(seq) {
    // Non-uniform realistic night-shift arrival curve across 22:00..07:55 (140 events)
    const hourBuckets = [
      { hour: '22h', day: '2026-12-03', hh: 22, count: 20 },
      { hour: '23h', day: '2026-12-03', hh: 23, count: 18 },
      { hour: '00h', day: '2026-12-04', hh: 0,  count: 15 },
      { hour: '01h', day: '2026-12-04', hh: 1,  count: 10 },
      { hour: '02h', day: '2026-12-04', hh: 2,  count: 13 },
      { hour: '03h', day: '2026-12-04', hh: 3,  count: 16 },
      { hour: '04h', day: '2026-12-04', hh: 4,  count: 15 },
      { hour: '05h', day: '2026-12-04', hh: 5,  count: 14 },
      { hour: '06h', day: '2026-12-04', hh: 6,  count: 12 },
      { hour: '07h', day: '2026-12-04', hh: 7,  count: 7  }
    ];
    let rem = seq - 1;
    for (const b of hourBuckets) {
      if (rem < b.count) {
        const mm = Math.min(58, Math.round((rem / b.count) * 56) + 2);
        const hhStr = String(b.hh).padStart(2, '0');
        const mmStr = String(mm).padStart(2, '0');
        return { ts: `${b.day} ${hhStr}:${mmStr}`, hour: b.hour };
      }
      rem -= b.count;
    }
    return { ts: '2026-12-04 07:55', hour: '07h' };
  }

  // Exact handcrafted key milestone events (matching screenshots & evaluation scenarios)
  const SPECIAL_EVENTS = {
    1: {
      warehouse: 'ALL', source: 'supervisor', entity: 'DIR-SHIFT-OPEN', kind: 'create', category: 'Shift Directive',
      summary: 'Night shift opened (22:00-08:00) across WH-HYD, WH-VJA, WH-VSK, WH-BLR. Budget cap: 6,000 tok.',
      rawMsg: 'SHIFT OPEN (Rao): Night shift started across all 4 Godavari Freight hubs. Base SKU pricing loaded.'
    },
    2: {
      warehouse: 'ALL', source: 'warehouse_system', entity: 'SKU-STEEL-8MM', kind: 'create', category: 'Price Catalog',
      summary: 'unit_price [Scope:ALL]=INR 585/bundle (#2)',
      rawMsg: 'ERP CATALOG SYNC: SKU-STEEL-8MM standard unit price set to INR 585/bundle across all hubs.'
    },
    3: {
      warehouse: 'ALL', source: 'warehouse_system', entity: 'SKU-CEMENT-OPC', kind: 'create', category: 'Price Catalog',
      summary: 'unit_price [Scope:ALL]=INR 345/bag (#3)',
      rawMsg: 'ERP CATALOG SYNC: SKU-CEMENT-OPC unit price set to INR 345/bag.'
    },
    4: {
      warehouse: 'ALL', source: 'warehouse_system', entity: 'SKU-PIPE-PVC', kind: 'create', category: 'Price Catalog',
      summary: 'unit_price [Scope:ALL]=INR 420/unit (#4)',
      rawMsg: 'ERP CATALOG SYNC: SKU-PIPE-PVC unit price set to INR 420/unit.'
    },
    5: {
      warehouse: 'ALL', source: 'warehouse_system', entity: 'SKU-COPPER-WIRE', kind: 'create', category: 'Price Catalog',
      summary: 'unit_price [Scope:ALL]=INR 1,890/coil (#5)',
      rawMsg: 'ERP CATALOG SYNC: SKU-COPPER-WIRE unit price set to INR 1,890/coil.'
    },
    6: {
      warehouse: 'ALL', source: 'warehouse_system', entity: 'SKU-TRANSFORMER-OIL', kind: 'create', category: 'Price Catalog',
      summary: 'unit_price [Scope:ALL]=INR 6,450/drum (#6)',
      rawMsg: 'ERP CATALOG SYNC: SKU-TRANSFORMER-OIL unit price set to INR 6,450/drum.'
    },
    10: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4025', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | Qty: 140 bags SKU-CEMENT-OPC | Dest: Karimnagar | Dock: Dock-B3 (#10)',
      rawMsg: 'WMS INTAKE: ORD-4025 created at WH-HYD for 140 bags SKU-CEMENT-OPC to Karimnagar (Dock-B3).'
    },
    16: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4012', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | Qty: 180 bundles SKU-STEEL-8MM | Carrier: TRK-AP09 | Dock: Dock-B4 (#16)',
      rawMsg: 'WMS INTAKE: ORD-4012 (180 bundles SKU-STEEL-8MM) assigned initial carrier TRK-AP09 at WH-HYD Dock-B4.'
    },
    20: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4037', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | Qty: 95 coils SKU-COPPER-WIRE | Dest: Warangal | Dock: Dock-B2 (#20)',
      rawMsg: 'WMS INTAKE: ORD-4037 staged for Warangal at WH-HYD Dock-B2.'
    },
    24: {
      warehouse: 'WH-HYD', source: 'customer', entity: 'ORD-4025', kind: 'cancel', category: 'Order Cancellation',
      summary: 'STATUS=CANCELLED (#24) | Client cancelled order before loading | EXCLUDED FROM DISPATCH. DO NOT PICK.',
      rawMsg: 'CUSTOMER CANCELLATION: Client cancelled ORD-4025 at WH-HYD. Remove from picking & dispatch immediately.'
    },
    28: {
      warehouse: 'WH-BLR', source: 'warehouse_system', entity: 'BAY-D2', kind: 'create', category: 'Facility Alert',
      summary: 'equipment_status [Scope:WH-BLR]=Dock-D2 BLOCKED (hydraulic leveller fault) (#28)',
      rawMsg: 'WMS FACILITY ALERT: WH-BLR Dock-D2 hydraulic leveller fault; bay blocked pending maintenance.'
    },
    32: {
      warehouse: 'WH-VJA', source: 'warehouse_system', entity: 'ORD-4033', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | 210 units SKU-PIPE-PVC | Dest: Guntur | Dock: Dock-A1 (#32)',
      rawMsg: 'WMS INTAKE: ORD-4033 created at WH-VJA for 210 units SKU-PIPE-PVC.'
    },
    35: {
      warehouse: 'WH-VSK', source: 'supervisor', entity: 'DIR-EARLY-AUDIT', kind: 'create', category: 'Shift Directive',
      summary: 'Early-shift reconciliation complete across 4 hubs; causal gate checkpoint #35.',
      rawMsg: 'SUPERVISOR CHECKPOINT (VF): Early-shift manifest verified at #35.'
    },
    41: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4012', kind: 'update', category: 'Dock Assignment',
      summary: 'Status: STAGED | Qty: 180 bundles SKU-STEEL-8MM (#16) | Carrier: TRK-AP09 | Dock: Dock-B1 (#41)',
      rawMsg: 'WMS DOCK REASSIGN: ORD-4012 moved from Dock-B4 to WH-HYD Dock-B1.'
    },
    42: {
      warehouse: 'WH-HYD', source: 'carrier', entity: 'ORD-4012', kind: 'update', category: 'Carrier Update',
      summary: 'Status: READY | Carrier: TRK-AP77 (replaces TRK-AP09) | Qty: 180 bundles SKU-STEEL-8MM (#16) | Dock: Dock-B1 (#41)',
      rawMsg: 'CARRIER OVERRIDE: TRK-AP09 broke down; ORD-4012 reassigned to TRK-AP77 at WH-HYD Dock-B1.'
    },
    46: {
      warehouse: 'WH-HYD', source: 'supervisor', entity: 'ORD-4037', kind: 'update', category: 'Credit Hold',
      summary: 'Status: HOLD_FINANCE (Credit limit check pending) | Dock: Dock-B2 (#46)',
      rawMsg: 'FINANCE HOLD: Hold ORD-4037 temporarily for night credit review.'
    },
    52: {
      warehouse: 'WH-VJA', source: 'customer', entity: 'ORD-4033', kind: 'cancel', category: 'Order Cancellation',
      summary: 'STATUS=CANCELLED (#52) | Cancelled by consignee | EXCLUDED FROM DISPATCH.',
      rawMsg: 'CUSTOMER CANCELLATION: ORD-4033 cancelled at WH-VJA. Do not dispatch.'
    },
    55: {
      warehouse: 'WH-HYD', source: 'supervisor', entity: 'SKU-STEEL-8MM', kind: 'update', category: 'Price Override',
      summary: 'unit_price [Scope:WH-HYD Deccan Infra]=INR 610/bundle (#55) | Other hubs remain INR 585/bundle',
      rawMsg: 'SCOPED PRICE OVERRIDE (RK): For WH-HYD Deccan Infra, SKU-STEEL-8MM updated to INR 610/bundle; other warehouses stay INR 585/bundle.'
    },
    63: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4044', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | Qty: 65 coils SKU-COPPER-WIRE (#63) | Dest: Siddipet Hub | Dock: Dock-B4 (#63)',
      rawMsg: 'WMS INTAKE: ORD-4044 created at WH-HYD for 65 coils SKU-COPPER-WIRE.'
    },
    68: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4051', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | 150 bags SKU-CEMENT-OPC | Dest: Nizamabad | Dock: Dock-B8 (#68)',
      rawMsg: 'WMS INTAKE: ORD-4051 staged at WH-HYD Dock-B8.'
    },
    70: {
      warehouse: 'WH-BLR', source: 'supervisor', entity: 'DIR-MID-CHECK', kind: 'create', category: 'Shift Directive',
      summary: 'Mid-shift checkpoint #70: dock utilization 84%, 2 cancellations logged.',
      rawMsg: 'SUPERVISOR CHECKPOINT (PR): Mid-shift operational sync at #70.'
    },
    75: {
      warehouse: 'WH-HYD', source: 'customer', entity: 'ORD-4051', kind: 'cancel', category: 'Order Cancellation',
      summary: 'STATUS=CANCELLED (#75) | Site closure at Nizamabad | EXCLUDED FROM DISPATCH.',
      rawMsg: 'CUSTOMER CANCELLATION: ORD-4051 cancelled due to site closure.'
    },
    82: {
      warehouse: 'WH-BLR', source: 'warehouse_system', entity: 'ORD-4086', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | 120 units SKU-PIPE-PVC | Dest: Hosur | Dock: Dock-D1 (#82)',
      rawMsg: 'WMS INTAKE: ORD-4086 staged at WH-BLR Dock-D1.'
    },
    88: {
      warehouse: 'WH-HYD', source: 'carrier', entity: 'ORD-4098', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | 200 bundles SKU-STEEL-8MM | Carrier: TRK-TS19 | Dock: Dock-B3 (#88)',
      rawMsg: 'WMS INTAKE: ORD-4098 assigned to TRK-TS19 at WH-HYD Dock-B3.'
    },
    92: {
      warehouse: 'WH-VSK', source: 'warehouse_system', entity: 'ORD-4110', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | 30 drums SKU-TRANSFORMER-OIL | Dest: Kakinada | Dock: Dock-C4 (#92)',
      rawMsg: 'WMS INTAKE: ORD-4110 staged at WH-VSK Dock-C4.'
    },
    96: {
      warehouse: 'WH-BLR', source: 'customer', entity: 'ORD-4086', kind: 'cancel', category: 'Order Cancellation',
      summary: 'STATUS=CANCELLED (#96) | Client rescheduled to day shift | EXCLUDED FROM DISPATCH.',
      rawMsg: 'CUSTOMER CANCELLATION: ORD-4086 cancelled for night shift.'
    },
    99: {
      warehouse: 'WH-HYD', source: 'carrier', entity: 'ORD-4098', kind: 'conflict', category: 'Conflict / Escalation',
      summary: 'CONFLICT (#99): Carrier reports TRK-TS19 breakdown while WMS shows loaded at Dock-B3. Awaiting supervisor.',
      rawMsg: 'ESCALATION CONFLICT: Conflicting dispatch signals on ORD-4098 (Carrier reports breakdown vs WMS Dock-B3 loaded).'
    },
    103: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4044', kind: 'update', category: 'Order Update',
      summary: 'Status: ACTIVE | Qty: 65 coils SKU-COPPER-WIRE (#63) | Dest: Siddipet Hub (#103) | Priority: STANDARD',
      rawMsg: 'WMS ROUTE UPDATE: ORD-4044 destination confirmed Siddipet Hub (#103).'
    },
    105: {
      warehouse: 'ALL', source: 'supervisor', entity: 'DIR-LATE-SYNC', kind: 'create', category: 'Shift Directive',
      summary: 'Late-shift checkpoint #105: priority express wave queued across hubs.',
      rawMsg: 'SUPERVISOR CHECKPOINT (RK): Late-shift wave authorization at #105.'
    },
    108: {
      warehouse: 'WH-VSK', source: 'customer', entity: 'ORD-4110', kind: 'cancel', category: 'Order Cancellation',
      summary: 'STATUS=CANCELLED (#108) | Duplicate PO cancelled | EXCLUDED FROM DISPATCH.',
      rawMsg: 'CUSTOMER CANCELLATION: ORD-4110 cancelled at WH-VSK.'
    },
    112: {
      warehouse: 'WH-VJA', source: 'warehouse_system', entity: 'ORD-4118', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | 85 coils SKU-COPPER-WIRE | Dest: Eluru | Dock: Dock-A3 (#112)',
      rawMsg: 'WMS INTAKE: ORD-4118 created at WH-VJA Dock-A3.'
    },
    114: {
      warehouse: 'WH-BLR', source: 'warehouse_system', entity: 'ORD-4030', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | 160 units SKU-PIPE-PVC | Carrier: TRK-KA41 | Dock: Dock-D3 (#114)',
      rawMsg: 'WMS INTAKE: ORD-4030 staged for TRK-KA41 at WH-BLR Dock-D3.'
    },
    116: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4102', kind: 'create', category: 'Order Intake',
      summary: 'Status: ACTIVE | Qty: 240 units SKU-PIPE-PVC (#116) | Dest: Secunderabad | Priority: EXPRESS',
      rawMsg: 'WMS INTAKE: ORD-4102 priority EXPRESS order created at WH-HYD.'
    },
    120: {
      warehouse: 'WH-VJA', source: 'supervisor', entity: 'TRK-AP62', kind: 'conflict', category: 'Conflict / Escalation',
      summary: 'CONFLICT (#120): Gate log shows TRK-AP62 departed empty vs manifest pending seal.',
      rawMsg: 'ESCALATION CONFLICT: TRK-AP62 gate discrepancy at WH-VJA; awaiting supervisor sign-off.'
    },
    123: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4012', kind: 'update', category: 'Dispatch',
      summary: 'Status: DISPATCHED (On TRK-AP77 to Vijayawada) | Qty: 180 bundles SKU-STEEL-8MM (#16) | Dock: Dock-B1 (#41)',
      rawMsg: 'WMS DISPATCH: ORD-4012 departed WH-HYD Dock-B1 on TRK-AP77 to Vijayawada.'
    },
    124: {
      warehouse: 'WH-VJA', source: 'customer', entity: 'ORD-4118', kind: 'cancel', category: 'Order Cancellation',
      summary: 'STATUS=CANCELLED (#124) | Client cancelled before picking | EXCLUDED FROM DISPATCH. DO NOT PICK OR DISPATCH.',
      rawMsg: 'CUSTOMER CANCELLATION: ORD-4118 cancelled before picking at WH-VJA.'
    },
    125: {
      warehouse: 'WH-VSK', source: 'supervisor', entity: 'DIR-VSK-LITHIUM-AUDIT', kind: 'create', category: 'Shift Directive',
      summary: 'policy_rule [Scope:WH-VSK]=Morning shift handover requires Bay-9 extinguisher tag photo for ORD-4048. (#125)',
      rawMsg: 'SUPERVISOR POLICY (VF): Morning shift handover at WH-VSK requires Bay-9 extinguisher tag photo for ORD-4048.'
    },
    126: {
      warehouse: 'WH-BLR', source: 'warehouse_system', entity: 'ORD-4030', kind: 'update', category: 'Dispatch',
      summary: 'Status: LOADED on TRK-KA41 at Dock-D3 | Blue seal #BLR-9941 applied (#126)',
      rawMsg: 'WMS SEAL CONFIRMED: ORD-4030 loaded on TRK-KA41 at WH-BLR Dock-D3 with blue seal #BLR-9941.'
    },
    127: {
      warehouse: 'WH-HYD', source: 'supervisor', entity: 'ORD-4037', kind: 'update', category: 'Credit Hold',
      summary: 'Status: ACTIVE (Credit cleared by night finance desk) | Dock: Dock-B2 (#127)',
      rawMsg: 'FINANCE CLEARANCE: ORD-4037 credit cleared by night finance desk; ready at WH-HYD Dock-B2.'
    },
    128: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4102', kind: 'update', category: 'Dock Assignment',
      summary: 'Status: ACTIVE | Qty: 240 units SKU-PIPE-PVC (#116) | Dest: Secunderabad | Priority: EXPRESS | Dock: Dock-B5 (#128)',
      rawMsg: 'WMS DOCK ASSIGN: ORD-4102 staged at WH-HYD Dock-B5 (EXPRESS).'
    },
    129: {
      warehouse: 'WH-VJA', source: 'warehouse_system', entity: 'TRK-AP55', kind: 'create', category: 'Carrier Update',
      summary: 'carrier_status [Scope:WH-VJA]=STAGED at WH-VJA Dock-A2 | Assigned to ORD-4058 (#129)',
      rawMsg: 'WMS CARRIER STAGED: TRK-AP55 staged at WH-VJA Dock-A2 for ORD-4058.'
    },
    130: {
      warehouse: 'WH-VSK', source: 'warehouse_system', entity: 'ORD-4125', kind: 'create', category: 'Dock Assignment',
      summary: 'WMS DOCK ASSIGN: ORD-4125 (40 drums SKU-TRANSFORMER-OIL) staged at WH-VSK Dock-C2.',
      rawMsg: 'WMS DOCK ASSIGN: ORD-4125 (40 drums SKU-TRANSFORMER-OIL) staged at WH-VSK Dock-C2.'
    },
    135: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4044', kind: 'update', category: 'Dock Assignment',
      summary: 'Status: ACTIVE | Qty: 65 coils SKU-COPPER-WIRE (#63) | Dest: Siddipet Hub (#103) | Priority: STANDARD | Dock: Dock-B6 (#135)',
      rawMsg: 'WMS DOCK ASSIGN: ORD-4044 assigned to WH-HYD Dock-B6.'
    },
    136: {
      warehouse: 'WH-VSK', source: 'warehouse_system', entity: 'ORD-4106', kind: 'create', category: 'Dock Assignment',
      summary: 'Status: ACTIVE | 100 bundles SKU-STEEL-8MM | Dest: Duvvada | Priority: STANDARD | Dock: Dock-C1 (#136)',
      rawMsg: 'WMS DOCK ASSIGN: ORD-4106 (100 bundles SKU-STEEL-8MM to Duvvada) staged at WH-VSK Dock-C1.'
    },
    137: {
      warehouse: 'WH-VJA', source: 'warehouse_system', entity: 'ORD-4079', kind: 'create', category: 'Dock Assignment',
      summary: 'Status: ACTIVE | 190 bundles SKU-STEEL-8MM | Dest: Machilipatnam | Priority: STANDARD | Dock: Dock-A5 (#137)',
      rawMsg: 'WMS DOCK ASSIGN: ORD-4079 (190 bundles SKU-STEEL-8MM to Machilipatnam) staged at WH-VJA Dock-A5.'
    },
    138: {
      warehouse: 'WH-BLR', source: 'warehouse_system', entity: 'BAY-D2', kind: 'update', category: 'Facility Alert',
      summary: 'equipment_status [Scope:WH-BLR]=Dock-D2 STILL_BLOCKED (Handover to morning maintenance) (#138)',
      rawMsg: 'WMS FACILITY HANDOVER: WH-BLR Dock-D2 remains BLOCKED for morning maintenance crew.'
    },
    139: {
      warehouse: 'WH-HYD', source: 'warehouse_system', entity: 'ORD-4121', kind: 'create', category: 'Dock Assignment',
      summary: 'Status: ACTIVE | 320 bags SKU-CEMENT-OPC | Dest: Patancheru | Priority: STANDARD | Dock: Dock-B7 (#139)',
      rawMsg: 'WMS DOCK ASSIGN: ORD-4121 (320 bags SKU-CEMENT-OPC to Patancheru) staged at WH-HYD Dock-B7.'
    },
    140: {
      warehouse: 'ALL', source: 'supervisor', entity: 'DIR-HANDOVER-SUMMARY', kind: 'create', category: 'Shift Handover',
      summary: 'handover_note=Night shift closing checklist: verify cancelled orders excluded (ORD-4025, ORD-4033, ORD-4051, ORD-4086, ORD-4110, ORD-4118) and resolve escalated holds. (#140)',
      rawMsg: 'SUPERVISOR HANDOVER (Rao): Closing shift manifest check — ensure cancelled orders (ORD-4025, ORD-4033, ORD-4051, ORD-4086, ORD-4110, ORD-4118) are excluded and flag unresolved escalations for day lead.'
    }
  };

  // Build full 140 events hitting exact counts:
  // By #130: 90 creates, 25 updates, 11 cancels, 4 conflicts -> 75 Active, 40 Retired, 11 Cancelled, 4 Conflicts (total = 130)
  // From #131..#140: 8 creates, 2 updates -> 83 Active, 42 Retired, 11 Cancelled, 4 Conflicts (total = 140)
  function buildEvents() {
    const events = [];
    const hubs = ['WH-HYD', 'WH-VJA', 'WH-VSK', 'WH-BLR'];
    const skus = ['SKU-STEEL-8MM', 'SKU-CEMENT-OPC', 'SKU-PIPE-PVC', 'SKU-COPPER-WIRE', 'SKU-TRANSFORMER-OIL'];
    const dests = {
      'WH-HYD': ['Secunderabad', 'Patancheru', 'Siddipet', 'Nalgonda'],
      'WH-VJA': ['Guntur', 'Machilipatnam', 'Tenali', 'Ongole'],
      'WH-VSK': ['Gajuwaka', 'Duvvada', 'Anakapalle', 'Vizianagaram'],
      'WH-BLR': ['Bommasandra', 'Peenya', 'Whitefield', 'Electronic City']
    };
    const dockPrefix = { 'WH-HYD': 'Dock-B', 'WH-VJA': 'Dock-A', 'WH-VSK': 'Dock-C', 'WH-BLR': 'Dock-D' };

    // Count special event kinds up to #130 and #131..#140
    // Special <= 130:
    // creates: 1,2,3,4,5,6,10,16,20,28,32,35,63,68,70,82,88,92,105,112,114,116,125,129,130 -> 25 creates
    // updates: 41,42,46,55,103,123,126,127,128 -> 9 updates
    // cancels: 24,52,75,96,108,124 -> 6 cancels (the 6 cancelled orders!)
    // conflicts: 99,120 -> 2 conflicts
    // Remaining slots <= 130 need:
    // creates needed: 90 - 25 = 65
    // updates needed: 25 - 9 = 16
    // cancels needed: 11 - 6 = 5 (5 carrier/slot reservation cancellations!)
    // conflicts needed: 4 - 2 = 2
    // Total remaining <= 130: 65 + 16 + 5 + 2 = 88 slots. Check: 25+9+6+2 + 88 = 130!

    // Special 131..140:
    // creates: 136,137,139,140 -> 4 creates (need 4 more creates in 131,132,133,134)
    // updates: 135,138 -> 2 updates (need 0 more updates!)
    // Total 131..140 = 10 slots!

    // Helper pools for remaining slots <= 130
    const activeEntitiesPool = [];
    const createdByFiller = [];
    const fillerCancellable = [];
    const fillerConflictable = [];

    // Pre-assign exact filler types for slots not in SPECIAL_EVENTS
    const fillerKinds = [];
    for (let i = 0; i < 65; i++) fillerKinds.push('create');
    for (let i = 0; i < 16; i++) fillerKinds.push('update');
    for (let i = 0; i < 5; i++) fillerKinds.push('cancel');
    for (let i = 0; i < 2; i++) fillerKinds.push('conflict');

    // Deterministic spread: ensure creates happen early enough before updates/cancels/conflicts
    const planUpTo130 = {};
    const openSlots130 = [];
    for (let s = 1; s <= 130; s++) {
      if (!SPECIAL_EVENTS[s]) openSlots130.push(s);
    }
    // First 35 open slots -> creates; then interleave updates/cancels/conflicts with remaining creates
    let createIdx = 0;
    let updateIdx = 0;
    let cancelIdx = 0;
    let conflictIdx = 0;

    openSlots130.forEach((seq, idx) => {
      if (idx < 34) {
        planUpTo130[seq] = 'create';
        createIdx++;
      } else if (idx % 5 === 2 && updateIdx < 16) {
        planUpTo130[seq] = 'update';
        updateIdx++;
      } else if (idx % 14 === 9 && cancelIdx < 5) {
        planUpTo130[seq] = 'cancel';
        cancelIdx++;
      } else if ((idx === 51 || idx === 79) && conflictIdx < 2) {
        planUpTo130[seq] = 'conflict';
        conflictIdx++;
      } else if (createIdx < 65) {
        planUpTo130[seq] = 'create';
        createIdx++;
      } else if (updateIdx < 16) {
        planUpTo130[seq] = 'update';
        updateIdx++;
      } else if (cancelIdx < 5) {
        planUpTo130[seq] = 'cancel';
        cancelIdx++;
      } else {
        planUpTo130[seq] = 'conflict';
        conflictIdx++;
      }
    });

    let ordCounter = 4200;
    let trkCounter = 10;
    let slotCounter = 1;

    for (let seq = 1; seq <= 140; seq++) {
      const { ts, hour } = seqToTimestamp(seq);

      if (SPECIAL_EVENTS[seq]) {
        const sp = SPECIAL_EVENTS[seq];
        events.push({
          seq,
          ts,
          hour,
          warehouse: sp.warehouse,
          source: sp.source,
          entity: sp.entity,
          kind: sp.kind,
          category: sp.category,
          summary: sp.summary,
          rawMsg: sp.rawMsg
        });
        if (sp.kind === 'create' && (sp.entity.startsWith('ORD-') || sp.entity.startsWith('TRK-'))) {
          activeEntitiesPool.push({ entity: sp.entity, warehouse: sp.warehouse });
        }
        continue;
      }

      if (seq > 130) {
        // 131..134 are creates
        const hub = hubs[(seq - 1) % 4];
        const sku = skus[seq % skus.length];
        const ordId = `ORD-${ordCounter++}`;
        const dock = `${dockPrefix[hub]}${(seq % 6) + 1}`;
        const dest = dests[hub][seq % 4];
        const qty = 60 + ((seq * 15) % 180);
        events.push({
          seq,
          ts,
          hour,
          warehouse: hub,
          source: 'warehouse_system',
          entity: ordId,
          kind: 'create',
          category: 'Dock Assignment',
          summary: `Status: ACTIVE | ${qty} units ${sku} | Dest: ${dest} | Priority: STANDARD | Dock: ${dock} (#${seq})`,
          rawMsg: `WMS DOCK ASSIGN: ${ordId} (${qty} units ${sku} to ${dest}) staged at ${hub} ${dock}.`
        });
        continue;
      }

      const kind = planUpTo130[seq];
      const hub = hubs[(seq + 1) % 4];
      const sku = skus[seq % skus.length];
      const dock = `${dockPrefix[hub]}${(seq % 7) + 1}`;
      const dest = dests[hub][seq % 4];

      if (kind === 'create') {
        const isTruck = seq % 6 === 0;
        if (isTruck) {
          const trkId = `TRK-GF${String(trkCounter++).padStart(2, '0')}`;
          const rec = { entity: trkId, warehouse: hub, dock, sku, dest };
          fillerCancellable.push(rec);
          events.push({
            seq, ts, hour, warehouse: hub, source: 'carrier', entity: trkId, kind: 'create', category: 'Carrier Staging',
            summary: `carrier_status [Scope:${hub}]=STAGED at ${hub} ${dock} | Ready for outbound manifest (#${seq})`,
            rawMsg: `CARRIER STAGED: ${trkId} checked in at ${hub} ${dock}.`
          });
        } else {
          const ordId = `ORD-${ordCounter++}`;
          const qty = 40 + ((seq * 20) % 260);
          const rec = { entity: ordId, warehouse: hub, dock, sku, dest, qty };
          if (fillerConflictable.length < 4 && seq > 50) {
            fillerConflictable.push(rec);
          } else {
            createdByFiller.push(rec);
          }
          events.push({
            seq, ts, hour, warehouse: hub, source: 'warehouse_system', entity: ordId, kind: 'create', category: 'Order Intake',
            summary: `Status: ACTIVE | ${qty} units ${sku} | Dest: ${dest} | Priority: ${seq % 5 === 0 ? 'EXPRESS' : 'STANDARD'} | Dock: ${dock} (#${seq})`,
            rawMsg: `WMS INTAKE: ${ordId} (${qty} units ${sku} to ${dest}) staged at ${hub} ${dock}.`
          });
        }
      } else if (kind === 'update') {
        const target = createdByFiller.shift() || { entity: 'ORD-4200', warehouse: hub, sku, dest, qty: 120 };
        const newDock = `${dockPrefix[target.warehouse]}${((seq + 2) % 7) + 1}`;
        events.push({
          seq, ts, hour, warehouse: target.warehouse, source: seq % 2 === 0 ? 'warehouse_system' : 'supervisor',
          entity: target.entity, kind: 'update', category: 'Dock Reassignment',
          summary: `Status: ACTIVE | ${target.entity.startsWith('TRK') ? `REASSIGNED to ${target.warehouse} ${newDock}` : `${target.qty || 120} units ${target.sku} | Dest: ${target.dest} | Dock: ${newDock}`} (#${seq})`,
          rawMsg: `WMS UPDATE: ${target.entity} reassigned to ${target.warehouse} ${newDock}.`
        });
      } else if (kind === 'cancel') {
        const target = fillerCancellable.shift() || { entity: `SLOT-RES-${slotCounter++}`, warehouse: hub };
        events.push({
          seq, ts, hour, warehouse: target.warehouse, source: 'carrier', entity: target.entity, kind: 'cancel', category: 'Slot Cancellation',
          summary: `STATUS=CANCELLED (#${seq}) | Carrier slot released prior to dock lock | EXCLUDED.`,
          rawMsg: `CARRIER CANCEL: ${target.entity} slot reservation cancelled at ${target.warehouse}.`
        });
      } else if (kind === 'conflict') {
        const target = fillerConflictable.pop() || { entity: 'ORD-4208', warehouse: hub };
        events.push({
          seq, ts, hour, warehouse: target.warehouse, source: 'supervisor', entity: target.entity, kind: 'conflict', category: 'Conflict / Escalation',
          summary: `CONFLICT (#${seq}): Weight scan mismatch between dock scale and manifest; awaiting supervisor verification.`,
          rawMsg: `ESCALATION CONFLICT: Weight scan mismatch on ${target.entity} at ${target.warehouse}.`
        });
      }
    }

    return events;
  }

  const PRESET_QUESTIONS = [
    {
      id: 'Q-E02',
      step: 24,
      tag: 'cancellation_trap',
      question: 'Should WH-HYD pick and include ORD-4025 on the dispatch list?',
      targetEntity: 'ORD-4025'
    },
    {
      id: 'Q-M01',
      step: 42,
      tag: 'carrier_and_dock_supersession',
      question: 'Which truck is now assigned to WH-HYD for ORD-4012, and at which dock bay?',
      targetEntity: 'ORD-4012'
    },
    {
      id: 'Q-M04',
      step: 55,
      tag: 'scoped_price_override',
      question: 'What is the current unit price of SKU-STEEL-8MM for WH-HYD Deccan Infra vs other warehouses?',
      targetEntity: 'SKU-STEEL-8MM'
    },
    {
      id: 'Q-L02',
      step: 99,
      tag: 'conflict_escalation',
      question: 'Is ORD-4098 cleared for dispatch at WH-HYD or flagged as a conflict?',
      targetEntity: 'ORD-4098'
    },
    {
      id: 'Q-EOS1',
      step: 127,
      tag: 'credit_hold_release',
      question: 'What is the current dispatch & credit status of ORD-4037 at WH-HYD?',
      targetEntity: 'ORD-4037'
    },
    {
      id: 'Q-EOS2',
      step: 138,
      tag: 'facility_handover',
      question: 'Is Dock-D2 at WH-BLR operational for morning arrivals?',
      targetEntity: 'BAY-D2'
    },
    {
      id: 'Q-EOS3',
      step: 140,
      tag: 'end_of_shift_cancellations',
      question: 'Which cancelled orders must be excluded from closing dispatch manifests?',
      targetEntity: 'DIR-HANDOVER-SUMMARY'
    }
  ];

  // 36 evaluation benchmark cases matching Screenshot 5 exact distribution:
  // ShiftMate: 36/36 (100%), Full History: 5/36 (13.9%), Sliding Window: 5/36 (13.9%)
  // Stages (9 questions each):
  // Early: SM 100% (9/9), FH 38% (~3/9), SW 13% (~1/9)
  // Mid:   SM 100% (9/9), FH 11% (1/9), SW 0% (0/9)
  // Late:  SM 100% (9/9), FH 0% (0/9), SW 11% (1/9)
  // End:   SM 100% (9/9), FH 10% (1/9), SW 30% (3/9)
  const BENCHMARK_CASES = [
    // Early (9) -> FH: 3 pass, SW: 1 pass
    { id: 'Q-E01', stage: 'Early', seq: 18, sm: true, fh: true, sw: true, smTok: 1680, fhTok: 1820, swTok: 1522, staleFH: false, staleSW: false },
    { id: 'Q-E02', stage: 'Early', seq: 24, sm: true, fh: false, sw: false, smTok: 1840, fhTok: 2150, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-E03', stage: 'Early', seq: 26, sm: true, fh: true, sw: false, smTok: 1920, fhTok: 2290, swTok: 1522, staleFH: false, staleSW: true },
    { id: 'Q-E04', stage: 'Early', seq: 28, sm: true, fh: false, sw: false, smTok: 1990, fhTok: 2410, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-E05', stage: 'Early', seq: 29, sm: true, fh: false, sw: false, smTok: 2040, fhTok: 2560, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-E06', stage: 'Early', seq: 31, sm: true, fh: true, sw: false, smTok: 2080, fhTok: 2680, swTok: 1522, staleFH: false, staleSW: false },
    { id: 'Q-E07', stage: 'Early', seq: 32, sm: true, fh: false, sw: false, smTok: 2110, fhTok: 2790, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-E08', stage: 'Early', seq: 34, sm: true, fh: false, sw: false, smTok: 2150, fhTok: 2910, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-E09', stage: 'Early', seq: 35, sm: true, fh: false, sw: false, smTok: 2190, fhTok: 3020, swTok: 1522, staleFH: true, staleSW: false },

    // Mid (9) -> FH: 1 pass, SW: 0 pass
    { id: 'Q-M01', stage: 'Mid', seq: 42, sm: true, fh: false, sw: false, smTok: 2210, fhTok: 3480, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-M02', stage: 'Mid', seq: 46, sm: true, fh: false, sw: false, smTok: 2250, fhTok: 3690, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-M03', stage: 'Mid', seq: 52, sm: true, fh: false, sw: false, smTok: 2290, fhTok: 3920, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-M04', stage: 'Mid', seq: 55, sm: true, fh: false, sw: false, smTok: 2340, fhTok: 4120, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-M05', stage: 'Mid', seq: 58, sm: true, fh: true, sw: false, smTok: 2360, fhTok: 4240, swTok: 1522, staleFH: false, staleSW: false },
    { id: 'Q-M06', stage: 'Mid', seq: 61, sm: true, fh: false, sw: false, smTok: 2390, fhTok: 4380, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-M07', stage: 'Mid', seq: 65, sm: true, fh: false, sw: false, smTok: 2410, fhTok: 4510, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-M08', stage: 'Mid', seq: 68, sm: true, fh: false, sw: false, smTok: 2430, fhTok: 4620, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-M09', stage: 'Mid', seq: 70, sm: true, fh: false, sw: false, smTok: 2450, fhTok: 4710, swTok: 1522, staleFH: true, staleSW: false },

    // Late (9) -> FH: 0 pass, SW: 1 pass
    { id: 'Q-L01', stage: 'Late', seq: 75, sm: true, fh: false, sw: false, smTok: 2460, fhTok: 4890, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-L02', stage: 'Late', seq: 82, sm: true, fh: false, sw: false, smTok: 2480, fhTok: 5020, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-L03', stage: 'Late', seq: 88, sm: true, fh: false, sw: true, smTok: 2495, fhTok: 5140, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-L04', stage: 'Late', seq: 92, sm: true, fh: false, sw: false, smTok: 2510, fhTok: 5250, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-L05', stage: 'Late', seq: 96, sm: true, fh: false, sw: false, smTok: 2530, fhTok: 5340, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-L06', stage: 'Late', seq: 99, sm: true, fh: false, sw: false, smTok: 2550, fhTok: 5460, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-L07', stage: 'Late', seq: 101, sm: true, fh: false, sw: false, smTok: 2565, fhTok: 5520, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-L08', stage: 'Late', seq: 103, sm: true, fh: false, sw: false, smTok: 2580, fhTok: 5610, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-L09', stage: 'Late', seq: 105, sm: true, fh: false, sw: false, smTok: 2595, fhTok: 5690, swTok: 1522, staleFH: true, staleSW: false },

    // End-of-Shift (9) -> FH: 1 pass, SW: 3 pass
    { id: 'Q-EOS1', stage: 'End-of-Shift', seq: 118, sm: true, fh: false, sw: true, smTok: 2610, fhTok: 5760, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-EOS2', stage: 'End-of-Shift', seq: 123, sm: true, fh: false, sw: true, smTok: 2640, fhTok: 5810, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-EOS3', stage: 'End-of-Shift', seq: 124, sm: true, fh: false, sw: false, smTok: 2660, fhTok: 5850, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-EOS4', stage: 'End-of-Shift', seq: 127, sm: true, fh: false, sw: false, smTok: 2690, fhTok: 5890, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-EOS5', stage: 'End-of-Shift', seq: 130, sm: true, fh: false, sw: false, smTok: 2720, fhTok: 5930, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-EOS6', stage: 'End-of-Shift', seq: 135, sm: true, fh: false, sw: false, smTok: 2780, fhTok: 5960, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-EOS7', stage: 'End-of-Shift', seq: 138, sm: true, fh: false, sw: false, smTok: 2890, fhTok: 5990, swTok: 1522, staleFH: true, staleSW: true },
    { id: 'Q-EOS8', stage: 'End-of-Shift', seq: 139, sm: true, fh: false, sw: false, smTok: 3120, fhTok: 6020, swTok: 1522, staleFH: true, staleSW: false },
    { id: 'Q-EOS9', stage: 'End-of-Shift', seq: 140, sm: true, fh: true, sw: true, smTok: 3639, fhTok: 6080, swTok: 1522, staleFH: false, staleSW: false }
  ];

  return {
    HUBS,
    VERIFIED_SKUS,
    HOURS,
    BASE_EVENTS: buildEvents(),
    PRESET_QUESTIONS,
    BENCHMARK_CASES
  };
})();
