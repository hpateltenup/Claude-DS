// Tracfone (TracFone by Verizon) — Account Lookup.
// Spec: TRACFONE-ACCOUNT-LOOKUP-FINAL-SPEC.md (legacy behaviour + the 16 decisions of 16 Dec, P1–P16).
// Layout follows Simple Mobile's Account Lookup (same TracFone family): CARRIER · LOOKUP · VERIFY · ACCOUNT.
//   LOOKUP  = one "Phone Number or ESN" entry + keypad (type found from the length: 10 = phone / LINE, 15–18 = ESN / HANDSET).
//   VERIFY  = one-time code (6 digits, Send Code + 90 s cooldown) → PIN (4 digits) → stop box (12432).
//   ACCOUNT = Account Information card · Devices (one card per line, its own actions) · Add a Device · order + attestation.
// Make Payment (Yes on a line) and Reactivation (plan click) price the order; Add to cart puts "TracfoneByVZ rtr" in the
// common QPAY cart (P11, no invoice redirect). Outcomes come from test numbers (last 4 digits) or the Tweaks panel.

const TFAL_TW_DEFAULTS = {
  lookup: 'found',        // found · notFound · error
  device: 'phone',        // phone · internet
  esnPhone: 'yes',        // ESN lookup: the answer has a phone number (yes) or not (no → PIN box, P1)
  sendCode: 'ok',         // ok · fail · pin (12431 / 12503 → PIN box)
  customer: 'ok',         // ok · fail (P6)
  rePlans: 'ok',          // ok · empty · error
  estimate: 'tax',        // tax · fees · fail
  validation: 'ok',       // ok · noExt · fail
  cart: 'ok',             // ok · fail
  line1: 'ACTIVE',        // status of the looked-up line (line 1): ACTIVE · SUSPENDED
};
// Test numbers — the last 4 digits of the phone number or ESN pick the case (no Tweaks panel needed).
const TFAL_TEST = [
  ['0000', 'Account not found', { lookup: 'notFound' }],
  ['1001', 'Internet device → PIN only', { device: 'internet' }],
  ['1003', 'Code not available → PIN', { sendCode: 'pin' }],
  ['1004', 'Account fails to load', { customer: 'fail' }],
  ['2002', 'No plans (Change Plan · Reactivate)', { rePlans: 'empty' }],
  ['2003', 'Plan list error', { rePlans: 'error' }],
  ['2004', 'Price check fails', { estimate: 'fail' }],
  ['2005', 'Price with fees + discount', { estimate: 'fees' }],
  ['2006', 'Final check fails', { validation: 'fail' }],
  ['2008', 'Looked-up line suspended (Change Plan tile)', { line1: 'SUSPENDED' }],
  ['2009', 'Every line status (9 lines)', { allStatus: true }],
];
const tfalByNumber = (v) => { const t = TFAL_TEST.find(x => (v || '').length >= 10 && v.endsWith(x[0])); return t ? t[2] : {}; };
// Codes / PINs to type on VERIFY.
const TFAL_CODES = { code: '123456', pin: '1234', pinStop: '0000' };
const TFAL_DEV_TYPES = [{ value: 'smartphone', label: 'Smartphone', sub: 'Add a new phone line to this account.' }, { value: 'internet', label: 'Internet', sub: 'Add a home internet line to this account.' }];
const TFAL_INACTIVE = ['INACTIVE', 'PASTDUE', 'PAST_DUE', 'EXPIRED', 'DEACTIVATED', 'SUSPENDED'];
const tfalWords = (s) => String(s || '').toLowerCase().split(/[_\s]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
const tfalStatus = (s) => (String(s).toUpperCase() === 'PASTDUE' ? 'Past Due' : tfalWords(s));
const tfalDash = (d) => { const s = String(d || ''); return /^\d{10}$/.test(s) ? s.slice(0, 3) + '-' + s.slice(3, 6) + '-' + s.slice(6) : s; };
const TFAL_ATTEST = 'I have read the following information to the customer. I agree to the cancellation policy. Service plan and airtime top-ups are non-refundable. All sales are final.';

// v1/device/details + v1/customer/by-phone — mock answer. Line 1 = the looked-up device.
function tfalAccount(t, by, typed) {
  const esnNoPhone = by === 'esn' && t.esnPhone === 'no';
  const phone = by === 'phone' ? typed : esnNoPhone ? '' : '3055550188';
  const base = (phone || '3055550100').slice(0, 6);
  const internet = t.device === 'internet';
  const devices = [
    { deviceModel: internet ? 'Tracfone Home Internet' : 'Samsung Galaxy A15 5G', phoneNumber: phone, status: t.line1 || 'ACTIVE', deviceType: internet ? 'INTERNET' : 'SMARTPHONE',
      imei: by === 'esn' ? typed : '356938035643809', sim: '89148000005678901234', currentPlan: { name: 'Tracfone $30 10GB Plan', carrierProductCode: 'TFRTR2SPHU0030', productCode: '205172', amount: 30 } },
    // Demo account covers every case: lines 1–3 active (Make Payment / Change Plan on all three; Upgrade / Change SIM on
    // 1–2, line 3 is eSIM), lines 4–5 inactive (Reactivate).
    { deviceModel: 'moto g play 2024', phoneNumber: base + '2047', status: 'ACTIVE', deviceType: 'SMARTPHONE',
      imei: '351234567890123', sim: '89148000001122334455', currentPlan: { name: 'Tracfone $40 20GB Plan', carrierProductCode: 'TFRTR1SPHU0040', productCode: '205173', amount: 40 } },
    { deviceModel: 'Apple iPhone 12', phoneNumber: base + '3391', status: 'ACTIVE', deviceType: 'SMARTPHONE',
      imei: '353456789012345', sim: 'E89148000009876543210', currentPlan: { name: 'Tracfone $30 10GB Plan', carrierProductCode: 'TFRTR2SPHU0030', productCode: '205172', amount: 30 } },
    { deviceModel: 'Samsung Galaxy A03s', phoneNumber: base + '4182', status: 'PAST_DUE', deviceType: 'SMARTPHONE',
      imei: '354567890123456', sim: '89148000003344556677', currentPlan: { name: 'Tracfone $40 20GB Plan', carrierProductCode: 'TFRTR1SPHU0040', productCode: '205173', amount: 40 } },
    { deviceModel: 'moto g 5G (2023)', phoneNumber: base + '5520', status: 'SUSPENDED', deviceType: 'SMARTPHONE',
      imei: '355678901234567', sim: '89148000005566778899', currentPlan: { name: 'Tracfone $30 10GB Plan', carrierProductCode: 'TFRTR2SPHU0030', productCode: '205172', amount: 30 } },
    // Tweak "every line status" (…2009): one more line per remaining status + an internet line.
    ...(t.allStatus ? [
      { deviceModel: 'Tracfone 5G Home Internet Gateway', phoneNumber: base + '6610', status: 'ACTIVE', deviceType: 'INTERNET',
        imei: '357183704447746', sim: '89148000004598262665', currentPlan: { name: 'Tracfone 5G Home Internet', carrierProductCode: 'TFHINT0050', productCode: '205190', amount: 50 } },
      { deviceModel: 'Samsung Galaxy A14', phoneNumber: base + '7731', status: 'EXPIRED', deviceType: 'SMARTPHONE',
        imei: '356789012345678', sim: '89148000007788990011', currentPlan: { name: 'Tracfone $30 10GB Plan', carrierProductCode: 'TFRTR2SPHU0030', productCode: '205172', amount: 30 } },
      { deviceModel: 'moto g stylus', phoneNumber: base + '8842', status: 'DEACTIVATED', deviceType: 'SMARTPHONE',
        imei: '357890123456789', sim: '89148000008899001122', currentPlan: { name: 'Tracfone $40 20GB Plan', carrierProductCode: 'TFRTR1SPHU0040', productCode: '205173', amount: 40 } },
      { deviceModel: 'Apple iPhone 11', phoneNumber: base + '9953', status: 'INACTIVE', deviceType: 'SMARTPHONE',
        imei: '358901234567890', sim: '89148000009900112233', currentPlan: { name: '', carrierProductCode: '', productCode: '', amount: 0 } },
    ] : []),
  ];
  return { identifier: typed, phone, deviceType: devices[0].deviceType, status: devices[0].status, availableNetwork: 'Verizon',
    billingAccountId: '8800123456', firstName: 'Maria', zip: '33135', usedLines: devices.filter(d => !TFAL_INACTIVE.includes(d.status)).length, devices };
}
// v1/product/qualification for the line's IMEI (Reactivation) — every plan returned is shown (no category filter).
const TFAL_RE_PLANS = [
  ...TF_PRODUCTS.map((p, i) => ({ ...p, name: p.name.replace('(Activation) ', ''), ...(i === 0 ? { autoPay: '$25/mo with Auto-Refill' } : {}) })),
  { id: 14160, name: 'Tracfone $199 Annual 20GB Plan /365 days', productCode: '205180', carrierProductCode: 'TFRTRANSPHU0199', planLenght: '365', amount: 199, data: '20GB', talk: 'Unlimited', text: 'Unlimited',
    abbreviatedDescription: ['Tracfone $199 Unlimited Talk and Text, 20GB of Data / 365 Days'], fullDescription: ['20 GB of plan data every 30 days', 'Mexico & Canada usage included'] },
];

// Tracfone feature flags — one store shared by the hub tiles, the account page and the Tweaks (a flag error = Off).
let tfFlagState = { fChangePlan: true, fUpgrade: true, fSim: true, fInternet: true };
const tfFlagSubs = new Set();
function useTfFlags() {
  const [, bump] = React.useState(0);
  React.useEffect(() => { const f = () => bump(x => x + 1); tfFlagSubs.add(f); return () => { tfFlagSubs.delete(f); }; }, []);
  return [tfFlagState, (k, v) => { tfFlagState = { ...tfFlagState, [k]: v }; tfFlagSubs.forEach(f => f()); }];
}
const TF_FLAG_ROWS = [
  ['TracfonebyvzChangePlanIsEnabled', 'fChangePlan', 'Change Plan tile + line menu item.'],
  ['TracfonebyvzPhoneUpgradeIsEnabled', 'fUpgrade', 'Upgrade Phone tile + line menu item.'],
  ['TracfonebyvzSimChangeIsEnabled', 'fSim', 'Change SIM tile + line menu item.'],
  ['TracfoneByVzInternetIsEnabled', 'fInternet', 'Add a Device · Internet choice (Off = Smartphone only).'],
];
// Service tiles that start with the same LOOKUP + VERIFY (Simple Mobile pattern). pick = what is chosen after VERIFY.
const TFAL_SVC = {
  accountLookup: { title: 'Account Lookup' },
  addDevice: { title: 'Add a Device', sub: 'Add a smartphone or internet line to the account', pick: 'ACCOUNT', step: 'ADD DEVICE' }, // pick step = the account (green card) + device type, as legacy's account page
  simChange: { title: 'Change SIM', sub: 'Move the line to a new SIM', pick: 'LINE', step: 'CHANGE SIM' },
  changePlan: { title: 'Change Plan', sub: 'Upgrade or switch plan', pick: 'LINE', step: 'CHANGE PLAN' }, // same title / sub as Simple Mobile (tr.planChange*)
  upgrade: { title: 'Upgrade Phone', sub: 'Move the line to a new device', pick: 'LINE', step: 'UPGRADE' },
};
// Which lines a line service can use — the same rule as the account page's Manage line menu.
const tfalPhysical = (d) => !String(d.sim || '').toLowerCase().startsWith('e') && !/INTERNET/i.test(d.deviceType);
const tfalLineOff = (d) => TFAL_INACTIVE.includes(String(d.status).toUpperCase());
const tfalLineFor = (k, d) => !tfalLineOff(d) && (k === 'changePlan' || ((k === 'simChange' || k === 'upgrade') && tfalPhysical(d)));
const tfalWhyNot = (k, d) => tfalLineOff(d) ? 'Inactive line' : /INTERNET/i.test(d.deviceType) ? 'Internet line' : String(d.sim || '').toLowerCase().startsWith('e') ? 'eSIM line' : '';

function TracfoneAccountLookup({ tr, kind: kind0 = 'accountLookup', showTweaksBtn, onCancel, onChangeCarrier, onAdd, onDone, onHome }) {
  const [flags, setFlag] = useTfFlags();
  const [kind, setKind] = React.useState(kind0);
  const [fromAccount, setFromAccount] = React.useState(false); // service opened from the account page (LOOKUP + VERIFY skipped)
  const [picked, setPicked] = React.useState(null);            // line index · 'smartphone' · 'internet'
  const [pickShown, setPickShown] = React.useState(false);
  const DS = window.QpayDesignSystem_d083ea || {};
  const carrierObj = CARRIERS.find(c => c.id === 'tracfone');
  const [twBase, setTwBaseState] = React.useState({ ...TFAL_TW_DEFAULTS });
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

  const [stage, setStage] = React.useState('lookup'); // lookup · verify · account · pick · svc
  // ── LOOKUP ──
  const [entry, setEntry] = React.useState('');
  const [touched, setTouched] = React.useState(false);
  const [lookAlert, setLookAlert] = React.useState(null);
  const by = smDetectBy(entry);
  const tw = { ...twBase, ...flags, ...tfalByNumber(entry) };
  const [paused, setPaused] = React.useState(true);
  React.useEffect(() => { setPaused(false); const t = setTimeout(() => setPaused(true), 900); return () => clearTimeout(t); }, [entry]);
  const fieldErr = touched && (!entry || paused) ? smLookupIssue(entry) : '';
  const setVal = (v) => { setLookAlert(null); setAcct(null); setTouched(true); setEntry(smDigits(v, 18)); };
  const press = (k) => setVal(k === 'del' ? entry.slice(0, -1) : entry + k);
  const [acct, setAcct] = React.useState(null);

  // ── VERIFY ──
  const [mode, setMode] = React.useState('code');   // code · pin · stop · custFail
  const [sent, setSent] = React.useState(false);
  const [left, setLeft] = React.useState(0);
  const [code, setCode] = React.useState('');
  const [wrong, setWrong] = React.useState(0);
  const [pin, setPin] = React.useState('');
  const [vErr, setVErr] = React.useState('');
  const [pinBad, setPinBad] = React.useState(false); // red PIN boxes only after a PIN try (not for the code message carried over)
  const [otpKey, setOtpKey] = React.useState(0);
  React.useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(n => n - 1), 1000); return () => clearTimeout(t); }, [left]);

  // Begin verification (Simple Mobile flow): look up (once), then VERIFY opens with the code already sent —
  // or on the PIN for an internet device / an ESN with no phone number (P1 / P16).
  const startVerify = (ac) => {
    setSent(false); setLeft(0); setCode(''); setWrong(0); setPin(''); setPinBad(false); setVErr(''); setPinWhy(null); setOtpKey(k => k + 1);
    if (ac.deviceType === 'INTERNET' || !ac.phone) { setMode('pin'); setStage('verify'); return; }
    setMode('code'); setStage('verify'); sendCode(true);
  };
  const runLookup = () => {
    if (!by) { setTouched(true); return; }
    if (acct) return startVerify(acct);
    wait('Validating', 800, () => {                 // v1/device/details?identifier=…&category=LINE|HANDSET
      if (tw.lookup === 'notFound') return setLookAlert({ title: 'Account not Found' });
      if (tw.lookup === 'error') return setLookAlert({ title: 'Error fetching device type. Please try again.' }); // one message (P3)
      const ac = tfalAccount(tw, by, entry);
      setAcct(ac); startVerify(ac);
    });
  };
  React.useEffect(() => {
    if (stage !== 'lookup') return;
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter') { runLookup(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });
  // Back keeps the looked-up account: LOOKUP shows the Matched line card and Begin verification goes straight on (Simple Mobile).
  const backToLookup = () => { setStage('lookup'); clearOrder(); setReIdx(null); setVErr(''); setMenu(null); setKind(kind0); setFromAccount(false); setPicked(null); };

  // Code → PIN: the reason shows as Simple Mobile's warn notice above the PIN boxes (not as a field error).
  const [pinWhy, setPinWhy] = React.useState(null);
  const toPin = (msg, tooMany) => { setMode('pin'); setPin(''); setPinBad(false); setVErr(''); setOtpKey(k => k + 1);
    setPinWhy(tooMany ? { title: 'Too many incorrect codes', body: 'Ask the customer for their 4-digit account PIN instead. Carrier message: ' + msg }
      : { title: 'Text code unavailable', body: 'The carrier couldn\u2019t send a code to this number. Ask the customer for their 4-digit account PIN instead. Carrier message: ' + msg }); };
  const sendCode = (first) => {
    if (left > 0 && first !== true) return;
    wait('Sending Verification Code', 800, () => {  // v1/otp/generate
      setLeft(90);                                   // the cooldown starts after every Send Code, success or error
      if (tw.sendCode === 'pin') return toPin('Mock carrier message: a verification code can’t be sent to this number.'); // leading code removed (§5.5)
      if (tw.sendCode === 'fail') return setVErr('Mock carrier message: the verification code could not be sent.');
      setSent(true); setWrong(0); setCode(''); setVErr(''); setOtpKey(k => k + 1);
    });
  };
  const customerLookup = () => wait('Looking up customer...Please wait', 900, () => { // v1/customer/by-phone
    if (tw.customer === 'fail') { setMode('custFail'); return; }
    setOpenLines(new Set(acct.devices.map((d, i) => i).filter(i => i === 0 || TFAL_INACTIVE.includes(String(acct.devices[i].status).toUpperCase()))));
    if (kind === 'accountLookup') return setStage('account');
    // Service tiles: the line (or device type) is picked next — chosen for the dealer when only one qualifies.
    const opts = pickOptions(kind);
    if (opts.length === 1 && kind === 'addDevice') return openDevice(opts[0]);            // Internet flag off → Smartphone opens at once
    if (kind === 'changePlan') {
      // Change Plan tile: the looked-up line (phone → that phone, ESN → that IMEI). Active → Change Plan at once;
      // inactive → stop message. No match (not expected) → the line pick below as fallback.
      const li = acct.devices.findIndex(d => (by === 'esn' ? d.imei === entry : smDigits(d.phoneNumber || '', 10) === entry));
      if (li >= 0) { setPicked(li); setPickShown(false); if (!tfalLineOff(acct.devices[li])) openChangePlan(li); return setStage('svc'); }
      if (opts.length === 1) { setPicked(opts[0]); setPickShown(false); openChangePlan(opts[0]); return setStage('svc'); } // one active line → picked (C6)
    }
    if (opts.length === 1) { setPicked(opts[0]); setPickShown(false); return setStage('svc'); }
    setPicked(null); setPickShown(true); setStage('pick');
  });
  const pickOptions = (k) => k === 'addDevice' ? ['smartphone', ...(tw.fInternet ? ['internet'] : [])] : acct.devices.map((d, i) => i).filter(i => tfalLineFor(k, acct.devices[i]));
  // From the account page: Manage line ▾ / Add a Device ▾ open the same service flow with the line / type already chosen.
  // Add a Device → Internet opens the Broadband flow (same step screens, spec §16) for this account; exit comes back here.
  // Add a Device → Smartphone opens New Line Activation, → Internet opens Broadband — both in account mode.
  const [bbOpen, setBbOpen] = React.useState(null);      // null · 'internet' · 'smartphone'
  const [bbKey, setBbKey] = React.useState(0);
  const openDevice = (p) => { clearOrder(); setMenu(null); setBbKey(k => k + 1); setBbOpen(p); };
  // Back out of Add a Device (header back, or Back on its first step) → the previous step, as AT&T: the tile's ACCOUNT / device
  // type step (LOOKUP when that step was skipped), or the account page when it was opened from Manage account ▾.
  const exitInternet = () => { setBbOpen(null); if (kind !== 'addDevice') return setStage('account'); if (pickShown) return setStage('pick'); backToLookup(); };
  const openSvc = (k, p) => { if (k === 'addDevice') return openDevice(p); clearOrder(); setMenu(null); setKind(k); setPicked(p); setFromAccount(true); setPickShown(false); setStage('svc'); };
  const toAccount = () => { setKind('accountLookup'); setFromAccount(false); setPicked(null); setStage('account'); };
  const svcBack = () => { setReIdx(null); clearOrder(); return fromAccount ? toAccount() : pickShown ? setStage('pick') : backToLookup(); };
  const checkCode = () => {
    if (!sent || code.length !== 6) return;
    wait('Validating Verification Code', 800, () => { // v1/otp/validate
      setOtpKey(k => k + 1); const v = code; setCode('');
      if (v === TFAL_CODES.code) { setVErr(''); return customerLookup(); }
      const n = wrong + 1; setWrong(n);
      if (n >= 3) return toPin('Mock carrier message: the verification code is invalid.', true); // 3rd wrong code → PIN box
      setVErr('Mock carrier message: the verification code is invalid.');
    });
  };
  const enterPin = () => {
    if (pin.length !== 4) return;                    // Enter / button only with 4 digits (P5)
    wait('Validating Pin', 800, () => {              // v1/otp/validate-pin
      setOtpKey(k => k + 1); const v = pin; setPin('');
      if (v === TFAL_CODES.pin) { setVErr(''); return customerLookup(); }
      if (v === TFAL_CODES.pinStop) { setVErr(''); return setMode('stop'); }        // 12432 → stop box
      setPinBad(true); setVErr('Incorrect PIN');                                     // wrong PIN → retry (P4)
    });
  };

  // ── ACCOUNT · order ──
  const [payIdx, setPayIdx] = React.useState(null);   // line on Make Payment "Yes"
  const [reIdx, setReIdx] = React.useState(null);     // line in the plan screen (Reactivation or Change Plan)
  const [planKind, setPlanKind] = React.useState('reactivate'); // reactivate · changePlan — same screen, own texts (Change Plan spec §5)
  const [cpStep, setCpStep] = React.useState('change');          // Change Plan: CHANGE (pick + price check) · CONFIRM (current → new, price, checkbox)
  const [rePlans, setRePlans] = React.useState(null); // null = loading
  const [rePlan, setRePlan] = React.useState(null);
  const [details, setDetails] = React.useState(null);
  const [est, setEst] = React.useState(null);         // { base, fees:[], fee, discount, total }
  const [estErr, setEstErr] = React.useState('');
  const [terms, setTerms] = React.useState(false);
  const [menu, setMenu] = React.useState(null);      // line index · 'add'
  const [openLines, setOpenLines] = React.useState(new Set());
  function clearOrder() { setPayIdx(null); setRePlan(null); setEst(null); setEstErr(''); setTerms(false); }
  const idOf = (line) => (line && line.phoneNumber) || (acct && acct.phone) || ''; // line phone → account phone → verification phone (P12)
  const price = (line, plan, keepTerms) => {
    setEst(null); setEstErr(''); if (!keepTerms) setTerms(false);
    if (!idOf(line)) return bad('This line has no phone number on the account, so the order cannot be priced. Select another line or look the customer up again.');
    wait('Validating', 800, () => {                  // v1/payment/estimate
      if (tw.estimate === 'fail') { setEstErr('Plan estimation failed.'); return; } // P9: error, Add to cart blocked, old price cleared
      const base = Number(plan.amount) || 0;
      if (tw.estimate === 'fees') {
        const fees = [{ d: 'E911 Fee', a: 0.75 }, { d: 'Regulatory Recovery Fee', a: 1.2 }];
        const discount = 5;
        return setEst({ base, fees, discount, total: Math.round((base + 1.95 - discount) * 100) / 100 });
      }
      const fee = Math.round(base * 0.08 * 100) / 100;
      setEst({ base, fees: [{ d: 'Fee', a: fee }], discount: 0, total: Math.round((base + fee) * 100) / 100 });
    });
  };
  const makePayment = (i, yes) => {
    if (!yes) { if (payIdx === i) clearOrder(); return; }
    clearOrder(); setPayIdx(i); price(acct.devices[i], acct.devices[i].currentPlan);
  };
  // Reactivation and Change Plan share the plan screen: v1/product/qualification by the line's IMEI, every plan shown.
  const openReactivate = (i, k = 'reactivate') => {
    clearOrder(); setPlanKind(k); setCpStep('change'); setReIdx(i); setRePlans(null);
    later(900, () => {                               // v1/product/qualification (plain loader → loading state first, P13)
      if (tw.rePlans === 'error') { bad('Fetching Brand Products. Error: Request failed with status code 500'); return setRePlans([]); }
      setRePlans(tw.rePlans === 'empty' ? [] : TFAL_RE_PLANS);
    });
  };
  const closeReactivate = () => { clearOrder(); setReIdx(null); };
  const openChangePlan = (i) => openReactivate(i, 'changePlan');
  const isCP = reIdx != null && planKind === 'changePlan';
  // Manage account ▾ items (footer) — the same line rules as before; one qualifying line opens at once.
  const lineOpt = (i) => ({ v: i, label: 'Line ' + (i + 1) + ' · ' + (acct.devices[i].phoneNumber ? smFmtPhone(acct.devices[i].phoneNumber) : '—') });
  const linesWhere = (fn) => (acct ? acct.devices.map((d, i) => i).filter(i => fn(acct.devices[i])) : []);
  const acctItems = !acct ? [] : [
    { k: 'pay', label: 'Make Payment', icon: Icon.refill, opts: linesWhere(d => !tfalLineOff(d) && !!d.currentPlan.productCode).map(lineOpt) },
    ...(tw.fChangePlan ? [{ k: 'changePlan', label: 'Change Plan', icon: Icon.plan, opts: linesWhere(d => tfalLineFor('changePlan', d)).map(lineOpt) }] : []),
    ...(tw.fUpgrade ? [{ k: 'upgrade', label: 'Upgrade Phone', icon: <i className="pi pi-mobile text-[15px] leading-none" aria-hidden="true"></i>, opts: linesWhere(d => tfalLineFor('upgrade', d)).map(lineOpt) }] : []),
    ...(tw.fSim ? [{ k: 'simChange', label: 'Change SIM', icon: Icon.sim, opts: linesWhere(d => tfalLineFor('simChange', d)).map(lineOpt) }] : []),
    { k: 'reactivate', label: 'Reactivate', icon: Icon.activate, opts: linesWhere(d => tfalLineOff(d)).map(lineOpt) },
    { k: 'addDevice', label: 'Add a Device', icon: Icon.plus, opts: [{ v: 'smartphone', label: 'Smartphone', icon: Icon.phone }, ...(tw.fInternet ? [{ v: 'internet', label: 'Internet', icon: Icon.wifi }] : [])] },
  ].filter(it => it.opts.length > 0);
  const runItem = (k, v) => {
    setMenu(null); clearOrder(); setReIdx(null);                             // opening an item clears a half-built order
    if (k === 'pay') { setPayIdx(v); price(acct.devices[v], acct.devices[v].currentPlan); return; }
    if (k === 'reactivate') return openReactivate(v);
    if (k === 'changePlan') return openChangePlan(v);                         // same page: Devices hidden, Back shown (§1)
    openSvc(k, v);
  };
  // More than one option → the choice opens in the right-side drawer (same drawer as Confirm service address / Plan details).
  const [sheet, setSheet] = React.useState(null);    // { k, pick }
  const pickItem = (it) => { if (it.opts.length === 1) return runItem(it.k, it.opts[0].v); setMenu(null); setSheet({ k: it.k, pick: null }); };
  const sheetItem = sheet && acctItems.find(x => x.k === sheet.k);
  const sheetGo = () => { const { k, pick } = sheet; setSheet(null); runItem(k, pick); };
  const pickRePlan = (p) => { const same = rePlan && rePlan.id === p.id; setRePlan(p); price(acct.devices[reIdx], p, same); }; // same card again → re-priced, tick kept (Q-11)

  const orderLine = acct ? (reIdx != null ? acct.devices[reIdx] : payIdx != null ? acct.devices[payIdx] : null) : null;
  const orderPlan = reIdx != null ? rePlan : orderLine ? orderLine.currentPlan : null;
  const canAdd = !!est && !estErr && terms && est.total > 0 && !busy;
  const addToCart = () => {
    if (!canAdd) return;
    const isRe = reIdx != null && planKind === 'reactivate';
    wait('Validating', 800, () => {                  // v1/payment/redemption-validation | reactivation-validation
      if (tw.validation === 'noExt') return bad('Order validation failed: no external ID returned.');
      if (tw.validation === 'fail') return bad('Order validation failed.'); // P10: always stops the order
      wait('Loading...', 600, () => {
        if (tw.cart === 'fail') return bad('An unexpected error occurred.');
        const phone = idOf(orderLine);
        const request = { ExternalId: 'EXT-' + Date.now().toString().slice(-8), Identifier: phone, Category: 'Line', BillingAccountNumber: acct.billingAccountId,
          PlanCode: orderPlan.carrierProductCode || orderPlan.productCode, Sim: acct.devices[0].sim, ZipCode: acct.zip, Language: 0, PhoneNumber: phone,
          QpayProductCode: orderPlan.productCode, PlanAmount: est.base - est.discount, Payment: { totalAmount: est.total, convenienceFee: 0 } };
        onAdd({ cat: 'service', group: 'TracfoneByVZ rtr', title: orderPlan.name, sub: (isRe ? 'Reactivation' : isCP ? 'Change Plan' : 'Make Payment') + ' · ' + smFmtPhone(phone), price: est.total, icon: Icon.refill,
          meta: { carrier: carrierObj, noTax: true, noCarrierFee: true, tracfone: { kind: isRe ? 'reactivation' : 'redemption', request } } });
        onDone();
      });
    });
  };

  // ── Tweaks: apply at once on VERIFY (mode) ──
  const svc = TFAL_SVC[kind];
  const steps = [{ n: 1, label: 'CARRIER' }, { n: 2, label: 'LOOKUP' }, { n: 3, label: 'VERIFY' },
    // Reactivation picks a plan again, so PLAN joins the stepper while it is open (as Cricket's plan change from lookup).
    ...(kind === 'accountLookup' ? [{ n: 4, label: 'ACCOUNT' }, ...(isCP ? [{ n: 5, label: 'CHANGE' }, { n: 6, label: 'CONFIRM' }] : reIdx != null ? [{ n: 5, label: 'PLAN' }] : payIdx != null ? [{ n: 5, label: 'PAYMENT' }] : [])] : kind === 'changePlan' ? [...(pickShown ? [{ n: 4, label: svc.pick }] : []), { n: pickShown ? 5 : 4, label: 'CHANGE' }, { n: pickShown ? 6 : 5, label: 'CONFIRM' }]
      : kind === 'addDevice' ? [{ n: 4, label: svc.pick }] // the Smartphone / Internet flow continues this stepper
      : [{ n: 4, label: svc.pick }, { n: 5, label: svc.step }])];
  const cpConfirm = isCP && cpStep === 'confirm' ? 1 : 0;
  const stepN = stage === 'account' && (reIdx != null || payIdx != null) ? 5 + cpConfirm : stage === 'svc' && kind === 'changePlan' ? (pickShown ? 5 : 4) + cpConfirm : { lookup: 2, verify: 3, account: 4, pick: 4, svc: 5 }[stage];
  const backBtn = (fn, label = 'Back') => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{label}</span></BtnGhost>;
  const otp = (len, invalid, onVal, onEnter, disabled) => (
    <div className={disabled ? 'opacity-50 pointer-events-none' : ''} aria-disabled={disabled || undefined}
      onChange={(e) => onVal(Array.from(e.currentTarget.querySelectorAll('.qp-otp input')).map(i => i.value).join(''))}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } }}>
      {DS.VInputOtp && React.createElement(DS.VInputOtp, { key: otpKey + ':' + len + ':' + (disabled ? 'off' : 'on'), length: len, integerOnly: true, mask: len === 4, size: 'large', invalid, autoFocus: !disabled })}
    </div>
  );
  const errLine = (t) => t ? <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in" role="alert"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{t}</div> : null;
  const F = ({ label, children, mono }) => (
    <div className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{label}</div><div className={'text-[13px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div></div>
  );
  // Line status → design-system VBadge (variant "tag") severity, one colour per status:
  // Active = success · Past Due = warn · Suspended = danger · Expired = caution · Inactive / Deactivated / other = secondary.
  const badge = (status) => { const u = String(status || '').toUpperCase();
    const sev = u === 'ACTIVE' ? 'success' : (u === 'PAST_DUE' || u === 'PASTDUE') ? 'warn' : u === 'SUSPENDED' ? 'danger' : u === 'EXPIRED' ? 'caution' : 'secondary';
    return DS.VBadge ? <DS.VBadge variant="tag" severity={sev} value={tfalStatus(status) || '—'} /> : tfalStatus(status); };
  const shownPhone = acct ? tfalDash(acct.phone) : '';

  // Price — Simple Mobile's shared SmPriceBox (rows add up here: spec §9). Sale Type sits as the box heading.
  const breakdown = est && orderPlan && (
    <SmPriceBox totalLabel="Total Payment" total={est.total}
      rows={[{ heading: 'Sale Type · TracFone by Verizon' }, { label: orderPlan.name, value: est.base }, ...est.fees.map(f => ({ label: f.d, value: f.a })), { label: 'Discount', value: est.discount ? -est.discount : 0 }]} />
  );
  const orderBlock = orderPlan && (est || estErr) && (
    <div className="mt-5 flex flex-col gap-3 anim-in">
      {estErr ? <TFMsg severity="error"><span>{estErr}</span><button type="button" onClick={() => price(orderLine, orderPlan)} className="ml-1.5 font-semibold text-qp-red hover:underline">Retry</button></TFMsg> : breakdown}
      {!estErr && <Disclosure review terms="" acked={terms} onAck={setTerms} label={TFAL_ATTEST} />}
    </div>
  );

  // Plan screen (Reactivation / Change Plan) — on the account page, or as the CHANGE PLAN step of the Change Plan tile.
  // Change Plan = the other carriers' CHANGE · CONFIRM (Cricket / GenMobile / Simple Mobile): plans first, then Current → New
  // with the price and the checkbox. Tracfone has no effective date / next-bill amounts (legacy) — none shown.
  const cardOf = (p) => { const term = String(p.planLenght == null ? '' : p.planLenght).trim() ? '/ ' + String(p.planLenght).trim() : '';
    return { id: p.id, name: p.name, price: Number(p.amount) || 0, perLabel: term || ' ', perks: [...(p.autoPay ? [p.autoPay] : []), ...[].concat(p.abbreviatedDescription || [])], talk: p.talk || '-', text: p.text || '-', data: p.data || '-' }; };
  const isCurOf = (p, cur) => (p.carrierProductCode && p.carrierProductCode === cur.carrierProductCode) || (p.productCode && p.productCode === cur.productCode);
  const cpConfirmScreen = (onBack) => {
    const cur = acct.devices[reIdx].currentPlan;
    const curP = (rePlans || []).find(p => isCurOf(p, cur)) || { id: 'cur', name: cur.name || 'Not Specified', amount: cur.amount, planLenght: '', data: '-', talk: '-', text: '-' };
    const same = rePlan && isCurOf(rePlan, cur);
    const label = (t, red) => <div className={'self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] mb-2 ' + (red ? 'text-qp-red' : 'text-text-3')}>{t}</div>;
    return (
      <div className="mt-5 anim-in">
        {/* Same confirmation as Cricket / GenMobile / Simple Mobile: Current plan → New plan; same plan = "No plan change". */}
        <StepHeading title={tr.cpConfirmTitle || 'Change plan confirmation'} sub={tr.cpConfirmSub || 'Confirm the switch before adding it to the cart'} />
        {!same ? (
          <div className="grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
            {label('Current plan')}<div />{label('New plan', true)}
            <window.PlanCardDetailed plan={cardOf(curP)} current onDetails={curP.id !== 'cur' ? () => setDetails(curP) : undefined} />
            <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2" aria-hidden="true"><svg viewBox="0 0 24 24" className="w-4 h-4" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
            <window.PlanCardDetailed plan={cardOf(rePlan)} selected onDetails={() => setDetails(rePlan)} />
          </div>
        ) : (<>
          <div className="flex items-center gap-3 rounded-xl border px-4 py-3.5 mb-5" role="status" style={{ background: 'rgba(250,174,66,0.12)', borderColor: 'rgba(250,174,66,0.4)' }}>
            <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
            <div><div className="text-[13px] font-bold uppercase text-text-1">No plan change</div><p className="text-[11.5px] text-text-2 m-0 mt-0.5">You have chosen not to change your plan.</p></div>
          </div>
          <div className="w-[240px] mx-auto">
            <div className="text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red mb-2">Selected Plan</div>
            <window.PlanCardDetailed plan={cardOf(rePlan)} selected onDetails={() => setDetails(rePlan)} />
          </div>
        </>)}
        {orderBlock}
        <FlowFooter>
          {backBtn(() => { setTerms(false); setCpStep('change'); })}
          <div className="flex-1" />
          <BtnPrimary disabled={!canAdd} onClick={addToCart}>{tr.addToCart || 'Add to cart'}{est ? ' · ' + tfMoney(est.total) : ''}</BtnPrimary>
        </FlowFooter>
      </div>
    );
  };
  const planScreen = (onBack) => reIdx != null && acct && (isCP && cpStep === 'confirm' ? cpConfirmScreen(onBack) :
              <div className="mt-5 anim-in">
                {!isCP && <StepHeading title="Reactivate Service" sub="Select a plan to restore service on this line." />}
                {/* Change Plan: no line boxes — straight to "Select new plan", as Simple Mobile / Cricket / GenMobile. */}
                {!isCP && <div className="grid gap-3" style={TF_GRID3}>
                  <window.ReviewCard label={isCP ? 'Line to Change' : 'Line to Reactivate'}><span className="font-mono tabular-nums">{acct.devices[reIdx].phoneNumber ? smFmtPhone(acct.devices[reIdx].phoneNumber) : '—'}</span></window.ReviewCard>
                  <window.ReviewCard label="Status">{badge(acct.devices[reIdx].status)}</window.ReviewCard>
                  {isCP ? <window.ReviewCard label="Current Plan">{acct.devices[reIdx].currentPlan.name || 'Not Specified'}</window.ReviewCard>
                    : <window.ReviewCard label="IMEI"><span className="font-mono tabular-nums">{acct.devices[reIdx].imei}</span></window.ReviewCard>}
                </div>}
                <div className={isCP ? '' : 'mt-5'}>
                  {isCP ? <StepHeading title={tr.cpSelectTitle || 'Select new plan'} sub={tr.cpSelectSub || 'Choose the new plan for this line'} />
                    : <StepHeading title="Select a Plan" sub="Tap any plan to select, or “More…” for the full plan details." />}
                  {rePlans == null ? (
                    <div role="status" className="text-[12.5px] text-text-2 py-6 inline-flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-border-strong border-t-transparent animate-spin" aria-hidden="true"></span>Loading plans...</div>
                  ) : rePlans.length === 0 ? (
                    <TFMsg severity="info">No eligible plans found for this line. Please contact support.</TFMsg>
                  ) : (
                    <div className="grid gap-3 items-stretch pt-2" style={TF_GRID3} role="radiogroup" aria-label={isCP ? 'Plans' : 'Reactivation plans'}>
                      {rePlans.map(p => {
                        const cur = acct.devices[reIdx].currentPlan;
                        const isCur = (p.carrierProductCode && p.carrierProductCode === cur.carrierProductCode) || (p.productCode && p.productCode === cur.productCode);
                        const sel = rePlan && rePlan.id === p.id;
                        const b = isCur && !sel ? (isCP ? 'CURRENT PLAN' : 'CURRENT INACTIVE PLAN') : parseInt(p.planLenght, 10) > 30 ? 'ANNUAL' : '';
                        const term = String(p.planLenght == null ? '' : p.planLenght).trim() ? '/ ' + String(p.planLenght).trim() : ''; // as the API gives it
                        return (
                          <div key={p.id} role="radio" aria-checked={!!sel} tabIndex={0} className="relative h-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-qp-red/40"
                            onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickRePlan(p); } }}>
                            {/* Badge on the card's top border — Cricket's "Current plan" pill. */}
                            {b && <span className={'absolute -top-2.5 left-4 z-10 px-2 h-5 inline-flex items-center rounded-full text-white text-[10px] font-bold uppercase tracking-[0.06em] ' + (b === 'ANNUAL' ? 'bg-qp-red' : 'bg-qp-sage')}>{b}</span>}
                            <div className="h-full"><window.PlanCardDetailed plan={{ id: p.id, name: p.name, price: Number(p.amount) || 0, perLabel: term || ' ', perks: [...(p.autoPay ? [p.autoPay] : []), ...[].concat(p.abbreviatedDescription || [])], talk: p.talk || '-', text: p.text || '-', data: p.data || '-' }}
                              selected={!!sel} onSelect={() => pickRePlan(p)} onDetails={() => setDetails(p)} /></div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                {isCP ? (estErr && <div className="mt-5 anim-in"><TFMsg severity="error"><span>{estErr}</span><button type="button" onClick={() => price(orderLine, orderPlan)} className="ml-1.5 font-semibold text-qp-red hover:underline">Retry</button></TFMsg></div>) : orderBlock}
                <FlowFooter>
                  {backBtn(onBack)}
                  <div className="flex-1" />
                  {isCP
                    ? <BtnPrimary disabled={!rePlan || !est || !!estErr || !!busy} onClick={() => { setTerms(false); setCpStep('confirm'); }}>{tr.continue || 'Continue'}</BtnPrimary>
                    : <BtnPrimary disabled={!canAdd} onClick={addToCart}>{tr.addToCart || 'Add to cart'}{est ? ' · ' + tfMoney(est.total) : ''}</BtnPrimary>}
                </FlowFooter>
              </div>
  );

  // Steps already done before Add a Device: from the account page LOOKUP · VERIFY · ACCOUNT; from the tile LOOKUP · VERIFY.
  // Account Information — same green summary card as Simple Mobile / GenMobile / Verizon (account page + Add a Device tile).
  const acctCard = acct && (<>
            {/* Account Information — same green summary card as Simple Mobile / GenMobile / Verizon. */}
            <div className="rounded-xl border p-5" role="group" aria-label="Account Information" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
                <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Account Holder</div>
                  <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap">{acct.firstName || '—'}</div>
                </div>
                <div className="min-w-0 grid gap-x-6 gap-y-3" style={{ flex: '1 1 320px', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, max(150px, calc((100% - 3rem) / 3))), 1fr))' }}>
                  <F label="Account ID" mono>{acct.billingAccountId}</F>
                  <F label="Carrier">{acct.availableNetwork || 'Verizon'}</F>
                  <F label="Status">{badge(acct.status)}</F>
                  <F label="Account Holder Phone Number" mono>{acct.phone ? smFmtPhone(acct.phone) : '—'}</F>
                  <F label="Zip Code" mono>{acct.zip || '—'}</F>
                  <F label="Total Active Lines" mono>{acct.usedLines}</F>
                </div>
              </div>
            </div>
  </>);

  const devAcct = acct && { ban: acct.billingAccountId, phone: acct.phone, holder: acct.firstName, zip: acct.zip, stepsBefore: kind === 'addDevice' ? ['LOOKUP', 'VERIFY', ...(pickShown ? ['ACCOUNT'] : [])] : ['LOOKUP', 'VERIFY', 'ACCOUNT'],
    // From the account page the header stays "Account Lookup" (AT&T Change Plan through lookup); the tile keeps "Add a Device".
    head: kind === 'addDevice' ? null : { title: tr.accountLookupTitle, sub: tr.accountLookupDesc } };
  if (bbOpen === 'internet' && acct) return (
    <TracfoneBroadband key={'bb-acct-' + bbKey} tr={tr} showTweaksBtn={showTweaksBtn} onChangeCarrier={onChangeCarrier} onAdd={onAdd} onDone={onDone}
      account={devAcct} onHome={onHome} onExit={exitInternet} onCancel={exitInternet} onReload={() => setBbKey(k => k + 1)} />
  );
  if (bbOpen === 'smartphone' && acct) return (
    <TracfoneActivation key={'act-acct-' + bbKey} tr={tr} showTweaksBtn={showTweaksBtn} onChangeCarrier={onChangeCarrier} onAdd={onAdd} onDone={onDone}
      account={devAcct} onHome={onHome} onExit={exitInternet} onCancel={exitInternet} />
  );

  return (
    <div>
      <FlowHead onBack={onHome || onCancel} title={kind === 'accountLookup' ? tr.accountLookupTitle : svc.title} sub={kind === 'accountLookup' ? tr.accountLookupDesc : svc.sub} step={stepN} steps={steps} carrierId="tracfone" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {/* 02 LOOKUP — same entry + keypad as Simple Mobile; type from the length, so switching type can't leave a stale valid field (P2). */}
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="min-w-0">
                <PhoneEntryField label="Phone Number or ESN" display={smFmtEntry(entry)} empty={!entry.length} active cursor={entry.length < 18} onClick={() => {}} />
                {fieldErr && <GenErr>{fieldErr}</GenErr>}
                {lookAlert && <div className="mt-4"><GenAlert title={lookAlert.title} body={lookAlert.body} /></div>}
              </div>
              <SmKeypad onPress={press} onClear={() => { setEntry(''); setTouched(false); setLookAlert(null); setAcct(null); }} canClear={!!entry} deleteLabel="Delete" />
            </div>
            {acct && (
              /* Matched line — same green card as Simple Mobile / Verizon / GenMobile; account details stay hidden until verified. */
              <div className="mt-6 anim-in">
                <div className={genLbl + ' mb-2.5'}>Matched line</div>
                <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                  <div className="flex items-center gap-6">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      <div className={genLbl + ' mb-1'}>{by === 'esn' ? 'ESN' : 'Number'}</div>
                      <div className={(by === 'phone' ? 'text-[30px]' : 'text-[20px]') + ' font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap'}>{by === 'phone' ? smFmtPhone(entry) : entry}</div>
                    </div>
                    <div className="min-w-0 flex-1"><div className={genLbl + ' mb-1'}>Account details</div><div className="text-[13px] font-semibold inline-flex items-center gap-1.5 text-text-3"><span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>Hidden until verified</div></div>
                  </div>
                </div>
              </div>
            )}
            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              <BtnPrimary disabled={!by} onClick={runLookup}>Begin verification</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 03 VERIFY */}
        {stage === 'verify' && acct && (
          <div className="anim-in">
            {mode === 'code' && (<>
              {/* Same as Simple Mobile's VERIFY: the code is sent on Begin verification; note box, entry panel, Resend in the footer. */}
              <StepHeading title="One-Time Password Required." />
              <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.pin}</span>
                <div>
                  <div className="text-[13px] font-bold text-text-1">To view or change your account, please enter code.</div>
                  <p className="text-[12px] text-text-2 m-0 mt-0.5">We've sent a code to your customer at: <span className="font-mono tabular-nums font-semibold text-text-1">{shownPhone}</span></p>
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-border-soft bg-surface-2 p-5">
                <FieldLabel>Enter OTP</FieldLabel>
                {otp(6, !!vErr && sent, (v) => { setCode(v); setVErr(''); }, checkCode, !sent)}
                {errLine(vErr)}
              </div>
              <FlowFooter>
                {backBtn(backToLookup)}
                <div className="flex-1" />
                <button type="button" disabled={left > 0} onClick={() => sendCode()}
                  className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-text-1 hover:border-text-3 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red">
                  <i className="pi pi-send text-[14px] leading-none" aria-hidden="true"></i>{left > 0 ? `Resend Code in ${left}s` : 'Send Code'}
                </button>
                <BtnPrimary disabled={!sent || code.length !== 6} onClick={checkCode}>Validate Code</BtnPrimary>
              </FlowFooter>
            </>)}

            {mode === 'pin' && (<>
              {/* Same as Simple Mobile's PIN state: VERIFY PIN heading, warn notice when the code step failed, PIN panel. */}
              <StepHeading title="VERIFY PIN" sub={acct.phone ? 'Account PIN for ' + smFmtPhone(acct.phone) : 'To view or change your account, please enter PIN.'} />
              {pinWhy && <div className="mb-4 anim-in"><SmMsg severity="warn" title={pinWhy.title}>{pinWhy.body}</SmMsg></div>}
              <div className="rounded-xl border border-border-soft bg-surface-2 p-5">
                <FieldLabel>Enter PIN</FieldLabel>
                {otp(4, pinBad && !!vErr, (v) => { setPin(v); setVErr(''); setPinBad(false); }, enterPin, false)}
                {errLine(vErr)}
              </div>
              <FlowFooter>
                {backBtn(backToLookup)}
                <div className="flex-1" />
                <BtnPrimary disabled={pin.length !== 4} onClick={enterPin}>Validate PIN</BtnPrimary>
              </FlowFooter>
            </>)}

            {mode === 'stop' && (<>
              {/* Stop box — same as Simple Mobile's (12432). */}
              <div role="alert" className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                <div>
                  <div className="text-[13px] font-bold text-text-1">Sorry You can no longer Proceed.</div>
                  <p className="text-[12px] text-text-2 m-0 mt-0.5">Please contact Customer Service to Access Your Account.</p>
                  <p className="text-[12.5px] font-semibold font-mono tabular-nums text-text-1 m-0 mt-1.5">1-888-424-6344 Pin: 56827</p>
                </div>
              </div>
              <FlowFooter>{backBtn(backToLookup)}<div className="flex-1" /></FlowFooter>
            </>)}

            {mode === 'custFail' && (<>
              {/* P6 — the customer lookup failed after verification: error + Retry (lookup only, no new code) + Start again. */}
              <TFMsg severity="error">Request failed with status code 500</TFMsg>
              <FlowFooter>
                {backBtn(backToLookup, 'Start again')}
                <div className="flex-1" />
                <BtnPrimary onClick={customerLookup}><span className="w-4 h-4 inline-flex mr-1.5">{Icon.refill}</span>Retry</BtnPrimary>
              </FlowFooter>
            </>)}
          </div>
        )}

        {/* 04 ACCOUNT */}
        {stage === 'account' && acct && (
          <div className="anim-in">
            {acctCard}

            {reIdx == null ? (<>
              {/* Devices — information only (Simple Mobile's expandable line cards). Every line action is in Manage account ▾. */}
              <div className="mt-5">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">Devices ({acct.devices.length})</div>
                <div className="space-y-2.5">
                  {acct.devices.map((d, i) => {
                    const isOpen = openLines.has(i);
                    const toggle = () => setOpenLines(st => { const n = new Set(st); if (n.has(i)) n.delete(i); else n.add(i); return n; });
                    return (
                      <div key={i} className="bg-surface border border-border-soft rounded-xl">
                        <button type="button" onClick={toggle} aria-expanded={isOpen} aria-label={(isOpen ? 'Hide' : 'Show') + ' line ' + (i + 1) + ' details'}
                          className="w-full flex items-center gap-3 p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-qp-red rounded-xl">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-border-soft px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-text-3 shadow-[0_0_0_3px_rgba(100,100,100,0.18)]" />Line {i + 1}</span>
                          <span className="text-[13px] font-semibold text-text-1 truncate">{d.deviceModel || 'Device'}</span>
                          <div className="flex-1" />
                          {!isOpen && badge(d.status)}
                          <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0 transition-transform" style={{ transform: isOpen ? 'none' : 'rotate(-90deg)' }}>{Icon.chevronDown}</span>
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 anim-in">
                            <div className="pt-3 border-t border-dashed border-border-soft grid gap-x-6 gap-y-3 items-start" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, max(130px, calc((100% - 4.5rem) / 4))), 1fr))' }}>
                              <F label="Phone Number" mono>{d.phoneNumber ? smFmtPhone(d.phoneNumber) : '—'}</F>
                              <F label="Status">{badge(d.status)}</F>
                              <F label="Device Type">{tfalWords(d.deviceType) || '—'}</F>
                              <F label="Plan Name">{d.currentPlan.name || 'Not Specified'}</F>
                              <F label="Plan Code" mono>{d.currentPlan.carrierProductCode || '—'}</F>
                              <F label="Plan Amount" mono>{tfMoney(d.currentPlan.amount)}</F>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {payIdx != null && (
                /* Make Payment — one line, picked in Manage account ▾; the price check runs at once (spec §7). */
                <div className="mt-5 anim-in">
                  {/* Only the price box + terms; the line it is for sits in the heading. */}
                  <StepHeading title="Make Payment" sub={'Line ' + (payIdx + 1) + ' · ' + (acct.devices[payIdx].phoneNumber ? smFmtPhone(acct.devices[payIdx].phoneNumber) : '—')} />
                  <div className="-mt-5">{orderBlock}</div>
                </div>
              )}
              <FlowFooter>
                {backBtn(backToLookup, 'Back to Lookup')}
                <div className="flex-1" />
                {/* Manage account ▾ — same footer menu as GenMobile / Cricket. A line item lists only the lines that qualify
                    (one line → opens it at once); an item with no line, or with its flag off, is hidden. */}
                {acctItems.length > 0 && (
                  <div className="relative inline-flex">
                    {menu && <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />}
                    <div className="inline-flex">
                      <ALNeg onClick={() => setMenu(m => (m ? null : 'acct'))}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>Manage account<span className={'w-3 h-3 inline-flex ml-0.5 transition-transform ' + (menu ? 'rotate-180' : '')}>{Icon.chevronDown}</span></ALNeg>
                    </div>
                    {menu && (
                      <div role="menu" aria-label="Manage account" className="absolute z-50 bottom-full mb-2 right-0 w-64 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
                        {acctItems.map((it, k) => (
                          <button key={it.k} type="button" role="menuitem" onClick={() => pickItem(it)}
                            className={'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left' + (k ? ' border-t border-border-soft' : '')}>
                            <span className="w-4 h-4 inline-flex text-text-2">{it.icon}</span><span className="flex-1">{it.label}</span>
                            {it.opts.length > 1 && <span className="w-3.5 h-3.5 inline-flex text-text-3 -rotate-90">{Icon.chevronDown}</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {/* Same as the GenMobile / Cricket footer primary: disabled until a line is picked in Make Payment, priced and ticked. */}
                <BtnPrimary disabled={!canAdd || payIdx == null} onClick={addToCart}>{tr.addToCart || 'Add to cart'}{payIdx != null && est ? ' · ' + tfMoney(est.total) : ''}</BtnPrimary>
              </FlowFooter>
            </>) : (
              /* Reactivation / Change Plan — inside ACCOUNT, replacing Devices and Add a Device (Simple Mobile pattern). */
              planScreen(closeReactivate)
            )}
          </div>
        )}
        {/* 04 LINE / DEVICE — pick what the service acts on (only qualifying lines can be picked). */}
        {stage === 'pick' && acct && (
          <div className="anim-in">
            {kind === 'addDevice' ? (<>
              <div className="mb-5">{acctCard}</div>
              <StepHeading title="Add a Device" sub="Choose a smartphone or internet line to add to this account." />
              {/* Device type — the earlier icon cards; selection marked the ChoiceList way (radio dot, highlight + red border). */}
              <div className="grid gap-3" style={TF_GRID3} role="radiogroup" aria-label="Device type">
                {TFAL_DEV_TYPES.filter(o => pickOptions('addDevice').includes(o.value)).map(o => {
                  const a = TILE_ACCENTS[o.value === 'internet' ? 'sage' : 'moss']; const on = picked === o.value;
                  return (
                    <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => setPicked(o.value)}
                      className={'relative border rounded-2xl p-5 text-left transition-all ' + (on ? 'bg-highlight border-qp-red shadow-qp-sm' : 'bg-surface border-border-soft hover:border-border-strong')}>
                      <span className={'absolute top-4 right-4 w-[18px] h-[18px] rounded-full border-2 grid place-items-center ' + (on ? 'border-qp-red' : 'border-border-strong')} aria-hidden="true">
                        {on && <span className="w-2.5 h-2.5 rounded-full bg-qp-red" />}
                      </span>
                      <div className={'w-11 h-11 rounded-xl grid place-items-center mb-3.5 ' + a.bg + ' ' + a.fg}><span className="w-[22px] h-[22px] inline-flex">{o.value === 'internet' ? Icon.wifi : Icon.phone}</span></div>
                      <h4 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{o.label}</h4>
                      <div className="text-[12px] text-text-2 mt-1">{o.sub}</div>
                    </button>
                  );
                })}
              </div>
            </>) : (<>
              <StepHeading title="Select a line" sub={'Choose the line for ' + svc.title + '.'} />
              {pickOptions(kind).length === 0 && <div className="mb-4"><TFMsg severity="warn">{'No line on this account can use ' + svc.title + '.'}</TFMsg></div>}
              {/* Same selectable line cards as Verizon's account lines (Line n + number header, details below). */}
              <div className="grid gap-3" style={TF_GRID3} role="radiogroup" aria-label="Lines">
                {acct.devices.map((d, i) => {
                  const ok = tfalLineFor(kind, d); const on = picked === i;
                  return (
                    <div key={i} role="radio" aria-checked={on} aria-disabled={!ok || undefined} tabIndex={ok ? 0 : -1}
                      onClick={() => ok && setPicked(i)} onKeyDown={e => { if (ok && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setPicked(i); } }}
                      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all flex flex-col text-left ' + (!ok ? 'opacity-50 cursor-not-allowed border-border-soft' : on ? 'cursor-pointer border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'cursor-pointer border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
                      <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' + (on ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
                        <div className="min-w-0">
                          <div className={'text-[10px] font-bold uppercase tracking-[0.08em] ' + (on ? 'text-qp-red' : 'text-text-3')}>Line {i + 1}</div>
                          <div className="text-[14px] font-bold tracking-tight-2 text-text-1 font-mono tabular-nums whitespace-nowrap">{d.phoneNumber ? smFmtPhone(d.phoneNumber) : '—'}</div>
                        </div>
                        {badge(d.status)}
                      </div>
                      <div className="p-4 flex-1 flex flex-col gap-1.5">
                        <div className="text-[13px] font-semibold text-text-1 truncate">{d.deviceModel || 'Device'}</div>
                        <div className="text-[12px] text-text-2 truncate">{d.currentPlan.name || 'Not Specified'}</div>
                        {!ok && <div className="text-[11px] font-semibold text-text-3 mt-1">{tfalWhyNot(kind, d)}</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>)}
            <FlowFooter>
              {backBtn(backToLookup, 'Back to Lookup')}
              <div className="flex-1" />
              <BtnPrimary disabled={picked == null} onClick={() => (kind === 'addDevice' ? openDevice(picked) : (kind === 'changePlan' && openChangePlan(picked), setStage('svc')))}>{tr.continue || 'Continue'}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 05 SERVICE — the service's own steps come with its spec; this shows what was picked. */}
        {stage === 'svc' && acct && kind === 'changePlan' && reIdx != null && <div className="-mt-5">{planScreen(svcBack)}</div>}
        {/* Change Plan tile · looked-up line not active → no Change Plan (Simple Mobile service-tile message). */}
        {stage === 'svc' && acct && kind === 'changePlan' && reIdx == null && picked != null && (
          <div className="anim-in">
            <StepHeading title="Change Plan" sub="Select a new plan for this line." />
            <div className="grid gap-3" style={TF_GRID3}>
              <window.ReviewCard label="Line to Change"><span className="font-mono tabular-nums">{acct.devices[picked].phoneNumber ? smFmtPhone(acct.devices[picked].phoneNumber) : '—'}</span></window.ReviewCard>
              <window.ReviewCard label="Status">{badge(acct.devices[picked].status)}</window.ReviewCard>
              <window.ReviewCard label="Current Plan">{acct.devices[picked].currentPlan.name || 'Not Specified'}</window.ReviewCard>
            </div>
            <GenErr>Change Plan is available only for an active line. Use Account Lookup to reactivate this line.</GenErr>
            <FlowFooter>
              {backBtn(onCancel, 'Back to Tracfone hub')}
              <div className="flex-1" />
            </FlowFooter>
          </div>
        )}
        {stage === 'svc' && acct && picked != null && kind !== 'changePlan' && (
          <div className="anim-in">
            <StepHeading title={svc.title} sub={svc.sub} />
            <div className="grid gap-3" style={TF_GRID3}>
              {kind === 'addDevice' ? (
                <GAReviewCard label="Device type">{picked === 'internet' ? 'Internet' : 'Smartphone'}</GAReviewCard>
              ) : (
                <GAReviewCard label={'Line ' + (picked + 1)} sub={acct.devices[picked].deviceModel + ' · ' + (acct.devices[picked].currentPlan.name || 'Not Specified')} mono>{acct.devices[picked].phoneNumber ? smFmtPhone(acct.devices[picked].phoneNumber) : '—'}</GAReviewCard>
              )}
              <GAReviewCard label="Account ID" mono>{acct.billingAccountId}</GAReviewCard>
              <GAReviewCard label="Account Holder">{acct.firstName || '—'}</GAReviewCard>
            </div>
            <div className="mt-4"><TFMsg severity="info">{'The ' + svc.title + ' steps come with their own spec.'}</TFMsg></div>
            <FlowFooter>
              {backBtn(svcBack, fromAccount ? 'Back to Account' : 'Back')}
              <div className="flex-1" />
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {/* Manage account ▾ option drawer — same right drawer as Confirm service address / Plan details (overlay + 460px panel,
          header with close, scroll body, Cancel · primary footer). Line options use the same line cards as the line pick step. */}
      {sheetItem && document.getElementById('stage') && ReactDOM.createPortal(<>
        <div className="absolute inset-0 bg-black/40 z-[1002]" onClick={() => setSheet(null)} />
        <div role="dialog" aria-modal="true" aria-labelledby="tfal-sheet-t" className="absolute right-0 top-0 bottom-0 w-[460px] max-w-full bg-surface border-l border-border-soft z-[1003] flex flex-col anim-drawer"
          onKeyDown={e => { if (e.key === 'Escape') setSheet(null); }}>
          <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
            <div className="min-w-0"><h3 id="tfal-sheet-t" className="text-base font-bold tracking-tight-2 text-text-1 m-0">{sheetItem.label}</h3>
              <div className="text-[11px] text-text-3 mt-0.5 truncate">{sheetItem.k === 'addDevice' ? 'Choose a smartphone or internet line to add to this account.' : 'Select the line for ' + sheetItem.label + '.'}</div></div>
            <button type="button" onClick={() => setSheet(null)} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
          </div>
          <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 flex flex-col gap-3" role="radiogroup" aria-label={sheetItem.label}>
            {sheetItem.k === 'addDevice' ? React.createElement(window.ChoiceList, { value: sheet.pick, onChange: v => setSheet(x => ({ ...x, pick: v })), options: TFAL_DEV_TYPES.filter(o => sheetItem.opts.some(x => x.v === o.value)) })
            : sheetItem.opts.map(o => {
              const on = sheet.pick === o.v;
              const sel = () => setSheet(x => ({ ...x, pick: o.v }));
              const cls = 'relative rounded-2xl border bg-surface overflow-hidden transition-all text-left cursor-pointer ' + (on ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm');
              const d = acct.devices[o.v];
              return (
                <div key={o.v} role="radio" aria-checked={on} tabIndex={0} onClick={sel} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel(); } }} className={cls + ' flex flex-col'}>
                  <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' + (on ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
                    <div className="min-w-0">
                      <div className={'text-[10px] font-bold uppercase tracking-[0.08em] ' + (on ? 'text-qp-red' : 'text-text-3')}>Line {o.v + 1}</div>
                      <div className="text-[14px] font-bold tracking-tight-2 text-text-1 font-mono tabular-nums whitespace-nowrap">{d.phoneNumber ? smFmtPhone(d.phoneNumber) : '—'}</div>
                    </div>
                    {badge(d.status)}
                  </div>
                  <div className="px-4 py-3 flex flex-col gap-1">
                    <div className="text-[13px] font-semibold text-text-1 truncate">{d.deviceModel || 'Device'}</div>
                    <div className="text-[12px] text-text-2 truncate">{d.currentPlan.name || 'Not Specified'}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
            <BtnGhost onClick={() => setSheet(null)} className="flex-1 justify-center">Cancel</BtnGhost>
            <BtnPrimary disabled={sheet.pick == null} onClick={sheetGo} className="flex-1 justify-center">{tr.continue || 'Continue'}</BtnPrimary>
          </div>
        </div>
      </>, document.getElementById('stage'))}

      {details && (
        <window.PlanDetailsDrawer carrier={carrierObj} isSelected={!!rePlan && rePlan.id === details.id}
          plan={{ id: details.id, name: details.name, price: Number(details.amount) || 0, perLabel: String(details.planLenght == null ? '' : details.planLenght).trim() ? '/ ' + String(details.planLenght).trim() : ' ', specsMin: true,
            code: details.productCode, data: details.data || '-', talk: details.talk || '-', text: details.text || '-', popular: false, bestValue: false,
            perks: [].concat(details.fullDescription || []) }}
          onClose={() => setDetails(null)}
          onSelect={() => { if (!rePlan || rePlan.id !== details.id) pickRePlan(details); setDetails(null); }} />
      )}
      <GenBusy msg={busy} />
      <GenToast toast={toast} onClose={() => setToast(null)} closeLabel="Dismiss notification" />
      {showTweaksBtn && <TFALTweaks flags={flags} setFlag={setFlag} onReset={() => setTwBase({ ...TFAL_TW_DEFAULTS })} />}
    </div>
  );
}

// Tweaks — one section of the shared Tweaks panel. Test numbers on top (they win over the options).
// Tweaks — kept to what's needed: codes for VERIFY, one test number per case, the four feature flags.
function TFALTweaks({ flags, setFlag, onReset }) {
  const box = (label, rows) => (
    <div className="mt-1.5 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label={label}>
      {rows.map(([a, b]) => <div key={a} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="font-semibold text-text-1 font-mono">{a}</span><span className="text-text-2 text-right">{b}</span></div>)}
    </div>
  );
  return (
    <TwSection title="Tracfone · Account Lookup & services" onReset={onReset}>
      <div className="text-[11px] font-semibold text-text-1">Verify</div>
      {box('Codes and PINs', [[TFAL_CODES.code, 'Valid code'], ['other code', 'Wrong code (3rd → PIN)'], [TFAL_CODES.pin, 'Valid PIN'], ['other PIN', 'Wrong PIN'], [TFAL_CODES.pinStop, 'Blocked PIN']])}
      <div className="text-[11px] font-semibold text-text-1 mt-3">Phone number ending</div>
      {box('Test numbers', TFAL_TEST.map(([e, l]) => ['…' + e, l]))}
      <div className="text-[11px] text-text-3 leading-snug mt-1.5">Any other number = normal flow. Account has 5 lines: 1–3 active (Make Payment · Change Plan · Upgrade · Change SIM), 4–5 inactive (Reactivate). ESN search = type 15 digits.</div>
      {TF_FLAG_ROWS.map(([t, k, h]) => <GenTwToggle key={k} title={t} hint={h} on={flags[k] !== false} onClick={() => setFlag(k, flags[k] === false)} />)}
    </TwSection>
  );
}

Object.assign(window, { TracfoneAccountLookup, TFALTweaks, TFAL_TEST, TFAL_CODES, useTfFlags, TF_FLAG_ROWS, TFAL_SVC });
