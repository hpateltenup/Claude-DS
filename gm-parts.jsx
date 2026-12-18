// GenMobile — shared blocks: formatting, flag annotation, plan/add-on card, details modal,
// CPNI PIN form (A-03 / C-03 / D-03 / E-03 / B-04 dialog), centered dialog shell, Flows panel.

const gmFmtPhone = (n) => { const p = (n || '').padEnd(10, '•'); return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`; };
const gmMoney = (v) => '$' + (Number(v) || 0).toFixed(2);
const gmDate = (iso) => { if (!iso) return null; const d = new Date(iso); if (isNaN(d)) return null; return String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + '/' + d.getFullYear(); };
const gmToday = () => gmDate(new Date().toISOString());
const gmSuffix = (carrier) => carrier === 'TMB' ? ' PINK' : carrier === 'TELGOOATT' ? ' BLU' : '';

// Flag Register annotation — design-review only (visible while Tweaks mode is on).
const GMAnnotCtx = React.createContext(false);
function GMFlag({ name }) {
  const on = React.useContext(GMAnnotCtx);
  if (!on) return null;
  return <span className="inline-flex items-center h-[18px] px-1.5 rounded-md border border-dashed border-border-strong bg-surface text-[9.5px] font-mono font-semibold text-text-3 whitespace-nowrap align-middle" title="Flag Register">{name}</span>;
}

// Adapts a GenMobile product (plan or add-on) into the shared PlanCardDetailed / PlanDetailsDrawer
// shape — GenMobile renders through window.PlanCardDetailed + window.PlanDetailsDrawer directly so
// the card and the full-details drawer are pixel-identical to AT&T / Cricket.
// Multi-month pricing: exact discount match (absolute total) wins, else amount × months, else base.
function gmMultiMonth(p, additionalMonths, discounts) {
  const n = additionalMonths || 0;
  const entry = (discounts || []).find(d => d.additionalMonths === n);
  const match = entry && (entry.options || []).find(o => o.planCode === p.carrierProductCode);
  const amount = match ? match.discount : n > 0 ? p.amount * (n + 1) : p.amount;
  const name = n > 0 ? `${p.name} (${n + 1} Months)` : p.name;
  const source = match ? 'discount' : n > 0 ? 'multiply' : 'base';
  return { amount, name, source };
}

function gmPlanShape(p, suffix, N, priceFor) {
  if (!p) return null;
  const price = priceFor ? priceFor(p, N) : p.amount;
  const name = (N > 0 ? `${p.name} (${N + 1} Months)` : p.name) + (suffix || '');
  return {
    id: p.id, carrierProductCode: p.carrierProductCode, _raw: p,
    name, price, perks: p.fullDescription || p.abbreviatedDescription || [],
    talk: p.talk, text: p.text, data: p.data,
    hotspot: p.hotspot === 'Yes' ? 'Included' : 'Not included',
    g5: p.hotspot === 'Yes' ? 'Hotspot included' : 'Standard LTE/5G', days: 30, intl: 'Not included',
    popular: false, bestValue: false,
  };
}

// Right-side drawer shell — same slide-in pattern as the AT&T / Cricket PlanDetailsDrawer
// (overlay + right panel), used wherever GenMobile previously opened a centered dialog.
function GMDialog({ title, icon, onClose, width = 460, children, footer, labelId }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = el.querySelector('[data-autofocus]') || el.querySelector('button'); f && f.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const nodes = [...el.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex="0"]')];
      if (!nodes.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    };
    el.addEventListener('keydown', onKey);
    return () => el.removeEventListener('keydown', onKey);
  }, []);
  const stage = document.getElementById('stage');
  if (!stage) return null;
  return ReactDOM.createPortal(
    <div className="absolute inset-0 z-[80]">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelId}
        className="absolute right-0 top-0 bottom-0 bg-surface border-l border-border-soft flex flex-col anim-drawer" style={{ width }}>
        <div className="flex items-center gap-3 px-5 h-14 border-b border-border-soft flex-shrink-0">
          {icon && <span className="w-8 h-8 rounded-lg grid place-items-center text-text-1 flex-shrink-0 bg-surface-2 border border-border-soft"><span className="w-[18px] h-[18px] inline-flex">{icon}</span></span>}
          <h3 id={labelId} className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1 truncate">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors -mr-1.5 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5 flex-shrink-0">{footer}</div>}
      </div>
    </div>, stage);
}

// F2 — CPNI PIN (CpniComponent.vue). Client-side compare against accountPassword (V3, V4).
function GMCpniForm({ expected, onValid, onSendLink, autoFocus = true, idPrefix = 'gm-cpni', backBtn }) {
  const [pin, setPin] = React.useState('');
  const [err, setErr] = React.useState(null);
  const [cooldown, setCooldown] = React.useState(30);
  const [resent, setResent] = React.useState(false);
  const [otpKey, setOtpKey] = React.useState(0);
  React.useEffect(() => { if (cooldown <= 0) return; const t = setTimeout(() => setCooldown(c => c - 1), 1000); return () => clearTimeout(t); }, [cooldown]);
  React.useEffect(() => { if (!resent) return; const t = setTimeout(() => setResent(false), 2800); return () => clearTimeout(t); }, [resent]);
  const resendPin = () => { if (cooldown > 0) return; setPin(''); setErr(null); setCooldown(30); setResent(true); setOtpKey(k => k + 1); };
  const resendBtn = (
    <button type="button" disabled={cooldown > 0} onClick={resendPin}
      className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-text-1 hover:border-text-3 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red">
      <i className="pi pi-send text-[14px] leading-none" aria-hidden="true"></i>{cooldown > 0 ? 'Resend PIN in ' + cooldown + 's' : 'Resend PIN'}
    </button>
  );
  const validate = (v = pin) => {
    if (!v) { setErr(GM_T.pinRequired); return; }
    if (v !== String(expected)) { setErr(GM_T.pinInvalid); return; }
    setErr(null); onValid();
  };
  return (
    <div>
      <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
        <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.pin}</span>
        <div>
          <div className="text-[13px] font-bold text-text-1">{GM_T.cpniMsg}</div>
          <p className="text-[12px] text-text-2 m-0 mt-0.5">{GM_T.cpniSub}</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-border-soft bg-surface-2 p-5">
        <FieldLabel>{GM_T.enterPin}</FieldLabel>
        <div className="flex gap-3 items-center flex-wrap">
          <div key={otpKey} id={idPrefix + '-pin'} role="group" aria-label={GM_T.enterPin} aria-describedby={idPrefix + '-err'}
            onChange={e => { const v = Array.from(e.currentTarget.querySelectorAll('.qp-otp input')).map(i => i.value).join(''); setPin(v); setErr(null); }}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); validate(); } }}>
            {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { length: 4, integerOnly: true, mask: true, size: 'large', invalid: !!err, autoFocus })}
          </div>
          {!backBtn && <BtnPrimary disabled={pin.length !== 4} onClick={() => validate()}>{GM_T.validatePin}</BtnPrimary>}
          {!backBtn && resendBtn}
        </div>
        {resent && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-sage anim-in" role="status"><span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>A new PIN has been sent. Enter it above.</div>}
        <div id={idPrefix + '-err'} aria-live="polite">{err && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{err}</div>}</div>
      </div>
      <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-border-soft bg-surface-2 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-5 h-5 inline-flex text-text-2 flex-shrink-0">{Icon.mail}</span>
          <span className="text-[12.5px] text-text-2 min-w-0">{GM_T.forgot}</span>
        </div>
        <button type="button" onClick={onSendLink}
          className="h-10 px-4 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors inline-flex items-center gap-2 flex-shrink-0 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-qp-red">
          {GM_T.sendLink}
        </button>
      </div>
      {backBtn && (
        <FlowFooter>
          {backBtn}
          <div className="flex-1" />
          {resendBtn}
          <BtnPrimary disabled={pin.length !== 4} onClick={() => validate()}>{GM_T.validatePin}</BtnPrimary>
        </FlowFooter>
      )}
    </div>
  );
}

// Labelled read-only value (detail grid cell)
function GMField({ label, children, mono, className }) {
  return (
    <div className={'min-w-0 ' + (className || '')}>
      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap truncate">{label}</dt>
      <dd className={'m-0 text-[13px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</dd>
    </div>
  );
}

// Inline error banner (showErrorBanner)
function GMErrorBanner({ text, flag }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
      <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
      <p className="text-[12.5px] text-text-1 m-0 flex-1">{text}</p>
      {flag && <GMFlag name={flag} />}
    </div>
  );
}

// ── Flows (tweaks) panel — exactly the spec's Tweaks Panel table, minus Language (per review) ──
function GMSeg({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex bg-surface-2 border border-border-soft rounded-xl p-1 gap-0.5 mt-1.5">
      {options.map(o => {
        const on = value === o.value;
        return (
          <button key={String(o.value)} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)} title={o.label}
            className={'flex-1 min-w-0 px-1.5 py-1.5 rounded-lg text-[11.5px] font-semibold truncate transition-all focus-visible:ring-2 focus-visible:ring-qp-red ' + (on ? 'bg-surface text-text-1 shadow-qp-sm' : 'text-text-2 hover:text-text-1')}>{o.label}</button>
        );
      })}
    </div>
  );
}
function GMToggle({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red ' + (on ? 'bg-qp-red' : 'bg-border-strong')}>
      <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}
const GMRow = ({ title, note, children, first }) => (
  <div className={first ? '' : 'border-t border-border-soft mt-2 pt-2.5'}>
    <div className="text-[12.5px] font-semibold text-text-1 truncate" title={typeof title==='string'?title:undefined}>{title}</div>
    {note && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{note}</div>}
    {children}
  </div>
);
const GMFlagRow = ({ on, onChange, title, note, first, tag }) => (
  <div className={'flex items-start justify-between gap-3 ' + (first ? '' : 'border-t border-border-soft mt-2 pt-2.5')}>
    <div className="min-w-0">
      <div className="text-[11.5px] font-semibold font-mono text-text-1 break-all">{title}</div>
      <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{note}</div>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-1">{on ? 'On' : 'Off'} · {tag || 'note only'}</div>
    </div>
    <GMToggle on={on} onChange={onChange} label={title} />
  </div>
);
const GMGroup = ({ children }) => <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-red mt-4 mb-1.5">{children}</div>;


// Shared Pay Ahead pricing tweaks (change plan + activation): plan pick, months, discounts API, live readout.
function GMPricingTweaks({ plans, selCode, onPick, months, onMonths, discountsState, onDiscounts, first }) {
  const discounts = discountsState === 'present' ? GM_DISCOUNTS : [];
  const sel = plans.find(p => p.carrierProductCode === selCode) || null;
  const r = sel ? gmMultiMonth(sel, months, discounts) : null;
  const m = months + 1, full = sel ? sel.amount * m : 0, save = sel ? Math.max(0, full - r.amount) : 0;
  const money = v => '$' + (Number.isInteger(v) ? v : Number(v).toFixed(2));
  const srcLabel = { discount: 'Discount table match', multiply: 'Fallback · amount × ' + m, base: 'Base amount' };
  const tag = p => { const s = gmMultiMonth(p, months, discounts).source; return s === 'discount' ? ' · discount' : s === 'multiply' ? ' · ×' + m : ''; };
  return (<>
    <GMRow first={first} title="Discounts API (GET /product/discounts)" note="Present → exact planCode + additionalMonths match uses the absolute discount total. Absent / no match → amount × months.">
      <GMSeg label="Discounts" options={[{ value: 'present', label: 'Present' }, { value: 'absent', label: 'Absent' }]} value={discountsState} onChange={onDiscounts} />
    </GMRow>
    <GMRow title="Pay Ahead months" note="1 / 3 / 6 / 12 → additionalMonths 0 / 2 / 5 / 11. Plan cards stay monthly; only the breakdown changes.">
      <GMSeg label="Pay Ahead" options={GM_PAY_AHEAD.map(o => ({ value: o.value, label: o.label }))} value={months} onChange={onMonths} />
    </GMRow>
    <GMRow title="Selected plan" note="Tag shows the pricing path at the current months. 109–112 are in the discount table; 41 / 113 fall back.">
      <select value={selCode || ''} onChange={e => onPick(e.target.value || null)} aria-label="Selected plan"
        className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
        <option value="">None</option>
        {plans.map(p => <option key={p.carrierProductCode} value={p.carrierProductCode}>{money(p.amount)} · {p.carrierProductCode}{tag(p)}</option>)}
      </select>
      {r && (
        <div className="mt-2 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Pricing result">
          {[['Source', srcLabel[r.source]], [money(sel.amount) + ' × ' + m, money(full)], ['Pay-ahead savings', save > 0 ? '−' + money(save) : '—'], ['Due today', money(r.amount)]].map(([k, v]) => (
            <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
          ))}
        </div>
      )}
    </GMRow>
  </>);
}


function useFlowPanelDrag() {
  const ref = React.useRef(null);
  const [off, setOff] = React.useState({ x: 0, y: 0 });
  const onPointerDown = (e) => {
    const el = ref.current; if (!el) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    const sc = r.width / el.offsetWidth || 1;
    const sx = e.clientX, sy = e.clientY, base = { ...off }, m = 8;
    const move = (ev) => {
      let dx = ev.clientX - sx, dy = ev.clientY - sy;
      dx = Math.min(Math.max(dx, m - r.left), window.innerWidth - m - r.right);
      dy = Math.min(Math.max(dy, m - r.top), window.innerHeight - m - r.bottom);
      setOff({ x: base.x + dx / sc, y: base.y + dy / sc });
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.body.style.cursor = ''; };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    document.body.style.cursor = 'grabbing';
  };
  const style = { translate: off.x + 'px ' + off.y + 'px' };
  const handle = (
    <button type="button" onPointerDown={onPointerDown} aria-label="Drag to move panel" title="Drag to move"
      className="w-7 h-7 grid place-items-center rounded-lg border border-border-soft bg-surface text-text-3 hover:text-text-1 hover:bg-surface-2 hover:border-border-strong cursor-grab active:cursor-grabbing touch-none transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3" r="1.2"/><circle cx="9" cy="3" r="1.2"/><circle cx="5" cy="7" r="1.2"/><circle cx="9" cy="7" r="1.2"/><circle cx="5" cy="11" r="1.2"/><circle cx="9" cy="11" r="1.2"/></svg>
    </button>
  );
  return { ref, style, handle };
}
window.useFlowPanelDrag = useFlowPanelDrag;

function GMFlowsPanel({ tw, setTw, onClose, onReset, svc, pricing }) {
  const s = (k) => (v) => setTw(k, v);
  const yn = (a, b) => [{ value: a[0], label: a[1] }, { value: b[0], label: b[1] }];
  const drag = useFlowPanelDrag();
  return (
    <div ref={drag.ref} style={drag.style} role="dialog" aria-label="GenMobile flows" className="absolute bottom-[70px] right-4 z-[1001] w-[350px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">GenMobile flows</h5>
        <div className="flex items-center gap-1.5">
        {drag.handle}
        <button type="button" onClick={onReset} aria-label="Reset all flow options to the normal flow" title="Reset to normal flow"
          className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
        <button onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <div className="rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test values">
          {[['Phone (found)', gmFmtPhone('1111111111')], ['Any other phone', 'Account Not Found'], ['CPNI / swap PIN', GM_DEMO.pin], ['New SIM (C)', GM_DEMO.newSim], ['ZIP (D)', GM_DEMO.zip]].map(([k, v]) => (
            <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
          ))}
        </div>

        <GMGroup>Review</GMGroup>
        <GMFlagRow first on={tw.showAnnot} onChange={s('showAnnot')} title="Show flag labels" note="Dashed Flag Register tags next to conditional elements. Design-review only." />

        <GMGroup>Feature flags</GMGroup>
        <GMFlagRow first on={tw.bannerFlag} onChange={s('bannerFlag')} title="DynamicSmallBannerIsEnabled" tag="drives banner" note="Promo banner slot (E12) on B / E review." />

        <GMGroup>Entry</GMGroup>
        <GMRow first title="Launch mode" note="Hub-launched: steps 01–03 pre-completed. Stand-alone: phone (+ CPNI for C/D/E) runs. Restarts the open service B–E.">
          <GMSeg label="Launch mode" options={yn(['hub', 'Hub-launched'], ['standalone', 'Stand-alone'])} value={tw.launch} onChange={s('launch')} />
        </GMRow>
        <GMRow title="Cancel returns to hub" note="On: Cancel from B–E returns to the hub, skipping CPNI.">
          <GMSeg label="backToLookUp" options={yn([false, 'Off'], [true, 'On'])} value={tw.backToLookUp} onChange={s('backToLookUp')} />
        </GMRow>

        <GMGroup>CPNI</GMGroup>
        <GMRow first title="CPNI PIN status" note="Drives CPNI step vs hub and the hub tiles (cpniAccepted). Expired = 15-min timer → back to CPNI.">
          <GMSeg label="PIN state" options={[{ value: 'notVerified', label: 'Not verified' }, { value: 'verified', label: 'Verified' }, { value: 'expired', label: 'Expired' }]} value={tw.pinState} onChange={s('pinState')} />
        </GMRow>
        <GMRow title="Send PIN link result" note="Success / error toast.">
          <GMSeg label="Send Link" options={yn(['success', 'Success'], ['error', 'Error'])} value={tw.sendLink} onChange={s('sendLink')} />
        </GMRow>

        <GMGroup>Lookup</GMGroup>
        <GMRow first title="Account lookup result" note="Not found → Account Not Found (A–D) or toast (E).">
          <GMSeg label="Customer details" options={yn(['found', 'Found'], ['notfound', 'Not found'])} value={tw.customer} onChange={s('customer')} />
        </GMRow>
        <GMRow title="Port-in status">
          <GMSeg label="Port status" options={[{ value: 'present', label: 'Present' }, { value: 'absent', label: 'Absent' }, { value: 'error', label: 'Error' }]} value={tw.port} onChange={s('port')} />
        </GMRow>
        <GMRow title="Balance lookup result" note="Data Details, or the balance toast on lookup.">
          <GMSeg label="Balance" options={yn(['success', 'Success'], ['error', 'Error'])} value={tw.balance} onChange={s('balance')} />
        </GMRow>
        <GMRow title="Plans lookup result" note="Cards, or the products toast on lookup.">
          <GMSeg label="Products" options={yn(['success', 'Success'], ['error', 'Error'])} value={tw.products} onChange={s('products')} />
        </GMRow>

        {svc === 'A' && (<>
        <GMGroup>Hub</GMGroup>
        <GMRow first title="Add-ons available" note="On = plans + add-ons mock; Off = plans only → Add-ons tile hidden.">
          <GMSeg label="HAS_ADDONS" options={yn([true, 'On'], [false, 'Off'])} value={tw.hasAddons} onChange={s('hasAddons')} />
        </GMRow>
        <GMRow title="Current plan" note="109 offered · 120 not offered (fallback) · 63 inactive (no effective-date switch).">
          <GMSeg label="Current plan" options={[{ value: '109', label: 'Offered 109' }, { value: '120', label: 'Not offered' }, { value: '63', label: 'Inactive 63' }]} value={tw.currentPlan} onChange={s('currentPlan')} />
        </GMRow>
        <GMRow title="Network carrier" note="“ PINK” / “ BLU” plan suffix.">
          <GMSeg label="Network" options={yn(['TMB', 'TMB'], ['TELGOOATT', 'TELGOOATT'])} value={tw.network} onChange={s('network')} />
        </GMRow>
        </>)}

        {svc === 'B' && (<>
        <GMGroup>B · Change Plan / Service Payment</GMGroup>
        <GMRow first title="Plan vs current" note="Same → “No, keep current plan” path, no effective-date block. Different → effective-date block + Due today / Starting next bill.">
          <GMSeg label="Plan choice" options={yn(['same', 'Same as current'], ['different', 'Different'])} value={tw.planChoice} onChange={s('planChoice')} />
        </GMRow>
        {pricing && <GMPricingTweaks plans={pricing.plans} selCode={pricing.selCode} onPick={pricing.onPick} months={tw.payAhead} onMonths={s('payAhead')} discountsState={tw.discounts} onDiscounts={s('discounts')} />}
        <GMRow title="Plan change timing" note="Only when the plan differs from an active current plan. Immediately → CPNI dialog, confirm disabled until PIN, PLAN_IsOverride; Due today = new plan. Next Billing → $0 today, new plan starts next bill.">
          <GMSeg label="Effective date" options={yn(['next', 'Next Billing'], ['immediate', 'Immediately'])} value={tw.effDate} onChange={s('effDate')} />
        </GMRow>
        </>)}

        {svc === 'C' && (<>
        <GMGroup>C · SIM Swap</GMGroup>
        <GMRow first title="SIM Swap result" note="Applied on Confirm (no cart): success → result screen with Done · detail toast · showErrorBanner.">
          <GMSeg label="SIM Swap result" options={[{ value: 'success', label: 'Success' }, { value: 'errDetail', label: 'Err + detail' }, { value: 'errNoDetail', label: 'Err, no detail' }]} value={tw.simResult} onChange={s('simResult')} />
        </GMRow>
        </>)}

        {svc === 'D' && (<>
        <GMGroup>D · Number Change</GMGroup>
        <GMRow first title="Number Change result" note="newMdn present → hub on new number · empty → Pending Orders notice · Error → showErrorBanner.">
          <GMSeg label="Number Change result" options={[{ value: 'present', label: 'newMdn' }, { value: 'empty', label: 'Empty' }, { value: 'error', label: 'Error' }]} value={tw.mdnResult} onChange={s('mdnResult')} />
        </GMRow>
        <GMRow title="Number Change screen">
          <GMSeg label="Confirm state" options={yn(['details', 'Details'], ['confirm', 'Confirm'])} value={tw.mdnConfirm} onChange={s('mdnConfirm')} />
        </GMRow>
        </>)}

        {svc === 'E' && (<>
        <GMGroup>E · Add-ons</GMGroup>
        <GMRow first title="Add-ons list">
          <GMSeg label="Add-on list" options={yn(['populated', 'Populated (3)'], ['empty', 'Empty'])} value={tw.addonList} onChange={s('addonList')} />
        </GMRow>
        </>)}

      </div>
    </div>
  );
}

Object.assign(window, { GMPricingTweaks, gmFmtPhone, gmMoney, gmDate, gmToday, gmSuffix, gmMultiMonth, gmPlanShape, GMAnnotCtx, GMFlag, GMDialog, GMCpniForm, GMField, GMErrorBanner, GMFlowsPanel, GMSeg, GMToggle, GMRow, GMFlagRow, GMGroup });
