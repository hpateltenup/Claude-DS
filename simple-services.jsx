// Simple Mobile — account services (M3–M9): CARRIER · LOOKUP · VERIFY · <service>.
// LOOKUP = GenMobile keypad lookup (Phone / ESN) + Matched line card → Begin verification.
// VERIFY = reference Number Change card: number, then Send Code | Passcode | Check Code → PIN (12416 / 12503) → locked (12432).
// ACCOUNT = Account Information + one expandable card per line with its own actions; Reactivation opens inside ACCOUNT.
// Spec: SIMPLE-MOBILE-ACCOUNT-LOOKUP-FINAL-SPEC.md.
// Service steps live in simple-services-b.jsx. Outcomes come from the Tweaks cog.
const SM_SVC = {
  accountLookup: { title: 'Account Lookup', tail: ['ACCOUNT'] },
  // Add Line tile (Add Line spec §3): the same LOOKUP + VERIFY, then the Add Line flow (its own screens, no Account Setup).
  addLine: { title: 'Add Line', tail: ['ADD LINE'] },
  changePlan: { title: 'Change Plan', tail: ['CHANGE', 'CONFIRM'] },
  simSwap: { title: 'SIM Swap', sub: 'Move the line to a new SIM', tail: ['NEW SIM', 'REVIEW'] },
  numberChange: { title: 'Number Change', sub: 'Give the line a new phone number', tail: ['CONFIRM'] }, // reference sm-numberchange.jsx
  upgrade: { title: 'Upgrade Device', sub: 'Upgrade to a new device', tail: ['NEW DEVICE', 'REVIEW'] }, // reference sm-deviceupgrade.jsx
  reactivation: { title: 'Reactivate Service', sub: 'Restore service on an inactive line', tail: ['REACTIVATE'] },
};

// Account Lookup mock (spec §12) — shaped by the Tweaks. Demo data follows the number the dealer typed.
// Line status ids used by the Tweaks (one select per line).
const SM_TW_STATUS = [['active', 'ACTIVE'], ['pastDue', 'PASTDUE'], ['inactive', 'INACTIVE'], ['past_due', 'PAST_DUE'], ['expired', 'EXPIRED'], ['deactivated', 'DEACTIVATED'], ['suspended', 'SUSPENDED'], ['blank', '(blank)']];
// A blank / unknown status counts as active (not in the inactive list).
const smTwStatus = (id) => id === 'blank' ? '' : (SM_TW_STATUS.find(x => x[0] === id) || SM_TW_STATUS[0])[1];
// ESN lookup (8 Dec legacy fix #91175, spec §5.2 1b · §6.6): the lookup answer's customerAccount.identifier carries the
// line's phone number. 10 digits → it becomes the customer's phone: VERIFY sends the code to it, and Main Phone Number,
// Make Payment, Reactivation and the line actions use it — same as a phone lookup. Anything else → no phone ("PIN only"):
// VERIFY opens on the PIN, Main Phone Number stays blank and the rest runs without a phone (Q17, kept as legacy).
function smLookupAccount(tw, by, typed) {
  const esnNoPhone = by === 'esn' && tw.esnId === 'none';
  const ph = by === 'phone' && typed.length === 10 ? typed : by === 'esn' ? SM_V_MOCK.esnPhone : '3055551001';
  const identifier = esnNoPhone ? typed : ph; // no phone: the answer has no 10-digit number (mock: the ESN itself)
  const nth = (n) => ph.slice(0, 6) + String(1000 + n);
  const plan = tw.line1Plan || 'current';
  const count = Math.min(4, Math.max(1, Number(tw.lineCount) || 2));
  // Line 1 + lines 2–4 (spec §12 mock plans); each line's status comes from its own Tweak.
  const more = [
    { zip: '33101', productCode: '205140', carrierProductCode: 'SMNAPP30040', productName: 'Simple Mobile $40 Plan', planAmount: 40 },
    { zip: '10001', productCode: '205102', carrierProductCode: 'SMNAPP30025', productName: 'Simple Mobile $25 Plan', planAmount: 25 },
    { zip: '33101', productCode: '205130', carrierProductCode: 'SMNAPP30030', productName: 'Simple Mobile $30 Plan', planAmount: 30 },
  ];
  // ESN – no phone: the lookup number is line 1's number, so line 1 has no phone either (lines 2+ unchanged).
  const lines = [{ phone: esnNoPhone ? '' : ph, status: smTwStatus(tw.line1), zip: '33101', productCode: plan === 'discontinued' ? '' : '205150', carrierProductCode: plan === 'discontinued' ? '' : 'SMNAPP30050', productName: plan === 'notSpecified' ? '' : 'Simple Mobile $50 Unlimited', planAmount: 50, sim: '89014103061006799913', lock: !!tw.lineLock }];
  for (let n = 2; n <= count; n++) lines.push({ phone: nth(n), status: smTwStatus(tw['l' + n]), lock: false, ...more[n - 2] });
  // Tweaks · Account active lines: active lines past what lines 2–4 can hold are added as extra ACTIVE lines ('max' = 5).
  const pad = tw.activeCount === 'max' ? 5 : Number(tw.activeCount) || 0;
  if (pad) {
    let n = lines.length + 1;
    while (lines.filter(l => !SM_INACTIVE.includes(l.status)).length < pad) { const x = more[n % 3]; lines.push({ phone: nth(n), status: 'ACTIVE', lock: false, ...x }); n++; }
  }
  const st1 = lines[0].status;
  const activeLines = lines.filter(l => !SM_INACTIVE.includes(l.status)).length;
  const outdated = plan === 'discontinued';
  // Amount due: silent pricing, skipped when line 1 is inactive or its plan is outdated (§5.2 #4).
  const priced = tw.amountDue && !SM_INACTIVE.includes(st1) && !outdated;
  return { phone: /^\d{10}$/.test(identifier) ? identifier : '', identifier, billingAccountID: '0250003366', accountId: '750939801', status: st1,
    deviceCount: activeLines, activeLines, lines, outdated,
    // Amount due = the plan price of every active line (same plans as the catalog), so the card, Refill and the cart agree.
    amountDue: priced ? lines.filter(l => !SM_INACTIVE.includes(l.status)).reduce((a, l) => a + (l.planAmount || 0), 0) : null };
}
const smRefillItem = (acct) => {
  const active = acct.lines.filter(l => !SM_INACTIVE.includes(l.status));
  return { title: `Simple Mobile Refill - ${active.length} line(s)`, sub: active.map(l => `${l.phone || 'N/A'} · ${l.productName || 'Not Specified'}`).join(' · '), price: acct.amountDue, icon: Icon.refill, meta: { noTax: true, noCarrierFee: true, sm: { kind: 'refill', phone: acct.identifier } } };
};
const smFmtEsn = (v) => (v || '').padEnd(15, '•');
const smLineNo = (l, i) => (!l.phone ? 'N/A' : i === 0 ? smFmtPhone(l.phone) : l.phone); // line 1 formatted; lines 2+ as returned (Q29)
const SM_V_MOCK = { code: '123456', codeFb1: '124160', codeFb2: '125030', codeLock: '000000', pin: '1234', pinLock: '0000', pinFb1: '1241', pinFb2: '1250', esnPhone: '3055550188', esn: '100000012938212' }; // reference Number Change / Device Upgrade test values · esn = spec §12 real test ESN
const SM_STOP_MSG = {
  simSwap: 'SIM Swap is available only for an active line. Use Account Lookup to reactivate this line.',
  changePlan: 'Change Plan is available only for an active line. Use Account Lookup to reactivate this line.',
  upgrade: 'Device Upgrade is available only for an active line. Use Account Lookup to reactivate this line.',
  numberChange: 'Number Change is available only for an active line. Use Account Lookup to reactivate this line.',
};
const SM_PENDING_MSG = 'Please complete or clear the pending transaction in your cart before starting a new one.';

function SmServiceInner({ tr, kind: kind0, showTweaksBtn, onHome, onCancel, onChangeCarrier, onAddLine, onDone, onEntry, startAt, cartItems = [], onSuccessHome, onDoneHub }) {
  const [tw, setTw] = useSmTw();
  React.useEffect(() => { smTestReset(); }, []); // a new lookup starts from the normal flow (test numbers, see SM_SVC_TEST)
  const { toasts, dismiss, ok, bad } = useSmToasts();
  const { busy, wait } = useGenBusy();
  const [kind, setKind] = React.useState(kind0);
  const [stage, setStage] = React.useState('lookup');
  const [fromAccount, setFromAccount] = React.useState(false);
  const [lineIdx, setLineIdx] = React.useState(0);
  // LOOKUP
  // One field, no Phone Number | ESN tabs: the type is detected from the length (10 = phone / LINE, 15–18 = ESN / HANDSET).
  const [entry, setEntry] = React.useState('');
  const by = smDetectBy(entry) || (entry.length > 10 ? 'esn' : 'phone');
  const phone = by === 'phone' ? entry : '';
  const esn = by === 'esn' ? entry : '';
  const [touched, setTouched] = React.useState(false);
  const [lookErr, setLookErr] = React.useState('');
  const [lookAlert, setLookAlert] = React.useState(null);
  const [acct, setAcct] = React.useState(null);
  // VERIFY
  const [verified, setVerified] = React.useState(false);
  const [vState, setVState] = React.useState('pin'); // pin · fallback · locked (reference 03 VERIFY)
  const [fbCode, setFbCode] = React.useState('12416');
  const [sent, setSent] = React.useState(false);
  const [needResend, setNeedResend] = React.useState(false);
  const [code, setCode] = React.useState('');
  const [codeErr, setCodeErr] = React.useState('');
  const [left, setLeft] = React.useState(0);
  const [pin, setPin] = React.useState('');
  const [pinTouched, setPinTouched] = React.useState(false);
  const [pinBad, setPinBad] = React.useState(false);
  const [otpKey, setOtpKey] = React.useState(0);

  const cfg = SM_SVC[kind];
  const pastDue = !!acct && acct.lines[0].status === 'PASTDUE';
  const noVerify = cfg.noVerify || pastDue; // past due: VERIFY leaves the step list (§3)
  const svcStages = cfg.tail.map((_, i) => 'svc' + (i + 1));
  // A service opened from the account page (after Account Lookup) keeps the lookup's stepper and title, with the
  // service's steps added after ACCOUNT — same as AT&T / Cricket. From its own tile it keeps its own title and steps.
  const viaLookup = fromAccount && kind !== 'accountLookup';
  const stages = ['lookup', ...(noVerify ? [] : ['verify']), ...(kind === 'accountLookup' ? ['account'] : [...(viaLookup ? ['account'] : []), ...svcStages])];
  const tailLabels = [...(viaLookup ? ['ACCOUNT'] : []), ...cfg.tail];
  const steps = [{ n: 1, label: smT('CARRIER') }, { n: 2, label: smT('LOOKUP') }, ...(noVerify ? [] : [{ n: 3, label: smT('VERIFY') }]), ...tailLabels.map((t, i) => ({ n: (noVerify ? 3 : 4) + i, label: smT(t) }))];
  const stepNo = Math.max(0, stages.indexOf(stage)) + 2;
  const sub = cfg.sub || { accountLookup: tr.accountLookupDesc, addLine: tr.addLineDesc, changePlan: tr.planChangeDesc, simSwap: tr.simSwapDesc, numberChange: tr.numberChangeDesc }[kind];

  React.useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(n => n - 1), 1000); return () => clearTimeout(t); }, [left]);

  // ── LOOKUP ─────────────────────────────────────────────
  const val = entry;
  const resetLookup = () => { setLookErr(''); setLookAlert(null); setAcct(null); setVerified(false); };
  // Digits only, max 18 (legacy ESN max). Up to 10 digits shows as a phone, more as plain ESN digits.
  const setVal = (v) => { resetLookup(); setTouched(true); setEntry(smDigits(v, 18)); };
  const press = (k) => setVal(k === 'del' ? val.slice(0, -1) : val + k);
  const clearAll = () => { resetLookup(); setEntry(''); setTouched(false); };
  const lookupErr = () => smLookupIssue(entry);
  // Empty → shows at once; wrong length → shows once the clerk pauses typing (not on every digit of a phone or ESN).
  const [paused, setPaused] = React.useState(true);
  React.useEffect(() => { setPaused(false); const t = setTimeout(() => setPaused(true), 900); return () => clearTimeout(t); }, [entry]);
  const fieldErr = lookErr || (touched && (!val || paused) ? lookupErr() : '');
  // A1 — SIM Swap / Change Plan / Device Upgrade / Number Change tiles stop on LOOKUP when line 1 can't use the service
  // (message under the field, Begin verification disabled). Inactive = SM_INACTIVE. Line lock blocks SIM Swap and Device
  // Upgrade only (not Change Plan / Number Change).
  const stopMsg = (ac) => {
    const msg = SM_STOP_MSG[kind0];
    if (!ac || !msg) return '';
    const l1 = ac.lines[0];
    if (SM_INACTIVE.includes(String(l1.status).toUpperCase())) return msg;
    if ((kind0 === 'simSwap' || kind0 === 'upgrade') && l1.lock) return SM_LOCK_TIP;
    return '';
  };
  const lineStop = stopMsg(acct);
  const firstSvc = (k) => (k === 'accountLookup' ? 'account' : 'svc1');
  // SimpleMobileHotSpotServicePaymentsIsEnabled (legacy, lookup spec S15): checked when the account page opens, only for a
  // hotspot line. Off + hotspot line → back to the Simple Mobile home with no message, toast or banner. VERIFY is unaffected.
  const hsBlocked = () => { const t = smReadTw(); return t.reDevice === 'hotspot' && t.hsPayFlag === false; };
  // Add Line tile (Add Line spec §3, §6): after VERIFY the Add Line flow opens for the looked-up account. When the account
  // already has 5 active lines it doesn't: the account page opens instead (same as the Lookup tile), with its footer
  // Add Line disabled. No message, tooltip or toast — legacy only disables the button.
  const afterVerify = (k = kind, ac = acct) => {
    if (k === 'addLine') {
      if (hsBlocked()) return onCancel(); // hotspot line + SimpleMobileHotSpotServicePaymentsIsEnabled off → Simple Mobile home, no message
      if (ac && ac.activeLines >= 5) { setKind('accountLookup'); setStage('account'); return; }
      return onAddLine(ac, 'tile');
    }
    // A2 — hotspot line + SimpleMobileHotSpotServicePaymentsIsEnabled off → Simple Mobile home after VERIFY, no message.
    if (['simSwap', 'changePlan', 'upgrade', 'numberChange'].includes(k) && hsBlocked()) return onCancel();
    setStage(firstSvc(k));
  };
  const resetVerify = () => { setVState('pin'); setFbCode('12416'); setSent(false); setNeedResend(false); setCode(''); setCodeErr(''); setLeft(0); setPin(''); setPinTouched(false); setPinBad(false); setOtpKey(k => k + 1); };
  // Customer lookup → device check (two loaders, §5.2). The Matched line card then shows; Begin verification moves on.
  const lookupAlert = (t) => t.lookupResult === 'notFound' ? { title: 'Account not Found', body: 'Customer not found' }
    : t.lookupResult === 'noLines' ? { title: 'No devices found on this account.' }
    : t.lookupResult === 'deviceErr' ? { title: 'Error fetching device type. Please try again.' } : null;
  const fetchAcct = (then) => {
    const e = lookupErr(); if (e) { setLookErr(e); return; }
    // Test numbers (SM_SVC_TEST): the last 4 digits set the scenario — works without the Tweaks panel.
    smApplyTest('svc', SM_SVC_TEST, val, { lookupBy: by });
    wait('Looking up customer...Please wait', 800, () => {
      const tw = smReadTw();
      // Test values (reference): ending 0000 → Account not Found · ending 2222 → No devices found.
      const tv = val.endsWith('0000') ? 'notFound' : val.endsWith('2222') ? 'noLines' : null;
      if (tv) return setLookAlert(lookupAlert({ lookupResult: tv }));
      if (tw.lookupResult === 'notFound' || tw.lookupResult === 'noLines') return setLookAlert(lookupAlert(tw));
      wait('Validating', 600, () => {
        if (tw.lookupResult === 'deviceErr') return setLookAlert(lookupAlert(tw));
        const ac = smLookupAccount(tw, by, val);
        const done = () => { setAcct(ac); resetVerify(); if (then) then(ac); };
        // Amount-due pricing runs silently (plain "Loading..."), only for an active line 1 with a current plan.
        if (!SM_INACTIVE.includes(ac.lines[0].status) && !ac.outdated) wait('Loading...', 400, done); else done();
      });
    });
  };
  // Tweaks apply at once: the lookup result and the account rebuild from the number already entered.
  const acctKey = ['lookupResult', 'line1', 'l2', 'l3', 'l4', 'lineCount', 'line1Plan', 'amountDue', 'lineLock', 'activeCount'].map(k => String(tw[k])).join('|');
  const firstAcctKey = React.useRef(true);
  React.useEffect(() => {
    if (firstAcctKey.current) { firstAcctKey.current = false; return; }
    if (!acct && !lookAlert) return; // nothing looked up yet
    const alert = lookupAlert(tw);
    if (alert) { setAcct(null); setLookAlert(alert); setVerified(false); setKind(kind0); setFromAccount(false); setStage('lookup'); return; }
    const ac = smLookupAccount(tw, by, val);
    setLookAlert(null); setAcct(ac);
    const pd = ac.lines[0].status === 'PASTDUE';
    if (stage !== 'lookup' && stopFor(ac)) { resetVerify(); setVerified(false); setKind(kind0); setFromAccount(false); setStage('lookup'); return; } // A1 — the Tweak shows the stop on LOOKUP
    if (stage === 'verify' && pd) { setVerified(true); if (kind === 'addLine') afterVerify('addLine', ac); else { setKind('accountLookup'); setStage('account'); } }
    else if (stage === 'account' && !verified && !pd) { resetVerify(); setStage('verify'); }
  }, [acctKey]);
  // Tweaks · Lookup by — Phone · ESN – phone found · ESN – no phone (PIN only) (spec §13.2). Applies at once: on 02 it
  // switches the tab (or re-answers an ESN lookup already made); after 02 it redoes the lookup with the test value for that
  // type, so 03 / 04 show the case straight away (ESN – no phone → 03 opens on the PIN, 04 has no Main Phone Number).
  const lbKey = tw.lookupBy + '|' + tw.esnId;
  const prevLb = React.useRef(lbKey);
  React.useEffect(() => {
    if (prevLb.current === lbKey) return;
    prevLb.current = lbKey;
    const nb = tw.lookupBy === 'esn' ? 'esn' : 'phone';
    const mock = nb === 'phone' ? '3055551001' : SM_V_MOCK.esn;
    if (stage === 'lookup') { // the Tweak now just prefills the field with the mock phone / ESN
      if (nb !== by || !val) { resetLookup(); setTouched(true); setEntry(mock); return; }
      if (acct) setAcct(smLookupAccount(tw, by, val));
      return;
    }
    const v = nb === by ? val : mock;
    if (nb !== by) setEntry(v);
    setLookAlert(null); setAcct(smLookupAccount(tw, nb, v));
    if (stage === 'verify') verifyScreen();
  }, [lbKey]);
  // Verify mode tweak forces the VERIFY screen (reference Number Change): OTP (default) · PIN · Locked.
  const verifyScreen = () => { resetVerify(); if (tw.verify === 'fallback' || tw.verify === 'locked') setVState(tw.verify); };
  const firstVerifyKey = React.useRef(true);
  React.useEffect(() => {
    if (firstVerifyKey.current) { firstVerifyKey.current = false; return; }
    if (stage === 'verify') verifyScreen();
  }, [tw.verify]);
  // PIN status tweak (reference): Verified → VERIFY is skipped · Not verified / Expired → back to VERIFY (Expired adds the 15-min notice).
  const firstPinState = React.useRef(true);
  React.useEffect(() => {
    if (firstPinState.current) { firstPinState.current = false; return; }
    if (!acct) return;
    if (tw.pinState === 'verified') { if (stage === 'verify') { setVerified(true); afterVerify(); } return; }
    if (stage !== 'lookup' && stage !== 'verify' && acct.lines[0].status !== 'PASTDUE' && !cfg.noVerify) { setVerified(false); setKind(kind0); setFromAccount(false); verifyScreen(); setStage('verify'); }
  }, [tw.pinState]);
  const stopFor = (ac) => !!stopMsg(ac);
  const proceed = (ac) => {
    if (cfg.noVerify) return setStage('svc1');
    if (stopFor(ac)) return; // A1 — the stop message shows on LOOKUP; PASTDUE no longer jumps to the account page from these tiles
    // Past due: VERIFY is skipped (§3). Add Line goes straight on to the Add Line flow — legacy lets a line be added
    // whatever line 1's status; every other service lands on the account page.
    if (ac.lines[0].status === 'PASTDUE') { setVerified(true); if (kind === 'addLine') return afterVerify('addLine', ac); setKind('accountLookup'); setStage('account'); return; }
    if (smReadTw().pinState === 'verified') { setVerified(true); return afterVerify(kind, ac); } // PIN already verified → skip VERIFY
    verifyScreen(); setStage('verify');
  };
  // Number Change (C1): "Begin verification" first asks the legacy question in the drawer; YES goes on to VERIFY.
  const [ncAsk, setNcAsk] = React.useState(null); // { yes, no }
  const runLookup = (confirmed) => {
    if (lineStop) return;
    if (kind0 === 'numberChange' && confirmed !== true) return setNcAsk({ yes: () => { setNcAsk(null); runLookup(true); }, no: () => setNcAsk(null) }); // Cancel only closes the drawer — stay on LOOKUP
    if (!acct) return fetchAcct(proceed); // ESN (or not looked up yet): look up, then go on
    if (verified) return afterVerify();
    proceed(acct);
  };
  // No auto-lookup on the 10th digit any more: 10 digits may be the start of an ESN, so the type is only decided on Begin verification.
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
  // Tweaks "Jump to" (reference): opens a step with the test number filled in.
  const jumpTo = (to) => {
    if (to === 'lookup') return backToLookup();
    let ac = acct;
    if (!ac) { // test number for the Lookup by tweak: a phone, or the spec's real test ESN
      const nb = tw.lookupBy === 'esn' ? 'esn' : 'phone', v = nb === 'phone' ? '3055551001' : SM_V_MOCK.esn;
      setEntry(v);
      ac = smLookupAccount(tw, nb, v); setAcct(ac); setLookAlert(null);
    }
    if (to === 'verify') { if (tw.pinState === 'verified') setTw('pinState', 'notVerified'); setVerified(false); setKind(kind0); setFromAccount(false); verifyScreen(); setStage('verify'); return; }
    setVerified(true); setKind(kind0); setFromAccount(false);
    if (kind0 === 'addLine') return afterVerify('addLine', ac); // 04 = the Add Line flow (or the account page at 5 lines)
    setStage(firstSvc(kind0));
  };
  React.useEffect(() => { if (stage === 'account' && acct && hsBlocked()) onCancel(); }, [stage, acct, tw.reDevice, tw.hsPayFlag]);
  // Tweaks · Add Line · Entry point "Account page footer" opens Account Lookup on the account page (lookup + VERIFY done).
  React.useEffect(() => { if (startAt) jumpTo(startAt); }, []);
  const backToLookup = () => { resetVerify(); setVerified(false); setKind(kind0); setFromAccount(false); setStage('lookup'); };

  // ── VERIFY ─────────────────────────────────────────────
  // Same as the reference Simple Mobile Number Change / Device Upgrade (SmNcCpniForm): 4-digit PIN · Validate PIN ·
  // Resend after 90 s. Code (6 digits): 123456 OK · 124160 / 125030 → carrier 12416 / 12503 → PIN · 000000 → Locked. PIN (4): 1234 OK · 0000 → Locked.
  // ESN lookup whose answer had no 10-digit phone → "PIN only" (spec §6.6 b, 8 Dec #91175): 03 opens straight on the PIN
  // state — no code, no Resend, no number line — and the PIN is checked against the ESN (HANDSET). An ESN lookup that
  // returned a phone works exactly like a phone lookup (number shown, same verify card).
  const pinOnly = by === 'esn' && !!acct && !acct.phone;
  const onPinValid = () => { setVerified(true); afterVerify(); };
  const onPinWrong = (v) => {
    if (v === SM_V_MOCK.pinLock || v === SM_V_MOCK.codeLock) { setVState('locked'); return true; }
    if (!pinOnly && vState === 'pin' && (v === SM_V_MOCK.codeFb1 || v === SM_V_MOCK.codeFb2)) { setFbCode(v === SM_V_MOCK.codeFb1 ? '12416' : '12503'); setVState('fallback'); return true; } // already on PIN when PIN only
    return false;
  };
  const verifyId = smFmtPhone(acct ? acct.phone : '');

  // ── Navigation between services ────────────────────────
  // From the account page (verified): the service step opens directly for that line — Upgrade → NEW DEVICE,
  // Number Change → the confirm question first, then CONFIRM. Back returns to the account page.
  const openSvc = (k, idx = 0, confirmed) => {
    if (k === 'numberChange' && confirmed !== true) return setNcAsk({ yes: () => { setNcAsk(null); openSvc(k, idx, true); }, no: () => setNcAsk(null) });
    setKind(k); setLineIdx(idx); setFromAccount(true); setStage(SM_SVC[k].noVerify || verified ? firstSvc(k) : 'verify'); };
  const toAccount = () => { setKind('accountLookup'); setFromAccount(false); setStage('account'); };
  // Back from a service's first step = the screen before it, as Tracfone: the account page when it was opened from there;
  // from its own tile the VERIFY screen (code entry again), or LOOKUP when VERIFY was skipped (past due / no-verify service).
  const leave = () => {
    if (fromAccount) return toAccount();
    if (noVerify) return setStage('lookup');
    setVerified(false); verifyScreen(); setStage('verify');
  };
  // Reactivation opens inside the account page on one line (§9.1); kept here so the Tweaks know when it's open.
  const [reLine, setReLine] = React.useState(null);
  // Tweaks · Add Line "Reactivation / Device Upgrade open" (Add Line spec §7): On = Reactivation on the first inactive
  // line, or Device Upgrade on line 1 when every line is active. Either one hides Back to Lookup and Add Line.
  const subOpen = (stage === 'account' && reLine != null) || (kind === 'upgrade' && fromAccount);
  const setSub = (on) => {
    if (!acct) return;
    if (!on) { if (reLine != null) { setReLine(null); setTw('reOpen', 'off'); } if (kind === 'upgrade') toAccount(); return; }
    const i = acct.lines.findIndex(l => SM_INACTIVE.includes(l.status));
    if (i >= 0) { if (stage !== 'account') toAccount(); setReLine(i); setTw('reOpen', 'line' + (i + 1)); return; }
    if (!acct.lines[0].lock) openSvc('upgrade', 0); // a locked line 1 can't upgrade (SM_LOCK_TIP)
  };
  const finish = (items) => onDone(items);
  // C2 — Refill (Make Payment) cart add; the Tweak "Refill · cart add fails" shows the error toast and stays.
  const payRefill = () => {
    if (tw.refillCart === 'msg') return bad('Request failed with status code 500');
    if (tw.refillCart === 'nomsg') return bad('An unknown error occurred');
    finish([smRefillItem(acct)]);
  };
  // Success that ends on the Simple Mobile service tiles (SIM Swap, Number Change): green toast there.
  const home = (msg) => (onSuccessHome ? onSuccessHome(msg) : onCancel());
  // Device Upgrade: after Add to cart → back to the Simple Mobile service tiles (reference + legacy), not POS home.
  const finishHub = (items) => (onDoneHub ? onDoneHub(items) : onDone(items));
  const s = { cancel: onCancel, home, finishHub, cartItems, tw, acct, lineIdx, line: acct ? acct.lines[lineIdx] : null, phone: acct ? acct.phone : phone, wait, ok, bad, leave, toAccount, openSvc, finish, stage, setStage, fromAccount, kind, by, esn };

  const backBtn = (fn, label = 'Back') => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{smT(label)}</span></BtnGhost>;
  // 16–18 digit ESNs step down to 20px so the number never runs under the Phone Number | ESN tabs; 15 digits look as before.
  const shownNum = smFmtEntry(entry);
  const DSL = window.QpayDesignSystem_d083ea || {};
  const canPay = kind === 'accountLookup' && !!acct && acct.amountDue != null;
  const payBtn = (primary) => {
    const B = primary ? BtnPrimary : BtnGhost;
    return <B onClick={payRefill}>{!primary && <span className="w-4 h-4 inline-flex">{Icon.refill}</span>}{smT('Make Payment')} · {smMoney(acct.amountDue)}</B>;
  };
  const otpBoxes = (len, invalid, onVal, onEnter, disabled) => (
    <div className={disabled ? 'opacity-50 pointer-events-none' : ''} onChange={(e) => onVal(Array.from(e.currentTarget.querySelectorAll('.qp-otp input')).map(i => i.value).join(''))} onKeyDown={e => { if (e.key === 'Enter') onEnter(); }}>
      {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { key: otpKey, length: len, integerOnly: true, mask: len === 4, size: 'large', invalid, autoFocus: !disabled })}
    </div>
  );
  const errLine = (t) => <GenErr>{smT(t)}</GenErr>; // same field error as every other carrier
  const noteBox = (icon, title, body) => (
    <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{icon}</span>
      <div><div className="text-[13px] font-bold text-text-1">{title}</div>{body && <p className="text-[12px] text-text-2 m-0 mt-0.5">{body}</p>}</div>
    </div>
  );
  // (The old "Enter Wireless Number*" phone box for ESN lookups on 03 is gone — spec §6.6: after an ESN lookup there is
  // either a phone from the answer or PIN only, so the box never shows.)

  return (
    <div>
      <FlowHead onBack={onHome || onCancel} title={viaLookup ? tr.accountLookupTitle : smT(cfg.title)} sub={viaLookup ? tr.accountLookupDesc : smT(sub)} step={stepNo} steps={steps} carrierId="simple" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="min-w-0">
                {/* One entry, no Phone Number | ESN tabs (legacy text "Phone Number or ESN"): ≤ 10 digits shows the phone format,
                    more shows plain ESN digits. The type is detected on Begin verification (10 = phone, 15–18 = ESN). */}
                <PhoneEntryField label={smT('Phone Number or ESN')} display={shownNum} empty={!val.length} active cursor={val.length < 18} onClick={() => {}} />
                {fieldErr && <GenErr>{smT(fieldErr)}</GenErr>}
                {!fieldErr && lineStop && <GenErr>{smT(lineStop)}</GenErr>}
                {lookAlert && <div className="mt-4"><GenAlert title={smT(lookAlert.title)} body={smT(lookAlert.body)} /></div>}
              </div>
              <SmKeypad onPress={press} onClear={clearAll} canClear={!!val} deleteLabel={smT('Delete')} />
            </div>
            {acct && (
              <div className="mt-6 anim-in">
                <div className={genLbl + ' mb-2.5'}>{smT('Matched line')}</div>
                <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                  <div className="flex items-center gap-6">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      {/* Label + value follow the detected type: Number for a phone lookup, ESN for an ESN lookup. */}
                      <div className={genLbl + ' mb-1'}>{by === 'esn' ? 'ESN' : smT('Number')}</div>
                      <div className={(by === 'phone' ? 'text-[30px]' : 'text-[20px]') + ' font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap'}>{by === 'phone' ? smFmtPhone(entry) : entry}</div>
                    </div>
                    {/* Number · Account details hidden until verified (no Status column — client). No amount before
                        verification (legacy rule) — Amount Due shows on the account page after VERIFY. */}
                    <div className="min-w-0 flex-1"><div className={genLbl + ' mb-1'}>{smT('Account details')}</div><div className="text-[13px] font-semibold inline-flex items-center gap-1.5 text-text-3"><span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>{smT('Hidden until verified')}</div></div>
                  </div>
                </div>
              </div>
            )}
            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              <BtnPrimary disabled={!smDetectBy(val) || !!lineStop} onClick={runLookup}>{smT(cfg.noVerify ? 'Continue' : 'Begin verification')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'verify' && acct && (
          <div className="anim-in">
            {/* 03 VERIFY — same as the reference Simple Mobile Number Change / Device Upgrade.
                PIN only (ESN lookup, no phone): no number line — the spec's PIN-state text instead. */}
            {/* Code state = "One-Time Password Required." (number in the note below); PIN states keep the PIN heading. */}
            {vState === 'pin' && !pinOnly
              ? <StepHeading title="One-Time Password Required." />
              : <StepHeading title={smT('VERIFY PIN')} sub={pinOnly ? smT('To view or change your account, please enter PIN.') : smL('Account PIN for ', 'PIN de la cuenta para ') + verifyId} />}
            {tw.pinState === 'expired' && (
              <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-qp-orange" role="status"><span className="w-4 h-4 inline-flex">{Icon.history}</span>{vState === 'pin' && !pinOnly ? 'Session expired after 15 minutes — enter the code again.' : smT('PIN session expired after 15 minutes — enter the PIN again.')}</div>
            )}
            {vState === 'locked' ? (<>
              <div role="alert" className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                <div>
                  <div className="text-[13px] font-bold text-text-1">{smT('Sorry You can no longer Proceed.')}</div>
                  <p className="text-[12px] text-text-2 m-0 mt-0.5">{smT('Please contact Customer Service to Access Your Account.')}</p>
                  <p className="text-[12.5px] font-semibold font-mono tabular-nums text-text-1 m-0 mt-1.5">1-888-424-6344 Pin: 56827</p>
                </div>
              </div>
              <FlowFooter>{backBtn(backToLookup)}<div className="flex-1" /></FlowFooter>
            </>) : (<>
              {vState === 'fallback' && !pinOnly && <div className="mb-4 anim-in"><SmMsg severity="warn" title="Text code unavailable">{'The carrier couldn\u2019t send a code to this number. Ask the customer for their 4-digit account PIN instead. Carrier message: ' + (fbCode === '12503' ? 'Mock carrier message — text messaging is unavailable for this line.' : 'Mock carrier message — a text code can\u2019t be sent to this line.')}</SmMsg></div>}
              {/* PIN only = the PIN state from the start: "Enter PIN", no intro box, no Resend (nothing was sent). */}
              <SmCpniForm key={tw.pinState + vState + fbCode + otpKey + (pinOnly ? ':pin' : '')} fallback={vState === 'fallback' || pinOnly} phone={acct.phone} expected={vState === 'fallback' || pinOnly ? SM_V_MOCK.pin : SM_V_MOCK.code} onValid={onPinValid} onWrong={onPinWrong} backBtn={backBtn(backToLookup)} />
            </>)}
          </div>
        )}

        {stage === 'account' && acct && <SmAccountView acct={acct} tw={tw} verified={verified} wait={wait} bad={bad} onBack={backToLookup} onNewLookup={() => { backToLookup(); clearAll(); }} onOpen={openSvc} reLine={reLine} setReLine={setReLine} onAddLine={() => onAddLine(acct, 'footer')} onPay={payRefill} onCart={finish} />}
        {stage.startsWith('svc') && acct && kind === 'changePlan' && <SmChangePlanStep s={s} />}
        {stage.startsWith('svc') && acct && kind === 'simSwap' && <SmSimSwapStep s={s} />}
        {stage.startsWith('svc') && acct && kind === 'numberChange' && <SmNumberChangeStep s={s} />}
        {stage.startsWith('svc') && acct && kind === 'upgrade' && <SmUpgradeStep s={s} />}
        {stage.startsWith('svc') && acct && kind === 'reactivation' && <SmReactivationStep s={s} />}
      </FlowCard>

      {ncAsk && <SmNcConfirmDrawer T={{ title: smT('Number Change'), cancel: smT('Cancel'), yes: smT('YES, Change Number'), drawerQ: smT('Are you sure you want to change your number?') }} onYes={ncAsk.yes} onCancel={ncAsk.no} />}
      <GenBusy msg={smT(busy)} />
      <SmToast toasts={toasts} onClose={dismiss} />
      <SmServiceTweaks show={showTweaksBtn} kind={kind} tw={tw} setTw={setTw} at={stage === 'lookup' ? 'lookup' : stage === 'verify' ? 'verify' : 'after'} onJump={jumpTo}
        addLine={kind0 === 'accountLookup' || kind0 === 'addLine' ? { entry: kind0 === 'addLine' ? 'tile' : 'footer', onEntry, sub: subOpen, onSub: stage === 'account' || subOpen ? setSub : null } : null} />
    </div>
  );
}

// ACCOUNT (§7) — reference GenMobile account hub: verified line · green summary card · line cards · footer Back · Refill (= Make Payment).
// Line actions sit on the line they change (spec M3 "Line actions"), not in the footer: Reactivate on each inactive line;
// on an active line 1 (the verified main line) a Manage line ▾ menu with Upgrade · SIM Swap · Number Change · Change Plan
// (lock rules apply). The footer keeps only account-wide actions. Reactivate opens inside this step (§9.1).
function SmAccountView({ acct, tw, verified, wait, bad, onBack, onNewLookup, onOpen, reLine, setReLine, onAddLine, onPay, onCart }) {
  const { VBadge, VButton, VAccordion, VAccordionPanel, VAccordionHeader, VAccordionContent } = window.QpayDesignSystem_d083ea || {};
  const [menu, setMenu] = React.useState(false);
  React.useEffect(() => {
    const i = /^line[1-4]$/.test(tw.reOpen || '') ? Number(tw.reOpen.slice(4)) - 1 : null;
    if (i == null) return setReLine(null);
    if (acct.lines[i] && SM_INACTIVE.includes(acct.lines[i].status)) setReLine(i);
  }, [tw.reOpen, acct]);
  const inactive = acct.lines.filter(l => SM_INACTIVE.includes(l.status));
  // Footer "Account actions ▾" — account-wide actions: Reactivate (inactive lines; one → opens at once, more → right drawer
  // to pick the line, same as Tracfone) and Add Line. Line 1's own services stay in Manage line ▾ on its card.
  const offIdx = acct.lines.map((l, i) => i).filter(i => SM_INACTIVE.includes(acct.lines[i].status));
  const [footMenu, setFootMenu] = React.useState(false);
  const [rePick, setRePick] = React.useState(undefined); // undefined = drawer closed · null / index = drawer open
  const startReactivate = () => { setFootMenu(false); if (offIdx.length === 1) return setReLine(offIdx[0]); setRePick(null); };
  const l1 = acct.lines[0];
  const l1Off = SM_INACTIVE.includes(l1.status);
  const line1Outdated = acct.outdated || !l1.productCode;
  const canPay = acct.amountDue != null;
  const Row = ({ label, children, mono }) => (
    <div className="py-2 border-b border-border-soft last:border-0">
      <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-text-3 mb-0.5">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
  const sectionCard = (icon, label, children, extra) => (
    <div className="rounded-xl border border-border-soft bg-surface-2 p-4 min-w-0">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{icon}</span>
        <span className="text-[12px] font-bold tracking-tight-2 text-text-1">{label}</span>
        <span className="flex-1" />{extra}
      </div>
      {children}
    </div>
  );
  const F = ({ label, children, mono }) => (
    <div className="min-w-0 flex-1"><div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{label}</div><div className={'text-[13px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div></div>
  );
  const [openLines, setOpenLines] = React.useState(() => new Set(acct.lines.map((l, i) => i).filter(i => i === 0 || SM_INACTIVE.includes(acct.lines[i].status))));
  const fields = (children) => <div className="grid gap-x-6 gap-y-3" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>{children}</div>;
  const services = [
    ...(!l1Off ? [
      { k: 'upgrade', label: smT('Upgrade Device'), icon: Icon.phone, off: l1.lock, tip: l1.lock ? SM_LOCK_TIP : undefined, go: () => onOpen('upgrade', 0) },
      { k: 'simSwap', label: smT('SIM Swap'), icon: Icon.sim, off: l1.lock, tip: l1.lock ? SM_LOCK_TIP : undefined, go: () => onOpen('simSwap', 0) },
      { k: 'numberChange', label: smT('Number Change'), icon: Icon.phone, go: () => onOpen('numberChange', 0) },
      { k: 'changePlan', label: smT('Change Plan'), icon: Icon.plan, go: () => onOpen('changePlan', 0) },
    ] : []),
    // No Add Line here: it adds a line to the whole account, so it's the footer button (legacy "Start new Line").
  ];
  const pick = (sv) => { if (sv.off) return; setMenu(false); sv.go(); };
  // Manage line ▾ — same menu as the old footer Manage account (reference GenMobile / Cricket), now on line 1's card
  // in the action slot Reactivate uses on inactive lines. Opens upward so it never runs past the bottom of the card.
  const lineMenu = (
    <div className="relative inline-flex">
      {menu && <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />}
      {VButton
        ? React.createElement(VButton, { severity: 'secondary', outlined: true, size: 'small', label: 'Manage line', iconPos: 'right', 'aria-haspopup': 'menu', 'aria-expanded': menu,
            title: 'Actions for this line only', onClick: () => setMenu(o => !o),
            icon: <span className={'w-3.5 h-3.5 inline-flex transition-transform ' + (menu ? 'rotate-180' : '')}>{Icon.chevronDown}</span> })
        : <ALNeg onClick={() => setMenu(o => !o)}>Manage line</ALNeg>}
      {menu && (
        <div role="menu" aria-label={'Manage line ' + smFmtPhone(l1.phone)} className="absolute z-50 bottom-full mb-2 right-0 w-60 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in"
          onKeyDown={e => { if (e.key === 'Escape') setMenu(false); }}>
          {services.map((sv, i) => (
            <button key={sv.k} type="button" role="menuitem" autoFocus={i === 0} aria-disabled={sv.off || undefined} title={sv.tip} onClick={() => pick(sv)}
              className={'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold transition-colors text-left focus-visible:bg-surface-2 outline-none ' + (i ? 'border-t border-border-soft ' : '') + (sv.off ? 'text-text-3 cursor-not-allowed' : 'text-text-1 hover:bg-surface-2')}>
              <span className={'w-4 h-4 inline-flex ' + (sv.off ? 'text-text-3' : 'text-text-2')}>{sv.icon}</span>
              <span className="flex-1 min-w-0">{sv.label}{sv.sub && <span className="block text-[11px] font-normal text-text-3 font-mono tabular-nums">{sv.sub}</span>}</span>
              {sv.off && <span className="w-3.5 h-3.5 inline-flex text-text-3">{Icon.pin}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
  return (
    <div className="anim-in">
      {/* No "Customer verified" / "Verification skipped" line here — legacy shows neither. */}
      {reLine == null && inactive.length > 0 && <SmMsg severity="warn" className="mb-4" title={"Line(s) Need Reactivation"}>{inactive.length} line(s) on this account are inactive or expired and need reactivation. Use Account actions → Reactivate to restore service.</SmMsg>}
      {reLine == null && inactive.length === 0 && line1Outdated && <SmMsg severity="info" className="mb-4" title={"Plan No Longer Available"}>{smT('This customer\'s current plan is outdated and cannot be renewed. Please use "Change Plan" to select a current plan before processing payment.')}</SmMsg>}

      {/* Account Information — one green summary card (reference GenMobile hub card). */}
      <div className="rounded-xl border p-5" role="group" aria-label="Account Information" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
        <div className="flex items-center gap-5">
          <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{smT('Main Phone Number')}</div>
            <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap font-mono tabular-nums">{acct.phone ? smFmtPhone(acct.phone) : 'N/A'}</div>
          </div>
          <F label={smT('Account ID')} mono>{acct.billingAccountID || '—'}</F>
          <F label={smT('Account Status')}>{SM_INACTIVE.includes(acct.status) && VBadge ? <VBadge variant="tag" severity={smStatusSev(acct.status)} value={acct.status} /> : acct.status}</F>
          <F label={smT('Total Active Lines')} mono>{acct.deviceCount}</F>
          {canPay && <F label={smT('Amount Due')} mono>{smMoney(acct.amountDue)}</F>}
        </div>
      </div>

      {reLine != null ? (
        <>
          <SmReactivateInline acct={acct} idx={reLine} tw={tw} wait={wait} bad={bad} payBtn={canPay ? <BtnGhost onClick={onPay}><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{smT('Refill')} · {smMoney(acct.amountDue)}</BtnGhost> : null}
            onCancel={() => { setReLine(null); onNewLookup(); }} onCart={onCart} />
        </>
      ) : (
        <>
          {/* Single column, like the other carriers: Account Information, then the lines as Cricket's
              expandable line cards ("Line n" pill + chevron) under Plan Information. */}
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{smL('Plan Information', 'Información del Plan')} ({acct.lines.length})</div>
            {/* Lines — same expandable line cards as Cricket's Add-a-line Review ("Lines Information"):
                header = "Line n" pill + chevron; body = plan name, number · ZIP, then a dashed-divider status row. */}
            <div className="space-y-2.5">
              {acct.lines.map((l, i) => {
                const off = SM_INACTIVE.includes(l.status);
                const isOpen = openLines.has(i);
                const discontinued = (i === 0 && line1Outdated) || !l.productCode;
                const toggle = () => setOpenLines(st => { const n = new Set(st); if (n.has(i)) n.delete(i); else n.add(i); return n; });
                return (
                  <div key={i} className="bg-surface border border-border-soft rounded-xl">
                    <button type="button" onClick={toggle} aria-expanded={isOpen} aria-label={(isOpen ? 'Hide' : 'Show') + ' line ' + (i + 1) + ' details'}
                      className="w-full flex items-center gap-3 p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-qp-red rounded-xl">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-border-soft px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-text-3 shadow-[0_0_0_3px_rgba(100,100,100,0.18)]" />{smT('Line')} {i + 1}</span>
                      <div className="flex-1" />
                      <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0 transition-transform" style={{ transform: isOpen ? 'none' : 'rotate(-90deg)' }}>{Icon.chevronDown}</span>
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 anim-in">
                        {/* Details — same label / value fields as the account card above (other carriers' detail grid);
                            Status sits with them, and the line's own action is at the end of the same row:
                            Reactivate on an inactive line, Manage line ▾ on an active line 1. */}
                        <div className="pt-3 border-t border-dashed border-border-soft grid gap-x-6 gap-y-3 items-start" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr)) 128px' }}>
                          <F label={smT('Phone Number')} mono>{smLineNo(l, i)}</F>
                          <F label={smT('Zip Code')} mono>{l.zip || '—'}</F>
                          <F label={smT('Plan Name')}>{discontinued ? <span className="italic font-medium text-text-3">{smT('Discontinued')}</span> : (l.productName || 'Not Specified')}</F>
                          <F label={smT('Status')}>
                            <span className="flex items-center gap-2 flex-wrap">
                              {VBadge ? <VBadge variant="tag" severity={smStatusSev(l.status)} value={l.status} /> : l.status}
                              {l.lock && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-3" title={SM_LOCK_TIP}><span className="w-3 h-3 inline-flex">{Icon.pin}</span>Locked</span>}
                            </span>
                          </F>
                          <div className="justify-self-end self-center">
                            {!off && i === 0 && services.length > 0 && lineMenu}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          {/* Footer = account-wide actions only. The line actions moved onto line 1's card (Manage line ▾).
              Add Line = legacy "Start new Line", right side next to Refill (same as Cricket / Verizon) (lookup spec §7.6 · Add Line spec §4): opens the
              Add Line flow for this account. Disabled at 5 active lines (customerAccount.totalActiveLines) with no message —
              legacy only disables it; enabled whatever line 1's status is. Hidden with Back to Lookup while Reactivation
              (this branch) or Device Upgrade (its own step) is open. */}
          <FlowFooter>
            <BtnGhost onClick={onBack}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{smT('Back to Lookup')}</span></BtnGhost>
            <div className="flex-1" />
            {/* Account actions ▾ — same drop-up menu as the Tracfone / GenMobile / Cricket footer, next to the primary. */}
            {/* Nothing to reactivate → just the Add Line button (disabled at 5 active lines, no message — legacy). */}
            {offIdx.length === 0 ? (acct.activeLines >= 5
              ? <span aria-disabled="true" className="opacity-40 pointer-events-none"><ALNeg><span className="w-4 h-4 inline-flex">{Icon.plus}</span>{smT('Add Line')}</ALNeg></span>
              : <ALNeg onClick={onAddLine}><span className="w-4 h-4 inline-flex">{Icon.plus}</span>{smT('Add Line')}</ALNeg>) : (
            <div className="relative inline-flex">
              {footMenu && <div className="fixed inset-0 z-40" onClick={() => setFootMenu(false)} />}
              <ALNeg onClick={() => setFootMenu(o => !o)}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>{smT('Account actions')}<span className={'w-3 h-3 inline-flex ml-0.5 transition-transform ' + (footMenu ? 'rotate-180' : '')}>{Icon.chevronDown}</span></ALNeg>
              {footMenu && (
                <div role="menu" aria-label="Account actions" className="absolute z-50 bottom-full mb-2 right-0 w-64 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
                  {offIdx.length > 0 && (
                    <button type="button" role="menuitem" onClick={startReactivate}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left">
                      <span className="w-4 h-4 inline-flex text-text-2">{Icon.refill}</span><span className="flex-1">{smT('Reactivate')}</span>
                      {offIdx.length > 1 && <span className="w-3.5 h-3.5 inline-flex text-text-3 -rotate-90">{Icon.chevronDown}</span>}
                    </button>
                  )}
                  {/* Add Line: disabled at 5 active lines with no message — legacy only disables it. */}
                  <button type="button" role="menuitem" disabled={acct.activeLines >= 5} onClick={() => { setFootMenu(false); onAddLine(); }}
                    className={'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left disabled:opacity-40 disabled:pointer-events-none' + (offIdx.length > 0 ? ' border-t border-border-soft' : '')}>
                    <span className="w-4 h-4 inline-flex text-text-2">{Icon.plus}</span><span className="flex-1">{smT('Add Line')}</span>
                  </button>
                </div>
              )}
            </div>)}
            {/* Refill always in place: disabled (not hidden) when the main line is inactive or there's no amount due. */}
            {<BtnPrimary disabled={!canPay} onClick={onPay}>{smT('Refill')}{canPay ? ' · ' + smMoney(acct.amountDue) : ''}</BtnPrimary>}
          </FlowFooter>
        </>
      )}
      {/* Reactivate — pick the line (2+ inactive lines): same right drawer as Tracfone's Manage account options. */}
      {rePick !== undefined && document.getElementById('stage') && ReactDOM.createPortal(<>
        <div className="absolute inset-0 bg-black/40 z-[1002]" onClick={() => setRePick(undefined)} />
        <div role="dialog" aria-modal="true" aria-labelledby="sm-re-t" className="absolute right-0 top-0 bottom-0 w-[460px] max-w-full bg-surface border-l border-border-soft z-[1003] flex flex-col anim-drawer"
          onKeyDown={e => { if (e.key === 'Escape') setRePick(undefined); }}>
          <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
            <div className="min-w-0"><h3 id="sm-re-t" className="text-base font-bold tracking-tight-2 text-text-1 m-0">{smT('Reactivate')}</h3>
              <div className="text-[11px] text-text-3 mt-0.5 truncate">{smT('Select the line to reactivate.')}</div></div>
            <button type="button" onClick={() => setRePick(undefined)} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
          </div>
          <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 flex flex-col gap-3" role="radiogroup" aria-label="Inactive lines">
            {offIdx.map(i => { const l = acct.lines[i]; const on = rePick === i; const sel = () => setRePick(i);
              return (
                <div key={i} role="radio" aria-checked={on} tabIndex={0} onClick={sel} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel(); } }}
                  className={'relative rounded-2xl border bg-surface overflow-hidden transition-all text-left cursor-pointer flex flex-col ' + (on ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
                  <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' + (on ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
                    <div className="min-w-0">
                      <div className={'text-[10px] font-bold uppercase tracking-[0.08em] ' + (on ? 'text-qp-red' : 'text-text-3')}>{smT('Line')} {i + 1}</div>
                      <div className="text-[14px] font-bold tracking-tight-2 text-text-1 font-mono tabular-nums whitespace-nowrap">{smLineNo(l, i)}</div>
                    </div>
                    {VBadge ? <VBadge variant="tag" severity={smStatusSev(l.status)} value={l.status} /> : l.status}
                  </div>
                  <div className="px-4 py-3"><div className="text-[12px] text-text-2 truncate">{l.productName || 'Not Specified'}</div></div>
                </div>
              ); })}
          </div>
          <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
            <BtnGhost onClick={() => setRePick(undefined)} className="flex-1 justify-center">{smT('Cancel')}</BtnGhost>
            <BtnPrimary disabled={rePick == null} onClick={() => { const i = rePick; setRePick(undefined); setReLine(i); }} className="flex-1 justify-center">{smT('Continue')}</BtnPrimary>
          </div>
        </div>
      </>, document.getElementById('stage'))}
    </div>
  );
}

// Cancel confirm — same right drawer as the reference Simple Mobile Number Change confirm drawer
// (portal into #stage, 460px, title + close, body, two equal footer buttons); the question is a DS VMessage.
function SmCancelDrawer({ title, question, sub, yes, no, onYes, onNo }) {
  const { VMessage } = window.QpayDesignSystem_d083ea || {};
  title = smT(title); question = smT(question); sub = smT(sub); yes = smT(yes); no = smT(no); // listed texts switch to ES
  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); onNo(); } };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);
  const stage = document.getElementById('stage');
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onNo} className="absolute inset-0 bg-black/40 z-[1002]" />
      <div role="dialog" aria-modal="true" aria-labelledby="sm-cx-t" className="absolute right-0 top-0 bottom-0 w-[460px] max-w-full bg-surface border-l border-border-soft z-[1003] flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 id="sm-cx-t" className="text-base font-bold tracking-tight-2 text-text-1 m-0">{title}</h3>
          <button type="button" onClick={onNo} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-6">
          {VMessage ? React.createElement(VMessage, { severity: 'warn', subtitle: sub }, question) : <p className="text-[14px] font-semibold text-text-1 m-0">{question}</p>}
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onNo} className="flex-1 justify-center">{no}</BtnGhost>
          <BtnPrimary onClick={onYes} className="flex-1 justify-center">{yes}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

// Reactivation (§9.1) — inside ACCOUNT, replacing the line cards. Click a plan = select + price it.
function SmReactivateInline({ acct, idx, tw, wait, bad, payBtn, onCancel, onCart }) {
  const { VBadge, VProgressSpinner } = window.QpayDesignSystem_d083ea || {};
  const line = acct.lines[idx];
  const hotspot = tw.reDevice === 'hotspot';
  const mode = tw.rePlans === false || tw.rePlans === 'none' ? 'none' : tw.rePlans === 'plain' ? 'plain' : 'some';
  const plans = mode === 'none' ? [] : [
    ...SM_SVC_PLANS.filter(p => p.cat === (hotspot ? 'HOTSPOT' : 'HANDSET')).slice(0, 3),
    ...(mode === 'plain' ? [{ id: 'plain-25', plain: true, name: 'Simple Mobile $25 Plan', amount: 25, planLenght: '30 Days', autoPay: '', abbr: [], full: [], data: '', talk: '', text: '' }] : []),
  ];
  const [sel, setSel] = React.useState(null);
  const [pricing, setPricing] = React.useState(false);
  const [est, setEst] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [details, setDetails] = React.useState(null);
  const [ask, setAsk] = React.useState(false);
  const pick = (id) => {
    setSel(id); setEst(null); setErr(''); setPricing(true);
    if (tw.rePricing === 'pricing') return; // design review: keep the "Getting plan pricing..." state on screen
    wait('Estimating reactivation cost...', 900, () => {
      setPricing(false);
      if (tw.rePricing === 'noTotal') return setErr('Plan not eligible for reactivation');
      if (tw.rePricing === 'fail') { bad('Reactivation failed. Error: Request failed with status code 500'); return setErr('Could not calculate estimate. Please try again.'); }
      setEst(plans.find(p => p.id === id).amount);
    });
  };
  const name = idx === 0 ? acct.identifier : line.phone;
  const pay = () => wait('Loading...', 700, () => {
    if (tw.reCart === 'fail') return bad('Reactivation failed. Error: An unknown error occurred');
    onCart([{ cat: 'service', title: `Simple Mobile Reactivation - ${name}`, sub: plans.find(p => p.id === sel).name, price: est, icon: Icon.refill, meta: { noTax: true, noCarrierFee: true, sm: { kind: 'reactivation', phone: line.phone, hotspot } } }]);
  });
  return (
    <div className="mt-5 anim-in">
      {/* Reactivate Service — step heading + review cards, same as the other carriers' Review steps (no icon title). */}
      <StepHeading title="Reactivate Service" />
      <div className="grid grid-cols-3 gap-3">
        <window.ReviewCard label="Line to Reactivate"><span className="font-mono tabular-nums">{line.phone ? smFmtPhone(line.phone) : 'N/A'}</span></window.ReviewCard>
        <window.ReviewCard label={smT('Status')}>{VBadge ? <VBadge variant="tag" severity={smStatusSev(line.status)} value={line.status} /> : line.status}</window.ReviewCard>
        <window.ReviewCard label={smT('ZIP Code')}><span className="font-mono tabular-nums">{line.zip || '—'}</span></window.ReviewCard>
      </div>
      <div className="mt-5"><StepHeading title={smT('Select a Plan')} sub="Tap any plan to select, or “More…” for the full plan details." /></div>
      {plans.length === 0 ? <SmMsg severity="info">No eligible plans found for this line. Please contact support.</SmMsg> : (
        /* Same plan cards as Simple activation / AT&T / Cricket (PlanCardDetailed, “More…” → plan drawer). */
        <div className="grid grid-cols-3 gap-3 items-stretch" role="radiogroup" aria-label="Reactivation plans">
          {plans.map(p => (
            <div key={p.id} role="radio" aria-checked={sel === p.id} tabIndex={0} className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qp-red"
              onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(p.id); } }}>
              <window.PlanCardDetailed plan={smToCardPlan(p)} selected={sel === p.id} onSelect={() => pick(p.id)} onDetails={() => setDetails(p)} />
            </div>
          ))}
        </div>
      )}
      {pricing && (
        <div className="mt-4 flex items-center gap-2.5 text-[12.5px] font-semibold text-text-2" aria-live="polite">
          {VProgressSpinner && React.createElement(VProgressSpinner, { style: { width: 20, height: 20 }, strokeWidth: '6' })}Getting plan pricing...
        </div>
      )}
      {err && <SmMsg severity="error" className="mt-4">{err}</SmMsg>}
      {est != null && <div className="mt-4"><SmPriceBox rows={[]} total={est} totalLabel="Estimated Total" /></div>}
      <FlowFooter>
        <BtnGhost onClick={() => setAsk(true)}>{smT('Cancel')}</BtnGhost>
        <div className="flex-1" />
        {payBtn}
        <BtnPrimary disabled={est == null || pricing || !!err} onClick={pay}>Reactivate & Pay</BtnPrimary>
      </FlowFooter>
      {ask && <SmCancelDrawer title="Reactivate Service" question="Are you sure you want to cancel the reactivation?"
        sub="The plan you picked will be cleared and you'll start a new lookup." yes="Yes, Cancel" no="No, Continue"
        onYes={() => { setAsk(false); onCancel(); }} onNo={() => setAsk(false)} />}
      {details && <SmPlanDrawer plan={details} isSelected={sel === details.id} onClose={() => setDetails(null)} onSelect={() => { pick(details.id); setDetails(null); }} />}
    </div>
  );
}

// Quick Pay is its own flow (no VERIFY): simple-quickpay.jsx.
function SmService(props) { return props.kind === 'quickpay' ? <SmQuickPay {...props} /> : <SmServiceInner {...props} />; }

Object.assign(window, { SmService, SmServiceInner, SmAccountView, SmReactivateInline, SM_SVC });
