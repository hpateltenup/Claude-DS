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
function FlowHead({ onBack, title, sub, step, steps, carrierId, onChangeCarrier, tr }) {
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
// No `...rest` destructuring here: in-browser Babel compiles it with a shared global helper
// (`_excluded`) that a later script overwrites, which leaked `className` into the input and
// wiped these base classes whenever a caller passed one. Copy the props by hand instead.
function FieldInput(props) {
  const { mono, big, className = '' } = props;
  const rest = Object.assign({}, props);
  delete rest.mono; delete rest.big; delete rest.className;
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

function Disclosure({ body, acked, onAck, review, terms, onTerms, label, headLabel: headLabelProp, className = '' }) {
  const headLabel = headLabelProp || (review ? 'Review Terms & Conditions' : 'Read aloud to customer');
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
        <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#8A6A00] whitespace-nowrap">{headLabel}</span>
      </div>
      {!review && body && <p className="text-[12.5px] text-text-2 leading-snug m-0 px-4 py-3.5">{body}</p>}
      <button
        onClick={() => onAck(!acked)}
        className={'w-full flex items-center gap-3 px-4 py-3 border-t text-left transition-colors min-h-[52px] ' +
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

// Screen demo controls. They no longer float on the design: each screen's controls render
// as a titled section inside the single Tweaks panel, which opens from the editor's
// Tweaks toggle at the top. Closed panel = no demo controls on screen.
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
  StepIndicator,
  FlowHead, FlowCard, FlowGrid, FlowSection,
  CarrierChip,
  FieldLabel, FieldInput, FieldWithScan, FieldHint,
  Seg, BtnPrimary, BtnGhost, FlowFooter, SectionLabel,
  Disclosure, dataDisclaimer,
});
