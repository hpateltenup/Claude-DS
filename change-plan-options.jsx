// Change Plan — UI options for the THREE steps that follow the Account
// Lookup gate (CARRIER → LOOKUP → ID → IDENTITY → CPNI → …):
//   1 · Select New Plan   2 · Confirmation   3 · Disclaimer
// Built on the real QPAY primitives (FlowHead, FlowCard, Disclosure, …) and
// aligned with the Account Lookup UI: same stepper, sage/red tokens, matched-
// card language. Presentational only — controls are inert; states pinned.

const CP_CARRIER = 'att';
const trCP = window.t.en;

// Demo: customer is on Unlimited Plus ($40); cashier is moving them to
// Unlimited Premium ($65). Plans come straight from the live PLANS table.
const CP_PLANS = PLANS.att;
const CP_CURRENT = CP_PLANS.find(p => p.id === 'at40');   // Unlimited Plus
const CP_NEW = CP_PLANS.find(p => p.id === 'at65');       // Unlimited Premium

const CP_DISCLAIMER =
  'We recommend waiting until the day before the current plan expires to change plans, to avoid losing service. Payment for the new plan is due immediately, and any remaining data and time in the billing cycle will be permanently lost. Stream Saver will be turned on for eligible plans. Continued use of the service constitutes acceptance of the carrier’s Consumer Service Agreement, including dispute resolution by arbitration.';

const CP_STEPS = [
  { n: 1, label: 'SELECT PLAN' },
  { n: 2, label: 'CONFIRM' },
  { n: 3, label: 'DISCLAIMER' },
];

// No-entry glyph (simple circle + slash) — matches Account Lookup.
const CPStop = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
    <circle cx="12" cy="12" r="9" />
    <path d="M5.6 5.6l12.8 12.8" strokeLinecap="round" />
  </svg>
);

function CPFrame({ children }) {
  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: 'var(--bg, #F6F4F0)' }}>
      <div className="p-7 h-full">{children}</div>
    </div>
  );
}

// "No, keep current plan" — blocking/secondary action (outline → red).
function CPNeg({ children }) {
  return (
    <button className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-qp-red hover:border-qp-red/50 transition-colors flex items-center gap-2 whitespace-nowrap">
      {children}
    </button>
  );
}

// Sage feature check row.
function CPFeat({ children }) {
  return (
    <div className="flex items-start gap-2">
      <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 mt-px text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}>
        <span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span>
      </span>
      <span className="text-[12px] text-text-2 leading-snug">{children}</span>
    </div>
  );
}

// Verified continuity chip (the gate already cleared upstream).
function CPVerified() {
  return (
    <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold">
      <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
      {trCP.alVerified}
    </div>
  );
}

// ── Plan cards ───────────────────────────────────────────────────────
function CPStat({ label, value }) {
  return (
    <div className="min-w-0">
      <div className="text-[9px] font-bold uppercase tracking-[0.07em] text-text-3">{label}</div>
      <div className="text-[12px] font-semibold text-text-1 truncate">{value}</div>
    </div>
  );
}

// Detailed plan card — colour treatment referenced from the Activation plan
// rows: two-tone price block (warm surface-2, amber tint when selected),
// red/amber accent badge chips, red ring on the selected card. No gradient.
function PlanCardDetailed({ plan, selected, current, header, onDetails }) {
  // Current plan is marked with a sage status line above the perks (option E).
  const sel = !!selected;
  return (
    <div
      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col ' +
        (sel ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft')}>
      {/* Header strip. */}
      {header && (
        <div className={'px-4 py-2 text-center text-[12px] font-bold ' +
          (sel ? 'bg-qp-red text-white' : 'bg-surface-2 text-text-2')}>{header}</div>
      )}
      {/* Header block — plan name + price (two-tone, amber when selected) */}
      <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' +
        (sel ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
        <span className="text-[14px] font-bold tracking-tight-2 text-text-1 truncate">{plan.name}</span>
        <span className="flex items-baseline gap-0.5 flex-shrink-0">
          <span className="text-[11px] font-bold text-text-2">$</span>
          <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none">{plan.price.toFixed(0)}</span>
          <span className="text-[10px] font-semibold text-text-3 ml-0.5">/mo</span>
        </span>
      </div>
      {/* Body */}
      <div className="p-4 flex-1 flex flex-col">
        {current && (
          <div className="flex items-center gap-1.5 mb-3 text-qp-sage text-[11px] font-semibold">
            <span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>
            This line’s current plan
          </div>
        )}
        <div className="flex flex-col gap-2 mb-3">
          {(plan.perks || []).slice(0, 3).map((p, i) => <CPFeat key={i}>{p}</CPFeat>)}
          {onDetails && (
            <button onClick={() => onDetails(plan)} className="flex items-center gap-2 text-left group">
              <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}>
                <svg viewBox="0 0 24 24" className="w-2.5 h-2.5" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
              </span>
              <span className="text-[12px] text-text-2 leading-snug group-hover:text-text-1">More...</span>
            </button>
          )}
        </div>
        <div className="mt-auto pt-3 border-t border-border-soft flex items-center justify-between">
          <CPStat label="Talk" value={plan.talk} />
          <CPStat label="Text" value={plan.text} />
          <CPStat label="Data" value={plan.data} />
        </div>
      </div>
    </div>
  );
}

// Slide-in full-plan-details drawer (Activation pattern), contained within
// the frame so it works inside the design canvas. Opened by either the
// corner › button (Option 1) or the “Full plan details” link (Option 2).
function CPDetailsDrawer({ plan, onClose }) {
  if (!plan) return null;
  const stats = [
    { label: 'Data', value: plan.data },
    { label: 'Hotspot', value: plan.hotspot || 'Not included' },
    { label: 'Talk', value: plan.talk },
    { label: 'Text', value: plan.text },
    { label: "Int'l", value: plan.intl },
    { label: '5G', value: plan.g5 },
    { label: 'Term', value: plan.days === 365 ? '365 days' : `${plan.days} days` },
  ];
  return (
    <div className="absolute inset-0 z-30 anim-in" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: 'rgba(24,24,18,0.35)' }} />
      <div className="absolute top-0 right-0 h-full w-[380px] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 truncate">Plan details</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">AT&amp;T · {plan.name}</div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg grid place-items-center text-text-3 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin p-5">
          <div className="flex items-baseline gap-1 mb-4">
            <span className="text-[14px] font-bold text-text-2">$</span>
            <span className="text-[34px] font-extrabold tracking-tight-3 text-text-1 leading-none">{plan.price.toFixed(0)}</span>
            <span className="text-[12px] font-semibold text-text-3 ml-1">/mo</span>
          </div>
          <div className="grid grid-cols-2 gap-px bg-border-soft rounded-xl overflow-hidden border border-border-soft">
            {stats.map((s, i) => (
              <div key={i} className="bg-surface p-3">
                <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-text-3 mb-0.5">{s.label}</div>
                <div className="text-[13px] font-semibold text-text-1">{s.value}</div>
              </div>
            ))}
          </div>
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-5 mb-2.5">What's included</div>
          <div className="flex flex-col gap-2.5">
            {(plan.perks || []).map((p, i) => <CPFeat key={i}>{p}</CPFeat>)}
          </div>
        </div>
        <div className="p-4 border-t border-border-soft flex-shrink-0">
          <BtnPrimary className="w-full justify-center">Select this plan</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

// Purchase / due-today summary (QPAY add-to-cart pattern).
function CPSummary({ rows, total, totalLabel }) {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
      {rows.map((r, i) => (
        <div key={i} className="flex justify-between items-center text-[12px] text-text-2">
          <span>{r.label}</span><span className="font-mono tabular-nums">{r.value}</span>
        </div>
      ))}
      <div className="pt-2.5 mt-1 border-t border-border-soft flex justify-between items-center text-[16px] font-bold text-text-1">
        <span>{totalLabel}</span><span className="font-mono tabular-nums">{total}</span>
      </div>
    </div>
  );
}

function CPHeader({ step, sub }) {
  return (
    <FlowHead onBack={() => {}} title={trCP.planChangeTitle} sub={sub}
      step={step} steps={CP_STEPS} carrierId={CP_CARRIER} tr={trCP} />
  );
}

// ═════════════════════════════════════════════════════════════════════
// STEP 1 — SELECT NEW PLAN
// ═════════════════════════════════════════════════════════════════════

// A — QPAY-native grid + selection, with the legacy carousel's detailed
// card content (price/data header, feature checklist, full-details, footer).
function S1_Grid() {
  const [details, setDetails] = React.useState(null);
  return (
    <CPFrame>
      <CPHeader step={1} sub="Choose the new plan for this line" />
      <FlowCard>
        <CPVerified />
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Available plans</div>
        <div className="grid grid-cols-3 gap-3 items-stretch">
          {CP_PLANS.map(p => (
            <PlanCardDetailed key={p.id} plan={p} selected={p.id === CP_NEW.id} current={p.id === CP_CURRENT.id} onDetails={setDetails} />
          ))}
        </div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trCP.back}</span></BtnGhost>
          <div className="flex-1" />
          <CPNeg><span className="w-4 h-4 inline-flex">{CPStop}</span>No, keep current plan</CPNeg>
          <BtnPrimary>Continue</BtnPrimary>
        </FlowFooter>
      </FlowCard>
      <CPDetailsDrawer plan={details} onClose={() => setDetails(null)} />
    </CPFrame>
  );
}

// B — Detailed feature cards in a row (faithful to the legacy carousel).
function S1_Detailed() {
  const [details, setDetails] = React.useState(null);
  const trio = [CP_CURRENT, CP_PLANS.find(p => p.id === 'at55'), CP_NEW];
  return (
    <CPFrame>
      <CPHeader step={1} sub="Choose the new plan for this line" />
      <FlowCard>
        <CPVerified />
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Available plans</div>
          <div className="flex items-center gap-1.5 text-text-3">
            <span className="w-7 h-7 rounded-full border border-border-soft grid place-items-center text-text-2"><span className="w-3.5 h-3.5 inline-flex">{Icon.back}</span></span>
            <span className="text-[11px]">1 of 2</span>
            <span className="w-7 h-7 rounded-full border border-border-soft grid place-items-center text-text-2"><span className="w-3.5 h-3.5 inline-flex" style={{ transform: 'scaleX(-1)' }}>{Icon.back}</span></span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {trio.map(p => (
            <PlanCardDetailed key={p.id} plan={p} selected={p.id === CP_NEW.id} current={p.id === CP_CURRENT.id} onDetails={setDetails} />
          ))}
        </div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trCP.back}</span></BtnGhost>
          <div className="flex-1" />
          <CPNeg><span className="w-4 h-4 inline-flex">{CPStop}</span>No, keep current plan</CPNeg>
          <BtnPrimary>Continue</BtnPrimary>
        </FlowFooter>
      </FlowCard>
      <CPDetailsDrawer plan={details} onClose={() => setDetails(null)} />
    </CPFrame>
  );
}

// ═════════════════════════════════════════════════════════════════════
// STEP 2 — CHANGE PLAN CONFIRMATION
// ═════════════════════════════════════════════════════════════════════

// A — Two cards side by side (Current muted, New highlighted).
function S2_Cards() {
  const [details, setDetails] = React.useState(null);
  return (
    <CPFrame>
      <CPHeader step={2} sub="Confirm the switch before adding it to the cart" />
      <FlowCard>
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">Plan comparison</div>
        <div className="grid grid-cols-[270px_auto_270px] gap-x-5 gap-y-2 justify-center">
          <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">Current plan</div>
          <div></div>
          <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red">New plan</div>
          <PlanCardDetailed plan={CP_CURRENT} current onDetails={setDetails} />
          <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
          <PlanCardDetailed plan={CP_NEW} selected onDetails={setDetails} />
        </div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trCP.back}</span></BtnGhost>
          <div className="flex-1" />
          <CPNeg><span className="w-4 h-4 inline-flex">{CPStop}</span>No, keep current plan</CPNeg>
          <BtnPrimary>Continue</BtnPrimary>
        </FlowFooter>
      </FlowCard>
      <CPDetailsDrawer plan={details} onClose={() => setDetails(null)} />
    </CPFrame>
  );
}

// ═════════════════════════════════════════════════════════════════════
// STEP 3 — CHANGE PLAN DISCLAIMER
// ═════════════════════════════════════════════════════════════════════

// A — Read-aloud Disclosure + due-today summary → add to cart (QPAY-native,
//     matches Account Lookup's "Refill / add plan" → cart behaviour).
function S3_Cart() {
  const total = '$' + CP_NEW.price.toFixed(2);
  return (
    <CPFrame>
      <CPHeader step={3} sub="Read the disclaimer, then add the plan change to the cart" />
      <FlowCard>
        <Disclosure body={CP_DISCLAIMER} acked={true} onAck={() => {}} label="I have read this disclaimer to the customer." />
        <div className="mt-5">
          <CPSummary
            rows={[{ label: `${CP_NEW.name} — change plan`, value: total }]}
            total={total} totalLabel="Due today" />
        </div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trCP.back}</span></BtnGhost>
          <div className="flex-1" />
          <CPNeg><span className="w-4 h-4 inline-flex">{CPStop}</span>No, keep current plan</CPNeg>
          <BtnPrimary>Add change to cart · {total}</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </CPFrame>
  );
}

// ── Canvas composition ───────────────────────────────────────────────
function ChangePlanOptions() {
  return (
    <DesignCanvas>
      <DCSection id="step1" title="Step 1 — Select New Plan" subtitle="Follows the verify gate (CARRIER · LOOKUP · ID · IDENTITY · CPNI). Stepper scoped to the 3 plan steps for focus; the live flow appends to the full gate stepper.">
        <DCArtboard id="s1a" label="A · Plan grid (QPAY-native)" width={880} height={900}><S1_Grid /></DCArtboard>
        <DCArtboard id="s1b" label="B · Detail cards (legacy carousel)" width={880} height={650}><S1_Detailed /></DCArtboard>
        <DCPostIt top={-8} right={-160} rotate={-2} width={210}>A scans all 6 plans at once; B mirrors the legacy 3-card carousel with feature checklists. A is faster at the counter.</DCPostIt>
      </DCSection>

      <DCSection id="step2" title="Step 2 — Change Plan Confirmation" subtitle="Current vs. new before committing.">
        <DCArtboard id="s2a" label="Side-by-side cards" width={880} height={600}><S2_Cards /></DCArtboard>
      </DCSection>

      <DCSection id="step3" title="Step 3 — Change Plan Disclaimer" subtitle="Read-aloud disclaimer, then add the change to the cart.">
        <DCArtboard id="s3a" label="Disclaimer → add to cart" width={880} height={570}><S3_Cart /></DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<ChangePlanOptions />);
