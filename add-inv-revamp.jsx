// Add inventory — revamp directions (fresh). Static mocks on QPAY tokens.
const RV_SER = [
  { sku: 'CRK-MOTOG-64-BLK', desc: 'Motorola Moto G Play 64GB — Black', serial: '356789104421883', cost: 79.99, at: 'Just now' },
  { sku: 'CRK-MOTOG-64-BLK', desc: 'Motorola Moto G Play 64GB — Black', serial: '356789104421891', cost: 79.99, at: '1 min ago' },
  { sku: 'CRK-A15-128-BLU', desc: 'Samsung Galaxy A15 128GB — Blue', serial: '351234098877120', cost: 109.00, at: '3 min ago' },
];
const RV_NON = [
  { sku: 'ACC-CASE-A15', desc: 'Galaxy A15 Clear Case', qty: 12, cost: 4.10 },
  { sku: 'CRK-SIM-STD', desc: 'Cricket SIM Kit', qty: 25, cost: 1.50 },
];
const rvM = (n) => '$' + n.toFixed(2);
const RV_S = RV_SER.length, RV_N = RV_NON.reduce((a, r) => a + r.qty, 0), RV_T = RV_S + RV_N;
const RV_COST = RV_SER.reduce((a, r) => a + r.cost, 0) + RV_NON.reduce((a, r) => a + r.qty * r.cost, 0);
const RvI = ({ i, s = 4 }) => <span className={`w-${s} h-${s} inline-flex flex-shrink-0`} aria-hidden="true">{Icon[i]}</span>;
const rvLbl = 'text-[10px] font-semibold uppercase tracking-wider';
const rvTh = 'px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold text-text-3 whitespace-nowrap';
const RvBack = () => <button type="button" aria-label="Back" className="w-10 h-10 -ml-2 grid place-items-center rounded-lg text-text-2 hover:bg-surface hover:text-text-1"><RvI i="back" s={5} /></button>;
const RvPrimary = ({ children, full, lg }) => <button type="button" className={(lg ? 'h-12 px-6 text-[14px] ' : 'h-10 px-4 text-[13px] ') + 'rounded-xl bg-qp-red text-white font-bold inline-flex items-center justify-center gap-2 shadow-qp-btn ' + (full ? 'w-full' : '')}>{children}</button>;
const RvSecondary = ({ children, i }) => <button type="button" className="h-10 px-3.5 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 inline-flex items-center gap-2 hover:border-border-strong">{i && <RvI i={i} />}{children}</button>;
const RvTrash = () => <span className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-3 hover:text-qp-red"><RvI i="trash" /></span>;
const RvMode = ({ on }) => (
  <div className="inline-flex p-[3px] rounded-lg bg-surface-2 border border-border-soft">
    {['Serial / IMEI', 'Quantity'].map((k, i) => <span key={k} className={'px-3 h-8 inline-flex items-center rounded-md text-[12.5px] font-semibold ' + (i === on ? 'bg-surface text-text-1 shadow-qp-sm' : 'text-text-2')}>{k}</span>)}
  </div>
);
const RvScan = ({ big, placeholder = 'Scan or type serial / IMEI…' }) => (
  <div className={'flex items-center gap-2.5 rounded-xl border-2 border-qp-red bg-surface px-4 ring-4 ring-[rgba(185,35,29,0.08)] ' + (big ? 'h-14' : 'h-12')}>
    <span className="text-qp-red"><RvI i="scan" s={5} /></span>
    <span className={'flex-1 text-text-3 ' + (big ? 'text-[16px]' : 'text-[14px]')}>{placeholder}</span>
    <span className="w-px h-6 bg-qp-red/70 animate-pulse" />
    <span className="text-[11px] font-semibold text-text-3 px-2 h-6 rounded-md bg-surface-2 border border-border-soft inline-flex items-center">Enter ↵</span>
  </div>
);

// ───────── R1 · Workbench — composer stays open on the left, batch builds on the right ─────────
function RvR1() {
  return (
    <div className="bg-bg p-6 flex flex-col gap-5" style={{ width: 1240 }}>
      <div className="flex items-center gap-3"><RvBack /><div><h1 className="m-0 text-[24px] font-bold tracking-tight-3 text-text-1 leading-tight">Inventory</h1><p className="m-0 text-[12.5px] text-text-2">Add stock to Miami — Flagler</p></div>
        <div className="ml-auto"><RvSecondary i="upload">Batch import</RvSecondary></div></div>
      <div className="grid grid-cols-[400px_minmax(0,1fr)] gap-5 items-start">
        <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm p-5 flex flex-col gap-4 sticky top-6">
          <div className={rvLbl + ' text-text-3'}>Add item</div>
          <div>
            <div className="text-[12px] font-semibold text-text-2 mb-1.5">SKU</div>
            <div className="rounded-xl border border-border-soft bg-surface-2 p-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-surface border border-border-soft grid place-items-center text-text-2"><RvI i="phone" /></span>
              <div className="min-w-0 flex-1"><div className="text-[13px] font-semibold text-text-1 truncate">Moto G Play 64GB — Black</div><div className="text-[11px] font-mono text-text-2">CRK-MOTOG-64-BLK · {rvM(79.99)}</div></div>
              <span className="text-[12px] font-semibold text-qp-red">Change</span>
            </div>
          </div>
          <RvMode on={0} />
          <RvScan />
          <div className="text-[11.5px] text-text-2 leading-snug">Keep scanning — each serial is added instantly. Duplicates are blocked.</div>
          <div className="pt-4 border-t border-border-soft">
            <div className={rvLbl + ' text-text-3 mb-2'}>Last added</div>
            {RV_SER.slice(0, 2).map(r => (
              <div key={r.serial} className="flex items-center gap-2 py-1.5 text-[12px]"><span className="w-4 h-4 rounded-full bg-qp-sage/15 text-qp-sage grid place-items-center"><span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span></span><span className="font-mono text-text-1">{r.serial}</span><span className="ml-auto text-text-3">{r.at}</span></div>
            ))}
          </div>
        </section>
        <div className="flex flex-col gap-4 min-w-0">
          <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
            <div className="px-5 h-12 flex items-center gap-3 border-b border-border-soft">
              <h2 className="m-0 text-[14px] font-bold tracking-tight-2 text-text-1 flex-1">This batch</h2>
              <span className={rvLbl + ' text-qp-sage'}>{String(RV_S).padStart(2, '0')} Serialized</span><span className="step-bar" /><span className={rvLbl + ' text-text-2'}>{RV_N} Non-serialized</span>
            </div>
            <table className="w-full text-[12px]">
              <thead><tr><th className={rvTh + ' text-left pl-5'}>Item</th><th className={rvTh + ' text-left'}>Serial #</th><th className={rvTh + ' text-right'}>Qty</th><th className={rvTh + ' text-right'}>Cost</th><th className={rvTh + ' pr-4'} /></tr></thead>
              <tbody>
                {RV_SER.map((r, i) => (
                  <tr key={r.serial} className={'border-t border-border-soft ' + (i === 0 ? 'bg-qp-sage/[0.06]' : '')}>
                    <td className="px-3 pl-5 py-2.5"><div className="text-[13px] font-semibold text-text-1">{r.desc}</div><div className="text-[11px] font-mono text-text-3">{r.sku}</div></td>
                    <td className="px-3 font-mono tabular-nums text-text-1">{r.serial}</td><td className="px-3 text-right font-bold tabular-nums">1</td><td className="px-3 text-right tabular-nums text-text-2">{rvM(r.cost)}</td><td className="px-2 pr-3 text-right"><RvTrash /></td>
                  </tr>))}
                {RV_NON.map(r => (
                  <tr key={r.sku} className="border-t border-border-soft">
                    <td className="px-3 pl-5 py-2.5"><div className="text-[13px] font-semibold text-text-1">{r.desc}</div><div className="text-[11px] font-mono text-text-3">{r.sku}</div></td>
                    <td className="px-3 text-text-3">—</td><td className="px-3 text-right font-bold tabular-nums">{r.qty}</td><td className="px-3 text-right tabular-nums text-text-2">{rvM(r.cost)}</td><td className="px-2 pr-3 text-right"><RvTrash /></td>
                  </tr>))}
              </tbody>
            </table>
          </section>
          <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-md p-4 flex items-center gap-6">
            <div><div className={rvLbl + ' text-text-3'}>Units</div><div className="text-[20px] font-extrabold tabular-nums text-text-1 leading-tight">{RV_T}</div></div>
            <div><div className={rvLbl + ' text-text-3'}>Batch cost</div><div className="text-[20px] font-extrabold tabular-nums text-text-1 leading-tight">{rvM(RV_COST)}</div></div>
            <div className="ml-auto flex items-center gap-2"><button type="button" className="h-10 px-4 text-[13px] font-semibold text-text-2">Clear</button><RvPrimary><RvI i="check" />Intake {RV_T} units</RvPrimary></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ───────── R2 · Receipt — one centred column, scan bar on top, the batch reads like a receipt ─────────
function RvR2() {
  const Group = ({ dot, label, n }) => (
    <div className="flex items-center gap-2 px-6 pt-4 pb-1.5"><span className="w-1.5 h-1.5 rounded-full" style={{ background: dot }} /><span className={rvLbl + ' text-text-2 flex-1'}>{label}</span><span className="text-[11.5px] text-text-3 tabular-nums">{n} units</span></div>
  );
  const Line = ({ title, meta, qty, cost }) => (
    <div className="px-6 py-2.5 flex items-center gap-4 group">
      <div className="min-w-0 flex-1"><div className="text-[13.5px] font-semibold text-text-1 truncate">{title}</div><div className="text-[11.5px] font-mono text-text-3 truncate">{meta}</div></div>
      <span className="text-[12.5px] text-text-2 tabular-nums w-14 text-right">× {qty}</span>
      <span className="text-[13.5px] font-semibold tabular-nums text-text-1 w-20 text-right">{rvM(cost)}</span>
      <RvTrash />
    </div>
  );
  return (
    <div className="bg-bg p-6" style={{ width: 1240 }}>
      <div className="mx-auto flex flex-col gap-5" style={{ maxWidth: 820 }}>
        <div className="flex items-center gap-3"><RvBack /><h1 className="m-0 text-[24px] font-bold tracking-tight-3 text-text-1">Inventory</h1><div className="ml-auto flex gap-2"><RvSecondary i="upload">Batch import</RvSecondary></div></div>
        <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between"><span className={rvLbl + ' text-text-3'}>Add to batch</span><RvMode on={0} /></div>
          <RvScan big placeholder="Scan a serial, IMEI or SKU barcode…" />
          <div className="flex items-center gap-2 text-[12px] text-text-2"><span>Adding as</span><span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-surface-2 border border-border-soft text-text-1 font-semibold">Moto G Play 64GB — Black<span className="text-text-3">▾</span></span><span className="text-text-3">· SKU detected automatically when you scan a barcode</span></div>
        </section>
        <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-md overflow-hidden">
          <div className="px-6 pt-5 pb-1 flex items-baseline"><h2 className="m-0 text-[16px] font-bold tracking-tight-2 text-text-1 flex-1">Batch</h2><span className="text-[12px] text-text-2">Started 2:14 PM · Miami — Flagler</span></div>
          <Group dot="#168B6A" label="Serialized" n={RV_S} />
          {RV_SER.map(r => <Line key={r.serial} title={r.desc} meta={r.serial} qty={1} cost={r.cost} />)}
          <Group dot="#E45526" label="Non-serialized" n={RV_N} />
          {RV_NON.map(r => <Line key={r.sku} title={r.desc} meta={r.sku} qty={r.qty} cost={r.qty * r.cost} />)}
          <div className="mx-6 mt-3 border-t border-dashed border-border-strong" />
          <div className="px-6 py-4 flex flex-col gap-1.5">
            <div className="flex justify-between text-[12.5px] text-text-2"><span>{RV_T} units · {RV_SER.length + RV_NON.length} lines</span><span /></div>
            <div className="flex items-baseline justify-between"><span className="text-[12px] font-bold uppercase tracking-[0.04em] text-text-1">Batch cost</span><b className="text-[26px] font-extrabold tracking-tight-3 tabular-nums text-text-1">{rvM(RV_COST)}</b></div>
          </div>
          <div className="px-6 pb-6 flex items-center gap-3"><button type="button" className="h-12 px-4 text-[13px] font-semibold text-text-2">Clear batch</button><div className="flex-1"><RvPrimary full lg><RvI i="check" />Intake {RV_T} units into stock</RvPrimary></div></div>
        </section>
      </div>
    </div>
  );
}

// ───────── R3 · Two steps — 01 ADD ITEMS (scan-first) → 02 REVIEW & INTAKE ─────────
function RvStepper({ at }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-3 whitespace-nowrap">
      <span className={at === 1 ? 'text-qp-red font-bold' : 'text-qp-sage'}>01 Add items</span><span className="step-bar" /><span className={at === 2 ? 'text-qp-red font-bold' : ''}>02 Review &amp; intake</span>
    </div>
  );
}
function RvR3a() {
  return (
    <div className="bg-bg p-6 flex flex-col gap-5" style={{ width: 1240 }}>
      <div className="flex items-center gap-3"><RvBack /><div><h1 className="m-0 text-[24px] font-bold tracking-tight-3 text-text-1 leading-tight">Inventory</h1><div className="mt-1"><RvStepper at={1} /></div></div><div className="ml-auto"><RvSecondary i="upload">Batch import</RvSecondary></div></div>
      <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm p-6">
        <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3"><h2 className="m-0 text-[18px] font-bold tracking-tight-2 text-text-1 flex-1">What are you adding?</h2><RvMode on={0} /></div>
            <div className="rounded-xl border border-border-soft bg-surface-2 p-3 flex items-center gap-3"><span className="w-9 h-9 rounded-lg bg-surface border border-border-soft grid place-items-center text-text-2"><RvI i="phone" /></span><div className="flex-1"><div className="text-[13px] font-semibold text-text-1">Moto G Play 64GB — Black</div><div className="text-[11px] font-mono text-text-2">CRK-MOTOG-64-BLK · cost {rvM(79.99)}</div></div><span className="text-[12px] font-semibold text-qp-red">Change SKU</span></div>
            <RvScan big />
            <div className="flex flex-wrap gap-1.5">{RV_SER.map(r => <span key={r.serial} className="inline-flex items-center gap-1.5 h-7 pl-2.5 pr-1.5 rounded-full bg-qp-sage/10 border border-qp-sage/25 text-[12px] font-mono text-text-1">{r.serial}<span className="w-4 h-4 inline-flex text-text-3">{Icon.close}</span></span>)}</div>
          </div>
          <aside className="rounded-xl bg-surface-2 border border-border-soft p-4 flex flex-col gap-3">
            <div className={rvLbl + ' text-text-3'}>In this batch</div>
            {[['Serialized', RV_S, '#168B6A'], ['Non-serialized', RV_N, '#E45526']].map(([k, n, c]) => <div key={k} className="flex items-center gap-2 text-[13px]"><span className="w-2 h-2 rounded-full" style={{ background: c }} /><span className="flex-1 text-text-2">{k}</span><b className="tabular-nums text-text-1">{n}</b></div>)}
            <div className="pt-3 border-t border-border-soft flex items-baseline justify-between"><span className="text-[12px] font-bold uppercase tracking-[0.04em] text-text-1">Batch cost</span><b className="text-[20px] font-extrabold tabular-nums">{rvM(RV_COST)}</b></div>
            <RvPrimary full>Review {RV_T} units →</RvPrimary>
          </aside>
        </div>
      </section>
    </div>
  );
}
function RvR3b() {
  const Card = ({ dot, label, rows, ser }) => (
    <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
      <div className="px-5 h-11 flex items-center gap-2 border-b border-border-soft"><span className="w-1.5 h-1.5 rounded-full" style={{ background: dot }} /><span className={rvLbl + ' text-text-2 flex-1'}>{label}</span><span className="text-[12px] font-semibold text-qp-red">Edit</span></div>
      {rows.map((r, i) => (
        <div key={i} className="px-5 py-2.5 flex items-center gap-4 border-t border-border-soft first:border-t-0">
          <div className="min-w-0 flex-1"><div className="text-[13px] font-semibold text-text-1 truncate">{r.desc}</div><div className="text-[11px] font-mono text-text-3">{ser ? r.serial : r.sku}</div></div>
          <span className="text-[12.5px] tabular-nums text-text-2">× {ser ? 1 : r.qty}</span><span className="text-[13px] font-semibold tabular-nums w-20 text-right">{rvM(ser ? r.cost : r.cost * r.qty)}</span>
        </div>))}
    </section>
  );
  return (
    <div className="bg-bg p-6 flex flex-col gap-5" style={{ width: 1240 }}>
      <div className="flex items-center gap-3"><RvBack /><div><h1 className="m-0 text-[24px] font-bold tracking-tight-3 text-text-1 leading-tight">Inventory</h1><div className="mt-1"><RvStepper at={2} /></div></div></div>
      <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <div className="flex flex-col gap-4"><Card dot="#168B6A" label={`Serialized · ${RV_S} units`} rows={RV_SER} ser /><Card dot="#E45526" label={`Non-serialized · ${RV_N} units`} rows={RV_NON} /></div>
        <aside className="bg-surface border border-border-soft rounded-2xl shadow-qp-md p-5 flex flex-col gap-3 sticky top-6">
          <div className={rvLbl + ' text-text-3'}>Intake summary</div>
          <div className="flex justify-between text-[13px] text-text-2"><span>Units</span><b className="text-text-1 tabular-nums">{RV_T}</b></div>
          <div className="flex justify-between text-[13px] text-text-2"><span>Branch</span><b className="text-text-1">Miami — Flagler</b></div>
          <div className="pt-3 border-t border-border-soft flex items-baseline justify-between"><span className="text-[12px] font-bold uppercase tracking-[0.04em]">Batch cost</span><b className="text-[24px] font-extrabold tabular-nums">{rvM(RV_COST)}</b></div>
          <RvPrimary full lg><RvI i="check" />Intake into stock</RvPrimary>
          <button type="button" className="h-9 text-[12.5px] font-semibold text-text-2">← Back to adding</button>
        </aside>
      </div>
    </div>
  );
}

function RvFrame({ x, y, id, title, why, children }) {
  return (
    <div className="absolute flex flex-col gap-3" style={{ left: x, top: y, width: 1240 }} data-screen-label={id}>
      <div className="flex items-baseline gap-3"><span className="px-2 h-6 rounded-md bg-qp-black text-white text-[12px] font-bold inline-flex items-center">{id}</span><span className="text-[20px] font-bold text-text-1">{title}</span></div>
      <p className="m-0 text-[13.5px] text-text-2 max-w-[900px] leading-snug">{why}</p>
      <div className="rounded-2xl overflow-hidden shadow-qp-lg ring-1 ring-black/5">{children}</div>
    </div>
  );
}
function RvBoard() {
  const X2 = 60 + 1240 + 120;
  return (
    <div className="absolute left-0 top-0" style={{ width: X2 + 1300, height: 2300 }}>
      <RvFrame x={60} y={60} id="R1" title="Workbench" why="Adding never hides behind a drawer: the composer stays open on the left (pick SKU once, keep scanning), the batch grows on the right with the newest row tinted. Fastest for counters doing big deliveries."><RvR1 /></RvFrame>
      <RvFrame x={X2} y={60} id="R2" title="Receipt" why="One calm centred column. A big always-focused scan bar on top; the batch reads like a receipt grouped into Serialized / Non-serialized, with the total and a single full-width Intake at the end."><RvR2 /></RvFrame>
      <RvFrame x={60} y={1160} id="R3 · step 1" title="Two steps — Add items" why="Separates building from committing using the POS stepper. Step 1 is scan-first with live chips and a running summary; nothing else competes for attention."><RvR3a /></RvFrame>
      <RvFrame x={X2} y={1160} id="R3 · step 2" title="Two steps — Review & intake" why="Step 2 is a read-only review grouped by type with Edit links, and one confirm action in a sticky summary — mirrors the carrier Review steps."><RvR3b /></RvFrame>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<RvBoard />);
