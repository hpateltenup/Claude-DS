// Top Ups — QPAY POS stepper (topups-design-spec.md). Home tile → 01 BRAND → 02 PHONE → 03 PRODUCT → 04 REVIEW → shared cart.
// Built on Ultra Mobile Quick Pay: FlowCard / FlowFooter, PhoneEntryField + keypad, inline status boxes, UQProductCard,
// amount tiles, Purchase Details (SPRow), history modal, toasts, VLoader. New: brand + country search panel (01),
// brand chip in the flow head, DS VDisclosure policy. Back / leave goes straight home (no discard drawer).

function TopUps({ tr, lang, showTweaksBtn, onCancel, onAdd }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const [tw, setTwState] = React.useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('tu-flows') || '{}');
      const known = Object.fromEntries(Object.entries(saved).filter(([k]) => k in TU_TWEAK_DEFAULTS)); // drop retired tweak keys
      return { ...TU_TWEAK_DEFAULTS, ...known };
    } catch { return { ...TU_TWEAK_DEFAULTS }; }
  });
  const setTw = (k, v) => setTwState(s => ({ ...s, [k]: v }));
  React.useEffect(() => { try { localStorage.setItem('tu-flows', JSON.stringify(tw)); } catch (e) {} }, [tw]);
  const T = (k) => (TU_T[k] ? TU_T[k][lang === 'es' ? 1 : 0] : k); // follows the POS EN / ES switch
  const [twOpen, setTwOpen] = React.useState(false);

  const [step, setStep] = React.useState(1);
  const [pick, setPick] = React.useState(null);      // picked row
  const [brand, setBrand] = React.useState(null);    // brand info (brandDetails)
  const [phone, setPhone] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [active, setActive] = React.useState('enter');
  const [touched, setTouched] = React.useState({ enter: false, confirm: false });
  const lookupSwitch = React.useRef(false);
  const [result, setResult] = React.useState(null);  // null | { kind: 'ok', data } | { kind: 'notFound' } | { kind: 'failed', detail }
  const [productCode, setProductCode] = React.useState('');
  const [amountStr, setAmountStr] = React.useState('');
  const [amtMode, setAmtMode] = React.useState('min');
  const [amtBlurred, setAmtBlurred] = React.useState(false);
  const [zip, setZip] = React.useState('');
  const [zipTouched, setZipTouched] = React.useState(false);
  const [ack, setAck] = React.useState(false);
  const [authOpen, setAuthOpen] = React.useState(false); // 04 Confirm Payment drawer (login check before Add to Cart)
  const [histOpen, setHistOpen] = React.useState(false);
  const [loader, setLoader] = React.useState(null);
  const [toasts, setToasts] = React.useState([]);
  const histBtnRef = React.useRef(null);
  const timers = React.useRef([]);
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const toast = (summary, severity = 'danger') => {
    const id = Date.now() + Math.random();
    setToasts(a => [...a, { id, severity, summary }]);
    later(() => setToasts(a => a.filter(t => t.id !== id)), 6000);
  };
  // PR1 — signed-in agent (GET /agent) on start.
  React.useEffect(() => { setLoader(T('ldLogin')); later(() => setLoader(null), 600); }, []);

  // ── 01 Brand ──
  const [brandBusy, setBrandBusy] = React.useState(false);
  const onPick = (row) => {
    setPick(row); setBrand(null); setBrandBusy(true); clearPhone();
    later(() => { // GET {brandId}/{serviceMethodId}/{countryId} — no legacy loader text (spinner only)
      setBrandBusy(false);
      if (tw.brandInfo === 'error') { toast(T('brandInfoFail')); setPick(null); return; }
      const d = JSON.parse(JSON.stringify(TU_MOCK.brandDetails_Digicel_Jamaica));
      if (tw.brandInfo === 'noOps') d.branchOperations = [];
      const lookupOp = d.branchOperations.find(o => o.name.includes('Top-up') && o.categoryTypeString === 'Lookup');
      const payOp = d.branchOperations.find(o => o.name.includes('Top-up') && o.categoryTypeString === 'MakePayment');
      if (!lookupOp || !payOp) { toast(T('notAvailable')); setPick(null); return; } // OQ1
      // Mock: one brandDetails sample, re-keyed to the picked brand + country + service method; dial code / format from the row.
      d.brandName = row.brandName; d.brandId = row.brandId; d.serviceName = row.brandName; d.logoUrl = row.logo; d.serviceMethodId = row.serviceMethodId;
      d.country = { id: row.countryId, countryName: row.countryName, dialCode: row.dialCode, phoneNumberFormat: row.phoneNumberFormat };
      setBrand(d);
    }, 450);
  };
  const brandView = pick && brand && { ...pick, dialCode: brand.country.dialCode, phoneNumberFormat: brand.country.phoneNumberFormat };

  // ── 02 Phone ──
  const mask = tuMask(brand ? brand.country.phoneNumberFormat : ''); // 02 is only reachable with a brand; '' → 11-digit fallback
  const len = tuDigits(mask);
  const full = (v) => v.length === len;
  const match = full(phone) && full(confirm) && phone === confirm; // V4
  const mismatch = full(phone) && full(confirm) && phone !== confirm; // V3
  const enterErr = touched.enter && !phone.length ? T('v1') : null;
  const confirmErr = touched.confirm && !confirm.length ? T('v2') : null;
  const found = result && result.kind === 'ok';
  const resetOrder = () => { setProductCode(''); setAmountStr(''); setAmtMode('min'); setAmtBlurred(false); setZip(''); setZipTouched(false); setAck(false); };
  const invalidate = () => { if (result) { setResult(null); resetOrder(); } else setAck(false); }; // phone edit resets lookup, product, amount, zip, checkbox
  const clearPhone = () => { setPhone(''); setConfirm(''); setActive('enter'); setTouched({ enter: false, confirm: false }); setResult(null); resetOrder(); };
  const clearAll = () => { clearPhone(); setPick(null); setBrand(null); setStep(1); }; // B13
  const focusField = (f) => { if (f !== active) setTouched(t => ({ ...t, [active]: true })); setActive(f); };
  const press = (k) => {
    if (k === 'del') { invalidate(); if (active === 'enter') setPhone(p => p.slice(0, -1)); else setConfirm(p => p.slice(0, -1)); return; }
    if (active === 'enter') { if (phone.length < len) { invalidate(); const n = phone + k; setPhone(n); if (n.length === len) { setTouched(t => ({ ...t, enter: true })); setActive('confirm'); } } }
    else if (confirm.length < len) { invalidate(); setConfirm(confirm + k); }
  };
  React.useEffect(() => { if (phone.length > len || confirm.length > len) clearPhone(); }, [len]);
  const runLookup = (fromTweak) => { // fromTweak: re-run with the panel's Lookup response, ignoring test-number digits
    setLoader(T('ldLookup'));
    const digitsAll = (d) => phone === d.repeat(len);
    later(() => {
      setLoader(null);
      let scen = tw.lookup;
      const hit = fromTweak ? null : ['1', '2', '3', '4'].find(digitsAll);
      if (hit) { scen = { 1: 'A', 2: 'B', 3: 'C', 4: 'D' }[hit]; if (scen !== tw.lookup) { lookupSwitch.current = true; setTw('lookup', scen); } }
      if ((!fromTweak && digitsAll('9')) || (!hit && scen === 'Error')) setResult({ kind: 'failed', detail: TU_MOCK.lookup.Error.detail || T('unknownErr') });
      else if (!fromTweak && phone.endsWith('0000')) setResult({ kind: 'notFound' });
      else {
        const data = JSON.parse(JSON.stringify(TU_MOCK.lookup[scen]));
        data.customer.phoneNumber = phone;
        // Mock: products are re-keyed to the picked country (12 → picked); the 'other country' row stays filtered out.
        data.eligibleProducts = data.eligibleProducts.map(p => ({ ...p, countryID: p.countryID === 12 ? brand.country.id : -1 }))
          .filter(p => p.countryID === brand.country.id) // B2
          .map(p => ({ ...p, minValue: parseFloat(p.minValue), maxValue: parseFloat(p.maxValue), fee: parseFloat(p.fee) }));
        setResult({ kind: 'ok', data });
      }
      if (tw.history === 'error') toast(T('unknownErr')); // B8 — history fetched after every lookup attempt
    }, 800);
  };
  React.useEffect(() => { if (step === 2 && match && !result) runLookup(); }, [match, phone, confirm, step]);
  React.useEffect(() => {
    if (step !== 2 || histOpen) return;
    const onKey = (e) => {
      const tgt = e.target;
      if (tgt.closest && tgt.closest('input,select,textarea,[role="dialog"]')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter' && found && tgt.tagName !== 'BUTTON') { e.preventDefault(); setStep(3); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [step, active, phone, confirm, histOpen, found, len]);

  // ── 03 Product ──
  const products = found ? result.data.eligibleProducts : [];
  const cardP = (p) => ({ ...p, isFixedAmount: p.minValue === p.maxValue, isFeeVariable: false }); // B3 (card display only)
  const selected = products.find(p => p.productCode === productCode) || null;
  const isFixed = !!selected && selected.minValue === selected.maxValue;
  const amtNum = parseFloat(amountStr);
  const amtValid = !!selected && !isFixed && !isNaN(amtNum) && amtNum >= selected.minValue && amtNum <= selected.maxValue;
  const payment = !selected ? 0 : isFixed ? selected.maxValue : (amtValid && amtNum > 0 ? amtNum : 0); // B4 / V7
  const feeVal = selected ? (selected.fee || 0) : 0; // B5
  const total = payment > 0 ? +(payment + feeVal).toFixed(2) : 0; // B6
  const amtErr = selected && !isFixed && (amtBlurred || amtMode === 'custom') && amountStr !== '' && !amtValid ? T('between').replace('{min}', selected.minValue).replace('{max}', selected.maxValue) : null;
  const zipReq = !!selected && !!selected.zipcodeRequired;
  const zipErr = !zipReq ? null : !zip ? T('zipReq') : !/^\d{5}(-\d{4})?$/.test(zip) ? T('zipFmt') : null;
  const canContinue3 = !!selected && total > 0 && !zipErr;
  const canSend = ack && total > 0 && !zipErr; // V10
  const selectProduct = (p) => { // B11
    setProductCode(p ? p.productCode : ''); setAmtBlurred(false); setAmtMode('min'); setZip(''); setZipTouched(false);
    setAmountStr(p ? (p.minValue === p.maxValue ? p.maxValue : p.minValue).toFixed(2) : '');
  };
  // 03 plans: fetched for the brand + service method picked in 01 (skeleton on step entry).
  const [plansBusy, setPlansBusy] = React.useState(false);
  const loadPlans = () => { setPlansBusy(true); later(() => setPlansBusy(false), 700); }; // GET eligible products for {brandId}/{serviceMethodId} from 01
  React.useEffect(() => { if (step === 3 && found) loadPlans(); }, [step]);

  const onAmtKey = (e) => { if (e.ctrlKey || e.metaKey || e.key.length > 1) return; if (!/[\d.]/.test(e.key) || (e.key === '.' && amountStr.includes('.'))) e.preventDefault(); }; // V5

  // ── 04 Review — history, receipt, cart ──
  const history = tw.history === 'rows' ? TU_MOCK.history : [];
  const closeHist = () => { setHistOpen(false); setTimeout(() => histBtnRef.current && histBtnRef.current.focus(), 0); };
  const printRow = (r) => { // GET order/receipt-copy/{traxHeaderId}/{languageCode}
    setLoader(T('ldReceipt'));
    later(() => {
      setLoader(null);
      try { console.info('[API] GET order/receipt-copy/' + r.traxHeaderId + '/' + (lang === 'es' ? 'es' : 'en')); } catch (e) {}
      tuPrintReceipt(TU_MOCK.receiptCopy);
    }, 500);
  };
  const send = () => {
    if (!canSend) return;
    const payOp = brand.branchOperations.find(o => o.name.includes('Top-up') && o.categoryTypeString === 'MakePayment');
    const body = {
      BrandInformation: { brandId: brand.brandId, serviceMethodId: payOp.id, brandName: brand.serviceName, countryId: brand.country.id },
      paymentType: 0, productCode: selected.productCode, productName: selected.name, amountDue: payment, convenienceFee: selected.fee || 0,
      phoneNumber: result.data.customer.phoneNumber, carrierProductCode: selected.carrierProductCode, zip,
    };
    const invoiceItem = {
      skuCode: 'spifd-transaction', // VITE_APP_TOPUP_SKU_CODE or 'spifd-transaction'
      invoiceItemDesc: `TopUp for ${result.data.customer.phoneNumber} - ${selected.name}`, quantity: 1, unitPrice: total, carrierSKUTypeID: 3,
      extensions: [{ invoiceItemExtensionMasterID: 6, value: JSON.stringify({ fullUrl: '{VITE_TOPUPS_API_URL}order/payment', body }) }],
    };
    try { console.info('[CART] addItems', invoiceItem); } catch (e) {}
    onAdd({ title: invoiceItem.invoiceItemDesc, sub: `${brand.brandName} · ${brand.country.countryName} · ${tuMoney(total)}`, price: total, icon: Icon.globe,
      meta: { servicePayment: true, topUp: true, cartPayload: { items: [invoiceItem] } } });
  };

  const authLabels = { title: T('authTitle'), body: T('authBody'), username: T('username'), password: T('password'), showPwd: T('showPwd'), hidePwd: T('hidePwd'),
    bad: T('authBad'), cancel: T('cancel'), submit: T('submit'), verifying: T('verifying') };
  const verifyLogin = (user, pwd, done) => { // POST auth/verify (mock)
    try { console.info('[API] POST auth/verify', { username: user }); } catch (e) {}
    later(() => { const c = TU_MOCK.cartLogin; done(tw.cartAuth === 'ok' || (tw.cartAuth === 'creds' && user.toLowerCase() === c.username && pwd === c.password)); }, 900);
  };

  // Tweak scenario switches re-render the open step.
  React.useEffect(() => { if (lookupSwitch.current) { lookupSwitch.current = false; return; } if (step < 2 || !match) return; resetOrder(); if (step > 3) setStep(3); runLookup(true); }, [tw.lookup]); // clicking a Lookup response re-runs the lookup in place
  React.useEffect(() => { if (step > 2 && !found) setStep(2); }, [found, step]);

  const steps = [{ n: 1, label: T('stBrand') }, { n: 2, label: T('stPhone') }, { n: 3, label: T('stProduct') }, { n: 4, label: T('stReview') }];
  const sub = step === 1 ? T('subBrand') : step === 2 ? T('subPhone') : step === 3 ? T('subPay') : T('subReview');
  const title = T('title'); // same flow head title on all 4 steps
  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
  const loaderMsg = loader;
  const box = (tone, t1, t2) => (
    <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={tone === 'orange' ? { background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' } : { background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
      <span className={'w-5 h-5 inline-flex flex-shrink-0 mt-px ' + (tone === 'orange' ? 'text-qp-orange' : 'text-qp-red')}>{Icon.warning}</span>
      <div><div className="text-[13px] font-bold text-text-1">{t1}</div><p className="text-[12px] text-text-2 m-0 mt-0.5">{t2}</p></div>
    </div>
  );
  // Dial code sits in the field label (e.g. "CONFIRM WIRELESS NUMBER (+53)"); the number line shows the mask only.
  const phoneDisplay = (v) => <span className={v ? 'text-text-1' : ''}>{tuApplyMask(mask, v)}</span>;
  const dialLabel = (txt) => <>{txt}{brand && <span className="tu-dial ml-1 text-[12px] font-bold normal-case tracking-normal">(+{brand.country.dialCode})</span>}</>;

  return (
    <TULogoCtx.Provider value={tw.logos}>
    <div>
      <TUFlowHead T={T} onBack={onCancel} title={title} sub={sub} step={step} steps={steps}
        brand={brandView && brand ? brandView : null} />
      <FlowCard>
        {/* 01 BRAND */}
        {step === 1 && (
          <div className="anim-in">
            {/* One brand search bar; popular brands below it until a pick, then the number preview + service method.
                min height keeps room for the open dropdown, which overlays what is below. */}
            <div className="min-h-[466px]">
              <TUBrandPanel T={T} tw={tw} onPick={onPick} setToast={(s) => toast(s)} selected={pick} onClear={() => { timers.current.forEach(clearTimeout); timers.current = []; setBrandBusy(false); setPick(null); setBrand(null); clearPhone(); }} />
              {!pick ? <TUPopularGrid T={T} tw={tw} onPick={onPick} /> : <TUBrandPreview T={T} b={brandView} busy={brandBusy} onPickMethod={onPick} />}
            </div>
            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              <BtnPrimary disabled={!brandView || brandBusy} onClick={() => setStep(2)}>{T('continue')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 02 PHONE — Ultra keypad screen, country mask */}
        {step === 2 && (
          <div className="anim-in">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-8 items-start">
              <div className="flex flex-col gap-3 min-w-0">
                <div>
                  <PhoneEntryField label={dialLabel(T('enterNum'))} display={phoneDisplay(phone)} empty={!phone.length} active={active === 'enter'} cursor={active === 'enter' && phone.length < len} onClick={() => focusField('enter')} />
                  <div aria-live="polite">{enterErr && <div className={errCls}>{enterErr}</div>}</div>
                </div>
                <div>
                  <PhoneEntryField label={dialLabel(T('confirmNum'))} display={phoneDisplay(confirm)} empty={!confirm.length} active={active === 'confirm'} cursor={active === 'confirm' && confirm.length < len} onClick={() => focusField('confirm')} />
                  <div aria-live="polite">{confirmErr && <div className={errCls}>{confirmErr}</div>}</div>
                </div>
                {!found && <FieldHint>{T('reenter')}</FieldHint>}
                <div aria-live="polite">
                  {mismatch && box('orange', T('mismatchTitle'), T('v3'))}
                  {match && result && result.kind === 'notFound' && box('red', T('notFoundTitle'), T('notFoundBody'))}
                  {match && result && result.kind === 'failed' && box('red', T('lookupFailedTitle'), result.detail)}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 w-[260px]" role="group" aria-label="Keypad">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clr', '0', 'del'].map((k, i) => {
                  // Clear all: empties both number fields and resets the lookup (same as editing the number).
                  if (k === 'clr') return <KeypadClearKey key={i} onClick={clearPhone} disabled={!phone && !confirm} label={T('clearAll')} />;
                  if (k === 'del') return <button key={i} type="button" onClick={() => press('del')} aria-label="Delete digit" className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-5 h-5 inline-flex">{Icon.delete}</span></button>;
                  return <button key={i} type="button" onClick={() => press(k)} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">{k}</button>;
                })}
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStep(1))}
              <div className="flex-1" />
              <BtnPrimary disabled={!found} onClick={() => setStep(3)}>{T('continue')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 03 PRODUCT — Ultra cards + amount tiles + Zip Code */}
        {step === 3 && found && (
          <div className="anim-in">
            <h3 id="tu-prod-lbl" className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{T('selectProduct')}</h3>
            <p className="text-[13px] text-text-2 mt-1 mb-4">{T('prodDesc')}</p>
            {plansBusy ? (
              <div className="grid grid-cols-3 gap-3" role="status" aria-busy="true" aria-label={T('ldPlans')}>
                {[0, 1, 2].map(i => (
                  <div key={i} className="p-4 rounded-xl border border-border-soft bg-surface flex flex-col gap-3 min-h-[173px]">
                    {DS.VSkeleton && <>
                      {React.createElement(DS.VSkeleton, { width: '60%', height: '16px' })}
                      {React.createElement(DS.VSkeleton, { width: '40%', height: '12px' })}
                      <div className="flex-1" />
                      {React.createElement(DS.VSkeleton, { width: '50%', height: '24px' })}
                      {React.createElement(DS.VSkeleton, { width: '70%', height: '12px' })}
                    </>}
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div role="status">
                {DS.VEmptyState && React.createElement(DS.VEmptyState, {
                  icon: <span className="w-12 h-12 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.box}</span>,
                  title: T('v10'), description: T('noProdBody'),
                  action: <BtnPrimary onClick={() => { clearPhone(); setStep(2); }} className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{T('startOver')}</BtnPrimary>,
                })}
              </div>
            ) : (<>
              <div className="grid grid-cols-3 gap-3 items-stretch" role="radiogroup" aria-labelledby="tu-prod-lbl">
                {products.map(p => <UQProductCard key={p.productCode} p={cardP(p)} T={T} selected={productCode === p.productCode} disabled={false} onSelect={() => { if (productCode !== p.productCode) selectProduct(p); }} />)}
              </div>
              {selected && (
                <div className="anim-in" key={selected.productCode}>
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5" id="tu-amt-lbl">{T('amountToPay')}</div>
                  {isFixed ? (
                    <div className="grid grid-cols-4 gap-3" role="group" aria-labelledby="tu-amt-lbl">
                      <div className="relative p-4 rounded-xl border text-left bg-highlight border-qp-red shadow-qp-md" aria-current="true">
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T('fixedAmount')}</div>
                        <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{tuMoney(selected.maxValue)}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-3" role="radiogroup" aria-labelledby="tu-amt-lbl">
                      {[{ id: 'min', label: T('minimum'), amt: selected.minValue }, { id: 'max', label: T('maximum'), amt: selected.maxValue }].map(o => {
                        const on = amtMode === o.id && amtValid && amtNum === o.amt;
                        return (
                          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => { setAmountStr(o.amt.toFixed(2)); setAmtMode(o.id); setAmtBlurred(false); }}
                            className={'relative p-4 rounded-xl border text-left transition-all focus-visible:ring-2 focus-visible:ring-qp-red ' + (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')}>
                            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{o.label}</div>
                            <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{tuMoney(o.amt)}</div>
                          </button>
                        );
                      })}
                      <label className={'p-4 rounded-xl border text-left transition-all cursor-text ' + (amtMode === 'custom' ? (amtErr ? 'bg-surface border-qp-red' : 'bg-highlight border-qp-red shadow-qp-md') : 'bg-surface border-border-soft hover:border-border-strong')}>
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T('otherAmount')}</div>
                        <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                          <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3" aria-hidden="true">$</span>
                          <input inputMode="decimal" placeholder="0.00" aria-label={T('enterAmount')} aria-invalid={!!amtErr} aria-describedby="tu-amt-help"
                            value={amtMode === 'custom' ? amountStr : ''}
                            onFocus={() => { if (amtMode !== 'custom') { setAmtMode('custom'); setAmountStr(''); setAmtBlurred(false); } }}
                            onKeyDown={onAmtKey} onChange={e => { const v = e.target.value; if (/^\d*\.?\d{0,2}$/.test(v)) { setAmountStr(v); setAmtMode('custom'); } }}
                            onBlur={() => setAmtBlurred(true)}
                            className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                        </div>
                      </label>
                    </div>
                  )}
                  <div id="tu-amt-help" aria-live="polite">
                    {!isFixed && <FieldHint>{T('minAmt')} {tuMoney(selected.minValue)} · {T('maxAmt')} {tuMoney(selected.maxValue)}</FieldHint>}
                    {amtErr && <div className={errCls}>{amtErr}</div>}
                  </div>
                  {zipReq && (
                    <div className="mt-5 w-[260px] anim-in">
                      <label htmlFor="tu-zip" className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{T('zip')}</label>
                      <FieldInput id="tu-zip" mono maxLength={10} autoComplete="off" value={zip} aria-invalid={!!(zipTouched && zipErr)} aria-describedby="tu-zip-e"
                        onChange={e => setZip(e.target.value)} onBlur={() => setZipTouched(true)} />
                      <div id="tu-zip-e" aria-live="polite">{zipTouched && zipErr && <div className={errCls}>{zipErr}</div>}</div>
                    </div>
                  )}
                </div>
              )}
            </>)}
            <FlowFooter>
              {backBtn(() => setStep(2))}
              <div className="flex-1" />
              {products.length > 0 && <BtnPrimary disabled={!canContinue3 || plansBusy} onClick={() => setStep(4)}>{T('continue')}</BtnPrimary>}
            </FlowFooter>
          </div>
        )}

        {/* 04 REVIEW */}
        {step === 4 && found && (
          <div className="anim-in">
            <div className="flex flex-col gap-5">
              <div>
                <div id="tu-purchase-title" className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{T('purchaseDetails')}</div>
                <div className="bg-surface-2 border border-border-soft rounded-xl p-4" aria-live="polite" role="region" aria-labelledby="tu-purchase-title">
                  {!selected ? <div className="text-[13px] text-text-2 py-4 text-center">{T('noItems')}</div> : (
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-start gap-4 text-[12px] text-text-2"><span>{T('selectedProduct')}</span><span className="font-semibold text-text-1 text-right">{selected.name}</span></div>
                      <SPRow label={T('payment')} value={tuMoney(payment)} />
                      <SPRow label={T('fee')} value={tuMoney(feeVal)} />
                      <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={T('totalPayment')} value={tuMoney(total)} big /></div>
                    </div>
                  )}
                </div>
              </div>
              {DS.VDisclosure && React.createElement(DS.VDisclosure, { headerTitle: T('mustRead'), body: T('policy'), label: T('agree'), checked: ack, onChange: setAck })}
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
              {backBtn(() => setStep(3))}
              <div className="flex-1" />
              {ack && total <= 0 && <span className="text-[11.5px] text-text-3 mr-1" aria-live="polite">{T('whyAmt')}</span>}
              <BtnPrimary disabled={!canSend} onClick={() => setAuthOpen(true)}>{T('sendToCart')} · {tuMoney(total)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {authOpen && <ConfirmPaymentDrawer idPrefix="tu-auth" labels={authLabels} verify={verifyLogin} onClose={() => setAuthOpen(false)} onVerified={() => { setAuthOpen(false); send(); }} />}

      {histOpen && <TUHistoryModal rows={history} T={T} onClose={closeHist} onPrint={printRow} />}

      {loaderMsg && DS.VLoader && ReactDOM.createPortal(
        <div className="absolute inset-0 z-[90]" role="status" aria-live="polite">{React.createElement(DS.VLoader, { visible: true, message: loaderMsg })}</div>, document.getElementById('stage'))}

      {toasts.length > 0 && (
        <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
          {toasts.map(t => DS.VToast ? <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div> : null)}
        </div>
      )}

      {showTweaksBtn && (
        <button type="button" onClick={() => setTwOpen(v => !v)} title="Top Ups flows" aria-label="Top Ups flows" aria-expanded={twOpen}
          className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {showTweaksBtn && twOpen && <TUFlowsPanel tw={tw} setTw={setTw} digits={brand ? len : null} onClose={() => setTwOpen(false)} onReset={() => { timers.current.forEach(clearTimeout); timers.current = []; setToasts([]); setHistOpen(false); setLoader(null); clearAll(); setTwState({ ...TU_TWEAK_DEFAULTS }); }} />}
    </div>
    </TULogoCtx.Provider>
  );
}

Object.assign(window, { TopUps });
