// Simple Mobile — Quick Pay. Design copied from the Simple Mobile Quick Pay flow in
// "A Copy of QPAY - Smartpay + Cart - AP" (simple-quickpay.jsx · SmQuickPay), made self-contained here:
// CARRIER · LOOKUP · PAY — blind payment, no code, no PIN. Double entry + keypad → "Matched account" card
// (Amount due) → Continue to payment → PAY: account card · "Amount to pay" tile · "Due today" summary →
// Add to cart · $amount → common cart. Fixed amount quoted by the carrier (one tile, no custom amount, no fee).
// Helpers the source took from its shared files (Gen* / Sm* / smLookupAccount) are inlined with an smQp prefix.
// Tweaks use this project's black-cog panel (same control as Simple Mobile Number Change / Device Upgrade).

const SM_QP_PRESETS = [
  ['QP1', 'QP1 · Active, priced', {}],
  ['QP2', 'QP2 · ESN lookup', { lookupBy: 'esn' }],
  ['QP3', 'QP3 · Field errors', { _fields: 'errors' }],
  ['QP4', 'QP4 · Confirm differs', { qpConfirm: 'mismatch' }],
  ['QP5', 'QP5 · Clear / switch type', { _fields: 'empty' }],
  ['QP6', 'QP6 · Not found', { lookupResult: 'notFound' }],
  ['QP7', 'QP7 · No lines', { lookupResult: 'noLines' }],
  ['QP8', 'QP8 · Device check failed', { lookupResult: 'deviceErr' }],
  ['QP9', 'QP9 · Line 1 inactive', { line1: 'pastDue' }],
  ['QP10', 'QP10 · Plan outdated', { line1Plan: 'discontinued' }],
  ['QP11', 'QP11 · Pricing failed', { qpPricing: 'failed' }],
  ['QP12', 'QP12 · Total, no order lines', { qpPricing: 'totalOnly' }],
  ['QP13', 'QP13 · Mixed, line 1 active', { lineCount: 2, l2: 'inactive' }],
  ['QP14', 'QP14 · Line 1 locked', { lineLock: true }],
  ['QP15', 'QP15 · Amount $0.00', { qpPricing: 'zero' }],
  ['QP16', 'QP16 · Add to cart', { qpCart: 'ok' }],
  ['QP17', 'QP17 · Cart add fails', { qpCart: 'fail' }],
  ['QP18', 'QP18 · Pending item in cart', { pendingCart: true }],
  ['QP19', 'QP19 · Back from PAY', { _fields: 'back' }],
];
const SM_QP_BASE = { lookupBy: 'phone', qpConfirm: 'match', lookupResult: 'found', line1: 'active', line1Plan: 'current', lineCount: 1, l2: 'active', qpPricing: 'ok', lineLock: false, pendingCart: false, qpCart: 'ok' };
const SM_QP_DEFAULTS = { ...SM_QP_BASE, qpPreset: '' };
const SM_QP_INACTIVE = ['INACTIVE', 'PASTDUE', 'PAST_DUE', 'EXPIRED', 'DEACTIVATED', 'SUSPENDED'];
const SM_QP_STATUS = [['active', 'ACTIVE'], ['pastDue', 'PASTDUE'], ['inactive', 'INACTIVE'], ['past_due', 'PAST_DUE'], ['expired', 'EXPIRED'], ['deactivated', 'DEACTIVATED'], ['suspended', 'SUSPENDED'], ['blank', '(blank)']];
const SM_QP_PENDING_MSG = 'Please complete or clear the pending transaction in your cart before starting a new one.';
const SM_QP_ESN_PHONE = '3055550188';

const smQpMoney = (v) => (v < 0 ? '-$' : '$') + Math.abs(Number(v) || 0).toFixed(2);
const smQpFmtPhone = (d) => { const s = String(d || '').replace(/\D/g, ''); return s.length === 10 ? `(${s.slice(0, 3)}) ${s.slice(3, 6)}-${s.slice(6)}` : s; };
const smQpFmtEsn = (v) => (v || '').padEnd(15, '•');
const smQpStatus = (id) => id === 'blank' ? '' : (SM_QP_STATUS.find(x => x[0] === id) || SM_QP_STATUS[0])[1];

// Mock account lookup (source smLookupAccount, Quick Pay subset).
function smQpLookupAccount(tw, by, typed) {
  const ph = by === 'phone' && typed.length === 10 ? typed : by === 'esn' ? SM_QP_ESN_PHONE : '3055551001';
  const nth = (n) => ph.slice(0, 6) + String(1000 + n);
  const plan = tw.line1Plan || 'current';
  const count = Math.min(4, Math.max(1, Number(tw.lineCount) || 1));
  const more = [
    { zip: '33101', productCode: '205140', productName: 'Simple Mobile $40 Plan' },
    { zip: '10001', productCode: '205102', productName: 'Simple Mobile $25 Plan' },
    { zip: '33101', productCode: '205130', productName: 'Simple Mobile $30 Plan' },
  ];
  const lines = [{ phone: ph, status: smQpStatus(tw.line1), zip: '33101', productCode: plan === 'discontinued' ? '' : '205150', productName: plan === 'notSpecified' ? '' : 'Simple Mobile $50 Unlimited', lock: !!tw.lineLock }];
  for (let n = 2; n <= count; n++) lines.push({ phone: nth(n), status: smQpStatus(tw['l' + n]), lock: false, ...more[n - 2] });
  const st1 = lines[0].status;
  const activeLines = lines.filter(l => !SM_QP_INACTIVE.includes(l.status)).length;
  return { phone: ph, identifier: by === 'phone' ? ph : typed, billingAccountID: '0250003366', accountId: '750939801', status: st1, activeLines, lines, outdated: plan === 'discontinued' };
}

// Can this account pay? (checked in order). Returns { stop } or { amount, n, ac }.
function smQpEvaluate(tw, by, typed) {
  if (tw.lookupResult === 'notFound') return { stop: { kind: 'error', title: 'Account not Found', body: 'Customer not found' } };
  if (tw.lookupResult === 'noLines') return { stop: { kind: 'error', title: 'No devices found on this account.' } };
  if (tw.lookupResult === 'deviceErr') return { stop: { kind: 'error', title: 'Error fetching device type. Please try again.' } };
  const ac = smQpLookupAccount(tw, by, typed);
  if (SM_QP_INACTIVE.includes(String(ac.lines[0].status).toUpperCase())) return { stop: { kind: 'warn', title: 'Quick Pay is available only for an active line. Use Account Lookup to reactivate this line.' } };
  if (ac.outdated) return { stop: { kind: 'info', title: 'Plan No Longer Available', body: 'This customer\'s current plan is outdated and cannot be renewed. Please use "Change Plan" to select a current plan before processing payment.' } };
  if (tw.qpPricing === 'failed' || tw.qpPricing === 'totalOnly') return { stop: { kind: 'error', title: 'No validation data available. Please try again.' } };
  return { amount: tw.qpPricing === 'zero' ? 0 : 50, n: ac.activeLines, ac }; // mock: $50.00
}

// Inline error box (source GenAlert) and design-system message (source SmMsg).
function SmQpAlert({ tone = 'red', title, body }) {
  const red = tone === 'red';
  return (
    <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" role="alert" style={red ? { background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' } : { background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
      <span className={'w-5 h-5 inline-flex flex-shrink-0 mt-px ' + (red ? 'text-qp-red' : 'text-qp-orange')}>{Icon.warning}</span>
      <div>{title && <div className="text-[13px] font-bold text-text-1">{title}</div>}{body && <p className={'text-[12px] m-0 ' + (title ? 'text-text-2 mt-0.5' : 'text-text-1')}>{body}</p>}</div>
    </div>
  );
}
function SmQpMsg({ severity = 'info', title, children }) {
  const { VMessage } = window.QpayDesignSystem_d083ea || {};
  if (!VMessage) return null;
  return <div role="status">{title ? React.createElement(VMessage, { severity, subtitle: children }, title) : React.createElement(VMessage, { severity }, children)}</div>;
}
const SmQpErr = ({ children }) => <div className="text-[11.5px] font-semibold text-qp-red mt-1.5">{children}</div>;

function SimpleMobileQuickPay({ tr, showTweaksBtn, cartItems = [], onCancel, onChangeCarrier, onAdd }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const { VTabs, VTabList, VTab } = DS;
  const [tw, setTwState] = React.useState(() => {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('sm-qp-flows-v1') || '{}'); } catch (e) {}
    const t = { ...SM_QP_DEFAULTS }; Object.keys(t).forEach(k => { if (k in saved && k !== 'qpPreset') t[k] = saved[k]; }); return t;
  });
  const setTw = (k, v) => setTwState(st => ({ ...st, [k]: v }));
  React.useEffect(() => { try { localStorage.setItem('sm-qp-flows-v1', JSON.stringify(tw)); } catch (e) {} }, [tw]);
  const [twOpen, setTwOpen] = React.useState(false);

  const [busy, setBusy] = React.useState(null);
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const wait = (msg, ms, fn) => { setBusy(msg); timers.current.push(setTimeout(() => { setBusy(null); fn(); }, ms)); };
  const [toasts, setToasts] = React.useState([]);
  const dismiss = (id) => setToasts(a => a.filter(t => t.id !== id));
  const bad = (s) => { const id = Date.now() + Math.random(); setToasts(a => [...a, { id, severity: 'danger', summary: s }]); timers.current.push(setTimeout(() => dismiss(id), 4200)); };

  const [by, setBy] = React.useState(tw.lookupBy === 'esn' ? 'esn' : 'phone');
  const [a, setA] = React.useState('');
  const [b, setB] = React.useState('');
  const [active, setActive] = React.useState('a');
  const [tried, setTried] = React.useState(false);
  const [stop, setStop] = React.useState(null);
  const [res, setRes] = React.useState(null); // { amount, n, ac }
  const [ran, setRan] = React.useState(false);
  const [stage, setStage] = React.useState('lookup');

  const pendingCart = !!tw.pendingCart || cartItems.some(it => JSON.stringify(it || {}).includes('spifd-transaction'));
  const max = by === 'phone' ? 10 : 15;
  const fmt = (v) => by === 'phone' ? gmFmtPhone(v) : smQpFmtEsn(v);
  const err = (v) => by === 'phone'
    ? (!v ? 'Wireless Number is required' : v.length !== 10 ? 'Wireless Number must be valid' : '')
    : (!v ? 'ESN is Required' : v.length < 15 ? 'ESN must be at least 15 digits long' : '');
  const complete = (v) => !err(v);
  const mismatch = complete(a) && complete(b) && a !== b;
  const canGo = complete(a) && complete(b) && a === b && !pendingCart;
  const reset = () => { setStop(null); setRes(null); setRan(false); };
  const clearAll = () => { setA(''); setB(''); setActive('a'); setTried(false); reset(); };
  const pickBy = (v) => { if (v === by) return; setBy(v); clearAll(); };

  const press = (k) => {
    reset();
    if (k === 'clr') { setA(''); setB(''); setActive('a'); return; }
    if (k === 'del') { if (active === 'a') setA(v => v.slice(0, -1)); else setB(v => v.slice(0, -1)); return; }
    if (active === 'a') { if (a.length < max) { const n = a + k; setA(n); if (n.length === max) setActive('b'); } }
    else if (b.length < max) setB(b + k);
  };
  React.useEffect(() => {
    if (stage !== 'lookup') return;
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select,[role="dialog"]')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Tab') { setActive(x => x === 'a' ? 'b' : 'a'); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  // Continue: customer lookup → device check → line 1 checks → amount-due pricing.
  const run = () => {
    if (!canGo) { setTried(true); return; }
    reset();
    wait('Looking up customer...Please wait', 800, () => {
      const r = smQpEvaluate(tw, by, a);
      const at = (x) => { setRan(true); setStop(x); };
      if (tw.lookupResult === 'notFound' || tw.lookupResult === 'noLines') return at(r.stop);
      wait('Validating', 600, () => {
        if (r.stop && (tw.lookupResult === 'deviceErr' || r.stop.kind !== 'error')) return at(r.stop);
        wait('Loading...', 400, () => {
          if (r.stop) return at(r.stop);
          setRan(true); setRes(r);
        });
      });
    });
  };
  React.useEffect(() => { if (stage === 'lookup' && canGo && !ran && !busy) run(); }, [a, b, by, canGo]);
  // Tweaks apply at once to the number already looked up.
  const key = ['lookupResult', 'line1', 'line1Plan', 'lineCount', 'l2', 'qpPricing'].map(k => String(tw[k])).join('|');
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!ran) return;
    const r = smQpEvaluate(tw, by, a);
    if (r.stop) { setRes(null); setStop(r.stop); setStage('lookup'); } else { setStop(null); setRes(r); }
  }, [key]);
  React.useEffect(() => { if (tw.lookupBy && tw.lookupBy !== by && stage === 'lookup') pickBy(tw.lookupBy); }, [tw.lookupBy]);
  React.useEffect(() => { // Confirm tweak — fills the confirm field to match / not match
    if (!complete(a)) return;
    reset(); setB(tw.qpConfirm === 'mismatch' ? a.slice(0, -1) + ((Number(a.slice(-1)) + 1) % 10) : a);
    if (stage === 'pay' && tw.qpConfirm === 'mismatch') setStage('lookup');
  }, [tw.qpConfirm]);
  // Scenario preset — opens a QP scenario in one click.
  React.useEffect(() => {
    if (!tw.qpPreset) return;
    const p = SM_QP_PRESETS.find(x => x[0] === String(tw.qpPreset).split(':')[0]);
    if (!p) return;
    const v = p[2];
    const nb = v.lookupBy === 'esn' ? 'esn' : 'phone';
    const demo = nb === 'phone' ? '3055551001' : '100000012938212';
    setBy(nb); setTried(false); reset(); setStage('lookup'); setActive('b');
    if (v._fields === 'empty') { setA(''); setB(''); setActive('a'); return; }
    if (v._fields === 'errors') { setA(demo.slice(0, 6)); setB(''); setTried(true); return; }
    setA(demo);
    if (tw.qpConfirm === 'mismatch') { setB(demo.slice(0, -1) + ((Number(demo.slice(-1)) + 1) % 10)); return; }
    setB(demo);
    if (tw.pendingCart) return;
    const r = smQpEvaluate(tw, nb, demo);
    setRan(true);
    if (r.stop) setStop(r.stop); else { setRes(r); if (v._fields !== 'back') setStage('pay'); }
  }, [tw.qpPreset]);

  const addToCart = () => {
    if (!res) return bad('No validation data available. Please try again.');
    wait('Loading...', 500, () => {
      if (tw.qpCart === 'fail') return bad('An unknown error occurred');
      const carrierObj = (typeof CARRIERS !== 'undefined' ? CARRIERS : []).find(c => c.id === 'simple');
      onAdd({ cat: 'service', title: `Simple Mobile Refill - ${res.n} line(s)`, sub: by === 'phone' ? smQpFmtPhone(a) : 'ESN ' + a, price: res.amount, icon: Icon.refill,
        meta: { carrier: carrierObj, noTax: true, noCarrierFee: true, sm: { kind: 'refill', quickPay: true, identifier: a } } });
    });
  };

  const accountCard = res && (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6">
        <div className="pr-6 border-r border-qp-sage/20 self-stretch flex flex-col justify-center flex-shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Amount due</div>
          <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{smQpMoney(res.amount)}</div>
        </div>
        <LineCol label={by === 'phone' ? 'Number' : 'ESN'} mono>{by === 'phone' ? smQpFmtPhone(a) : a}</LineCol>
        <div className="min-w-0 flex-[1.6]">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">Plan</div>
          <div className="text-[13px] font-semibold text-text-1 leading-snug" title={res.ac.lines[0].productName}>{res.ac.lines[0].productName || 'Not Specified'}</div>
        </div>
        <LineCol label="Account Status">{res.ac.status || '—'}</LineCol>
      </div>
    </div>
  );
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back || 'Back'}</span></BtnGhost>;
  const label = (c) => by === 'phone' ? (c ? 'Confirm Wireless Number*' : 'Enter Wireless Number*') : (c ? 'Confirm ESN' : 'ESN');
  const stopBox = stop && (stop.kind === 'error'
    ? <SmQpAlert title={stop.title} body={stop.body} />
    : (stop.body ? <SmQpMsg severity={stop.kind} title={stop.title}>{stop.body}</SmQpMsg> : <SmQpMsg severity={stop.kind}>{stop.title}</SmQpMsg>));

  return (
    <div>
      <FlowHead onBack={onCancel} title="Quick Pay" sub={stage === 'pay' ? 'Confirm amount, add to cart' : 'Pay an existing Simple Mobile line'}
        step={stage === 'pay' ? 3 : 2} steps={[{ n: 1, label: 'CARRIER' }, { n: 2, label: 'LOOKUP' }, { n: 3, label: 'PAY' }]}
        carrierId="simple" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="flex flex-col gap-3 min-w-0">
                {/* Phone Number | ESN switch inside the entry block, top-right — same as Simple Mobile Device Upgrade / Number Change. */}
                <div className="relative [&>button]:pr-[212px]">
                  <PhoneEntryField label={label(false)} display={fmt(a)} empty={!a} active={active === 'a'} cursor={active === 'a' && a.length < max} onClick={() => setActive('a')} />
                  <div className="absolute top-1/2 -translate-y-1/2 right-3">{VTabs && React.createElement(VTabs, { key: by, value: by, onUpdateValue: v => pickBy(v) },
                    React.createElement(VTabList, null, React.createElement(VTab, { value: 'phone' }, 'Phone Number'), React.createElement(VTab, { value: 'esn' }, 'ESN')))}</div>
                </div>
                {tried && err(a) && <SmQpErr>{err(a)}</SmQpErr>}
                <PhoneEntryField label={label(true)} display={fmt(b)} empty={!b} active={active === 'b'} cursor={active === 'b' && b.length < max} onClick={() => setActive('b')} />
                {tried && err(b) && <SmQpErr>{err(b)}</SmQpErr>}
                {mismatch && <SmQpAlert tone="orange" title="Numbers don't match" body="Re-enter the confirmation number so it matches." />}
                {stopBox}
                {pendingCart && <SmQpMsg severity="warn">{SM_QP_PENDING_MSG}</SmQpMsg>}
              </div>
              <div className="grid grid-cols-3 gap-2 w-[260px]" role="group" aria-label="Keypad">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clr', '0', 'del'].map((k, i) => {
                  if (k === 'clr') return <KeypadClearKey key={i} onClick={() => press('clr')} disabled={!a && !b} />;
                  if (k === 'del') return <button key={i} type="button" onClick={() => press('del')} aria-label="Delete" className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-5 h-5 inline-flex">{Icon.delete}</span></button>;
                  return <button key={i} type="button" onClick={() => press(k)} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">{k}</button>;
                })}
              </div>
            </div>
            {res && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched account</div>
                {accountCard}
              </div>
            )}
            <FlowFooter>
              {backBtn(onChangeCarrier)}
              <div className="flex-1" />
              <BtnPrimary disabled={!res || !canGo} onClick={() => setStage('pay')}>Continue to payment</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'pay' && res && (
          <div className="anim-in">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched account</div>
            {accountCard}
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5">Amount to pay</div>
            <div className="grid grid-cols-4 gap-3">
              <div className="relative p-4 rounded-xl border text-left bg-highlight border-qp-red shadow-qp-md" aria-current="true">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Amount due</div>
                <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{smQpMoney(res.amount)}</div>
              </div>
            </div>
            <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={`Simple Mobile Refill - ${res.n} line(s)`} value={smQpMoney(res.amount)} />
              <div className="pt-2.5 mt-1 border-t border-border-soft">
                <SPRow label="Due today" value={smQpMoney(res.amount)} big />
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <BtnPrimary disabled={!!busy} onClick={addToCart}>Add to cart · {smQpMoney(res.amount)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {busy && DS.VLoader && ReactDOM.createPortal(
        <div className="absolute inset-0 z-[90]" role="status" aria-live="polite">{React.createElement(DS.VLoader, { visible: true, message: busy })}</div>, document.getElementById('stage'))}

      {toasts.length > 0 && DS.VToast && (
        <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
          {toasts.map(t => <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => dismiss(t.id) })}</div>)}
        </div>
      )}

      {showTweaksBtn && (
        <button type="button" onClick={() => setTwOpen(v => !v)} title="Simple Mobile Quick Pay flows" aria-label="Simple Mobile Quick Pay flows" aria-expanded={twOpen}
          className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {showTweaksBtn && twOpen && <SmQpFlowsPanel tw={tw} setTw={setTw} onClose={() => setTwOpen(false)} onReset={() => { setTwState({ ...SM_QP_DEFAULTS }); clearAll(); setStage('lookup'); setBy('phone'); }} />}
    </div>
  );
}

// Tweaks — same controls as the source Quick Pay panel, in this project's black-cog flows panel.
function SmQpFlowsPanel({ tw, setTw, onClose, onReset }) {
  const drag = useFlowPanelDrag();
  const s = (k) => (v) => setTw(k, v);
  const applyPreset = (id) => {
    const p = SM_QP_PRESETS.find(x => x[0] === id); if (!p) return;
    Object.entries({ ...SM_QP_BASE, ...p[2] }).forEach(([k, v]) => { if (!k.startsWith('_')) setTw(k, v); });
    setTw('qpPreset', id + ':' + Date.now());
  };
  const sel = (label, k, options) => (
    <select value={String(tw[k])} onChange={e => setTw(k, e.target.value)} aria-label={label}
      className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  return (
    <div ref={drag.ref} style={drag.style} role="dialog" aria-label="Simple Mobile Quick Pay flows" className="absolute bottom-[70px] right-4 z-[1001] w-[350px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">Simple Mobile · Quick Pay</h5>
        <div className="flex items-center gap-1.5">
          {drag.handle}
          <button type="button" onClick={onReset} aria-label="Reset all flow options to the normal flow" title="Reset to normal flow"
            className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
          <button type="button" onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <div className="text-[11px] text-text-2 leading-snug">Changes apply at once to the number already looked up.</div>
        <GMGroup>Scenario</GMGroup>
        <GMRow first title="Scenario preset" note="Opens the scenario with the demo number.">
          <select aria-label="Scenario preset" value={String(tw.qpPreset || '').split(':')[0]} onChange={e => applyPreset(e.target.value)}
            className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            <option value="">Choose…</option>
            {SM_QP_PRESETS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </select>
        </GMRow>

        <GMGroup>Lookup</GMGroup>
        <GMRow first title="Lookup type" note="Selects the active LOOKUP tab.">
          <GMSeg label="Lookup type" options={[{ value: 'phone', label: 'Phone Number' }, { value: 'esn', label: 'ESN' }]} value={tw.lookupBy} onChange={s('lookupBy')} />
        </GMRow>
        <GMRow title="Confirm">
          <GMSeg label="Confirm" options={[{ value: 'match', label: 'Match' }, { value: 'mismatch', label: 'Mismatch' }]} value={tw.qpConfirm} onChange={s('qpConfirm')} />
        </GMRow>
        <GMRow title="Account lookup result">{sel('Account lookup result', 'lookupResult', [['found', 'Found'], ['notFound', 'Not found'], ['noLines', 'No devices'], ['deviceErr', 'Device check failed']])}</GMRow>
        <GMRow title="Cart" note="SPIFD item in cart → Continue is disabled, with the reason shown.">
          <GMSeg label="Cart" options={[{ value: false, label: 'Clear' }, { value: true, label: 'Pending item' }]} value={!!tw.pendingCart} onChange={s('pendingCart')} />
        </GMRow>

        <GMGroup>Account</GMGroup>
        <GMRow first title="Line 1 status" note="Any inactive value stops Quick Pay.">{sel('Line 1 status', 'line1', SM_QP_STATUS)}</GMRow>
        <GMRow title="Line 1 plan">{sel('Line 1 plan', 'line1Plan', [['current', 'Current'], ['discontinued', 'Outdated']])}</GMRow>
        <GMRow title="Other lines" note="Doesn't block Quick Pay.">
          <GMSeg label="Other lines" options={[{ value: 1, label: 'None' }, { value: 2, label: 'Line 2' }]} value={Number(tw.lineCount)} onChange={s('lineCount')} />
        </GMRow>
        {Number(tw.lineCount) >= 2 && <GMRow title="Line 2 status">{sel('Line 2 status', 'l2', SM_QP_STATUS)}</GMRow>}
        <GMRow title="Line lock" note="Doesn't block Quick Pay.">
          <GMSeg label="Line lock" options={[{ value: false, label: 'Off' }, { value: true, label: 'On' }]} value={!!tw.lineLock} onChange={s('lineLock')} />
        </GMRow>

        <GMGroup>Pay</GMGroup>
        <GMRow first title="Pricing">{sel('Pricing', 'qpPricing', [['ok', 'OK'], ['totalOnly', 'Total only'], ['failed', 'Failed'], ['zero', 'Zero ($0.00)']])}</GMRow>
        <GMRow title="Cart add">
          <GMSeg label="Cart add" options={[{ value: 'ok', label: 'OK' }, { value: 'fail', label: 'Failed' }]} value={tw.qpCart} onChange={s('qpCart')} />
        </GMRow>
      </div>
    </div>
  );
}

Object.assign(window, { SimpleMobileQuickPay });
