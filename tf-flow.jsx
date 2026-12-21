// Tracfone (TracFone by Verizon) — New Line Activation.
// Layout copied from the reference design (tf-flow.jsx); behaviour brought to legacy (TRACFONE-NEW-ACTIVATION-FINAL-SPEC.md).
// Stepper: 01 CARRIER → 02 DEVICE → 03 SETUP (branded only) → 04 PLAN → 05 ACCOUNT → 06 REVIEW → Add to cart (common cart, P11).
// BYOP: SETUP leaves the stepper as soon as the device check says "not found" (code 20100), still on DEVICE.
// Every API outcome comes from the Tweaks panel or a test IMEI (TF_TEST, last 4 digits) — the test IMEI wins.

function TFMsg({ severity = 'info', title, children }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  if (!DS.VMessage) return null;
  return title
    ? React.createElement(DS.VMessage, { severity, subtitle: children }, title)
    : React.createElement(DS.VMessage, { severity }, children);
}

// Plan card — legacy PlanCard.vue content only (API fields), in the PlanCardDetailed visual vocabulary.
const tfDataHero = (data) => {
  const v = (data == null ? '' : String(data)).trim();
  if (!v) return { big: '-', unit: '' };
  const m = v.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  return m ? { big: m[1], unit: m[2] } : { big: v, unit: '', word: true };
};
const tfBadge = (p) => (p.isMostPopular || (p.tags || []).some(t => /popular/i.test(t))) ? 'MOST POPULAR' : (parseInt(p.planLenght, 10) > 30 ? 'ANNUAL' : '');
const tfTerm = (p) => { const v = String(p.planLenght == null ? '' : p.planLenght).trim(); return !v ? '' : /[a-z]/i.test(v) ? ' / ' + v : ' / ' + v + ' days'; }; // empty → no term (legacy)
function TFPlanCard({ p, selected, onSelect, onDetails, badgeRow }) {
  // Shared PlanCardDetailed (same card as every carrier: name + price header, perks, "More…", TALK / TEXT / DATA).
  // Filled only from the qualification answer: name, amount + term, abbreviatedDescription, talk, text, data.
  const badge = tfBadge(p);
  const term = tfTerm(p).replace(/^ \/ /, '/ ');
  const shape = { id: p.id, name: p.name, price: Number(p.amount) || 0, perLabel: term || ' ', perks: [].concat(p.abbreviatedDescription || []),
    talk: p.talk || '-', text: p.text || '-', data: p.data || '-' };
  return (
    <div className="flex flex-col h-full">
      {badgeRow && <div className="h-[22px] mb-1.5 flex items-end">{badge && <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-qp-red bg-qp-red/10 border border-qp-red/25 rounded-full px-2 py-0.5 leading-none">{badge}</span>}</div>}
      <div className="flex-1"><window.PlanCardDetailed plan={shape} selected={selected} onSelect={onSelect} onDetails={onDetails} /></div>
    </div>
  );
}
// Add a Device → Smartphone = this flow in ACCOUNT MODE (account = { ban, phone, holder, zip }, onExit = back to the looked-up
// account page): DEVICE · SETUP · PLAN · REVIEW (BYOP: DEVICE · PLAN · REVIEW, as activation), no Account step, no new account,
// the account on top, no language toggle (Language 0, legacy), no Number Source / Port-In, ZIPs pre-filled from the account,
// the account's BAN on the price check and the final check (run on Add to cart).
// With no account (the New Line Activation tile) nothing changes.
function TracfoneActivation({ tr, showTweaksBtn, onCancel, onChangeCarrier, onAdd, onDone, account, onExit, onHome }) {
  const inAcct = !!account;
  const DS = window.QpayDesignSystem_d083ea || {};
  const carrierObj = CARRIERS.find(c => c.id === 'tracfone');
  const inv = typeof useInventory === 'function' ? useInventory() : null;

  // Tweaks (reset on reload); a test IMEI overrides them for its scenario.
  const [twBase, setTwBaseState] = React.useState({ ...TF_TW_DEFAULTS });
  const twRef = React.useRef(twBase);
  const setTwBase = (v) => { twRef.current = v; setTwBaseState(v); };
  const setTw = (k, v) => setTwBase({ ...twRef.current, [k]: v });
  const [scenario, setScenario] = React.useState('');

  const [step, setStep] = React.useState('intake');
  // ① DEVICE
  const [idType, setIdType] = React.useState('imei');      // IMEI (from inventory) | ESN (typed) — same tabs as Simple Mobile
  const [imei, setImei] = React.useState('');
  const [imeiTouched, setImeiTouched] = React.useState(false);
  const [unit, setUnit] = React.useState(null);           // stock pick: { skuCode, skuDesc, serialNumber, cost }
  const [devErr, setDevErr] = React.useState(null);       // inline: status not New (stock) / not a smartphone
  const [dropped, setDropped] = React.useState(false);    // typed IMEI with a bad status: Next disabled until the IMEI changes
  const [deviceType, setDeviceType] = React.useState(''); // '' | 'New' | 'BYOP'
  const [devSim, setDevSim] = React.useState('');         // sim from the device check (starts with "e" = eSIM)
  const [byZip, setByZip] = React.useState('');
  const [elig, setElig] = React.useState(null);           // null | 'checking' | 'ok' | 'fail'
  const [bySim, setBySim] = React.useState('');
  const [iTouch, setITouch] = React.useState({});
  // ② SETUP
  const [zip, setZip] = React.useState('');
  const [sim, setSim] = React.useState('');
  const [language, setLanguage] = React.useState(0);       // 0 EN · 1 ES — BYOP never sees it (always 0); Add a Device: always 0 (legacy)
  const [numberType, setNumberType] = React.useState('new');
  const emptyPort = { phoneNumber: '', carrier: '', otherCarrier: '', accountNumber: '', transferPin: '', firstName: '', lastName: '', address: '', city: '', state: '', zipCode: '' };
  const [port, setPort] = React.useState(emptyPort);
  const [sTouch, setSTouch] = React.useState({});
  const [sSubmit, setSSubmit] = React.useState(false);
  // ③ PLAN
  const [prodState, setProdState] = React.useState('loading');
  const [selId, setSelId] = React.useState(null);
  const [estimate, setEstimate] = React.useState(null);
  const [estErr, setEstErr] = React.useState('');            // Add a Device: price check failed → Continue / Add to cart blocked
  const [details, setDetails] = React.useState(null);
  // ④ ACCOUNT
  const [acct, setAcct] = React.useState({ email: '', pin: '', pin2: '', first: '', last: '', phone: '', street: '', zip: '', city: '', state: '' });
  const [aTouch, setATouch] = React.useState({});
  const [aSubmit, setASubmit] = React.useState(false);
  const [showPin, setShowPin] = React.useState(false);
  // ⑤ REVIEW
  const [externalId, setExternalId] = React.useState(null);
  const [terms, setTerms] = React.useState(false);

  const [busy, setBusy] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const bad = (summary) => { setToast({ id: Date.now(), severity: 'danger', summary }); timers.current.push(setTimeout(() => setToast(null), 6000)); };

  const tw = { ...twBase, ...tfByNumber(unit ? unit.serialNumber : imei) };
  const isByop = deviceType === 'BYOP';
  const isEsim = (devSim || '').toLowerCase().startsWith('e') || (isByop && elig === 'ok' && tw.simType === 'esim');
  const portOn = !inAcct && !isByop && tw.portFlag;                   // TracfoneByVzActivationPortInIsEnabled (fails closed)
  const isPort = portOn && numberType === 'port';
  const digits = (v, n) => String(v || '').replace(/\D/g, '').slice(0, n);

  // ── Stepper ──
  // Add a Device: the steps continue the lookup's stepper (account.stepsBefore, e.g. LOOKUP · VERIFY · ACCOUNT), as Change Plan.
  const pre = inAcct ? (account.stepsBefore || []) : [];
  const stepKeys = ['carrier', ...pre.map((_, i) => 'pre' + i), 'intake', ...(isByop ? [] : ['setup']), 'plan', ...(inAcct ? [] : ['account']), 'review'];
  const stepLabels = { carrier: 'CARRIER', intake: 'DEVICE', setup: 'SETUP', plan: 'PLAN', account: 'ACCOUNT', review: 'REVIEW' };
  const steps = stepKeys.map((k, i) => ({ n: i + 1, label: stepLabels[k] || pre[Number(k.slice(3))] }));
  const stepN = stepKeys.indexOf(step) + 1;
  // Back from any step clears the order validation (externalId + checkbox) — legacy.
  const go = (s) => { setExternalId(null); setTerms(false); setStep(s); };

  // ── ① DEVICE ──
  const imeiOk = imei.length >= 14 && imei.length <= 18;   // legacy accepts 14 (P2)
  const resetDevice = () => { setDevErr(null); setDropped(false); setDeviceType(''); setDevSim(''); setElig(null); setBySim(''); setByZip(''); setITouch({}); };
  // v1/device/details. source: 'stock' (on pick, and again on Next) | 'typed' (on Next).
  const deviceCheck = (source, then) => {
    const t = { ...twRef.current, ...tfByNumber(source === 'stock' && unit ? unit.serialNumber : imei) };
    setBusy(TF_T.validating);
    later(650, () => {
      setBusy(null);
      if (t.device === 'error') return bad(TF_T.devErr);                                   // toast, Next stays enabled
      if (t.device === 'brand') return bad(TF_T.brand);
      if (t.device === 'notNew') {
        if (source === 'stock') setDevErr(TF_T.notNew('Active'));                          // stock: inline
        else { bad(TF_T.notNew('Active')); setDropped(true); setDevErr(TF_T.notNew('Active')); } // typed: toast (legacy) + the same inline line, so the reason stays after the toast closes
        return;
      }
      if (t.device === 'notSmart') return setDevErr(TF_T.notSmart);                       // inline
      if (t.device === 'byop') { if (source === 'stock' && !then) return; setDeviceType('BYOP'); if (inAcct) setByZip(z => z || account.zip || ''); return; } // 20100 = BYOP (found on Next); Add a Device: ZIP from the account
      setDeviceType('New'); setDevSim(t.simType === 'esim' ? TF_MOCK.esim : TF_MOCK.sim);
      if (then) then(t);
    });
  };
  const onLookup = (d, u) => {
    if (u) {
      const sku = inv && inv.skus ? inv.skus.find(s => s.id === u.skuId) : null;
      const item = { skuCode: u.skuId, skuDesc: u.name, serialNumber: u.serial, cost: sku ? Number(sku.cost) || 0 : 0 };
      setUnit(item); setImei(u.serial); resetDevice();
      // Stock pick: checked at once (and again on Next).
      const t = { ...twRef.current, ...tfByNumber(u.serial) };
      setBusy(TF_T.validating);
      later(650, () => {
        setBusy(null);
        if (t.device === 'error') return bad(TF_T.devErr);
        if (t.device === 'brand') return bad(TF_T.brand);
        if (t.device === 'notNew') return setDevErr(TF_T.notNew('Active'));
        if (t.device === 'notSmart') return setDevErr(TF_T.notSmart);
        if (t.device !== 'byop') { setDeviceType('New'); setDevSim(t.simType === 'esim' ? TF_MOCK.esim : TF_MOCK.sim); }
      });
      return;
    }
    // Typed IMEI changed. BYOP already found → BYOP mode, ZIP, eligibility and SIM are KEPT (legacy, P12); only a stock pick
    // change, the ZIP or the IMEI / ESN tab resets them. Otherwise any old device result is cleared.
    if (unit) { setImei(d); setUnit(null); resetDevice(); return; }
    if (deviceType === 'BYOP') { setImei(d); return; }
    setImei(d); resetDevice();
  };
  const byZipErr = !byZip ? TF_T.fieldReq : byZip.length !== 5 ? TF_T.zip5 : null;
  const bySimErr = !bySim ? TF_T.simReq : bySim.length < 12 ? TF_T.sim12 : null;
  // v1/byod/eligibility — polled every 5 s, up to 12 times (1 min); compressed here.
  const checkElig = () => {
    if (byZip.length !== 5) return;
    setElig('checking');
    later(1500, () => {
      if (tw.elig === 'error') { setElig(null); return bad(TF_T.eligErr); }
      if (tw.elig === 'no') return setElig('fail');
      setElig('ok');
    });
  };
  const intakeValid = isByop ? imeiOk && elig === 'ok' && (tw.simType === 'esim' || !bySimErr)
    : unit ? !devErr
    : imeiOk && !devErr && !dropped;
  const intakeContinue = () => {
    if (!intakeValid) return;
    if (!isByop) {
      // Next runs the device check (again for a stock pick); branded New + Smartphone → SETUP.
      deviceCheck(unit ? 'stock' : 'typed', (t) => { setSim(t.simType === 'esim' ? '' : TF_MOCK.sim); if (inAcct) setZip(z => z || account.zip || ''); setStep('setup'); });
      return;
    }
    byopRegister(byZip);
  };
  // BYOP: v1/byod/registration → v1/device/details again → v1/device/coverage-check → PLAN (activation: SETUP skipped).
  const byopRegister = (z) => {
    setBusy(TF_T.registering);
    later(700, () => {
      if (tw.reg === 'fail') { setBusy(null); return bad(TF_T.regErr); }
      // Second v1/device/details: its SIM REPLACES the SIM the dealer typed (empty if none; "e…" = eSIM) — legacy (P3).
      const sim2 = tw.simType === 'esim' ? TF_MOCK.esim : TF_MOCK.sim;
      setDevSim(sim2); setSim(sim2.toLowerCase().startsWith('e') ? '' : sim2);
      setBusy(TF_T.validating);                                   // coverage check with that SIM
      later(650, () => {
        setBusy(null);
        if (tw.coverage === 'error') return bad(TF_T.covErr);
        if (tw.coverage === 'no') return bad(TF_T.covNo);
        setZip(z); setLanguage(0); setNumberType('new'); setPort(emptyPort);
        setStep('plan');
      });
    });
  };

  // ── ② SETUP ──
  const zipErr = !zip ? TF_T.fieldReq : zip.length !== 5 ? TF_T.zip5 : null;
  const simErr = !isEsim && !sim ? TF_T.simReq : null;
  const portFmt = tfFmtPhone(port.phoneNumber);
  const portErrs = {
    accountNumber: !port.accountNumber.trim() ? TF_T.accountReq : null,
    transferPin: !port.transferPin.trim() ? TF_T.transferReq : null,
    phoneNumber: !port.phoneNumber ? TF_T.phoneReq : port.phoneNumber.length !== 10 ? TF_T.phoneBad : null,
    carrier: !port.carrier ? TF_T.carrierReq : null,
    otherCarrier: port.carrier === 'OTHER' && !port.otherCarrier.trim() ? TF_T.carrierReq : null,
    firstName: !port.firstName.trim() ? TF_T.firstReq : null, lastName: !port.lastName.trim() ? TF_T.lastReq : null,
    address: !port.address.trim() ? TF_T.addressReq : null, city: !port.city.trim() ? TF_T.cityReq : null, state: !port.state ? TF_T.stateReq : null,
    zipCode: !port.zipCode ? TF_T.zipReq : port.zipCode.length !== 5 ? TF_T.zip5 : null,
  };
  const setupValid = !zipErr && !simErr && (!isPort || Object.values(portErrs).every(v => !v));
  const setupContinue = () => {
    setSSubmit(true);
    if (!setupValid) return;
    setBusy(TF_T.validating);                                   // v1/device/coverage-check
    later(650, () => {
      setBusy(null);
      if (tw.coverage === 'error') return bad(TF_T.covErr);
      if (tw.coverage === 'no') return bad(TF_T.covNo);
      if (!isPort) setPort(emptyPort);                           // New Number (or flag off) → port data dropped
      setStep('plan');
    });
  };

  // ── ③ PLAN ──
  const products = prodState === 'ok' ? TF_PRODUCTS.filter(p => !p.deviceCategory || p.deviceCategory === 'HANDSET') : [];
  const plan = products.find(p => p.id === selId) || null;
  const loadProducts = () => {
    setProdState('loading');
    later(700, () => {
      if (tw.plans === 'empty') { setProdState('empty'); setSelId(null); return; }
      if (tw.plans === 'error') { setProdState('error'); setSelId(null); bad(TF_T.plansToast('Request failed with status code 500')); return; }
      setProdState('ok');
    });
  };
  React.useEffect(() => { if (step === 'plan') loadProducts(); }, [step]);
  // Click a plan → v1/payment/estimate (again on every click).
  // Estimate fails → the plan stays picked and an earlier plan's price, fees and total stay on screen (legacy, P6).
  const pickPlan = (p) => {
    setSelId(p.id); setEstErr('');
    if (inAcct) { setEstimate(null); try { console.info('[API] POST v1/payment/estimate', { PlanCode: p.carrierProductCode, ZipCode: zip, Language: language, BillingAccountNumber: account.ban }); } catch (e) {} }
    setBusy(TF_T.estimating);
    later(600, () => {
      setBusy(null);
      if (tw.estimate === 'fail') { bad(TF_T.estErr); if (inAcct) setEstErr(TF_T.estErr); return; } // plan stays picked (Add a Device: blocked until a retry passes)
      const fees = tw.estimate === 'fees' ? [{ feeDescription: 'Activation Fee', feeAmount: 2.5 }, { feeDescription: 'Regulatory Fee', feeAmount: 1.25 }] : null;
      const taxAmount = fees ? 0 : Math.round(p.amount * 0.1197 * 100) / 100;  // taxAmount counts only when the item has no fee list
      setEstimate({ orderTotal: { baseAmount: p.amount, discountAmount: tw.estimate === 'discount' ? 5 : 0 }, productOrderItems: [{ fees, taxAmount }] });
    });
  };
  const planBack = () => { setSelId(null); setEstimate(null); setEstErr(''); go(isByop ? 'intake' : 'setup'); };

  // ── Amounts (spec §9): total = base + Σ fees (or taxAmount when an item has no fee list) − discount. No device cost.
  const base = estimate ? estimate.orderTotal.baseAmount || 0 : plan ? plan.amount : 0;
  const discount = estimate ? Math.abs(estimate.orderTotal.discountAmount || 0) : 0;
  const items = estimate ? estimate.productOrderItems : [];
  const feeRows = items.flatMap(i => i.fees && i.fees.length ? i.fees : []);
  const firstFees = (items[0] && items[0].fees) || [];
  const taxRows = items.filter(i => !(i.fees && i.fees.length) && i.taxAmount).map(i => i.taxAmount);
  const feeSum = feeRows.reduce((s, f) => s + (f.feeAmount || 0), 0) + taxRows.reduce((s, v) => s + v, 0);
  const carrierTotal = Math.round((base + feeSum - discount) * 100) / 100;
  const grandTotal = Math.round((carrierTotal + (unit ? unit.cost : 0)) * 100) / 100; // + device cost (stock pick only)
  const breakdown = plan && estimate && (
    <div aria-live="polite" className="rounded-xl border border-border-soft bg-surface-2 p-4 space-y-1.5 text-[12px] text-text-2">
      {unit && <div className="flex justify-between items-center gap-4"><span>{unit.skuDesc} <span className="text-text-3">· SN {unit.serialNumber}</span></span><span className="font-mono tabular-nums">{tfMoney(unit.cost)}</span></div>}
      <div className="flex justify-between items-center gap-4"><span>{plan.name}</span><span className="font-mono tabular-nums">{tfMoney(base)}</span></div>
      {/* Legacy rows: device (stock), plan, and the FIRST order item's fees only. Total = base + fees of ALL items (taxAmount when an
          item has no fee list) − discount + device — legacy, so the rows may not add up to the total (spec P10). */}
      {firstFees.map((f, k) => <div key={'f' + k} className="flex justify-between items-center gap-4"><span>{f.feeDescription}</span><span className="font-mono tabular-nums">{tfMoney(f.feeAmount)}</span></div>)}
      <div className="flex justify-between items-center gap-4 pt-2 mt-1 border-t border-border-soft text-[13px] font-bold text-text-1"><span>Total Payment</span><span className="font-mono tabular-nums">{tfMoney(grandTotal)}</span></div>
    </div>
  );

  // ── ④ ACCOUNT ──
  const pinRule = (v) => {
    const d = v.split('').map(Number);
    if (d.every((x, i) => i === 0 || x === d[i - 1] + 1) || d.every((x, i) => i === 0 || x === d[i - 1] - 1)) return TF_T.pinSeq;
    if (d.every(x => x === d[0])) return TF_T.pinSame;
    return null;
  };
  const aErrs = {
    email: !acct.email.trim() ? TF_T.fieldReq : !/.+@.+\..+/.test(acct.email) ? TF_T.emailBad : null,
    pin: !acct.pin ? TF_T.pinReq : acct.pin.length !== 4 ? TF_T.pinLen : !/^\d+$/.test(acct.pin) ? TF_T.pinNum : pinRule(acct.pin),
    pin2: !acct.pin2 ? TF_T.pinConfReq : acct.pin2.length !== 4 ? TF_T.pinLen : !/^\d+$/.test(acct.pin2) ? TF_T.pinNum : acct.pin2 !== acct.pin ? TF_T.pinMatch : null,
    zip: !acct.zip ? TF_T.zipReq : acct.zip.length !== 5 ? TF_T.zip5 : null,
  };
  const accountValid = Object.values(aErrs).every(v => !v);
  // Pre-fill: Zip ← device ZIP; Phone ← port-in number when Port-In is on (legacy, P7).
  React.useEffect(() => {
    if (step !== 'account') return;
    setAcct(a => ({ ...a, zip: a.zip || zip, phone: a.phone || (isPort ? portFmt : '') }));
  }, [step]);
  const accountContinue = () => {
    setASubmit(true);
    if (!accountValid) return;
    setBusy(TF_T.creating);                                       // v1/customer (runs again on every press — P9)
    later(700, () => {
      if (tw.account === 'noBan') { setBusy(null); return bad(TF_T.noBan); }
      if (tw.account === 'fail') { setBusy(null); return bad(TF_T.acctFail); }
      setBusy(TF_T.validating);                                   // v1/payment/activation-validation
      later(650, () => {
        setBusy(null);
        if (tw.validation === 'noExt') return bad(TF_T.noExt);
        if (tw.validation === 'fail') return bad(TF_T.valFail);
        setExternalId('EXT-' + Date.now().toString().slice(-8)); setTerms(false); setStep('review');
      });
    });
  };

  // ── Add to cart (P11: common cart, no invoice redirect). Device line (stock only) + "TracfoneByVZ Activation".
  const canAddAcct = inAcct && !!plan && !!estimate && !estErr && grandTotal > 0 && terms && !busy;
  const addToCart = () => {
    if (inAcct) {
      // Add a Device: the final check runs on the looked-up account now; fails → error, stay on Review, nothing added.
      if (!canAddAcct) return;
      try { console.info('[API] POST v1/payment/activation-validation', { BillingAccountNumber: account.ban, Identifier: imei, ZipCode: zip, Language: language }); } catch (e) {}
      setBusy(TF_T.validating);
      later(650, () => {
        setBusy(null);
        if (tw.validation === 'noExt') return bad(TF_T.noExt);
        if (tw.validation === 'fail') return bad(TF_T.valFail);
        cartAdd('EXT-' + Date.now().toString().slice(-8));
      });
      return;
    }
    if (step !== 'review' || !externalId || !terms || !plan) return;
    cartAdd(externalId);
  };
  const cartAdd = (extId) => {
    setBusy('Loading...');
    later(700, () => {
      setBusy(null);
      if (tw.cart === 'fail') return bad(TF_T.cartErr);
      const portInfo = isPort ? { phoneNumber: port.phoneNumber, billingAccountNumber: port.accountNumber, carrierCode: port.carrier === 'OTHER' ? port.otherCarrier : port.carrier, billingAccountPasscode: port.transferPin, firstName: port.firstName, lastName: port.lastName, address: port.address, city: port.city, state: port.state, zipCode: port.zipCode } : null;
      const request = { ExternalId: extId, ...(inAcct ? { BillingAccountNumber: account.ban } : {}), Identifier: imei, Category: 'Handset', PlanCode: plan.carrierProductCode, Sim: isEsim ? '' : sim, ZipCode: zip, Language: language, QpayProductCode: plan.productCode, ProductName: plan.name, PlanAmount: base, IsEsim: isEsim, PortInfo: portInfo };
      const group = inAcct ? 'TracfoneByVZ Add a Line' : 'TracfoneByVZ Activation'; // invoice item name (legacy)
      onAdd({ cat: 'activation', group, title: plan.name, sub: 'Plan', price: carrierTotal, asField: true, icon: Icon.plan,
        meta: { carrier: carrierObj, plan, noTax: true, noCarrierFee: true, tracfone: { request } } });
      onAdd({ cat: 'activation', group, title: isEsim ? 'eSIM' : sim, sub: 'SIM', info: true, icon: Icon.sim });
      onAdd({ cat: 'activation', group, title: imei + (isByop ? ' · BYOP' : ''), sub: 'IMEI', info: true });
      if (isPort) onAdd({ cat: 'activation', group, title: portFmt, sub: 'Port-In · ZIP ' + zip, info: true });
      else onAdd({ cat: 'activation', group, title: TF_T.newNumber, sub: 'ZIP ' + zip, info: true });
      if (unit) { onAdd({ cat: 'device', title: unit.skuDesc, sub: 'SN: ' + unit.serialNumber, price: unit.cost, icon: Icon.phone }); if (inv && inv.assignUnit) inv.assignUnit(unit.skuCode, unit.serialNumber, 'ACT Tracfone'); }
      onDone();
    });
  };

  // ── Scenario preset (Tweaks): resets the flow to DEVICE with the scenario's options and entry ──
  const applyScenario = (id) => {
    const sc = TF_SCENARIOS.find(x => x[0] === id); if (!sc) return;
    const { port: wantPort, ...opts } = sc[2];
    setScenario(id); setTwBase({ ...TF_TW_DEFAULTS, ...opts });
    timers.current.forEach(clearTimeout); timers.current = []; setBusy(null); setToast(null);
    resetDevice(); setUnit(null); setImeiTouched(false); setZip(''); setSim(''); setLanguage(0); setNumberType(wantPort ? 'port' : 'new'); setPort(emptyPort);
    setSTouch({}); setSSubmit(false); setSelId(null); setEstimate(null); setDetails(null);
    setAcct({ email: '', pin: '', pin2: '', first: '', last: '', phone: '', street: '', zip: '', city: '', state: '' }); setATouch({}); setASubmit(false);
    setExternalId(null); setTerms(false); setStep('intake');
    if (sc[3] === 'stock') {
      setIdType('imei'); setImei('');
      const sku = inv && inv.skus && inv.skus.find(x => x.serialized && x.onHand > 0 && (x.cat === 'phones' || x.cat === 'devices'));
      const u = sku && inv.availableUnits(sku.id)[0];
      if (u) later(0, () => onLookup('', { skuId: sku.id, name: sku.name, serial: u.serial }));
    } else { setIdType('esn'); setImei(TF_MOCK.imei); }
  };

  // ── UI helpers ──
  const Err = ({ show, msg }) => (show && msg ? <GenErr>{msg}</GenErr> : null);
  const Lbl = ({ htmlFor, children }) => <FieldLabel htmlFor={htmlFor}>{children}</FieldLabel>;
  const pill = (txt) => <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-1.5 py-0.5 leading-none">{txt}</span>;
  const esimPill = isEsim && pill('eSIM');
  const simChip = (
    <div className="anim-in"><Lbl>{TF_T.sim}</Lbl>
      <div className="flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl px-3 py-2.5">{pill('eSIM')}<span className="text-[12px] text-text-2">No physical SIM required.</span></div>
    </div>
  );
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
  const showS = (k) => sSubmit || sTouch[k];
  const showA = (k) => aSubmit || aTouch[k];
  const pField = (k, label, opts = {}) => (
    <div>
      <Lbl htmlFor={'tf-p-' + k}>{label}*</Lbl>
      <FieldInput id={'tf-p-' + k} mono={opts.num || opts.mono} inputMode={opts.num ? 'numeric' : undefined} maxLength={opts.max} autoComplete="off" placeholder={opts.ph}
        value={k === 'phoneNumber' ? portFmt : port[k]} aria-invalid={!!(showS(k) && portErrs[k])}
        onChange={e => setPort(p => ({ ...p, [k]: k === 'phoneNumber' ? digits(e.target.value, 10) : opts.num ? digits(e.target.value, opts.max || 20) : e.target.value.slice(0, opts.max || 60) }))}
        onBlur={() => setSTouch(t => ({ ...t, [k]: true }))} />
      <Err show={showS(k)} msg={portErrs[k]} />
    </div>
  );
  const aField = (k, label, opts = {}) => (
    <div className={opts.span ? 'col-span-2' : ''}>
      <Lbl htmlFor={'tf-a-' + k}>{label}{opts.req ? '*' : ''}</Lbl>
      <FieldInput id={'tf-a-' + k} mono={opts.num} type={opts.type} inputMode={opts.num ? 'numeric' : undefined} maxLength={opts.max} autoComplete="off" placeholder={opts.ph}
        value={acct[k]} aria-invalid={!!(opts.req && showA(k) && aErrs[k])}
        onChange={e => setAcct(a => ({ ...a, [k]: opts.num ? digits(e.target.value, opts.max) : e.target.value }))} onBlur={() => setATouch(t => ({ ...t, [k]: true }))} />
      {opts.req && <Err show={showA(k)} msg={aErrs[k]} />}
    </div>
  );
  const pinField = (k, label) => (
    <div>
      <Lbl htmlFor={'tf-a-' + k}>{label}*</Lbl>
      <div className="relative">
        <FieldInput id={'tf-a-' + k} mono type={showPin ? 'text' : 'password'} inputMode="numeric" maxLength={4} autoComplete="off" className="pr-11"
          value={acct[k]} aria-invalid={!!(showA(k) && aErrs[k])} onPaste={e => e.preventDefault()} onCopy={e => e.preventDefault()}
          onChange={e => setAcct(a => ({ ...a, [k]: digits(e.target.value, 4) }))} onBlur={() => setATouch(t => ({ ...t, [k]: true }))} />
        <button type="button" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'} aria-pressed={showPin}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2"><i className={'pi ' + (showPin ? 'pi-eye-slash' : 'pi-eye') + ' text-[14px]'} aria-hidden="true"></i></button>
      </div>
      <Err show={showA(k)} msg={aErrs[k]} />
    </div>
  );
  const stateOpts = TF_STATES.map(([n, a]) => ({ value: a, label: n }));
  const portBanner = isPort && ['plan', 'account', 'review'].includes(step) && <div className="mb-4"><TFMsg severity="info">{TF_T.portBanner}</TFMsg></div>;

  return (
    <div>
      <FlowHead onBack={onHome || (inAcct ? onExit : onCancel)} title={inAcct ? (account.head ? account.head.title : 'Add a Device') : TF_T.title} sub={inAcct ? (account.head ? account.head.sub : 'Smartphone') : TF_T.sub} step={stepN} steps={steps} carrierId="tracfone" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {/* 02 DEVICE */}
        {step === 'intake' && (
          <div className="anim-in">
            <div className="grid gap-5 items-stretch" style={TF_GRID2}>
              <FlowSection num={1} title={idType === 'esn' ? 'Device ESN' : 'Device IMEI'} sub={idType === 'esn' ? 'Scan, type, or pick from stock' : 'Scan, type, or pick from stock · dial *#06#'}>
                {DS.VTabs && <div className="mb-3">{React.createElement(DS.VTabs, { key: idType, value: idType, onUpdateValue: v => { if (v !== idType) { setIdType(v); setImei(''); setUnit(null); resetDevice(); setImeiTouched(false); } } },
                  React.createElement(DS.VTabList, null, React.createElement(DS.VTab, { value: 'imei' }, 'IMEI'), React.createElement(DS.VTab, { value: 'esn' }, 'ESN')))}</div>}
                {idType === 'imei'
                  ? <window.SerialField key="imei" kind="device" carrierId="tracfone" value={imei} unit={unit ? { serial: unit.serialNumber, name: unit.skuDesc } : null} maxLength={18}
                      label="IMEI (From inventory)" placeholder="Search by IMEI, SKU, or device name" onChange={onLookup} />
                  : <div>
                      <Lbl htmlFor="tf-esn-in">IMEI / ESN</Lbl>
                      <FieldInput id="tf-esn-in" mono inputMode="numeric" maxLength={18} autoComplete="off" placeholder="15–18 digits" value={imei}
                        aria-invalid={!!(imeiTouched && !imeiOk)} onChange={e => onLookup(digits(e.target.value, 18))} onBlur={() => setImeiTouched(true)} />
                      <Err show={imeiTouched && !imeiOk} msg={imei ? 'Must be 14–18 digits' : 'IMEI / ESN is required'} />
                    </div>}
                {!unit && <FieldHint>{idType === 'esn' ? TF_T.checkHint : 'Matches show SKU + serial number.'}</FieldHint>}
                {devErr && <div className="mt-3"><TFMsg severity="error">{devErr}</TFMsg></div>}
                {unit && !devErr && (
                  <div className="mt-3"><TFMsg severity="success" title={unit.skuDesc}>{TF_T.fromInventory} · SN {unit.serialNumber} · {TF_T.cost} {tfMoney(unit.cost)}</TFMsg></div>
                )}
              </FlowSection>

              <FlowSection num={2} title={<span className="inline-flex items-center gap-2">SIM Type &amp; Network{esimPill}</span>} sub="Physical SIM or eSIM. BYOP devices are checked on Verizon.">
                {isByop ? (
                  <div className="flex flex-col gap-3 anim-in">
                    <TFMsg severity="info">BYOP: We need a bit more info to verify your device.</TFMsg>
                    <div>
                      <Lbl htmlFor="tf-byzip">{TF_T.byopZip}</Lbl>
                      <div className="flex items-start gap-2.5">
                        <div className="flex-1">
                          <FieldInput id="tf-byzip" mono inputMode="numeric" maxLength={5} autoComplete="off" value={byZip} aria-invalid={!!(iTouch.zip && byZipErr)}
                            onChange={e => { setByZip(digits(e.target.value, 5)); setElig(null); setBySim(''); }}
                            onKeyDown={e => { if (e.key === 'Enter') checkElig(); }} onBlur={() => setITouch(t => ({ ...t, zip: true }))} />
                          <Err show={iTouch.zip} msg={byZipErr} />
                        </div>
                        {elig !== 'ok' && (
                          <BtnGhost disabled={byZip.length !== 5 || elig === 'checking'} onClick={checkElig} className="border border-border-soft whitespace-nowrap">
                            {elig === 'checking' && <span className="w-3.5 h-3.5 rounded-full border-2 border-text-3 border-t-transparent animate-spin" aria-hidden="true"></span>}
                            {TF_T.checkElig}
                          </BtnGhost>
                        )}
                      </div>
                    </div>
                    {elig === 'ok' && <TFMsg severity="success">{tw.simType === 'esim' ? TF_T.esimOk : TF_T.psimOk}</TFMsg>}
                    {elig === 'fail' && <TFMsg severity="error">{TF_T.notEligible}</TFMsg>}
                    {elig === 'ok' && tw.simType !== 'esim' && (
                      <div className="anim-in">
                        <Lbl htmlFor="tf-bysim">{TF_T.sim}*</Lbl>
                        <FieldInput id="tf-bysim" mono maxLength={22} autoComplete="off" placeholder="8901 4800 •••• •••• •••" value={bySim} aria-invalid={!!(iTouch.sim && bySimErr)}
                          onChange={e => setBySim(e.target.value.replace(/\s/g, '').slice(0, 22))} onBlur={() => setITouch(t => ({ ...t, sim: true }))} />
                        <Err show={iTouch.sim} msg={bySimErr} />
                      </div>
                    )}
                  </div>
                ) : deviceType === 'New' && !devErr ? (
                  <TFMsg severity="success" title={isEsim ? 'eSIM' : 'Physical SIM'}>Tracfone device · checked</TFMsg>
                ) : (
                  <TFMsg severity="info" title="Device check pending">{TF_T.checkHint}</TFMsg>
                )}
              </FlowSection>
            </div>
            <FlowFooter>
              {backBtn(inAcct ? onExit : onChangeCarrier)}
              <div className="flex-1" />
              <BtnPrimary disabled={!intakeValid || elig === 'checking'} onClick={intakeContinue}>{tr.continue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 03 SETUP (branded phones only) */}
        {step === 'setup' && (
          <div className="anim-in">
            <div className="grid gap-5 items-stretch" style={TF_GRID2}>
              <FlowSection num={1} title={<span className="inline-flex items-center gap-2">Device Setup{esimPill}</span>} sub="Confirm the device and service ZIP.">
                <div className="grid grid-cols-1 gap-y-3">
                  <div>
                    <Lbl htmlFor="tf-esn">{TF_T.esn}*</Lbl>
                    <FieldInput id="tf-esn" mono readOnly value={imei} className="bg-surface-2 text-text-2" />
                  </div>
                  <div>
                    <Lbl htmlFor="tf-zip">{TF_T.zip}*</Lbl>
                    <FieldInput id="tf-zip" mono inputMode="numeric" maxLength={5} autoComplete="off" value={zip} aria-invalid={!!(showS('zip') && zipErr)}
                      onChange={e => setZip(digits(e.target.value, 5))} onBlur={() => setSTouch(t => ({ ...t, zip: true }))} />
                    <Err show={showS('zip')} msg={zipErr} />
                  </div>
                  {inAcct && isEsim ? simChip : !isEsim && (
                    <div>
                      <Lbl htmlFor="tf-sim">{TF_T.sim}*</Lbl>
                      <FieldInput id="tf-sim" mono maxLength={20} autoComplete="off" value={sim} aria-invalid={!!(showS('sim') && simErr)}
                        onChange={e => setSim(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20))} onBlur={() => setSTouch(t => ({ ...t, sim: true }))} />
                      <Err show={showS('sim')} msg={simErr} />
                    </div>
                  )}
                </div>
              </FlowSection>
              {portOn && (
                <FlowSection num={2} title="Number Source" sub="New line or porting an existing number.">
                  <Seg value={numberType} onChange={setNumberType} options={[{ value: 'new', label: TF_T.newNumber }, { value: 'port', label: TF_T.portIn }]} />
                </FlowSection>
              )}
              {isPort && (<>
                {/* Port-In cards — same split and titles as Simple Mobile / the reference Tracfone:
                    Current Number & Carrier · Account Credentials · Account Holder · Billing Address. Field labels stay legacy. */}
                <FlowSection num={3} className="anim-in" title="Current Number & Carrier" sub="The number being ported in and who it's coming from.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {pField('phoneNumber', TF_T.phone, { num: true, max: 14, ph: '(305) 555-0198' })}
                    <div>
                      <Lbl>{TF_T.carrier}*</Lbl>
                      <GenSelect value={port.carrier} placeholder="Select" onBlur={() => setSTouch(t => ({ ...t, carrier: true }))}
                        onChange={e => setPort(p => ({ ...p, carrier: e.target.value, otherCarrier: '' }))}
                        options={[...TF_PORT_CARRIERS, 'OTHER'].map(c => ({ value: c, label: c }))} />
                      <Err show={showS('carrier')} msg={portErrs.carrier} />
                    </div>
                    {port.carrier === 'OTHER' && pField('otherCarrier', TF_T.otherCarrier, { ph: 'Carrier name' })}
                  </div>
                </FlowSection>
                <FlowSection num={4} className="anim-in" title="Account Credentials" sub="Required by the losing carrier to release the number.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {pField('accountNumber', TF_T.account, { mono: true, ph: '12345678' })}
                    {pField('transferPin', TF_T.transferPin, { mono: true, max: 10, ph: '••••••' })}
                  </div>
                </FlowSection>
                <FlowSection num={5} className="anim-in" title="Account Holder" sub="Name as shown on the current carrier.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {pField('firstName', TF_T.first, { ph: 'Maria' })}
                    {pField('lastName', TF_T.last, { ph: 'Garcia' })}
                  </div>
                </FlowSection>
                <FlowSection num={6} className="anim-in" title="Billing Address" sub="Service address on file with the current carrier.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {/* Address suggests verified addresses (Smarty, simulated) — picking one fills City, State and Zip. Same as Simple Mobile. */}
                    <div onBlur={() => setSTouch(t => ({ ...t, address: true }))}>
                      <Lbl>{TF_T.address}*</Lbl>
                      <SmAddressInput id="tf-p-address" placeholder="6500 Emerald St" value={port.address} onChange={v => setPort(p => ({ ...p, address: v }))}
                        onPick={x => { setPort(p => ({ ...p, address: x.street, city: x.city, state: x.state, zipCode: x.zip })); setSTouch(t => ({ ...t, address: true, city: true, state: true, zipCode: true })); }} />
                      <Err show={showS('address')} msg={portErrs.address} />
                    </div>
                    {pField('city', TF_T.city, { ph: 'Miami' })}
                    <div className="grid grid-cols-2 gap-x-2.5">
                      <div>
                        <Lbl>{TF_T.state}*</Lbl>
                        <GenSelect value={port.state} placeholder="Select" onBlur={() => setSTouch(t => ({ ...t, state: true }))} onChange={e => setPort(p => ({ ...p, state: e.target.value }))} options={stateOpts} />
                        <Err show={showS('state')} msg={portErrs.state} />
                      </div>
                      {pField('zipCode', TF_T.zip, { num: true, max: 5, ph: '33135' })}
                    </div>
                  </div>
                </FlowSection>
              </>)}
            </div>
            {/* Language preference (sent as Language 0 EN / 1 ES) — branded phones only; BYOP never reaches SETUP (always English).
                Hidden in Add a Device: Language 0 is sent (legacy). */}
            {!inAcct && <div className="mt-5 flex items-center justify-between gap-3 flex-wrap bg-surface-2 border border-border-soft rounded-xl px-4 py-3">
              <div className="min-w-0">
                <span className="block text-[13px] font-semibold text-text-1">Customer Account Language</span>
                <span className="block text-[11.5px] text-text-2 mt-0.5">Saved on the customer's Tracfone account. Does not change the screen language.</span>
              </div>
              <div className="w-[160px] flex-shrink-0">
                {DS.VSelect ? React.createElement(DS.VSelect, { options: [{ value: 0, label: 'English' }, { value: 1, label: 'Spanish' }], modelValue: language, onChange: (v) => setLanguage(v ?? 0), fluid: true, ariaLabel: 'Customer account language' })
                  : <GenSelect value={language} onChange={e => setLanguage(Number(e.target.value))} options={[{ value: 0, label: 'English' }, { value: 1, label: 'Spanish' }]} />}
              </div>
            </div>}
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
              <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{TF_T.planTitle}</h3>{esimPill}
            </div>
            <div className="text-[12px] text-text-2 mb-4">{TF_T.planSub}</div>
            {prodState === 'loading' && <div role="status" className="text-[12.5px] text-text-2 py-6 inline-flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-border-strong border-t-transparent animate-spin" aria-hidden="true"></span>{TF_T.loadingPlans}</div>}
            {prodState === 'empty' && (DS.VEmptyState
              ? <div role="status">{React.createElement(DS.VEmptyState, { icon: <span className="w-12 h-12 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.plan}</span>, title: TF_T.noProducts })}</div>
              : <div className="text-[13px] text-text-2 py-6">{TF_T.noProducts}</div>)}
            {prodState === 'error' && (
              // Same as the other carriers' plan-list error (one design-system error VMessage with the legacy inline text),
              // with the legacy Retry inline in the message — as GenMobile's device-check "Try again".
              <div className="anim-in">
                <TFMsg severity="error">
                  <span>{TF_T.plansInline('Request failed with status code 500')}</span>
                  <button type="button" onClick={loadProducts} className="ml-1.5 font-semibold text-qp-red hover:underline focus-visible:underline">Retry</button>
                </TFMsg>
              </div>
            )}
            {prodState === 'ok' && (
              <div className="grid gap-3 items-stretch" style={TF_GRID3}>
                {products.map(p => <TFPlanCard key={p.id} p={p} badgeRow={products.some(tfBadge)} selected={selId === p.id} onSelect={() => pickPlan(p)} onDetails={() => setDetails(p)} />)}
              </div>
            )}
            {inAcct && estErr && <div className="mt-5 anim-in"><TFMsg severity="error" title={estErr}>Select the plan again to retry the price check.</TFMsg></div>}
            {breakdown && <div className="mt-5 anim-in">{breakdown}</div>}
            <FlowFooter>
              {backBtn(planBack)}
              <div className="flex-1" />
              <BtnPrimary disabled={!plan || prodState !== 'ok' || (inAcct && (!estimate || !!estErr || !!busy))} onClick={() => (inAcct ? (setTerms(false), setStep('review')) : setStep('account'))}>{tr.continue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 05 ACCOUNT */}
        {step === 'account' && (
          <div className="anim-in">
            {portBanner}
            <div className="mb-4"><TFMsg severity="info">{TF_T.pinBanner}</TFMsg></div>
            {/* Grouped like the reference Tracfone: Customer Name · Contact Details · Account Security · Account Address.
                Legacy rules kept: Email, PIN, Confirm PIN, Zip Code required; name, phone and the rest of the address optional. */}
            <div className="grid gap-5 items-stretch" style={TF_GRID2}>
              <FlowSection num={1} title={<span className="inline-flex items-center gap-2">Customer Name{esimPill}</span>} sub="Name of the account holder. Optional.">
                <div className="grid grid-cols-1 gap-y-3">
                  {aField('first', TF_T.first, { ph: 'Maria' })}
                  {aField('last', TF_T.last, { ph: 'Lopez' })}
                </div>
              </FlowSection>
              <FlowSection num={2} title="Contact Details" sub="Used for receipts and account notices. Phone is optional.">
                <div className="grid grid-cols-1 gap-y-3">
                  {aField('email', TF_T.email, { type: 'email', req: true, ph: 'name@example.com' })}
                  {aField('phone', TF_T.phone, { num: true, max: 15, ph: '3055550198' })}
                </div>
              </FlowSection>
              <FlowSection num={3} title="Account Security" sub="4-digit PIN to secure the account.">
                <div className="grid grid-cols-1 gap-y-3">
                  {pinField('pin', TF_T.pin)}
                  {pinField('pin2', TF_T.pinConfirm)}
                </div>
              </FlowSection>
              <FlowSection num={4} title="Account Address" sub="Service address used for the account. Only Zip Code is required.">
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
                  {/* Street suggests verified addresses (Smarty, simulated) — picking one fills City, State and Zip Code. */}
                  <div className="col-span-2">
                    <Lbl>{TF_T.street}</Lbl>
                    <SmAddressInput id="tf-a-street" placeholder="6500 Emerald St" value={acct.street} onChange={v => setAcct(a => ({ ...a, street: v }))}
                      onPick={x => setAcct(a => ({ ...a, street: x.street, city: x.city, state: x.state, zip: x.zip }))} />
                  </div>
                  {aField('city', TF_T.city, { span: true, ph: 'Miami' })}
                  <div>
                    <Lbl>{TF_T.state}</Lbl>
                    <GenSelect value={acct.state} placeholder="Select" onChange={e => setAcct(a => ({ ...a, state: e.target.value }))} options={stateOpts} />
                  </div>
                  {aField('zip', TF_T.zipCode, { num: true, max: 5, req: true, ph: '33135' })}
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
        {step === 'review' && plan && (
          <div className="anim-in">
            {portBanner}
            <div className="grid gap-3 mb-5" style={TF_GRID2}>
              <GAReviewCard label="Carrier"><CarrierLogo id="tracfone" size={28} radius={6} /></GAReviewCard>
              <GAReviewCard label="Rate Plan" onOpen={() => setDetails(plan)} sub={['Data ' + (plan.data || '-'), tfMoney(base)].join(' · ')}>{plan.name}</GAReviewCard>
              <GAReviewCard label="Device" sub={[(unit ? 'Serial / IMEI ' : 'IMEI ') + imei, 'SIM ' + (isEsim ? 'eSIM' : (sim || '-')), 'Zip ' + zip].join(' · ')}
                sub2={unit ? TF_T.fromInventory + ' · ' + TF_T.cost + ' ' + tfMoney(unit.cost) : null}>
                <span className="inline-flex items-center gap-2">{unit ? unit.skuDesc : isByop ? TF_T.byod : 'Tracfone device'}{esimPill}</span>
              </GAReviewCard>
              <GAReviewCard label={isPort ? 'Port Information' : 'Phone Number'}
                sub={isPort ? 'Account ' + port.accountNumber + ' · ' + (port.carrier === 'OTHER' ? port.otherCarrier : port.carrier) : null} mono={isPort}>
                {isPort ? portFmt : TF_T.newNumber}
              </GAReviewCard>
            </div>
            <div className="flex flex-col gap-3">
              {breakdown}
              <Disclosure review terms="" acked={terms} onAck={setTerms} label={inAcct ? TFAL_ATTEST : TF_T.consent} />
            </div>
            <FlowFooter>
              {backBtn(() => go(inAcct ? 'plan' : 'account'))}
              <div className="flex-1" />
              <BtnPrimary disabled={inAcct ? !canAddAcct : (!externalId || !terms || !!busy)} onClick={addToCart}>{tr.addToCart || 'Add to cart'} · {tfMoney(grandTotal)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {/* Plan details — the shared PlanDetailsDrawer (same as every carrier), "specsMin" = only the API fields:
          price + term, name, What's included (fullDescription), Plan Rate, Plan code, Data, Talk, Text. */}
      {details && (
        <window.PlanDetailsDrawer carrier={carrierObj} isSelected={selId === details.id}
          plan={{ id: details.id, name: details.name, price: Number(details.amount) || 0, perLabel: tfTerm(details).replace(/^ \/ /, '/ ') || ' ', specsMin: true,
            code: details.productCode, data: details.data || '-', talk: details.talk || '-', text: details.text || '-',
            popular: tfBadge(details) === 'MOST POPULAR', bestValue: false,
            perks: Array.isArray(details.fullDescription) ? details.fullDescription : (details.fullDescription ? [details.fullDescription] : []) }}
          onClose={() => setDetails(null)}
          onSelect={() => { if (step === 'plan' && selId !== details.id) pickPlan(details); setDetails(null); }} />
      )}
      <GenBusy msg={busy} />
      <GenToast toast={toast} onClose={() => setToast(null)} closeLabel="Dismiss notification" />
      {showTweaksBtn && <TFTweaks tw={twBase} setTw={setTw} inAcct={inAcct} onReset={() => { setScenario(''); setTwBase({ ...TF_TW_DEFAULTS }); }} />}
    </div>
  );
}

// Tweaks — one section of the shared Tweaks panel (same as every carrier). Test IMEIs listed on top.
// Tweaks — kept to what's needed: one test IMEI per case (typed on the ESN tab) + the Port-In feature flag.
function TFTweaks({ tw, setTw, onReset, inAcct }) {
  const list = TF_TEST.filter(([, g]) => !(inAcct && g === 'Account'));
  return (
    <TwSection title={inAcct ? 'Tracfone · Add a Device · Smartphone' : 'Tracfone · New Activation'} onReset={onReset}>
      <div className="text-[11px] text-text-2 leading-snug">Pick a phone from stock, or type a 15-digit IMEI on the ESN tab — its last 4 digits pick the case. Any other IMEI = normal flow.</div>
      <div className="mt-2 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test IMEIs">
        {list.map(([e, g, l]) => <div key={e} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="font-semibold text-text-1 font-mono">…{e}</span><span className="text-text-2 text-right">{l}</span></div>)}
      </div>
      {!inAcct && <GenTwToggle title="TracfoneByVzActivationPortInIsEnabled" hint="Off hides the New Number / Port-In switch." on={tw.portFlag !== false} onClick={() => setTw('portFlag', tw.portFlag === false)} />}
    </TwSection>
  );
}

Object.assign(window, { TracfoneActivation, TFTweaks, TFMsg });
