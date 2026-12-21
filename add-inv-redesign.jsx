// Add inventory — redesign options. Static mocks; same tokens as Inventory v3.
const AIR_SER = [
  { sku: 'CRK-MOTOG-64-BLK', desc: 'Motorola Moto G Play 64GB — Black', serial: '356789104421883', cost: 79.99 },
  { sku: 'CRK-MOTOG-64-BLK', desc: 'Motorola Moto G Play 64GB — Black', serial: '356789104421891', cost: 79.99 },
  { sku: 'CRK-A15-128-BLU', desc: 'Samsung Galaxy A15 128GB — Blue', serial: '351234098877120', cost: 109.00 },
];
const AIR_NON = [
  { sku: 'ACC-CASE-A15', desc: 'Galaxy A15 Clear Case', qty: 12, cost: 4.10 },
  { sku: 'CRK-SIM-STD', desc: 'Cricket SIM Kit', qty: 25, cost: 1.50 },
];
const airM = (n) => '$' + n.toFixed(2);
const airSerUnits = AIR_SER.length, airNonUnits = AIR_NON.reduce((a, r) => a + r.qty, 0);
const airCost = AIR_SER.reduce((a, r) => a + r.cost, 0) + AIR_NON.reduce((a, r) => a + r.qty * r.cost, 0);
const AirI = ({ i, s = 4 }) => <span className={`w-${s} h-${s} inline-flex flex-shrink-0`} aria-hidden="true">{Icon[i]}</span>;
const airTh = 'px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold text-text-3 whitespace-nowrap';
const airTd = 'px-3 py-2.5';

const AIR_TONE = {
  ser: { label: 'Serialized', fg: 'var(--p-sage-700, #0F6B52)', bg: 'rgba(22,139,106,0.10)', bd: 'rgba(22,139,106,0.28)', dot: '#168B6A' },
  non: { label: 'Non-serialized', fg: 'var(--p-orange-700, #9A3A12)', bg: 'rgba(228,85,38,0.09)', bd: 'rgba(228,85,38,0.26)', dot: '#E45526' },
};

// Page header — no panel: back + title left, actions right.
function AirHeader() {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <button type="button" aria-label="Back to My inventory" className="w-10 h-10 -ml-2 grid place-items-center rounded-lg text-text-2 hover:bg-surface hover:text-text-1"><AirI i="back" s={5} /></button>
      <div className="min-w-0">
        <h1 className="m-0 text-[22px] font-bold tracking-tight-3 text-text-1 leading-tight">Inventory</h1>
        <p className="m-0 mt-0.5 text-[12.5px] text-text-2">Stage devices, then intake them in one batch</p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <button type="button" className="h-10 px-3.5 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 inline-flex items-center gap-2 hover:border-border-strong"><AirI i="upload" />Batch import</button>
        <button type="button" className="h-10 px-3.5 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 inline-flex items-center gap-2 hover:border-border-strong"><AirI i="plus" />Add manually</button>
      </div>
    </div>
  );
}

// Table group — title left, coloured type pill + count on the right.
function AirGroup({ kind, rows, titlePos = 'right' }) {
  const t = AIR_TONE[kind];
  const ser = kind === 'ser';
  const units = ser ? rows.length : rows.reduce((a, r) => a + r.qty, 0);
  const TABLE = (
      <table className="w-full text-[12px]">
        <thead><tr>
          <th className={airTh + ' text-left pl-4'}>SKU</th>
          <th className={airTh + ' text-left'}>Product description</th>
          {ser && <th className={airTh + ' text-left'}>Serial #</th>}
          <th className={airTh + ' text-right'}>Qty</th>
          <th className={airTh + ' text-right'}>Product cost</th>
          <th className={airTh + ' text-right pr-4'}><span className="sr-only">Action</span></th>
        </tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-border-soft">
              <td className={airTd + ' pl-4 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.sku}</td>
              <td className={airTd + ' text-[13px] font-semibold text-text-1'}>{r.desc}</td>
              {ser && <td className={airTd + ' font-mono tabular-nums text-text-1'}>{r.serial}</td>}
              <td className={airTd + ' text-right tabular-nums font-bold text-text-1'}>{ser ? 1 : r.qty}</td>
              <td className={airTd + ' text-right tabular-nums text-text-2'}>{airM(r.cost)}</td>
              <td className="px-2 pr-3 py-1.5 text-right"><button type="button" aria-label="Remove" className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-3 hover:text-qp-red hover:bg-qp-red/5"><AirI i="trash" /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
  );
  const label = (
    <h2 className={'m-0 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ' + (ser ? 'text-qp-sage' : 'text-qp-red font-bold')}>
      <span className="tabular-nums">{String(units).padStart(2, '0')}</span> {t.label}
    </h2>
  );
  const card = (head) => (
    <section className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden">
      {head}
      {TABLE}
    </section>
  );
  // B — title sits outside the card, above it
  if (titlePos === 'outside') return (
    <div className="flex flex-col gap-2">
      <div className="px-1 flex items-baseline gap-2">
        <h2 className={'m-0 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ' + (ser ? 'text-qp-sage' : 'text-qp-red font-bold')}>{t.label}</h2>
        <span className="text-[11px] text-text-3 tabular-nums">·</span>
        <span className="text-[11.5px] text-text-2 tabular-nums"><b className="text-text-1 font-semibold">{units}</b> {units === 1 ? 'unit' : 'units'}</span>
      </div>
      {card(null)}
    </div>
  );
  return card(<div className={'px-4 py-2 flex items-center border-b border-border-soft ' + (titlePos === 'left' ? 'justify-start' : 'justify-end')}>{label}</div>);
}

const AirIntakeBtn = ({ full }) => (
  <button type="button" className={'h-11 px-5 rounded-xl bg-qp-red text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 shadow-qp-btn ' + (full ? 'w-full' : '')}>
    <AirI i="check" />Intake devices ({airSerUnits + airNonUnits})
  </button>
);
const AirClear = () => <button type="button" className="h-11 px-4 rounded-xl text-[13px] font-semibold text-text-2 hover:text-text-1 hover:bg-surface-2">Clear</button>;
const airStats = [['Serialized', airSerUnits, 'ser'], ['Non-serialized', airNonUnits, 'non'], ['Batch cost', airM(airCost)]];

// A — Docked bar: one white strip, stats inline with type dots, actions right.
function AirReadyA() {
  return (
    <div className="bg-surface border border-border-soft rounded-xl shadow-qp-md px-4 py-3 flex items-center gap-6">
      {airStats.map(([k, v, tone]) => (
        <div key={k} className="flex items-center gap-2">
          {tone && <span className="w-2 h-2 rounded-full" style={{ background: AIR_TONE[tone].dot }} />}
          <span className="text-[12px] text-text-2">{k}</span>
          <b className={'tabular-nums text-text-1 ' + (tone ? 'text-[15px]' : 'text-[17px] font-extrabold')}>{v}</b>
        </div>
      ))}
      <div className="ml-auto flex items-center gap-2"><AirClear /><AirIntakeBtn /></div>
    </div>
  );
}
// B — Summary card in a right column (tables left).
function AirReadyB() {
  return (
    <aside className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-border-soft text-[10px] font-bold uppercase tracking-wider text-text-3">Ready to intake</div>
      <div className="p-4 flex flex-col gap-2.5">
        {airStats.slice(0, 2).map(([k, v, tone]) => (
          <div key={k} className="flex items-center gap-2 text-[13px]">
            <span className="w-2 h-2 rounded-full" style={{ background: AIR_TONE[tone].dot }} />
            <span className="flex-1 text-text-2">{k}</span><b className="tabular-nums text-text-1">{v}</b>
          </div>
        ))}
        <div className="pt-3 mt-1 border-t border-border-soft flex items-baseline justify-between">
          <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-text-1">Batch cost</span>
          <b className="text-[22px] font-extrabold tracking-tight-3 tabular-nums text-text-1">{airM(airCost)}</b>
        </div>
      </div>
      <div className="px-4 pb-4 flex flex-col gap-2"><AirIntakeBtn full /><button type="button" className="h-9 text-[12.5px] font-semibold text-text-2 hover:text-text-1">Clear batch</button></div>
    </aside>
  );
}
// C — Floating dark pill, centred over the page bottom.
function AirReadyC() {
  return (
    <div className="mx-auto w-max max-w-full rounded-2xl bg-qp-black text-white shadow-qp-lg pl-5 pr-2 py-2 flex items-center gap-5">
      <span className="text-[13px]"><b className="tabular-nums">{airSerUnits + airNonUnits}</b> <span className="text-white/60">units staged</span></span>
      <span className="w-px h-6 bg-white/15" />
      <span className="text-[13px]"><span className="text-white/60">Batch cost</span> <b className="tabular-nums">{airM(airCost)}</b></span>
      <button type="button" className="h-10 px-3.5 rounded-xl text-[13px] font-semibold text-white/70 hover:text-white">Clear</button>
      <button type="button" className="h-10 px-4 rounded-xl bg-qp-red text-white text-[13px] font-bold inline-flex items-center gap-2"><AirI i="check" />Intake devices ({airSerUnits + airNonUnits})</button>
    </div>
  );
}
// D — Stat tiles + action: three equal tiles, batch cost emphasised.
function AirReadyD() {
  return (
    <div className="bg-surface border border-border-soft rounded-xl shadow-qp-sm p-3 flex items-stretch gap-3">
      {airStats.map(([k, v, tone]) => (
        <div key={k} className="flex-1 rounded-lg px-4 py-2.5" style={tone ? { background: AIR_TONE[tone].bg } : { background: 'var(--p-surface-100, #F3F0EA)' }}>
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tone ? AIR_TONE[tone].fg : 'var(--p-surface-600, #57534A)' }}>{k}</div>
          <div className={'tabular-nums text-text-1 leading-tight mt-0.5 ' + (tone ? 'text-[20px] font-bold' : 'text-[20px] font-extrabold')}>{v}</div>
        </div>
      ))}
      <div className="flex items-center gap-2 pl-1"><AirClear /><AirIntakeBtn /></div>
    </div>
  );
}

// B1 — Segmented strip: counts | batch cost | attached Intake segment
function AirReadyB1() {
  return (
    <div className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden flex items-stretch">
      <div className="flex items-center gap-5 px-5 py-3 bg-surface-2 border-r border-border-soft">
        {[['ser', airSerUnits], ['non', airNonUnits]].map(([k, n]) => (
          <span key={k} className={'text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ' + (k === 'ser' ? 'text-qp-sage' : 'text-qp-red font-bold')}><span className="tabular-nums">{String(n).padStart(2, '0')}</span> {AIR_TONE[k].label}</span>
        ))}
      </div>
      <div className="flex-1 flex items-center gap-3 px-5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-text-3">Batch cost</span>
        <b className="text-[20px] font-extrabold tracking-tight-3 tabular-nums text-text-1">{airM(airCost)}</b>
      </div>
      <button type="button" className="px-4 text-[13px] font-semibold text-text-2 hover:text-text-1 border-l border-border-soft">Clear</button>
      <button type="button" className="px-6 bg-qp-red text-white text-[13.5px] font-bold inline-flex items-center gap-2"><AirI i="check" />Intake devices ({airSerUnits + airNonUnits})</button>
    </div>
  );
}
// B2 — Receipt line: label, key/value cells with dividers, link-style Clear
function AirReadyB2() {
  const cells = [['Serialized', airSerUnits], ['Non-serialized', airNonUnits], ['Total units', airSerUnits + airNonUnits], ['Batch cost', airM(airCost), true]];
  return (
    <div className="bg-surface border border-border-soft rounded-xl shadow-qp-sm px-4 py-3 flex items-center gap-4">
      <div className="flex items-stretch">
        {cells.map(([k, v, big], i) => (
          <div key={k} className={'px-4 ' + (i > 0 ? 'border-l border-border-soft' : 'pl-1')}>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">{k}</div>
            <div className={'tabular-nums text-text-1 mt-0.5 ' + (big ? 'text-[18px] font-extrabold' : 'text-[15px] font-bold')}>{v}</div>
          </div>
        ))}
      </div>
      <div className="ml-auto flex items-center gap-4">
        <button type="button" className="text-[12.5px] font-semibold text-text-2 hover:text-qp-red hover:underline">Clear batch</button>
        <AirIntakeBtn />
      </div>
    </div>
  );
}
// B3 — Highlight bar: one headline ("40 units ready"), breakdown underneath, cost + action right
function AirReadyB3() {
  return (
    <div className="rounded-xl border px-5 py-3.5 flex items-center gap-5" style={{ background: 'var(--app-qp-highlight, #FFF6E8)', borderColor: 'rgba(250,174,66,0.45)' }}>
      <span className="w-10 h-10 rounded-full bg-surface border border-border-soft grid place-items-center text-text-1 flex-shrink-0"><AirI i="box" s={5} /></span>
      <div className="min-w-0">
        <div className="text-[15px] font-bold tracking-tight-2 text-text-1"><span className="tabular-nums">{airSerUnits + airNonUnits}</span> units ready to intake</div>
        <div className="text-[12px] text-text-2 mt-0.5 tabular-nums">{airSerUnits} serialized · {airNonUnits} non-serialized</div>
      </div>
      <div className="ml-auto text-right">
        <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Batch cost</div>
        <div className="text-[20px] font-extrabold tracking-tight-3 tabular-nums text-text-1 leading-tight">{airM(airCost)}</div>
      </div>
      <span className="w-px h-10 bg-black/10" />
      <div className="flex items-center gap-2"><AirClear /><AirIntakeBtn /></div>
    </div>
  );
}
function AirReadyBSet() {
  const L = ({ id, note }) => <div className="flex items-baseline gap-2 mt-2"><span className="text-[11px] font-bold text-text-1">{id}</span><span className="text-[11.5px] text-text-2">{note}</span></div>;
  return (
    <div className="flex flex-col gap-2.5">
      <L id="B1" note="Segmented strip — Intake attached as the last segment" /><AirReadyB1 />
      <L id="B2" note="Receipt line — four labelled cells, link-style Clear" /><AirReadyB2 />
      <L id="B3" note="Highlight bar — one headline, cost + action on the right" /><AirReadyB3 />
    </div>
  );
}

function AirPage({ ready, side, titlePos }) {
  const tables = <div className="flex flex-col gap-4 min-w-0"><AirGroup kind="ser" rows={AIR_SER} titlePos={titlePos} /><AirGroup kind="non" rows={AIR_NON} titlePos={titlePos} /></div>;
  return (
    <div className="bg-bg p-6 flex flex-col gap-5" style={{ width: 1180 }}>
      <AirHeader />
      {side ? <div className="grid grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">{tables}{ready}</div> : <>{tables}{ready}</>}
    </div>
  );
}
function AirFrame({ x, y, id, title, note, children }) {
  return (
    <div className="absolute flex flex-col gap-3" style={{ left: x, top: y }} data-screen-label={id}>
      <div className="flex items-baseline gap-3">
        <span className="px-2 h-6 rounded-md bg-qp-black text-white text-[12px] font-bold inline-flex items-center">{id}</span>
        <span className="text-[18px] font-bold text-text-1">{title}</span>
        {note && <span className="text-[13px] text-text-2">{note}</span>}
      </div>
      <div className="rounded-xl overflow-hidden shadow-qp-lg ring-1 ring-black/5">{children}</div>
    </div>
  );
}

// ── Section-title alternatives (replace "Serialized / Non-serialized" headers) ──
const AirPill = ({ tone, children }) => { const t = AIR_TONE[tone]; return <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border text-[11px] font-bold whitespace-nowrap" style={{ color: t.fg, background: t.bg, borderColor: t.bd }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: t.dot }} />{children}</span>; };
const AirRowsSer = ({ typeCol }) => AIR_SER.map((r, i) => (
  <tr key={'s' + i} className="border-t border-border-soft">
    <td className={airTd + ' pl-4 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.sku}</td>
    <td className={airTd + ' text-[13px] font-semibold text-text-1'}>{r.desc}</td>
    {typeCol && <td className={airTd}><AirPill tone="ser">Serialized</AirPill></td>}
    <td className={airTd + ' font-mono tabular-nums text-text-1'}>{r.serial}</td>
    <td className={airTd + ' text-right tabular-nums font-bold text-text-1'}>1</td>
    <td className={airTd + ' text-right tabular-nums text-text-2'}>{airM(r.cost)}</td>
    <td className="px-2 pr-3 py-1.5 text-right"><span className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-3"><AirI i="trash" /></span></td>
  </tr>));
const AirRowsNon = ({ typeCol }) => AIR_NON.map((r, i) => (
  <tr key={'n' + i} className="border-t border-border-soft">
    <td className={airTd + ' pl-4 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.sku}</td>
    <td className={airTd + ' text-[13px] font-semibold text-text-1'}>{r.desc}</td>
    {typeCol && <td className={airTd}><AirPill tone="non">Non-serialized</AirPill></td>}
    <td className={airTd + ' text-text-3'}>—</td>
    <td className={airTd + ' text-right tabular-nums font-bold text-text-1'}>{r.qty}</td>
    <td className={airTd + ' text-right tabular-nums text-text-2'}>{airM(r.cost)}</td>
    <td className="px-2 pr-3 py-1.5 text-right"><span className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-3"><AirI i="trash" /></span></td>
  </tr>));
const AirHead = ({ typeCol }) => (
  <thead><tr>
    <th className={airTh + ' text-left pl-4'}>SKU</th><th className={airTh + ' text-left'}>Product description</th>
    {typeCol && <th className={airTh + ' text-left'}>Type</th>}
    <th className={airTh + ' text-left'}>Serial #</th><th className={airTh + ' text-right'}>Qty</th><th className={airTh + ' text-right'}>Product cost</th><th className={airTh + ' pr-4'}><span className="sr-only">Action</span></th>
  </tr></thead>);
const AirCard = ({ head, children }) => <section className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden">{head}<table className="w-full text-[12px]">{children}</table></section>;

// T1 — One table, tabs switch the view (no section titles at all)
function AirT1() {
  return (
    <AirCard head={
      <div className="px-3 pt-2 border-b border-border-soft flex items-end gap-1">
        {[['All', airSerUnits + airNonUnits, true], ['With serial #', airSerUnits], ['By quantity', airNonUnits]].map(([k, n, on]) => (
          <button key={k} type="button" className={'h-10 px-3 -mb-px border-b-2 text-[13px] font-semibold inline-flex items-center gap-2 ' + (on ? 'border-qp-red text-text-1' : 'border-transparent text-text-2 hover:text-text-1')}>
            {k}<span className={'min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold grid place-items-center tabular-nums ' + (on ? 'bg-qp-red text-white' : 'bg-surface-2 text-text-2')}>{n}</span>
          </button>))}
      </div>}>
      <AirHead /><tbody><AirRowsSer /><AirRowsNon /></tbody>
    </AirCard>);
}
// T2 — One table, a coloured Type column replaces the section titles
function AirT2() {
  return (
    <AirCard head={<div className="px-4 py-3 border-b border-border-soft flex items-center gap-2"><h2 className="m-0 flex-1 text-[14px] font-bold tracking-tight-2 text-text-1">Staged items</h2><AirPill tone="ser">{airSerUnits} serialized</AirPill><AirPill tone="non">{airNonUnits} by quantity</AirPill></div>}>
      <AirHead typeCol /><tbody><AirRowsSer typeCol /><AirRowsNon typeCol /></tbody>
    </AirCard>);
}
// T3 — One table, light group rows divide the two kinds
function AirT3() {
  const G = ({ tone, label, n }) => (
    <tr className="border-t border-border-soft bg-surface-2"><td colSpan={7} className="pl-4 pr-4 py-2">
      <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: AIR_TONE[tone].dot }} /><span className="text-[11px] font-bold uppercase tracking-wider text-text-2 flex-1">{label}</span><span className="text-[11.5px] tabular-nums text-text-2"><b className="text-text-1">{n}</b> units</span></div>
    </td></tr>);
  return (
    <AirCard head={null}>
      <AirHead /><tbody><G tone="ser" label="Tracked by serial number" n={airSerUnits} /><AirRowsSer /><G tone="non" label="Tracked by quantity" n={airNonUnits} /><AirRowsNon /></tbody>
    </AirCard>);
}
// T4 — Keep two cards, plain-language titles + one-line hint
function AirT4() {
  const H = ({ tone, title, hint, n }) => (
    <div className="px-4 py-3 border-b border-border-soft flex items-center gap-3">
      <span className="w-8 h-8 rounded-lg grid place-items-center flex-shrink-0" style={{ background: AIR_TONE[tone].bg, color: AIR_TONE[tone].dot }}><AirI i={tone === 'ser' ? 'phone' : 'box'} /></span>
      <div className="flex-1 min-w-0"><div className="text-[14px] font-bold tracking-tight-2 text-text-1">{title}</div><div className="text-[11.5px] text-text-2">{hint}</div></div>
      <AirPill tone={tone}>{n} units</AirPill>
    </div>);
  return (
    <div className="flex flex-col gap-4">
      <AirCard head={<H tone="ser" title="Phones & devices" hint="Each unit has its own serial / IMEI" n={airSerUnits} />}><AirHead /><tbody><AirRowsSer /></tbody></AirCard>
      <AirCard head={<H tone="non" title="Accessories & SIMs" hint="Counted by quantity, no serial" n={airNonUnits} />}><AirHead /><tbody><AirRowsNon /></tbody></AirCard>
    </div>);
}
function AirTitleIdeas() {
  const Box = ({ id, title, note, children }) => (
    <div className="flex flex-col gap-2.5" style={{ width: 1180 }}>
      <div className="flex items-baseline gap-3"><span className="px-2 h-6 rounded-md bg-qp-black text-white text-[12px] font-bold inline-flex items-center">{id}</span><span className="text-[16px] font-bold text-text-1">{title}</span><span className="text-[13px] text-text-2">{note}</span></div>
      <div className="bg-bg p-6 rounded-xl ring-1 ring-black/5 shadow-qp-lg">{children}</div>
    </div>);
  return (
    <div className="absolute grid grid-cols-2 gap-x-[120px] gap-y-14" style={{ left: 60, top: 2440 }}>
      <div className="col-span-2 -mb-6"><div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Table titles</div><h2 className="m-0 text-[28px] font-bold tracking-tight-3 text-text-1">Alternatives to “Serialized / Non-serialized”</h2></div>
      <Box id="T1" title="Tabs over one table" note="No titles; All · With serial # · By quantity"><AirT1 /></Box>
      <Box id="T2" title="Type column" note="One list; each row carries a coloured type pill"><AirT2 /></Box>
      <Box id="T3" title="Group rows" note="One table; light divider rows in plain words"><AirT3 /></Box>
      <Box id="T4" title="Plain-language cards" note="Two cards; friendly title, hint and icon"><AirT4 /></Box>
    </div>);
}

function AirBoard() {
  const W = 1180 + 120;
  return (
    <div className="absolute left-0 top-0" style={{ width: W * 2 + 80, height: 4000 }}>
      <AirFrame x={60} y={60} id="A" title="Docked bar" note="One strip under the tables; stats inline, actions right"><AirPage titlePos="left" ready={<AirReadyA />} /></AirFrame>
      <AirFrame x={60 + W} y={60} id="B" title="Titles outside the card" note="Three horizontal Ready-to-intake designs (B1–B3)"><AirPage titlePos="outside" ready={<AirReadyBSet />} /></AirFrame>
      <AirFrame x={60} y={1400} id="C" title="Floating action pill" note="Dark pill floats over the page bottom; quietest layout"><AirPage ready={<AirReadyC />} /></AirFrame>
      <AirFrame x={60 + W} y={1400} id="D" title="Stat tiles" note="Coloured tiles match the table type pills"><AirPage ready={<AirReadyD />} /></AirFrame>
      <AirTitleIdeas />
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<AirBoard />);
