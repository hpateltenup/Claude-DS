// Simple Mobile — Quick Pay (SIMPLE-MOBILE-QUICK-PAY-FINAL-SPEC.md).
// CARRIER · LOOKUP · PAY — blind payment, no code, no PIN. Same shape as the AT&T / Cricket / GenMobile Quick Pay
// in the reference design: double entry + keypad → "Matched account" card → Continue to payment → PAY → Add to cart.
// Legacy rule: no amount is shown before the customer is verified, so Quick Pay (never verified) shows no amount on
// screen — the carrier-quoted amount shows only in the cart / invoice. The cart item is a blind payment: no phone,
// ESN or plan (line details "N/A"), isBlindPayment: true.
// PAY: the dealer types the amount the customer gives; it must equal the carrier total (client, 15 Dec 2026).
// The box starts empty, has no min/max hint and no summary (min = max = amount due would give it away), and is
// checked only on Add to cart. The cart item's price is the carrier total, not the typed text.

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
  ['QP20', 'QP20 · Amount matches', { _amount: 'match' }],
  ['QP21', 'QP21 · Amount does not match', { _amount: 'mismatch' }],
];
const SM_QP_BASE = { lookupBy: 'phone', qpConfirm: 'match', lookupResult: 'found', line1: 'active', line1Plan: 'current', lineCount: 1, l2: 'active', qpPricing: 'ok', lineLock: false, pendingCart: false, qpCart: 'ok' };

// Test numbers — every scenario can be opened by the number typed (works without the Tweaks panel, e.g. in the
// downloaded ZIP). Last 4 digits of the phone or ESN; any other number = normal 2-line account, amount due $90.00.
const SM_QP_TEST = [
  ['0000', 'Account not Found', { lookupResult: 'notFound' }],
  ['2222', 'No devices found', { lookupResult: 'noLines' }],
  ['3333', 'Device check failed', { lookupResult: 'deviceErr' }],
  ['4444', 'Line 1 inactive', { line1: 'pastDue' }],
  ['5555', 'Plan outdated', { line1Plan: 'discontinued' }],
  ['6666', 'Pricing failed', { qpPricing: 'failed' }],
  ['7777', 'One line · amount due $50.00', { lineCount: 1 }],
  ['8888', 'Amount due $0.00', { qpPricing: 'zero' }],
  ['9999', 'Cart add fails', { qpCart: 'fail' }],
];
const smQpByNumber = (typed) => { const t = SM_QP_TEST.find(x => String(typed || '').endsWith(x[0])); return t ? t[2] : {}; };

// Can this account pay? (spec §2.2, checked in order). Returns { stop } or { amount, n }.
function smQpEvaluate(tw0, by, typed) {
  const tw = { ...tw0, ...smQpByNumber(typed) };
  if (tw.lookupResult === 'notFound') return { stop: { kind: 'error', title: 'Account not Found', body: 'Customer not found' } };
  if (tw.lookupResult === 'noLines') return { stop: { kind: 'error', title: 'No devices found on this account.' } };
  if (tw.lookupResult === 'deviceErr') return { stop: { kind: 'error', title: 'Error fetching device type. Please try again.' } };
  const ac = smLookupAccount({ ...tw, activeCount: 'few', amountDue: true }, by, typed);
  if (SM_INACTIVE.includes(String(ac.lines[0].status).toUpperCase())) return { stop: { kind: 'warn', title: 'Quick Pay is available only for an active line. Use Account Lookup to reactivate this line.' } };
  if (ac.outdated) return { stop: { kind: 'info', title: 'Plan No Longer Available', body: 'This customer\'s current plan is outdated and cannot be renewed. Please use "Change Plan" to select a current plan before processing payment.' } };
  if (tw.qpPricing === 'failed' || tw.qpPricing === 'totalOnly') return { stop: { kind: 'error', title: 'No validation data available. Please try again.' } };
  const n = ac.activeLines; // order lines returned by pricing (backend decides, Q77)
  return { amount: tw.qpPricing === 'zero' ? 0 : ac.amountDue, n, ac }; // carrier quote = the active lines' plan prices (same as Account Lookup)
}

function SmQuickPay({ tr, showTweaksBtn, onHome, onCancel, onChangeCarrier, onDone }) {
  const [tw, setTw] = useSmTw();
  React.useEffect(() => { smTestReset(); }, []); // leftovers from a services / activation test number don't carry over
  const { toasts, dismiss, bad } = useSmToasts();
  const { busy, wait } = useGenBusy();
  const [a, setA] = React.useState('');
  const [b, setB] = React.useState('');
  const [active, setActive] = React.useState('a');
  const [tried, setTried] = React.useState(false);
  const [left, setLeft] = React.useState({}); // F2 — a field the dealer left shows its error
  const [stop, setStop] = React.useState(null);
  const [res, setRes] = React.useState(null); // { amount, n }
  const [ran, setRan] = React.useState(false);
  const [stage, setStage] = React.useState('lookup');
  // PAY — Payment Amount box (typed, never prefilled by the app; QP20 / QP21 presets prefill it for testing).
  const [amt, setAmt] = React.useState('');
  const [amtErr, setAmtErr] = React.useState('');
  const presetAmt = React.useRef(null);
  React.useEffect(() => { if (stage === 'pay') { setAmt(presetAmt.current || ''); presetAmt.current = null; setAmtErr(''); } }, [stage, res]);
  // Digits and one decimal point, max 2 decimals (typed in the box, same as the other carriers' "Other amount").
  const typeAmt = (v) => { const n = v.replace(/[^0-9.]/g, ''); if (/^\d{0,6}(\.\d{0,2})?$/.test(n)) { setAmt(n); setAmtErr(''); } };

  // One entry + one confirm, no Phone Number | ESN tabs: 10 digits = phone (LINE), 15–18 = ESN (HANDSET). Digits only, max 18.
  const by = smDetectBy(a) || (a.length > 10 ? 'esn' : 'phone');
  const max = 18;
  const fmt = smFmtEntry;
  const err = smLookupIssue;
  const complete = (v) => !err(v);
  // "Numbers don't match" only once the confirm is as long as the entry (an ESN passes 10 digits while it's typed).
  const mismatch = complete(a) && complete(b) && b.length >= a.length && a !== b;
  const canGo = complete(a) && complete(b) && a === b && !tw.pendingCart;
  const reset = () => { setStop(null); setRes(null); setRan(false); };
  const clearAll = () => { setA(''); setB(''); setActive('a'); setTried(false); setLeft({}); reset(); };

  const press = (k) => {
    reset();
    if (k === 'del') { if (active === 'a') setA(v => v.slice(0, -1)); else setB(v => v.slice(0, -1)); return; }
    if (active === 'a') { if (a.length < max) { const n = a + k; setA(n); if (n.length === max) setActive('b'); } }
    else if (b.length < max) setB(b + k);
  };
  const prevActive = React.useRef(active);
  React.useEffect(() => { if (prevActive.current !== active) { const f = prevActive.current; setLeft(x => ({ ...x, [f]: true })); prevActive.current = active; } }, [active]);
  React.useEffect(() => {
    if (stage !== 'lookup') return;
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Tab') { setActive(x => x === 'a' ? 'b' : 'a'); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  // Continue: customer lookup → device check → line 1 checks → amount-due pricing (spec §4.3).
  const run = () => {
    if (!canGo) { setTried(true); return; }
    reset();
    wait('Looking up customer...Please wait', 800, () => {
      const r = smQpEvaluate(tw, by, a);
      const t = { ...tw, ...smQpByNumber(a) }; // test number wins over the tweak
      const at = (x) => { setRan(true); setStop(x); };
      if (t.lookupResult === 'notFound' || t.lookupResult === 'noLines') return at(r.stop);            // 1–2 customer lookup
      wait('Validating', 600, () => {
        if (r.stop && (t.lookupResult === 'deviceErr' || r.stop.kind !== 'error')) return at(r.stop);  // 3 device check · 4–5 line 1
        wait('Loading...', 400, () => {                                                                 // 6 amount-due pricing
          if (r.stop) return at(r.stop);
          setRan(true); setRes(r); // matched account card shows; "Continue to payment" opens PAY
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
  // Lookup type Tweak: now just prefills both fields with the mock phone / ESN.
  const firstLb = React.useRef(true);
  React.useEffect(() => { if (firstLb.current) { firstLb.current = false; return; } if (!tw.lookupBy || stage !== 'lookup') return; const v = tw.lookupBy === 'esn' ? '100000012938212' : '3055551001'; reset(); setTried(false); setLeft({}); setA(v); setB(v); setActive('b'); }, [tw.lookupBy]);
  React.useEffect(() => { // Confirm tweak — fills the confirm field to match / not match
    if (!complete(a)) return;
    reset(); setB(tw.qpConfirm === 'mismatch' ? a.slice(0, -1) + ((Number(a.slice(-1)) + 1) % 10) : a);
    if (stage === 'pay' && tw.qpConfirm === 'mismatch') setStage('lookup');
  }, [tw.qpConfirm]);
  // Scenario preset — opens a QP scenario in one click (spec §9).
  React.useEffect(() => {
    if (!tw.qpPreset) return;
    const p = SM_QP_PRESETS.find(x => x[0] === String(tw.qpPreset).split(':')[0]);
    if (!p) return;
    const v = p[2];
    const nb = v.lookupBy === 'esn' ? 'esn' : 'phone';
    const demo = nb === 'phone' ? '3055551001' : '100000012938212';
    setTried(false); reset(); setStage('lookup'); setActive('b');
    if (v._fields === 'empty') { setA(''); setB(''); setActive('a'); return; }
    if (v._fields === 'errors') { setA(demo.slice(0, 6)); setB(''); setTried(true); return; }
    setA(demo);
    if (tw.qpConfirm === 'mismatch') { setB(demo.slice(0, -1) + ((Number(demo.slice(-1)) + 1) % 10)); return; }
    setB(demo);
    if (tw.pendingCart) return;
    const r = smQpEvaluate(tw, nb, demo);
    setRan(true);
    if (r.stop) setStop(r.stop); else {
      setRes(r);
      if (v._amount) presetAmt.current = (v._amount === 'match' ? r.amount : r.amount + 10).toFixed(2);
      if (v._fields !== 'back') setStage('pay');
    }
  }, [tw.qpPreset]);

  const addToCart = () => {
    if (!res) return bad('No validation data available. Please try again.');
    // Typed amount must equal the carrier total (totalAmountWithDiscount, whole account), compared in cents.
    if (!amt) return setAmtErr('The Payment Amount is required');
    if (!/\d/.test(amt) || Math.round(parseFloat(amt) * 100) !== Math.round(res.amount * 100)) return setAmtErr('The amount entered does not match the amount due.');
    wait('Loading...', 500, () => {
      if (tw.qpCart === 'fail' || smQpByNumber(a).qpCart === 'fail') return bad('An unknown error occurred');
      // Blind payment: the item hides the customer (no phone, ESN or plan; line details "N/A"); the amount stays.
      onDone([{ cat: 'service', title: 'Simple Mobile Refill', price: res.amount, icon: Icon.refill,
        meta: { noTax: true, noCarrierFee: true, isBlindPayment: true,
          sm: { kind: 'refill', quickPay: true, isBlindPayment: true, identifier: a, lines: Array.from({ length: res.n }, () => ({ phoneNumber: 'N/A', planName: 'N/A', planCode: 'N/A' })) } } }]);
    });
  };

  const accountCard = res && (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6">
        {/* Number / ESN only (no status — client). No amount before verification (legacy rule). */}
        <div className="flex flex-col justify-center flex-shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{by === 'phone' ? smT('Number') : 'ESN'}</div>
          <div className={(by === 'phone' ? 'text-[30px]' : 'text-[20px]') + ' font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap'}>{by === 'phone' ? smFmtPhone(a) : a}</div>
        </div>
      </div>
    </div>
  );
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back || 'Back'}</span></BtnGhost>;
  // Phone tab: same field text as the reference Quick Pay (Cricket / ATT) — "Enter phone number" / "Confirm phone number", both languages.
  const label = (c) => smT(c ? 'Confirm phone number or ESN' : 'Phone Number or ESN');
  // Error stops = the GenMobile inline error box; warning / info = design-system messages.
  const stopBox = stop && (stop.kind === 'error'
    ? <GenAlert title={smT(stop.title)} body={smT(stop.body)} />
    : (stop.body ? <SmMsg severity={stop.kind} title={stop.title}>{stop.body}</SmMsg> : <SmMsg severity={stop.kind}>{stop.title}</SmMsg>));

  return (
    <div>
      <FlowHead onBack={onHome || onCancel} title={smT('Quick Pay')} sub={stage === 'pay' ? smT('Confirm and add to cart') : smT('Pay an existing Simple Mobile line')}
        step={stage === 'pay' ? 3 : 2} steps={[{ n: 1, label: smT('CARRIER') }, { n: 2, label: smT('LOOKUP') }, { n: 3, label: smT('PAY') }]}
        carrierId="simple" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="flex flex-col gap-3 min-w-0">
                {/* One entry, no Phone Number | ESN tabs: ≤ 10 digits shows the phone format, more shows the ESN digits. */}
                <PhoneEntryField label={label(false)} display={fmt(a)} empty={!a} active={active === 'a'} cursor={active === 'a' && a.length < max} onClick={() => setActive('a')} />
                {(tried || left.a) && err(a) && <GenErr>{smT(err(a))}</GenErr>}
                <PhoneEntryField label={label(true)} display={fmt(b)} empty={!b} active={active === 'b'} cursor={active === 'b' && b.length < max} onClick={() => setActive('b')} />
                {(tried || left.b) && err(b) && <GenErr>{smT(err(b))}</GenErr>}
                {mismatch && <GenAlert tone="orange" title={smT("Numbers don't match")} body="Re-enter the confirmation number so it matches." />}
                {stopBox}
                {tw.pendingCart && <SmMsg severity="warn">{smT(SM_PENDING_MSG)}</SmMsg>}
              </div>
              <SmKeypad onPress={press} onClear={clearAll} canClear={!!(a || b)} deleteLabel={smT('Delete')} />
            </div>
            {res && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{smT('Matched account')}</div>
                {accountCard}
              </div>
            )}
            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              <BtnPrimary disabled={!res || !canGo} onClick={() => setStage('pay')}>{smT('Continue to payment')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'pay' && res && (
          <div className="anim-in">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{smT('Matched account')}</div>
            {accountCard}
            {/* Payment Amount — the Cricket / AT&T Quick Pay amount tile ("Other amount"), one tile, no presets.
                No hint and no summary under it: min = max = amount due would show it before verification (AB#91205). */}
            <div className="grid grid-cols-4 gap-3 mt-6 max-[720px]:grid-cols-2">
              <label className={'block p-4 rounded-xl border text-left transition-all cursor-text ' + (amtErr ? 'bg-surface border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'bg-highlight border-qp-red shadow-qp-md')}>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{smT('Payment Amount')}</div>
                <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                  <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
                  <input autoFocus inputMode="decimal" placeholder="0.00" value={amt} aria-label={smT('Payment Amount')} aria-invalid={!!amtErr || undefined}
                    onChange={e => typeAmt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addToCart(); }}
                    className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                </div>
              </label>
            </div>
            {amtErr && <div className="text-[11.5px] text-qp-red font-semibold mt-1.5">{smT(amtErr)}</div>}
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <BtnPrimary onClick={addToCart}>{smT('Add to cart')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      <GenBusy msg={smT(busy)} />
      <SmToast toasts={toasts} onClose={dismiss} />
      <SmQuickPayTweaks show={showTweaksBtn} tw={tw} setTw={setTw} />
    </div>
  );
}

function SmQuickPayTweaks({ show, tw, setTw }) {
  const applyPreset = (id) => {
    const p = SM_QP_PRESETS.find(x => x[0] === id); if (!p) return;
    Object.entries({ ...SM_QP_BASE, ...p[2] }).forEach(([k, v]) => { if (!k.startsWith('_')) setTw(k, v); });
    setTw('qpPreset', id + ':' + Date.now());
  };
  return (
    <SmTwPanel show={show} title="Simple Mobile · Quick Pay">
      <div className="text-[11px] text-text-2 leading-snug">Changes apply at once to the number already looked up.</div>
      <div className="mt-2 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test values">
        {[['Any other phone / ESN', 'Found · 2 lines · due $90.00'], ...SM_QP_TEST.map(([e, l]) => ['Ending ' + e, l])].map(([k, v]) => (
          <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-semibold text-text-1 truncate">{v}</span></div>
        ))}
      </div>
      <SmTwHead>Dev notes</SmTwHead>
      <div className="text-[11px] text-text-2 leading-snug mt-1.5">No Phone/ESN selector. Type is detected by length: 10 digits = LINE, 15–18 digits = HANDSET; the lengths never overlap in legacy (phone exactly 10, ESN /^[0-9]{15,18}$/), so the API calls and verification are the same as legacy.</div>
      <div className="text-[11px] text-text-2 leading-snug mt-1.5">Client 15 Dec 2026: manual amount entry allowed, must exactly match the amount due; higher or lower not accepted. Amount due = validate-redemption-estimate totalAmountWithDiscount (whole account). The amount stays hidden (AB#91205). Checked on Add to cart only. Cart item unchanged (blind, N/A lines).</div>
      <SmTwHead>Scenario</SmTwHead>
      <div className="flex items-center justify-between gap-3 border-t border-border-soft mt-2 pt-2.5">
        <div className="min-w-0"><div className="text-[13px] font-semibold text-text-1">Scenario preset</div><div className="text-[11px] text-text-2 mt-0.5 leading-snug">Opens the scenario with the demo number.</div></div>
        <select aria-label="Scenario preset" value={String(tw.qpPreset || '').split(':')[0]} onChange={e => applyPreset(e.target.value)}
          className="w-[150px] flex-shrink-0 h-9 px-2.5 rounded-lg border border-border-soft bg-surface text-[12.5px] font-semibold text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
          <option value="">Choose…</option>
          {SM_QP_PRESETS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
        </select>
      </div>
      <SmTwHead>Lookup</SmTwHead>
      <SmTwSeg tw={tw} setTw={setTw} title="Lookup type" hint="Prefills both fields with the mock phone (305) 555-1001 or ESN 100000012938212 — there are no tabs." k="lookupBy" options={[['phone', 'Phone Number'], ['esn', 'ESN']]} />
      <SmTwSeg tw={tw} setTw={setTw} title="Confirm" k="qpConfirm" options={[['match', 'Match'], ['mismatch', 'Mismatch']]} />
      <SmTwSelectRow tw={tw} setTw={setTw} title="Account lookup result" k="lookupResult" options={[['found', 'Found'], ['notFound', 'Not found'], ['noLines', 'No devices'], ['deviceErr', 'Device check failed']]} />
      <GenTwToggle title="Cart" hint="SPIFD item in cart → Continue is disabled, with the reason shown." on={!!tw.pendingCart} onClick={() => setTw('pendingCart', !tw.pendingCart)} />
      <SmTwHead>Account</SmTwHead>
      <SmTwSelectRow tw={tw} setTw={setTw} title="Line 1 status" hint="Any inactive value stops Quick Pay." k="line1" options={SM_TW_STATUS} />
      <SmTwSelectRow tw={tw} setTw={setTw} title="Line 1 plan" k="line1Plan" options={[['current', 'Current'], ['discontinued', 'Outdated']]} />
      <SmTwSeg tw={tw} setTw={setTw} title="Other lines" hint="Doesn't block Quick Pay." k="lineCount" options={[[1, 'None'], [2, 'Line 2']]} />
      {Number(tw.lineCount) >= 2 && <SmTwSelectRow tw={tw} setTw={setTw} title="Line 2 status" k="l2" options={SM_TW_STATUS} />}
      <GenTwToggle title="Line lock" hint="Doesn't block Quick Pay." on={tw.lineLock} onClick={() => setTw('lineLock', !tw.lineLock)} />
      <SmTwHead>Pay</SmTwHead>
      {(() => { const r = smQpEvaluate(tw, tw.lookupBy === 'esn' ? 'esn' : 'phone', tw.lookupBy === 'esn' ? '100000012938212' : '3055551001');
        return <div className="text-[11px] text-text-2 leading-snug mt-1.5">{r.stop ? 'Mock amount due: — (this scenario stops before PAY)' : `Mock amount due: $${r.amount.toFixed(2)} — type this in the Payment Amount box (testers only; never on screen).`}</div>; })()}
      <SmTwSelectRow tw={tw} setTw={setTw} title="Pricing" k="qpPricing" options={[['ok', 'OK'], ['totalOnly', 'Total only'], ['failed', 'Failed'], ['zero', 'Zero ($0.00)']]} />
      <SmTwSeg tw={tw} setTw={setTw} title="Cart add" k="qpCart" options={[['ok', 'OK'], ['fail', 'Failed']]} />
    </SmTwPanel>
  );
}

Object.assign(window, { SmQuickPay, SmQuickPayTweaks, smQpEvaluate });
