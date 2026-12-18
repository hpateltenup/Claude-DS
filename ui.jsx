// Shared UI primitives — Tailwind utility wrappers used across flows

// Step indicator
function StepIndicator({ step, steps }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-3 whitespace-nowrap">
      {steps.map((s, i) => (
        <React.Fragment key={s.n}>
          <span className={
            step === s.n ? 'text-qp-red font-bold' :
            step > s.n ? 'text-qp-sage' : ''
          }>
            {String(s.n).padStart(2, '0')} {s.label}
          </span>
          {i < steps.length - 1 && <span className="step-bar" />}
        </React.Fragment>
      ))}
    </div>
  );
}

// Section heading inside a flow card.
// Layout: [back] | [title / sub stack] (flex-1) | [chip (top) / stepper (bottom) stack].
// The stepper is pinned to the bottom — it does NOT shift position when the
// carrier chip appears or disappears (chip floats in above it).
function FlowHead({ onBack, title, sub, step, steps, carrierId, onChangeCarrier, tr, stepsRow }) {
  if (stepsRow) return (
    <div className="mb-5">
      <FlowHead onBack={onBack} title={title} sub={sub} carrierId={carrierId} onChangeCarrier={onChangeCarrier} tr={tr} />
      {steps && <div className={'-mt-2 flex justify-end'}><StepIndicator step={step} steps={steps} /></div>}
    </div>
  );
  return (
    <div className="flex items-stretch gap-4 mb-5">
      {onBack && (
        <button
          onClick={onBack}
          className="w-10 h-10 grid place-items-center rounded-xl bg-surface border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong transition-colors flex-shrink-0 self-start">
          <span className="w-[18px] h-[18px] inline-flex">{Icon.back}</span>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0 truncate leading-tight">{title}</h2>
        {sub && <div className="text-[13px] text-text-2 mt-1.5">{sub}</div>}
      </div>
      {(carrierId || steps) && (
        <div className="flex flex-col items-end gap-2.5 flex-shrink-0">
          {carrierId && <CarrierChip carrierId={carrierId} onChange={onChangeCarrier} tr={tr} />}
          {steps && <div className="mt-auto"><StepIndicator step={step} steps={steps} /></div>}
        </div>
      )}
    </div>
  );
}

// Compact carrier chip — sits in the right side of the flow header so the
// cashier can always see which carrier this transaction is for.
function CarrierChip({ carrierId, onChange, tr }) {
  const carrier = CARRIERS.find(c => c.id === carrierId);
  if (!carrier) return null;
  const inner = (
    <div className="h-7 flex items-center">
      <CarrierLogo id={carrier.id} size={26} bare />
    </div>
  );
  if (!onChange) return <div title={carrier.name}>{inner}</div>;
  return (
    <button
      onClick={onChange}
      title={tr?.ctxChange || 'Change carrier'}
      aria-label={tr?.ctxChange || 'Change carrier'}
      className="rounded-lg px-1 hover:bg-surface-2 transition-colors">
      {inner}
    </button>
  );
}

// Card wrapper for the body of a flow
function FlowCard({ children, padding = true }) {
  return (
    <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
      <div className={padding ? 'p-6' : ''}>{children}</div>
    </div>
  );
}

// Two-column section grid
function FlowGrid({ children, cols = 2 }) {
  const c = cols === 2 ? 'grid-cols-2' : 'grid-cols-3';
  return <div className={`grid ${c} gap-5`}>{children}</div>;
}

// Boxed sub-section
function FlowSection({ num, title, sub, children, action, className = '' }) {
  return (
    <div className={'bg-surface-2 border border-border-soft rounded-xl p-5 ' + className}>
      <div className="flex items-start gap-3 mb-3.5">
        {num != null && (
          <div className="w-7 h-7 rounded-full bg-text-1 text-bg grid place-items-center text-[12px] font-bold flex-shrink-0">{num}</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-bold tracking-tight-2 text-text-1">{title}</div>
          {sub && <div className="text-[11px] text-text-2 mt-0.5 leading-snug max-w-[52ch]">{sub}</div>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

// Field label
function FieldLabel({ children, className = '' }) {
  return (
    <label className={`block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5 ${className}`}>
      {children}
    </label>
  );
}

// Plain field input
function FieldInput({ mono, big, className = '', ...rest }) {
  return (
    <input
      className={
        'w-full bg-surface border border-border-soft rounded-lg outline-none text-text-1 placeholder:text-text-3 ' +
        'focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors ' +
        'disabled:bg-surface-2 disabled:text-text-2 disabled:border-border-soft disabled:cursor-not-allowed disabled:shadow-none ' +
        (big ? 'text-[22px] font-semibold py-3.5 px-4 tracking-[0.1em] ' : 'text-[13px] py-3 px-3 ') +
        (mono ? 'font-mono tabular-nums ' : '') +
        className
      }
      {...rest}
    />
  );
}

// Field with scan button on the right
function FieldWithScan({ value, onChange, placeholder, mono, maxLength, scan = true }) {
  return (
    <div className="flex gap-2">
      <FieldInput value={value} onChange={onChange} placeholder={placeholder} mono={mono} maxLength={maxLength} />
      {scan && (
        <button
          title="Scan"
          className="w-12 h-[46px] rounded-lg bg-qp-black text-qp-yellow grid place-items-center hover:brightness-110 active:translate-y-px transition-all flex-shrink-0">
          <span className="w-[18px] h-[18px] inline-flex">{Icon.qr}</span>
        </button>
      )}
    </div>
  );
}

// Hint text under a field
function FieldHint({ children }) {
  return <div className="text-[11px] text-text-3 mt-1.5">{children}</div>;
}

// Segmented control
function Seg({ options, value, onChange, fullWidth }) {
  return (
    <div className={`flex bg-surface-2 border border-border-soft rounded-xl p-1 gap-0.5 ${fullWidth ? '' : 'w-fit'}`}>
      {options.map(o => {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        const on = value === v;
        return (
          <button key={v}
            onClick={() => onChange(v)}
            className={
              'px-4 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ' +
              (on ? 'bg-surface text-text-1 shadow-qp-sm' : 'text-text-2 hover:text-text-1')
            }>
            {l}
          </button>
        );
      })}
    </div>
  );
}

// Primary action button
function BtnPrimary({ children, disabled, onClick, type = 'button', className = '' }) {
  return (
    <button
      onClick={onClick}
      type={type}
      disabled={disabled}
      className={
        'h-11 px-6 rounded-xl bg-qp-red text-white text-[13px] font-bold shadow-qp-btn ' +
        'hover:brightness-95 active:translate-y-px ' +
        'disabled:bg-border-strong disabled:text-text-3 disabled:shadow-none disabled:cursor-not-allowed ' +
        'transition-all whitespace-nowrap ' + className
      }>
      {children}
    </button>
  );
}

// Ghost button
function BtnGhost({ children, onClick, disabled, className = '' }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={
        'h-11 px-5 rounded-xl text-[13px] font-semibold text-text-2 transition-colors flex items-center gap-1.5 ' +
        (disabled ? 'opacity-40 cursor-not-allowed ' : 'hover:bg-surface-2 hover:text-text-1 ') + className
      }>
      {children}
    </button>
  );
}

// Footer of a flow card
function FlowFooter({ children }) {
  return (
    <div className="flex items-center gap-2.5 mt-6 pt-5 border-t border-border-soft -mx-6 px-6">
      {children}
    </div>
  );
}

// Section label
function SectionLabel({ children, className = '' }) {
  return (
    <div className={`text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 ${className}`}>
      {children}
    </div>
  );
}

// ── Disclosure (Option C — Banded) ───────────────────────────────────
// One consistent read-aloud / Terms disclosure across Plan, Review, and
// Quick Pay. Amber header band + body + acknowledgement bar (sage when
// checked). Controlled: parent owns `acked` and gates its CTA on it.
//   read-aloud:  <Disclosure body={…} acked onAck [terms] [label] />
//   review T&C:  <Disclosure review acked onAck />
const DiscSpeaker = (
  <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
    <path d="M4 9 H7 L12 5 V19 L7 15 H4 Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M16 9 a4 4 0 0 1 0 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M18.6 6.4 a8 8 0 0 1 0 11.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

function Disclosure({ body, acked, onAck, review, terms, onTerms, label, head, className = '' }) {
  const headLabel = head || (review ? 'Review Terms & Conditions' : 'Read aloud to customer');
  const headIcon = review ? Icon.shield : DiscSpeaker;
  const ackLabel = label || (review
    ? 'I have read the following information to the customer.'
    : 'I have read the above information to the customer.');
  const termsText = typeof terms === 'string'
    ? terms
    : review ? 'Terms and Conditions ›' : terms ? 'Terms & Conditions ›' : null;
  return (
    <div className={'rounded-xl border border-border-soft bg-surface overflow-hidden shadow-qp-sm ' + className}>
      <div className="flex items-center gap-2.5 px-4 py-2.5" style={{ background: 'rgba(250,174,66,0.20)' }}>
        <span className="w-[18px] h-[18px] inline-flex text-[#8A6A00] flex-shrink-0">{headIcon}</span>
        <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#8A6A00]">{headLabel}</span>
      </div>
      {!review && body && <p className="text-[12.5px] text-text-2 leading-snug m-0 px-4 py-3.5">{body}</p>}
      <button
        type="button" role="checkbox" aria-checked={!!acked}
        onClick={() => onAck(!acked)}
        className={'w-full flex items-center gap-3 px-4 py-3 border-t text-left focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-qp-red transition-colors min-h-[52px] ' +
          (acked ? 'border-qp-sage/30' : 'border-border-soft hover:bg-black/[0.02]')}
        style={acked ? { background: 'rgba(22,139,106,0.07)' } : {}}>
        <span className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' +
          (acked ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}>
          <span className="w-3 h-3 inline-flex">{Icon.check}</span>
        </span>
        <span className="text-[12.5px] font-semibold text-text-1">{ackLabel}</span>
        <span className="flex-1" />
        {termsText && (onTerms ? (
          <span onClick={e => { e.stopPropagation(); onTerms(); }} className="text-[12px] font-semibold text-qp-red hover:underline whitespace-nowrap">{termsText}</span>
        ) : (
          <span className="text-[12px] font-semibold text-qp-red whitespace-nowrap">{termsText}</span>
        ))}
      </button>
    </div>
  );
}

// Standard QPAY data-disclaimer copy (read-aloud).
function dataDisclaimer(carrierName) {
  return `${carrierName || 'The carrier'} may slow data speeds when the network is busy. Data usage will allow 30 GB high speed, then 1.5 Mbps for the remainder of the monthly plan cycle.`;
}

// Pay Ahead bar — calendar icon + question/sub on the left, DS VSelectButton (1/3/6/12) on the right.
function PayAheadBar({ labelId, title, sub, flag, options, value, onChange, className = '' }) {
  return (
    <div className={'flex items-center justify-between gap-4 flex-wrap rounded-xl border border-border-soft bg-surface-2 px-4 py-3 ' + className}>
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-8 h-8 rounded-full grid place-items-center flex-shrink-0 text-[#8A6A00]" style={{ background: 'rgba(250,174,66,0.16)' }} aria-hidden="true"><svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg></span>
        <div className="min-w-0">
          <div id={labelId} className="text-[12px] font-bold tracking-[0.04em] text-text-1 inline-flex items-center gap-2">{title}{flag}</div>
          <div className="text-[11.5px] text-text-2 mt-0.5">{sub}</div>
        </div>
      </div>
      <div role="group" aria-labelledby={labelId} className="flex-shrink-0 flex items-center">
        {React.createElement(window.QpayDesignSystem_d083ea.VSelectButton, { key: labelId + value, options, modelValue: value, onChange })}
      </div>
    </div>
  );
}

// Page-to-page navigation that works inside the migrated canvas: assigning
// window.location.href is blocked there, but a real link click is routed to the page.
function openProjectPage(file) {
  const a = document.createElement('a');
  a.href = file; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
}
// Open the POS app on a given screen (the POS restores its screen from qpay-state).
function goToPOS(screen) {
  const known = ['billpay','inventory','orders','invoices','transactions','preferences'];
  try {
    const s = JSON.parse(localStorage.getItem('qpay-state') || '{}');
    s.screen = known.includes(screen) ? screen : 'home';
    localStorage.setItem('qpay-state', JSON.stringify(s));
  } catch (e) {}
  openProjectPage('QPAY POS.html');
}

function SalesTabs({ value }) {
  const pages = { invoices: 'Invoices.html', orders: 'Orders.html', transactions: 'Transactions.html' };
  return (
    <div className="mb-4">
      <Seg options={[{ value: 'invoices', label: 'Invoices' }, { value: 'orders', label: 'Orders' }, { value: 'transactions', label: 'Transactions' }]} value={value}
        onChange={(v) => { if (v === value) return; if (window.__qpNav) window.__qpNav(v); else openProjectPage(pages[v]); }} />
    </div>
  );
}

// Keypad "Clear all" key (bottom-left slot): empties the number field(s) in one tap. Shared by every phone keypad.
function KeypadClearKey({ onClick, disabled, label = 'Clear all' }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red disabled:opacity-40 disabled:pointer-events-none">
      <i className="pi pi-eraser" style={{ fontSize: 18 }} aria-hidden="true" />
    </button>
  );
}

// Confirm Payment drawer (DS VConfirmDrawer): username + password checked by an API call before a sale is added to the cart.
// verify(user, pwd, done) runs the check and calls done(true | false); onVerified runs after a correct login.
const CPD_EN = { title: 'Confirm Payment', body: 'Please Enter Username and Password', username: 'Username', password: 'Password',
  showPwd: 'Show password', hidePwd: 'Hide password', bad: 'Username or password is incorrect.', cancel: 'Cancel', submit: 'Submit', verifying: 'Verifying…' };
function ConfirmPaymentDrawer({ labels, verify, onVerified, onClose, idPrefix = 'cpd' }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const L = { ...CPD_EN, ...(labels || {}) };
  const [user, setUser] = React.useState('');
  const [pwd, setPwd] = React.useState('');
  const [show, setShow] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(null);
  const alive = React.useRef(true);
  React.useEffect(() => () => { alive.current = false; }, []);
  const ready = !!user.trim() && !!pwd && !busy;
  const close = () => { if (!busy) onClose(); };
  const submit = () => {
    if (!ready) return;
    setBusy(true); setErr(null);
    verify(user.trim(), pwd, (ok) => {
      if (!alive.current) return;
      setBusy(false);
      if (ok) { onVerified(); return; }
      setErr(L.bad); setPwd('');
      setTimeout(() => { const el = document.getElementById(idPrefix + '-pwd'); if (el) el.focus(); }, 0);
    });
  };
  const stage = document.getElementById('stage');
  if (!DS.VConfirmDrawer || !stage) return null;
  const req = <span className="text-qp-red ml-1" aria-hidden="true">*</span>;
  return ReactDOM.createPortal(React.createElement(DS.VConfirmDrawer, {
    visible: true, position: 'right', header: L.title, onCancel: close,
    footer: () => (
      <div className="flex gap-2">
        {React.createElement(DS.VButton, { buttonType: 'button', severity: 'secondary', variant: 'outlined', customClass: 'flex-1', label: L.cancel, disabled: busy, onClick: close })}
        {React.createElement(DS.VButton, { buttonType: 'submit', form: idPrefix + '-form', severity: 'primary', customClass: 'flex-1', label: busy ? L.verifying : L.submit, loading: busy, disabled: !ready })}
      </div>
    ),
  },
    <form id={idPrefix + '-form'} noValidate onSubmit={e => { e.preventDefault(); submit(); }} className="flex flex-col gap-4">
      <p className="text-[13px] text-text-2 m-0">{L.body}</p>
      {err && (DS.VMessage ? React.createElement(DS.VMessage, { severity: 'error', size: 'small' }, <span role="alert">{err}</span>) : <div role="alert" className="text-[11.5px] text-qp-red font-semibold">{err}</div>)}
      <div>
        <FieldLabel><span id={idPrefix + '-user-l'}>{L.username}</span>{req}</FieldLabel>
        <FieldInput id={idPrefix + '-user'} aria-labelledby={idPrefix + '-user-l'} aria-required="true" autoComplete="username" autoFocus value={user} disabled={busy} aria-invalid={!!err}
          onChange={e => { setUser(e.target.value); setErr(null); }} />
      </div>
      <div>
        <FieldLabel><span id={idPrefix + '-pwd-l'}>{L.password}</span>{req}</FieldLabel>
        <div className="relative">
          <FieldInput id={idPrefix + '-pwd'} aria-labelledby={idPrefix + '-pwd-l'} aria-required="true" type={show ? 'text' : 'password'} autoComplete="current-password" className="pr-11" value={pwd} disabled={busy} aria-invalid={!!err}
            onChange={e => { setPwd(e.target.value); setErr(null); }} />
          <button type="button" onClick={() => setShow(v => !v)} disabled={busy} aria-label={show ? L.hidePwd : L.showPwd} aria-pressed={show}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-qp-red disabled:opacity-50">
            <i className={'pi ' + (show ? 'pi-eye-slash' : 'pi-eye')} style={{ fontSize: 15 }} aria-hidden="true" />
          </button>
        </div>
      </div>
    </form>
  ), stage);
}

function TwSection({ title, onReset, resetLabel = 'Reset tweaks', children }) {
  const [slot, setSlot] = React.useState(() => window.__qpTwSlot || null);
  React.useEffect(() => {
    const h = () => setSlot(window.__qpTwSlot || null);
    window.addEventListener('qp-tweaks-slot', h); h();
    return () => window.removeEventListener('qp-tweaks-slot', h);
  }, []);
  if (!slot || !slot.isConnected) return null;
  return ReactDOM.createPortal(
    <section aria-label={title} className="pb-4 mb-4 border-b-2 border-border-soft">
      <h6 className="m-0 mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red">
        <span className="w-3.5 h-3.5 inline-flex flex-shrink-0" aria-hidden="true">{Icon.settings}</span><span className="min-w-0">{title}</span>
      </h6>
      {children}
      {onReset && (
        <button type="button" onClick={onReset}
          className="mt-3 w-full h-9 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 hover:border-qp-red hover:text-qp-red transition-colors">{resetLabel}</button>
      )}
    </section>, slot);
}

Object.assign(window, {
  TwSection,
  KeypadClearKey, ConfirmPaymentDrawer, SalesTabs, StepIndicator, PayAheadBar, openProjectPage, goToPOS,
  FlowHead, FlowCard, FlowGrid, FlowSection,
  CarrierChip,
  FieldLabel, FieldInput, FieldWithScan, FieldHint,
  Seg, BtnPrimary, BtnGhost, FlowFooter, SectionLabel,
  Disclosure, dataDisclaimer,
});
