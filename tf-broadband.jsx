// Tracfone (TracFone by Verizon) — Broadband (Home Internet Activation). Spec: TRACFONE-BROADBAND-FINAL-SPEC.md (§1–§13).
// Hub tile "Broadband" (flag TracfoneByVzInternetIsEnabled). Steps: CARRIER · ADDRESS · DEVICE · PLAN · ACCOUNT · REVIEW.
// Built from the Tracfone Activation / Account Lookup pieces: FlowHead, FlowSection, FieldInput, SerialField (inventory),
// PlanCardDetailed + PlanDetailsDrawer, Disclosure, TFMsg, GenBusy / GenToast and the right-side drawer.
// No separate right panel (§9 new design): the price summary sits in the step (Plan once priced + Review), as in Activation. New design (✅): P1 price check fails → blocked · P2 "Account already
// created…" · P5 Add to cart (device + activation) · P6 not-covered device out of the order · P11 Customer Account Language.
// Outcomes: test ZIP codes (TFBB_TEST) or the Tweaks panel.

const TFBB_TW_DEFAULTS = {
  addr: 'exact',        // exact · units · several · none · down
  coverage: 'ok',       // ok · no · error
  device: 'ok',         // ok · notFound · notNew · notVerizon · notInternet · noSim · error
  devCoverage: 'ok',    // ok · no · error
  plans: 'one',         // one · two · empty · error
  estimate: 'ok',       // ok · fees · fail
  account: 'ok',        // ok · noBan · fail
  validation: 'ok',     // ok · noExt · fail
  cart: 'ok',           // ok · fail
  stepLoad: 'ok',       // ok · fail (§3 step failed to load)
};
// Test ZIP codes (Service Address) — pick the case without the Tweaks panel. Any other 5-digit ZIP = normal flow (1 plan).
const TFBB_TEST = [
  ['33102', '2+ plans', { plans: 'two' }],
  ['33103', 'Address has units', { addr: 'units' }],
  ['33104', 'Several matching addresses', { addr: 'several' }],
  ['33105', 'No matching addresses', { addr: 'none' }],
  ['33106', 'Not covered → notify me', { coverage: 'no' }],
  ['33107', 'Device not New', { device: 'notNew' }],
  ['33108', 'Device not covered at ZIP', { devCoverage: 'no' }],
  ['33110', 'No plans', { plans: 'empty' }],
  ['33109', 'Price check fails', { estimate: 'fail' }],
  ['33111', 'Create customer fails', { account: 'fail' }],
  ['33112', 'Final check fails', { validation: 'fail' }],
  ['33114', 'Step fails to load (Reload)', { stepLoad: 'fail' }],
];
const tfbbByZip = (z) => { const t = TFBB_TEST.find(x => x[0] === z); return t ? t[2] : {}; };
const TFBB_STATE_CODES = TF_STATES.map(([, a]) => a);
const TFBB_PLANS = [
  { id: 52001, name: 'Tracfone 5G Home Internet', carrierProductCode: 'TFHINT5G0050', productCode: '205301', price: 50, serviceDays: 30, data: 'Unlimited',
    abbreviatedDescription: ['Unlimited home internet data', 'No annual contract'], fullDescription: ['Unlimited 5G Home Internet data', 'Speeds vary by location', 'No annual contract'] },
  { id: 52002, name: 'Tracfone 4G Home Internet 300GB', carrierProductCode: 'TFHINT4G0040', productCode: '205302', price: 40, serviceDays: 30, data: '300GB',
    abbreviatedDescription: ['300GB of home internet data'], fullDescription: ['300GB of 4G LTE Home Internet data', 'No annual contract'] },
];
const tfbbTerm = (p) => (!p.serviceDays || p.serviceDays === 30 ? '/ mo' : '/ ' + p.serviceDays + ' days');
const tfbbData = (p) => p.data || ((p.name.match(/(\d+\s?GB)/i) || [])[1]) || '-'; // same value on the card and on Review (🔧)
const tfbbNet = (p) => (/5G/i.test(p.name + p.carrierProductCode) ? '5G' : /4G/i.test(p.name + p.carrierProductCode) ? '4G' : '');

// account (from Account Lookup → Add a Device → Internet, spec §16): { ban, phone, holder } of the looked-up account.
// Then: 4 steps (no Account Setup), account shown on top, no language toggle, the header back / Back on ① → onExit.
function TracfoneBroadband({ tr, showTweaksBtn, onCancel, onChangeCarrier, onAdd, onDone, onReload, account, onExit, onHome }) {
  const inAcct = !!account;
  const DS = window.QpayDesignSystem_d083ea || {};
  const carrierObj = CARRIERS.find(c => c.id === 'tracfone');
  const inv = typeof useInventory === 'function' ? useInventory() : null;
  const [twBase, setTwBaseState] = React.useState({ ...TFBB_TW_DEFAULTS });
  const twRef = React.useRef(twBase);
  const setTwBase = (v) => { twRef.current = v; setTwBaseState(v); };
  const setTw = (k, v) => setTwBase({ ...twRef.current, [k]: v });
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const [busy, setBusy] = React.useState(null);
  const wait = (msg, ms, fn) => { setBusy(msg); later(ms, () => { setBusy(null); fn(); }); };
  const [toast, setToast] = React.useState(null);
  const bad = (summary) => { setToast({ id: Date.now(), severity: 'danger', summary }); later(6000, () => setToast(null)); };
  const digits = (v, n) => String(v || '').replace(/\D/g, '').slice(0, n);

  const [step, setStep] = React.useState('address'); // address · device · plan · account · review
  // ① SERVICE ADDRESS
  const [addr, setAddr] = React.useState({ street: '', city: '', state: '', zip: '' });
  const [aTouch, setATouch] = React.useState({});
  const [splitHint, setSplitHint] = React.useState(false);
  const [noMatch, setNoMatch] = React.useState(false);
  const [svc, setSvc] = React.useState(null);           // qualified address { line, zip, unit, ids }
  const [notAvail, setNotAvail] = React.useState(false);
  const [notified, setNotified] = React.useState(null); // email saved for "notify me"
  const [popup, setPopup] = React.useState(null);       // { matches, pick, units, unit, notify }
  const tw = { ...twBase, ...tfbbByZip(svc ? svc.zip : addr.zip) };
  // ② DEVICE
  const [unit, setUnit] = React.useState(null);         // { skuCode, desc, serial, cost }
  const [sim, setSim] = React.useState('');
  const [devErr, setDevErr] = React.useState('');
  const [devOk, setDevOk] = React.useState(false);      // device check passed
  const [devCov, setDevCov] = React.useState(null);     // null · 'ok' · 'no'
  const [language, setLanguage] = React.useState(0);      // Add a Device: always 0 (English), as legacy
  // ③ PLAN
  const [plans, setPlans] = React.useState(null);       // null = loading
  const [plan, setPlan] = React.useState(null);
  const [est, setEst] = React.useState(null);           // { base, fees:[{d,a}], discount, total }
  const [estErr, setEstErr] = React.useState('');
  const [details, setDetails] = React.useState(null);
  // ④ ACCOUNT
  const emptyAcct = { email: '', pin: '', pin2: '', first: '', last: '', phone: '', street: '', city: '', state: '', zip: '' };
  const [acct, setAcct] = React.useState(emptyAcct);
  const [useSvc, setUseSvc] = React.useState(true);
  const [acTouch, setAcTouch] = React.useState({});
  const [acSubmit, setAcSubmit] = React.useState(false);
  const [showPin, setShowPin] = React.useState(false);
  const [created, setCreated] = React.useState(null);  // { ban, snap } after create customer (P2)
  // ⑤ REVIEW
  const [terms, setTerms] = React.useState(false);

  // ── ① SERVICE ADDRESS ──
  const stateOk = TFBB_STATE_CODES.includes(addr.state);
  const addrErr = { street: !addr.street.trim() ? TF_T.fieldReq : '', city: !addr.city.trim() ? TF_T.fieldReq : '',
    state: !addr.state ? TF_T.fieldReq : !stateOk ? 'Enter a valid 2-letter state code.' : '', zip: addr.zip.length !== 5 ? TF_T.zip5 : '' };
  const addrValid = !Object.values(addrErr).some(Boolean);
  // §4.6 — any change to the address clears the result, plan, price and tick (the device stays).
  const clearResult = () => { setSvc(null); setNotAvail(false); setNotified(null); setDevCov(null); setPlans(null); setPlan(null); setEst(null); setEstErr(''); setTerms(false); };
  // Auto check (no button): only the dealer's own typing / paste (setA) starts it — 1 s after the last change.
  // App writes (pasted-address split, matched address + unit after Confirm) go through setAddr and never start it.
  const runRef = React.useRef(0);           // bumped on every dealer edit → an answer for older values is ignored
  const lastKey = React.useRef('');         // the four values of the last check → same values don't run again
  const [typedTick, setTypedTick] = React.useState(0);
  const setA = (k, v) => { setAddr(a => ({ ...a, [k]: v })); clearResult(); setNoMatch(false); if (k === 'street') setSplitHint(false);
    runRef.current++; setABusy(null); setTypedTick(t => t + 1); };
  // Address checks have their own loader (box 2 "Checking…" · spinner on the popup button) — never the full-page GenBusy.
  // An answer (or its loader end) for values the dealer has since changed is ignored.
  const [aBusy, setABusy] = React.useState(null);  // null · 'lookup' · 'popup'
  const waitA = (kind, ms, fn) => { const my = runRef.current; setABusy(kind); later(ms, () => { if (my !== runRef.current) return; setABusy(null); fn(); }); };
  const addrKey = (a) => [a.street.trim().toUpperCase(), a.city.trim().toUpperCase(), a.state, a.zip].join('|');
  const splitPasted = (a) => { const m = a.street.match(/^(.+?),\s*([^,]+),\s*([A-Za-z]{2})\s+(\d{5})$/);
    return m ? { street: m[1].trim(), city: m[2].trim(), state: m[3].toUpperCase(), zip: m[4] } : null; };
  const fmtLine = (m, u) => m.streetNr + ' ' + m.streetName + (u ? ' ' + u.subUnitType + ' ' + u.subUnitNumber : '');
  const mockMatches = (a) => {
    const nr = (a.street.match(/^\s*(\d+)/) || [])[1] || '15459';
    const nm = a.street.replace(/^\s*\d+\s*/, '').toUpperCase() || 'SW 80TH ST';
    const city = a.city.toUpperCase(), st = a.state, zip = a.zip;
    const base = { id: 'A1', streetNr: nr, streetName: nm, city, stateOrProvince: st, postcode: zip };
    if (tw.addr === 'several') return [{ ...base, id: 'A1' }, { ...base, id: 'A2', streetName: nm.replace(/ST$/, 'TER') || nm + ' TER' }];
    return [base];
  };
  const mockUnits = (m) => (tw.addr === 'units' || (tw.addr === 'several' && m.id === 'A2'))
    ? [{ id: 'U1', subUnitType: 'UNIT', subUnitNumber: '1' }, { id: 'U2', subUnitType: 'UNIT', subUnitNumber: '2' }, { id: 'U3', subUnitType: 'UNIT', subUnitNumber: '' }] : [];
  const coverage = (m, u, contact) => { waitA(popup ? 'popup' : 'lookup', 800, () => {      // v1/internetqualification/eligibility
    if (tw.coverage === 'error') return bad('Error checking Fixed Wireless eligibility.');
    if (contact) { setPopup(null); setNotified({ email: contact.email, line: fmtLine(m, u) + ', ' + m.city + ', ' + m.stateOrProvince + ' ' + m.postcode }); return; }
    if (tw.coverage === 'no') { setNotAvail(true); setPopup({ matches: [m], pick: m.id, units: u ? [u] : [], unit: u ? u.id : '', notify: true, contact: { first: '', last: '', email: '' } }); return; }
    setPopup(null); setNotAvail(false);
    setAddr({ street: fmtLine(m, u), city: m.city, state: m.stateOrProvince, zip: m.postcode });
    setSvc({ line: fmtLine(m, u), street: fmtLine(m), unit: u ? u.subUnitType + ' ' + u.subUnitNumber : '', city: m.city, state: m.stateOrProvince, zip: m.postcode, addressId: m.id, subAddressId: u ? u.id : '', ref: 'ADDRREF-' + m.id });
  }); };
  const checkEligibility = () => {
    setATouch({ street: true, city: true, state: true, zip: true });
    // §4.2 — a whole address pasted into Street is split into City / State / ZIP.
    const pasted = splitPasted(addr);
    let a = addr;
    if (pasted) { a = pasted; setAddr(a); setSplitHint(true); }
    else if (!addrValid) return;
    clearResult(); setNoMatch(false);
    lastKey.current = addrKey(a);
    runRef.current++;
    waitA('lookup', 800, () => {                                            // v1/address/lookup (a field changed meanwhile → ignored; the new values get their own check)
      if (tw.addr === 'down') return bad("The address service isn't responding right now. Wait a moment and check the address again.");
      if (tw.addr === 'none') return setNoMatch(true);
      const ms = mockMatches(a);
      if (ms.length === 1) {                                                // exactly 1 exact match → no address popup
        const us = mockUnits(ms[0]);
        if (!us.length) return coverage(ms[0], null);
        return setPopup({ matches: ms, pick: ms[0].id, units: us, unit: '', notify: false });
      }
      setPopup({ matches: ms, pick: '', units: [], unit: '', notify: false });
    });
  };
  const checkRef = React.useRef(checkEligibility); checkRef.current = checkEligibility;
  const autoRef = React.useRef(null); autoRef.current = () => {
    if (step !== 'address' || popup) return;
    const a = splitPasted(addr) || addr;
    if (!splitPasted(addr) && !addrValid) return;                           // same conditions that enabled the old button
    if (addrKey(a) === lastKey.current) return;                             // same four values as the last check → don't run again
    checkRef.current();
  };
  React.useEffect(() => { if (!typedTick) return; const t = setTimeout(() => autoRef.current(), 1000); return () => clearTimeout(t); }, [typedTick]);
  const popPick = (id) => { const m = popup.matches.find(x => x.id === id); setNotAvail(false); setPopup(p => ({ ...p, pick: id, unit: '', units: [], notify: false }));
    waitA('popup', 500, () => setPopup(p => p && ({ ...p, units: mockUnits(m) }))); };                // v1/address/subaddress-lookup
  const popM = popup && popup.matches.find(x => x.id === popup.pick);
  const popU = popup && popup.units.find(x => x.id === popup.unit);
  const popReady = !!popM && (!popup.units.length || (!!popU && !!popU.subUnitNumber));
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const closePopup = () => { setPopup(null); setABusy(null); runRef.current++; clearResult(); };
  const popSpin = aBusy === 'popup' ? <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true"></span> : null;

  // ── ② DEVICE INTAKE ──
  const onDevice = (serial, row) => {
    setSim(''); setDevErr(''); setDevOk(false); setDevCov(null); setPlans(null); setPlan(null); setEst(null); setEstErr(''); // 🔧 old SIM cleared
    if (!row) { setUnit(null); return; }                                     // inventory only — no typed IMEI
    const sku = inv && inv.skus ? inv.skus.find(s => s.id === row.skuId) : null;
    const u = { skuCode: row.skuId, desc: row.name, serial: row.serial, cost: sku ? Number(sku.cost) || 0 : 0 };
    setUnit(u);
    wait('Validating', 700, () => {                                          // v1/device/details (HANDSET)
      const t = { ...twRef.current, ...tfbbByZip(svc ? svc.zip : '') };
      if (t.device === 'error') { setUnit(null); return bad('Error fetching device type. Please try again.'); }
      const err = t.device === 'notFound' ? 'This device is not carried by Tracfone. Broadband has no BYOP path — choose a branded device from inventory.'
        : t.device === 'notNew' ? 'Device status is Active. Only new devices can be activated.'
        : t.device === 'notVerizon' ? 'This device is not available on the Verizon network.'
        : t.device === 'notInternet' ? 'This device does not qualify for home internet.'
        : t.device === 'noSim' ? 'SIM is required for a home internet activation.' : '';
      if (err) { setDevErr(err); return; }
      const s = '8914800000' + u.serial.slice(-10);
      setSim(s); setDevOk(true);
      devCoverage(t);
    });
  };
  const devCoverage = (t, then) => wait('Validating', 700, () => {          // v1/device/coverage-check (IMEI + service ZIP + SIM)
    if (t.devCoverage === 'error') return bad('Error checking activation qualification.');
    if (t.devCoverage === 'no') { setDevCov('no'); setDevErr('This device does not qualify for activation at this ZIP code.'); return; } // P6: out of the order
    setDevCov('ok'); if (then) then();
  });
  const inPanel = unit && !devErr;                                           // device errors (incl. not covered, P6) → not in the order
  const deviceContinue = () => (devCov === 'ok' ? goPlans() : devCoverage({ ...twRef.current, ...tfbbByZip(svc.zip) }, goPlans));

  // ── ③ PLAN ──
  const goPlans = () => {
    setStep('plan');
    if (plans) return;                                                       // not reloaded when nothing changed
    wait('Loading eligible plans...', 900, () => {                           // v1/product/qualification
      if (tw.plans === 'error') { bad('Error loading eligible plans.'); return setPlans([]); }
      const ps = tw.plans === 'empty' ? [] : tw.plans === 'two' ? TFBB_PLANS : [TFBB_PLANS[0]];
      setPlans(ps);
      if (ps.length === 1) pickPlan(ps[0]);                                  // 1 plan → selected automatically
    });
  };
  const pickPlan = (p) => {
    setPlan(p); setEst(null); setEstErr('');
    try { console.info('[API] POST v1/payment/estimate', { PlanCode: p.carrierProductCode, ZipCode: svc && svc.zip, Language: language, ...(inAcct ? { BillingAccountNumber: account.ban } : {}) }); } catch (e) {}
    wait('Validating', 800, () => {                                          // v1/payment/estimate
      if (tw.estimate === 'fail') { bad('Order estimate failed.'); return setEstErr('Order estimate failed.'); } // P1: blocked, retry
      if (tw.estimate === 'fees') return setEst({ base: p.price, fees: [{ d: 'E911 Fee', a: 0.75 }, { d: 'Regulatory Recovery Fee', a: 1.2 }], discount: 5, total: Math.round((p.price + 1.95 - 5) * 100) / 100 });
      const fee = Math.round(p.price * 0.07 * 100) / 100;
      setEst({ base: p.price, fees: [{ d: 'Fee', a: fee }], discount: 0, total: Math.round((p.price + fee) * 100) / 100 });
    });
  };

  // ── ④ ACCOUNT ──
  React.useEffect(() => { if (useSvc && svc) setAcct(a => ({ ...a, street: svc.street, city: svc.city, state: svc.state, zip: svc.zip })); }, [useSvc, svc]);
  const pinRule = (v) => { const d = v.split('').map(Number);
    if (d.every((x, i) => i === 0 || x === d[i - 1] + 1) || d.every((x, i) => i === 0 || x === d[i - 1] - 1)) return TF_T.pinSeq;
    if (d.every(x => x === d[0])) return TF_T.pinSame; return null; };
  const acErr = {
    email: !acct.email.trim() ? TF_T.fieldReq : !emailOk(acct.email) ? TF_T.emailBad : null,
    pin: !acct.pin ? TF_T.pinReq : acct.pin.length !== 4 ? TF_T.pinLen : !/^\d+$/.test(acct.pin) ? TF_T.pinNum : pinRule(acct.pin),
    pin2: !acct.pin2 ? TF_T.pinConfReq : acct.pin2.length !== 4 ? TF_T.pinLen : acct.pin2 !== acct.pin ? TF_T.pinMatch : null,
    phone: acct.phone && acct.phone.length !== 10 ? 'Enter a 10-digit phone number.' : null,
    zip: acct.zip.length !== 5 ? TF_T.zip5 : null,
  };
  const acValid = Object.values(acErr).every(v => !v);
  const snapOf = (a) => [a.email, a.pin, a.street, a.city, a.state, a.zip].join('|');
  const acctEdited = created && snapOf(acct) !== created.snap;               // P2
  const letsReview = () => { setAcSubmit(true); if (acValid) setStep('review'); };

  // ── Totals (§9) — device cost + carrier price ──
  const carrier = plan && est ? est.total : 0; // P1: no priced amount → nothing counted
  const total = (inPanel ? unit.cost : 0) + (carrier || 0);
  const missing = [!unit || !inPanel ? 'device' : null, !svc ? 'a qualified service address' : null, !(svc && /^\d{5}$/.test(svc.zip)) ? 'a 5-digit ZIP code' : null,
    !sim ? 'SIM' : null, !plan ? 'plan' : null, !(est && est.total > 0) ? 'plan price' : null].filter(Boolean);
  const canAdd = step === 'review' && !missing.length && terms && !busy;

  // ── Add to cart (P5): create customer → final check → device + activation lines → common QPAY cart ──
  const addToCart = () => {
    if (!canAdd) return;
    const final = (ban) => { try { console.info('[API] POST v1/payment/activation-validation', { BillingAccountNumber: ban, Language: language, AddressId: svc.addressId, SubAddressId: svc.subAddressId, AddressReferenceId: svc.ref }); } catch (e) {}
      return wait('Validating', 800, () => {                  // v1/payment/activation-validation
      if (tw.validation === 'noExt') return bad('Order validation failed: no external ID returned.');
      if (tw.validation === 'fail') return bad('Order validation failed.');
      wait('Loading...', 600, () => {
        if (tw.cart === 'fail') return bad('An unexpected error occurred.');
        const request = { ExternalId: 'EXT-' + Date.now().toString().slice(-8), Identifier: unit.serial, Category: 'Handset', BillingAccountNumber: ban, PlanCode: plan.carrierProductCode, Sim: sim,
          ZipCode: svc.zip, Language: language, AddressId: svc.addressId, SubAddressId: svc.subAddressId, AddressReferenceId: svc.ref, QpayProductCode: plan.productCode, ProductName: plan.name, PlanAmount: est.base - est.discount, IsEsim: false };
        onAdd({ cat: 'device', title: unit.desc, sub: 'SN: ' + unit.serial, price: unit.cost, icon: Icon.phone });
        onAdd({ cat: 'activation', group: inAcct ? 'TracfoneByVZ Add a Line' : 'TracfoneByVZ Internet Activation', title: plan.name, sub: 'Home Internet · ' + svc.line + ', ' + svc.zip, price: est.total, icon: Icon.wifi,
          meta: { carrier: carrierObj, noTax: true, noCarrierFee: true, tracfone: { kind: 'internet', request } } });
        if (inv && inv.assignUnit) inv.assignUnit(unit.skuCode, unit.serial, 'ACT Tracfone Broadband');
        onDone();
      });
    }); };
    if (inAcct) return final(account.ban);                                    // existing account — no customer creation
    if (created) return final(created.ban);                                  // P2: the account is re-used, never updated
    wait('Creating Account...', 900, () => {                                 // v1/customer
      if (tw.account === 'noBan') return bad('Account creation failed: no billing account number returned.');
      if (tw.account === 'fail') return bad('Account Creation Failed');
      const ban = 'BAN' + Date.now().toString().slice(-7);
      setCreated({ ban, snap: snapOf(acct) });
      final(ban);
    });
  };

  // ── Layout bits ──
  // Add a Device: the steps continue the lookup's stepper (account.stepsBefore, e.g. LOOKUP · VERIFY · ACCOUNT), as Change Plan.
  const pre = inAcct ? (account.stepsBefore || []) : [];
  const stepKeys = ['carrier', ...pre.map((_, i) => 'pre' + i), 'address', 'device', 'plan', ...(inAcct ? [] : ['account']), 'review'];
  const stepLabels = { carrier: 'CARRIER', address: 'ADDRESS', device: 'DEVICE', plan: 'PLAN', account: 'ACCOUNT', review: 'REVIEW' };
  const steps = stepKeys.map((k, i) => ({ n: i + 1, label: stepLabels[k] || pre[Number(k.slice(3))] }));
  const stepN = stepKeys.indexOf(step) + 1;
  const acctBar = inAcct && <TFAcctBar account={account} />;
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back || 'Back'}</span></BtnGhost>;
  const Err = ({ show, msg }) => (show && msg ? <GenErr>{msg}</GenErr> : null);
  const showAc = (k) => acSubmit || acTouch[k];
  const fld = (id, label, value, onChange, opts = {}) => (
    <div className={opts.span ? 'col-span-2' : ''}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <FieldInput id={id} mono={opts.mono} type={opts.type} inputMode={opts.num ? 'numeric' : undefined} maxLength={opts.max} autoComplete="off" placeholder={opts.ph}
        readOnly={opts.ro} aria-readonly={opts.ro || undefined} className={opts.ro ? 'text-text-2 cursor-default focus:!border-border-soft focus:!ring-0' : ''}
        value={value} aria-invalid={!!opts.err || undefined} onChange={e => onChange(e.target.value)} onBlur={opts.onBlur} onKeyDown={opts.onEnter ? (e => { if (e.key === 'Enter') opts.onEnter(); }) : undefined} />
      {opts.err && <GenErr>{opts.err}</GenErr>}
      {opts.hint && !opts.err && <FieldHint>{opts.hint}</FieldHint>}
    </div>
  );
  const pinFld = (k, label) => (
    <div>
      <FieldLabel htmlFor={'bb-' + k}>{label}*</FieldLabel>
      <div className="relative">
        <FieldInput id={'bb-' + k} mono type={showPin ? 'text' : 'password'} inputMode="numeric" maxLength={4} autoComplete="off" className="pr-11"
          value={acct[k]} aria-invalid={!!(showAc(k) && acErr[k])} onPaste={e => e.preventDefault()} onCopy={e => e.preventDefault()}
          onChange={e => setAcct(a => ({ ...a, [k]: digits(e.target.value, 4) }))} onBlur={() => setAcTouch(t => ({ ...t, [k]: true }))} />
        <button type="button" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'} aria-pressed={showPin}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2"><i className={'pi ' + (showPin ? 'pi-eye-slash' : 'pi-eye') + ' text-[14px]'} aria-hidden="true"></i></button>
      </div>
      <Err show={showAc(k)} msg={acErr[k]} />
    </div>
  );
  const stateSel = (value, onChange, opts = {}) => (
    <div className="relative">
      <select value={value} disabled={opts.ro} onChange={e => onChange(e.target.value)} onBlur={opts.onBlur} aria-invalid={!!opts.err || undefined} className={genSelCls + (opts.ro ? ' text-text-2 cursor-default' : '')}>
        <option value="" disabled>{opts.ph || 'Select state…'}</option>
        {TF_STATES.map(([n, a]) => <option key={a} value={a}>{opts.full ? n : a}</option>)}
      </select>
      <GenChev />
    </div>
  );

  // Price summary (§9 content) — same breakdown box as Tracfone Activation's Plan / Review. Device leaves it on any device
  // error, incl. not covered (P6). Total Payment = carrier price + device cost.
  const breakdown = plan && est && (
    <div aria-live="polite" className="rounded-xl border border-border-soft bg-surface-2 p-4 space-y-1.5 text-[12px] text-text-2">
      <div className="flex justify-between items-center gap-4"><span>Sale Type</span><span className="font-semibold text-text-1">TracFone Broadband</span></div>
      {inPanel && <div className="flex justify-between items-center gap-4"><span>{unit.desc} <span className="text-text-3">· SN {unit.serial}</span></span><span className="font-mono tabular-nums">{tfMoney(unit.cost)}</span></div>}
      <div className="flex justify-between items-center gap-4"><span>{plan.name}</span><span className="font-mono tabular-nums">{tfMoney(est.base)}</span></div>
      {est.fees.map((f, k) => <div key={k} className="flex justify-between items-center gap-4"><span>{f.d}</span><span className="font-mono tabular-nums">{tfMoney(f.a)}</span></div>)}
      <div className="flex justify-between items-center gap-4"><span>Discount</span><span className={'font-mono tabular-nums ' + (est.discount ? 'text-qp-sage italic' : '')}>{est.discount ? '−' + tfMoney(est.discount) : tfMoney(0)}</span></div>
      <div className="flex justify-between items-center gap-4 pt-2 mt-1 border-t border-border-soft text-[13px] font-bold text-text-1"><span>Total Payment</span><span className="font-mono tabular-nums">{tfMoney(total)}</span></div>
    </div>
  );
  // §3 — a step that fails to load: red box + Reload (a page reload loses everything → step ①, P13).
  const loadFail = tw.stepLoad === 'fail' && step !== 'address';
  const body = (content) => loadFail
    ? <TFMsg severity="error"><span>This step could not be loaded. Reload the page to try again.</span><button type="button" onClick={() => { setTw('stepLoad', 'ok'); onReload(); }} className="ml-1.5 font-semibold text-qp-red hover:underline">Reload</button></TFMsg>
    : content;

  return (
    <div>
      <FlowHead onBack={onHome || (inAcct ? onExit : onCancel)} title={inAcct ? (account.head ? account.head.title : 'Add a Device') : 'Broadband'} sub={inAcct && account.head ? account.head.sub : 'Internet service'} step={stepN} steps={steps} carrierId="tracfone" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {/* ① SERVICE ADDRESS */}
        {step === 'address' && (<div className="anim-in">
          {body(<>
            {/* Two boxes, same left / right pattern as Device Intake: input on the left, the address result on the right. */}
            <div className="grid gap-5 items-stretch" style={TF_GRID2}>
              <FlowSection num={1} title="Service Address" sub="Confirm broadband service is available at the customer's address before continuing.">
                <div className="grid grid-cols-1 gap-y-3">
                  {fld('bb-street', 'Street address*', addr.street, v => setA('street', v), { ph: '123 Main St', onEnter: checkEligibility, onBlur: () => setATouch(t => ({ ...t, street: true })),
                    err: aTouch.street && addrErr.street, hint: splitHint ? 'We split the address into the fields below — check them before continuing.' : null })}
                  {fld('bb-city', 'City*', addr.city, v => setA('city', v), { ph: 'Miami', onEnter: checkEligibility, onBlur: () => setATouch(t => ({ ...t, city: true })), err: aTouch.city && addrErr.city })}
                  <div className="grid grid-cols-2 gap-x-2.5">
                    <div>
                      <FieldLabel>State*</FieldLabel>
                      {stateSel(addr.state, v => setA('state', v), { ph: 'Select state…', onBlur: () => setATouch(t => ({ ...t, state: true })), err: aTouch.state && addrErr.state })}
                      {aTouch.state && addrErr.state && <GenErr>{addrErr.state}</GenErr>}
                    </div>
                    {fld('bb-zip', 'ZIP Code*', addr.zip, v => setA('zip', digits(v, 5)), { mono: true, num: true, max: 5, ph: '33101', onEnter: checkEligibility, onBlur: () => setATouch(t => ({ ...t, zip: true })), err: aTouch.zip && addrErr.zip })}
                  </div>
                </div>
              </FlowSection>
              <FlowSection num={2} title="Broadband Availability" sub="Result of the address check.">
                {/* One state at a time. Empty / checking use the same neutral row as the other carriers' result boxes. */}
                <div aria-live="polite">
                  {aBusy === 'lookup' && !popup ? (
                    <div className="flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                      <div className="w-7 h-7 rounded-lg bg-surface-2 border border-border-soft grid place-items-center flex-shrink-0"><span className="w-3.5 h-3.5 rounded-full border-2 border-text-3 border-t-transparent animate-spin" aria-hidden="true"></span></div>
                      <div className="text-[13px] font-semibold text-text-1">Checking…</div>
                    </div>
                  ) : svc ? (
                    <TFMsg severity="success" title="Broadband is available at this address.">{[svc.street, svc.unit, svc.city, svc.state + ' ' + svc.zip].filter(Boolean).join(', ')}</TFMsg>
                  ) : notified ? (
                    <TFMsg severity="info">{"We'll email " + notified.email + ' when service becomes available at ' + notified.line + '.'}</TFMsg>
                  ) : notAvail ? (
                    <TFMsg severity="error">Sorry — service is currently unavailable at this address.</TFMsg>
                  ) : noMatch ? (
                    <TFMsg severity="warn">No matching addresses were found. Check the street, city, state and ZIP and try again.</TFMsg>
                  ) : (
                    <div className="flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                      <div className="w-7 h-7 rounded-lg bg-surface-2 text-text-2 border border-border-soft grid place-items-center flex-shrink-0"><span className="w-[15px] h-[15px] inline-flex">{Icon.wifi}</span></div>
                      <div className="text-[13px] text-text-2">Enter the service address to check broadband availability.</div>
                    </div>
                  )}
                </div>
              </FlowSection>
            </div>
          </>)}
          <FlowFooter>
            {inAcct ? backBtn(onExit) : <BtnGhost onClick={onCancel}>Cancel</BtnGhost>}
            <div className="flex-1" />
            <BtnPrimary disabled={!svc} onClick={() => setStep('device')}>{tr.continue || 'Continue'}</BtnPrimary>
          </FlowFooter>
        </div>)}

        {/* ② DEVICE INTAKE */}
        {step === 'device' && (<div className="anim-in">
          {body(<>
            <div className="grid gap-5 items-stretch" style={TF_GRID2}>
              <FlowSection num={1} title="Scan from inventory" sub="Select the broadband device from inventory.">
                <window.SerialField key="bb-dev" kind="device" carrierId="tracfone" value={unit ? unit.serial : ''} unit={unit ? { serial: unit.serial, name: unit.desc } : null} maxLength={18}
                  label="SKU or description" placeholder="Type to search..." onChange={onDevice} />
                {!unit && <FieldHint>Matches show SKU + serial number.</FieldHint>}
                {devErr && <div className="mt-3"><TFMsg severity="error">{devErr}</TFMsg></div>}
                {devCov === 'ok' && !devErr && <div className="mt-3"><TFMsg severity="success">This device qualifies for activation at this ZIP code.</TFMsg></div>}
              </FlowSection>
              <FlowSection num={2} title="Device details" sub="Taken from the selected inventory device.">
                <div className="grid grid-cols-1 gap-y-3">
                  <div className="min-w-0">
                    <FieldLabel>SIM*</FieldLabel>
                    <div className="relative">
                      <FieldInput mono={!!sim} readOnly aria-readonly="true" value={sim} placeholder="Filled in automatically after the device is checked." className="text-text-2 cursor-default focus:!border-border-soft focus:!ring-0" style={{ paddingRight: 36 }} />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3" aria-hidden="true" title="Read-only">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>
                      </span>
                    </div>
                  </div>
                  <SmReadField label="Purchase Name" value={unit ? unit.desc : ''} mono={false} />
                  <SmReadField label="Serial Number / IMEI" value={unit ? unit.serial : ''} />
                  <SmReadField label="Cost" value={unit ? tfMoney(unit.cost) : ''} />
                </div>
              </FlowSection>
            </div>
            {/* P11 — same row as Tracfone activation. Hidden in Add a Device: the account keeps its language. */}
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
          </>)}
          <FlowFooter>
            {backBtn(() => setStep('address'))}
            <div className="flex-1" />
            <BtnPrimary disabled={!unit || !devOk || !sim || !!devErr} onClick={deviceContinue}>{tr.continue || 'Continue'}</BtnPrimary>
          </FlowFooter>
        </div>)}

        {/* ③ PLAN SELECTION */}
        {step === 'plan' && (<div className="anim-in">
          {body(<>
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0 mb-1">{TF_T.planTitle}</h3>
            <div className="text-[12px] text-text-2 mb-4">{TF_T.planSub}</div>
            {plans == null ? (
              <div role="status" className="text-[12.5px] text-text-2 py-6 inline-flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-border-strong border-t-transparent animate-spin" aria-hidden="true"></span>{TF_T.loadingPlans}</div>
            ) : plans.length === 0 ? (
              DS.VEmptyState ? <div role="status">{React.createElement(DS.VEmptyState, { icon: <span className="w-12 h-12 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.plan}</span>, title: TF_T.noProducts })}</div>
                : <div className="text-[13px] text-text-2 py-6">{TF_T.noProducts}</div>
            ) : (
              <div className="grid gap-3 items-stretch pt-2" style={TF_GRID3} role="radiogroup" aria-label="Eligible plans">
                {plans.map(p => (
                  <div key={p.id} role="radio" aria-checked={plan && plan.id === p.id} tabIndex={0} className="relative h-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-qp-red/40"
                    onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickPlan(p); } }}>
                    {plans.length === 1 && <span className="absolute -top-2.5 left-4 z-10 px-2 h-5 inline-flex items-center rounded-full bg-qp-sage text-white text-[10px] font-bold uppercase tracking-[0.06em]">Available Now</span>}
                    {/* Shared plan card; details as legacy §6.3 — 1 plan: Network tier title, "/ mo", Data + Product; 2+: plan name, "/ n days", no specs. */}
                    <div className="h-full"><window.PlanCardDetailed plan={plans.length === 1
                        ? { id: p.id, name: tfbbNet(p) ? 'Network ' + tfbbNet(p) + ' Home Internet' : p.name, price: p.price, perLabel: tfbbTerm(p), perks: p.abbreviatedDescription, stats: [['Data', tfbbData(p)], ['Product', p.name]] }
                        : { id: p.id, name: p.name, price: p.price, perLabel: '/ ' + (p.serviceDays || 30) + ' days', perks: p.abbreviatedDescription, stats: [] }}
                      selected={!!plan && plan.id === p.id} onSelect={() => pickPlan(p)} onDetails={() => setDetails(p)} /></div>
                  </div>
                ))}
              </div>
            )}
            {estErr && <div className="mt-4"><TFMsg severity="error" title={estErr}>Select the plan again to retry the price check.</TFMsg></div>}
            {breakdown && <div className="mt-5 anim-in">{breakdown}</div>}
          </>)}
          <FlowFooter>
            {backBtn(() => { setPlan(null); setEst(null); setEstErr(''); setStep('device'); })}
            <div className="flex-1" />
            <BtnPrimary disabled={!plan || !est || !!estErr || !!busy} onClick={() => setStep(inAcct ? 'review' : 'account')}>{tr.continue || 'Continue'}</BtnPrimary>
          </FlowFooter>
        </div>)}

        {/* ④ ACCOUNT SETUP — same cards as Tracfone activation's Account step */}
        {step === 'account' && (<div className="anim-in">
          {body(<>
            {acctEdited && <div className="mb-4"><TFMsg severity="warn">Account already created with the earlier details.</TFMsg></div>}
            <div className="mb-4"><TFMsg severity="info">{TF_T.pinBanner}</TFMsg></div>
            <div className="grid gap-5 items-stretch" style={TF_GRID2}>
              <FlowSection num={1} title="Customer Name" sub="Name of the account holder. Optional.">
                <div className="grid grid-cols-1 gap-y-3">
                  {fld('bb-first', TF_T.first, acct.first, v => setAcct(a => ({ ...a, first: v })), { ph: 'Maria' })}
                  {fld('bb-last', TF_T.last, acct.last, v => setAcct(a => ({ ...a, last: v })), { ph: 'Lopez' })}
                </div>
              </FlowSection>
              <FlowSection num={2} title="Contact Details" sub="Used for receipts and account notices. Phone is optional.">
                <div className="grid grid-cols-1 gap-y-3">
                  {fld('bb-email', TF_T.email + '*', acct.email, v => setAcct(a => ({ ...a, email: v })), { type: 'email', ph: 'name@example.com', onBlur: () => setAcTouch(t => ({ ...t, email: true })), err: showAc('email') && acErr.email })}
                  {fld('bb-phone', TF_T.phone, acct.phone, v => setAcct(a => ({ ...a, phone: digits(v, 10) })), { mono: true, num: true, max: 10, ph: '3055550198', onBlur: () => setAcTouch(t => ({ ...t, phone: true })), err: showAc('phone') && acErr.phone })}
                </div>
              </FlowSection>
              <FlowSection num={3} title="Account Security" sub="4-digit PIN to secure the account.">
                <div className="grid grid-cols-1 gap-y-3">
                  {pinFld('pin', TF_T.pin)}
                  {pinFld('pin2', TF_T.pinConfirm)}
                </div>
              </FlowSection>
              <FlowSection num={4} title="Account Address" sub="Only Zip Code is required.">
                {svc && <div className="mb-3 [&_button]:flex-1 [&_button]:px-2 [&_button]:whitespace-normal [&_button]:leading-tight"><Seg fullWidth value={useSvc ? 'svc' : 'other'} onChange={v => setUseSvc(v === 'svc')} options={[{ value: 'svc', label: 'Use service address' }, { value: 'other', label: 'Use different address' }]} /></div>}
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
                  {fld('bb-a-street', TF_T.street, acct.street, v => setAcct(a => ({ ...a, street: v })), { span: true, ro: useSvc && !!svc, ph: '123 Main St', hint: useSvc && svc && svc.unit ? 'Street 2: ' + svc.unit : null })}
                  {fld('bb-a-city', TF_T.city, acct.city, v => setAcct(a => ({ ...a, city: v })), { span: true, ro: useSvc && !!svc, ph: 'Miami' })}
                  <div>
                    <FieldLabel>{TF_T.state}</FieldLabel>
                    {stateSel(acct.state, v => setAcct(a => ({ ...a, state: v })), { full: true, ph: 'Select', ro: useSvc && !!svc })}
                  </div>
                  {fld('bb-a-zip', TF_T.zipCode + '*', acct.zip, v => setAcct(a => ({ ...a, zip: digits(v, 5) })), { mono: true, num: true, max: 5, ro: useSvc && !!svc, ph: '33135', onBlur: () => setAcTouch(t => ({ ...t, zip: true })), err: showAc('zip') && acErr.zip })}
                </div>
              </FlowSection>
            </div>
          </>)}
          <FlowFooter>
            {backBtn(() => setStep('plan'))}
            <div className="flex-1" />
            <BtnPrimary onClick={letsReview}>{tr.continue || 'Continue'}</BtnPrimary>
          </FlowFooter>
        </div>)}

        {/* ⑤ REVIEW & ACCEPT */}
        {step === 'review' && plan && unit && (<div className="anim-in">
          {body(<>
            <div className="grid gap-3 mb-5" style={TF_GRID2}>
              <GAReviewCard label="Carrier"><CarrierLogo id="tracfone" size={28} radius={6} /></GAReviewCard>
              <GAReviewCard label="Rate Plan" onOpen={() => setDetails(plan)} sub={['Data ' + tfbbData(plan), 'Plan Cost ' + tfMoney(est ? est.total : plan.price)].join(' · ')}>{plan.name}</GAReviewCard>
              <GAReviewCard label="Device" sub={['Serial / IMEI ' + unit.serial, 'SIM ' + (sim || '-')].join(' · ')} sub2={'Zip Code ' + svc.zip + ' · Cost ' + tfMoney(unit.cost)}>{unit.desc}</GAReviewCard>
              <GAReviewCard label="Service Address" sub={svc.city + ', ' + svc.state + ' ' + svc.zip}>{svc.line}</GAReviewCard>
            </div>
            <div className="flex flex-col gap-3">
              {missing.length > 0 && <TFMsg severity="warn">{'The order is not ready yet — still missing: ' + missing.join(', ') + '.'}</TFMsg>}
              {breakdown}
              <Disclosure review terms="" acked={terms} onAck={setTerms} label={inAcct ? TFAL_ATTEST : TF_T.consent} />
            </div>
          </>)}
          <FlowFooter>
            {backBtn(() => setStep(inAcct ? 'plan' : 'account'))}
            <div className="flex-1" />
            <BtnPrimary disabled={!canAdd} onClick={addToCart}>{tr.addToCart || 'Add to cart'} · {tfMoney(total)}</BtnPrimary>
          </FlowFooter>
        </div>)}
      </FlowCard>

      {/* Confirm service address — same right drawer as the other carriers' confirm / details drawers. */}
      {popup && document.getElementById('stage') && ReactDOM.createPortal(<>
        <div className="absolute inset-0 bg-black/40 z-[1002]" />
        <div role="dialog" aria-modal="true" aria-labelledby="bb-pop-t" className="absolute right-0 top-0 bottom-0 w-[460px] max-w-full bg-surface border-l border-border-soft z-[1003] flex flex-col anim-drawer">
          <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
            <div className="min-w-0"><h3 id="bb-pop-t" className="text-base font-bold tracking-tight-2 text-text-1 m-0">Confirm service address</h3>
              <div className="text-[11px] text-text-3 mt-0.5 truncate">We found the following matches — select the correct address.</div></div>
            <button type="button" onClick={closePopup} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
          </div>
          <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 flex flex-col gap-4">
            {popup.notify && <TFMsg severity="error">Sorry — service is currently unavailable at this address.</TFMsg>}
            <div>
              <FieldLabel>Matching addresses</FieldLabel>
              <div className="relative">
                <select value={popup.pick} onChange={e => popPick(e.target.value)} className={genSelCls}>
                  <option value="" disabled>Select an address…</option>
                  {popup.matches.map(m => <option key={m.id} value={m.id}>{fmtLine(m) + ', ' + m.city + ', ' + m.stateOrProvince + ' ' + m.postcode}</option>)}
                </select><GenChev />
              </div>
            </div>
            {popup.units.length > 0 && (
              <div>
                <FieldLabel>Select unit</FieldLabel>
                <div className="relative">
                  <select value={popup.unit} onChange={e => setPopup(p => ({ ...p, unit: e.target.value }))} className={genSelCls}>
                    <option value="" disabled>Select unit…</option>
                    {popup.units.map(u => <option key={u.id} value={u.id} disabled={!u.subUnitNumber}>{u.subUnitType + ' ' + (u.subUnitNumber || '') + (u.subUnitNumber ? '' : ' — Incomplete')}</option>)}
                  </select><GenChev />
                </div>
              </div>
            )}
            {popup.notify && (<>
              <p className="text-[12px] text-text-2 m-0 leading-relaxed">You may provide an email address to receive marketing communications and a notification when service becomes available at this address. Only the email address is required.</p>
              {fld('bb-n-first', 'First name (optional)', popup.contact.first, v => setPopup(p => ({ ...p, contact: { ...p.contact, first: v } })))}
              {fld('bb-n-last', 'Last name (optional)', popup.contact.last, v => setPopup(p => ({ ...p, contact: { ...p.contact, last: v } })))}
              {fld('bb-n-email', 'Email address*', popup.contact.email, v => setPopup(p => ({ ...p, contact: { ...p.contact, email: v } })),
                { type: 'email', ph: "We'll contact you when service is available", err: popup.contact.email && !emailOk(popup.contact.email) ? 'Email is invalid' : null })}
            </>)}
          </div>
          <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
            <BtnGhost onClick={closePopup} className="flex-1 justify-center">Cancel</BtnGhost>
            {popup.notify
              ? <BtnPrimary disabled={!emailOk(popup.contact.email) || !!aBusy} onClick={() => coverage(popM, popU, popup.contact)} className="flex-1 justify-center">{popSpin}Save info</BtnPrimary>
              : <BtnPrimary disabled={!popReady || !!aBusy} onClick={() => coverage(popM, popU)} className="flex-1 justify-center">{popSpin}Confirm address</BtnPrimary>}
          </div>
        </div>
      </>, document.getElementById('stage'))}

      {details && (
        <window.PlanDetailsDrawer carrier={carrierObj} isSelected={!!plan && plan.id === details.id}
          plan={{ id: details.id, name: details.name, price: details.price, perLabel: tfbbTerm(details), specsMin: true, code: String(details.id), data: tfbbData(details) === '-' ? null : tfbbData(details), noTalk: true, network: tfbbNet(details) || null,
            popular: false, bestValue: false, perks: details.fullDescription && details.fullDescription.length ? details.fullDescription : ['No additional plan information available.'] }}
          onClose={() => setDetails(null)}
          onSelect={() => { if (step === 'plan' && (!plan || plan.id !== details.id)) pickPlan(details); setDetails(null); }} />
      )}
      <GenBusy msg={busy} />
      <GenToast toast={toast} onClose={() => setToast(null)} closeLabel="Dismiss notification" />
      {showTweaksBtn && <TFBBTweaks inAcct={inAcct} onReset={() => setTwBase({ ...TFBB_TW_DEFAULTS })} />}
    </div>
  );
}

// Tweaks — kept to what's needed: one test ZIP per case (Service Address).
function TFBBTweaks({ onReset, inAcct }) {
  const list = TFBB_TEST.filter(([z]) => !(inAcct && z === '33111'));
  return (
    <TwSection title={inAcct ? 'Tracfone · Add a Device · Internet' : 'Tracfone · Broadband'} onReset={onReset}>
      <div className="text-[11px] text-text-2 leading-snug">Type the ZIP below in Service Address. Any other ZIP = normal flow (1 plan). Pick the device from stock.</div>
      <div className="mt-2 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test ZIP codes">
        {list.map(([z, l]) => <div key={z} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="font-semibold text-text-1 font-mono">{z}</span><span className="text-text-2 text-right">{l}</span></div>)}
      </div>
      <div className="text-[11px] text-text-3 leading-snug mt-1.5">Paste “15459 SW 80th St, Miami, FL 33193” into Street to see the address split.</div>
    </TwSection>
  );
}

Object.assign(window, { TracfoneBroadband, TFBBTweaks, TFBB_TEST });
