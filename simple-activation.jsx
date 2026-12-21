// Simple Mobile — New Line (M1), Hotspot (M2) and Add a Line (M10) activation.
// CARRIER · DEVICE INTAKE · ACCOUNT SETUP (conditional) · DEVICE SETUP · PLAN · REVIEW → Add to cart.
// Nothing reaches the cart until "Add to cart · <total>"; then the dealer returns to POS home.
// API outcomes come from the Tweaks cog (spec Tweaks M1).
function SimpleActivation({ tr, mode = 'new', account, showTweaksBtn, spApproval, setSpApproval, onHome, onCancel, onChangeCarrier, onDone, onAddStay, entry, onEntry, onAtMax }) {
  const hotspot = mode === 'hotspot';
  const addLine = mode === 'addLine';
  const [tw, setTw] = useSmTw();
  // Test IMEIs (SM_ACT_TEST): a new activation starts from the normal flow. Add Line keeps the account's lookup test number.
  React.useEffect(() => { if (!addLine) smTestReset(); }, []);
  const { toast, setToast, ok, bad } = useGenToast();
  const { busy, setBusy, wait } = useGenBusy();
  const inv = typeof useInventory === 'function' ? useInventory() : null;
  const orderId = React.useRef('sm-' + Date.now()).current;

  const blank = { imei: '', unit: null, invDev: null, imeiErr: '', phase: null, zip: '', zipTouched: false, checkedZip: '', nets: [], network: '', simType: 'physical', sim: '', simTouched: false, esim: '', check: null, mismatch: '',
    numberMode: 'new', port: { ...SM_EMPTY_PORT }, portTouched: {}, setupZip: '', setupSim: '', plan: null, pricing: null, pricingErr: '', netMsgClosed: false, byopMsgClosed: false, regFailed: false, price: null, stale: false };
  const [d, setD] = React.useState(blank);
  const dRef = React.useRef(d); dRef.current = d;
  const up = (patch) => setD(x => ({ ...x, ...patch }));
  const [lines, setLines] = React.useState([]);
  const [step, setStep] = React.useState('intake');
  const [idType, setIdTypeState] = React.useState('imei'); // IMEI | ESN tab on Device Intake (Tracfone pattern)
  const setIdType = (v) => { setIdTypeState(v); setD({ ...blank }); };
  const [detailsId, setDetailsId] = React.useState(null);
  const [askLine, setAskLine] = React.useState(false);
  const [a, setAState] = React.useState({ done: false, by: 'clerk', zip: '', pin: '', pin2: '', showPin: false, showPin2: false, first: '', last: '', street: '', apt: '', city: '', state: '', email: '', email2: '', linkSent: false, notFound: false, tch: {} });
  const setA = (patch) => setAState(x => ({ ...x, ...patch }));
  const blankA = { done: false, by: 'clerk', zip: '', pin: '', pin2: '', showPin: false, showPin2: false, first: '', last: '', street: '', apt: '', city: '', state: '', email: '', email2: '', linkSent: false, notFound: false, tch: {} };
  // Where line 1's account came from: 'device' (device check) · 'checkInfo' (customer link) · 'clerk' · 'byop'.
  // "Device is associated with a different account" only applies when it came from the device check or CHECK INFO.
  const [acctSrc, setAcctSrc] = React.useState(null);

  // New Line clears old lookup data, so its first line is always Line 1 / 5. Add a Line counts the looked-up account's
  // active lines first (customerAccount.totalActiveLines, Add Line spec §5): 2 → starts at Line 3 / 5. Read live from the
  // Tweaks (Account active lines), the same numbers that built the account on the lookup.
  const existing = addLine ? Math.min(5, window.smAcctActive ? smAcctActive(tw) : (account ? account.activeLines : 0)) : 0;
  const lineNo = existing + lines.length + 1;
  const atMax = existing + lines.length >= 5;
  const fail = tw.failure;
  const byopCap = { physical: 'psim', dual: 'dual', esim: 'esim' }[tw.deviceType] || 'psim';

  // ── Steps ──────────────────────────────────────────────
  const showAcct = !addLine && lines.length === 0 && !a.done && !(d.check && !d.check.byop && d.check.account);
  const ids = ['intake', ...(showAcct ? ['account'] : []), 'setup', 'plan', 'review'];
  const names = { intake: 'DEVICE', account: 'ACCOUNT', setup: 'SETUP', plan: 'PLAN', review: 'REVIEW' };
  // Add Line continues the lookup's stepper (as Tracfone Add a Device): LOOKUP · VERIFY (· ACCOUNT from the account page).
  const pre = addLine ? ['LOOKUP', 'VERIFY', ...(entry === 'tile' ? [] : ['ACCOUNT'])] : [];
  const steps = [{ n: 1, label: smT('CARRIER') }, ...pre.map((l, i) => ({ n: i + 2, label: smT(l) })), ...ids.map((id, i) => ({ n: pre.length + i + 2, label: smT(names[id]) }))];
  // Header: from the account page it stays "Account Lookup" (AT&T / Tracfone); from the Add Line tile it says "Add Line".
  const head = addLine ? (entry === 'tile' ? { t: tr.addLineTitle || 'Add Line', s: tr.addLineDesc } : { t: tr.accountLookupTitle, s: tr.accountLookupDesc })
    : { t: smT(hotspot ? 'Hotspot Activation' : 'New Activation'), s: smT(hotspot ? 'Activate a mobile hotspot device' : 'Activate a SIM or eSIM') };
  const goAfterIntake = (check) => setStep(!addLine && lines.length === 0 && !a.done && (check.byop || !check.account) ? 'account' : 'setup');
  // Pills only once the device is known (device check passed or BYOP registered): eSIM line → eSIM; dual-SIM left on physical → SIM;
  // physical-only phone → no pill (spec §4).
  // No Hotspot pill on Device Setup. eSIM / SIM pill as soon as the BYOP network check returns eSIM or Dual.
  const pills = hotspot && d.check && step !== 'setup' ? ['Hotspot Device'] : [];
  const simKind = d.check ? d.check.type : d.phase === 'net' ? byopCap : null; // the checked SIM type stays after Back
  const simPill = !simKind ? null : d.simType === 'esim' ? 'eSIM' : simKind === 'dual' ? 'SIM' : null;

  // ── DEVICE INTAKE ──────────────────────────────────────
  const usedImeis = lines.map(l => l.imei);
  const usedSims = lines.map(l => l.sim).filter(Boolean);
  const imei = d.invDev ? d.invDev.serial : d.imei;
  const changeDevice = (v, u) => {
    if (u) {
      if (usedImeis.includes(u.serial)) { up({ imeiErr: 'This ESN / IMEI has already been added to the order.' }); return; }
      clearOldAccount();
      const sku = inv && inv.skus ? inv.skus.find(s => s.id === u.skuId) : null;
      setD({ ...blank, unit: u, invDev: { skuDesc: u.name, serial: u.serial, cost: sku ? Number(sku.cost) || 0 : 0 } });
      return;
    }
    // Changing the IMEI resets the BYOP fields, ZIP, SIM, eSIM flag and device type (spec §5.6).
    // A typed / scanned IMEI already on another line of this order says so at once (spec F1, BR4) —
    // otherwise Continue just stays disabled with no reason shown.
    const typed = smDigits(v, 18);
    if (typed !== d.imei) clearOldAccount();
    setD({ ...blank, imei: typed, imeiErr: typed.length >= 15 && usedImeis.includes(typed) ? 'This ESN / IMEI has already been added to the order.' : '' });
  };
  const clearDevice = () => { clearOldAccount(); up({ ...blank }); };
  // A new IMEI on line 1 (New Line / Hotspot) drops the account made for the old one, so Account Setup shows again.
  function clearOldAccount() { if (addLine || lines.length > 0 || !a.done) return; setAState({ ...blankA }); setAcctSrc(null); }

  const runCheck = () => {
    if (!d.invDev) {
      if (d.imei.length < 15) { up({ imeiErr: 'ESN must be at least 15 digits long' }); return; }
      if (usedImeis.includes(d.imei)) { up({ imeiErr: 'This ESN / IMEI has already been added to the order.' }); return; }
    }
    // Test IMEIs: the last 4 digits set the scenario for this line (works without the Tweaks panel).
    smApplyTest('act', SM_ACT_TEST, d.invDev ? d.invDev.serial : d.imei);
    wait('Loading... · Validating', 1100, () => {
      const tw = smReadTw(), fail = tw.failure;
      if (fail === 'otherBrand') return bad('This device is registered to another carrier and cannot be used for Simple Mobile.');
      if (fail === 'unlinkFail') return bad('Unable to process device. Please try again.');
      if (fail === 'active') return bad('This device is already active and cannot be re-activated.');
      if (fail === 'pastDue') return bad('Device Past Due. Please use the reactivation flow. Phone number: (305) 555-0142');
      if (fail === 'diffAccount' && lines.length > 0 && (addLine || acctSrc === 'device' || acctSrc === 'checkInfo')) return bad('Device is associated with a different account. Please change the IMEI to one that has no existing account associated to it.');
      const byop = tw.acctResult === 'byop'; // stock or typed phone — legacy also asks for the BYOP ZIP on an inventory device (spec §5.6 B1)
      if (byop) { if (hotspot) return up({ mismatch: 'notHotspot' }); return up({ phase: 'zip', zip: '', zipTouched: false }); }
      if (fail === 'wrongDevice') return up({ mismatch: hotspot ? 'notHotspot' : 'isHotspot' });
      const type = tw.deviceType;
      const check = { byop: false, type, account: tw.acctResult === 'has' || lines.length > 0 || addLine };
      if (!addLine && lines.length === 0) setAcctSrc(check.account ? 'device' : null);
      setD(x => ({ ...x, check, stale: false, mismatch: '', simType: type === 'esim' ? 'esim' : 'physical', esim: type === 'esim' ? '89012603' + x.imei.slice(-12).padStart(12, '0') : '', setupZip: x.setupZip || a.zip || (lines[0] ? lines[0].zip : '') }));
      goAfterIntake(check);
    });
  };
  // auto = Verizon eSIM-only registration that starts on its own. If it fails, Continue does nothing (legacy) until the
  // ZIP, network or IMEI changes.
  const register = (auto) => {
    const cur = dRef.current;
    wait('We are registering your device. Please wait...', 1200, () => {
      const fail = smReadTw().failure;
      const failed = (msg) => { if (auto === true) up({ regFailed: true }); bad(msg); };
      if (fail === 'regFail') return failed(cur.simType === 'esim' ? 'Unable to retrieve eSIM information for this device. Please try again.' : 'Registration Failed');
      if (fail === 'regError') return failed('Error Registering Device');
      const check = { byop: true, type: byopCap, account: lines.length > 0 || addLine, network: cur.network };
      if (!addLine && lines.length === 0) setAcctSrc(null);
      setD(x => ({ ...x, check, stale: false, regFailed: false, esim: x.simType === 'esim' ? '8901260' + x.imei.slice(-13).padStart(13, '0') : '', setupZip: x.zip, setupSim: x.simType === 'esim' ? '' : x.sim }));
      goAfterIntake(check);
    });
  };
  // BYOP network check. Not eligible / Timed out → back to the ZIP step with the network cleared. A re-check after the
  // ZIP changed never auto-registers a Verizon eSIM-only device again (only the first check does).
  const netCheck = (zip) => {
    const first = !dRef.current.checkedZip;
    setBusy("Looks like you're bringing your own device! Cool, let's get it registered.");
    setTimeout(() => {
      setBusy(null);
      const n = smReadTw().byopNet;
      const toZip = (msg) => { setD(x => ({ ...x, phase: 'zip', nets: [], network: '', checkedZip: '', check: null, regFailed: false, zipTouched: true })); bad(msg); };
      if (n === 'none') return toZip('Device not eligible');
      if (n === 'timeout') return toZip('Verification timed out. Please try again.');
      const nets = n === 'both' ? ['verizon', 'tmobile'] : [n];
      const network = nets.length === 1 ? nets[0] : '';
      setD(x => ({ ...x, phase: 'net', nets, network, checkedZip: zip, check: null, regFailed: false, simType: byopCap === 'esim' ? 'esim' : 'physical', simTouched: false, netMsgClosed: false }));
      if (first && network === 'verizon' && byopCap === 'esim') setTimeout(() => register(true), 60);
    }, 1100);
  };
  // Picking a network keeps the SIM already typed.
  const chooseNetwork = (v) => { up({ network: v, regFailed: false, simType: byopCap === 'esim' ? 'esim' : 'physical', netMsgClosed: false }); if (v === 'verizon' && byopCap === 'esim') setTimeout(() => register(true), 60); };
  // Typing only updates the ZIP; leaving the field re-checks a new 5-digit ZIP.
  const changeByopZip = (v) => up({ zip: v });
  const blurByopZip = () => { const cur = dRef.current; if (cur.zip.length === 5 && cur.zip !== cur.checkedZip) netCheck(cur.zip); };

  const simIssue = (s, dup = true) => {
    if (!s) return 'SIM is required';
    if (s.length < 12) return 'SIM must be at least 12 digits';
    if (dup && usedSims.includes(s)) return 'This SIM has already been added to the order.';
    return '';
  };
  const byopBlocked = d.phase === 'net' && d.network === 'tmobile' && byopCap === 'esim';
  const simErr = d.phase === 'net' && d.simType !== 'esim' ? simIssue(d.sim, false) : ''; // BYOP SIM on Device Intake: no duplicate-SIM check
  const intakeOk = d.mismatch ? false
    : d.phase === 'zip' ? d.zip.length === 5
    : d.phase === 'net' ? !d.regFailed && !!d.network && !byopBlocked && (d.simType === 'esim' || !simErr)
    : !!d.invDev || (d.imei.length >= 15 && !usedImeis.includes(d.imei)); // like ATT: Continue waits for a valid 15–18 digit IMEI
  const intakeNext = () => {
    if (d.phase === 'zip') { if (d.zip.length !== 5) return up({ zipTouched: true }); return netCheck(d.zip); }
    if (d.phase === 'net') { if (d.regFailed) return; if (simErr) return up({ simTouched: true }); return register(); }
    runCheck(); // every Continue re-runs the device check, also after Back
  };

  // ── ACCOUNT SETUP ──────────────────────────────────────
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const acctErr = {
    zip: !a.zip ? 'Zip Code is required' : a.zip.length !== 5 ? 'Zip Code must be 5 digits long' : '',
    pin: smPinIssue(a.pin),
    pin2: !a.pin2 ? 'Pin Confirm is required' : a.pin2.length !== 4 ? 'PIN must be 4 digits long' : a.pin2 !== a.pin ? 'Pin and Pin Confirm must be the same' : '',
    email: !a.email ? 'Field required' : !emailRe.test(a.email) ? 'Email is invalid' : '',
    email2: !a.email2 ? 'Confirm Email is required' : a.email2 !== a.email ? 'Emails do not match' : '',
  };
  React.useEffect(() => { if (step === 'account' && !a.zip && (d.zip || d.setupZip)) setA({ zip: d.zip || d.setupZip }); }, [step]); // ZIP carried over from the device step (Tracfone pattern)
  const acctOk = a.by === 'clerk' && !acctErr.zip && !acctErr.pin && !acctErr.pin2;
  const acctDone = (src) => {
    setA({ done: true, notFound: false });
    setAcctSrc(src);
    // A BYOP line's ZIP changed in Account Setup becomes the Device Setup ZIP.
    setD(x => ({ ...x, setupZip: x.check?.byop ? (a.zip || x.setupZip) : (x.setupZip || a.zip), port: { ...x.port, first: a.first, last: a.last, address: a.street, city: a.city, state: a.state } }));
    setStep('setup');
  };
  const createAccount = () => {
    if (!acctOk) { setA({ tch: { zip: true, pin: true, pin2: true } }); return; }
    wait('Creating Account...', 1200, () => { if (fail === 'acctFail') return bad('Account Creation Failed', 'Duplicate email'); acctDone('clerk'); });
  };
  const sendLink = () => wait('Sending Email...', 1000, () => { if (fail === 'sendFail') bad('Failed to send email', 'Email delivery failed'); else ok('Email sent successfully'); setA({ linkSent: true, notFound: false }); });
  const checkInfo = () => wait('Loading... · Validating', 900, () => { if (tw.checkInfo === 'notYet') return setA({ notFound: true }); acctDone('checkInfo'); });

  // ── DEVICE SETUP ───────────────────────────────────────
  const p = d.port;
  const portErr = {
    phone: !p.phone ? 'Wireless Number is required' : p.phone.length !== 10 ? 'Wireless Number must be valid' : '',
    carrier: !p.carrier ? 'Carrier is Required' : '',
    other: p.carrier === 'OTHER' && !p.other.trim() ? 'Carrier is Required' : '', // spec F4 / Tracfone: same message as the carrier select
    account: !p.account.trim() ? 'The Account Number is required' : '',
    pin: !p.pin.trim() ? 'Number Transfer PIN Required' : '',
    first: !p.first.trim() ? 'First Name is Required' : '',
    last: !p.last.trim() ? 'Last Name is Required' : '',
    address: !p.address.trim() ? 'Address is Required' : '',
    city: !p.city.trim() ? 'City is required' : '',
    state: !p.state ? 'State is required' : '',
    zip: !p.zip ? 'Zip Code is required' : '', // Port ZIP: required only (legacy has no 5-digit check)
  };
  const isPort = d.numberMode === 'port' && !hotspot;
  // Switching to Port-In fills the account holder name and address (Account Setup / account on file) and the ZIP from the line ZIP.
  const setNumberMode = (v) => {
    if (v !== 'port') return up({ numberMode: v });
    const acc = account || {};
    const fill = { first: a.first || acc.first || '', last: a.last || acc.last || '', address: a.street || acc.street || '', city: a.city || acc.city || '', state: a.state || acc.state || '', zip: d.setupZip || a.zip || '' };
    up({ numberMode: v, port: { ...d.port, ...Object.fromEntries(Object.entries(fill).filter(([k, val]) => val && !d.port[k])) } });
  };
  // ZIP and SIM errors include the "required" messages and show on blur, like every other field (spec F2 / F4).
  // BYOP: the SIM typed on Device Intake is the line's SIM (read-only here); only a BYOP line with no intake SIM types one here.
  const setupSimErr = d.simType === 'esim' || (d.check?.byop && d.sim) ? '' : simIssue(d.setupSim, !d.check?.byop);
  const setupZipErr = d.check?.byop ? '' : !d.setupZip ? 'Zip Code is required' : d.setupZip.length !== 5 ? 'Zip Code must be 5 digits long' : '';
  const byopEligible = !d.check?.byop || tw.byopStatus === 'eligible';
  const setupOk = byopEligible && (d.check?.byop ? !!d.setupZip : d.setupZip.length === 5) && !setupSimErr && (!isPort || Object.values(portErr).every(e => !e));
  const setupNext = () => { if (!setupOk) { up({ portTouched: { ...Object.fromEntries(Object.keys(portErr).map(k => [k, true])), setupZip: true, setupSim: true } }); return; } setStep('plan'); };

  // ── PLAN + pricing (every pick prices all lines) ───────
  const plansErr = fail === 'plansFail' ? 'Fetching Brand Products. Error: Request failed with status code 503' : '';
  // M1: HANDSET plans or plans with no category · M2: HOTSPOT only (spec F5).
  const plans = fail === 'plansEmpty' || plansErr ? [] : SM_PLANS.filter(pl => (hotspot ? pl.cat === 'HOTSPOT' : !pl.cat || pl.cat === 'HANDSET'));
  // Carrier price can differ from the plan card price (real test: $50 plan charged $25). Tweak "Carrier price".
  const carrierPrice = (id) => { const pl = SM_PLANS.find(x => x.id === id); return smReadTw().actPrice === 'diff' ? (pl.amount === 25 ? 20 : 25) : pl.amount; };
  const pickPlan = (id, force) => {
    const cur = dRef.current;
    if (!force && cur.plan === id && cur.pricing === 'ok') return; // clicking the selected plan does nothing
    // Legacy "Calculating total..." — shown in the design-system VLoader overlay, same as every other Simple / GenMobile / Cricket call.
    up({ plan: id, pricing: 'busy', pricingErr: '' });
    setBusy('Calculating total...');
    setTimeout(() => {
      setBusy(null);
      if (fail === 'pricing') return up({ pricing: 'error', pricingErr: 'SIM is not compatible with this device. Please use a Simple Mobile SIM.' });
      if (fail === 'pricingNoTotal') return up({ pricing: 'error', pricingErr: 'Could not calculate estimate. Please try again.' });
      if (fail === 'pricingCall') { up({ pricing: 'error', pricingErr: '' }); return bad('Network Error: the estimate request could not be completed.'); }
      up({ pricing: 'ok', price: carrierPrice(id) });
    }, 900);
  };
  const smLinePrice = (l) => (l.price != null ? l.price : (SM_PLANS.find(pl => pl.id === l.plan)?.amount || 0)); // carrier price, not the card price
  // A line already sent to the cart (Add Line, Cricket pattern) keeps the discount it was sent with, so Review matches the cart.
  const discountFor = (l, all = lines) => (l.sent ? l.sent.dc : tw.discounts && all.length >= 2 ? { name: 'Multi-Line Discount', value: 5 } : null);
  const commitLine = () => {
    const line = { id: 'sml-' + Date.now(), n: lineNo, imei, invDev: d.invDev, byop: !!d.check?.byop, network: d.check?.network || '', simType: d.simType, sim: d.simType === 'esim' ? '' : (d.check?.byop ? (d.sim || d.setupSim) : d.setupSim), esim: d.esim,
      zip: d.setupZip, numberMode: isPort ? 'port' : 'new', port: { ...d.port }, plan: d.plan, price: d.price, draft: d };
    setLines(ls => [...ls, line]);
    setD({ ...blank }); setStep('review');
  };

  // ── REVIEW ─────────────────────────────────────────────
  const [repricing, setRepricing] = React.useState(false);
  // Delete on Review (legacy): only with 2+ lines — the trash icon is disabled on a single line. The rest renumber and
  // the order re-prices.
  const deleteLine = (n) => {
    if (lines.length === 1 || lines.find(l => l.n === n)?.sent) return; // a line already in the cart stays
    setLines(ls => ls.filter(l => l.n !== n).map((l, i) => ({ ...l, n: existing + i + 1 })));
    setRepricing(true); setTimeout(() => setRepricing(false), 900);
  };
  const backFromReview = () => {
    const last = lines[lines.length - 1];
    if (last.sent) return; // already in the cart — nothing to go back to
    setLines(lines.slice(0, -1));
    setD({ ...last.draft, plan: null, pricing: null, pricingErr: '', price: null }); // Back reopens the last line's PLAN with the plan cleared (spec §9.3)
    setStep('plan');
  };
  const totals = (() => {
    const devices = lines.reduce((s, l) => s + (l.invDev ? l.invDev.cost : 0), 0);
    const plansT = lines.reduce((s, l) => s + smLinePrice(l), 0);
    const discounts = lines.reduce((s, l) => s + (discountFor(l)?.value || 0), 0);
    return { devices, plans: plansT, discounts, total: devices + plansT - discounts };
  })();

  // SmartPay — per stock-phone line; only phone prices use the approval.
  const spShown = tw.smartPayFlag && spApproval != null;
  const [spOn, setSpOn] = React.useState({});
  const [spTouched, setSpTouched] = React.useState({});
  React.useEffect(() => {
    if (!spShown) return;
    setSpOn(prev => {
      const next = { ...prev };
      let left = spApproval - lines.filter(l => l.invDev && spTouched[l.imei] && prev[l.imei]).reduce((s, l) => s + l.invDev.cost, 0);
      lines.forEach(l => { if (!l.invDev || spTouched[l.imei]) return; next[l.imei] = l.invDev.cost <= left; if (next[l.imei]) left -= l.invDev.cost; });
      return next;
    });
  }, [spShown, spApproval, lines.length]);
  const onCost = (except) => lines.filter(l => l.invDev && spOn[l.imei] && l.imei !== except).reduce((s, l) => s + l.invDev.cost, 0);
  const spBlocked = (l) => l.invDev.cost > spApproval - onCost(l.imei);
  const spByN = Object.fromEntries(lines.map(l => [l.n, !!spOn[l.imei]]));
  const spToggle = (n) => { const l = lines.find(x => x.n === n); setSpTouched(t => ({ ...t, [l.imei]: true })); setSpOn(s => ({ ...s, [l.imei]: !s[l.imei] })); };

  // Cart lines for one order line (plan · discount · SIM · IMEI · ZIP · port-in, then its stock device).
  const meta = (n, kind, extra) => ({ noTax: true, noCarrierFee: true, sm: { order: orderId, line: n, kind, hotspot, billingAccountID: addLine && account ? account.billingAccountID : undefined, ...extra } });
  const lineItems = (l, dc) => {
    const plan = SM_PLANS.find(pl => pl.id === l.plan);
    const group = `Simple Mobile · Line ${l.n}`;
    const items = [{ cat: 'activation', group, title: `Simple Mobile - ${plan.name}`, sub: 'Plan', price: smLinePrice(l) - (dc ? dc.value : 0), icon: Icon.plan, sp: false,
      meta: meta(l.n, 'plan', { request: { esn: l.imei, sim: l.sim, zip: l.zip, isEsim: l.simType === 'esim', byop: l.byop, network: l.network, isPort: l.numberMode === 'port', port: l.numberMode === 'port' ? l.port : null, planCode: plan.code, smartPay: !!spOn[l.imei] } }) }];
    if (dc) items.push({ cat: 'activation', group, title: dc.name, sub: `Discount · ${smMoney(-dc.value)}`, info: true, meta: meta(l.n, 'discount') });
    items.push({ cat: 'activation', group, title: l.simType === 'esim' ? 'eSIM' : l.sim, sub: 'SIM', info: true, icon: Icon.sim, meta: meta(l.n, 'sim') });
    items.push({ cat: 'activation', group, title: l.imei + (l.byop ? ' · BYOP' : ''), sub: 'IMEI', info: true, meta: meta(l.n, 'imei') });
    items.push({ cat: 'activation', group, title: l.zip, sub: 'Service ZIP', info: true, meta: meta(l.n, 'zip') });
    if (l.numberMode === 'port') items.push({ cat: 'activation', group, title: smFmtPhone(l.port.phone), sub: 'Port-In number', info: true, meta: meta(l.n, 'port') });
    if (l.invDev) items.push({ cat: 'activation', group: `Simple Mobile · Device · ${l.invDev.serial}`, title: l.invDev.skuDesc, sub: `SN: ${l.invDev.serial}` + (spOn[l.imei] ? ' · Financed with SmartPay' : ''), price: l.invDev.cost, icon: Icon.phone, sp: !!spOn[l.imei], meta: meta(l.n, 'device') });
    return items;
  };
  const spOver = () => { if (!spShown) return false; const x = onCost(null); if (x > spApproval) { bad(`SmartPay devices (${smMoney(x)}) exceed the approved amount (${smMoney(spApproval)}). Remove a device from SmartPay and try again.`); return true; } return false; };
  // Lines not in the cart yet → their cart items; marks them sent (with the discount they went with).
  const takeUnsent = (only) => {
    const pick = lines.filter(l => !l.sent && (!only || only.includes(l.id)));
    const items = []; const dcs = {};
    pick.forEach(l => { const dc = discountFor(l); dcs[l.id] = dc; items.push(...lineItems(l, dc)); });
    if (pick.length) setLines(ls => ls.map(l => (l.id in dcs ? { ...l, sent: { dc: dcs[l.id] } } : l)));
    return items;
  };
  // Review · Add Line — same as Cricket: the current line goes into the cart now, then "Add another line?".
  const addLineToCart = () => {
    if (spOver()) return;
    const last = lines[lines.length - 1];
    if (last && !last.sent && onAddStay) onAddStay(takeUnsent([last.id]));
    setAskLine(true);
  };
  // Add to cart / Checkout — whatever isn't in the cart yet, then back to the Simple Mobile tiles.
  const addToCart = () => {
    if (spOver()) return;
    onDone(takeUnsent());
  };
  const unsentTotal = lines.filter(l => !l.sent).reduce((s, l) => s + (l.invDev ? l.invDev.cost : 0) + smLinePrice(l) - (discountFor(l)?.value || 0), 0);
  const startNextLine = () => { setAskLine(false); setD({ ...blank }); setStep('intake'); };

  // Demo: jump straight to REVIEW with 1 / 3 / 5 sample lines (spec §14 mock data) — a mix of
  // stock / BYOP / typed phones, physical / eSIM / dual SIMs and new / port-in numbers.
  const demoLines = (count) => {
    const p = (id) => (hotspot ? SM_PLANS.find(x => x.cat === 'HOTSPOT').id : id);
    const port = { ...SM_EMPTY_PORT, phone: '3055550198', carrier: 'AT&T', account: '88812345', pin: '4821', first: 'Maria', last: 'Garcia', address: '1200 Brickell Ave', city: 'Miami', state: 'FL', zip: '33131' };
    const base = [
      { imei: '100000012938212', invDev: { skuDesc: 'Samsung Devices', serial: '100000012938212', cost: 101.12 }, byop: false, network: '', simType: 'physical', sim: '89014103061006799913', esim: '', zip: '33178', numberMode: 'new', port: { ...SM_EMPTY_PORT }, plan: p('205105') },
      { imei: '356789104455661', invDev: null, byop: true, network: 'verizon', simType: 'esim', sim: '', esim: 'e8901100000000014009573', zip: '33178', numberMode: 'port', port, plan: p('205102') },
      { imei: '100000012938584', invDev: null, byop: false, network: '', simType: 'physical', sim: '89014103061006799921', esim: '', zip: '33178', numberMode: 'new', port: { ...SM_EMPTY_PORT }, plan: p('205102') },
      { imei: '100000012938213', invDev: { skuDesc: 'Samsung Devices', serial: '100000012938213', cost: 101.12 }, byop: false, network: '', simType: 'esim', sim: '', esim: 'e8901100000000014009581', zip: '33178', numberMode: 'new', port: { ...SM_EMPTY_PORT }, plan: p('205140') },
      { imei: '358421097761234', invDev: null, byop: true, network: 'tmobile', simType: 'physical', sim: '89012608822004471530', esim: '', zip: '33178', numberMode: 'new', port: { ...SM_EMPTY_PORT }, plan: p('205140') },
    ];
    const n = Math.max(1, Math.min(hotspot ? 1 : count, 5 - existing));
    const ls = base.slice(0, n).map((l, i) => ({ ...l, id: 'sml-demo-' + Date.now() + '-' + i, n: existing + i + 1,
      draft: { ...blank, imei: l.invDev ? '' : l.imei, invDev: l.invDev, check: { byop: l.byop, type: l.simType === 'esim' ? 'esim' : 'physical', account: true, network: l.network }, simType: l.simType, esim: l.esim, sim: l.byop ? l.sim : '', setupSim: l.sim, setupZip: l.zip, numberMode: l.numberMode, port: { ...l.port } } }));
    setLines(ls.map(l => ({ ...l, price: carrierPrice(l.plan) }))); setA({ done: true }); setD({ ...blank }); setAskLine(false); setStep('review');
  };

  // ── Tweaks apply live ──────────────────────────────────
  // Changing a Tweaks option updates the screen right away — no reload, no starting over.
  // Options that answer an API call already made (device check, BYOP networks, SIM type,
  // pricing, CHECK INFO) re-apply that answer to the current line on the spot.
  const prevTw = React.useRef(tw);
  React.useEffect(() => {
    const p = prevTw.current; prevTw.current = tw;
    if (p === tw) return;
    const ch = (k) => p[k] !== tw[k];
    const cur = dRef.current;
    const line1 = !addLine && lines.length === 0 && !a.done;

    // Account on the device → skip / show Account Setup for the current first line.
    if (ch('acctResult')) {
      if (tw.acctResult === 'byop') {
        if (cur.check && !cur.check.byop && !hotspot && step !== 'review') { setD({ ...blank, imei: cur.imei, invDev: cur.invDev, unit: cur.unit, phase: 'zip' }); setStep('intake'); }
      } else if (cur.phase && !cur.check) {
        setD({ ...blank, imei: cur.imei, invDev: cur.invDev, unit: cur.unit }); // BYOP in progress → back to a plain IMEI, Continue re-checks
      } else if (cur.check && !cur.check.byop && line1) {
        const account = tw.acctResult === 'has';
        setD(x => ({ ...x, check: { ...x.check, account } }));
        if (account && step === 'account') setStep('setup');
        if (!account && (step === 'setup' || step === 'plan')) setStep('account');
      }
    }
    // Device SIM type → pills, SIM field, SIM Type card update on the current line.
    if (ch('deviceType')) {
      const type = tw.deviceType;
      if (cur.check) {
        setD(x => ({ ...x, check: { ...x.check, type }, simType: type === 'esim' ? 'esim' : 'physical', esim: type === 'esim' ? (x.esim || '89012603' + (x.imei || '').slice(-12).padStart(12, '0')) : x.esim, setupSim: type === 'esim' ? '' : x.setupSim }));
      } else if (cur.phase === 'net') {
        setD(x => ({ ...x, simType: type === 'esim' ? 'esim' : 'physical', sim: '', netMsgClosed: false }));
      }
    }
    // BYOP networks → re-apply the eligibility answer to the open BYOP card.
    if (ch('byopNet') && cur.phase === 'net' && !cur.check) {
      const n = tw.byopNet;
      if (n === 'none') { setD(x => ({ ...x, phase: 'zip', nets: [], network: '' })); bad('Device not eligible'); }
      else if (n === 'timeout') { setD(x => ({ ...x, phase: 'zip', nets: [], network: '' })); bad('Verification timed out. Please try again.'); }
      else { const nets = n === 'both' ? ['verizon', 'tmobile'] : [n]; setD(x => ({ ...x, nets, network: nets.length === 1 ? nets[0] : '', sim: '', simTouched: false, netMsgClosed: false })); }
    }
    // BYOP status message on Device Setup → show the new message again even if it was closed.
    if (ch('byopStatus')) up({ byopMsgClosed: false });
    // CHECK INFO → drop a stale "not found" message.
    if (ch('checkInfo') && tw.checkInfo === 'found' && a.notFound) setA({ notFound: false });
    // Simulated failure → re-price the open Plan step, or update the hotspot mismatch alert.
    if (ch('failure')) {
      if (step === 'plan' && cur.plan) pickPlan(cur.plan, true);
      if (step === 'intake') {
        if (cur.mismatch && tw.failure !== 'wrongDevice' && !(hotspot && tw.acctResult === 'byop')) up({ mismatch: '' });
        if (tw.failure === 'wrongDevice' && cur.check && !cur.check.byop) up({ mismatch: hotspot ? 'notHotspot' : 'isHotspot' });
      }
    }
    // Multi-line discount → Review re-prices.
    // Carrier price → re-price the open Plan step and the Review lines.
    if (ch('actPrice')) {
      if (step === 'plan' && cur.plan) pickPlan(cur.plan, true);
      if (step === 'review' && lines.length) { setLines(ls => ls.map(l => ({ ...l, price: carrierPrice(l.plan) }))); setRepricing(true); setTimeout(() => setRepricing(false), 600); }
    }
    if (ch('discounts') && step === 'review' && lines.length) { setRepricing(true); setTimeout(() => setRepricing(false), 600); }
  }, [tw]);
  // Add Line · Account active lines changed (Tweaks): the order's lines renumber after the account's lines and keep to
  // 5 in total; a line being entered with no room left is dropped (Review). At 5 the Add Line flow can't run, so the
  // account page opens instead — the same as the Add Line tile does at 5 (spec §6).
  const prevExisting = React.useRef(existing);
  React.useEffect(() => {
    if (!addLine || prevExisting.current === existing) return;
    prevExisting.current = existing;
    if (existing >= 5) { if (onAtMax) onAtMax(); return; }
    const room = 5 - existing;
    setLines(ls => ls.slice(0, room).map((l, i) => ({ ...l, n: existing + i + 1 })));
    if (step !== 'review' && lines.length && lines.length >= room) { setD({ ...blank }); setStep('review'); }
  }, [existing]);

  // ── Footer ─────────────────────────────────────────────
  const next = { intake: intakeNext, account: createAccount, setup: setupNext, plan: commitLine }[step];
  const nextOk = { intake: intakeOk, account: acctOk, setup: setupOk, plan: d.pricing === 'ok' && !!d.plan }[step]; // Continue waits for a valid step, like ATT / Verizon
  const back = () => {
    if (step === 'review') return backFromReview();
    if (step === 'plan') { up({ plan: null, pricing: null, pricingErr: '', price: null }); return setStep('setup'); }
    // Back to Device Intake drops the device-check result — Continue checks again.
    const toIntake = () => { up({ stale: true, regFailed: false }); setStep('intake'); };
    if (step === 'setup') return showAcct ? setStep('account') : toIntake();
    if (step === 'account') return toIntake();
    if (lines.length) return setStep('review');
    onCancel();
  };
  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Enter' && step !== 'review' && step !== 'intake' && nextOk && !busy && !detailsId && !askLine && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SELECT') next(); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });

  const c = { idType, setIdType, recheck: () => netCheck(d.zip), d, up, hotspot, lineNo, pills, simPill, lines, byopCap, simErr, imei, changeDevice, clearDevice, chooseNetwork, changeByopZip, blurByopZip, setNumberMode, next: intakeNext,
    a, setA, acctErr, sendLink, checkInfo, portErr, setupSimErr, setupZipErr, plans, pickPlan, setDetails: setDetailsId, discountFor, deleteLine, totals,
    spShown, spOn: spByN, spToggle, spBlocked, existing, repricing, plansErr, byopStatus: tw.byopStatus, isPort };
  const detailsPlan = detailsId && SM_PLANS.find(pl => pl.id === detailsId);
  const spMode = !tw.smartPayFlag ? 'off' : spApproval == null ? 'none' : spApproval >= 1000 ? 'all' : 'one';
  const setSpMode = (v) => { setTw('smartPayFlag', v !== 'off'); setSpApproval(v === 'all' ? 2500 : v === 'one' ? 120 : null); };

  return (
    <div>
      <FlowHead onBack={() => (onHome ? onHome() : onCancel())} title={head.t} sub={head.s}
        step={pre.length + ids.indexOf(step) + 2} steps={steps} carrierId="simple" onChangeCarrier={onChangeCarrier} tr={tr} />
      {tw.smartPayFlag && window.SmartPayActivation && <window.SmartPayActivation approval={spApproval} setApproval={setSpApproval} />}
      <FlowCard>
        {step === 'intake' && <SmIntake c={c} />}
        {step === 'account' && <SmAccount c={c} />}
        {step === 'setup' && <SmSetup c={c} />}
        {step === 'plan' && <SmPlan c={c} />}
        {step === 'review' && <SmReview c={c} />}
        <FlowFooter>
          <BtnGhost onClick={back} disabled={step === 'review' && !!lines[lines.length - 1]?.sent}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{smT('Back')}</span></BtnGhost>
          <div className="flex-1" />
          {step === 'review' ? (
            <>
              {/* Disabled when the account's active lines + this order = 5 (Add Line spec §5–6). No tooltip or
                  message — legacy only disables it (ReviewComponent.vue:207-209). */}
              {!hotspot && (atMax
                ? <span aria-disabled="true" className="opacity-40 pointer-events-none"><ALNeg><span className="w-4 h-4 inline-flex">{Icon.plus}</span>{smT('Add Line')}</ALNeg></span>
                : <ALNeg onClick={addLineToCart}><span className="w-4 h-4 inline-flex">{Icon.plus}</span>{smT('Add Line')}</ALNeg>)}
              <BtnPrimary disabled={!(lines.length > 0 && (unsentTotal > 0 || lines.some(l => l.sent))) || repricing} onClick={addToCart}>{smT('Add to cart')} · {smMoney(unsentTotal)}</BtnPrimary>
            </>
          ) : step === 'account' && a.by === 'customer' ? null : (
            <BtnPrimary disabled={!nextOk} onClick={next}>{smT('Continue')}</BtnPrimary>
          )}
        </FlowFooter>
      </FlowCard>

      {askLine && <SmAddLineDialog onClose={() => setAskLine(false)} onContinue={startNextLine} onCheckout={() => { setAskLine(false); addToCart(); }} />}
      {detailsPlan && <SmPlanDrawer plan={detailsPlan} isSelected={d.plan === detailsId} onClose={() => setDetailsId(null)}
        onSelect={step === 'plan' ? () => { pickPlan(detailsId); setDetailsId(null); } : null} />}
      <GenBusy msg={smT(busy)} />
      <GenToast toast={toast && { ...toast, summary: smT(toast.summary), detail: smT(toast.detail) }} onClose={() => setToast(null)} closeLabel={smT('Dismiss notification')} />

      <SmTwPanel show={showTweaksBtn} title={hotspot ? 'Hotspot Activation demo' : 'Activation demo'}>
        {/* Entry: Add Line tile / Account page footer / New Line Activation (+ Hotspot when the flag is on). */}
        {window.SmAddLineTw && <SmAddLineTw entry={addLine ? (entry === 'tile' ? 'tile' : 'footer') : mode} onEntry={onEntry} hotspot={tw.hotspotFlag !== false || hotspot} />}
        <SmTwHead>Feature flags</SmTwHead>
        <GenTwToggle title="SimpleMobileHotsPotIsEnabled" hint="On shows the Hotspot Activation tile and entry. Off hides them." on={tw.hotspotFlag !== false} onClick={() => setTw('hotspotFlag', tw.hotspotFlag === false)} />
        <GenTwRow title="SmartPay" hint="Off hides the SmartPay bar. Covers 1 = $120 approval, so only one phone fits.">
          <GenTwSelect value={spMode} onChange={setSpMode} options={[['off', 'Off'], ['none', 'On · not checked yet'], ['all', 'On · approval covers all phones'], ['one', 'On · approval covers 1 phone']]} />
        </GenTwRow>
        <SmTwHead>Device Intake — what the device check returns</SmTwHead>
        <GenTwRow title="Account on the device" hint={addLine ? 'Account Setup never shows in Add Line. This only changes the device check result.' : 'Default is the normal flow: the phone already has an account, so Account Setup (Completed By: Clerk / Customer) is skipped. Pick No account, Dummy or BYOP to see Account Setup.'}>
          <GenTwSelect value={tw.acctResult} onChange={v => setTw('acctResult', v)} options={[['has', 'Has account → skips Account Setup (normal)'], ['none', 'No account → shows Account Setup (Completed By)'], ['dummy', 'Dummy account → shows Account Setup (Completed By)'], ['byop', 'Not found → BYOP (stock or typed) → Account Setup']]} />
        </GenTwRow>
        <SmTwSeg title="Device SIM type" hint="Dual adds the SIM Type card on Device Setup. eSIM hides the SIM field." k="deviceType" tw={tw} setTw={setTw} options={[['physical', 'Physical'], ['dual', 'Dual'], ['esim', 'eSIM']]} />
        {!hotspot && <GenTwRow title="BYOP networks" hint="Only used when the device is BYOP. Both = network picker. T-Mobile + eSIM is blocked.">
          <GenTwSelect value={tw.byopNet} onChange={v => setTw('byopNet', v)} options={[['both', 'Verizon and T-Mobile'], ['verizon', 'Verizon only'], ['tmobile', 'T-Mobile only'], ['none', 'Not eligible'], ['timeout', 'Timed out']]} />
        </GenTwRow>}
        {!addLine && <><SmTwHead>Account Setup</SmTwHead>
        <SmTwSeg title="Customer link — CHECK INFO" hint="Customer tab: whether the customer has finished the emailed form." k="checkInfo" tw={tw} setTw={setTw} options={[['found', 'Account found'], ['notYet', 'Not found yet']]} /></>}
        {!hotspot && <><SmTwHead>Device Setup</SmTwHead>
        <SmTwSeg title="BYOP status message" hint="BYOP lines only. Pending / Not eligible keep Continue disabled." k="byopStatus" tw={tw} setTw={setTw} options={[['eligible', 'Eligible'], ['pending', 'Pending'], ['notEligible', 'Not eligible']]} /></>}
        <SmTwHead>Plan & Review</SmTwHead>
        <GenTwRow title="Jump to Review with sample lines" hint="Mix of stock, BYOP and typed phones · physical / eSIM · new number and port-in.">
          <div className="grid grid-cols-3 gap-1.5">
            {(hotspot ? [1] : [1, 3, 5]).map(n => (
              <button key={n} type="button" disabled={n > 5 - existing} onClick={() => demoLines(n)}
                className="h-8 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 hover:border-qp-red hover:text-qp-red disabled:opacity-40 disabled:pointer-events-none transition-colors">{n} line{n > 1 ? 's' : ''}</button>
            ))}
          </div>
        </GenTwRow>
        <SmTwSeg title="Carrier price" hint="The price the carrier returns can differ from the plan card price. Differs = $25.00 ($20.00 for the $25 plan) on Review, the price box and the cart." k="actPrice" tw={tw} setTw={setTw} options={[['same', 'Same as plan card'], ['diff', 'Differs']]} />
        {!hotspot && <SmTwSeg title="Multi-line discount" hint="-$5.00 per line when the order has 2+ lines." k="discounts" tw={tw} setTw={setTw} options={[[false, 'Off'], [true, 'On']]} />}
        <SmTwHead>Errors</SmTwHead>
        <GenTwRow title="Simulate a failure" hint="Shows the matching error at the step where it happens.">
          <GenTwSelect value={tw.failure} onChange={v => setTw('failure', v)} options={[['none', 'None'],
            ['wrongDevice', hotspot ? 'Device intake · not a hotspot device' : 'Device intake · hotspot device entered'], ['otherBrand', 'Device intake · other brand'], ['active', 'Device intake · already active'], ['pastDue', 'Device intake · past due'], ['diffAccount', 'Device intake · different account (line 2+ · line 1 account from device check or CHECK INFO)'], ['unlinkFail', 'Device intake · unlink fails'],
            ...(hotspot ? [] : [['regFail', 'BYOP · registration fails'], ['regError', 'BYOP · registration call error']]), ...(addLine ? [] : [['acctFail', 'Account Setup · create fails (Duplicate email)'], ['sendFail', 'Account Setup · send link fails (Email delivery failed)']]),
            ['pricing', 'Plan · carrier pricing error'], ['pricingNoTotal', 'Plan · no total returned'], ['pricingCall', 'Plan · pricing call fails'], ['plansEmpty', 'Plan · no plans returned'], ['plansFail', 'Plan · plan list fails']]} />
        </GenTwRow>
      </SmTwPanel>
    </div>
  );
}

window.SimpleActivation = SimpleActivation;
