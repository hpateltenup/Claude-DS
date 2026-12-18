// SmartPay × Activation — embeds the SmartPay financing lookup into the main
// activation wizard. A persistent bar sits under the flow header on EVERY step:
//   • before check → a trigger prompt that opens the eligibility drawer
//   • after approval → a balance card showing the amount available to finance,
//     which stays visible for the rest of the activation flow.
// Reuses the SmartPay Option-2 primitives (tokens, field, button, validators)
// exported to window from smartpay-2.jsx. The lookup drawer is portal'd into
// #stage with absolute positioning so it aligns with the CSS-scaled POS stage
// (matching the PlanDetailsDrawer / PayDrawer pattern) rather than the viewport.

const { SP2, SP2_FLAT, SP2Ico, SP2Btn, SP2Field, sp2Money, sp2EmailError, sp2DobError, SP2_APPROVAL } = window;

// ── Persistent bar (prompt ⇄ balance card) ───────────────────────────
function SPActBar({ approval, onOpen, onClear }) {
  if (approval == null) {
    return (
      <div className="mb-5 flex items-center gap-3.5 px-4 py-3 rounded-xl border anim-in"
        style={{ background: SP2.baseBg, borderColor: SP2.baseBorder }}>
        <span className="w-9 h-9 rounded-lg grid place-items-center flex-shrink-0" style={{ background: SP2.primary2, color: '#fff' }}>
          <span className="w-5 h-5 inline-flex">{SP2Ico.shieldCheck}</span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold text-text-1">Finance this activation with SmartPay</div>
          <div className="text-[11.5px] text-text-2">Soft credit check — look up the customer's approval with their email + date of birth.</div>
        </div>
        <button onClick={onOpen}
          className="inline-flex items-center gap-2.5 h-12 pl-4 pr-5 rounded-full text-[14px] font-extrabold active:translate-y-px transition-all flex-shrink-0"
          style={{ background: SP2_FLAT, color: '#fff', boxShadow: '0 8px 22px -10px rgba(22,139,106,0.55)' }}>
          <span className="w-5 h-5 inline-flex">{SP2Ico.shieldCheck}</span>SmartPay Check
        </button>
      </div>
    );
  }
  return (
    <div className="mb-5 flex items-center gap-3.5 px-4 py-3.5 rounded-xl border anim-in"
      style={{ background: SP2.baseBg, borderColor: SP2.baseBorder }}>
      <span className="w-10 h-10 rounded-lg grid place-items-center flex-shrink-0" style={{ background: SP2.primary2, color: '#fff' }}>
        <span className="w-5 h-5 inline-flex">{SP2Ico.shieldCheck}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: SP2.deep }}>SmartPay approved</div>
        <div className="text-[13px] text-text-1 leading-tight mt-0.5">
          <span className="font-extrabold font-mono tabular-nums" style={{ letterSpacing: '-0.02em' }}>{sp2Money(approval)}</span>
          <span className="text-text-2 font-medium"> available to finance this activation.</span>
        </div>
      </div>
      <button onClick={onClear}
        className="h-8 px-3 rounded-lg text-[11.5px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
        Remove
      </button>
    </div>
  );
}

// ── Eligibility lookup drawer (portal'd into #stage) ─────────────────
function SPActDrawer({ onClose, onApproved }) {
  const [email, setEmail] = React.useState('');
  const [dob, setDob] = React.useState('');
  const [touched, setTouched] = React.useState({ email: false, dob: false });
  const [sim, setSim] = React.useState('approved');
  const [loading, setLoading] = React.useState(false);
  const [incomplete, setIncomplete] = React.useState(false);
  const eErr = sp2EmailError(email), dErr = sp2DobError(dob);

  const submit = () => {
    setTouched({ email: true, dob: true });
    if (eErr || dErr) return;
    setLoading(true); setIncomplete(false);
    setTimeout(() => {
      setLoading(false);
      if (sim === 'incomplete') setIncomplete(true);
      else onApproved(SP2_APPROVAL);
    }, 1100);
  };

  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;

  const content = (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/45 z-[70]" />
      <div role="dialog" aria-modal="true" aria-label="SmartPay eligibility check"
        className="absolute z-[71] top-0 right-0 h-full w-[440px] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col anim-drawer">
        {/* Ink header */}
        <div className="flex items-center justify-between px-6 h-[68px] flex-shrink-0" style={{ background: SP2.ink }}>
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-7 h-7 rounded-lg grid place-items-center" style={{ background: SP2.primary2, color: '#fff' }}><span className="w-[17px] h-[17px] inline-flex">{SP2Ico.shieldCheck}</span></span>
            <span className="text-[15px] font-extrabold" style={{ letterSpacing: '-0.02em' }}>SmartPay</span>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-8 h-8 grid place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-6">
          <h3 className="text-[19px] font-extrabold m-0 text-text-1" style={{ letterSpacing: '-0.02em' }}>Check eligibility</h3>
          <p className="text-[12.5px] mt-1.5 mb-6 text-text-2 leading-snug">Enter the customer's details to see their approval amount. Soft check — no impact to credit.</p>

          {incomplete && (
            <div className="flex items-start gap-3 px-4 py-3 rounded-xl mb-5 anim-in" style={{ background: 'rgba(228,85,38,0.08)', border: '1px solid rgba(228,85,38,0.28)' }}>
              <span className="w-5 h-5 inline-flex text-qp-orange flex-shrink-0 mt-0.5">{Icon.warning}</span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-text-1">Application in progress</div>
                <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-relaxed">Not yet approved — the customer must finish their SmartPay application. Try again shortly.</p>
              </div>
            </div>
          )}

          <form className="space-y-4" onSubmit={e => { e.preventDefault(); submit(); }}>
            <SP2Field label="Email address" icon={Icon.mail} value={email} onChange={setEmail} placeholder="you@example.com"
              err={eErr} touched={touched.email} onBlur={() => setTouched(t => ({ ...t, email: true }))} />
            <SP2Field label="Date of birth" icon={SP2Ico.calendar} value={dob} onChange={setDob} placeholder="YYYY-MM-DD"
              err={dErr} touched={touched.dob} onBlur={() => setTouched(t => ({ ...t, dob: true }))} />
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: SP2.muted }}>Demo:</span>
              <div className="flex rounded-lg p-0.5 gap-0.5 border" style={{ borderColor: 'var(--border-soft)', background: 'var(--surface-2)' }}>
                {[{ v: 'approved', l: 'Approved' }, { v: 'incomplete', l: 'In progress' }].map(o => (
                  <button type="button" key={o.v} onClick={() => setSim(o.v)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors"
                    style={sim === o.v ? { background: SP2.primary2, color: '#fff' } : { color: 'var(--text-2)' }}>{o.l}</button>
                ))}
              </div>
            </div>
          </form>
        </div>

        <div className="flex items-center gap-3 px-6 py-4 border-t border-border-soft flex-shrink-0">
          <button type="button" onClick={onClose} className="text-[12.5px] font-semibold text-text-2 hover:text-text-1 transition-colors">Cancel</button>
          <div className="flex-1" />
          <SP2Btn loading={loading} onClick={submit}>Check status</SP2Btn>
        </div>
      </div>
    </>
  );
  return ReactDOM.createPortal(content, stage);
}

// ── Controller — drop into the activation flow ───────────────────────
function SmartPayActivation({ approval, setApproval }) {
  const [showDrawer, setShowDrawer] = React.useState(false);
  return (
    <>
      <SPActBar approval={approval} onOpen={() => setShowDrawer(true)} onClear={() => setApproval(null)} />
      {showDrawer && (
        <SPActDrawer
          onClose={() => setShowDrawer(false)}
          onApproved={(amt) => { setApproval(amt); setShowDrawer(false); }} />
      )}
    </>
  );
}

Object.assign(window, { SmartPayActivation });
