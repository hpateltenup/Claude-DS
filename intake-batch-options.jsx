// Intake batch — options for the staged-items + intake area only. Header and Add manually / Batch import flow unchanged (Inventory v3).
const IB_SER = [
  { sku: 'CRK-MOTOG-64-BLK', desc: 'Motorola Moto G Play 64GB — Black', serial: '356789104421883', cost: 79.99 },
  { sku: 'CRK-MOTOG-64-BLK', desc: 'Motorola Moto G Play 64GB — Black', serial: '356789104421891', cost: 79.99 },
  { sku: 'CRK-A15-128-BLU', desc: 'Samsung Galaxy A15 128GB — Blue', serial: '351234098877120', cost: 109.00 },
];
const IB_NON = [
  { sku: 'ACC-CASE-A15', desc: 'Galaxy A15 Clear Case', qty: 12, cost: 4.10 },
  { sku: 'CRK-SIM-STD', desc: 'Cricket SIM Kit', qty: 25, cost: 1.50 },
];
const ibM = (n) => '$' + n.toFixed(2);
const IB_S = IB_SER.length, IB_N = IB_NON.reduce((a, r) => a + r.qty, 0), IB_T = IB_S + IB_N;
const IB_SC = IB_SER.reduce((a, r) => a + r.cost, 0), IB_NC = IB_NON.reduce((a, r) => a + r.qty * r.cost, 0), IB_C = IB_SC + IB_NC;
const IbI = ({ i, s = 4 }) => <span className={`w-${s} h-${s} inline-flex flex-shrink-0`} aria-hidden="true">{Icon[i]}</span>;
const ibTh = 'px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold text-text-3 whitespace-nowrap';
const ibTd = 'px-3 py-2.5';
const ibLbl = 'text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap';
const IbTitle = ({ kind, n, after }) => (
  <span className="inline-flex items-baseline gap-2">
    <span className={ibLbl + ' ' + (kind === 'ser' ? 'text-qp-sage' : 'text-qp-red font-bold')}>{kind === 'ser' ? 'Serialized' : 'Non-serialized'}</span>
    {after !== false && <><span className="text-[11px] text-text-3">·</span><span className="text-[11.5px] text-text-2 tabular-nums"><b className="text-text-1 font-semibold">{n}</b> units</span></>}
  </span>
);
const IbTrash = () => <span className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-3 hover:text-qp-red hover:bg-qp-red/5"><IbI i="trash" /></span>;
const IbPager = ({ n }) => (
  <div className="px-4 py-2 border-t border-border-soft flex items-center gap-3 text-[11.5px] text-text-3">
    <span className="tabular-nums">1–{n} of {n} rows</span><span className="ml-auto">Per page</span>
    <span className="h-7 px-2 rounded-md border border-border-soft bg-surface text-text-1 inline-flex items-center">10 ▾</span><span className="tabular-nums">1 / 1</span>
  </div>
);
function IbSerTable() {
  return (
    <table className="w-full text-[12px]">
      <thead><tr><th className={ibTh + ' text-left pl-4'}>SKU</th><th className={ibTh + ' text-left'}>Product description</th><th className={ibTh + ' text-left'}>Serial #</th><th className={ibTh + ' text-right'}>Qty</th><th className={ibTh + ' text-right'}>Product cost</th><th className={ibTh + ' text-right pr-4'}>Action</th></tr></thead>
      <tbody>{IB_SER.map(r => (
        <tr key={r.serial} className="border-t border-border-soft">
          <td className={ibTd + ' pl-4 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.sku}</td><td className={ibTd + ' text-[13px] font-semibold text-text-1'}>{r.desc}</td>
          <td className={ibTd + ' font-mono tabular-nums text-text-1'}>{r.serial}</td><td className={ibTd + ' text-right font-bold tabular-nums'}>1</td>
          <td className={ibTd + ' text-right tabular-nums text-text-2'}>{ibM(r.cost)}</td><td className="px-2 pr-3 py-1.5 text-right"><IbTrash /></td>
        </tr>))}</tbody>
    </table>
  );
}
function IbNonTable() {
  return (
    <table className="w-full text-[12px]">
      <thead><tr><th className={ibTh + ' text-left pl-4'}>SKU</th><th className={ibTh + ' text-left'}>Product description</th><th className={ibTh + ' text-right'}>Qty</th><th className={ibTh + ' text-right'}>Product cost</th><th className={ibTh + ' text-right pr-4'}>Action</th></tr></thead>
      <tbody>{IB_NON.map(r => (
        <tr key={r.sku} className="border-t border-border-soft">
          <td className={ibTd + ' pl-4 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.sku}</td><td className={ibTd + ' text-[13px] font-semibold text-text-1'}>{r.desc}</td>
          <td className={ibTd + ' text-right font-bold tabular-nums'}>{r.qty}</td><td className={ibTd + ' text-right tabular-nums text-text-2'}>{ibM(r.cost)}</td><td className="px-2 pr-3 py-1.5 text-right"><IbTrash /></td>
        </tr>))}</tbody>
    </table>
  );
}
const IbCard = ({ children, className = '' }) => <section className={'bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden ' + className}>{children}</section>;
const IbIntakeBtn = () => <button type="button" className="h-10 px-4 rounded-lg bg-qp-red text-white text-[13px] font-bold inline-flex items-center gap-1.5 shadow-qp-btn whitespace-nowrap"><IbI i="check" />Intake devices ({IB_T})</button>;
const IbClear = () => <button type="button" className="h-10 px-4 rounded-lg text-[13px] font-semibold text-text-2 hover:text-text-1 hover:bg-surface-2">Clear</button>;

// Existing v3 header — unchanged in every option.
function IbHeader() {
  return (
    <header className="flex items-center gap-3">
      <button type="button" aria-label="Back" className="w-10 h-10 -ml-2 grid place-items-center rounded-lg text-text-2"><IbI i="back" s={5} /></button>
      <div><h1 className="m-0 text-[26px] font-bold tracking-tight-3 text-text-1 leading-tight">Inventory</h1><p className="m-0 mt-0.5 text-[12.5px] text-text-2">Stage devices, then intake them in one batch</p></div>
      <div className="ml-auto flex gap-2">
        <button type="button" className="h-10 px-3.5 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 inline-flex items-center gap-2"><IbI i="upload" />Batch import</button>
        <button type="button" className="h-10 px-3.5 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 inline-flex items-center gap-2"><IbI i="plus" />Add manually</button>
      </div>
    </header>
  );
}

// O1 — Current (B + B3) for reference
function IbO1() {
  return <>
    <div className="flex flex-col gap-2"><div className="px-1"><IbTitle kind="ser" n={IB_S} /></div><IbCard><IbSerTable /><IbPager n={IB_S} /></IbCard></div>
    <div className="flex flex-col gap-2"><div className="px-1"><IbTitle kind="non" n={IB_N} /></div><IbCard><IbNonTable /><IbPager n={IB_NON.length} /></IbCard></div>
    <div className="rounded-xl border px-5 py-3.5 flex items-center gap-5" style={{ background: 'linear-gradient(var(--app-qp-highlight), var(--app-qp-highlight)), var(--p-surface-0)', borderColor: 'rgba(250,174,66,0.45)' }}>
      <span className="w-10 h-10 rounded-full bg-surface border border-border-soft grid place-items-center"><IbI i="box" s={5} /></span>
      <div><div className="text-[15px] font-bold text-text-1">{IB_T} units ready to intake</div><div className="text-[12px] text-text-2">{IB_S} serialized · {IB_N} non-serialized</div></div>
      <div className="ml-auto text-right"><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Batch cost</div><div className="text-[20px] font-extrabold tabular-nums">{ibM(IB_C)}</div></div>
      <span className="w-px h-10 bg-black/10" /><div className="flex gap-1.5"><IbClear /><IbIntakeBtn /></div>
    </div>
  </>;
}
// O2 — One batch card: both tables inside, intake docked as the card footer
function IbO2() {
  return (
    <IbCard>
      <div className="px-4 pt-3.5 pb-2"><IbTitle kind="ser" n={IB_S} /></div><IbSerTable /><IbPager n={IB_S} />
      <div className="px-4 pt-5 pb-2 border-t border-border-soft"><IbTitle kind="non" n={IB_N} /></div><IbNonTable /><IbPager n={IB_NON.length} />
      <div className="px-4 py-3 border-t border-border-soft bg-surface-2 flex items-center gap-6">
        <div><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Total units</div><div className="text-[18px] font-bold tabular-nums leading-tight">{IB_T}</div></div>
        <div><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Batch cost</div><div className="text-[18px] font-extrabold tabular-nums leading-tight">{ibM(IB_C)}</div></div>
        <div className="ml-auto flex gap-1.5"><IbClear /><IbIntakeBtn /></div>
      </div>
    </IbCard>
  );
}
// O3 — Tabs switch the two tables; intake stays in the card footer
function IbO3() {
  return (
    <IbCard>
      <div className="px-3 border-b border-border-soft flex items-end gap-1">
        {[['ser', IB_S, true], ['non', IB_N]].map(([k, n, on]) => (
          <span key={k} className={'h-11 px-3 -mb-px border-b-2 inline-flex items-center gap-2 ' + (on ? 'border-qp-red' : 'border-transparent')}>
            <span className={ibLbl + ' ' + (on ? 'text-text-1 font-bold' : 'text-text-3')}>{k === 'ser' ? 'Serialized' : 'Non-serialized'}</span>
            <span className={'min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold grid place-items-center tabular-nums ' + (on ? 'bg-qp-red text-white' : 'bg-surface-2 text-text-2')}>{n}</span>
          </span>))}
      </div>
      <IbSerTable /><IbPager n={IB_S} />
      <div className="px-4 py-3 border-t border-border-soft flex items-center gap-4">
        <span className="text-[13px] text-text-2"><b className="text-text-1 tabular-nums">{IB_T}</b> units · Batch cost <b className="text-text-1 tabular-nums">{ibM(IB_C)}</b></span>
        <div className="ml-auto flex gap-1.5"><IbClear /><IbIntakeBtn /></div>
      </div>
    </IbCard>
  );
}
// O4 — Accordion sections (DS VAccordion: chevron right) with subtotal in the header
function IbO4() {
  const Head = ({ kind, n, sub, open }) => (
    <div className={'px-4 h-12 flex items-center gap-3 ' + (open ? 'border-b border-border-soft' : '')}>
      <IbTitle kind={kind} n={n} />
      <span className="ml-auto text-[12px] text-text-2">Subtotal <b className="text-text-1 tabular-nums">{ibM(sub)}</b></span>
      <span className={'w-4 h-4 inline-flex text-text-3 ' + (open ? 'rotate-180' : '')}>{Icon.chevronDown}</span>
    </div>);
  return <>
    <IbCard><Head kind="ser" n={IB_S} sub={IB_SC} open /><IbSerTable /></IbCard>
    <IbCard><Head kind="non" n={IB_N} sub={IB_NC} /></IbCard>
    <div className="bg-surface border border-border-soft rounded-xl shadow-qp-md px-4 py-3 flex items-center gap-5">
      <span className="text-[13px] text-text-2"><b className="text-text-1 tabular-nums">{IB_T}</b> units ready</span>
      <span className="w-px h-6 bg-border-soft" />
      <span className="text-[13px] text-text-2">Batch cost <b className="text-[16px] text-text-1 tabular-nums">{ibM(IB_C)}</b></span>
      <div className="ml-auto flex gap-1.5"><IbClear /><IbIntakeBtn /></div>
    </div>
  </>;
}
// O5 — Two tables with a subtotal row each; slim white intake bar with the grand total
function IbO5() {
  const Sub = ({ label, units, cost }) => (
    <div className="px-4 py-2.5 border-t border-border-soft bg-surface-2 flex items-center text-[12px] text-text-2">
      <span>{label}</span><span className="ml-auto tabular-nums"><b className="text-text-1">{units}</b> units</span><span className="w-px h-4 bg-border-soft mx-3" /><span className="tabular-nums">Subtotal <b className="text-text-1">{ibM(cost)}</b></span><span className="w-[52px]" />
    </div>);
  return <>
    <div className="flex flex-col gap-2"><div className="px-1"><IbTitle kind="ser" after={false} /></div><IbCard><IbSerTable /><Sub label="Serialized" units={IB_S} cost={IB_SC} /></IbCard></div>
    <div className="flex flex-col gap-2"><div className="px-1"><IbTitle kind="non" after={false} /></div><IbCard><IbNonTable /><Sub label="Non-serialized" units={IB_N} cost={IB_NC} /></IbCard></div>
    <div className="bg-surface border border-border-soft rounded-xl shadow-qp-md px-5 py-3 flex items-center gap-4">
      <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Ready to intake</div>
      <div className="ml-auto flex items-baseline gap-2"><span className="text-[12px] text-text-2 tabular-nums">{IB_T} units ·</span><b className="text-[20px] font-extrabold tabular-nums">{ibM(IB_C)}</b></div>
      <span className="w-px h-8 bg-border-soft" /><div className="flex gap-1.5"><IbClear /><IbIntakeBtn /></div>
    </div>
  </>;
}


// O6 — Grouped by SKU: one row per SKU; serials shown as chips inside the row, quantity as a value
function IbO6() {
  const groups = Object.values(IB_SER.reduce((a, r) => { (a[r.sku] = a[r.sku] || { sku: r.sku, desc: r.desc, cost: r.cost, serials: [] }).serials.push(r.serial); return a; }, {}));
  const Chip = ({ s }) => <span className="inline-flex items-center gap-1 h-6 pl-2 pr-1 rounded-md bg-surface-2 border border-border-soft font-mono text-[11px] text-text-1 tabular-nums">{s}<span className="w-3.5 h-3.5 inline-flex text-text-3">{Icon.close}</span></span>;
  return (
    <IbCard>
      <div className="px-4 h-12 flex items-center gap-3 border-b border-border-soft">
        <h2 className="m-0 text-[14px] font-bold tracking-tight-2 text-text-1 flex-1">Batch</h2>
        <span className={ibLbl + ' text-qp-sage'}>{String(IB_S).padStart(2, '0')} Serialized</span><span className="step-bar" /><span className={ibLbl + ' text-qp-red font-bold'}>{IB_N} Non-serialized</span>
      </div>
      <table className="w-full text-[12px]">
        <thead><tr><th className={ibTh + ' text-left pl-4'}>SKU</th><th className={ibTh + ' text-left'}>Product description</th><th className={ibTh + ' text-left'}>Serial # / Qty</th><th className={ibTh + ' text-right'}>Units</th><th className={ibTh + ' text-right'}>Subtotal</th><th className={ibTh + ' text-right pr-4'}>Action</th></tr></thead>
        <tbody>
          {groups.map(g => (
            <tr key={g.sku} className="border-t border-border-soft align-top">
              <td className={ibTd + ' pl-4 pt-3 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{g.sku}</td>
              <td className={ibTd + ' pt-3'}><div className="text-[13px] font-semibold text-text-1">{g.desc}</div><div className={ibLbl + ' text-qp-sage mt-1'}>Serialized</div></td>
              <td className={ibTd}><div className="flex flex-wrap gap-1.5">{g.serials.map(s => <Chip key={s} s={s} />)}</div></td>
              <td className={ibTd + ' pt-3 text-right font-bold tabular-nums'}>{g.serials.length}</td>
              <td className={ibTd + ' pt-3 text-right tabular-nums text-text-2'}>{ibM(g.cost * g.serials.length)}</td>
              <td className="px-2 pr-3 py-1.5 text-right"><IbTrash /></td>
            </tr>))}
          {IB_NON.map(r => (
            <tr key={r.sku} className="border-t border-border-soft align-top">
              <td className={ibTd + ' pl-4 pt-3 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.sku}</td>
              <td className={ibTd + ' pt-3'}><div className="text-[13px] font-semibold text-text-1">{r.desc}</div><div className={ibLbl + ' text-qp-red font-bold mt-1'}>Non-serialized</div></td>
              <td className={ibTd + ' pt-3 text-text-2'}>× {r.qty} <span className="text-text-3">@ {ibM(r.cost)}</span></td>
              <td className={ibTd + ' pt-3 text-right font-bold tabular-nums'}>{r.qty}</td>
              <td className={ibTd + ' pt-3 text-right tabular-nums text-text-2'}>{ibM(r.cost * r.qty)}</td>
              <td className="px-2 pr-3 py-1.5 text-right"><IbTrash /></td>
            </tr>))}
        </tbody>
      </table>
      <div className="px-4 py-3 border-t border-border-soft bg-surface-2 flex items-center gap-6">
        <div><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Total units</div><div className="text-[18px] font-bold tabular-nums leading-tight">{IB_T}</div></div>
        <div><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Batch cost</div><div className="text-[18px] font-extrabold tabular-nums leading-tight">{ibM(IB_C)}</div></div>
        <div className="ml-auto flex gap-1.5"><IbClear /><IbIntakeBtn /></div>
      </div>
    </IbCard>
  );
}

// O7 — Same card pattern as My inventory / SKUs: toolbar (search + actions) lives inside the card,
// page header keeps only back + title. Both tables + intake footer in the same card.
function IbHeaderTitleOnly() {
  return (
    <header className="flex items-center gap-3">
      <button type="button" aria-label="Back" className="w-10 h-10 -ml-2 grid place-items-center rounded-lg text-text-2"><IbI i="back" s={5} /></button>
      <div><h1 className="m-0 text-[26px] font-bold tracking-tight-3 text-text-1 leading-tight">Inventory</h1><p className="m-0 mt-0.5 text-[12.5px] text-text-2">Stage devices, then intake them in one batch</p></div>
    </header>
  );
}
function IbO7({ search }) {
  const secBtn = 'inv-btn-sec !h-10';
  return (
    <IbCard>
      <div className="px-3 py-2.5 border-b border-border-soft flex items-center gap-2">
        {search ? (
          <label className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-border-soft bg-surface-2 flex items-center gap-2 text-text-3">
            <IbI i="search" /><span className="text-[13px] truncate">Search SKU, description, or serial #</span>
          </label>
        ) : <span className="flex-1 min-w-0 pl-1 text-[13px] text-text-2">Add devices with Batch import or Add manually</span>}
        <button type="button" className={secBtn}><IbI i="upload" />Batch import</button>
        <button type="button" className={secBtn}><IbI i="plus" />Add manually</button>
      </div>
      <div className="px-4 pt-3.5 pb-2"><IbTitle kind="ser" n={IB_S} /></div><IbSerTable /><IbPager n={IB_S} />
      <div className="px-4 pt-5 pb-2 border-t border-border-soft"><IbTitle kind="non" n={IB_N} /></div><IbNonTable /><IbPager n={IB_NON.length} />
      <div className="px-4 py-3 border-t border-border-soft bg-surface-2 flex items-center gap-6">
        <div><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Total units</div><div className="text-[18px] font-bold tabular-nums leading-tight">{IB_T}</div></div>
        <div><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Batch cost</div><div className="text-[18px] font-extrabold tabular-nums leading-tight">{ibM(IB_C)}</div></div>
        <div className="ml-auto flex gap-1.5"><IbClear /><IbIntakeBtn /></div>
      </div>
    </IbCard>
  );
}

function IbPage({ children, header = <IbHeader /> }) {
  return <div className="bg-bg p-6 flex flex-col gap-5" style={{ width: 1140 }}>{header}{children}</div>;
}
function IbFrame({ x, y, id, title, note, children }) {
  return (
    <div className="absolute flex flex-col gap-2.5" style={{ left: x, top: y }} data-screen-label={id}>
      <div className="flex items-baseline gap-3"><span className="px-2 h-6 rounded-md bg-qp-black text-white text-[12px] font-bold inline-flex items-center">{id}</span><span className="text-[18px] font-bold text-text-1">{title}</span><span className="text-[13px] text-text-2">{note}</span></div>
      <div className="rounded-xl overflow-hidden shadow-qp-lg ring-1 ring-black/5">{children}</div>
    </div>
  );
}
function IbBoard() {
  const C = 60 + 1140 + 100;
  return (
    <div className="absolute left-0 top-0" style={{ width: C * 2 + 1240, height: 2900 }}>
      <IbFrame x={60} y={60} id="O1" title="Current" note="Option B tables + B3 bar (reference)"><IbPage><IbO1 /></IbPage></IbFrame>
      <IbFrame x={C} y={60} id="O2" title="One batch card" note="Both tables in one card, intake docked as its footer"><IbPage><IbO2 /></IbPage></IbFrame>
      <IbFrame x={C * 2} y={60} id="O3" title="Tabbed table" note="Serialized / Non-serialized as tabs, intake in footer"><IbPage><IbO3 /></IbPage></IbFrame>
      <IbFrame x={60} y={1000} id="O4" title="Accordion sections" note="Collapsible groups with subtotal; chevron right (DS)"><IbPage><IbO4 /></IbPage></IbFrame>
      <IbFrame x={C} y={1000} id="O5" title="Subtotals per table" note="Each table ends with its subtotal; slim total bar"><IbPage><IbO5 /></IbPage></IbFrame>
      <IbFrame x={60} y={1940} id="O7" title="Toolbar inside the card" note="Actions in the card's top bar, helper text, no search"><IbPage header={<IbHeaderTitleOnly />}><IbO7 /></IbPage></IbFrame>
      <IbFrame x={C} y={1940} id="O7b" title="Toolbar + search" note="Same as O7 with search — for large batches (40+ rows)"><IbPage header={<IbHeaderTitleOnly />}><IbO7 search /></IbPage></IbFrame>
      <IbFrame x={C * 2} y={1000} id="O6" title="Grouped by SKU" note="One row per SKU — serials as removable chips, quantity inline"><IbPage><IbO6 /></IbPage></IbFrame>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<IbBoard />);
