// Activation Review — compaction-only options. Same markup as activation.jsx
// Step 6; only spacings / grid columns / consent placement change.

// ─── Mock matching the live wizard's variables ──────────────────────
const carrier = CARRIERS.find(c => c.id === 'att');
const plan = PLANS.att.find(p => p.id === 'at40');
const numberMode = 'port';
const portNum = '3055550198';
const portCarrier = 'T-Mobile Prepaid';
const zip = '33135';
const simType = 'physical';
const sim = '89014104100012345218';
const imei = '353852110066778';
const cust = {
  first: 'Maria', last: 'Rodriguez',
  email: 'maria.rodriguez@example.com',
  phone: '7864421098',
  address: '1247 SW 8th St, Apt 4',
  city: 'Miami', state: 'FL', custZip: '33135',
};
const simFee = 4.99, actFee = 15.00, planPrice = plan.price;
const total = planPrice + simFee + actFee;
const formatPhone = (s) => {
  const d = String(s).replace(/\D/g,'').slice(0,10);
  if (d.length < 7) return d;
  return `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`;
};

// ─── ReviewCard / Row — same markup as activation.jsx, with optional
// `tight` to use mb-1 (label) + mt-0.5 (sub) instead of the defaults.
function ReviewCard({ label, children, sub, subMono, pad, tight }) {
  return (
    <div className={`bg-surface-2 border border-border-soft rounded-xl ${pad || 'p-4'}`}>
      <div className={`text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 ${tight ? 'mb-1' : 'mb-1.5'}`}>{label}</div>
      <div className="text-[15px] font-semibold text-text-1">{children}</div>
      {sub     && <div className={`text-[11px] text-text-2 ${tight ? 'mt-0.5' : 'mt-1'}`}>{sub}</div>}
      {subMono && <div className={`text-[11px] text-text-2 ${tight ? 'mt-0.5' : 'mt-1'} font-mono`}>{subMono}</div>}
    </div>
  );
}
function Row({ label, value, big }) {
  return (
    <div className={'flex justify-between items-center ' + (big ? 'text-[16px] font-bold text-text-1' : 'text-[12px] text-text-2')}>
      <span>{label}</span>
      <span className={big ? '' : 'font-mono tabular-nums'}>{value}</span>
    </div>
  );
}

// ─── Wizard shell — mirrors live activation flow chrome ─────────────
function FlowShell({ children }) {
  const steps = [
    { n: 1, label: 'CARRIER' }, { n: 2, label: 'SIM' }, { n: 3, label: 'NUMBER' },
    { n: 4, label: 'PLAN' },    { n: 5, label: 'CUSTOMER' }, { n: 6, label: 'REVIEW' },
  ];
  return (
    <div className="w-full h-full flex flex-col" style={{background: 'var(--bg)', padding: '20px 24px 18px'}}>
      <div className="flex items-start gap-3 mb-4 flex-shrink-0">
        <button className="w-9 h-9 grid place-items-center rounded-lg bg-surface border border-border-soft text-text-2 flex-shrink-0">
          <span className="w-4 h-4 inline-flex">{Icon.back}</span>
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] font-bold tracking-tight-3 text-text-1 leading-tight m-0">New Activation</h2>
          <div className="text-[12px] text-text-2 mt-1">Activate a SIM or eSIM</div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <CarrierLogo id="att" size={22} bare />
          <StepIndicator step={6} steps={steps} />
        </div>
      </div>

      <div className="flex-1 min-h-0 bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto scroll-thin p-6">
          {children}
        </div>
        <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft flex-shrink-0">
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span></BtnGhost>
          <div className="flex-1" />
          <BtnPrimary>Add to cart · ${total.toFixed(2)}</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

// ─── Five ReviewCards + Customer card — params let us tighten ──────
function ReviewCards({ pad, tight }) {
  return (
    <>
      <ReviewCard label="Carrier" pad={pad} tight={tight}>
        <div className="flex items-center gap-2">
          <CarrierLogo id={carrier.id} size={28} radius={6} />
          <span>{carrier.name} Prepaid</span>
        </div>
      </ReviewCard>
      <ReviewCard label="Plan" sub={plan.meta} pad={pad} tight={tight}>{plan.name}</ReviewCard>
      <ReviewCard
        label="Number"
        pad={pad}
        tight={tight}
        sub={numberMode === 'new' ? `New · ZIP ${zip}` : `Port from ${portCarrier} · ZIP ${zip}`}>
        <span className="font-mono">{numberMode === 'new' ? 'Assigned at activation' : formatPhone(portNum)}</span>
      </ReviewCard>
      <ReviewCard label="SIM / Device" subMono={`IMEI ··${imei.slice(-6)}`} pad={pad} tight={tight}>
        {simType === 'esim' ? 'eSIM QR' : `SIM ··${sim.replace(/\D/g,'').slice(-4)}`}
      </ReviewCard>
    </>
  );
}

function CustomerCard({ pad, tight }) {
  return (
    <ReviewCard
      pad={pad}
      tight={tight}
      label="Customer"
      sub={`${cust.email} · ${formatPhone(cust.phone)}\n${cust.address}, ${cust.city} ${cust.state} ${cust.custZip}`}>
      {cust.first} {cust.last}
    </ReviewCard>
  );
}

// ─── Totals card (standalone) + Consent card (standalone) ──────────
function Totals({ tight }) {
  return (
    <div className={`bg-surface-2 border border-border-soft rounded-xl ${tight ? 'p-3 space-y-1' : 'p-4 space-y-1.5'}`}>
      <Row label={plan.name} value={`$${planPrice.toFixed(2)}`} />
      <Row label="Activation fee" value={`$${actFee.toFixed(2)}`} />
      {simType === 'physical' && <Row label="SIM card" value={`$${simFee.toFixed(2)}`} />}
      <div className={tight ? 'pt-2 mt-0.5 border-t border-border-soft' : 'pt-2.5 mt-1 border-t border-border-soft'}>
        <Row label="Due today" value={`$${total.toFixed(2)}`} big />
      </div>
    </div>
  );
}

function ConsentCard({ marginTop = 'mt-4', pad = 'p-3.5' }) {
  return (
    <label className={`${marginTop} flex items-start gap-3 ${pad} bg-surface border border-border-soft rounded-xl text-[12px] cursor-pointer`}>
      <input type="checkbox" defaultChecked className="mt-0.5 w-4 h-4 rounded border-border-strong text-qp-red focus:ring-[rgba(185,35,29,0.18)]" />
      <span className="text-text-2">Customer consented to {carrier.name} terms &amp; e911 registration at the service address provided.</span>
    </label>
  );
}

// Totals card with consent folded inside (options C, D).
function TotalsWithConsent({ tight }) {
  return (
    <div className={`bg-surface-2 border border-border-soft rounded-xl ${tight ? 'p-3 space-y-1' : 'p-4 space-y-1.5'}`}>
      <Row label={plan.name} value={`$${planPrice.toFixed(2)}`} />
      <Row label="Activation fee" value={`$${actFee.toFixed(2)}`} />
      {simType === 'physical' && <Row label="SIM card" value={`$${simFee.toFixed(2)}`} />}
      <div className={tight ? 'pt-2 mt-0.5 border-t border-border-soft' : 'pt-2.5 mt-1 border-t border-border-soft'}>
        <Row label="Due today" value={`$${total.toFixed(2)}`} big />
      </div>
      <label className={(tight ? 'mt-2 pt-2 ' : 'mt-2.5 pt-2.5 ') + 'border-t border-border-soft flex items-start gap-3 text-[12px] cursor-pointer'}>
        <input type="checkbox" defaultChecked className="mt-0.5 w-4 h-4 rounded border-border-strong text-qp-red focus:ring-[rgba(185,35,29,0.18)] flex-shrink-0" />
        <span className="text-text-2">Customer consented to {carrier.name} terms &amp; e911 registration at the service address provided.</span>
      </label>
    </div>
  );
}

// ─── Before — exactly as ships today ───────────────────────────────
function ReviewBefore() {
  return (
    <FlowShell>
      <div className="grid grid-cols-2 gap-3 mb-5">
        <ReviewCards />
        <div className="col-span-2"><CustomerCard /></div>
      </div>
      <Totals />
      <ConsentCard />
    </FlowShell>
  );
}

// ─── A — Tighter spacings only (same 2-col grid) ───────────────────
// Cards: p-4 → p-3, label mb-1.5 → mb-1, sub mt-1 → mt-0.5
// Grid: gap-3 → gap-2, mb-5 → mb-2
// Totals card: p-4 → p-3, space-y-1.5 → 1, divider mt-1 pt-2.5 → mt-0.5 pt-2
// Consent: mt-4 → mt-2, p-3.5 → p-3
function ReviewA() {
  return (
    <FlowShell>
      <div className="grid grid-cols-2 gap-2 mb-2">
        <ReviewCards pad="p-3" tight />
        <div className="col-span-2"><CustomerCard pad="p-3" tight /></div>
      </div>
      <Totals tight />
      <ConsentCard marginTop="mt-2" pad="p-3" />
    </FlowShell>
  );
}

// ─── B — 3-col reflow (paddings mostly unchanged) ──────────────────
// Carrier / Plan / Number on row 1; SIM-Device + Customer (span 2) on row 2.
// Drops one whole card row's worth of height by reflowing only.
function ReviewB() {
  return (
    <FlowShell>
      <div className="grid grid-cols-3 gap-3 mb-3">
        <ReviewCards />
        <div className="col-span-2"><CustomerCard /></div>
      </div>
      <Totals />
      <ConsentCard marginTop="mt-3" />
    </FlowShell>
  );
}

// ─── C — Consent folded inside totals card ─────────────────────────
// Kills the standalone consent card (its mt-4 gap + p-3.5 padding + border).
// Combined with the same modest card tightening as A so it actually fits.
function ReviewC() {
  return (
    <FlowShell>
      <div className="grid grid-cols-2 gap-2 mb-2">
        <ReviewCards pad="p-3" tight />
        <div className="col-span-2"><CustomerCard pad="p-3" tight /></div>
      </div>
      <TotalsWithConsent />
    </FlowShell>
  );
}

// ─── D — A + B + C combined (maximum compaction) ───────────────────
function ReviewD() {
  return (
    <FlowShell>
      <div className="grid grid-cols-3 gap-2 mb-2">
        <ReviewCards pad="p-3" tight />
        <div className="col-span-2"><CustomerCard pad="p-3" tight /></div>
      </div>
      <TotalsWithConsent tight />
    </FlowShell>
  );
}

Object.assign(window, { ReviewBefore, ReviewA, ReviewB, ReviewC, ReviewD, FlowShell, ReviewCard, Row, Totals, ConsentCard, CustomerCard, formatPhone });
