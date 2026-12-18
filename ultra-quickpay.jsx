// Ultra Mobile Quick Pay — QPAY POS cart-driven stepper.
// 01 CARRIER → 02 PHONE → 03 PAY → 04 REVIEW → Send to Cart (shared cart owns payment/receipt).
// Built on the Cricket/ATT Quick Pay shell: FlowHead + FlowCard + PhoneEntryField keypad +
// matched-account card + Disclosure + FlowFooter. Black cog Flows panel = Cricket Activation control.

function UltraQuickPay({ tr, lang, showTweaksBtn, onCancel, onChangeCarrier, onAdd }) {
  const T = (k) => (UQ_T[k] ? UQ_T[k][lang === 'es' ? 1 : 0] : k);
  const DS = window.QpayDesignSystem_d083ea || {};

  const [tw, setTwState] = React.useState(() => {
    try { return { ...UQ_TWEAK_DEFAULTS, ...JSON.parse(localStorage.getItem('uq-flows') || '{}') }; } catch { return { ...UQ_TWEAK_DEFAULTS }; }
  });
  const setTw = (k, v) => setTwState(s => ({ ...s, [k]: v }));
  React.useEffect(() => { localStorage.setItem('uq-flows', JSON.stringify(tw)); }, [tw]);

  const [step, setStep] = React.useState(2);
  const [phone, setPhone] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [active, setActive] = React.useState('enter');
  const [touched, setTouched] = React.useState({ enter: false, confirm: false });
  const [lookedUp, setLookedUp] = React.useState(false);
  const [productCode, setProductCode] = React.useState('');
  const [amountStr, setAmountStr] = React.useState('');
  const [amtBlurred, setAmtBlurred] = React.useState(false);
  const [amtMode, setAmtMode] = React.useState('min');
  const [ack, setAck] = React.useState(false);
  const [fee, setFee] = React.useState({ loading: false, value: null });
  const [deep, setDeep] = React.useState(null);
  const [histOpen, setHistOpen] = React.useState(false);
  const [receiptPreview, setReceiptPreview] = React.useState(null);
  const [toasts, setToasts] = React.useState([]);
  const [twOpen, setTwOpen] = React.useState(false);
  const histBtnRef = React.useRef(null);
  const timers = React.useRef([]);
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toast = (severity, summary) => {
    const id = Date.now() + Math.random();
    setToasts(a => [...a, { id, severity, summary }]);
    later(() => setToasts(a => a.filter(t => t.id !== id)), 6000);
  };

  // ── Derived lookup (mock E2 per Flows scenario; notices count overrides the list) ──
  const lookup = React.useMemo(() => {
    if (!lookedUp || tw.lookup === 'Error') return null;
    const base = JSON.parse(JSON.stringify(UQ_LOOKUP[tw.lookup]));
    base.notices = tw.notices === 'own' ? base.notices : tw.notices === '0' ? [] : tw.notices === '3' ? UQ_LOOKUP.A.notices.slice(0, 3) : UQ_LOOKUP.A.notices.slice();
    return base;
  }, [lookedUp, tw.lookup, tw.notices]);
  const found = !!lookup?.customer?.phoneNumber;
  const products = lookup?.eligibleProducts || [];
  const selected = products.find(p => p.productCode === productCode) || null;
  const history = tw.history === 'rows' ? UQ_HISTORY : [];
  const locked = !!deep;

  const resetOrder = () => { setProductCode(''); setAmountStr(''); setAmtMode('min'); setAmtBlurred(false); setAck(false); setFee({ loading: false, value: null }); setDeep(null); setReceiptPreview(null); };
  const clearAll = () => { setPhone(''); setConfirm(''); setActive('enter'); setTouched({ enter: false, confirm: false }); setLookedUp(false); resetOrder(); setStep(2); };

  // Scenario switch → notices follow the scenario's own list (A: 4, B/C: 0).
  const firstLookupRun = React.useRef(true);
  React.useEffect(() => {
    if (firstLookupRun.current) { firstLookupRun.current = false; return; }
    setTw('notices', tw.lookup === 'A' ? '4+' : tw.lookup === 'D' ? 'own' : '0');
  }, [tw.lookup]);

  React.useEffect(() => { if (step > 2 && !found) setStep(2); }, [found, step]);

  // ── 02 Phone ──
  const phoneValid = phone.length === 10;
  const match = phoneValid && confirm.length === 10 && phone === confirm;
  const enterErr = touched.enter ? (phone.length === 0 ? T('v1') : !phoneValid ? T('v2') : null) : null;
  const confirmErr = touched.confirm && confirm.length === 0 ? T('v11')
    : null;
  const mismatch = phoneValid && confirm.length === 10 && phone !== confirm;

  const invalidate = () => { setNotFound(false); if (lookedUp) { setLookedUp(false); resetOrder(); } };
  const focusField = (f) => { if (f !== active) setTouched(t => ({ ...t, [active]: true })); setActive(f); };
  const press = (k) => {
    if (locked) return;
    if (k === 'clr') { invalidate(); setPhone(''); setConfirm(''); setActive('enter'); setTouched({ enter: false, confirm: false }); return; }
    if (k === 'del') {
      invalidate();
      if (active === 'enter') setPhone(p => p.slice(0, -1)); else setConfirm(p => p.slice(0, -1));
      return;
    }
    if (active === 'enter') {
      if (phone.length < 10) { invalidate(); const n = phone + k; setPhone(n); if (n.length === 10) { setTouched(t => ({ ...t, enter: true })); setActive('confirm'); } }
    } else if (confirm.length < 10) { invalidate(); setConfirm(confirm + k); }
  };

  const [notFound, setNotFound] = React.useState(false);
  const runLookup = () => {
    setNotFound(false);
    later(() => {
      const hit = Object.keys(UQ_TEST_NUMBERS).find(k => UQ_TEST_NUMBERS[k] === phone);
      if (hit && hit !== tw.lookup) setTw('lookup', hit);
      if ((!hit && tw.lookup === 'Error') || phone.endsWith('0000')) { setNotFound(true); return; }
      setLookedUp(true);
      if (tw.history === 'error') toast('danger', 'errorspaymentHistoryFetch ' + UQ_ERROR.detail);
    }, 0);
  };
  const submit = () => {
    if (!match) { setTouched({ enter: true, confirm: true }); return; }
    setLookedUp(false); resetOrder(); runLookup();
  };

  React.useEffect(() => {
    if (step !== 2 || histOpen) return;
    const onKey = (e) => {
      const tgt = e.target;
      if (tgt.closest && (tgt.closest('input,select,textarea,[role="dialog"]'))) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter') {
        const onOtherBtn = tgt.tagName === 'BUTTON' && !tgt.closest('[data-uq-phone]');
        if (!onOtherBtn && found) { e.preventDefault(); setStep(3); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, active, phone, confirm, histOpen, locked, lookedUp, tw, found]);

  // ATT/Cricket Quick Pay pattern: lookup fires automatically once both numbers match.
  React.useEffect(() => {
    if (step === 2 && match && !lookedUp && !locked && tw.entry === 'manual') submit();
  }, [match, phone, confirm]);

  // ── 03 Pay ──
  const amtNum = parseFloat(amountStr);
  const amtValid = !!selected && !isNaN(amtNum) && amtNum >= selected.minValue && amtNum <= selected.maxValue;
  const amount = amtValid ? amtNum : 0; // V6 — invalid value stays visible, amount sent = 0
  const amtErr = selected && !selected.isFixedAmount && amtBlurred && !amtValid
    ? T('between').replace('{min}', selected.minValue).replace('{max}', selected.maxValue) : null;

  const selectProduct = (p) => {
    setProductCode(p ? p.productCode : '');
    setAmountStr(p ? (p.isFixedAmount ? p.maxValue : p.minValue).toFixed(2) : '');
    setAmtBlurred(false); setAmtMode('min'); setFee({ loading: false, value: null });
  };

  const firstTypeRun = React.useRef(true);
  React.useEffect(() => {
    if (firstTypeRun.current) { firstTypeRun.current = false; return; }
    if (!lookup || locked) return;
    const p = products.find(x => tw.productType === 'fixed' ? x.isFixedAmount : tw.productType === 'variable' ? x.isFeeVariable : (!x.isFixedAmount && !x.isFeeVariable));
    if (p) selectProduct(p);
  }, [tw.productType]);

  // B1 — fee
  React.useEffect(() => {
    if (!selected) return;
    if (!(selected.isFeeVariable && amount > 0)) { setFee({ loading: false, value: selected.fee || 0 }); return; }
    setFee(f => ({ ...f, loading: true }));
    const id = later(() => {
      if (tw.fee === 'error') { setFee({ loading: false, value: selected.fee || 0 }); toast('danger', T('feeFail').replace('{detail}', UQ_ERROR.detail)); }
      else setFee({ loading: false, value: UQ_FEE });
    }, 500);
    return () => clearTimeout(id);
  }, [productCode, amount, tw.fee, lookedUp, tw.lookup]);

  const feeVal = selected ? (fee.value ?? selected.fee ?? 0) : 0;
  const total = selected && amount > 0 ? +(amount + feeVal).toFixed(2) : 0; // B2
  const canPay = !!selected && total > 0 && !fee.loading;
  const canSend = ack && total > 0 && !fee.loading; // V7

  // ── Deep-link entry (P1) ──
  React.useEffect(() => {
    if (tw.entry !== 'deeplink') { if (deep) clearAll(); return; }
    clearAll();
    const lk = tw.lookup, dl = tw.dlAmount, src = tw.dlSource, hist = tw.history;
    later(() => {
      if (lk === 'Error') {toast('danger', UQ_ERROR.detail); return; }
      const data = UQ_LOOKUP[lk];
      setPhone(data.customer.phoneNumber); setConfirm(data.customer.phoneNumber); setActive('confirm');
      later(() => {
setLookedUp(true);
        if (hist === 'error') toast('danger', 'errorspaymentHistoryFetch ' + UQ_ERROR.detail);
        if (!data.eligibleProducts.length) { toast('danger', T('v10')); return; }
        const p = data.eligibleProducts[0];
        const raw = UQ_DL_AMOUNT[dl];
        let amt = 0;
        if (!isNaN(raw)) {
          if (raw > p.maxValue) amt = p.maxValue;
          else if (raw < p.minValue) amt = p.minValue;
          else amt = raw;
        }
        const initial = p.isFixedAmount ? p.maxValue : (amt > 0 ? amt : p.minValue);
        setProductCode(p.productCode); setAmountStr(initial.toFixed(2)); setAmtMode(initial === p.minValue ? 'min' : initial === p.maxValue ? 'max' : 'custom');
        setDeep({ source: src === 'tsp' ? 'TSP' : '' });
        setStep(4);
      }, 0);
    }, 0);
  }, [tw.entry, tw.dlAmount, tw.dlSource, tw.entry === 'deeplink' ? tw.lookup : null]);

  // ── History / receipt ──
  const closeHist = () => { setHistOpen(false); setReceiptPreview(null); setTimeout(() => histBtnRef.current && histBtnRef.current.focus(), 0); };
  const printRow = (r) => {
    later(() => {
      setReceiptPreview({ id: r.transactionId, lines: UQ_RECEIPT.split('\r\n') });
    }, 0);
  };

  // Confirm Payment drawer: login check (API) before Add to Cart.
  const [authOpen, setAuthOpen] = React.useState(false);
  const authLabels = { title: T('authTitle'), body: T('authBody'), username: T('username'), password: T('password'), showPwd: T('showPwd'), hidePwd: T('hidePwd'),
    bad: T('authBad'), cancel: T('authCancel'), submit: T('authSubmit'), verifying: T('verifying') };
  const verifyLogin = (user, pwd, done) => { // POST auth/verify (mock)
    try { console.info('[API] POST auth/verify', { username: user }); } catch (e) {}
    later(() => done(tw.cartAuth === 'ok' || (tw.cartAuth === 'creds' && user.toLowerCase() === UQ_CART_LOGIN.username && pwd === UQ_CART_LOGIN.password)), 900);
  };

  // ── Send to Cart (E6) ──
  const send = () => {
    if (!canSend) return;
    if (tw.savedLookup === 'expired') { toast('danger', T('lookupExpired')); clearAll(); return; }
    const makePay = UQ_BRAND.branchOperations.find(o => o.categoryTypeString === 'MakePayment');
    const body = {
      BrandInformation: { brandId: UQ_BRAND.brandId, serviceMethodId: makePay.id, brandName: UQ_BRAND.serviceName, countryId: UQ_BRAND.country.id },
      paymentType: 0, phoneNumber: lookup.customer.phoneNumber, productCode: selected.productCode, productName: selected.name,
      amountDue: amount, paymentSource: deep && deep.source ? `${deep.source} Portal Payment` : 'SPIFD', convenienceFee: feeVal,
    };
    const invoiceItem = {
      skuCode: 'spifd-transaction', invoiceItemDesc: `Ultra Mobile Payment - ${selected.name}`, quantity: 1, unitPrice: total,
      extensions: [{ InvoiceItemExtensionMasterID: 6, Value: JSON.stringify({ fullUrl: '/WebAPI/ConnectGateway/ultramobile.api/order/payment', body }) }],
    };
    onAdd({
      title: invoiceItem.invoiceItemDesc, sub: `${uqFmtPhone(body.phoneNumber)} · $${total.toFixed(2)}`, price: total, icon: Icon.refill,
      meta: { carrier: CARRIERS.find(c => c.id === 'ultra'), servicePayment: true, cartPayload: { items: [invoiceItem] } },
    });
  };


  const steps = [{ n: 1, label: T('stCarrier') }, { n: 2, label: T('stPhone') }, { n: 3, label: T('stProduct') }, { n: 4, label: T('stReview') }];
  const sub = step === 4 ? T('subReview') : step === 3 ? T('subPay') : T('subPhone');
  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';

  return (
    <div>
      <FlowHead onBack={onCancel} title={T('title')} sub={sub} step={step} steps={steps} carrierId="ultra" onChangeCarrier={onChangeCarrier} tr={tr} />

      <FlowCard>
        {step === 2 && (
          <div className="anim-in">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0 mb-4">{T('subscriberLookup')}</h3>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-8 items-start">
              <div className="flex flex-col gap-3 min-w-0">
                <div data-uq-phone>
                  <PhoneEntryField label={T('enterNum')} display={uqFmtPhone(phone)} empty={!phone.length}
                    active={active === 'enter'} cursor={active === 'enter' && phone.length < 10 && !locked} onClick={() => focusField('enter')} />
                  <div aria-live="polite">{enterErr && <div className={errCls}>{enterErr}</div>}</div>
                </div>
                <div data-uq-phone>
                  <PhoneEntryField label={T('confirmNum')} display={uqFmtPhone(confirm)} empty={!confirm.length}
                    active={active === 'confirm'} cursor={active === 'confirm' && confirm.length < 10 && !locked} onClick={() => focusField('confirm')} />
                  <div aria-live="polite">{confirmErr && <div className={errCls}>{confirmErr}</div>}</div>
                </div>
                {!found && (
                  <FieldHint>{T('reenter')} <span className="text-text-3">{T('demoNotFound')}</span></FieldHint>
                )}
                <div aria-live="polite">
                  {mismatch && (
                    <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
                      <span className="w-5 h-5 inline-flex text-qp-orange flex-shrink-0 mt-px">{Icon.warning}</span>
                      <div>
                        <div className="text-[13px] font-bold text-text-1">{T('mismatchTitle')}</div>
                        <p className="text-[12px] text-text-2 m-0 mt-0.5">{T('v12')}</p>
                      </div>
                    </div>
                  )}
                  {notFound && match && (
                    <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                      <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                      <div>
                        <div className="text-[13px] font-bold text-text-1">{tw.lookup === 'Error' ? T('lookupFailedTitle') : T('notFoundTitle')}</div>
                        <p className="text-[12px] text-text-2 m-0 mt-0.5">{tw.lookup === 'Error' ? UQ_ERROR.detail : T('notFoundBody')}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 w-[260px]" aria-label="Keypad">
                {['1','2','3','4','5','6','7','8','9','clr','0','del'].map((k, i) => {
                  if (k === 'clr') return <KeypadClearKey key={i} onClick={() => press('clr')} disabled={locked || (!phone && !confirm)} />;
                  if (k === 'del') return (
                    <button key={i} type="button" onClick={() => press('del')} aria-label="Delete digit" disabled={locked}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-qp-red">
                      <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
                    </button>
                  );
                  return (
                    <button key={i} type="button" onClick={() => press(k)} disabled={locked}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-qp-red">{k}</button>
                  );
                })}
              </div>
            </div>

            {found && (
              <div className="mt-6 anim-in">
                <div id="uq-sub-title" className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{T('subscriberDetails')}</div>
                <UQSubscriberDetails lookup={lookup} T={T} />
              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={onChangeCarrier}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!found} onClick={() => setStep(3)}>{T('continue')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {step === 3 && found && (
          <div className="anim-in">
            <div className="mb-4">
              <h3 id="uq-prod-lbl" className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{T('selectProduct')}</h3>
              <div className="text-[12px] text-text-2 mt-1">{T('selectProductSub')}</div>
            </div>
            {products.length === 0 && (
              <div role="status">
                {React.createElement(DS.VEmptyState, {
                  icon: <span className="w-12 h-12 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.box}</span>,
                  title: T('v10'),
                  description: T('noProdBody'),
                  action: (
                    <BtnPrimary onClick={clearAll} className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 inline-flex">{Icon.refill}</span>{T('startOver')}
                    </BtnPrimary>
                  ),
                })}
              </div>
            )}
            {products.length > 0 && (
              <div className="grid grid-cols-3 gap-3 items-stretch" role="radiogroup" aria-labelledby="uq-prod-lbl">
                {products.map(p => (
                  <UQProductCard key={p.productCode} p={p} T={T} selected={productCode === p.productCode} disabled={locked} onSelect={() => { if (!locked && productCode !== p.productCode) selectProduct(p); }} />
                ))}
              </div>
            )}

            {selected && (
              <div className="anim-in" key={selected.productCode}>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5" id="uq-amt-lbl">{T('amountToPay')}</div>
                {selected.isFixedAmount ? (
                  <div className="grid grid-cols-4 gap-3" role="group" aria-labelledby="uq-amt-lbl">
                    <div className="relative p-4 rounded-xl border text-left bg-highlight border-qp-red shadow-qp-md" aria-current="true">
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T('fixedAmount')}</div>
                      <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{uqMoney(selected.maxValue)}</div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-3" role="radiogroup" aria-labelledby="uq-amt-lbl">
                    {[{ id: 'min', label: T('minimum'), amt: selected.minValue }, { id: 'max', label: T('maximum'), amt: selected.maxValue }].map(p => {
                      const on = amtMode === p.id && amtValid && amtNum === p.amt;
                      return (
                        <button key={p.id} type="button" role="radio" aria-checked={on} disabled={locked}
                          onClick={() => { setAmountStr(p.amt.toFixed(2)); setAmtMode(p.id); setAmtBlurred(false); }}
                          className={'relative p-4 rounded-xl border text-left transition-all focus-visible:ring-2 focus-visible:ring-qp-red disabled:cursor-not-allowed disabled:opacity-60 ' +
                            (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm disabled:hover:translate-y-0')}>
                          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{p.label}</div>
                          <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{uqMoney(p.amt)}</div>
                        </button>
                      );
                    })}
                    <label className={'p-4 rounded-xl border text-left transition-all cursor-text ' +
                      (amtMode === 'custom' ? (amtErr ? 'bg-surface border-qp-red' : 'bg-highlight border-qp-red shadow-qp-md') : 'bg-surface border-border-soft hover:border-border-strong') + (locked ? ' opacity-60 cursor-not-allowed' : '')}>
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T('otherAmount')}</div>
                      <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                        <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3" aria-hidden="true">$</span>
                        <input inputMode="decimal" placeholder="0.00" aria-label={T('enterAmount')} disabled={locked}
                          value={amtMode === 'custom' ? amountStr : ''}
                          aria-invalid={!!amtErr} aria-describedby="uq-amt-help"
                          onFocus={() => { if (amtMode !== 'custom') { setAmtMode('custom'); setAmountStr(''); setAmtBlurred(false); } }}
                          onChange={e => { const v = e.target.value; if (/^\d*\.?\d{0,2}$/.test(v)) { setAmountStr(v); setAmtMode('custom'); } }}
                          onBlur={() => setAmtBlurred(true)}
                          className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3 disabled:cursor-not-allowed" />
                      </div>
                    </label>
                  </div>
                )}
                <div id="uq-amt-help" aria-live="polite">
                  {!selected.isFixedAmount && <FieldHint>{T('minAmt')} {uqMoney(selected.minValue)} · {T('maxAmt')} {uqMoney(selected.maxValue)}</FieldHint>}
                  {amtErr && <div className={errCls}>{amtErr}</div>}
                </div>
              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={() => setStep(2)}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!canPay} onClick={() => setStep(4)}>{T('continue')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {step === 4 && found && (
          <div className="anim-in">
            {locked && (
              <div className="mb-5">{DS.VMessage ? React.createElement(DS.VMessage, { severity: 'info', subtitle: T('deepBannerDesc') }, T('deepBanner')) : null}</div>
            )}
            <div className="flex flex-col gap-5">
              <div>
              <div id="uq-purchase-title" className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{T('purchaseDetails')}</div>
              <div className="bg-surface-2 border border-border-soft rounded-xl p-4" aria-live="polite" role="region" aria-labelledby="uq-purchase-title">
                {!selected ? (
                  <div className="text-[13px] text-text-2 py-4 text-center">{T('noItems')}</div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-start gap-4 text-[12px] text-text-2"><span>{T('selectedProduct')}</span><span className="font-semibold text-text-1 text-right">{selected.name}</span></div>
                    <SPRow label={T('payment')} value={uqMoney(amount)} />
                    <div className="flex justify-between items-center text-[12px] text-text-2">
                      <span>{T('fee')}</span>
                      <span className="font-mono tabular-nums inline-flex items-center gap-1.5">
                        {fee.loading && <span className="w-3.5 h-3.5 rounded-full border-2 border-border-strong border-t-qp-red q-spin" aria-label="Loading fee" />}
                        {uqMoney(feeVal)}
                      </span>
                    </div>
                    <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={T('totalPayment')} value={uqMoney(total)} big /></div>
                  </div>
                )}
              </div>
              </div>
              <Disclosure head={T('mustRead')} body={T('policy')} acked={ack} onAck={setAck} label={T('agree')} />
            </div>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-border-soft bg-surface-2 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-5 h-5 inline-flex text-text-2 flex-shrink-0">{Icon.history}</span>
                <span className="text-[12.5px] text-text-2 min-w-0">{T('histHint')}</span>
              </div>
              <button ref={histBtnRef} type="button" onClick={() => setHistOpen(true)} aria-haspopup="dialog"
                className="h-10 px-4 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors inline-flex items-center gap-2 flex-shrink-0 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-qp-red">
                {T('paymentHistory')}
              </button>
            </div>

            <FlowFooter>
              <BtnGhost onClick={() => setStep(locked ? 2 : 3)}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!canSend} onClick={() => setAuthOpen(true)}>{T('sendToCart')} · {uqMoney(total)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {authOpen && <ConfirmPaymentDrawer idPrefix="uq-auth" labels={authLabels} verify={verifyLogin} onClose={() => setAuthOpen(false)} onVerified={() => { setAuthOpen(false); send(); }} />}

      {histOpen && <UQHistoryModal rows={history} T={T} onClose={closeHist} onPrint={printRow} receiptPreview={receiptPreview} onClosePreview={() => setReceiptPreview(null)} />}

      {toasts.length > 0 && (
        <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
          {toasts.map(t => DS.VToast ? (
            <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div>
          ) : null)}
        </div>
      )}

      {showTweaksBtn && (
        <button onClick={() => setTwOpen(v => !v)} title="Ultra Mobile Quick Pay flows" aria-label="Ultra Mobile Quick Pay flows" aria-expanded={twOpen}
          className="absolute bottom-4 right-4 z-[96] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {showTweaksBtn && twOpen && <UQFlowsPanel tw={tw} setTw={setTw} onClose={() => setTwOpen(false)} onReset={() => { timers.current.forEach(clearTimeout); timers.current = []; setToasts([]); setHistOpen(false); clearAll(); setTwState({ ...UQ_TWEAK_DEFAULTS }); }} />}
    </div>
  );
}

Object.assign(window, { UltraQuickPay });
