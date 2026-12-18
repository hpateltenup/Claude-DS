// Spectrum Service Payment — QPAY POS cart-driven stepper.
// 01 CARRIER → 02 ACCOUNT → 03 PRODUCT → 04 REVIEW → Send to Cart (shared cart owns payment/receipt).
// Built on the Ultra / Cricket shells: FlowHead + FlowCard + FieldLabel/FieldInput + Disclosure +
// SPRow summary + FlowFooter. Black cog Flows panel = GenMobile Account Lookup control.

function SpectrumServicePayment({ tr, showTweaksBtn, cartItems = [], onCancel, onChangeCarrier, onAdd }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const [tw, setTwState] = React.useState(() => {
    try { const s = JSON.parse(localStorage.getItem('sp-flows') || '{}'); const keep = ['showAnnot', 'invoiceFlag', 'searchGate', 'lookup', 'planType', 'amount', 'fee', 'promo']; return { ...SP_TWEAK_DEFAULTS, ...Object.fromEntries(keep.filter(k => k in s).map(k => [k, s[k]])) }; } catch { return { ...SP_TWEAK_DEFAULTS }; }
  });
  const setTw = (k, v) => setTwState(s => ({ ...s, [k]: v }));
  React.useEffect(() => { localStorage.setItem('sp-flows', JSON.stringify(tw)); }, [tw]);
  const T = (k) => (SP_T[k] ? SP_T[k][tw.lang === 'es' ? 1 : 0] : k);

  const [step, setStep] = React.useState(2);
  const [form, setForm] = React.useState({ acct: '', zip: '', first: '', last: '' });
  const [had, setHad] = React.useState({});
  const [products, setProducts] = React.useState(null);
  const [zeroNote, setZeroNote] = React.useState(false);
  const [accountId, setAccountId] = React.useState('');
  const [planCode, setPlanCode] = React.useState('');
  const [amountStr, setAmountStr] = React.useState('');
  const [blurErr, setBlurErr] = React.useState(null);
  const [amtMode, setAmtMode] = React.useState('');
  const [ack, setAck] = React.useState(false);
  const [loader, setLoader] = React.useState(null);
  const [toasts, setToasts] = React.useState([]);
  const [twOpen, setTwOpen] = React.useState(false);
  const timers = React.useRef([]);
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const toast = (severity, summary, ms = 6000) => {
    const id = Date.now() + Math.random();
    setToasts(a => [...a, { id, severity, summary }]);
    later(() => setToasts(a => a.filter(t => t.id !== id)), ms);
  };

  // ── Boot / env scenarios ──
  React.useEffect(() => { if (tw.brand === 'error') toast('danger', T('er1').replace('{m}', SP_ERR), 5000); }, [tw.brand]);
  React.useEffect(() => { if (tw.security === 'error') toast('danger', T('er3').replace('{m}', SP_ERR)); }, [tw.security]);
  React.useEffect(() => { if (tw.auth === '401') toast('danger', T('e401')); }, [tw.auth]);
  const blocked401 = () => { if (tw.auth === '401') { toast('danger', T('e401')); return true; } return false; };

  // ── 02 Account (F1) ──
  const vAcct = (v) => !v ? T('aReq') : !/^\d+$/.test(v) ? T('aNum') : v.length !== 16 ? T('aLen') : null;
  const vZip = (v) => !v ? T('zReq') : !/^\d+$/.test(v) ? T('zNum') : v.length !== 5 ? T('zLen') : null;
  const vName = (v, f) => !v ? T('nReq').replace('{f}', f) : !v.trim() ? T('nBlank').replace('{f}', f) : v.trim().length < 2 ? T('nMin').replace('{f}', f) : !/^[a-zA-ZÀ-ÿ\s'-]+$/.test(v) ? T('nPat').replace('{f}', f) : null;
  const errs = { acct: vAcct(form.acct), zip: vZip(form.zip), first: vName(form.first, T('first')), last: vName(form.last, T('last')) };
  const gate = { acct: form.acct.length >= 16, first: !!form.first.trim(), last: !!form.last.trim(), zip: form.zip.length >= 5 }; // V15
  const canSearch = gate.acct && gate.first && gate.last && gate.zip && tw.auth !== '403';

  const resetOrder = () => { setProducts(null); setZeroNote(false); setAccountId(''); setPlanCode(''); setAmountStr(''); setBlurErr(null); setAck(false); };
  const setField = (k, raw) => {
    const v = (k === 'acct' || k === 'zip') ? raw.replace(/\D/g, '') : raw;
    setForm(f => ({ ...f, [k]: v }));
    if (v) setHad(h => ({ ...h, [k]: true }));
    if (products) { resetOrder(); }
  };
  const clearAll = () => { setForm({ acct: '', zip: '', first: '', last: '' }); setHad({}); resetOrder(); setStep(2); };

  const search = () => {
    if (!canSearch) return;
    setHad({ acct: true, zip: true, first: true, last: true });
    if (Object.values(errs).some(Boolean) || blocked401()) return;
    resetOrder();
    setLoader(T('ldLookup'));
    later(() => {
      setLoader(null);
      if (tw.lookup === 'errDetail') { toast('danger', SP_LOOKUP_DETAIL); return; }
      if (tw.lookup === 'errNone') { toast('danger', T('er2Unknown')); return; }
      const list = (SP_LOOKUP[tw.lookup] || []).filter(p => p.countryID === SP_BRAND.country.id); // BR2
      setAccountId(form.acct);
      if (!list.length) { setProducts([]); setZeroNote(true); return; }
      setProducts(list); setStep(3);
    }, 700);
  };
  const onEnter = (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } };

  // Tweak: Search gate fills / clears the mock account.
  React.useEffect(() => {
    if (tw.searchGate === 'enabled') { setForm({ ...SP_MOCK_FORM }); setHad({ acct: true, zip: true, first: true, last: true }); }
    else { setForm({ acct: '', zip: '', first: '', last: '' }); setHad({}); }
    resetOrder(); setStep(2);
  }, [tw.searchGate]);
  // Tweak: lookup scenario switch while past 02 → back to 02 with the new mock.
  React.useEffect(() => { if (tw.lookup !== 'products' && step > 2) { resetOrder(); setStep(2); } }, [tw.lookup]);

  // ── 03 Product (F2) — UI matches Ultra Quick Pay 03 PRODUCT ──
  const feeZero = tw.fee === 'zero';
  const plans = (products || []).map(p => (feeZero && p.productCode === 'MOCK-A') ? { ...p, fee: 0 } : p);
  const plan = plans.find(p => p.productCode === planCode) || null;
  const isOpen = !!plan && plan.minValue !== plan.maxValue; // BR3
  const amtNum = parseFloat(amountStr);
  const amtValid = isOpen && !isNaN(amtNum) && amtNum >= plan.minValue && amtNum <= plan.maxValue; // V16
  const payment = amtValid ? amtNum : 0; // BR6
  const fee = plan ? (plan.fee || 0) : 0;
  const total = !plan ? 0 : payment > 0 ? +(payment + fee).toFixed(2) : isOpen ? 0 : +(plan.maxValue + fee).toFixed(2); // BR4
  const betweenMsg = plan ? T('between').replace('{min}', plan.minValue).replace('{max}', plan.maxValue) : '';
  const amtErr = isOpen && ((amountStr && !amtValid) || blurErr) ? betweenMsg : null;

  const selectPlan = (code) => { setPlanCode(code); setAmountStr(''); setAmtMode(''); setBlurErr(null); }; // BR5
  React.useEffect(() => {
    if (!products || !products.length) return;
    selectPlan(tw.planType === 'fixed' ? 'MOCK-A' : feeZero ? 'MOCK-C' : 'MOCK-B');
  }, [tw.planType, tw.fee]);
  React.useEffect(() => {
    setBlurErr(null);
    setAmountStr(tw.amount === 'valid' ? '100.00' : tw.amount === 'out' ? '600.00' : '');
    setAmtMode(tw.amount === 'empty' ? '' : 'custom');
  }, [tw.amount]);
  React.useEffect(() => { setAck(tw.policy === 'checked'); }, [tw.policy]);

  const onAmtKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.key.length > 1) { if (e.key === 'Enter' && total > 0) setStep(4); return; }
    if (!/[\d.]/.test(e.key) || (e.key === '.' && amountStr.includes('.'))) e.preventDefault(); // V17
  };
  const onAmtChange = (v) => { if (/^\d*\.?\d{0,2}$/.test(v)) { setAmountStr(v); setBlurErr(null); } };
  const onAmtBlur = () => { if (amountStr && !amtValid) { setAmountStr(''); setBlurErr(true); } };

  // ── 04 Review / Send to Cart (E3) ──
  const canSend = ack && total > 0; // V18
  const desc = plan ? `Spectrum Payment - ${plan.name}` : '';
  const send = () => {
    if (!canSend || blocked401()) return;
    if (tw.cart === 'duplicate' || cartItems.some(i => i.title === desc)) { toast('danger', T('er4').replace('{i}', desc), 15000); return; } // BR7
    setLoader(T('ldCart'));
    later(() => {
      setLoader(null);
      if (tw.cart === 'error') { toast('danger', T('er5').replace('{e}', SP_ERR)); return; }
      const makePay = SP_BRAND.branchOperations.find(o => o.categoryTypeString === 'MakePayment');
      const body = {
        BrandInformation: { brandId: SP_BRAND.brandId, serviceMethodId: makePay.id, brandName: SP_BRAND.serviceName, countryId: SP_BRAND.country.id },
        PaymentType: 0, ProductCode: plan.productCode, ProductName: plan.name, Amount: payment, ConvenienceFee: plan.fee || 0,
        PhoneNumber: accountId, AccountNumber: accountId, AccountId: undefined,
        FirstName: form.first, LastName: form.last, ZipCode: form.zip, Provider: 0, ManualPayment: true, CarrierProductCode: plan.carrierProductCode,
      };
      const invoiceItem = {
        skuCode: 'spifd-transaction', invoiceItemDesc: desc, quantity: 1, unitPrice: total,
        extensions: [{ InvoiceItemExtensionMasterID: 4, Value: 'Spectrum' }, { InvoiceItemExtensionMasterID: 6, Value: JSON.stringify({ fullUrl: '{CHARTER_API}order/payment', body }) }],
      };
      onAdd({
        title: desc, sub: `${T('account')} ${accountId} · ${spMoney(total)}`, price: total, icon: Icon.refill,
        meta: { carrier: CARRIERS.find(c => c.id === 'spectrum'), servicePayment: true, cartPayload: { items: [invoiceItem], suppressOpenCart: true } },
      });
    }, 800);
  };

  const steps = [{ n: 1, label: T('stCarrier') }, { n: 2, label: T('stAccount') }, { n: 3, label: T('stPlan') }, { n: 4, label: T('stReview') }];
  const sub = step === 4 ? T('subReview') : step === 3 ? T('subPlan') : T('subAccount');
  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';
  const forcedLoader = tw.lookupLoader === 'boot' ? T('ldBoot') : tw.lookupLoader === 'lookup' ? T('ldLookup') : tw.cartLoader === 'creating' ? T('ldCart') : null;
  const loaderMsg = forcedLoader || loader;
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
  const cancelBtn = <BtnGhost onClick={onCancel} className="whitespace-nowrap flex-shrink-0">{T('cancelOrder')}</BtnGhost>;

  const field = (k, labelKey, phKey, opts = {}) => (
    <div className="min-w-0">
      <FieldLabel>{T(labelKey)}</FieldLabel>
      <FieldInput id={'sp-' + k} value={form[k]} placeholder={T(phKey)} onChange={e => setField(k, e.target.value)} onKeyDown={onEnter}
        aria-invalid={!!(had[k] && errs[k])} aria-describedby={'sp-' + k + '-err'} {...opts} />
      <div id={'sp-' + k + '-err'} aria-live="polite">{had[k] && errs[k] && <div className={errCls}>{errs[k]}</div>}</div>
    </div>
  );

  return (
    <GMAnnotCtx.Provider value={!!showTweaksBtn && tw.showAnnot !== false}>
    <div>
      <FlowHead onBack={onCancel} title={T('title')} sub={sub} step={step} steps={steps} carrierId="spectrum" onChangeCarrier={onChangeCarrier} tr={tr} />

      <FlowCard>
        {tw.auth === '403' ? <SPAccessDenied T={T} /> : (<>
          {step === 2 && (
            <div className="anim-in">
              <div className="grid grid-cols-2 gap-5 items-start">
              <FlowSection num={1} title={T('custTitle')} sub={T('custSub')}>
              <div className="grid grid-cols-1 gap-y-3">
                {field('first', 'first', 'firstPh', { autoComplete: 'off', autoFocus: true })}
                {field('last', 'last', 'lastPh', { autoComplete: 'off' })}
              </div>
              </FlowSection>
              <FlowSection num={2} title={<span className="inline-flex items-center gap-2">{T('acctLookupTitle')}<GMFlag name={'Lookup op = ' + SP_BRAND.branchOperations[0].id} /></span>} sub={T('acctLookupSub')}>
              <div className="grid grid-cols-1 gap-y-3">
                {field('acct', 'acct', 'acctPh', { mono: true, maxLength: 16, inputMode: 'numeric' })}
                {field('zip', 'zip', 'zipPh', { mono: true, maxLength: 5, inputMode: 'numeric' })}
              </div>
              </FlowSection>
              </div>
              {zeroNote && showTweaksBtn && <div className="mt-4 flex flex-col gap-2 items-start"><GMFlag name="eligibleProducts.length = 0" /><SPDevNote>Lookup returned 0 eligible products after the country filter (BR2). Legacy shows no message and stays here — see Open Question 4.</SPDevNote></div>}
              <FlowFooter>
                {backBtn(onChangeCarrier)}
                <div className="flex-1" />
                <span className="inline-flex items-center gap-2"><GMFlag name={'enableSearch (V15) = ' + canSearch} /><BtnPrimary disabled={!canSearch} onClick={search}>{T('continue')}</BtnPrimary></span>
              </FlowFooter>
            </div>
          )}

          {step === 3 && products && products.length > 0 && (
            <div className="anim-in">
              {/* 03 PRODUCT — same layout as Ultra Quick Pay 03 PRODUCT: heading + product cards + amount tiles */}
              <div className="mb-4">
                <h3 id="sp-prod-lbl" className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0 inline-flex items-center gap-2">{T('selectProduct')}<GMFlag name={'eligibleProducts = ' + plans.length} /></h3>
                <div className="text-[12px] text-text-2 mt-1">{T('selectProductSub')}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 items-stretch" role="radiogroup" aria-labelledby="sp-prod-lbl">
                {plans.map(p => (
                  <UQProductCard key={p.productCode} p={p} T={T} selected={planCode === p.productCode} disabled={false} onSelect={() => { if (planCode !== p.productCode) selectPlan(p.productCode); }} />
                ))}
              </div>
              <div>
                  {plan && (
                    <div className="anim-in" key={plan.productCode}>
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5" id="sp-amt-lbl"><span className="inline-flex items-center gap-2">{T('amountToPay')}<span className="inline-flex items-center gap-2 normal-case tracking-normal"><GMFlag name={'minValue ≠ maxValue = ' + isOpen} />{isOpen && <GMFlag name={'productPaymentInputValue = ' + payment} />}</span></span></div>
                      <div>
                        {!isOpen ? (
                          <div className="grid grid-cols-4 gap-3" role="group" aria-labelledby="sp-amt-lbl">
                            <div className="relative p-4 rounded-xl border text-left bg-highlight border-qp-red shadow-qp-md" aria-current="true">
                              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T('fixedAmount')}</div>
                              <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{spMoney(plan.maxValue)}</div>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-4 gap-3" role="radiogroup" aria-labelledby="sp-amt-lbl">
                            {[{ id: 'min', label: T('minimum'), amt: plan.minValue }, { id: 'max', label: T('maximum'), amt: plan.maxValue }].map(p => {
                              const on = amtMode === p.id && amtValid && amtNum === p.amt;
                              return (
                                <button key={p.id} type="button" role="radio" aria-checked={on}
                                  onClick={() => { setAmountStr(p.amt.toFixed(2)); setAmtMode(p.id); setBlurErr(null); }}
                                  className={'relative p-4 rounded-xl border text-left transition-all focus-visible:ring-2 focus-visible:ring-qp-red ' + (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')}>
                                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{p.label}</div>
                                  <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{spMoney(p.amt)}</div>
                                </button>
                              );
                            })}
                            <label className={'p-4 rounded-xl border text-left transition-all cursor-text ' + (amtMode === 'custom' ? (amtErr ? 'bg-surface border-qp-red' : 'bg-highlight border-qp-red shadow-qp-md') : 'bg-surface border-border-soft hover:border-border-strong')}>
                              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T('otherAmount')}</div>
                              <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                                <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3" aria-hidden="true">$</span>
                                <input inputMode="decimal" placeholder="0.00" aria-label={T('enterAmount')} aria-invalid={!!amtErr} aria-describedby="sp-amt-help"
                                  value={amtMode === 'custom' ? amountStr : ''}
                                  onFocus={() => { if (amtMode !== 'custom') { setAmtMode('custom'); setAmountStr(''); setBlurErr(null); } }}
                                  onKeyDown={onAmtKey} onChange={e => { onAmtChange(e.target.value); setAmtMode('custom'); }} onBlur={onAmtBlur}
                                  className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                              </div>
                            </label>
                          </div>
                        )}
                        <div id="sp-amt-help" aria-live="polite">
                          {isOpen && <FieldHint>{T('minAmt')} {spMoney(plan.minValue)} · {T('maxAmt')} {spMoney(plan.maxValue)}</FieldHint>}
                          {amtErr && <div className={errCls}>{amtErr}</div>}
                        </div>
                        {!isOpen && showTweaksBtn && <div className="mt-3"><SPDevNote>Legacy payload sends Amount = 0 for fixed plans, while cart unitPrice = maxValue + fee. Confirm with backend before build.</SPDevNote></div>}
                      </div>
                    </div>
                  )}
              </div>
              <FlowFooter>
                {backBtn(() => setStep(2))}
                <div className="flex-1" />
                <span className="inline-flex items-center gap-2"><GMFlag name={'totalPayment > 0 = ' + (total > 0)} /><BtnPrimary disabled={!(total > 0)} onClick={() => setStep(4)}>{T('continue')}</BtnPrimary></span>
              </FlowFooter>
            </div>
          )}

          {step === 4 && plan && (
            <div className="anim-in">
              <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0 mb-4">{T('reviewTitle')}</h3>
              <div className="grid grid-cols-2 gap-3 mb-5">
                <GAReviewCard label={T('acct')} sub={`${T('customer')} ${form.first} ${form.last} · ${T('zip')} ${form.zip}`} mono>{accountId}</GAReviewCard>
                <GAReviewCard label={T('planName')} sub={`${T('saleType')} ${T('svcPayment')}`}>{plan.name}</GAReviewCard>
              </div>
              <div className="flex flex-col gap-3">
                <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5" aria-live="polite">
                  <div className="flex justify-between text-[12px] text-text-2"><span>{T('payment')}</span><span className="font-mono tabular-nums">{spMoney(payment)}</span></div>
                  <div className="flex justify-between text-[12px] text-text-2"><span>{T('fee')}</span><span className="font-mono tabular-nums">{spMoney(fee)}</span></div>
                  <div className="flex justify-between pt-2 mt-1 border-t border-border-soft text-[14px] font-bold text-text-1"><span>{T('total')}</span><span className="font-mono tabular-nums">{spMoney(total)}</span></div>
                </div>
                {tw.promo === 'shown' && <div>{showTweaksBtn && tw.showAnnot !== false && <div className="flex items-center gap-2 mb-1.5"><GMFlag name="SpifdSmallBanner" /></div>}<SPPromoSlot T={T} /></div>}
                {showTweaksBtn && tw.showAnnot !== false && <div className="flex items-center gap-2 -mb-1.5"><GMFlag name={'policyAccepted = ' + ack} /></div>}
                <Disclosure head={T('mustRead')} acked={ack} onAck={setAck} label={T('agree')}
                  body={<>
                    <span className="block">{T('p1')}</span>
                    <span className="block mt-2">{T('p2')}</span>
                    <span className="block mt-2 font-bold text-text-1">{T('p3')}</span>
                    <span className="block mt-2">{T('p4')}</span>
                  </>} />
              </div>
              <FlowFooter>
                {backBtn(() => setStep(3))}
                <div className="flex-1" />
                <span className="inline-flex items-center gap-2"><GMFlag name={'UseInvoiceFlowForSpectrumActivations = ' + tw.invoiceFlag} /><GMFlag name={'canSend (V18) = ' + canSend} /><BtnPrimary disabled={!canSend} onClick={send}>{T('sendToCart')} · {spMoney(total)}</BtnPrimary></span>
              </FlowFooter>
            </div>
          )}
        </>)}
      </FlowCard>

      {tw.legacy === 'on' && <SPLegacyConfirmation T={T} plan={plan} total={total} fee={fee} onClose={() => setTw('legacy', 'off')} />}

      {loaderMsg && DS.VLoader && ReactDOM.createPortal(
        <div className="absolute inset-0 z-[90]" role="status" aria-live="polite">{React.createElement(DS.VLoader, { visible: true, message: loaderMsg })}</div>,
        document.getElementById('stage'))}

      {toasts.length > 0 && (
        <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
          {toasts.map(t => DS.VToast ? (
            <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div>
          ) : null)}
        </div>
      )}

      {showTweaksBtn && (
        <button onClick={() => setTwOpen(v => !v)} title="Spectrum Service Payment flows" aria-label="Spectrum Service Payment flows" aria-expanded={twOpen}
          className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {showTweaksBtn && twOpen && <SPFlowsPanel tw={tw} setTw={setTw} onClose={() => setTwOpen(false)} onReset={() => setTwState({ ...SP_TWEAK_DEFAULTS })} />}
    </div>
    </GMAnnotCtx.Provider>
  );
}

Object.assign(window, { SpectrumServicePayment });
