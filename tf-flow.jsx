// Tracfone — New Line Activation. QPAY POS stepper (ATT Activation layout):
// 01 CARRIER → 02 DEVICE INTAKE → 03 DEVICE SETUP (branded only) → 04 PLAN → 05 ACCOUNT SETUP → 06 REVIEW → shared cart.

function TracfoneActivation({ tr, showTweaksBtn, onCancel, onChangeCarrier, onAdd, onDone }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const carrierObj = CARRIERS.find(c => c.id === 'tracfone');
  const inv = useInventory();

  const [tw, setTwState] = React.useState(() => { let saved = {}; try { saved = JSON.parse(localStorage.getItem('tf-flows-v1') || '{}'); } catch {} const t = { ...TF_TWEAK_DEFAULTS }; Object.keys(t).forEach(k => { if (k in saved) t[k] = saved[k]; }); return t; });
  const setTw = (k, v) => setTwState(s => ({ ...s, [k]: v }));
  React.useEffect(() => { localStorage.setItem('tf-flows-v1', JSON.stringify(tw)); }, [tw]);
  const [twOpen, setTwOpen] = React.useState(false);
  const fail = tw.failure;

  const [step, setStep] = React.useState('intake');
  // F1 / F2
  const [imei, setImei] = React.useState('');
  const idType = tw.idType || 'imei';                      // IMEI | ESN tab (synced with tweak)
  const setIdType = (v) => setTw('idType', v);
  const [esnTouched, setEsnTouched] = React.useState(false);
  const [unit, setUnit] = React.useState(null);           // selectedInventoryItem
  const [devErr, setDevErr] = React.useState(null);       // inline ER1 / ER2
  const [deviceType, setDeviceType] = React.useState(''); // '' | 'New' | 'BYOP'
  const [byZip, setByZip] = React.useState('');
  const [elig, setElig] = React.useState(null);           // null | 'checking' | 'ok' | 'fail'
  const [eligMsg, setEligMsg] = React.useState('');
  const [bySim, setBySim] = React.useState('');
  const [iTouch, setITouch] = React.useState({});
  // F3 / F4
  const [zip, setZip] = React.useState('');
  const [sim, setSim] = React.useState('');
  const [language, setLanguage] = React.useState(0);
  const emptyPort = { phoneNumber: '', carrier: '', otherCarrier: '', accountNumber: '', transferPin: '', firstName: '', lastName: '', address: '', city: '', state: '', zipCode: '' };
  const [port, setPort] = React.useState(emptyPort);
  const [sTouch, setSTouch] = React.useState({});
  const [sSubmit, setSSubmit] = React.useState(false);
  // F5
  const [prodState, setProdState] = React.useState('loading');
  const [selId, setSelId] = React.useState(null);
  const [estimate, setEstimate] = React.useState(null);
  const [details, setDetails] = React.useState(null);
  // F6
  const [acct, setAcct] = React.useState({ email: '', pin: '', pin2: '', first: '', last: '', phone: '', street: '', zip: '', city: '', state: '' });
  const [aTouch, setATouch] = React.useState({});
  const [aSubmit, setASubmit] = React.useState(false);
  const [showPin, setShowPin] = React.useState(false);
  // F7
  const [externalId, setExternalId] = React.useState(null);
  const [terms, setTerms] = React.useState(false);

  const [busy, setBusy] = React.useState(null);
  const [toasts, setToasts] = React.useState([]);
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const toast = (summary) => {
    const id = Date.now() + Math.random();
    setToasts(a => [...a, { id, summary }]);
    timers.current.push(setTimeout(() => setToasts(a => a.filter(t => t.id !== id)), 6000));
  };

  const isByop = deviceType === 'BYOP';
  const isEsim = tw.simType === 'esim';        // BR4 — detected (E3 sim starts with "e" / E4 capability ESim)
  const isPort = !isByop && tw.numberType === 'port';
  const digits = (v, n) => v.replace(/\D/g, '').slice(0, n);

  // ── Step list ──
  const stepKeys = ['carrier', 'intake', ...(isByop ? [] : ['setup']), 'plan', 'account', 'review'];
  const stepLabels = { carrier: 'CARRIER', intake: 'SIM', setup: 'DEVICE', plan: 'PLAN', account: 'ACCOUNT', review: 'REVIEW' };
  const steps = stepKeys.map((k, i) => ({ n: i + 1, label: stepLabels[k] }));
  const stepN = stepKeys.indexOf(step) + 1;
  // BR11 — Back from any step drops validation.
  const go = (s) => { setExternalId(null); setTerms(false); setStep(s); };

  // ── F1 / F2 ──
  const imeiOk = imei.length >= 14 && imei.length <= 18;
  const resetDevice = () => { setDevErr(null); setDeviceType(''); setElig(null); setEligMsg(''); setBySim(''); setByZip(''); };
  const runE3 = (source, u) => {
    setBusy('validating');
    later(650, () => {
      setBusy(null);
      if (fail === 'invalidBrand') { toast(TF_T.br14); if (source === 'stock') setImei(''); return; }        // ER3 → BR14
      if (fail === 'notNew') { if (source === 'stock') { setDevErr(TF_T.er1('Active')); setImei(''); } else toast(TF_T.er1('Active')); return; } // ER1 / BR5
      if (fail === 'notSmart') { setDevErr(TF_T.er2); if (source === 'stock') setImei(''); return; }        // ER2
      if (source === 'typed' && tw.path === 'byop') { setDeviceType('BYOP'); return; }                    // BR3
      setDeviceType('New');
      if (source === 'typed') setStep('setup');
    });
  };
  const pickStock = (u) => {
    const sku = inv && inv.skus.find(s => s.id === u.skuId);
    const item = { skuCode: u.skuId, skuDesc: u.name, serialNumber: u.serial, cost: sku ? sku.cost : 0 };
    setUnit(item); setImei(u.serial); resetDevice();
    if (tw.path !== 'inventory') setTw('path', 'inventory');
    runE3('stock', item);
  };
  const onLookup = (d, u) => {
    if (u) { pickStock(u); return; }
    setImei(d); setUnit(null); resetDevice();
    if (tw.path === 'inventory') setTw('path', 'branded');
  };
  const clearUnit = () => { setUnit(null); setImei(''); resetDevice(); };
  const byZipErr = !byZip ? TF_T.fieldReq : byZip.length !== 5 ? TF_T.zip5 : null;
  const bySimErr = !bySim ? TF_T.simReq : bySim.length < 12 ? TF_T.sim12 : null;
  const checkElig = () => {
    if (byZip.length !== 5) return;
    setElig('checking');
    later(1800, () => {                                                   // BR6 — polled every 5 s, up to 12 attempts (compressed)
      if (fail === 'byodNotEligible') { setElig('fail'); setEligMsg(TF_T.er4); return; }   // ER4
      setElig('ok');
    });
  };
  const intakeValid = isByop ? elig === 'ok' && (isEsim || !bySimErr)
    : unit ? deviceType === 'New' && !devErr
    : imeiOk && !devErr;
  const intakeContinue = () => {
    if (!intakeValid) return;
    if (!isByop && !unit && !deviceType) { runE3('typed'); return; }
    if (!isByop) { if (idType === 'imei' && unit && !isEsim && !sim) setSim('8901260' + String(unit.serialNumber || '').replace(/\D/g, '').padEnd(12, '0').slice(-12) + '7'); setStep('setup'); return; }
    // BR7 — E5 register → E3 re-lookup → E6 coverage, then Plan (Device Setup skipped).
    setBusy('registering');
    later(700, () => { setBusy('validating'); later(600, () => {
      setBusy(null);
      if (fail === 'coverage') { toast(TF_T.er7); return; }               // ER7
      setZip(byZip); setSim(isEsim ? '' : bySim); setStep('plan');
    }); });
  };

  // ── F3 / F4 ──
  const zipErr = !zip ? TF_T.fieldReq : zip.length !== 5 ? TF_T.zip5 : null;
  const simErr = !isEsim && !sim ? TF_T.simReq : null;
  const portFmt = tfFmtPhone(port.phoneNumber);
  const portErrs = {
    phoneNumber: !port.phoneNumber ? TF_T.phoneReq : !/^\(?\d{3}\)?[-\s]?\d{3}[-\s]?\d{4}$/.test(portFmt) ? TF_T.phoneBad : null,
    carrier: !port.carrier ? TF_T.carrierReq : null,
    otherCarrier: port.carrier === 'OTHER' && !port.otherCarrier.trim() ? TF_T.carrierReq : null,
    accountNumber: !port.accountNumber.trim() ? TF_T.accountReq : null,
    transferPin: !port.transferPin.trim() ? TF_T.transferReq : null,
    firstName: !port.firstName.trim() ? TF_T.firstReq : null, lastName: !port.lastName.trim() ? TF_T.lastReq : null,
    address: !port.address.trim() ? TF_T.addressReq : null, city: !port.city.trim() ? TF_T.cityReq : null, state: !port.state ? TF_T.stateReq : null,
    zipCode: !port.zipCode ? TF_T.zipReq : port.zipCode.length !== 5 ? TF_T.zip5 : null,
  };
  const setupValid = !zipErr && !simErr && (!isPort || Object.values(portErrs).every(v => !v));
  const setupContinue = () => {
    setSSubmit(true);
    if (!setupValid) return;
    setBusy('validating');                                                // BR8 — E6 coverage
    later(650, () => {
      setBusy(null);
      if (fail === 'coverage') { toast(TF_T.er7); return; }
      if (!isPort) setPort(emptyPort);                                     // New Number → port = null
      setStep('plan');
    });
  };

  // ── F5 ──
  const products = prodState === 'ok' ? TF_PRODUCTS.filter(p => !p.deviceCategory || p.deviceCategory === 'HANDSET') : [];
  const plan = products.find(p => p.id === selId) || null;
  const loadProducts = () => {
    setProdState('loading');
    later(700, () => {
      if (fail === 'plansEmpty') { setProdState('empty'); setSelId(null); return; }
      if (fail === 'plansError') { setProdState('error'); setSelId(null); toast(TF_T.er9 + 'Mock error detail'); return; }
      setProdState('ok');
    });
  };
  React.useEffect(() => { if (step === 'plan') loadProducts(); }, [step]);
  React.useEffect(() => { if (step === 'plan' && ['plansEmpty', 'plansError', 'none'].includes(fail)) loadProducts(); }, [fail]);
  const pickPlan = (p, estMode = tw.estimate) => {
    setSelId(p.id); setEstimate(null);
    setBusy('estimating');                                                // BR9 — E8 estimate on click
    later(600, () => {
      setBusy(null);
      if (fail === 'estimateFail') { toast(TF_T.er10); return; }          // ER10
      const taxAmount = Math.round(p.amount * 0.1197 * 100) / 100;                // mock E8 estimate response
      const discountAmount = estMode === 'discount' ? 5 : 0;
      const feesArr = estMode === 'fees' ? [{ feeDescription: 'Activation fee', feeAmount: 2.5 }] : null;
      const feeSum = feesArr ? feesArr.reduce((a, f) => a + f.feeAmount, 0) : 0;
      setEstimate({ productOrderItems: [{ baseAmount: p.amount, taxAmount, discountAmount, totalAmount: Math.round((p.amount + taxAmount - discountAmount + feeSum) * 100) / 100, fees: feesArr }] });
    });
  };
  const planBack = () => { setSelId(null); setEstimate(null); go(isByop ? 'intake' : 'setup'); };

  // ── Amount rules ──
  // Estimate → productOrderItems[0]: due = (baseAmount + taxAmount − discountAmount) + Σ fees
  const est = estimate ? (estimate.productOrderItems[0] || {}) : null;
  const base = est ? est.baseAmount || 0 : plan ? plan.amount : 0;
  const taxAmount = est ? est.taxAmount || 0 : 0;
  const discountAmount = est ? est.discountAmount || 0 : 0;
  const fees = est ? est.fees || [] : [];
  const convenienceFee = fees.reduce((s, f) => s + (f.feeAmount || 0), 0);
  const planAmount = base;
  const carrierTotal = Math.round((base + taxAmount - discountAmount + convenienceFee) * 100) / 100;   // BR12 — never includes the device
  const deviceCost = unit ? unit.cost : 0;
  const totalAmount = Math.round((carrierTotal + deviceCost) * 100) / 100;

  // ── F6 ──
  const pinRule = (v) => {
    if (!v) return null; const d = v.split('').map(Number);
    if (d.length === 4 && d.every((x, i) => i === 0 || x === d[i - 1] + 1)) return TF_T.pinSeq;
    if (d.length === 4 && d.every((x, i) => i === 0 || x === d[i - 1] - 1)) return TF_T.pinSeq;
    if (d.length === 4 && d.every(x => x === d[0])) return TF_T.pinSame;
    return null;
  };
  const aErrs = {
    email: !acct.email.trim() ? TF_T.fieldReq : !/.+@.+\..+/.test(acct.email) ? TF_T.emailBad : null,
    pin: !acct.pin ? TF_T.pinReq : acct.pin.length !== 4 ? TF_T.pinLen : !/^\d+$/.test(acct.pin) ? TF_T.pinNum : pinRule(acct.pin),
    pin2: !acct.pin2 ? TF_T.pinConfReq : acct.pin2.length !== 4 ? TF_T.pinLen : !/^\d+$/.test(acct.pin2) ? TF_T.pinNum : acct.pin2 !== acct.pin ? TF_T.pinMatch : null,
    zip: !acct.zip ? TF_T.zipReq : acct.zip.length !== 5 ? TF_T.zip5 : null,
  };
  const accountValid = Object.values(aErrs).every(v => !v);
  React.useEffect(() => { if (zip) setAcct(a => ({ ...a, zip })); }, [zip]);
  React.useEffect(() => { if (step === 'account' && !acct.zip && zip) setAcct(a => ({ ...a, zip })); }, [step]);
  const accountContinue = () => {
    setASubmit(true);
    if (!accountValid) return;
    setBusy('creating');                                                  // BR10 — E9 then E10
    later(700, () => {
      if (fail === 'accountFail') { setBusy(null); toast('Account Creation Failed'); return; }   // ER11
      setBusy('validating');
      later(650, () => {
        setBusy(null);
        if (fail === 'validationFail') { toast('Order validation failed.'); return; }            // ER12
        setExternalId('EXT-' + Date.now().toString().slice(-8)); setTerms(false); setStep('review');
      });
    });
  };

  // ── E11 Add to cart ──
  const addToCart = () => {
    if (step !== 'review' || !externalId || !terms || !plan) return;      // V13
    setBusy('cart');
    later(700, () => {
      setBusy(null);
      if (fail === 'cartFail') { toast(TF_T.er13); return; }               // ER13
      const portInfo = isPort ? { phoneNumber: port.phoneNumber, billingAccountNumber: port.accountNumber, carrierCode: port.carrier === 'OTHER' ? port.otherCarrier : port.carrier, billingAccountPasscode: port.transferPin, firstName: port.firstName, lastName: port.lastName, address: port.address, city: port.city, state: port.state, zipCode: port.zipCode } : null;
      const body = { brandInformation: { brandId: 'tracfone', serviceMethodId: 1, countryId: 1 }, customerId: null, payment: { paymentType: 0, totalAmount: carrierTotal, convenienceFee },
        ExternalId: externalId, Identifier: imei, Category: 'Handset', BillingAccountNumber: 'BAN-mock', PlanCode: plan.carrierProductCode, Sim: isEsim ? '' : sim, ZipCode: zip, Language: language,
        QpayProductCode: plan.productCode, ProductName: plan.name, PlanAmount: planAmount, IsEsim: isEsim, Fees: fees, PortInfo: portInfo };
      const cartPayload = { items: [
        ...(unit ? [{ SKUCode: unit.skuCode, InvoiceItemDesc: unit.skuDesc, Quantity: 1, UnitPrice: unit.cost, CarrierSKUTypeID: 1, SerialNumber: unit.serialNumber }] : []),
        { SKUCode: 'spifd-transaction', InvoiceItemDesc: 'TracfoneByVZ Activation', Quantity: 1, UnitPrice: carrierTotal, CarrierSKUTypeID: 3,
          Extensions: [{ InvoiceItemExtensionMasterID: 4, Value: 'TracfoneByVz' }, { InvoiceItemExtensionMasterID: 6, Value: JSON.stringify({ fullUrl: TF_BASE + 'v1/payment/activation', body }) }] },
      ] };
      const addr = [acct.street, acct.city, acct.state, acct.zip].filter(Boolean).join(', ');
      [['First name', acct.first], ['Last name', acct.last], ['Email', acct.email], ['Phone', acct.phone], ['Address', addr]].forEach(([l, v]) => {
        if (v) onAdd({ cat: 'account', title: v, sub: l, info: true, icon: Icon.users });
      });
      const group = isPort ? 'Activation · ' + portFmt : undefined;
      onAdd({ cat: 'activation', group, title: 'Tracfone - ' + plan.name, sub: 'Plan', price: planAmount, asField: true, icon: Icon.plan, meta: { carrier: carrierObj, plan, cartPayload } });
      fees.forEach(f => onAdd({ cat: 'activation', group, title: f.feeDescription, sub: 'Fee', price: f.feeAmount }));
      onAdd({ cat: 'activation', group, title: isEsim ? 'eSIM' : sim, sub: 'SIM', info: true, icon: Icon.sim });
      onAdd({ cat: 'activation', group, title: imei + (isByop ? ' · BYOD' : ''), sub: 'IMEI', info: true });
      if (zip) onAdd({ cat: 'activation', group, title: zip, sub: 'Service ZIP', info: true });
      if (isPort) onAdd({ cat: 'activation', group, title: portFmt, sub: 'Port-In number', info: true });
      if (unit) { onAdd({ cat: 'device', title: unit.skuDesc, sub: unit.serialNumber, price: unit.cost, icon: Icon.phone }); if (inv) inv.assignUnit(unit.skuCode, unit.serialNumber, 'ACT Tracfone'); }
      onDone();
    });
  };

  // ── Tweaks (re-render current step with chosen mocks) ──
  const applyPath = (v) => {
    setTw('path', v); setUnit(null); resetDevice(); setSelId(null); setEstimate(null); setExternalId(null); setTerms(false); setStep('intake');
    if (v === 'branded') setImei(TF_MOCK.imeiBranded);
    else if (v === 'byop') setImei(TF_MOCK.imeiByop);
    else {
      setImei('');
      const sku = inv && inv.skus.find(s => s.serialized && s.onHand > 0 && (s.cat === 'phones' || s.cat === 'devices'));
      const u = sku && inv.availableUnits(sku.id)[0];
      if (u) later(0, () => pickStock({ skuId: sku.id, name: sku.name, serial: u.serial }));
    }
  };
  const applyIdType = (v) => { if (v === idType) return; setIdType(v); setUnit(null); resetDevice(); setImei(v === 'esn' ? TF_MOCK.esn : ''); setSim(''); setStep('intake'); };
  const applyEstimate = (v) => { setTw('estimate', v); if (plan) { setEstimate(null); pickPlan(plan, v); } };
  const applySim = (v) => { setTw('simType', v); if (v === 'esim') { setSim(''); setBySim(''); } };
  const applyNumber = (v) => setTw('numberType', v);
  const reset = () => { setTwState({ ...TF_TWEAK_DEFAULTS }); };

  // ── UI helpers ──
  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';
  const Err = ({ id, show, msg }) => <div id={id} aria-live="polite">{show && msg && <div className={errCls}>{msg}</div>}</div>;
  const Lbl = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{children}</label>;
  const selCls = 'w-full h-11 pl-3.5 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all';
  const Caret = () => <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  const pill = (txt) => <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-1.5 py-0.5 leading-none">{txt}</span>;
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
  const showS = (k) => sSubmit || sTouch[k];
  const showA = (k) => aSubmit || aTouch[k];
  const pField = (k, label, opts = {}) => (
    <div className={opts.span ? 'col-span-2' : ''}>
      <Lbl htmlFor={'tf-p-' + k}>{label}</Lbl>
      <FieldInput id={'tf-p-' + k} mono={opts.num} inputMode={opts.num ? 'numeric' : undefined} maxLength={opts.max} autoComplete="off" aria-label={label}
        value={k === 'phoneNumber' ? portFmt : port[k]} aria-invalid={!!(showS(k) && portErrs[k])} aria-describedby={'tf-p-' + k + '-e'}
        onChange={e => setPort(p => ({ ...p, [k]: k === 'phoneNumber' ? digits(e.target.value, 10) : opts.num ? digits(e.target.value, opts.max || 20) : e.target.value }))}
        onBlur={() => setSTouch(t => ({ ...t, [k]: true }))} />
      <Err id={'tf-p-' + k + '-e'} show={showS(k)} msg={portErrs[k]} />
    </div>
  );
  const aField = (k, label, opts = {}) => (
    <div className={opts.span ? 'col-span-2' : ''}>
      <Lbl htmlFor={'tf-a-' + k}>{label}</Lbl>
      <FieldInput id={'tf-a-' + k} mono={opts.num} type={opts.type} inputMode={opts.num ? 'numeric' : undefined} maxLength={opts.max} autoComplete="off" aria-label={label}
        value={acct[k]} aria-invalid={!!(showA(k) && aErrs[k])} aria-describedby={'tf-a-' + k + '-e'}
        onChange={e => setAcct(a => ({ ...a, [k]: opts.num ? digits(e.target.value, opts.max) : e.target.value }))} onBlur={() => setATouch(t => ({ ...t, [k]: true }))} />
      <Err id={'tf-a-' + k + '-e'} show={showA(k)} msg={aErrs[k]} />
    </div>
  );
  const pinField = (k, label) => (
    <div>
      <Lbl htmlFor={'tf-a-' + k}>{label}</Lbl>
      <div className="relative">
        <FieldInput id={'tf-a-' + k} mono type={showPin ? 'text' : 'password'} inputMode="numeric" maxLength={4} autoComplete="off" aria-label={label} className="pr-11"
          value={acct[k]} aria-invalid={!!(showA(k) && aErrs[k])} aria-describedby={'tf-a-' + k + '-e'}
          onPaste={e => e.preventDefault()} onCopy={e => e.preventDefault()}
          onChange={e => setAcct(a => ({ ...a, [k]: digits(e.target.value, 4) }))} onBlur={() => setATouch(t => ({ ...t, [k]: true }))} />
        <button type="button" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'} aria-pressed={showPin}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{showPin ? GAIco.eyeOff : GAIco.eye}</span></button>
      </div>
      <Err id={'tf-a-' + k + '-e'} show={showA(k)} msg={aErrs[k]} />
    </div>
  );
  const stateSelect = (id, value, onChange, onBlur, invalid) => (
    <div className="relative">
      <select id={id} value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur} aria-invalid={invalid} className={selCls}>
        <option value="">Select</option>
        {TF_STATES.map(([n, a]) => <option key={a} value={a}>{n}</option>)}
      </select><Caret />
    </div>
  );
  const portBanner = isPort && ['plan', 'account', 'review'].includes(step) && (
    <div className="mb-4"><TFMsg severity="info">{TF_T.portBanner}</TFMsg></div>
  );
  const loaderMsg = { validating: TF_T.validating, registering: TF_T.registering, estimating: TF_T.estimating, creating: TF_T.creating }[busy];

  const Flag = window.GMFlag;
  return (
    <GMAnnotCtx.Provider value={!!showTweaksBtn && !!tw.showAnnot}>
    <div>
      <FlowHead onBack={onCancel} title={TF_T.title} sub={TF_T.sub} step={stepN} steps={steps} carrierId="tracfone" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {/* 02 DEVICE INTAKE */}
        {step === 'intake' && (
          <div className="anim-in">
            <div className="grid grid-cols-2 gap-5 items-stretch">
              <FlowSection num={1} title={<span className="inline-flex items-center gap-2">{idType === 'esn' ? 'Device ESN' : 'Device IMEI'}<Flag name={'deviceType = "' + (deviceType || '-') + '"'} />{unit && <Flag name="selectedInventoryItem" />}</span>} sub={idType === 'esn' ? 'Scan, type, or pick from stock' : 'Scan, type, or pick from stock · dial *#06#'}>
                <div className="mb-3">{React.createElement(DS.VTabs, { key: idType, value: idType, onUpdateValue: v => { if (v !== idType) { setIdType(v); onLookup(''); } } }, React.createElement(DS.VTabList, null, React.createElement(DS.VTab, { value: 'imei' }, 'IMEI'), React.createElement(DS.VTab, { value: 'esn' }, 'ESN')))}</div>
                {idType === 'imei'
                  ? <window.SerialField key="imei" kind="device" carrierId="tracfone" value={imei} unit={null} maxLength={18} label="IMEI (From inventory)" placeholder="Search by IMEI, SKU, or device name" onChange={onLookup} />
                  : <div>
                      <Lbl htmlFor="tf-esn-in">IMEI / ESN</Lbl>
                      <FieldInput id="tf-esn-in" mono inputMode="numeric" maxLength={18} autoComplete="off" placeholder="15–18 digits" value={imei}
                        aria-invalid={!!(esnTouched && imei.length < 15)} aria-describedby="tf-esn-in-e"
                        onChange={e => onLookup(e.target.value.replace(/\D/g, '').slice(0, 18))} onBlur={() => setEsnTouched(true)} />
                      <Err id="tf-esn-in-e" show={esnTouched && imei.length < 15} msg={imei ? 'Must be 15–18 digits' : 'IMEI / ESN is required'} />
                    </div>}
                {!unit && <FieldHint>{idType === 'esn' ? "ESN from device label or box · We'll check if the device is branded or needs BYOP registration." : 'Matches show SKU + serial number.'}</FieldHint>}
                {devErr && <div className="mt-3"><TFMsg severity="error">{unit ? unit.skuDesc + ' — ' : ''}{devErr}</TFMsg></div>}
                {unit && !devErr && deviceType === 'New' && (
                  <div className="mt-3"><TFMsg severity="success" title={unit.skuDesc}>{TF_T.fromInventory} · {TF_T.cost} <span className="font-mono tabular-nums">{tfMoney(unit.cost)}</span></TFMsg></div>
                )}
              </FlowSection>

              <FlowSection num={2} title={<span className="inline-flex items-center gap-2">SIM Type{(deviceType === 'New' || elig === 'ok') && isEsim && pill('eSIM')}<Flag name={'isEsim = ' + isEsim} />{isByop && <Flag name={'eligibility = ' + (elig || '-')} />}</span>} sub="Physical SIM or eSIM">
                {isByop ? (
                  <div className="flex flex-col gap-3 anim-in">
                    <div>
                      <Lbl htmlFor="tf-byzip">{TF_T.byopZip}</Lbl>
                      <div className="flex items-start gap-2.5">
                        <div className="flex-1">
                          <FieldInput id="tf-byzip" mono inputMode="numeric" maxLength={5} autoComplete="off" value={byZip} aria-invalid={!!(iTouch.zip && byZipErr)} aria-describedby="tf-byzip-e"
                            onChange={e => { setByZip(digits(e.target.value, 5)); setElig(null); setEligMsg(''); setBySim(''); }} onBlur={() => setITouch(t => ({ ...t, zip: true }))} />
                          <Err id="tf-byzip-e" show={iTouch.zip} msg={byZipErr} />
                        </div>
                        <button type="button" onClick={checkElig} disabled={byZip.length !== 5 || elig === 'checking'}
                          className="h-11 px-4 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2 whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
                          {elig === 'checking' && <span className="w-3.5 h-3.5 rounded-full border-2 border-text-3 border-t-transparent animate-spin" aria-hidden="true"></span>}
                          {elig === 'checking' ? TF_T.validating : TF_T.checkElig}
                        </button>
                      </div>
                    </div>
                    {elig === 'ok' && <TFMsg severity="success">{TF_T.verified}{isEsim ? TF_T.esimLine : TF_T.psimLine}</TFMsg>}
                    {elig === 'fail' && <TFMsg severity="error">{eligMsg}</TFMsg>}
                    {elig === 'ok' && !isEsim && (
                      <div className="anim-in">
                        <Lbl htmlFor="tf-bysim">{TF_T.sim}</Lbl>
                        <FieldInput id="tf-bysim" mono maxLength={22} autoComplete="off" value={bySim} aria-invalid={!!(iTouch.sim && bySimErr)} aria-describedby="tf-bysim-e"
                          onChange={e => setBySim(e.target.value.replace(/\s/g, '').slice(0, 22))} onBlur={() => setITouch(t => ({ ...t, sim: true }))} />
                        <Err id="tf-bysim-e" show={iTouch.sim} msg={bySimErr} />
                      </div>
                    )}
                  </div>
                ) : deviceType === 'New' ? (
                  <TFMsg severity="success" icon={Icon.check} title={isEsim ? 'eSIM' : 'Physical SIM'} />
                ) : (
                  <div className="mt-1">{React.createElement(DS.VMessage, { severity: 'info', subtitle: TF_T.checkHint }, 'Device check pending')}</div>
                )}
              </FlowSection>
            </div>
            <FlowFooter>
              <div className="flex-1" />
              <BtnPrimary disabled={!intakeValid} onClick={intakeContinue}>{tr.continue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 03 DEVICE SETUP (branded only) */}
        {step === 'setup' && (
          <div className="anim-in">
            <div className="grid grid-cols-2 gap-5 items-stretch">
              <FlowSection num={1} title={<span className="inline-flex items-center gap-2">Device Setup{isEsim && pill('eSIM')}</span>} sub="Confirm device and service ZIP.">
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
                  <div className="col-span-2">
                    <Lbl htmlFor="tf-esn">{TF_T.esn}</Lbl>
                    <FieldInput id="tf-esn" mono readOnly value={imei} aria-label={TF_T.esn} className="bg-surface-2 text-text-2" />
                  </div>
                  <div className="col-span-2">
                    <Lbl htmlFor="tf-zip">{TF_T.zip}</Lbl>
                    <FieldInput id="tf-zip" mono inputMode="numeric" maxLength={5} autoComplete="off" aria-label={TF_T.zip} value={zip} aria-invalid={!!(showS('zip') && zipErr)} aria-describedby="tf-zip-e"
                      onChange={e => setZip(digits(e.target.value, 5))} onBlur={() => setSTouch(t => ({ ...t, zip: true }))} />
                    <Err id="tf-zip-e" show={showS('zip')} msg={zipErr} />
                    {idType === 'esn' && !(showS('zip') && zipErr) && <FieldHint>Required for BYOP check</FieldHint>}
                  </div>
                  {idType === 'esn' && !isEsim && !zipErr && (
                    <div className="col-span-2 anim-in">{React.createElement(DS.VMessage, { severity: 'success' }, 'Device verified on ' + (tw.esnNetwork || 'Verizon') + ' network. Physical SIM required — please enter the SIM number below.')}</div>
                  )}
                  {!isEsim && (idType !== 'esn' || !zipErr) && (
                    <div className="col-span-2">
                      <Lbl htmlFor="tf-sim">{TF_T.sim}</Lbl>
                      <FieldInput id="tf-sim" mono maxLength={20} autoComplete="off" aria-label={TF_T.sim} value={sim} aria-invalid={!!(showS('sim') && simErr)} aria-describedby="tf-sim-e"
                        onChange={e => setSim(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20))} onBlur={() => setSTouch(t => ({ ...t, sim: true }))} />
                      <Err id="tf-sim-e" show={showS('sim')} msg={simErr} />
                    </div>
                  )}
                </div>
              </FlowSection>
              <FlowSection num={2} title={<span className="inline-flex items-center gap-2">Number Source<Flag name={'numberType = "' + tw.numberType + '"'} /></span>} sub="New line or porting an existing number.">
                <Seg options={[{ value: 'new', label: TF_T.newNumber }, { value: 'port', label: TF_T.portIn }]} value={tw.numberType} onChange={applyNumber} />
              </FlowSection>
              {isPort && (<>
                <FlowSection num={3} className="anim-in" title={<span className="inline-flex items-center gap-2">Current Number &amp; Carrier<Flag name="isPort" /></span>} sub="The number being ported in and who it's coming from.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {pField('phoneNumber', TF_T.phone, { num: true, max: 18 })}
                    <div>
                      <Lbl htmlFor="tf-p-carrier">{TF_T.carrier}</Lbl>
                      <div className="relative">
                        <select id="tf-p-carrier" value={port.carrier} aria-invalid={!!(showS('carrier') && portErrs.carrier)} aria-describedby="tf-p-carrier-e" className={selCls}
                          onChange={e => setPort(p => ({ ...p, carrier: e.target.value, otherCarrier: '' }))} onBlur={() => setSTouch(t => ({ ...t, carrier: true }))}>
                          <option value="">Select</option>
                          {TF_PORT_CARRIERS.map(c => <option key={c} value={c}>{c}</option>)}
                          <option value="OTHER">OTHER</option>
                        </select><Caret />
                      </div>
                      <Err id="tf-p-carrier-e" show={showS('carrier')} msg={portErrs.carrier} />
                    </div>
                    {port.carrier === 'OTHER' && pField('otherCarrier', TF_T.otherCarrier)}
                  </div>
                </FlowSection>
                <FlowSection num={4} className="anim-in" title="Account Credentials" sub="Required by the losing carrier to release the number.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {pField('accountNumber', TF_T.account)}
                    {pField('transferPin', TF_T.transferPin, { max: 10 })}
                  </div>
                </FlowSection>
                <FlowSection num={5} className="anim-in" title="Account Holder" sub="Name as shown on the current carrier.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {pField('firstName', TF_T.first)}
                    {pField('lastName', TF_T.last)}
                  </div>
                </FlowSection>
                <FlowSection num={6} className="anim-in" title="Billing Address" sub="Service address on file with the current carrier.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {pField('address', TF_T.address)}
                    {pField('city', TF_T.city)}
                    <div className="grid grid-cols-2 gap-x-2.5">
                      <div>
                        <Lbl htmlFor="tf-p-state">{TF_T.state}</Lbl>
                        {stateSelect('tf-p-state', port.state, v => setPort(p => ({ ...p, state: v })), () => setSTouch(t => ({ ...t, state: true })), !!(showS('state') && portErrs.state))}
                        <Err id="tf-p-state-e" show={showS('state')} msg={portErrs.state} />
                      </div>
                      {pField('zipCode', TF_T.zip, { num: true, max: 5 })}
                    </div>
                  </div>
                </FlowSection>
              </>)}
            </div>
            <FlowFooter>
              {backBtn(() => go('intake'))}
              <div className="flex-1" />
              <BtnPrimary disabled={!setupValid} onClick={setupContinue}>{tr.continue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 04 PLAN */}
        {step === 'plan' && (
          <div className="anim-in">
            {portBanner}
            <div className="flex items-center gap-2.5 mb-1">
              <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{TF_T.planTitle}</h3>
              {isEsim && pill('eSIM')}
            </div>
            <div className="text-[12px] text-text-2 mb-4">{TF_T.planSub}</div>
            {prodState === 'loading' && <div className="grid grid-cols-3 gap-3" role="status" aria-label="Loading plans..."><TFPlanSkeleton /><TFPlanSkeleton /></div>}
            {prodState === 'empty' && (
              <div role="status">{React.createElement(DS.VEmptyState, { icon: <span className="w-12 h-12 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.plan}</span>, title: TF_T.noProducts })}</div>
            )}
            {prodState === 'error' && (
              <div className="flex flex-col gap-3 items-start">
                <TFMsg severity="error">{TF_T.er9inline('Mock error detail')}</TFMsg>
                <button type="button" onClick={loadProducts} className="h-9 px-4 rounded-lg border border-border-soft bg-surface text-[12.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong focus-visible:ring-2 focus-visible:ring-qp-red">Retry</button>
              </div>
            )}
            {prodState === 'ok' && (
              <div className="grid grid-cols-3 gap-3 items-stretch">
                {products.map(p => (
                  <div key={p.id} role="button" tabIndex={0} aria-pressed={selId === p.id} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickPlan(p); } }} className="rounded-2xl focus-visible:ring-2 focus-visible:ring-qp-red">
                    <window.PlanCardDetailed plan={tfPlanShape(p)} selected={selId === p.id} onSelect={() => pickPlan(p)} onDetails={() => setDetails(p)} />
                  </div>
                ))}
              </div>
            )}
            {plan && (busy === 'estimating' || est) && (
              <div aria-live="polite" className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4 space-y-1.5 text-[12px] text-text-2 anim-in">
                {busy === 'estimating' ? (
                  <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-border-strong border-t-transparent animate-spin" aria-hidden="true"></span>{TF_T.estimating}</div>
                ) : (<>
                  <div className="flex justify-between items-center gap-4"><span>{plan.name} <span className="text-text-3">(Base Fee)</span></span><span className="font-mono tabular-nums">{tfMoney(base)}</span></div>
                  <div className="flex justify-between items-center gap-4"><span>Tax</span><span className="font-mono tabular-nums">{tfMoney(taxAmount)}</span></div>
                  <div className="flex justify-between items-center gap-4"><span>Discount</span><span className="font-mono tabular-nums">{discountAmount > 0 ? '−' : ''}{tfMoney(discountAmount)}</span></div>
                  {fees.length ? fees.map((f, i) => <div key={i} className="flex justify-between items-center gap-4"><span>{f.feeDescription || 'Fees'}</span><span className="font-mono tabular-nums">{tfMoney(f.feeAmount)}</span></div>)
                    : <div className="flex justify-between items-center gap-4"><span>Fees</span><span className="font-mono tabular-nums">{tfMoney(0)}</span></div>}
                  <div className="flex justify-between items-center gap-4 pt-2 mt-1 border-t border-border-soft text-[13px] font-bold text-text-1"><span>Due today</span><span className="font-mono tabular-nums">{tfMoney(carrierTotal)}</span></div>
                </>)}
              </div>
            )}
            <FlowFooter>
              {backBtn(planBack)}
              <div className="flex-1" />
              <BtnPrimary disabled={!plan} onClick={() => setStep('account')}>{tr.continue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 05 ACCOUNT SETUP */}
        {step === 'account' && (
          <div className="anim-in">
            {portBanner}
            <div className="grid grid-cols-2 gap-5 items-stretch">
              <FlowSection num={1} title="Customer Name" sub="Name of the account holder.">
                <div className="grid grid-cols-1 gap-y-3">
                  {aField('first', TF_T.first)}
                  {aField('last', TF_T.last)}
                </div>
              </FlowSection>
              <FlowSection num={2} title="Contact Details" sub="Used for receipts and account notices.">
                <div className="grid grid-cols-1 gap-y-3">
                  {aField('email', TF_T.email, { type: 'email' })}
                  {aField('phone', TF_T.phone, { num: true, max: 15 })}
                </div>
              </FlowSection>
              <FlowSection num={3} title="Account Security" sub="4-digit PIN to secure the account.">
                <div className="grid grid-cols-1 gap-y-3">
                  {pinField('pin', TF_T.pin)}
                  {pinField('pin2', TF_T.pinConfirm)}
                </div>
              </FlowSection>
              <FlowSection num={4} title="Account Address" sub="Service address used for the account.">
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
                  {aField('street', TF_T.street, { span: true })}
                  {aField('city', TF_T.city, { span: true })}
                  <div>
                    <Lbl htmlFor="tf-a-state">{TF_T.state}</Lbl>
                    {stateSelect('tf-a-state', acct.state, v => setAcct(a => ({ ...a, state: v })), undefined, false)}
                  </div>
                  {aField('zip', TF_T.zipCode, { num: true, max: 5 })}
                </div>
              </FlowSection>
            </div>
            <FlowFooter>
              {backBtn(() => go('plan'))}
              <div className="flex-1" />
              <BtnPrimary disabled={!accountValid} onClick={accountContinue}>{tr.continue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 06 REVIEW */}
        {step === 'review' && plan && (() => {
          const dash = (v) => v || '-';
          const addr = [acct.street, acct.city, acct.state, acct.zip].filter(Boolean).join(', ');
          const pairs = (rows) => (
            <div className="grid grid-cols-1 gap-y-2.5 mt-1">
              {rows.map(([l, v, m]) => (
                <div key={l} className="min-w-0">
                  <div className="text-[11px] text-text-2">{l}</div>
                  <div className={'text-[13px] font-semibold text-text-1 break-words' + (m ? ' font-mono tabular-nums' : '')}>{v}</div>
                </div>
              ))}
            </div>
          );
          return (
            <div className="anim-in">
              {portBanner}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <GAReviewCard label="Carrier"><div className="flex items-center gap-2"><CarrierLogo id="tracfone" size={28} radius={6} /></div></GAReviewCard>
                <GAReviewCard label="Plan" onOpen={() => setDetails(plan)} sub={[plan.data, tfMoney(base)].filter(Boolean).join(' · ')}>
                  <span className="inline-flex items-center gap-2 flex-wrap">{plan.name}{tfPlanShape(plan).tag && pill(tfPlanShape(plan).tag)}</span>
                </GAReviewCard>
                <GAReviewCard label="Number" extra={isPort ? pairs([[TF_T.phone, portFmt, true], [TF_T.account, dash(port.accountNumber), true], ['Carrier', dash(port.carrier === 'OTHER' ? port.otherCarrier : port.carrier), false, true]]) : null}>
                  {isPort ? null : TF_T.newNumber}
                </GAReviewCard>
                <GAReviewCard label="SIM / Device" sub={[imei, zip, unit ? TF_T.fromInventory : null].filter(Boolean).join(' · ') || null}>
                  {unit ? unit.skuDesc : isByop ? TF_T.byod : '-'}
                </GAReviewCard>
                <div className="col-span-2">
                  <GAReviewCard label="Customer" onEdit={() => setStep('account')} sub={[acct.email, acct.phone, addr].filter(Boolean).join(' · ') || null}>{[acct.first, acct.last].filter(Boolean).join(' ') || '-'}</GAReviewCard>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <div className="rounded-xl border border-border-soft bg-surface-2 p-4 space-y-1.5 text-[12px] text-text-2" aria-live="polite">
                  <div className="flex justify-between items-center gap-4"><span>{plan.name} <span className="text-text-3">(Base Fee)</span></span><span className="font-mono tabular-nums">{tfMoney(base)}</span></div>
                  <div className="flex justify-between items-center gap-4"><span>Tax</span><span className="font-mono tabular-nums">{tfMoney(taxAmount)}</span></div>
                  <div className="flex justify-between items-center gap-4"><span>Discount</span><span className="font-mono tabular-nums">{discountAmount > 0 ? '−' : ''}{tfMoney(discountAmount)}</span></div>
                  {fees.length ? fees.map((f, i) => <div key={i} className="flex justify-between items-center gap-4"><span>{f.feeDescription || 'Fees'}</span><span className="font-mono tabular-nums">{tfMoney(f.feeAmount)}</span></div>)
                    : <div className="flex justify-between items-center gap-4"><span>Fees</span><span className="font-mono tabular-nums">{tfMoney(0)}</span></div>}
                  <div className="flex justify-between items-center gap-4 pt-2 mt-1 border-t border-border-soft text-[13px] font-bold text-text-1"><span>Due today</span><span className="font-mono tabular-nums">{tfMoney(carrierTotal)}</span></div>
                </div>
                <div className="flex items-center justify-between gap-3 flex-wrap bg-surface-2 border border-border-soft rounded-xl px-4 py-3">
                  <div className="min-w-0">
                    <span id="tf-mkt-lang-lbl" className="block text-[13px] font-semibold text-text-1">Promotional messages</span>
                    <span className="block text-[11.5px] text-text-2 mt-0.5">Language for Tracfone offers and promotions</span>
                  </div>
                  <div className="w-[160px] flex-shrink-0" aria-labelledby="tf-mkt-lang-lbl">
                    {React.createElement(window.QpayDesignSystem_d083ea.VSelect, {
                      options: [{ value: 0, label: 'English' }, { value: 1, label: 'Spanish' }],
                      modelValue: language, onChange: (v) => setLanguage(v ?? 0), fluid: true, ariaLabel: 'Promotional messages language'
                    })}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1.5"><Flag name={'termsAccepted = ' + terms} /></div>
                  <Disclosure review terms="" acked={terms} onAck={setTerms} label={TF_T.consent} />
                </div>
              </div>
              <FlowFooter>
                {backBtn(() => go('account'))}
                <div className="flex-1" />
                <BtnPrimary disabled={!externalId || !terms || busy === 'cart'} onClick={addToCart}>
                  <span className="inline-flex items-center gap-2">{busy === 'cart' && <span className="w-3.5 h-3.5 rounded-full border-2 border-white/60 border-t-transparent animate-spin" aria-hidden="true"></span>}Add to cart · {tfMoney(carrierTotal)}</span>
                </BtnPrimary>
              </FlowFooter>
            </div>
          );
        })()}
      </FlowCard>

      {details && (
        <window.PlanDetailsDrawer plan={tfPlanShape(details, true)} carrier={carrierObj} isSelected={selId === details.id}
          onClose={() => setDetails(null)}
          onSelect={() => { if (step === 'plan' && selId !== details.id) pickPlan(details); setDetails(null); }} />
      )}

      {loaderMsg && DS.VLoader && ReactDOM.createPortal(
        <div className="absolute inset-0 z-[90]" role="status" aria-live="polite">{React.createElement(DS.VLoader, { visible: true, message: loaderMsg })}</div>, document.getElementById('stage'))}

      {toasts.length > 0 && (
        <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2 max-w-[420px]" aria-live="assertive">
          {toasts.map(t => DS.VToast ? <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: 'danger', summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div> : null)}
        </div>
      )}

      {showTweaksBtn && (
        <button type="button" onClick={() => setTwOpen(v => !v)} title="Tracfone Activation flows" aria-label="Tracfone Activation flows" aria-expanded={twOpen}
          className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {showTweaksBtn && twOpen && (
        <TFFlowsPanel tw={tw} onPath={applyPath} onIdType={applyIdType} onEsnNet={v => setTw('esnNetwork', v)} onSim={applySim} onNumber={applyNumber} onEstimate={applyEstimate} onFailure={v => setTw('failure', v)} onClose={() => setTwOpen(false)} onReset={reset} onAnnot={v => setTw('showAnnot', v)} />
      )}
    </div>
    </GMAnnotCtx.Provider>
  );
}

window.TracfoneActivation = TracfoneActivation;
