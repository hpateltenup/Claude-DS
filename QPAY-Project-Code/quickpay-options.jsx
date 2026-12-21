// Quick Pay UX explorations — A / B / C, mocked against the real shared
// primitives (FlowHead, FlowCard, FlowSection, BtnPrimary, etc.) so each
// frame reads exactly like the live POS. Presentational only — buttons are
// inert; states are pinned to a single demo transaction.

// ── Demo transaction ────────────────────────────────────────────────
const DEMO = {
  carrier: 'att',
  phone: '(305) 555-0182',
  zip: '33135',
  plan: 'Unlimited Plus',
  status: 'Active',
  renews: 'Jun 21, 2026',
  balance: 103.75,
  fee: 1.99,
};
const TOTAL = +(DEMO.balance + DEMO.fee).toFixed(2);
const trDemo = window.t.en;

// ── Small shared building blocks ─────────────────────────────────────
function QPPhoneField({ label, value, active, filled, check }) {
  return (
    <div className={'w-full text-left bg-surface-2 rounded-2xl p-4 border transition-all ' +
      (active ? 'border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'border-border-soft')}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{label}</div>
        {check && <span className="w-4 h-4 inline-flex text-qp-sage">{Icon.check}</span>}
      </div>
      <div className="font-mono text-[26px] font-bold tabular-nums tracking-tight-2 text-text-1 flex items-center whitespace-nowrap">
        <span className={filled ? '' : 'text-text-3'}>{value}</span>
        {active && <span className="inline-block w-0.5 h-6 bg-qp-red animate-pulse ml-1" />}
      </div>
    </div>
  );
}

function QPKeypad() {
  return (
    <div className="grid grid-cols-3 gap-2 w-[260px]">
      {['1','2','3','4','5','6','7','8','9','',0,'del'].map((k, i) => {
        if (k === '') return <div key={i} />;
        if (k === 'del') return (
          <div key={i} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center">
            <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
          </div>
        );
        return (
          <div key={i} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 grid place-items-center">
            {k}
          </div>
        );
      })}
    </div>
  );
}

function QPAccountCard() {
  return (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6">
        <div className="pr-6 border-r border-qp-sage/20">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Balance due</div>
          <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{'$' + DEMO.balance.toFixed(2)}</div>
        </div>
        <QPLineCol label="Number" mono>{DEMO.phone}</QPLineCol>
        <QPLineCol label="Plan">{DEMO.plan}</QPLineCol>
        <QPLineCol label="Status"><span className="text-qp-sage font-semibold">● {DEMO.status}</span></QPLineCol>
        <QPLineCol label="Renews">{DEMO.renews}</QPLineCol>
      </div>
    </div>
  );
}
function QPLineCol({ label, children, mono }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 truncate ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}

function QPAmountGrid() {
  const presets = [
    { label: 'Balance', amt: DEMO.balance, hint: 'Recommended', on: true },
    { label: 'Top-up', amt: 40 },
    { label: 'Top-up', amt: 60 },
  ];
  return (
    <div className="grid grid-cols-4 gap-3">
      {presets.map((p, i) => (
        <div key={i} className={'relative p-4 rounded-xl border text-left ' +
          (p.on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft')}>
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{p.label}</div>
          <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{'$' + p.amt.toFixed(2)}</div>
          {p.hint && <div className="absolute top-2.5 right-2.5 text-[8px] font-bold uppercase tracking-wide text-qp-red bg-qp-red/10 px-1 py-0.5 rounded">{p.hint}</div>}
        </div>
      ))}
      <div className="p-4 rounded-xl border text-left bg-surface border-border-soft">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Other amount</div>
        <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
          <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
          <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">0.00</span>
        </div>
      </div>
    </div>
  );
}

function QPDisclosure({ checked = true }) {
  return (
    <div className="rounded-xl border border-border-soft bg-surface-2 overflow-hidden">
      <div className="flex items-start gap-3 p-4">
        <span className="w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 text-qp-yellow" style={{ background: 'rgba(250,174,66,0.16)' }}>
          <span className="w-[18px] h-[18px] inline-flex">{Icon.warning}</span>
        </span>
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Read aloud to customer</div>
          <p className="text-[12px] text-text-2 leading-snug m-0">All sales are final. No cancellation or refunds will be accepted after the payment is processed.</p>
        </div>
      </div>
      <div className={'w-full flex items-center gap-3 px-4 py-3 border-t text-left ' + (checked ? 'border-qp-sage/30' : 'border-border-soft')}
        style={checked ? { background: 'rgba(22,139,106,0.07)' } : {}}>
        <span className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 ' + (checked ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}>
          <span className="w-3 h-3 inline-flex">{Icon.check}</span>
        </span>
        <span className="text-[12.5px] font-semibold text-text-1">I read this disclosure to the customer.</span>
        <span className="flex-1" />
        <span className="text-[12px] font-semibold text-qp-red whitespace-nowrap">Terms &amp; Conditions ›</span>
      </div>
    </div>
  );
}

function QPDueRow({ label, value, big }) {
  return (
    <div className={'flex justify-between items-center ' + (big ? 'text-[16px] font-bold text-text-1' : 'text-[12px] text-text-2')}>
      <span>{label}</span>
      <span className={big ? 'font-mono tabular-nums' : 'font-mono tabular-nums'}>{value}</span>
    </div>
  );
}
function QPDueSummary() {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
      <QPDueRow label="Balance payment" value={'$' + DEMO.balance.toFixed(2)} />
      <QPDueRow label="Processing fee" value={'$' + DEMO.fee.toFixed(2)} />
      <div className="pt-2.5 mt-1 border-t border-border-soft">
        <QPDueRow label="Due today" value={'$' + TOTAL.toFixed(2)} big />
      </div>
    </div>
  );
}

function QPRCard({ label, children, sub, mono }) {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{label}</div>
      <div className={'text-[15px] font-semibold text-text-1 ' + (mono ? 'font-mono' : '')}>{children}</div>
      {sub && <div className="text-[11px] text-text-2 mt-1">{sub}</div>}
    </div>
  );
}

// Frame wrapper — gives every artboard the POS content padding + bg.
function QPFrame({ children }) {
  return (
    <div className="w-full h-full overflow-hidden" style={{ background: 'var(--bg, #F6F4F0)' }}>
      <div className="p-7 h-full">{children}</div>
    </div>
  );
}

const STEPS_A = [{ n: 1, label: 'CARRIER' }, { n: 2, label: 'PHONE' }, { n: 3, label: 'AMOUNT' }, { n: 4, label: 'REVIEW' }];
const STEPS_B = [{ n: 1, label: 'CARRIER' }, { n: 2, label: 'PHONE' }, { n: 3, label: 'PAY' }];
const STEPS_C = [{ n: 1, label: 'CARRIER' }, { n: 2, label: 'PHONE' }, { n: 3, label: 'PAY' }];

// ─────────────────────────────────────────────────────────────────────
// OPTION B — Two-step: PHONE → PAY (amount + disclosure + summary merged)
// ─────────────────────────────────────────────────────────────────────
function B_Phone() {
  return (
    <QPFrame>
      <FlowHead onBack={() => {}} title="Quick Pay" sub="Pay toward an active prepaid balance"
        step={2} steps={STEPS_B} carrierId={DEMO.carrier} tr={trDemo} />
      <FlowCard>
        <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
          <div className="flex flex-col gap-3">
            <QPPhoneField label="Enter phone number" value={DEMO.phone} filled />
            <QPPhoneField label="Confirm phone number" value={DEMO.phone} filled check />
          </div>
          <QPKeypad />
        </div>
        <div className="mt-6">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched account</div>
          <QPAccountCard />
        </div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span></BtnGhost>
          <div className="flex-1" />
          <BtnPrimary>Continue to payment</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </QPFrame>
  );
}

function B_Pay() {
  return (
    <QPFrame>
      <FlowHead onBack={() => {}} title="Quick Pay" sub="Confirm amount and add to cart"
        step={3} steps={STEPS_B} carrierId={DEMO.carrier} tr={trDemo} />
      <FlowCard>
        <QPAccountCard />
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5">Amount to pay</div>
        <QPAmountGrid />
        <div className="mt-5"><QPDueSummary /></div>
        <div className="mt-5"><QPDisclosure /></div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span></BtnGhost>
          <div className="flex-1" />
          <BtnPrimary>Add to cart · {'$' + TOTAL.toFixed(2)}</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </QPFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION C — Two-step, Activation chrome: typed phone input in a numbered
// FlowSection (no keypad), then a boxed Amount section on the pay step.
// ─────────────────────────────────────────────────────────────────────
function C_Phone() {
  return (
    <QPFrame>
      <FlowHead onBack={() => {}} title="Quick Pay" sub="Pay toward an active prepaid balance"
        step={2} steps={STEPS_C} carrierId={DEMO.carrier} tr={trDemo} />
      <FlowCard>
        <FlowGrid>
          <FlowSection num={1} title="Phone number" sub="The line being paid.">
            <FieldInput mono value={DEMO.phone} readOnly placeholder="(305) 555-0198" />
          </FlowSection>
          <FlowSection num={2} title="Confirm number" sub="Re-enter to verify it's correct.">
            <FieldInput mono value={DEMO.phone} readOnly placeholder="(305) 555-0198" />
          </FlowSection>
        </FlowGrid>
        <div className="mt-5">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched account</div>
          <QPAccountCard />
        </div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span></BtnGhost>
          <div className="flex-1" />
          <BtnPrimary>Continue to payment</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </QPFrame>
  );
}

function C_Pay() {
  return (
    <QPFrame>
      <FlowHead onBack={() => {}} title="Quick Pay" sub="Confirm amount and add to cart"
        step={3} steps={STEPS_C} carrierId={DEMO.carrier} tr={trDemo} />
      <FlowCard>
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched account</div>
        <QPAccountCard />
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5">Amount to pay</div>
        <QPAmountGrid />
        <div className="mt-5"><QPDueSummary /></div>
        <div className="mt-5"><QPDisclosure /></div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span></BtnGhost>
          <div className="flex-1" />
          <BtnPrimary>Add to cart · {'$' + TOTAL.toFixed(2)}</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </QPFrame>
  );
}

// ── Canvas composition ───────────────────────────────────────────────
function QuickPayOptions() {
  return (
    <DesignCanvas>
      <DCSection id="opt-b" title="Option B — Two-step" subtitle="PHONE → PAY. Amount, disclosure & summary merged into one confirm page.">
        <DCArtboard id="b1" label="B1 · Phone (step 2/3)" width={860} height={720}><B_Phone /></DCArtboard>
        <DCArtboard id="b2" label="B2 · Pay + confirm (step 3/3)" width={860} height={840}><B_Pay /></DCArtboard>
        <DCPostIt top={-8} right={-150} rotate={-2} width={200}>Stepwise feel + Continue gating, but fewer taps. Good middle ground for a fast counter.</DCPostIt>
      </DCSection>

      <DCSection id="opt-c" title="Option C — Two-step, Activation chrome" subtitle="Typed phone input in a numbered FlowSection (no keypad), then a boxed Amount section. PHONE → PAY.">
        <DCArtboard id="c1" label="C1 · Phone (step 2/3)" width={860} height={600}><C_Phone /></DCArtboard>
        <DCArtboard id="c2" label="C2 · Pay (step 3/3)" width={860} height={860}><C_Pay /></DCArtboard>
        <DCPostIt top={-8} right={-150} rotate={2} width={210}>Keyboard-first data entry like Activation — good if cashiers use a hardware keyboard/scanner more than touch.</DCPostIt>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<QuickPayOptions />);
