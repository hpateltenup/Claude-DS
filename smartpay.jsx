// SmartPay — embeddable financing / lease module (redesign per spec).
// Built on QPAY design-system tokens + shared ui.jsx primitives, themed with
// the canonical LIME SmartPay brand (lime fills/accents, ink/deep text for AA
// contrast). Covers the full journey: trigger → Email+DOB lookup → approved
// popup → status badge + balance meter → mounted lease-lifecycle workflow
// (Create Cart → Send Agreement → Funding → Confirm → Originate → Activate)
// with Cancel + FULL_RETURN reversal confirmations and a re-sign cue.
// Business rules, validators, response gating preserved from the spec.

const { useState: useSP, useMemo: useMemoSP } = React;

// ── Canonical lime brand palette (from spec) ─────────────────────────
// Theme-sensitive tokens resolve to CSS vars (defined in the host page) so the
// lime brand adapts cleanly to dark mode; the lime fill + ink text are constant.
const SP = {
  primary: '#b7ea1a', primary2: '#8fd60a',
  tint: 'var(--sp-tint)', tintB: 'var(--sp-tintB)',
  deep: 'var(--sp-deep)', ink: '#17245b', title: 'var(--sp-title)', muted: 'var(--sp-muted)',
  focus: 'rgba(183,234,26,0.25)',
  baseBg: 'var(--sp-basebg)', baseFg: 'var(--sp-basefg)', baseBorder: 'var(--sp-baseborder)',
};
const SP_FLAT = '#b7ea1a'; // flat lime fill (no gradient)

// Local icons the shared set doesn't carry.
const SPIco = {
  shieldCheck: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/><path d="M8.5 12l2.5 2.5L16 9"/></svg>,
  calendar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9h18M8 2.5v4M16 2.5v4"/></svg>,
  doc: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>,
  device: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>,
  spark: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 11-3-6.7"/><path d="M21 4v5h-5"/></svg>,
};

const spMoney = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

// Demo cart driving the balance meter (used = Σ device+accessory retail_price).
const SP_CART = [
  { name: 'iPhone 15 · 128GB', item_type: 'device', retail_price: 1199 },
  { name: 'Case + Screen protector', item_type: 'accessory', retail_price: 89 },
];
const SP_APPROVAL = 2400;

// ── Toast ────────────────────────────────────────────────────────────
function SPToast({ toast }) {
  if (!toast) return null;
  const map = {
    ok:    { bg: SP.ink, fg: '#fff', icon: Icon.check },
    error: { bg: 'var(--surface)', fg: 'var(--text)', icon: Icon.warning, border: 'var(--border-strong)' },
    alert: { bg: 'var(--surface)', fg: 'var(--text)', icon: Icon.warning, border: 'var(--border-strong)' },
  }[toast.tone] || {};
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[80] anim-toast">
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg border text-[12.5px] font-semibold"
        style={{ background: map.bg, color: map.fg, borderColor: map.border || map.bg }}>
        <span className="w-4 h-4 inline-flex" style={toast.tone === 'ok' ? { color: SP.primary } : {}}>{map.icon}</span>{toast.msg}
      </div>
    </div>
  );
}

// ── Lime primary button ──────────────────────────────────────────────
function SPBtn({ children, onClick, disabled, loading, className = '', block }) {
  return (
    <button onClick={onClick} disabled={disabled || loading}
      className={`h-11 px-5 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-1.5 active:translate-y-px transition-all disabled:opacity-45 disabled:cursor-not-allowed disabled:active:translate-y-0 ${block ? 'w-full' : ''} ${className}`}
      style={{ background: disabled ? 'var(--border-strong)' : SP_FLAT, color: SP.ink, boxShadow: disabled ? 'none' : '0 6px 16px -8px rgba(143,214,10,0.9)' }}>
      {loading && <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin opacity-70" />}
      {children}
    </button>
  );
}

// ── Trigger variants (SDK contract) ──────────────────────────────────
function SPTrigger({ variant, approved, amount, approvedText = 'Approved:', onOpen }) {
  if (variant === 'branded') {
    return (
      <button onClick={onOpen}
        className="inline-flex items-center gap-2.5 h-12 pl-4 pr-5 rounded-full text-[14px] font-extrabold active:translate-y-px transition-all"
        style={{ background: SP_FLAT, color: SP.ink, boxShadow: '0 8px 22px -10px rgba(143,214,10,0.95)' }}>
        <span className="w-5 h-5 inline-flex">{SPIco.shieldCheck}</span>
        {approved ? spMoney(amount) : 'SmartPay? Click here'}
      </button>
    );
  }
  if (variant === 'slot') {
    return (
      <button onClick={onOpen} className="inline-flex items-center gap-1.5 text-[13px] font-bold" style={{ color: SP.deep }}>
        <span className="w-4 h-4 inline-flex">{SPIco.spark}</span>
        {approved ? `${approvedText} ${spMoney(amount)}` : 'Prequalify with SmartPay →'}
      </button>
    );
  }
  // base
  return (
    <button onClick={onOpen}
      className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-[13px] font-bold border transition-colors"
      style={{ background: SP.baseBg, borderColor: SP.baseBorder, color: SP.baseFg }}>
      <span className="w-[18px] h-[18px] inline-flex">{SPIco.shieldCheck}</span>
      {approved ? `${approvedText} ${spMoney(amount)}` : 'SmartPay Check'}
    </button>
  );
}

// ── Lookup modal (Email + DOB only) ──────────────────────────────────
const spDobError = (v) => {
  if (!v) return 'Required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Format: YYYY-MM-DD';
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return 'Not a valid date';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (dt >= today) return 'Date must be in the past';
  return '';
};
const spEmailError = (v) => {
  if (!v) return 'Required';
  if (!/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(v)) return 'Invalid Email';
  return '';
};

function SPField({ label, icon, value, onChange, placeholder, err, touched, onBlur }) {
  const show = touched && err;
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-[0.08em] mb-1.5" style={{ color: SP.muted }}>{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] inline-flex pointer-events-none" style={{ color: show ? '#B9231D' : SP.deep }}>{icon}</span>
        <input value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder}
          className="w-full h-[46px] pl-10 pr-3 rounded-lg text-[13px] outline-none transition-all bg-surface-2 text-text-1 placeholder:text-text-3"
          style={{ border: `1.5px solid ${show ? '#B9231D' : 'var(--border-strong)'}`, boxShadow: 'none' }}
          onFocus={e => { if (!show) { e.target.style.borderColor = SP.primary2; e.target.style.boxShadow = `0 0 0 3px ${SP.focus}`; } }}
          onBlurCapture={e => { e.target.style.boxShadow = 'none'; if (!show) e.target.style.borderColor = 'var(--border-strong)'; }} />
      </div>
      {show && <div className="text-[11px] font-semibold mt-1.5" style={{ color: '#B9231D' }}>{err}</div>}
    </div>
  );
}

function SPLookupModal({ onClose, onApproved, onIncomplete }) {
  const [email, setEmail] = useSP('');
  const [dob, setDob] = useSP('');
  const [touched, setTouched] = useSP({ email: false, dob: false });
  const [sim, setSim] = useSP('approved'); // demo: which lookup outcome to simulate
  const [loading, setLoading] = useSP(false);
  const eErr = spEmailError(email), dErr = spDobError(dob);

  const submit = () => {
    setTouched({ email: true, dob: true });
    if (eErr || dErr) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (sim === 'incomplete') { onIncomplete(); }
      else { onApproved(SP_APPROVAL); }
    }, 1100);
  };

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/45 z-[70]" />
      <div role="dialog" aria-modal="true" aria-label="SmartPay eligibility check"
        className="fixed z-[71] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(460px,calc(100vw-32px))] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden anim-in">
        {/* Brand bar — flat lime */}
        <div className="flex items-center justify-between px-5 h-12" style={{ background: SP_FLAT }}>
          <div className="flex items-center gap-2" style={{ color: SP.ink }}>
            <span className="w-[18px] h-[18px] inline-flex">{SPIco.shieldCheck}</span>
            <span className="text-[13px] font-extrabold" style={{ letterSpacing: '-0.02em' }}>SmartPay</span>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-8 h-8 grid place-items-center rounded-lg transition-colors hover:bg-black/10" style={{ color: SP.ink }}>
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        {/* Title */}
        <div className="px-6 pt-5 pb-4 flex items-start gap-3 border-b border-border-soft">
          <div className="w-10 h-10 rounded-xl grid place-items-center flex-shrink-0" style={{ background: SP.tint, border: `1px solid ${SP.baseBorder}`, color: SP.deep }}>
            <span className="w-5 h-5 inline-flex">{SPIco.shieldCheck}</span>
          </div>
          <div className="min-w-0">
            <h3 className="text-[17px] font-extrabold m-0 text-text-1" style={{ letterSpacing: '-0.02em' }}>Check SmartPay eligibility</h3>
            <p className="text-[12.5px] mt-1 mb-0 text-text-2 leading-snug">Enter the customer's details to see their approval amount. Soft check — no impact to credit.</p>
          </div>
        </div>

        <form className="px-6 py-5 space-y-4" onSubmit={e => { e.preventDefault(); submit(); }}>
          <SPField label="Email address" icon={Icon.mail} value={email} onChange={setEmail} placeholder="you@example.com"
            err={eErr} touched={touched.email} onBlur={() => setTouched(t => ({ ...t, email: true }))} />
          <SPField label="Date of birth" icon={SPIco.calendar} value={dob} onChange={setDob} placeholder="YYYY-MM-DD"
            err={dErr} touched={touched.dob} onBlur={() => setTouched(t => ({ ...t, dob: true }))} />

          {/* Demo outcome toggle */}
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: SP.muted }}>Demo:</span>
            <div className="flex rounded-lg p-0.5 gap-0.5 border" style={{ borderColor: 'var(--border-soft)', background: 'var(--surface-2)' }}>
              {[{ v: 'approved', l: 'Approved' }, { v: 'incomplete', l: 'In progress' }].map(o => (
                <button type="button" key={o.v} onClick={() => setSim(o.v)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors"
                  style={sim === o.v ? { background: SP_FLAT, color: SP.ink } : { color: 'var(--text-2)' }}>{o.l}</button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="button" onClick={onClose} className="text-[12.5px] font-semibold text-text-2 hover:text-text-1 transition-colors">Cancel</button>
            <div className="flex-1" />
            <SPBtn loading={loading} onClick={submit}>Check status</SPBtn>
          </div>
        </form>
      </div>
    </>
  );
}

// ── Approved popup ───────────────────────────────────────────────────
function SPApprovedPopup({ amount, onClose, onContinue }) {
  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[70]" />
      <div role="dialog" aria-modal="true" aria-label="Approved"
        className="fixed z-[71] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(600px,calc(100vw-32px))] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden anim-in">
        <div className="relative px-8 pt-10 pb-8 text-center overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-40 opacity-90" style={{ background: `radial-gradient(120% 90% at 50% 0%, ${SP.tint} 0%, transparent 70%)` }} />
          <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors z-10">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
          <div className="relative">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl grid place-items-center" style={{ background: SP_FLAT, color: SP.ink, boxShadow: `0 0 0 8px ${SP.focus}` }}>
              <span className="w-9 h-9 inline-flex">{SPIco.shieldCheck}</span>
            </div>
            <div className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: SP.deep }}>SmartPay approved</div>
            <div className="text-[clamp(40px,9vw,56px)] font-extrabold leading-none mt-2 mb-0 font-mono tabular-nums" style={{ color: SP.title, letterSpacing: '-0.03em' }}>{spMoney(amount)}</div>
            <p className="text-[13px] mt-3 mb-0 max-w-[380px] mx-auto" style={{ color: SP.muted }}>The customer is approved to finance up to this amount. Continue to build their cart and originate the lease.</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 px-8 pb-7 pt-1">
          <button onClick={onClose} className="h-11 px-5 rounded-xl text-[13px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">Not now</button>
          <div className="flex-1" />
          <SPBtn onClick={onContinue}>Continue to lease<span className="w-4 h-4 inline-flex">{SPIco.arrow}</span></SPBtn>
        </div>
      </div>
    </>
  );
}

// ── Status badge ─────────────────────────────────────────────────────
function SPBadge({ amount }) {
  return (
    <span className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3.5 rounded-full text-[12.5px] font-bold bg-surface" style={{ border: `1px solid ${SP.baseBorder}` }}>
      <span className="w-6 h-6 rounded-full grid place-items-center" style={{ background: SP_FLAT, color: SP.ink }}><span className="w-3.5 h-3.5 inline-flex">{SPIco.shieldCheck}</span></span>
      <span className="text-text-2">SmartPay</span>
      <span className="text-text-3">·</span>
      <span className="text-text-1 font-mono tabular-nums">{spMoney(amount)}</span>
    </span>
  );
}

// ── Balance meter ────────────────────────────────────────────────────
function SPBalance({ approved, cart }) {
  const used = cart.filter(i => ['device', 'accessory'].includes(i.item_type)).reduce((s, i) => s + i.retail_price, 0);
  const available = Math.max(approved - used, 0);
  const pct = Math.min(100, Math.round((used / approved) * 100));
  return (
    <FlowCard>
      <div className="flex items-center justify-between mb-3">
        <SectionLabel>Approval balance</SectionLabel>
        <span className="text-[11px] font-semibold" style={{ color: SP.deep }}>{pct}% used</span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden mb-4" style={{ background: SP.tint }}>
        <div className="h-full rounded-full transition-all" style={{ width: pct + '%', background: SP_FLAT }} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[
          { l: 'Approved', v: approved, c: 'var(--text-1)' },
          { l: 'Used', v: used, c: SP.deep },
          { l: 'Available', v: available, c: 'var(--text-1)' },
        ].map(s => (
          <div key={s.l} className="rounded-xl px-3 py-2.5" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)' }}>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">{s.l}</div>
            <div className="text-[16px] font-extrabold font-mono tabular-nums mt-0.5" style={{ color: s.c }}>{spMoney(s.v)}</div>
          </div>
        ))}
      </div>
      {/* Cart lines */}
      <div className="mt-4 pt-3.5 border-t border-border-soft space-y-1.5">
        {cart.map((i, k) => (
          <div key={k} className="flex items-center justify-between text-[12px]">
            <span className="text-text-2 truncate">{i.name}<span className="text-text-3 ml-1.5 text-[10px] uppercase tracking-wider">{i.item_type}</span></span>
            <span className="font-semibold text-text-1 font-mono tabular-nums">{spMoney(i.retail_price)}</span>
          </div>
        ))}
      </div>
    </FlowCard>
  );
}

// ── Workflow timeline ────────────────────────────────────────────────
const SP_STEPS = [
  { key: 'Cart',         label: 'Create cart',      action: 'Create cart',       icon: Icon.cart,     toast: 'Cart created successfully' },
  { key: 'Agreement',    label: 'Send agreement',   action: 'Send agreement',    icon: SPIco.doc,     toast: 'Agreement sent — opened for the customer' },
  { key: 'Funding',      label: 'Funding',          action: null,                icon: Icon.card,     info: 'Customer must complete funding on their device.', advance: 'Mark funding complete' },
  { key: 'Confirmation', label: 'Confirm order',    action: 'Confirm order',     icon: Icon.check,    toast: 'Lease confirmed' },
  { key: 'Lease',        label: 'Originate lease',  action: 'Originate lease',   icon: Icon.shield,   toast: 'Lease originated successfully!' },
  { key: 'Activated',    label: 'Activate device',  action: 'Activate device',   icon: SPIco.device,  toast: 'Device activated' },
];

function SPWorkflow({ stepIndex, loading, resign, onAction, onRefresh, onCancel, onReverse, onResend }) {
  const allDone = stepIndex >= SP_STEPS.length;
  return (
    <FlowCard padding={false}>
      <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[14px] font-bold tracking-tight-2 text-text-1 m-0">Lease workflow</h3>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: SP.tint, color: SP.deep }}>{Math.min(stepIndex, SP_STEPS.length)}/{SP_STEPS.length}</span>
        </div>
        <button onClick={onRefresh} disabled={loading} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[11px] font-bold hover:border-border-strong hover:text-text-1 active:translate-y-px transition-colors disabled:opacity-50">
          <span className={`w-3.5 h-3.5 inline-flex ${loading ? 'animate-spin' : ''}`}>{SPIco.refresh}</span>Refresh
        </button>
      </div>

      {/* Re-sign cue */}
      {resign && (
        <div className="mx-5 mt-4 flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(228,85,38,0.08)', border: '1px solid rgba(228,85,38,0.28)' }}>
          <span className="w-5 h-5 inline-flex text-qp-orange flex-shrink-0 mt-0.5">{Icon.warning}</span>
          <div className="flex-1 min-w-0">
            <div className="text-[12.5px] font-bold text-text-1">Re-signature required</div>
            <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-relaxed">The cart changed after the agreement was sent. Re-send the agreement for the customer to sign again before continuing.</p>
          </div>
          <button onClick={onResend} className="flex-shrink-0 h-8 px-3 rounded-lg text-[11px] font-bold text-white" style={{ background: '#E45526' }}>Re-send</button>
        </div>
      )}

      <div className="px-5 py-5">
        <div className="relative">
          {SP_STEPS.map((s, i) => {
            const done = i < stepIndex;
            const current = i === stepIndex && !resign;
            const last = i === SP_STEPS.length - 1;
            return (
              <div key={s.key} className="relative flex gap-3.5 pb-5 last:pb-0">
                {/* connector */}
                {!last && <span className="absolute left-[17px] top-9 bottom-0 w-0.5" style={{ background: done ? SP.primary : 'var(--border-soft)' }} />}
                {/* node */}
                <div className="relative z-10 w-9 h-9 rounded-full grid place-items-center flex-shrink-0"
                  style={done ? { background: SP_FLAT, color: SP.ink }
                    : current ? { background: 'var(--surface)', border: `2px solid ${SP.primary2}`, color: SP.deep, boxShadow: `0 0 0 4px ${SP.focus}` }
                    : { background: 'var(--surface-2)', border: '1px solid var(--border-soft)', color: 'var(--text-3)' }}>
                  <span className="w-[18px] h-[18px] inline-flex">{done ? Icon.check : s.icon}</span>
                </div>
                {/* body */}
                <div className="min-w-0 flex-1 pt-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[13.5px] font-bold ${current ? 'text-text-1' : done ? 'text-text-2' : 'text-text-3'}`}>{s.label}</span>
                    {done && <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: SP.deep }}>Done</span>}
                    {current && <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: SP.tint, color: SP.deep }}>Current</span>}
                  </div>
                  {current && s.info && <p className="text-[12px] text-text-2 mt-1.5 mb-0 leading-relaxed">{s.info}</p>}
                  {current && (
                    <div className="mt-2.5">
                      {s.action ? (
                        <SPBtn loading={loading} onClick={() => onAction(i)}>{s.action}<span className="w-4 h-4 inline-flex">{SPIco.arrow}</span></SPBtn>
                      ) : (
                        <button onClick={() => onAction(i)} disabled={loading}
                          className="h-11 px-5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-colors disabled:opacity-50"
                          style={{ borderColor: SP.tintB, color: SP.deep, background: 'var(--surface)' }}>
                          {loading && <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin opacity-70" />}
                          {s.advance}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {allDone && (
          <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl mb-1" style={{ background: SP.tint, border: `1px solid ${SP.tintB}` }}>
            <span className="w-8 h-8 rounded-full grid place-items-center flex-shrink-0" style={{ background: SP_FLAT, color: SP.ink }}><span className="w-5 h-5 inline-flex">{Icon.check}</span></span>
            <div>
              <div className="text-[13px] font-bold" style={{ color: SP.title }}>Lease active</div>
              <div className="text-[11.5px]" style={{ color: SP.deep }}>Device financed and activated. The lease lifecycle is complete.</div>
            </div>
          </div>
        )}

        {/* Destructive actions */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border-soft">
          <button onClick={onCancel} className="h-10 px-4 rounded-lg border border-border-soft bg-surface text-text-2 text-[12px] font-bold hover:border-qp-red hover:text-qp-red active:translate-y-px transition-colors">Cancel application</button>
          {stepIndex >= 4 && (
            <button onClick={onReverse} className="h-10 px-4 rounded-lg border border-border-soft bg-surface text-text-2 text-[12px] font-bold hover:border-qp-red hover:text-qp-red active:translate-y-px transition-colors">Reverse lease (full return)</button>
          )}
        </div>
      </div>
    </FlowCard>
  );
}

// ── Confirmation dialog ──────────────────────────────────────────────
function SPConfirm({ title, body, confirmLabel, onClose, onConfirm }) {
  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/45 z-[70]" />
      <div role="dialog" aria-modal="true" className="fixed z-[71] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(440px,calc(100vw-32px))] bg-surface border border-border-soft rounded-2xl shadow-qp-lg p-6 anim-in">
        <div className="flex items-start gap-3 p-4 rounded-xl bg-[rgba(185,35,29,0.06)] border border-qp-red/25 mb-4">
          <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-0.5">{Icon.warning}</span>
          <div>
            <h3 className="text-[14px] font-bold text-text-1 m-0">{title}</h3>
            <p className="text-[12.5px] text-text-2 m-0 mt-1 leading-relaxed">{body}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="h-11 px-5 rounded-xl text-[13px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">Keep it</button>
          <div className="flex-1" />
          <button onClick={onConfirm} className="h-11 px-5 rounded-xl bg-qp-red text-white text-[13px] font-bold hover:brightness-110 active:translate-y-px transition-all inline-flex items-center gap-1.5">
            <span className="w-4 h-4 inline-flex">{Icon.warning}</span>{confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Root
// ═══════════════════════════════════════════════════════════════════════
function SmartPay({ tr }) {
  const [approved, setApproved] = useSP(false);
  const [amount, setAmount] = useSP(0);
  const [showModal, setShowModal] = useSP(false);
  const [showPopup, setShowPopup] = useSP(false);
  const [stepIndex, setStepIndex] = useSP(0);
  const [loading, setLoading] = useSP(false);
  const [resign, setResign] = useSP(false);
  const [confirm, setConfirm] = useSP(null);
  const [toast, setToast] = useSP(null);
  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__spToast); window.__spToast = setTimeout(() => setToast(null), 2800); };

  const doApproved = (amt) => { setAmount(amt); setApproved(true); setShowModal(false); setShowPopup(true); setStepIndex(0); notify('Approved — application found.'); };
  const doIncomplete = () => { setShowModal(false); notify('Application in progress — not yet approved. Please wait and try again.', 'error'); };

  const runStep = (i) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const s = SP_STEPS[i];
      setStepIndex(i + 1);
      notify(s.toast || (s.key === 'Funding' ? 'Funding confirmed' : 'Done'));
    }, 950);
  };
  const refresh = () => { setLoading(true); setTimeout(() => { setLoading(false); notify('Status refreshed.'); }, 800); };

  const resetAll = () => { setApproved(false); setAmount(0); setStepIndex(0); setResign(false); setShowPopup(false); };

  const askCancel = () => setConfirm({
    title: 'Cancel this application?', body: 'This unwinds the SmartPay application and any pending lease steps. This cannot be undone.',
    confirmLabel: 'Cancel application', onConfirm: () => { setConfirm(null); resetAll(); notify('Application cancelled.'); },
  });
  const askReverse = () => setConfirm({
    title: 'Reverse the lease (full return)?', body: 'A FULL_RETURN unwinds the funded lease and refunds via the virtual debit card. Use only when activation cannot complete.',
    confirmLabel: 'Reverse lease', onConfirm: () => { setConfirm(null); setStepIndex(2); notify('Lease reversed successfully.'); },
  });

  return (
    <div className="max-w-[1180px] mx-auto">
      <FlowHead title="SmartPay" sub="Financing lookup & lease origination — embeddable at the point of sale." />

      {!approved ? (
        /* ── Pre-approval: brand hero + trigger variants ── */
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-5 items-start">
          <FlowCard padding={false}>
            <div className="relative px-8 pt-9 pb-8 overflow-hidden">
              <div className="absolute inset-0 opacity-90" style={{ background: `radial-gradient(130% 100% at 100% 0%, ${SP.tint} 0%, transparent 60%)` }} />
              <div className="relative">
                <div className="inline-flex items-center gap-2 h-8 px-3 rounded-full text-[11px] font-bold uppercase tracking-wider mb-5" style={{ background: SP_FLAT, color: SP.ink }}>
                  <span className="w-4 h-4 inline-flex">{SPIco.shieldCheck}</span>SmartPay
                </div>
                <h2 className="text-[28px] font-extrabold m-0 leading-[1.1]" style={{ color: SP.title, letterSpacing: '-0.03em' }}>Offer instant lease financing</h2>
                <p className="text-[14px] mt-3 mb-6 max-w-[440px] leading-relaxed" style={{ color: SP.muted }}>Look up a customer's SmartPay approval with just their email and date of birth, then drive the full lease lifecycle — cart, agreement, funding, and device activation — without leaving checkout.</p>
                <SPTrigger variant="branded" onOpen={() => setShowModal(true)} />
              </div>
            </div>
          </FlowCard>

          <FlowCard>
            <SectionLabel className="mb-1">Trigger variants</SectionLabel>
            <p className="text-[12px] text-text-2 mt-1 mb-4">Host apps drop in any variant — all open the shared lookup modal.</p>
            <div className="space-y-4">
              {[
                { t: 'Branded pill', d: 'SmartPayLookupButtonBranded', el: <SPTrigger variant="branded" onOpen={() => setShowModal(true)} /> },
                { t: 'Base button', d: 'SmartPayLookupButton', el: <SPTrigger variant="base" onOpen={() => setShowModal(true)} /> },
                { t: 'Slot override', d: 'default slot · { open }', el: <SPTrigger variant="slot" onOpen={() => setShowModal(true)} /> },
              ].map(v => (
                <div key={v.t} className="flex items-center justify-between gap-3 p-3.5 rounded-xl" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)' }}>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-bold text-text-1">{v.t}</div>
                    <div className="text-[10.5px] font-mono text-text-3 truncate">{v.d}</div>
                  </div>
                  <div className="flex-shrink-0">{v.el}</div>
                </div>
              ))}
            </div>
          </FlowCard>
        </div>
      ) : (
        /* ── Post-approval: badge + balance + workflow ── */
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <SPBadge amount={amount} />
            <div className="flex items-center gap-2">
              {stepIndex > 1 && (
                <button onClick={() => { setResign(true); notify('Cart changed after agreement.', 'alert'); }}
                  className="h-9 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[11.5px] font-semibold hover:border-border-strong hover:text-text-1 transition-colors">Demo: change cart</button>
              )}
              <button onClick={resetAll} className="h-9 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[11.5px] font-semibold hover:border-border-strong hover:text-text-1 transition-colors">Reset</button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-5 items-start">
            <SPBalance approved={amount} cart={SP_CART} />
            <SPWorkflow stepIndex={stepIndex} loading={loading} resign={resign}
              onAction={runStep} onRefresh={refresh} onCancel={askCancel} onReverse={askReverse}
              onResend={() => { setResign(false); setStepIndex(1); notify('Agreement re-sent to the customer.'); }} />
          </div>
        </div>
      )}

      {showModal && <SPLookupModal onClose={() => setShowModal(false)} onApproved={doApproved} onIncomplete={doIncomplete} />}
      {showPopup && <SPApprovedPopup amount={amount} onClose={() => setShowPopup(false)} onContinue={() => setShowPopup(false)} />}
      {confirm && <SPConfirm {...confirm} onClose={() => setConfirm(null)} />}
      <SPToast toast={toast} />
    </div>
  );
}

Object.assign(window, { SmartPay });
