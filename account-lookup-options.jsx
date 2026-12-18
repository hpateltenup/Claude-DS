// Account Lookup — ID Verification + CPNI gate explorations.
// Replaces the legacy "ID Verification and Customer CPNI Attestation" flow.
// Decisions locked with PM: gate ALWAYS fires before any account detail is
// shown · horizontal QPAY stepper (one step per screen) · hard-stop on any
// "No" · single line per lookup · lookup by phone · EN/ES (English shown).
//
// Mocked against the real shared primitives (FlowHead, FlowCard, Disclosure,
// BtnPrimary…) so each frame reads exactly like the live POS. Presentational
// only — controls are inert, states are pinned to one demo account.

// ── Demo account ─────────────────────────────────────────────────────
const AL = {
  carrier: 'att',
  name: 'Marcus Delgado',
  phone: '(305) 555-0182',
  status: 'Active',
  plan: 'Unlimited Plus',
  planCode: 'GP82',
  rate: 65.0,
  balance: 103.75,
  due: 'Apr 3, 2026',
  renews: 'Jun 21, 2026',
  device: 'Samsung Galaxy A15',
  os: 'Android 14',
  sim: '8934 0388 2444 9128 037',
};
const trAL = window.t.en;

// Read-aloud scripts — carrier-agnostic, CPNI federal framing kept.
const COPY_ID =
  'For the protection of your identity and account, we need to visually inspect a valid government-issued photo ID. May I see your ID, please?';
const COPY_CPNI =
  'Under federal privacy law, it is your right and our duty to protect your account information. May I use your account information during this visit to discuss other products and services? Your decision will not affect your service.';
const COPY_VALIDATE =
  'Visually inspect the government ID and confirm the name on the ID matches the account owner below.';

// Stepper models
const STEPS5 = [
  { n: 1, label: 'LOOKUP' },
  { n: 2, label: 'ID' },
  { n: 3, label: 'IDENTITY' },
  { n: 4, label: 'CPNI' },
  { n: 5, label: 'ACCOUNT' },
];

// Small no-entry glyph (simple circle + slash — allowed primitive).
const StopGlyph = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
    <circle cx="12" cy="12" r="9" />
    <path d="M5.6 5.6l12.8 12.8" strokeLinecap="round" />
  </svg>
);
// ── Frame wrapper — POS content padding + bg ─────────────────────────
function ALFrame({ children }) {
  return (
    <div className="w-full h-full overflow-hidden" style={{ background: 'var(--bg, #F6F4F0)' }}>
      <div className="p-7 h-full">{children}</div>
    </div>
  );
}

// Negative / blocking action button (outline → red on hover). Pairs with
// BtnPrimary as the "No" half of a gate decision.
function NegBtn({ children }) {
  return (
    <button className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-qp-red hover:border-qp-red/50 transition-colors flex items-center gap-2 whitespace-nowrap">
      {children}
    </button>
  );
}

// Phone display field (inert).
function ALPhoneField({ label, value, filled = true }) {
  return (
    <div className="w-full text-left bg-surface-2 rounded-2xl p-4 border border-border-soft">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{label}</div>
      <div className="font-mono text-[30px] font-bold tabular-nums tracking-tight-2 text-text-1 whitespace-nowrap">
        <span className={filled ? '' : 'text-text-3'}>{value}</span>
      </div>
    </div>
  );
}

function ALKeypad() {
  return (
    <div className="grid grid-cols-3 gap-2 w-[260px]">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', 0, 'del'].map((k, i) => {
        if (k === '') return <div key={i} />;
        if (k === 'del')
          return (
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

// Inline column matching Quick Pay's matched-account card (SPAccountCard).
function ALLineCol({ label, children, mono }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 truncate ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}

// Account-owner name plate used in the validate step.
function ALOwnerPlate() {
  return (
    <div className="rounded-xl border border-border-soft bg-surface-2 p-5">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">Account owner</div>
      <div className="text-[34px] font-extrabold tracking-tight-3 text-text-1 leading-none">{AL.name}</div>
      <div className="text-[12px] text-text-2 mt-2 font-mono tabular-nums">{AL.phone}</div>
    </div>
  );
}

function ALInfoRow({ label, children, mono }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 border-b border-border-soft last:border-0">
      <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-text-3 whitespace-nowrap">{label}</span>
      <span className={'text-[13px] font-semibold text-text-1 text-right ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</span>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════
// SHARED — bookend screens common to every direction
// ═════════════════════════════════════════════════════════════════════
function S_Lookup() {
  return (
    <ALFrame>
      <FlowHead onBack={() => {}} title={trAL.accountLookupTitle} sub="Find a customer by phone number"
        step={1} steps={STEPS5} carrierId={AL.carrier} tr={trAL} />
      <FlowCard>
        <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
          <div>
            <ALPhoneField label="Phone number" value={AL.phone} />
          </div>
          <ALKeypad />
        </div>

        {/* Matched line — full width below the keypad row, mirrors Quick Pay's matched-account block */}
        <div className="mt-6">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched line</div>
          <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
            <div className="flex items-center gap-6">
              <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Number</div>
                <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{AL.phone}</div>
              </div>
              <ALLineCol label="Status"><span className="text-qp-sage font-semibold">● {AL.status}</span></ALLineCol>
              <ALLineCol label="Account details">
                <span className="inline-flex items-center gap-1.5 text-text-3">
                  <span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>Hidden until verified
                </span>
              </ALLineCol>
            </div>
          </div>
        </div>
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trAL.back}</span></BtnGhost>
          <div className="flex-1" />
          <BtnPrimary>Begin verification</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </ALFrame>
  );
}

function S_Account() {
  return (
    <ALFrame>
      <FlowHead onBack={() => {}} title="Account" sub="Identity verified for this interaction"
        step={5} steps={STEPS5} carrierId={AL.carrier} tr={trAL} />
      <FlowCard>
        <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold">
          <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
          Identity &amp; CPNI consent confirmed
        </div>

        {/* Account hero — mirrors the step-1 Matched line card: hero + divider + columns */}
        <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
          <div className="flex items-center gap-6">
            <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Account owner</div>
              <div className="text-[24px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap">{AL.name}</div>
            </div>
            <ALLineCol label="Number" mono>{AL.phone}</ALLineCol>
            <ALLineCol label="Status"><span className="text-qp-sage font-semibold">● {AL.status}</span></ALLineCol>
            <ALLineCol label="Balance due" mono>${AL.balance.toFixed(2)}</ALLineCol>
            <ALLineCol label="Due">{AL.due}</ALLineCol>
          </div>
        </div>

        {/* Device + plan detail */}
        <div className="grid grid-cols-2 gap-4 mt-5">
          <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="w-4 h-4 inline-flex text-text-3">{Icon.phone}</span>
              <span className="text-[12px] font-bold tracking-tight-2 text-text-1">Device &amp; line</span>
            </div>
            <ALInfoRow label="Device">{AL.device}</ALInfoRow>
            <ALInfoRow label="Operating system">{AL.os}</ALInfoRow>
            <ALInfoRow label="SIM" mono>{AL.sim}</ALInfoRow>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="w-4 h-4 inline-flex text-text-3">{Icon.plan}</span>
              <span className="text-[12px] font-bold tracking-tight-2 text-text-1">Plan</span>
            </div>
            <ALInfoRow label="Plan name">{AL.plan}</ALInfoRow>
            <ALInfoRow label="Plan code" mono>{AL.planCode}</ALInfoRow>
            <ALInfoRow label="Monthly rate" mono>${AL.rate.toFixed(2)}</ALInfoRow>
            <ALInfoRow label="Renews">{AL.renews}</ALInfoRow>
          </div>
        </div>

        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trAL.back}</span></BtnGhost>
          <div className="flex-1" />
          <NegBtn><span className="w-4 h-4 inline-flex">{Icon.plan}</span>Change plan</NegBtn>
          <BtnPrimary><span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{Icon.refill}</span>Refill / add plan</span></BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </ALFrame>
  );
}

function S_Fail() {
  return (
    <ALFrame>
      <FlowHead onBack={() => {}} title="Verification" sub="Could not be completed"
        step={3} steps={STEPS5} carrierId={AL.carrier} tr={trAL} />
      <FlowCard>
        <div className="py-4 flex flex-col items-center text-center">
          <span className="w-16 h-16 rounded-2xl grid place-items-center text-qp-red mb-4" style={{ background: 'rgba(185,35,29,0.08)' }}>
            <span className="w-8 h-8 inline-flex">{StopGlyph}</span>
          </span>
          <h3 className="text-[20px] font-bold tracking-tight-3 text-text-1 m-0">Identity not verified</h3>
          <p className="text-[13px] text-text-2 max-w-[420px] mt-2 mb-0 leading-relaxed" style={{ textWrap: 'pretty' }}>
            Account access is blocked for this interaction. No customer information can be displayed.
          </p>
          <div className="mt-5 w-full max-w-[480px] rounded-xl border p-4 flex items-start gap-3 text-left"
            style={{ background: 'rgba(185,35,29,0.05)', borderColor: 'rgba(185,35,29,0.25)' }}>
            <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
            <div>
              <div className="text-[13px] font-bold text-text-1">Reason: ID does not match account owner</div>
              <p className="text-[12px] text-text-2 m-0 mt-0.5">Ask the customer to contact care, or restart once a valid matching ID is presented.</p>
            </div>
          </div>
        </div>
        <FlowFooter>
          <div className="flex-1" />
          <NegBtn><span className="w-4 h-4 inline-flex">{Icon.refill}</span>Start over</NegBtn>
          <BtnPrimary>Close</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </ALFrame>
  );
}

// ═════════════════════════════════════════════════════════════════════
// DIRECTION A — Faithful stepper · Disclosure band + footer Yes/No
// ═════════════════════════════════════════════════════════════════════
function A_Id() {
  return (
    <ALFrame>
      <FlowHead onBack={() => {}} title="Present government ID" sub="Visually inspect a valid photo ID"
        step={2} steps={STEPS5} carrierId={AL.carrier} tr={trAL} />
      <FlowCard>
        <Disclosure body={COPY_ID} acked={true} onAck={() => {}} terms={false}
          label="I have read this information to the customer." />
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trAL.back}</span></BtnGhost>
          <div className="flex-1" />
          <NegBtn><span className="w-4 h-4 inline-flex">{StopGlyph}</span>No ID available</NegBtn>
          <BtnPrimary>Yes, ID presented</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </ALFrame>
  );
}

function A_Identity() {
  return (
    <ALFrame>
      <FlowHead onBack={() => {}} title="Validate customer identity" sub="Confirm the ID matches the account owner"
        step={3} steps={STEPS5} carrierId={AL.carrier} tr={trAL} />
      <FlowCard>
        <p className="text-[13px] text-text-2 m-0 mb-4 leading-relaxed" style={{ textWrap: 'pretty' }}>{COPY_VALIDATE}</p>
        <ALOwnerPlate />
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trAL.back}</span></BtnGhost>
          <div className="flex-1" />
          <NegBtn><span className="w-4 h-4 inline-flex">{StopGlyph}</span>Does not match</NegBtn>
          <BtnPrimary>Yes, ID matched</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </ALFrame>
  );
}

function A_Cpni() {
  return (
    <ALFrame>
      <FlowHead onBack={() => {}} title="CPNI attestation" sub="Customer consent for this interaction"
        step={4} steps={STEPS5} carrierId={AL.carrier} tr={trAL} />
      <FlowCard>
        <Disclosure body={COPY_CPNI} acked={true} onAck={() => {}} terms={false}
          label="I have read this information to the customer." />
        <FlowFooter>
          <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{trAL.back}</span></BtnGhost>
          <div className="flex-1" />
          <NegBtn><span className="w-4 h-4 inline-flex">{StopGlyph}</span>Consent denied</NegBtn>
          <BtnPrimary>Yes, consent granted</BtnPrimary>
        </FlowFooter>
      </FlowCard>
    </ALFrame>
  );
}

// ── Canvas composition ───────────────────────────────────────────────
function AccountLookupOptions() {
  return (
    <DesignCanvas>
      <DCSection id="shared" title="Shared flow" subtitle="Common bookends for every direction · lookup by phone → [gate] → account · hard-stop on any No. EN/ES wired on build (English shown).">
        <DCArtboard id="s1" label="1 · Lookup (step 1/5)" width={880} height={620}><S_Lookup /></DCArtboard>
        <DCArtboard id="s2" label="Account dashboard (step 5/5)" width={880} height={760}><S_Account /></DCArtboard>
        <DCArtboard id="s3" label="Hard-stop · verification failed" width={880} height={620}><S_Fail /></DCArtboard>
        <DCPostIt top={-8} right={-160} rotate={-2} width={210}>Lookup hides all detail until the gate clears. Actions on the dashboard: Refill / add plan + Change plan.</DCPostIt>
      </DCSection>

      <DCSection id="dir-a" title="Direction A — Faithful stepper" subtitle="Reuses the existing Disclosure band + Yes/No in the footer. Most QPAY-native, fastest to build, lightest touch. 5 steps.">
        <DCArtboard id="a1" label="A · Step 2 — Government ID" width={880} height={460}><A_Id /></DCArtboard>
        <DCArtboard id="a2" label="A · Step 3 — Validate identity" width={880} height={460}><A_Identity /></DCArtboard>
        <DCArtboard id="a3" label="A · Step 4 — CPNI" width={880} height={490}><A_Cpni /></DCArtboard>
        <DCPostIt top={-8} right={-160} rotate={2} width={205}>Decision lives in the footer like every other flow. Red primary = go-forward; outline = blocking No.</DCPostIt>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<AccountLookupOptions />);
