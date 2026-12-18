// SmartPay — Option 2 ("Checkout Console" direction).
// Same journey, business rules and validators as Option 1, but a distinct layout:
// an ink console header band, a right slide-in lookup DRAWER (not a centered
// modal), an inline approved ribbon, and a HORIZONTAL segmented stepper with a
// persistent left summary rail (balance + cart) instead of the vertical timeline.
// Built on QPAY design-system tokens + shared ui.jsx primitives; SP2* namespace
// keeps it collision-free from the Option-1 file.

const { useState: useSP2 } = React;

const SP2 = {
  primary: '#7FCBB0', primary2: '#168B6A',
  tint: 'var(--sp-tint)', tintB: 'var(--sp-tintB)',
  deep: 'var(--sp-deep)', ink: '#0F3D35', title: 'var(--sp-title)', muted: 'var(--sp-muted)',
  focus: 'rgba(22,139,106,0.28)',
  baseBg: 'var(--sp-basebg)', baseFg: 'var(--sp-basefg)', baseBorder: 'var(--sp-baseborder)',
};
const SP2_FLAT = '#168B6A';

// Cart category config — mirrors the house cart component (cart-options.jsx).
const SP2_CAT = {
  device:    { tile: 'bg-qp-moss/10',   fg: 'text-qp-moss',   icon: Icon.phone, label: 'Device' },
  accessory: { tile: 'bg-qp-yellow/20', fg: 'text-[#8A6A00]', icon: Icon.box,   label: 'Accessory' },
};
function SP2CatTile({ cat, size = 34 }) {
  const c = SP2_CAT[cat] || SP2_CAT.device;
  return (
    <div className={`grid place-items-center rounded-lg flex-shrink-0 ${c.tile} ${c.fg}`} style={{ width: size, height: size }}>
      <span className="inline-flex" style={{ width: size * 0.5, height: size * 0.5 }}>{c.icon}</span>
    </div>
  );
}

const SP2Ico = {
  shieldCheck: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/><path d="M8.5 12l2.5 2.5L16 9"/></svg>,
  calendar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9h18M8 2.5v4M16 2.5v4"/></svg>,
  doc: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>,
  device: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>,
  spark: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 11-3-6.7"/><path d="M21 4v5h-5"/></svg>,
};

const sp2Money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const SP2_CART = [
  { name: 'iPhone 15 · 128GB', item_type: 'device', retail_price: 1199 },
  { name: 'Case + Screen protector', item_type: 'accessory', retail_price: 89 },
];
const SP2_APPROVAL = 2400;

// ── Toast ────────────────────────────────────────────────────────────
function SP2Toast({ toast }) {
  if (!toast) return null;
  const map = {
    ok:    { bg: SP2.ink, fg: '#fff', icon: Icon.check },
    error: { bg: 'var(--surface)', fg: 'var(--text)', icon: Icon.warning, border: 'var(--border-strong)' },
    alert: { bg: 'var(--surface)', fg: 'var(--text)', icon: Icon.warning, border: 'var(--border-strong)' },
  }[toast.tone] || {};
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[80] anim-toast">
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg border text-[12.5px] font-semibold"
        style={{ background: map.bg, color: map.fg, borderColor: map.border || map.bg }}>
        <span className="w-4 h-4 inline-flex" style={toast.tone === 'ok' ? { color: SP2.primary } : {}}>{map.icon}</span>{toast.msg}
      </div>
    </div>
  );
}

// ── Lime primary button ──────────────────────────────────────────────
function SP2Btn({ children, onClick, disabled, loading, className = '', block }) {
  return (
    <button onClick={onClick} disabled={disabled || loading}
      className={`h-11 px-5 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-1.5 active:translate-y-px transition-all disabled:opacity-45 disabled:cursor-not-allowed disabled:active:translate-y-0 ${block ? 'w-full' : ''} ${className}`}
      style={{ background: disabled ? 'var(--border-strong)' : SP2_FLAT, color: '#fff', boxShadow: disabled ? 'none' : '0 6px 16px -8px rgba(22,139,106,0.5)' }}>
      {loading && <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin opacity-70" />}
      {children}
    </button>
  );
}

// ── Trigger variants ─────────────────────────────────────────────────
function SP2Trigger({ variant, onOpen }) {
  if (variant === 'branded') {
    return (
      <button onClick={onOpen}
        className="inline-flex items-center gap-2.5 h-12 pl-4 pr-5 rounded-full text-[14px] font-extrabold active:translate-y-px transition-all"
        style={{ background: SP2_FLAT, color: '#fff', boxShadow: '0 8px 22px -10px rgba(22,139,106,0.55)' }}>
        <span className="w-5 h-5 inline-flex">{SP2Ico.shieldCheck}</span>SmartPay? Click here
      </button>
    );
  }
  if (variant === 'slot') {
    return (
      <button onClick={onOpen} className="inline-flex items-center gap-1.5 text-[13px] font-bold" style={{ color: SP2.deep }}>
        <span className="w-4 h-4 inline-flex">{SP2Ico.spark}</span>Prequalify with SmartPay →
      </button>
    );
  }
  return (
    <button onClick={onOpen}
      className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-[13px] font-bold border transition-colors"
      style={{ background: SP2.baseBg, borderColor: SP2.baseBorder, color: SP2.baseFg }}>
      <span className="w-[18px] h-[18px] inline-flex">{SP2Ico.shieldCheck}</span>SmartPay Check
    </button>
  );
}

// ── Validators (identical rules) ─────────────────────────────────────
const sp2DobError = (v) => {
  if (!v) return 'Required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Format: YYYY-MM-DD';
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return 'Not a valid date';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (dt >= today) return 'Date must be in the past';
  return '';
};
const sp2EmailError = (v) => {
  if (!v) return 'Required';
  if (!/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(v)) return 'Invalid Email';
  return '';
};

function SP2Field({ label, icon, value, onChange, placeholder, err, touched, onBlur }) {
  const show = touched && err;
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-[0.08em] mb-1.5" style={{ color: SP2.muted }}>{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] inline-flex pointer-events-none" style={{ color: show ? '#B9231D' : SP2.deep }}>{icon}</span>
        <input value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder}
          className="w-full h-[46px] pl-10 pr-3 rounded-lg text-[13px] outline-none transition-all bg-surface-2 text-text-1 placeholder:text-text-3"
          style={{ border: `1.5px solid ${show ? '#B9231D' : 'var(--border-strong)'}`, boxShadow: 'none' }}
          onFocus={e => { if (!show) { e.target.style.borderColor = SP2.primary2; e.target.style.boxShadow = `0 0 0 3px ${SP2.focus}`; } }}
          onBlurCapture={e => { e.target.style.boxShadow = 'none'; if (!show) e.target.style.borderColor = 'var(--border-strong)'; }} />
      </div>
      {show && <div className="text-[11px] font-semibold mt-1.5" style={{ color: '#B9231D' }}>{err}</div>}
    </div>
  );
}

// ── Lookup DRAWER (right slide-in) ───────────────────────────────────
function SP2LookupDrawer({ onClose, onApproved, onIncomplete }) {
  const [email, setEmail] = useSP2('');
  const [dob, setDob] = useSP2('');
  const [touched, setTouched] = useSP2({ email: false, dob: false });
  const [sim, setSim] = useSP2('approved');
  const [loading, setLoading] = useSP2(false);
  const eErr = sp2EmailError(email), dErr = sp2DobError(dob);

  const submit = () => {
    setTouched({ email: true, dob: true });
    if (eErr || dErr) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (sim === 'incomplete') onIncomplete(); else onApproved(SP2_APPROVAL);
    }, 1100);
  };

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/45 z-[70]" />
      <div role="dialog" aria-modal="true" aria-label="SmartPay eligibility check"
        className="fixed z-[71] top-0 right-0 h-full w-[min(440px,100vw)] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col anim-drawer">
        {/* Ink header */}
        <div className="flex items-center justify-between px-6 h-[68px] flex-shrink-0" style={{ background: SP2.ink }}>
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-7 h-7 rounded-lg grid place-items-center" style={{ background: SP2_FLAT, color: '#fff' }}><span className="w-[17px] h-[17px] inline-flex">{SP2Ico.shieldCheck}</span></span>
            <span className="text-[15px] font-extrabold" style={{ letterSpacing: '-0.02em' }}>SmartPay</span>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-8 h-8 grid place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-6">
          <h3 className="text-[19px] font-extrabold m-0 text-text-1" style={{ letterSpacing: '-0.02em' }}>Check eligibility</h3>
          <p className="text-[12.5px] mt-1.5 mb-6 text-text-2 leading-snug">Enter the customer's details to see their approval amount. Soft check — no impact to credit.</p>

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
                    style={sim === o.v ? { background: SP2_FLAT, color: '#fff' } : { color: 'var(--text-2)' }}>{o.l}</button>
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
}

// ── Approved popup ───────────────────────────────────────────────────
function SP2ApprovedPopup({ amount, onClose, onContinue }) {
  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[70]" />
      <div role="dialog" aria-modal="true" aria-label="Approved"
        className="fixed z-[71] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(560px,calc(100vw-32px))] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden anim-in">
        <div className="flex items-center gap-4 px-7 py-6" style={{ background: SP2.ink }}>
          <div className="w-14 h-14 rounded-2xl grid place-items-center flex-shrink-0" style={{ background: SP2_FLAT, color: '#fff' }}>
            <span className="w-8 h-8 inline-flex">{SP2Ico.shieldCheck}</span>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: SP2.primary }}>SmartPay approved</div>
            <div className="text-[38px] font-extrabold leading-none mt-1 font-mono tabular-nums text-white" style={{ letterSpacing: '-0.03em' }}>{sp2Money(amount)}</div>
          </div>
          <button onClick={onClose} aria-label="Close" className="ml-auto self-start w-9 h-9 grid place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="px-7 py-6">
          <p className="text-[13px] m-0 mb-5" style={{ color: SP2.muted }}>The customer is approved to finance up to this amount. Continue to build their cart and originate the lease.</p>
          <div className="flex items-center gap-2.5">
            <button onClick={onClose} className="h-11 px-5 rounded-xl text-[13px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">Not now</button>
            <div className="flex-1" />
            <SP2Btn onClick={onContinue}>Continue to lease<span className="w-4 h-4 inline-flex">{SP2Ico.arrow}</span></SP2Btn>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Compact balance summary (left rail) ──────────────────────────────
function SP2Summary({ approved, cart }) {
  const used = cart.filter(i => ['device', 'accessory'].includes(i.item_type)).reduce((s, i) => s + i.retail_price, 0);
  const available = Math.max(approved - used, 0);
  const pct = Math.min(100, Math.round((used / approved) * 100));
  return (
    <FlowCard padding={false}>
      <div className="px-5 pt-5 pb-4 border-b border-border-soft">
        <SectionLabel>Approval balance</SectionLabel>
        <div className="flex items-end gap-2 mt-2">
          <span className="text-[30px] font-extrabold font-mono tabular-nums leading-none" style={{ color: SP2.title, letterSpacing: '-0.03em' }}>{sp2Money(available)}</span>
          <span className="text-[11px] font-semibold pb-1 text-text-3">available</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden my-3.5" style={{ background: SP2.tint }}>
          <div className="h-full rounded-full transition-all" style={{ width: pct + '%', background: SP2_FLAT }} />
        </div>
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="text-text-2">Used <span className="font-mono font-semibold text-text-1">{sp2Money(used)}</span></span>
          <span className="text-text-2">Approved <span className="font-mono font-semibold text-text-1">{sp2Money(approved)}</span></span>
        </div>
      </div>
      {/* Cart — category tiles + rows, matching the house cart component */}
      <div className="flex items-center gap-2.5 px-5 pt-4 pb-1">
        <span className="w-[18px] h-[18px] inline-flex text-text-2">{Icon.cart}</span>
        <h4 className="text-[13px] font-bold tracking-tight-2 text-text-1 m-0">Financed cart</h4>
        <span className="text-[10px] font-semibold text-text-3 uppercase tracking-wider ml-auto">{cart.length} items</span>
      </div>
      <div className="px-2.5 py-1">
        {cart.map((i, k) => {
          const c = SP2_CAT[i.item_type] || SP2_CAT.device;
          return (
            <div key={k} className="group flex items-center gap-3 px-2.5 py-2.5 rounded-xl hover:bg-surface-2 transition-colors">
              <SP2CatTile cat={i.item_type} />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-text-1 truncate leading-tight">{i.name}</div>
                <span className={`inline-block mt-1 text-[9px] font-bold uppercase tracking-[0.07em] px-1.5 py-0.5 rounded ${c.tile} ${c.fg}`}>{c.label}</span>
              </div>
              <div className="text-[13px] font-bold text-text-1 font-mono tabular-nums">{sp2Money(i.retail_price)}</div>
            </div>
          );
        })}
      </div>
      <div className="px-5 py-3.5 border-t border-border-soft flex items-center justify-between" style={{ background: 'var(--surface-2)' }}>
        <span className="text-[12.5px] font-bold text-text-1">Financed total</span>
        <span className="text-[15px] font-extrabold text-text-1 font-mono tabular-nums">{sp2Money(cart.filter(i => ['device','accessory'].includes(i.item_type)).reduce((s,i)=>s+i.retail_price,0))}</span>
      </div>
    </FlowCard>
  );
}

// ── Steps ────────────────────────────────────────────────────────────
const SP2_STEPS = [
  { key: 'Cart',         label: 'Create cart',      short: 'Cart',      action: 'Create cart',      icon: Icon.cart,     toast: 'Cart created successfully',                 desc: 'Add the approved device and accessories to a SmartPay cart.' },
  { key: 'Agreement',    label: 'Send agreement',   short: 'Agreement', action: 'Send agreement',   icon: SP2Ico.doc,    toast: 'Agreement sent — opened for the customer',  desc: 'Send the lease agreement to the customer to review and sign.' },
  { key: 'Funding',      label: 'Funding',          short: 'Funding',   action: null,               icon: Icon.card,     info: 'Customer must complete funding on their device.', advance: 'Mark funding complete', desc: 'Awaiting the customer to complete funding on their device.' },
  { key: 'Confirmation', label: 'Confirm order',    short: 'Confirm',   action: 'Confirm order',    icon: Icon.check,    toast: 'Lease confirmed',                           desc: 'Confirm the order once funding has cleared.' },
  { key: 'Lease',        label: 'Originate lease',  short: 'Originate', action: 'Originate lease',  icon: Icon.shield,   toast: 'Lease originated successfully!',            desc: 'Originate the lease to lock in the financing terms.' },
  { key: 'Activated',    label: 'Activate device',  short: 'Activate',  action: 'Activate device',  icon: SP2Ico.device, toast: 'Device activated',                          desc: 'Activate the financed device to complete the lifecycle.' },
];

// ── Horizontal connected stepper ─────────────────────────────────────
function SP2Stepper({ stepIndex }) {
  return (
    <div className="flex items-start">
      {SP2_STEPS.map((s, i) => {
        const done = i < stepIndex;
        const current = i === stepIndex;
        const last = i === SP2_STEPS.length - 1;
        return (
          <React.Fragment key={s.key}>
            <div className="flex flex-col items-center gap-2 flex-shrink-0" style={{ width: 68 }}>
              <span className="w-9 h-9 rounded-full grid place-items-center transition-all"
                style={done ? { background: SP2_FLAT, color: '#fff' }
                  : current ? { background: 'var(--surface)', border: `2px solid ${SP2.primary2}`, color: SP2.deep, boxShadow: `0 0 0 4px ${SP2.focus}` }
                  : { background: 'var(--surface-2)', border: '1px solid var(--border-soft)', color: 'var(--text-3)' }}>
                <span className="w-[18px] h-[18px] inline-flex">{done ? Icon.check : s.icon}</span>
              </span>
              <span className={`text-[10.5px] font-bold text-center leading-tight ${current ? 'text-text-1' : done ? 'text-text-2' : 'text-text-3'}`}>{s.short}</span>
            </div>
            {!last && <div className="flex-1 h-0.5 rounded-full mt-[18px] min-w-[12px]" style={{ background: done ? SP2_FLAT : 'var(--border-soft)' }} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Active step panel ────────────────────────────────────────────────
function SP2StepPanel({ stepIndex, loading, resign, onAction, onRefresh, onCancel, onReverse, onResend }) {
  const allDone = stepIndex >= SP2_STEPS.length;
  const s = allDone ? null : SP2_STEPS[stepIndex];
  return (
    <FlowCard padding={false}>
      <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[14px] font-bold tracking-tight-2 text-text-1 m-0">Lease workflow</h3>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: SP2.tint, color: SP2.deep }}>{Math.min(stepIndex, SP2_STEPS.length)}/{SP2_STEPS.length}</span>
        </div>
        <button onClick={onRefresh} disabled={loading} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[11px] font-bold hover:border-border-strong hover:text-text-1 active:translate-y-px transition-colors disabled:opacity-50">
          <span className={`w-3.5 h-3.5 inline-flex ${loading ? 'animate-spin' : ''}`}>{SP2Ico.refresh}</span>Refresh
        </button>
      </div>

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

      <div className="px-6 py-7">
        {allDone ? (
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl grid place-items-center flex-shrink-0" style={{ background: SP2_FLAT, color: '#fff' }}><span className="w-8 h-8 inline-flex">{Icon.check}</span></span>
            <div>
              <div className="text-[18px] font-extrabold" style={{ color: SP2.title, letterSpacing: '-0.02em' }}>Lease active</div>
              <div className="text-[13px] mt-1" style={{ color: SP2.muted }}>Device financed and activated. The lease lifecycle is complete.</div>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-4">
            <span className="w-12 h-12 rounded-2xl grid place-items-center flex-shrink-0" style={{ background: SP2.tint, border: `1px solid ${SP2.baseBorder}`, color: SP2.deep }}>
              <span className="w-6 h-6 inline-flex">{s.icon}</span>
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h4 className="text-[18px] font-extrabold m-0 text-text-1" style={{ letterSpacing: '-0.02em' }}>{s.label}</h4>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: SP2.tint, color: SP2.deep }}>Step {stepIndex + 1}</span>
              </div>
              <p className="text-[13px] text-text-2 mt-1.5 mb-0 leading-relaxed">{s.desc}</p>
              {s.info && <p className="text-[12px] mt-2 mb-0 px-3 py-2 rounded-lg" style={{ background: 'var(--surface-2)', color: 'var(--text-2)' }}>{s.info}</p>}
              <div className="mt-4">
                {s.action ? (
                  <SP2Btn loading={loading} onClick={() => onAction(stepIndex)}>{s.action}<span className="w-4 h-4 inline-flex">{SP2Ico.arrow}</span></SP2Btn>
                ) : (
                  <button onClick={() => onAction(stepIndex)} disabled={loading}
                    className="h-11 px-5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-colors disabled:opacity-50"
                    style={{ borderColor: SP2.tintB, color: SP2.deep, background: 'var(--surface)' }}>
                    {loading && <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin opacity-70" />}
                    {s.advance}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 mt-6 pt-5 border-t border-border-soft">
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
function SP2Confirm({ title, body, confirmLabel, onClose, onConfirm }) {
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
  const [approved, setApproved] = useSP2(false);
  const [amount, setAmount] = useSP2(0);
  const [showDrawer, setShowDrawer] = useSP2(false);
  const [showPopup, setShowPopup] = useSP2(false);
  const [stepIndex, setStepIndex] = useSP2(0);
  const [loading, setLoading] = useSP2(false);
  const [resign, setResign] = useSP2(false);
  const [confirm, setConfirm] = useSP2(null);
  const [toast, setToast] = useSP2(null);
  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__sp2Toast); window.__sp2Toast = setTimeout(() => setToast(null), 2800); };

  const doApproved = (amt) => { setAmount(amt); setApproved(true); setShowDrawer(false); setShowPopup(true); setStepIndex(0); notify('Approved — application found.'); };
  const doIncomplete = () => { setShowDrawer(false); notify('Application in progress — not yet approved. Please wait and try again.', 'error'); };

  const runStep = (i) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const s = SP2_STEPS[i];
      setStepIndex(i + 1);
      notify(s.toast || 'Done');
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
        <div className="space-y-5">
          {/* Ink console hero */}
          <div className="rounded-2xl overflow-hidden shadow-qp-md" style={{ background: SP2.ink }}>
            <div className="relative px-9 py-10 overflow-hidden">
              <div className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(120% 120% at 100% 0%, rgba(127,203,176,0.28) 0%, transparent 55%)` }} />
              <div className="relative max-w-[520px]">
                <div className="inline-flex items-center gap-2 h-8 px-3 rounded-full text-[11px] font-bold uppercase tracking-wider mb-5" style={{ background: SP2_FLAT, color: '#fff' }}>
                  <span className="w-4 h-4 inline-flex">{SP2Ico.shieldCheck}</span>SmartPay
                </div>
                <h2 className="text-[30px] font-extrabold m-0 leading-[1.08] text-white" style={{ letterSpacing: '-0.03em' }}>Offer instant lease financing</h2>
                <p className="text-[14px] mt-3 mb-7 leading-relaxed" style={{ color: 'rgba(246,244,240,0.72)' }}>Look up a customer's SmartPay approval with just their email and date of birth, then drive the full lease lifecycle — cart, agreement, funding, and device activation — without leaving checkout.</p>
                <SP2Trigger variant="branded" onOpen={() => setShowDrawer(true)} />
              </div>
            </div>
          </div>

          {/* Trigger variants */}
          <FlowCard>
            <SectionLabel className="mb-1">Trigger variants</SectionLabel>
            <p className="text-[12px] text-text-2 mt-1 mb-4">Host apps drop in any variant — all open the shared lookup drawer.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { t: 'Branded pill', d: 'SmartPayLookupButtonBranded', el: <SP2Trigger variant="branded" onOpen={() => setShowDrawer(true)} /> },
                { t: 'Base button', d: 'SmartPayLookupButton', el: <SP2Trigger variant="base" onOpen={() => setShowDrawer(true)} /> },
                { t: 'Slot override', d: 'default slot · { open }', el: <SP2Trigger variant="slot" onOpen={() => setShowDrawer(true)} /> },
              ].map(v => (
                <div key={v.t} className="flex flex-col gap-3 p-4 rounded-xl" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)' }}>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-bold text-text-1">{v.t}</div>
                    <div className="text-[10.5px] font-mono text-text-3 truncate">{v.d}</div>
                  </div>
                  <div>{v.el}</div>
                </div>
              ))}
            </div>
          </FlowCard>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Approved ribbon */}
          <div className="flex items-center gap-4 px-5 py-4 rounded-2xl border shadow-qp-sm flex-wrap" style={{ background: 'var(--surface)', borderColor: 'var(--border-soft)' }}>
            <span className="w-11 h-11 rounded-xl grid place-items-center flex-shrink-0" style={{ background: SP2_FLAT, color: '#fff' }}><span className="w-6 h-6 inline-flex">{SP2Ico.shieldCheck}</span></span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: SP2.deep }}>SmartPay approved</div>
              <div className="text-[16px] leading-tight mt-0.5" style={{ color: SP2.title }}>
                <span className="font-extrabold font-mono tabular-nums" style={{ letterSpacing: '-0.02em' }}>{sp2Money(amount)}</span>
                <span className="text-text-2 font-medium"> available to finance this activation.</span>
              </div>
            </div>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              {stepIndex > 1 && (
                <button onClick={() => { setResign(true); notify('Cart changed after agreement.', 'alert'); }}
                  className="h-9 px-3 rounded-lg text-[11.5px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors border border-border-soft">Demo: change cart</button>
              )}
              <button onClick={resetAll} className="h-9 px-3 rounded-lg text-[11.5px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">Remove</button>
            </div>
          </div>

          {/* Horizontal stepper */}
          <FlowCard><SP2Stepper stepIndex={stepIndex} /></FlowCard>

          {/* Summary rail + active step */}
          <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-start">
            <SP2Summary approved={amount} cart={SP2_CART} />
            <SP2StepPanel stepIndex={stepIndex} loading={loading} resign={resign}
              onAction={runStep} onRefresh={refresh} onCancel={askCancel} onReverse={askReverse}
              onResend={() => { setResign(false); setStepIndex(1); notify('Agreement re-sent to the customer.'); }} />
          </div>
        </div>
      )}

      {showDrawer && <SP2LookupDrawer onClose={() => setShowDrawer(false)} onApproved={doApproved} onIncomplete={doIncomplete} />}
      {showPopup && <SP2ApprovedPopup amount={amount} onClose={() => setShowPopup(false)} onContinue={() => setShowPopup(false)} />}
      {confirm && <SP2Confirm {...confirm} onClose={() => setConfirm(null)} />}
      <SP2Toast toast={toast} />
    </div>
  );
}

Object.assign(window, {
  SmartPay,
  // Reusable primitives for embedding SmartPay in other flows (e.g. activation).
  SP2, SP2_FLAT, SP2Ico, SP2Btn, SP2Field, SP2Toast,
  sp2Money, sp2EmailError, sp2DobError, SP2_APPROVAL,
});
