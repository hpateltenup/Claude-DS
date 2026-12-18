// Cricket Account Lookup — CPNI-gated service payment lookup.
// Reuses the ATT Account Lookup's exact CPNI sub-stepper (ID presented →
// identity match → [name/PIN alternate path] → CPNI attestation → hard-stop
// Access Denied), its keypad phone-entry step, and the Activation flow's
// Disclosure/Terms drawer for the final "all sales final" ack. Only new
// pieces, called out because no existing QPAY pattern covers them:
//   - the 15-minute CPNI session skip (sessionStorage-backed)
// Step 1 is always CARRIER (preset to Cricket, shown completed); Review is
// the final step — its "Refill" button sends the full balance due straight
// to the shared cart (same one-tap pattern as ATT's Account Lookup), no
// separate payment/amount step, no in-panel payment method/cash/change, and
// no confirmation screen.

const CPNI_SESSION_MS = 15 * 60 * 1000;
function ckSessionKey(phone) { return 'cpniSession_cricket_' + phone; }
function ckReadSession(phone) {
  try {
    const raw = sessionStorage.getItem(ckSessionKey(phone));
    if (!raw) return null;
    const { ts } = JSON.parse(raw);
    return (Date.now() - ts < CPNI_SESSION_MS) ? ts : null;
  } catch (e) { return null; }
}
function ckWriteSession(phone) {
  try { sessionStorage.setItem(ckSessionKey(phone), JSON.stringify({ ts: Date.now() })); } catch (e) {}
}

// Change Plan — demo stand-ins for the legacy endpoints. Eligibility is
// server-side (exchange-plans); client only sorts data-only (talk === 'NA') last.
function ckExchangePlans() {
  const list = window.CRICKET_EXCHANGE_PLANS || PLANS.cricket;
  return list.map((p, i) => [p, i]).sort((a, b) => ((a[0].talk === 'NA') - (b[0].talk === 'NA')) || a[1] - b[1]).map(x => x[0]);
}
// POST /order/price-order — TODAY bills the new plan now; NEXT BILL defers it.
function ckPriceOrder(req, amount) {
  return new Promise(res => setTimeout(() => {
    const today = req.orderInfo[0].effectiveDate === 'TODAY' ? amount : 0;
    res({ priceSummary: { costToday: today, costNextMonth: amount, todaysDiscount: 0, nextMonthDiscount: 0 },
      linePriceDetails: [{ linePriceSummary: { dueAmount: today } }] });
  }, 450));
}

// Add-Ons — demo stand-ins. POST /addons/validate (last-selected add-on only):
// one monthly ILD pack per line, so a new monthly International Calling pack
// forces removal of a current monthly ILD pack (isValid false → dialog).
function ckValidateAddon(addon, currentActive, selected) {
  return new Promise(res => setTimeout(() => {
    const clash = addon.billing === 'monthly' && addon.type === 'International Calling'
      ? currentActive.filter(c => c.addOnType === 'REGULAR' && /Calling/i.test(c.addOnName)) : [];
    const selClash = addon.billing === 'monthly' && addon.type === 'International Calling'
      ? (selected || []).map(a => CRICKET_ADDONS.find(x => x.id === a.addonId)).filter(x => x && x.id !== addon.id && x.billing === 'monthly' && x.type === 'International Calling').map(x => ({ id: x.id, addOnName: x.name })) : [];
    const all = [...clash, ...selClash];
    res(all.length ? { isValid: false, addOnDetails: addon, toBeAdded: [addon], toBeRemoved: all } : { isValid: true, addOnDetails: addon, toBeAdded: null, toBeRemoved: null });
  }, 300));
}
// POST /order/price-order (effectiveDate TODAY, CHANGESERVICES, calculateTax true)
function ckPriceAddons(adds, planPrice) {
  return new Promise(res => setTimeout(() => {
    let today = 0, mrc = 0;
    adds.forEach(a => { const ad = CRICKET_ADDONS.find(x => x.id === a.addonId); if (!ad) return; const amt = ad.rate * (a.qty || 1); today += amt; if (ad.billing === 'monthly') mrc += amt; });
    res({ priceSummary: { costToday: Math.max(0, +today.toFixed(2)), costNextMonth: +(planPrice + mrc).toFixed(2), todaysDiscount: 0, nextMonthDiscount: 0, taxesandFees: 0 } });
  }, 350));
}
// POST /addons → { orderId, conversationId }
function ckCreateAddonOrder() {
  return new Promise(res => setTimeout(() => res({ orderId: 'CKAO' + String(Date.now()).slice(-8), conversationId: 'INCOMM' }), 450));
}

function CricketChangePlanTermsDialog({ lang, intro, onAgree, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [state, setState] = React.useState('loading');
  React.useEffect(() => { const t0 = setTimeout(() => setState('ok'), 500); return () => clearTimeout(t0); }, []);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label={L('Terms & Conditions','Términos y Condiciones')} className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0">{L('Terms & Conditions','Términos y Condiciones')}</h3>
          <button onClick={onClose} aria-label={L('Close','Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 text-[12.5px] text-text-2 leading-relaxed space-y-3" aria-busy={state === 'loading'}>
          {state === 'loading' && <div className="space-y-2.5">{[92, 100, 84, 96, 70].map((w, i) => <div key={i} className="h-3 rounded bg-surface-2 animate-pulse" style={{ width: w + '%' }}></div>)}</div>}
          {state === 'ok' && <>
            <p className="m-0">{intro || L('Changing the rate plan on this Cricket line is subject to the Cricket Wireless Customer Service Agreement, including rate plan terms, network management practices, and dispute resolution by arbitration.','El cambio de plan en esta línea Cricket está sujeto al Acuerdo de Servicio al Cliente de Cricket Wireless, incluidos los términos del plan, las prácticas de gestión de red y la resolución de disputas por arbitraje.')}</p>
            <p className="m-0">{L('Data speeds may be reduced during times of network congestion. Taxes and regulatory fees are additional and vary by location.','Las velocidades de datos pueden reducirse durante congestión de red. Los impuestos y cargos regulatorios son adicionales y varían por ubicación.')}</p>
          </>}
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Close','Cerrar')}</BtnGhost>
          <BtnPrimary disabled={state !== 'ok'} onClick={onAgree} className="flex-1 justify-center">{L('Customer Agrees','Cliente Acepta')}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

// mode="changePlan" (Carrier Hub → Change Plan): same lookup + CPNI gate, then
// straight into 04 CHANGE / 05 CONFIRM / 06 PAY — mirrors ATT AccountLookup mode.
function CricketAccountLookup({ tr, lang, mode = 'lookup', showTweaksBtn, onCancel, onChangeCarrier, onAdd, onAddLine }) {
  const isCP = mode === 'changePlan';
  const isAO = mode === 'addons';
  const isAL = mode === 'addLine';
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'cricket');

  const [phone, setPhone] = React.useState('');
  const [stage, setStage] = React.useState('lookup'); // lookup|id|identity|name|pin|cpni|review|selectplan|confirm|disclaimer|fail
  const [idAck, setIdAck] = React.useState(false);
  const [cpniAck, setCpniAck] = React.useState(false);
  const [saleAck, setSaleAck] = React.useState(false);
  const [planAck, setPlanAck] = React.useState(false);
  const [alImei, setAlImei] = React.useState('');
  const [alDeviceUnit, setAlDeviceUnit] = React.useState(null);
  const [alSimType, setAlSimType] = React.useState('physical');
  const [alSim, setAlSim] = React.useState('');
  const [alEsimComp, setAlEsimComp] = React.useState(0);
  const [alPlan, setAlPlan] = React.useState(null);
  const [alAddons, setAlAddons] = React.useState([]);
  const [alIsPort, setAlIsPort] = React.useState(false);
  const [alPort, setAlPort] = React.useState({ carrier: '', phone: '', billingAcct: '', ssn: '', pin: '', zip: '' });
  const [alPortElig, setAlPortElig] = React.useState('idle');
  const [alLines, setAlLines] = React.useState([]);
  const [alOpenLines, setAlOpenLines] = React.useState(() => new Set([0]));
  const [alLineAsk, setAlLineAsk] = React.useState(false);
  const [alAck, setAlAck] = React.useState(false);
  const [alRateAck, setAlRateAck] = React.useState(false);
  const [alAutopay, setAlAutopay] = React.useState(false);
  const [alCsaAck, setAlCsaAck] = React.useState(false);
  const [alTcAckOpen, setAlTcAckOpen] = React.useState(false);
  const [alCsaOpen, setAlCsaOpen] = React.useState(false);
  const alAgreementsAccepted = [alAck, alCsaAck].filter(Boolean).length;
  const [alPricing, setAlPricing] = React.useState({ status: 'idle', data: null });
  const alSeq = React.useRef(0);
  React.useEffect(() => { if (isAL) ckFetchEsimCompensation().then(v => setAlEsimComp(+v || 0)).catch(() => {}); }, [isAL]);
  const [selectedPlan, setSelectedPlan] = React.useState(null);
  // Change-plan branch state
  const [effDate, setEffDate] = React.useState('TODAY'); // 'TODAY' | 'NEXT BILL'
  const [pricing, setPricing] = React.useState({ status: 'idle', data: null, error: null });
  const priceSeq = React.useRef(0);
  // CricketNova20PlanMessageIsEnabled — fetched in production (fetch failure → false); simulated on.
  const ratePlanFlag = true;
  const [rateNoticeOpen, setRateNoticeOpen] = React.useState(false);
  const [rateAck, setRateAck] = React.useState(false);
  const [cpTermsOpen, setCpTermsOpen] = React.useState(false);
  // Add-Ons branch state
  const [aoAdds, setAoAdds] = React.useState([]);        // [{ addonId, qty }]
  const [aoRemoved, setAoRemoved] = React.useState([]);  // addOnCode[]
  const [aoPricing, setAoPricing] = React.useState({ status: 'idle', data: null });
  const [aoValidating, setAoValidating] = React.useState(false);
  const [aoDialog, setAoDialog] = React.useState(null);  // { addon, toBeAdded, toBeRemoved }
  const [aoAck, setAoAck] = React.useState(false);
  const [aoTermsOpen, setAoTermsOpen] = React.useState(false);
  const [aoDetails, setAoDetails] = React.useState(null);
  const [aoBusy, setAoBusy] = React.useState(false);
  const aoSeq = React.useRef(0);
  const aoBusyRef = React.useRef(false);
  const [detailsPlan, setDetailsPlan] = React.useState(null);
  const [pin, setPin] = React.useState('');
  const [pinResent, setPinResent] = React.useState(false);
  const resendTimer = React.useRef(null);
  const [fail, setFail] = React.useState(null);
  const [consentDenied, setConsentDenied] = React.useState(false);
  const [skippedSession, setSkippedSession] = React.useState(false);
  const [tcOpen, setTcOpen] = React.useState(false);
  const [enrolled, setEnrolled] = React.useState({ autopay: false, roaming: false });
  const [enrollAsk, setEnrollAsk] = React.useState(null); // 'autopay' | 'roaming' | null
  const [mktLang, setMktLang] = React.useState('en'); // Cricket marketing material language
  const [toast, setToast] = React.useState(null);
  const [acctMenuOpen, setAcctMenuOpen] = React.useState(false);
  const [twOpen, setTwOpen] = React.useState(false);
  // allowAddLine — returned on the matched line; Add Line can only continue to 03 Verify when true.
  const [allowAddLine, setAllowAddLineState] = React.useState(() => { try { return localStorage.getItem('ck-allowAddLine') !== 'false'; } catch { return true; } });
  const setAllowAddLine = (v) => { setAllowAddLineState(v); try { localStorage.setItem('ck-allowAddLine', String(v)); } catch {} };
  const [idFormsOpen, setIdFormsOpen] = React.useState(false);

  React.useEffect(() => { if (!toast) return; const t0 = setTimeout(() => setToast(null), 2800); return () => clearTimeout(t0); }, [toast]);

  const account = CRICKET_SERVICE_ACCOUNT;
  const planDetail = PLANS.cricket.find(p => p.name === account.plan.name) || account.plan;
  // Demo account-status guards (spec: S suspended, R reserved, cancelled, not-found)
  const isEsimOk = phone === '8888888888';
  const isEsimErr = phone === '8888888880';
  const blockKey = (isEsimOk || isEsimErr) ? null : phone.length !== 10 ? null : phone === '9999999999' ? 'suspended' : /^([1-8])\1{9}$/.test(phone) ? null : 'notfound';
  const [lookedUp, setLookedUp] = React.useState(false);
  React.useEffect(() => { setLookedUp(false); }, [phone]);
  const canAct = phone.length === 10;
  const found = lookedUp && phone.length === 10 && !blockKey && !isEsimOk && !isEsimErr;
  const notFound = lookedUp && !!blockKey && !isEsimOk && !isEsimErr;
  const blockCopy = {
    notfound: [L('Account not found','Cuenta no encontrada'), L('No active Cricket line matches this number. Check the digits or ask the customer to contact Cricket care.','Ninguna línea Cricket activa coincide con este número. Verifique los dígitos o pida al cliente que contacte a Cricket.')],
    suspended: [L('Account suspended','Cuenta suspendida'), L('This account is suspended. Ask the customer to contact Cricket customer care to restore service.','Esta cuenta está suspendida. Pida al cliente que contacte a atención al cliente de Cricket para restaurar el servicio.')],
    reserved: [L('Account reserved','Cuenta reservada'), L('This account is reserved and cannot take a payment. Ask the customer to contact Cricket customer care.','Esta cuenta está reservada y no puede recibir pagos. Pida al cliente que contacte a atención al cliente de Cricket.')],
    cancelled: [L('Account cancelled','Cuenta cancelada'), L('This account has been cancelled. Ask the customer to contact Cricket customer care.','Esta cuenta ha sido cancelada. Pida al cliente que contacte a atención al cliente de Cricket.')],
  }[blockKey] || [];
  const authUsers = account.authorizedUsers || [];
  const [authUser, setAuthUser] = React.useState('');
  const [pinError, setPinError] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  React.useEffect(() => { if (cooldown <= 0) return; const t1 = setTimeout(() => setCooldown(c => c - 1), 1000); return () => clearTimeout(t1); }, [cooldown]);

  const press = (k) => {
    if (k === 'clr') { setPhone(''); return; }
    if (k === 'del') setPhone(p => p.slice(0, -1));
    else if (phone.length < 10) setPhone(p => p + k);
  };
  React.useEffect(() => {
    if (stage !== 'lookup') return;
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter' && found) { beginVerify(); e.preventDefault(); }
      else if (e.key === 'Enter' && canAct && !lookedUp) { lookupNumber(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, phone, found]);

  const beginVerify = () => {
    if (ckReadSession(phone)) { setSkippedSession(true); if (isCP) enterChangePlan(); else if (isAO) { setStage('review'); setTimeout(enterAddons, 0); } else if (isAL) enterAddLine(); else setStage('review'); }
    else { setSkippedSession(false); setStage('id'); }
  };
  const hardStop = (reason) => { setFail({ reason }); setStage('fail'); };
  // New eSIM is an explicit action (shared across Lookup, Add Line, Add-ons, and Change
  // Plan): fires a simulated resubmit API call for whatever 10-digit number is entered.
  // 8888888880 is kept as the dedicated demo number for the failure-toast path.
  const requestNewEsim = () => {
    if (!canAct) return;
    if (isEsimErr) setToast({ severity: 'danger', summary: L('We are having a problem:','Tenemos un problema:'), detail: L('The eSIM resubmission service did not respond.','El servicio de reenvío de eSIM no respondió.') + ' ' + L('Please try again!','¡Intente de nuevo!') });
    else setToast({ severity: 'success', summary: L('New ESIM was successfully resubmitted!','¡El nuevo eSIM fue reenviado con éxito!') });
  };
  const lookupNumber = () => { if (canAct) setLookedUp(true); };
  const [esimMenuOpen, setEsimMenuOpen] = React.useState(false);
  React.useEffect(() => { setEsimMenuOpen(false); }, [phone]);
  const [pinFrom, setPinFrom] = React.useState('identity');
  const [otpKey, setOtpKey] = React.useState(0);
  const sendPin = (from) => { setPin(''); setPinResent(false); setPinError(false); setCooldown(30); setPinFrom(from || 'identity'); setOtpKey(k => k + 1); setStage('pin'); };
  const submitPin = () => {
    if (!/^\d{4}$/.test(pin)) return;
    if (pin === '0000') { setPinError(true); setToast({ kind: 'error', msg: L('Invalid PIN. Please verify with the customer and try again.','PIN inválido. Verifique con el cliente e intente de nuevo.') }); return; }
    setPinError(false); setStage('cpni');
  };
  const resendPin = () => {
    if (cooldown > 0) return;
    setPin(''); setPinResent(true); setPinError(false); setCooldown(30); setOtpKey(k => k + 1);
    if (resendTimer.current) clearTimeout(resendTimer.current);
    resendTimer.current = setTimeout(() => setPinResent(false), 2800);
  };
  const attest = (granted) => {
    // Attestation audit logged for BOTH grant and deny — either way the
    // agent proceeds to Review (deny just skips the session write).
    if (granted) ckWriteSession(phone);
    if (isCP) enterChangePlan(); else if (isAO) { setStage('review'); setTimeout(enterAddons, 0); } else if (isAL) enterAddLine(); else setStage('review');
  };
  const reset = () => {
    setPhone(''); setStage('lookup'); setIdAck(false); setCpniAck(false); setSaleAck(false); setPlanAck(false); setSelectedPlan(null); setEffDate('TODAY'); setPricing({ status: 'idle', data: null, error: null }); setRateAck(false);
    setPin(''); setPinResent(false); setFail(null); setSkippedSession(false); setAuthUser(''); setPinError(false); setCooldown(0);
  };
  const changeCarrier = () => { if (onChangeCarrier) onChangeCarrier(); };

  const plan = account.plan;
  const fee = plan.fee || 0;
  const total = +(account.amountDue + fee).toFixed(2);
  const canAdd = saleAck;

  const eligiblePlans = React.useMemo(ckExchangePlans, []);
  const currentCode = account.plan.cricketProductCode;
  const currentInList = eligiblePlans.find(p => p.cricketProductCode === currentCode);
  // Grandfathered (absent from eligible list) → current-plan card built from account data.
  const currentPlanCard = currentInList || { id: '__current', name: account.plan.name, price: account.plan.amount || 0, cricketProductCode: currentCode, perks: [], talk: '—', text: '—', data: '—' };
  const isCurrent = (p) => p.cricketProductCode === currentCode;

  React.useEffect(() => {
    if (!selectedPlan) return;
    const seq = ++priceSeq.current;
    setPricing({ status: 'loading', data: null, error: null });
    const ba = account.billingAddress || {};
    const req = {
      billingAccountNumber: account.accountNumber, calculateTax: false,
      accountInfo: { zipCode: ba.zipCode, city: ba.city, state: ba.state },
      orderInfo: [{ lineIdentifier: 1, externalLineIdentifier: 'Line_1', phoneNumber: phone, activityType: 'CHANGESERVICES',
        effectiveDate: effDate, pricePlanCode: selectedPlan.cricketProductCode, oldpricePlanCode: currentCode }],
    };
    ckPriceOrder(req, selectedPlan.price)
      .then(data => { if (seq === priceSeq.current) setPricing({ status: 'ok', data, error: null }); })
      .catch(err => {
        if (seq !== priceSeq.current) return;
        const detail = err && err.response && err.response.data && err.response.data.detail;
        const msg = L('We are having a problem:','Tenemos un problema:') + ' ' + (detail || L('The pricing service did not respond.','El servicio de precios no respondió.')) + ' ' + L('Please try again!','¡Intente de nuevo!');
        setPricing({ status: 'error', data: null, error: msg });
        setToast({ kind: 'error', msg });
      });
  }, [selectedPlan && selectedPlan.id, effDate]);

  const ps = pricing.status === 'ok' ? pricing.data.priceSummary : null;
  const money = (n) => '$' + (+n).toFixed(2);
  const enterChangePlan = () => {
    setSelectedPlan(null); setEffDate('TODAY'); setPricing({ status: 'idle', data: null, error: null });
    setPlanAck(false); setRateAck(false); setStage('selectplan');
    if (ratePlanFlag) setRateNoticeOpen(true);
  };
  const keepCurrentPlan = () => {
    priceSeq.current++;
    setSelectedPlan(null); setEffDate('TODAY'); setPricing({ status: 'idle', data: null, error: null });
    setPlanAck(false); setRateAck(false);
    if (isCP) onCancel(); else setStage('review');
  };
  const canAddChange = planAck && (!ratePlanFlag || rateAck) && !!ps;

  const addChangePlan = () => {
    if (!selectedPlan || !canAddChange) return;
    const ba = account.billingAddress || {};
    onAdd({
      title: `${carrier.name} Change Plan`,
      sub: `${ckqFmtPhone(phone)} · ${selectedPlan.name}`,
      price: ps.costToday,
      icon: Icon.plan,
      meta: {
        carrier, phone, plan: selectedPlan, changePlan: true,
        request: {
          iasProductCode: selectedPlan.iasProductCode, cricketProductCode: selectedPlan.cricketProductCode,
          oldProductCode: currentCode, planAmount: pricing.data.linePriceDetails[0].linePriceSummary.dueAmount,
          effectiveDate: effDate, phoneNumber: phone, imei: account.imei || '', sim: account.sim,
          billingAccountNumber: account.accountNumber, conversationId: 'INCOMM', activityType: 'CHANGESERVICES',
          lineIdentifier: 1, externalLineIdentifier: 'Line_1',
          firstName: account.firstName, lastName: account.lastName, zipCode: ba.zipCode || account.zipCode,
        },
      },
    });
    onCancel();
  };

  // ---- Add-Ons branch ----
  const currentAddOns = account.currentAddOns || [];
  const currentActive = currentAddOns.filter(c => !aoRemoved.includes(c.addOnCode));
  const removedAddOns = currentAddOns.filter(c => aoRemoved.includes(c.addOnCode));
  const aoZero = { costToday: 0, costNextMonth: planDetail.price || 0, todaysDiscount: 0, nextMonthDiscount: 0, taxesandFees: 0 };
  const aoPs = aoAdds.length === 0 ? aoZero : (aoPricing.status === 'ok' ? aoPricing.data.priceSummary : null);
  const aoFail = (msg) => { const m = L('Something Happened:','Algo sucedió:') + ' ' + (msg || L('The service did not respond.','El servicio no respondió.')) + ' ' + L('Please try again!','¡Intente de nuevo!'); setToast({ kind: 'error', msg: m }); };
  const aoPrice = (adds) => {
    const seq = ++aoSeq.current;
    if (!adds.length) { setAoPricing({ status: 'idle', data: null }); return; }
    setAoPricing({ status: 'loading', data: null });
    ckPriceAddons(adds, planDetail.price || 0)
      .then(data => { if (seq === aoSeq.current) setAoPricing({ status: 'ok', data }); })
      .catch(err => { if (seq !== aoSeq.current) return; setAoPricing({ status: 'idle', data: null }); aoFail(err && err.response && err.response.data && err.response.data.detail); });
  };
  const aoValidate = (changed, nextAdds) => {
    const ad = CRICKET_ADDONS.find(x => x.id === changed.addonId);
    if (!ad) return;
    setAoValidating(true);
    ckValidateAddon(ad, currentActive, nextAdds)
      .then(r => {
        setAoValidating(false);
        if (r.isValid === false) { setAoDialog({ addon: ad, toBeAdded: r.toBeAdded || [], toBeRemoved: r.toBeRemoved || [] }); return; }
        aoPrice(nextAdds);
      })
      .catch(err => { setAoValidating(false); setAoAdds(arr => arr.filter(x => x.addonId !== changed.addonId)); aoFail(err && err.response && err.response.data && err.response.data.detail); });
  };
  // Wraps the activation AddonsPanel's setter: diff → last-changed add-on → validate → price.
  const aoSetAddons = (upd) => {
    const next = typeof upd === 'function' ? upd(aoAdds) : upd;
    const prev = Object.fromEntries(aoAdds.map(a => [a.addonId, a.qty]));
    const changed = next.find(a => prev[a.addonId] !== a.qty);
    setAoAdds(next);
    if (aoDialog) return;
    if (changed) aoValidate(changed, next); else aoPrice(next);
  };
  const aoDialogContinue = () => {
    // Apply the carrier's forced set: toBeRemoved hits current add-ons (by
    // addOnCode) AND any conflicting in-session selections (by id);
    // toBeAdded is merged into the selection (identity by code/id only).
    const rem = aoDialog.toBeRemoved || [];
    const codes = rem.map(c => c.addOnCode).filter(Boolean);
    const remIds = rem.map(c => c.id).filter(Boolean);
    setAoRemoved(r => [...new Set([...r, ...codes.filter(c => currentAddOns.some(x => x.addOnCode === c))])]);
    let next = aoAdds.filter(a => !remIds.includes(a.addonId));
    (aoDialog.toBeAdded || []).forEach(ad => { if (ad.id && !next.some(a => a.addonId === ad.id)) next = [...next, { addonId: ad.id, qty: 1 }]; });
    setAoAdds(next);
    setAoDialog(null);
    aoPrice(next);
  };
  const aoDialogCancel = () => {
    const next = aoAdds.filter(x => x.addonId !== aoDialog.addon.id);
    setAoAdds(next); setAoDialog(null); aoPrice(next);
  };
  const aoResetBranch = () => { aoSeq.current++; setAoAdds([]); setAoRemoved([]); setAoPricing({ status: 'idle', data: null }); setAoValidating(false); setAoDialog(null); setAoAck(false); setAoBusy(false); aoBusyRef.current = false; };
  const enterAddons = () => { aoResetBranch(); setStage('addons'); };
  React.useEffect(() => { if (alDeviceUnit) { if (alDeviceUnit.esim) { setAlSimType('esim'); setAlSim(''); } else setAlSimType('physical'); } }, [alDeviceUnit]);
  const enterAddLine = () => { alSeq.current++; setAlImei(''); setAlDeviceUnit(null); setAlSimType('physical'); setAlSim(''); setAlIsPort(false); setAlPort({ carrier: '', phone: '', billingAcct: '', ssn: '', pin: '', zip: '' }); setAlPortElig('idle'); setAlPlan(null); setAlAddons([]); setAlLines([]); setAlLineAsk(false); setAlAck(false); setAlPricing({ status: 'idle', data: null }); setStage('aldevice'); if (ratePlanFlag) setRateNoticeOpen(true); };
  const checkAlEligibility = () => {
    setAlPortElig('checking');
    setTimeout(() => {
      const lastDigit = parseInt(alPort.phone.replace(/\D/g,'').slice(-1) || '0', 10);
      setAlPortElig(lastDigit % 5 === 0 ? 'ineligible' : 'eligible');
    }, 700);
  };
  const alImeiOk = alImei.replace(/\D/g,'').length === 15;
  const alSimOk = alSimType === 'esim' || (alSim.replace(/\D/g,'').length >= 19 && alSim.replace(/\D/g,'').length <= 20);
  const alPortOk = !alIsPort || (alPortElig === 'eligible' && alPort.carrier && alPort.phone.replace(/\D/g,'').length === 10 && alPort.billingAcct && alPort.pin && alPort.ssn.length === 4 && alPort.zip.length === 5);
  const alDeviceOk = alImeiOk && alSimOk && alPortOk;
  const alPriceIt = (plan) => {
    const seq = ++alSeq.current;
    setAlPricing({ status: 'loading', data: null });
    ckPriceOrder({ orderInfo: [{ effectiveDate: 'TODAY' }] }, plan.price + (alSimType === 'esim' ? alEsimComp : 0))
      .then(data => { if (seq === alSeq.current) setAlPricing({ status: 'ok', data }); });
  };
  const alPs = alPricing.status === 'ok' ? alPricing.data.priceSummary : null;
  const alTotals = calcCricketTotals(alLines, alEsimComp);
  const removeAlLine = (idx) => setAlLines(arr => { const next = arr.filter((_, i) => i !== idx); if (next.length === 0) setStage('aldevice'); return next; });
  const editAlLine = (idx) => {
    const l = alLines[idx];
    if (!l) return;
    setAlImei(l.imei); setAlSim(l.sim); setAlSimType(l.simType); setAlDeviceUnit(l.deviceUnit); setAlIsPort(l.isPort); setAlPort(l.port || { carrier: '', phone: '', billingAcct: '', ssn: '', pin: '', zip: '' }); setAlPortElig(l.isPort ? 'eligible' : 'idle'); setAlPlan(l.plan); setAlAddons(l.addons || []);
    setAlLines(arr => arr.filter((_, i) => i !== idx));
    setStage('aldevice');
  };
  const [alSentIds, setAlSentIds] = React.useState(() => new Set());
  const alLineNo = (l) => alLines.findIndex(x => x.id === l.id) + 1;
  const sendAlLineToCart = (l) => {
    if (!l || alSentIds.has(l.id)) return;
    const group = L(`Line ${alLineNo(l)}`, `Línea ${alLineNo(l)}`);
    const addonTotal = (l.addons || []).reduce((s, a) => { const ad = CRICKET_ADDONS.find(x => x.id === a.addonId); return ad ? s + ad.rate * (a.qty || 1) : s; }, 0);
    const linePrice = l.plan.price + (l.simType === 'esim' ? alEsimComp : 0) + addonTotal;
    onAdd({ cat: 'activation', group, title: `Cricket · ${l.plan.name}`, sub: 'Plan', price: linePrice, asField: true, icon: Icon.plan, meta: { carrier, plan: l.plan, line: l } });
    onAdd({ cat: 'activation', group, title: l.simType === 'esim' ? 'eSIM' : `${l.sim.slice(-4).padStart(l.sim.length,'•')}`, sub: l.simType === 'esim' ? 'SIM · eSIM QR will be printed/emailed at checkout' : 'SIM', info: true, icon: Icon.sim });
    onAdd({ cat: 'activation', group, title: l.imei, sub: l.deviceUnit ? `IMEI · from stock (${l.deviceUnit.skuId})` : 'IMEI', info: true });
    onAdd({ cat: 'activation', group, title: ckqFmtPhone(l.linePhone), sub: l.isPort ? `Porting from ${l.port.carrier} — completes once released` : 'New number', info: true });
    (l.addons || []).forEach(a => { const ad = CRICKET_ADDONS.find(x => x.id === a.addonId); if (ad) onAdd({ cat: 'activation', group, title: ad.name, sub: L('Add-on','Complemento'), note: `${a.qty > 1 ? a.qty + ' × ' : ''}$${(ad.rate * (a.qty || 1)).toFixed(2)}${ad.billing === 'monthly' ? '/mo' : ''}`, info: true }); });
    setAlSentIds(s => new Set([...s, l.id]));
  };
  const addLineToCart = () => {
    if (!alLines.length || !alAck) return;
    alLines.forEach(sendAlLineToCart);
    onCancel();
  };
  const keepCurrentAddons = () => { aoResetBranch(); setStage('review'); };
  const aoHasChange = aoAdds.length > 0 || aoRemoved.length > 0;
  const aoReady = aoHasChange && !!aoPs && !aoValidating;
  const aoRows = [
    ...aoAdds.map(a => { const ad = CRICKET_ADDONS.find(x => x.id === a.addonId); return ad && { key: ad.id, name: ad.name, rate: ad.rate, qty: a.qty || 1, billing: ad.billing, action: 'added', details: ad }; }).filter(Boolean),
    ...removedAddOns.map(c => ({ key: c.addOnCode, name: c.addOnName, rate: 0, qty: c.quantity || 1, billing: c.addOnType === 'REGULAR' ? 'monthly' : 'onetime', action: 'removed', details: { name: c.addOnName, type: /Roaming/i.test(c.addOnName) ? 'International Roaming' : 'International Calling', billing: c.addOnType === 'REGULAR' ? 'monthly' : 'onetime', rate: 0, desc: c.addOnDescription } })),
  ];
  const currentDetails = (c) => ({ name: c.addOnName, type: /Roaming/i.test(c.addOnName) ? 'International Roaming' : 'International Calling', billing: c.addOnType === 'REGULAR' ? 'monthly' : 'onetime', rate: 0, desc: c.addOnDescription });

  const addAddonsToCart = () => {
    if (!aoAck || !aoReady || aoBusyRef.current) return;
    aoBusyRef.current = true; setAoBusy(true);
    ckCreateAddonOrder().then(({ orderId, conversationId }) => {
      if (orderId == null) { aoBusyRef.current = false; setAoBusy(false); aoFail(); return; }
      const shared = { carrier, phone, addonOrder: true, orderId, conversationId, isAddOnPayment: true, iasProductCode: '202591', carrierProductName: 'Cricket Bolt On', billingAccountNumber: account.accountNumber, removalsOnly: aoAdds.length === 0 };
      aoRows.forEach(r => {
        const price = r.action === 'added' ? +(r.rate * r.qty).toFixed(2) : 0;
        onAdd({
          title: r.name + (r.qty > 1 ? ' ×' + r.qty : ''),
          sub: `${L('Cricket Add-On','Complemento Cricket')} · ${r.action === 'added' ? L('Added','Agregado') : L('Removed','Eliminado')} · ${ckqFmtPhone(phone)}`,
          price, icon: Icon.plan,
          meta: { ...shared, action: r.action, invoiceItem: { SKUCode: 'spifd-transaction', InvoiceItemDesc: r.name, Quantity: r.qty, UnitPrice: r.rate } },
        });
      });
      onCancel();
    }).catch(err => { aoBusyRef.current = false; setAoBusy(false); const m = L('System failure! Please try again.','¡Falla del sistema! Intente de nuevo.') + ' ' + ((err && err.response && err.response.data && err.response.data.detail) || '') + ' ' + L('Please try again!','¡Intente de nuevo!'); setToast({ kind: 'error', msg: m.replace(/\s+/g, ' ') }); });
  };

  const sendToCart = () => {
    if (!canAdd) return;
    onAdd({
      title: `${carrier.name} Service Payment`,
      sub: `${ckqFmtPhone(phone)} · $${total.toFixed(2)}`,
      price: total,
      icon: Icon.refill,
      meta: {
        carrier, servicePayment: true,
        skuCode: 'spifd-transaction', carrierSKUTypeID: 3,
        request: {
          accountNumber: account.accountNumber, firstName: account.firstName, lastName: account.lastName,
          iasProductCode: plan.iasProductCode, carrierProductName: plan.name,
          phoneNumber: phone, conversationId: 'INCOMM', dueAmount: total, zipCode: account.zipCode,
        },
      },
    });
    onCancel();
  };

  const inAddons = stage === 'addons' || stage === 'aoconfirm' || stage === 'aopay';
  const inAddLine = stage === 'aldevice' || stage === 'alplan' || stage === 'aldisclaimer';
  const steps = inAddons
    ? [
        { n: 1, label: L('CARRIER','OPERADOR') }, { n: 2, label: L('LOOKUP','BÚSQUEDA') }, { n: 3, label: L('VERIFY','VERIFICAR') },
        { n: 4, label: L('ADD-ONS','COMPLEMENTOS') }, { n: 5, label: L('CONFIRM','CONFIRMAR') }, { n: 6, label: L('PAY','PAGAR') },
      ]
    : inAddLine
    ? [
        { n: 1, label: L('CARRIER','OPERADOR') }, { n: 2, label: L('LOOKUP','BÚSQUEDA') }, { n: 3, label: L('VERIFY','VERIFICAR') },
        { n: 4, label: L('DEVICE','EQUIPO') }, { n: 5, label: L('PLAN','PLAN') }, { n: 6, label: L('REVIEW','REVISAR') },
      ]
    : isCP || stage === 'selectplan' || stage === 'confirm' || stage === 'disclaimer'
    ? [
        { n: 1, label: L('CARRIER','OPERADOR') }, { n: 2, label: L('LOOKUP','BÚSQUEDA') }, { n: 3, label: L('VERIFY','VERIFICAR') },
        { n: 4, label: L('CHANGE','CAMBIAR') }, { n: 5, label: L('CONFIRM','CONFIRMAR') }, { n: 6, label: L('PAY','PAGAR') },
      ]
    : [
        { n: 1, label: L('CARRIER','OPERADOR') }, { n: 2, label: L('LOOKUP','BÚSQUEDA') }, { n: 3, label: L('VERIFY','VERIFICAR') },
        { n: 4, label: L('REVIEW','REVISAR') },
      ];
  const stepMap = { lookup: 2, id: 3, identity: 3, name: 3, pin: 3, cpni: 3, review: 4, selectplan: 4, confirm: 5, disclaimer: 6, addons: 4, aoconfirm: 5, aopay: 6, aldevice: 4, alplan: 5, aldisclaimer: 6 };
  const step = stepMap[stage] || (fail ? 3 : 2);

  const backBtn = (to) => (<BtnGhost onClick={to}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>);

  return (
    <div>
      <FlowHead onBack={onCancel} title={isCP ? tr.planChangeTitle : isAO ? tr.addonsTitle : isAL ? tr.addLineTitle : L('Account Lookup','Buscar Cuenta')}
        sub={isCP ? tr.planChangeDesc : isAO ? tr.addonsDesc : isAL ? tr.addLineDesc : L('Find a customer, line, or transaction','Busque un cliente, línea o transacción')}
        step={step} steps={steps} carrierId="cricket" onChangeCarrier={changeCarrier} tr={tr} />

      <FlowCard>
        {/* LOOKUP */}
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div>
                <div className="bg-surface-2 border border-border-soft rounded-2xl p-5">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{L('Phone number','Número de teléfono')}</div>
                  <div className="font-mono text-[34px] font-bold tabular-nums tracking-tight-3 text-text-1 flex items-center whitespace-nowrap">
                    <span className={phone.length === 0 ? 'text-text-3' : ''}>{ckqFmtPhone(phone)}</span>
                    {phone.length < 10 && <span className="inline-block w-0.5 h-7 bg-qp-red animate-pulse ml-1" />}
                  </div>
                </div>
                {notFound && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">{blockCopy[0]}</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">{blockCopy[1]}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 w-[260px]">
                {['1','2','3','4','5','6','7','8','9','clr',0,'del'].map((k, i) => {
                  if (k === 'clr') return <KeypadClearKey key={i} onClick={() => press('clr')} disabled={!phone} />;
                  if (k === 'del') return (
                    <button key={i} onClick={() => press('del')}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all">
                      <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
                    </button>
                  );
                  return (
                    <button key={i} onClick={() => press(String(k))}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all">
                      {k}
                    </button>
                  );
                })}
              </div>
            </div>

            {found && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Matched line','Línea encontrada')}</div>
                <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                  <div className="flex items-center gap-6">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Number','Número')}</div>
                      <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{ckqFmtPhone(phone)}</div>
                    </div>
                    <ALCol label={L('Status','Estado')}><span className="text-qp-sage font-semibold">● {L('Active','Activo')}</span></ALCol>
                    <ALCol label={L('Account details','Detalles de cuenta')}>
                      <span className="inline-flex items-center gap-1.5 text-text-3"><span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>{L('Hidden until verified','Oculto hasta verificar')}</span>
                    </ALCol>
                    {ckReadSession(phone) && (
                      <ALCol label={L('CPNI session','Sesión CPNI')}><span className="text-qp-sage font-semibold">{L('Verified · will skip','Verificado · se omitirá')}</span></ALCol>
                    )}
                  </div>
                </div>
                {isAL && !allowAddLine && (
                  <div className="mt-4 anim-in">
                    {React.createElement((window.QpayDesignSystem_d083ea || {}).VMessage, { severity: 'warn', subtitle: L('This account has reached its line limit or isn\'t eligible for another line. Ask the customer to contact Cricket customer care.','Esta cuenta alcanzó su límite de líneas o no es elegible para otra línea. Pida al cliente que contacte a atención al cliente de Cricket.') }, L("Can't add a new line.",'No se puede agregar una nueva línea.'))}
                  </div>
                )}
              </div>
            )}

            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              <div className="relative inline-flex">
                {esimMenuOpen && (<div className="absolute inset-0 z-40" onClick={() => setEsimMenuOpen(false)} />)}
                <div className="inline-flex">
                  <button onClick={() => canAct && setEsimMenuOpen(o => !o)} disabled={!canAct}
                    className={'h-11 px-5 rounded-xl border text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ' + (canAct ? 'border-border-strong bg-surface text-text-2 hover:text-qp-red hover:border-qp-red/50' : 'border-border-strong bg-border-strong text-text-3 cursor-not-allowed')}>
                    <span className="w-4 h-4 inline-flex">{Icon.plan}</span>{L('Number actions','Acciones del número')}<span className={'w-3 h-3 inline-flex ml-0.5 transition-transform ' + (esimMenuOpen ? 'rotate-180' : '')}>{Icon.chevronDown || Icon.chevron}</span>
                  </button>
                </div>
                {esimMenuOpen && (
                  <div className="absolute z-50 bottom-full mb-2 right-0 w-56 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
                    <button onClick={() => { setEsimMenuOpen(false); lookupNumber(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left">
                      <span className="w-4 h-4 inline-flex text-text-2">{Icon.plan}</span>{L('Lookup Number','Buscar Número')}
                    </button>
                    <button onClick={() => { setEsimMenuOpen(false); requestNewEsim(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left border-t border-border-soft">
                      <span className="w-4 h-4 inline-flex text-text-2">{Icon.plus}</span>{L('New eSIM','Nuevo eSIM')}
                    </button>
                  </div>
                )}
              </div>
              <BtnPrimary disabled={!found || (isAL && !allowAddLine)} onClick={() => { if (isAL && !allowAddLine) return; beginVerify(); }}>{L('Begin verification','Iniciar verificación')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ID PRESENTED */}
        {stage === 'id' && (
          <div className="anim-in">
            <StepHeading title={L('Presentation of Government I.D.','Presentación de Identificación Oficial')} sub={L('Visually inspect a valid photo ID','Inspeccione visualmente una identificación válida con foto')} />
            <Disclosure body={L('For the protection of your identity and account, we need to visually inspect a valid government-issued photo ID. May I see your ID, please?','Para proteger su identidad y su cuenta, debemos inspeccionar visualmente una identificación oficial vigente con foto. ¿Me permite ver su identificación, por favor?')}
              acked={idAck} onAck={setIdAck} label={L('I have read this information to the customer.','He leído esta información al cliente.')}
              terms={L('Acceptable Forms of I.D. ›','Formas Aceptables de Identificación ›')} onTerms={() => setIdFormsOpen(true)} />
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <ALNeg onClick={() => hardStop(L('No government ID was presented.','No se presentó identificación oficial.'))}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No I.D. Available/Not Presented','Sin ID disponible')}</ALNeg>
              <BtnPrimary disabled={!idAck} onClick={() => setStage('identity')}>{L('Yes, ID presented','Sí, ID presentada')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* IDENTITY MATCH */}
        {stage === 'identity' && (
          <div className="anim-in">
            <StepHeading title={L('Validate customer identity','Validar identidad del cliente')} sub={L('Confirm the ID matches the account owner','Confirme que la identificación coincide con el titular')} />
            <p className="text-[13px] text-text-2 m-0 mb-4 leading-relaxed" style={{ textWrap: 'pretty' }}>{L('Visually inspect the government ID and confirm the name on the ID matches the account owner below.','Inspeccione visualmente la identificación oficial y confirme que el nombre coincide con el titular de la cuenta a continuación.')}</p>
            <div className="rounded-xl border border-border-soft bg-surface-2 p-5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{L('Account owner','Titular de la cuenta')}</div>
              <div className="text-[34px] font-extrabold tracking-tight-3 text-text-1 leading-none">{account.firstName} {account.lastName}</div>
              <div className="text-[12px] text-text-2 mt-2 font-mono tabular-nums">{ckqFmtPhone(phone)}</div>
            </div>
            {authUsers.length > 0 && (
              <div className="mt-4">
                <FieldLabel>{L('Authorized User Name(s)','Nombre(s) de Usuario Autorizado')}</FieldLabel>
              <div className="max-w-[250px]">
                {React.createElement(window.QpayDesignSystem_d083ea.VSelect, {
                  options: [{ value: '', label: `${account.firstName} ${account.lastName} · ${L('Account owner','Titular')}` }, ...authUsers.map(u => ({ value: u, label: `${u} · ${L('Authorized user','Usuario autorizado')}` }))],
                  modelValue: authUser, onChange: (v) => setAuthUser(v ?? ''), fluid: true
                })}
              </div>
              </div>
            )}
            <div className="mt-4 flex items-center gap-2 text-[12px] text-text-2">
              <span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0">{ALSend}</span>
              {L('Confirming the match sends a one-time security PIN to the subscriber by text.','Confirmar la coincidencia envía un PIN de seguridad al suscriptor por mensaje de texto.')}
            </div>
            <FlowFooter>
              {backBtn(() => setStage('id'))}
              <div className="flex-1" />
              <ALNeg onClick={() => setStage('name')}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('Does not match','No coincide')}</ALNeg>
              <BtnPrimary onClick={() => sendPin('identity')}>{L('Yes, ID matched · Send PIN','Sí, ID coincide · Enviar PIN')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* NAME MISMATCH → OTP ALTERNATE PATH */}
        {stage === 'name' && (
          <div className="anim-in">
            <StepHeading title={L('Validate customer name','Validar nombre del cliente')} sub={L('Fictitious name, or the legal name?','¿Nombre ficticio o nombre legal?')} />
            <p className="text-[13px] text-text-2 m-0 mb-4 leading-relaxed" style={{ textWrap: 'pretty' }}>{L('The ID did not match. Determine whether the customer’s name below is fictitious or is their legal name, then choose how to proceed.','La identificación no coincidió. Determine si el nombre del cliente a continuación es ficticio o es su nombre legal, y luego elija cómo continuar.')}</p>
            <div className="rounded-xl border border-border-soft bg-surface-2 p-5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{L('Account owner','Titular de la cuenta')}</div>
              <div className="text-[34px] font-extrabold tracking-tight-3 text-text-1 leading-none">{account.firstName} {account.lastName}</div>
              <div className="text-[12px] text-text-2 mt-2 font-mono tabular-nums">{ckqFmtPhone(phone)}</div>
            </div>
            <div className="mt-4 rounded-xl border border-border-soft bg-surface overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="w-7 h-7 rounded-lg grid place-items-center flex-shrink-0 bg-[rgba(185,35,29,0.10)] text-qp-red"><span className="w-4 h-4 inline-flex">{ALStop}</span></span>
                <p className="text-[12.5px] text-text-2 leading-snug m-0" style={{ textWrap: 'pretty' }}>{L('If the name appears to be the customer’s legal name and does not match the ID provided, you MUST select “Name does not match.”','Si el nombre parece ser el nombre legal del cliente y no coincide con la identificación presentada, DEBE seleccionar “El nombre no coincide”.')}</p>
              </div>
              <div className="flex items-center gap-3 px-4 py-3.5 border-t border-border-soft">
                <span className="w-7 h-7 rounded-lg grid place-items-center flex-shrink-0 bg-qp-sage/10 text-qp-sage"><span className="w-4 h-4 inline-flex">{ALSend}</span></span>
                <p className="text-[12.5px] text-text-2 leading-snug m-0" style={{ textWrap: 'pretty' }}>{L('If the name is clearly fictitious (e.g. “John DBA”), an abbreviated name (e.g. “John A.”), or no name is present, you MUST send a one-time PIN to validate the customer’s identity.','Si el nombre es claramente ficticio (p. ej. “John DBA”), un nombre abreviado (p. ej. “John A.”) o no hay nombre, DEBE enviar un PIN de un solo uso para validar la identidad del cliente.')}</p>
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('identity'))}
              <div className="flex-1" />
              <ALNeg onClick={() => hardStop(L('Customer name does not match the ID provided.','El nombre del cliente no coincide con la identificación presentada.'))}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('Name does not match','El nombre no coincide')}</ALNeg>
              <BtnPrimary onClick={() => sendPin('name')}><span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{ALSend}</span>{L('Send 1-time PIN','Enviar PIN de un solo uso')}</span></BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* OTP PIN */}
        {stage === 'pin' && (
          <div className="anim-in">
            <StepHeading title={L('PIN verification','Verificación de PIN')} sub={L('Verify the customer with a one-time PIN','Verifique al cliente con un PIN de un solo uso')} />
            <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
              <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.mail}</span>
              <div>
                <div className="text-[13px] font-bold text-text-1">{L('One-time PIN sent by text to','PIN de un solo uso enviado por mensaje a')} <span className="font-mono tabular-nums">{ckqFmtPhone(phone)}</span></div>
                <p className="text-[12px] text-text-2 m-0 mt-0.5">{L('Ask the customer to read back the 4-digit PIN, then enter it below.','Pida al cliente que lea el PIN de 4 dígitos y luego ingréselo a continuación.')}</p>
              </div>
            </div>
            {pinResent && (
              <div className="mt-3 flex items-center gap-2 text-qp-sage text-[12px] font-semibold anim-in">
                <span className="w-4 h-4 inline-flex">{Icon.check}</span>{L('One Time PIN has been sent to subscriber, please type in PIN again.','Se envió un PIN de un solo uso al suscriptor, ingrese el PIN nuevamente.')}
              </div>
            )}
            <div className="mt-4 rounded-xl border border-border-soft bg-surface-2 p-5">
              <FieldLabel>{L('Enter PIN','Ingrese el PIN')}</FieldLabel>
              <div onChange={(e) => { const v = Array.from(e.currentTarget.querySelectorAll('.qp-otp input')).map(i => i.value).join(''); setPin(v); setPinError(false); if (v.length === 4) { setTimeout(() => submitPin(), 0); } }}>
                {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { key: otpKey, length: 4, integerOnly: true, mask: true, size: 'large', invalid: pinError, autoFocus: true })}
              </div>
              {pinError && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{L('Invalid PIN — ask the customer to read it again.','PIN inválido — pida al cliente que lo lea de nuevo.')}</div>}
            </div>
            <FlowFooter>
              {backBtn(() => setStage(pinFrom))}
              <div className="flex-1" />
              <button type="button" disabled={cooldown > 0} onClick={resendPin}
                className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-text-1 hover:border-text-3 transition-colors flex items-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-text-2 disabled:hover:border-border-strong">
                <span className="w-4 h-4 inline-flex">{ALSend}</span>{cooldown > 0 ? L('Resend PIN in ','Reenviar PIN en ') + cooldown + 's' : L('Resend PIN','Reenviar PIN')}</button>
              <BtnPrimary disabled={pin.length !== 4} onClick={submitPin}>{L('Submit PIN received','Enviar PIN recibido')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* CPNI ATTESTATION */}
        {stage === 'cpni' && (
          <div className="anim-in">
            <StepHeading title={L('Customer CPNI Attestation','Atestación CPNI del Cliente')} sub={L('Customer consent for this interaction','Consentimiento del cliente para esta interacción')} />
            <Disclosure body={L('Under federal privacy law, it is your right and our duty to protect your account information. May I use your account information during this visit to discuss other products and services? Your decision will not affect your service.','Conforme a la ley federal de privacidad, es su derecho y nuestro deber proteger la información de su cuenta. ¿Me permite usar la información de su cuenta durante esta visita para hablar de otros productos y servicios? Su decisión no afectará su servicio.')}
              acked={cpniAck} onAck={setCpniAck} label={L('I have read this information to the customer.','He leído esta información al cliente.')} />
            <FlowFooter>
              {backBtn(() => setStage('pin'))}
              <div className="flex-1" />
              <ALNeg onClick={() => setConsentDenied(true)}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('Consent denied','Consentimiento denegado')}</ALNeg>
              <BtnPrimary disabled={!cpniAck} onClick={() => attest(true)}>{L('Yes, consent granted','Sí, consentimiento otorgado')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* REVIEW */}
        {stage === 'review' && (
          <div className="anim-in">
            <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold">
              <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
              {skippedSession ? L('CPNI verification skipped — verified session within the last 15 minutes.','Verificaci\u00f3n CPNI omitida \u2014 sesi\u00f3n verificada en los \u00faltimos 15 minutos.') : L('Identity & CPNI consent confirmed','Identidad y consentimiento CPNI confirmados')}
            </div>

            <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
              <div className="flex items-center gap-5">
                <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Account owner','Titular de la cuenta')}</div>
                  <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap">{account.firstName} {account.lastName}</div>
                </div>
                <ALCol label={L('Number','Número')} mono>{ckqFmtPhone(phone)}</ALCol>
                <ALCol label={L('Status','Estado')}><span className="text-qp-sage font-semibold">● {L('Active','Activo')}</span></ALCol>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{L('Balance due','Saldo a pagar')}</div>
                  <div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums">${account.amountDue.toFixed(2)}</div>
                  <div className="text-[11px] text-text-2 mt-0.5 whitespace-nowrap">{L('Due','Vence')} {account.dueDate}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-5">
              <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.phone}</span>
                  <span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{L('Account information','Información de cuenta')}</span>
                </div>
                <ALDetailRow label={L('Account (BAN)','Cuenta (BAN)')} mono>{account.accountNumber}</ALDetailRow>
                <ALDetailRow label={L('Language','Idioma')}>{account.preferredLanguage}</ALDetailRow>
                {account.hboMax && <ALDetailRow label="HBO Max">{account.hboMax.status} · {account.hboMax.enrollmentStatus}</ALDetailRow>}
                <ALDetailRow label={L('Device','Equipo')}>{account.device}</ALDetailRow>
                <ALDetailRow label={L('OS','SO')}>{account.os}</ALDetailRow>
                <ALDetailRow label={L('SIM','SIM')} mono>{account.sim}</ALDetailRow>
              </div>
              <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.plan}</span>
                  <span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{L('Plan information','Información del plan')}</span>
                </div>
                {planDetail.price != null && <ALDetailRow label={L('Pricing','Precio')} mono>${planDetail.price.toFixed(2)}/{L('mo','mes')}</ALDetailRow>}
                <ALDetailRow label={L('Plan Name','Nombre del Plan')}>{planDetail.name}</ALDetailRow>
                <ALDetailRow label={L('Plan Code','Código del Plan')} mono>{account.plan.iasProductCode}</ALDetailRow>
                {planDetail.data && <ALDetailRow label={L('Data / Talk / Text','Datos / Llamadas / Texto')}>{planDetail.data} · {planDetail.talk} · {planDetail.text}</ALDetailRow>}
                <ALDetailRow label={L('Fee','Cargo')} mono>${account.plan.fee.toFixed(2)}</ALDetailRow>
              </div>
            </div>

            {(planDetail.perks || []).length > 0 && (
              <div className="rounded-xl border border-border-soft bg-surface-2 p-4 mt-4">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.info || Icon.plan}</span>
                  <span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{L('Additional information','Información adicional')}</span>
                </div>
                <ul className="m-0 pl-0 list-none grid grid-cols-2 grid-rows-5 grid-flow-col gap-x-8 gap-y-1.5">
                  {[...planDetail.perks, planDetail.intl, planDetail.g5 && `${planDetail.g5} ${L('network access','acceso a la red')}`, planDetail.hotspot && planDetail.hotspot !== '—' && `${planDetail.hotspot} ${L('mobile hotspot','punto de acceso móvil')}`,
                    `${planDetail.talk} ${L('talk','llamadas')} · ${planDetail.text} ${L('text','mensajes')}`,
                    planDetail.days && `${planDetail.days}-${L('day service period','días de servicio')}`,
                    L('Unlimited calling in the U.S.','Llamadas ilimitadas en EE. UU.'),
                    L('HD voice & Wi-Fi calling','Voz HD y llamadas por Wi-Fi'),
                    L('Spam call blocking included','Bloqueo de llamadas spam incluido'),
                    L('Visual voicemail','Buzón de voz visual'),
                    L('No annual contract','Sin contrato anual')]
                    .filter((v, i, a) => v && a.indexOf(v) === i)
                    .slice(0, 10)
                    .map(item => (
                      <li key={item} className="flex items-start gap-2.5 text-[13px] text-text-1 leading-snug">
                        <span className="w-1.5 h-1.5 rounded-full bg-qp-sage flex-shrink-0 mt-[7px]"></span>
                        <span style={{ textWrap: 'pretty' }}>{item}</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}

            <div className="mt-4 rounded-xl border border-border-soft bg-surface-2 divide-y divide-border-soft">
              {[
                { key: 'autopay', label: L('AutoPay','AutoPay') },
                { key: 'roaming', label: L("Int'l Roaming","Roaming Int'l") },
              ].map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[13px] font-semibold text-text-1">{label}</span>
                    <span className={'inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full ' + (enrolled[key] ? 'text-qp-sage bg-qp-sage/10' : 'text-qp-red bg-qp-red/10')}>
                      <span className={'w-1.5 h-1.5 rounded-full ' + (enrolled[key] ? 'bg-qp-sage shadow-[0_0_0_3px_rgba(22,139,106,0.18)]' : 'bg-qp-red shadow-[0_0_0_3px_rgba(185,35,29,0.18)]')}></span>
                      {enrolled[key] ? L('Yes','Sí') : L('No','No')}
                    </span>
                  </div>
                  {!enrolled[key] && (
                    <button type="button" onClick={() => setEnrollAsk(key)} className="text-[12px] font-semibold text-qp-red hover:underline">{L('Click to enroll','Clic para inscribir')}</button>
                  )}
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 px-4 py-3 flex-wrap">
                <div className="min-w-0">
                  <span id="cr-mkt-lang-lbl" className="block text-[13px] font-semibold text-text-1">{L('Promotional messages','Mensajes promocionales')}</span>
                  <span className="block text-[11.5px] text-text-2 mt-0.5">{L('Language for Cricket offers and promotions','Idioma para ofertas y promociones de Cricket')}</span>
                </div>
                <div className="w-[160px] flex-shrink-0" aria-labelledby="cr-mkt-lang-lbl">
                  {React.createElement(window.QpayDesignSystem_d083ea.VSelect, {
                    options: [{ value: 'en', label: L('English','Inglés') }, { value: 'es', label: L('Spanish','Español') }],
                    modelValue: mktLang, onChange: (v) => setMktLang(v || 'en'), fluid: true, ariaLabel: L('Promotional messages language','Idioma de mensajes promocionales')
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5">
              {React.createElement(window.QpayDesignSystem_d083ea.VMessage, {}, L('If the customer does not know their account balance or plan details advise them to: Dial *777# from their mobile phone to get a text message with account balance and rate plan details.','Si el cliente no conoce su saldo de cuenta o detalles del plan, aconséjele que: Marque *777# desde su teléfono móvil para recibir un mensaje de texto con el saldo de la cuenta y los detalles del plan.'))}
            </div>

            <Disclosure className="mt-3"
              body={L('All sales are final. No cancellation or refunds will be accepted after the payment is processed.','Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.')}
              acked={saleAck} onAck={setSaleAck} terms onTerms={() => setTcOpen(true)}
              label={L('I have read this disclosure to the customer.','He leído este aviso al cliente.')} />

            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <div className="relative inline-flex">
                {acctMenuOpen && (
                  <div className="absolute inset-0 z-40" onClick={() => setAcctMenuOpen(false)} />
                )}
                <div className="inline-flex">
                  <ALNeg onClick={() => setAcctMenuOpen(o => !o)}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>{L('Manage account','Administrar cuenta')}<span className={'w-3 h-3 inline-flex ml-0.5 transition-transform ' + (acctMenuOpen ? 'rotate-180' : '')}>{Icon.chevronDown || Icon.chevron}</span></ALNeg>
                </div>
                {acctMenuOpen && (
                  <div className="absolute z-50 bottom-full mb-2 right-0 w-56 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
                    <button onClick={() => { setAcctMenuOpen(false); enterAddons(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left">
                      <span className="w-4 h-4 inline-flex text-text-2">{Icon.plus}</span>{L('Manage add-ons','Administrar complementos')}
                    </button>
                    <button onClick={() => { setAcctMenuOpen(false); enterChangePlan(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left border-t border-border-soft">
                      <span className="w-4 h-4 inline-flex text-text-2">{Icon.plan}</span>{L('Change plan','Cambiar plan')}
                    </button>
                  </div>
                )}
              </div>
              <BtnPrimary disabled={!canAdd} onClick={sendToCart}>{L('Refill','Recargar')} · ${total.toFixed(2)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* SELECT NEW PLAN — server-fed eligible plans; current plan inert; no add-ons */}
        {stage === 'selectplan' && (
          <div className="anim-in">
            <StepHeading title={L('Select new plan','Seleccionar nuevo plan')} sub={L('Tap \u201cMore\u201d on a plan for the full breakdown.','Toque \u201cMás\u201d en un plan para ver todo.')} />
            {eligiblePlans.length === 0 ? (
              <div className="rounded-xl border border-border-soft bg-surface-2 p-8 flex flex-col items-center text-center">
                <span className="w-12 h-12 rounded-2xl grid place-items-center text-text-3 bg-surface border border-border-soft mb-3"><span className="w-6 h-6 inline-flex">{Icon.plan}</span></span>
                <div className="text-[14px] font-bold text-text-1">{L('No plan changes available','No hay cambios de plan disponibles')}</div>
                <p className="text-[12.5px] text-text-2 m-0 mt-1 max-w-[380px]" style={{ textWrap: 'pretty' }}>{L('Cricket returned no eligible plans for this account. The customer stays on their current plan.','Cricket no devolvió planes elegibles para esta cuenta. El cliente se mantiene en su plan actual.')}</p>
              </div>
            ) : (
              <>
                <div role="radiogroup" aria-label={L('Eligible plans','Planes elegibles')} className="grid grid-cols-3 gap-3 items-stretch pt-2">
                  {eligiblePlans.map(p => {
                    const cur = isCurrent(p);
                    const sel = selectedPlan?.id === p.id;
                    return (
                      <div key={p.id} role="radio" aria-checked={sel} aria-disabled={cur} tabIndex={cur ? -1 : 0}
                        onKeyDown={e => { if (!cur && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSelectedPlan(p); } }}
                        className={'relative rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-qp-red/40 ' + (cur ? 'cursor-not-allowed' : '')}>
                        <div className={cur ? 'h-full opacity-75' : 'h-full'}>
                          <window.PlanCardDetailed plan={p} selected={sel} current={cur}
                            onSelect={cur ? undefined : () => setSelectedPlan(p)} onDetails={setDetailsPlan} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0 mt-0.5"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
                      <div className="min-w-0">
                        <div id="ck-eff-label" className="text-[13px] font-bold text-text-1">{L('Effective date','Fecha efectiva')}</div>
                        <div id="ck-eff-warn" className="text-[11px] text-text-2 mt-0.5 leading-snug" style={{ textWrap: 'pretty' }}>{L('*Be Aware - All remaining balance and/or days remaining on current plan will be lost.','*Atención - Todo el saldo restante y/o los días restantes del plan actual se perderán.')}</div>
                      </div>
                    </div>
                    <div aria-labelledby="ck-eff-label" aria-describedby="ck-eff-warn" className="flex-shrink-0 self-start mt-0.5">
                      {React.createElement(window.QpayDesignSystem_d083ea.VSelectButton, { key: 'ckeff' + effDate, options: [{ value: 'NEXT BILL', label: L('Next Billing','Próxima factura') }, { value: 'TODAY', label: L('Immediately','Inmediatamente') }], modelValue: effDate, onChange: v => setEffDate(v) })}
                    </div>
                  </div>
                  {selectedPlan && (
                    <div aria-live="polite" className="mt-3 pt-3 border-t border-border-soft flex items-center gap-6 text-[12px] text-text-2">
                      {pricing.status === 'loading' && <span className="inline-flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-border-strong border-t-qp-red animate-spin"></span>{L('Updating price…','Actualizando precio…')}</span>}
                      {pricing.status === 'error' && <span className="text-qp-red font-semibold">{pricing.error}</span>}
                      {ps && <>
                        <span>{L('Due today','A pagar hoy')} <span className="font-mono tabular-nums font-bold text-text-1 ml-1">{money(ps.costToday)}</span></span>
                        <span>{L('Starting next bill','A partir de la próxima factura')} <span className="font-mono tabular-nums font-bold text-text-1 ml-1">{money(ps.costNextMonth)}</span></span>
                      </>}
                    </div>
                  )}
                </div>
              </>
            )}
            <FlowFooter>
              {backBtn(isCP ? () => setStage(skippedSession ? 'lookup' : 'cpni') : keepCurrentPlan)}
              <div className="flex-1" />
              <ALNeg onClick={keepCurrentPlan}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current plan','No, mantener plan actual')}</ALNeg>
              {eligiblePlans.length > 0 && <BtnPrimary disabled={!selectedPlan || !ps} onClick={() => setStage('confirm')}>{L('Continue','Continuar')}</BtnPrimary>}
            </FlowFooter>
          </div>
        )}

        {/* CHANGE PLAN CONFIRMATION */}
        {stage === 'confirm' && selectedPlan && (
          <div className="anim-in">
            <StepHeading title={L('Change plan confirmation','Confirmación de cambio de plan')} sub={L('Confirm the switch before cart','Confirme el cambio antes del carrito')} />
            <div className="grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
              <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">{L('Current plan','Plan actual')}</div>
              <div></div>
              <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red">{L('New plan','Plan nuevo')}</div>
              <window.PlanCardDetailed plan={currentPlanCard} current onDetails={currentInList ? setDetailsPlan : undefined} />
              <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <window.PlanCardDetailed plan={selectedPlan} selected onDetails={setDetailsPlan} />
            </div>
            <div aria-live="polite" className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={`${currentPlanCard.name} — ${L('current','actual')}`} value={money(currentPlanCard.price)} />
              <SPRow label={`${selectedPlan.name} — ${L('new','nuevo')}`} value={money(selectedPlan.price)} />
              <div className="pt-2.5 mt-1 border-t border-border-soft space-y-1.5">
                <SPRow label={L('Due today','A pagar hoy')} value={ps ? money(ps.costToday) : '—'} big />
                <SPRow label={L('Starting next bill','A partir de la próxima factura')} value={ps ? money(ps.costNextMonth) : '—'} />
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('selectplan'))}
              <div className="flex-1" />
              <ALNeg onClick={keepCurrentPlan}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current plan','No, mantener plan actual')}</ALNeg>
              <BtnPrimary disabled={!ps} onClick={() => setStage('disclaimer')}>{L('Continue','Continuar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* CHANGE PLAN DISCLAIMER — terms + flag-gated rate-plan ack, then cart hand-off */}
        {stage === 'disclaimer' && selectedPlan && (
          <div className="anim-in">
            <StepHeading title={L('Change plan disclaimer','Aviso de cambio de plan')} sub={L('Read disclaimer, then add to cart','Lea el aviso, luego agregue al carrito')} />
            <div aria-live="polite" className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={`${selectedPlan.name} — ${L('change plan','cambio de plan')}`} value={money(selectedPlan.price)} />
              {ps && ps.todaysDiscount > 0 && <SPRow label={L('Today\u2019s discount','Descuento de hoy')} value={'−' + money(ps.todaysDiscount)} />}
              {ps && ps.nextMonthDiscount > 0 && <SPRow label={L('Next month discount','Descuento del próximo mes')} value={'−' + money(ps.nextMonthDiscount)} />}
              <div className="pt-2.5 mt-1 border-t border-border-soft space-y-1.5">
                <SPRow label={L('Due today','A pagar hoy')} value={ps ? money(ps.costToday) : '—'} big />
                <SPRow label={L('Starting next bill','A partir de la próxima factura')} value={ps ? money(ps.costNextMonth) : '—'} />
              </div>
            </div>
            <div className="relative mt-5">
              <Disclosure body={<>{L('We recommend waiting until the day before the current plan expires to change plans, to avoid losing service. Payment for the new plan is due immediately, and any remaining data and time in the billing cycle will be permanently lost. Stream Saver will be turned on for eligible plans. Continued use of the service constitutes acceptance of the carrier\u2019s Consumer Service Agreement, including dispute resolution by arbitration.','Recomendamos esperar hasta el día antes de que venza el plan actual para cambiar de plan, para evitar perder el servicio. El pago del nuevo plan vence de inmediato, y los datos y el tiempo restantes en el ciclo de facturación se perderán permanentemente. Stream Saver se activará para los planes elegibles. El uso continuo del servicio constituye la aceptación del Acuerdo de Servicio al Consumidor del operador, incluida la resolución de disputas por arbitraje.')}<strong className="block mt-2 text-text-1 font-semibold">{L('*Be Aware - All remaining balance and/or days remaining on current plan will be lost.','*Atención - Todo el saldo restante y/o los días restantes del plan actual se perderán.')}</strong></>}
                acked={planAck} onAck={setPlanAck} label={L('I have read the following information to the customer.','He leído la siguiente información al cliente.')} />
              <button type="button" onClick={() => setCpTermsOpen(true)}
                className="absolute right-4 bottom-0 h-[52px] flex items-center text-[12px] font-semibold text-qp-red hover:underline whitespace-nowrap">{L('Terms & Conditions ›','Términos y Condiciones ›')}</button>
            </div>
            {ratePlanFlag && (
              <Disclosure className="mt-4" review={false}
                body={L(`Confirm the customer has been told the current rate, terms, and any promotional pricing for ${selectedPlan.name} before continuing.`, `Confirme que se informó al cliente la tarifa actual, los términos y cualquier precio promocional de ${selectedPlan.name} antes de continuar.`)}
                acked={rateAck} onAck={setRateAck} label={L('I acknowledge the rate plan information.','Confirmo la información del plan.')} />
            )}
            <FlowFooter>
              {backBtn(() => setStage('confirm'))}
              <div className="flex-1" />
              <ALNeg onClick={keepCurrentPlan}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current plan','No, mantener plan actual')}</ALNeg>
              <BtnPrimary disabled={!canAddChange} onClick={addChangePlan}>{L('Add change to cart','Agregar cambio al carrito')}{ps ? ' · ' + money(ps.costToday) : ''}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ADD LINE 04 — Device (reuses Cricket Activation's IMEI/eSIM UI) */}
        {stage === 'aldevice' && (
          <div className="anim-in">
            <StepHeading title={L('Device','Equipo')} sub={L('Scan or enter the IMEI and SIM for the new line','Escanee o ingrese el IMEI y la SIM de la nueva línea')} />
            <FlowGrid>
              <FlowSection num={1} title={L('Device IMEI','IMEI del Equipo')} sub={L('Scan, type, or pick from stock · dial *#06#','Escanee, escriba o elija de inventario · marque *#06#')}>
                <window.SerialField kind="device" carrierId="cricket" value={alImei} unit={alDeviceUnit} maxLength={15}
                  label="IMEI" placeholder={L('Search by IMEI, SKU, or device name','Buscar por IMEI, SKU o nombre del equipo')}
                  onChange={(d, u) => { setAlImei(d); setAlDeviceUnit(u); }} />
              </FlowSection>
              <FlowSection num={2} title={L('eSIM','eSIM')} sub={alEsimComp > 0 ? L(`eSIM fee (server-supplied): $${alEsimComp.toFixed(2)}; QR issued at checkout`, `Cargo eSIM (del servidor): $${alEsimComp.toFixed(2)}; QR se emite al cobrar`) : L('No eSIM fee; QR issued at checkout','Sin cargo eSIM; QR se emite al cobrar')}>
                <Seg fullWidth options={[{value:'physical', label:L('No eSIM','Sin eSIM')}, {value:'esim', label:'eSIM'}]}
                  value={alSimType} onChange={(v) => { if (!alDeviceUnit) setAlSimType(v); }} />
                {alSimType === 'physical' ? (
                  <div className="mt-3">
                    <FieldLabel>{L('SIM (ICCID, 19–20 digits)','SIM (ICCID, 19–20 dígitos)')}</FieldLabel>
                    <window.SerialField kind="sim" carrierId="cricket" value={alSim} maxLength={20}
                      label="" placeholder={L('Scan or search SIM stock','Escanee o busque SIM en inventario')}
                      onChange={(d) => setAlSim(d)} />
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                    <div className="w-11 h-11 bg-qp-black rounded-lg grid place-items-center text-qp-yellow flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.qr}</span></div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-1">{L('eSIM QR printed/emailed at checkout','QR de eSIM impreso/enviado en el cobro')}</div>
                      <div className="text-[11px] text-text-2">{L('Customer scans with device during setup.','El cliente escanea con el equipo durante la configuración.')}</div>
                    </div>
                  </div>
                )}
              </FlowSection>
            </FlowGrid>

            <div className="mt-5">
              <FlowSection num={3} title={L('Number Source','Origen del Número')} sub={L('New line, or porting an existing number.','Línea nueva o portabilidad de un número existente.')}>
                <Seg options={[{value:false, label:L('New number','Número nuevo')}, {value:true, label:L('Port-in','Portabilidad')}]}
                  value={alIsPort} onChange={(v) => { setAlIsPort(v); setAlPortElig('idle'); }} />
              </FlowSection>
            </div>

            {alIsPort && (
              <div className="mt-5">
                <FlowGrid>
                  <FlowSection num={4} title={L('Current Carrier & Number','Operador y Número Actual')} sub={L('The number and carrier being ported','El número y operador a portar')}>
                    <FieldLabel>{L('Current carrier','Operador actual')}</FieldLabel>
                    <div className="relative">
                      <select value={alPort.carrier} onChange={e => setAlPort({...alPort, carrier: e.target.value})}
                        className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all">
                        <option value="" disabled>{L('Select current carrier…','Seleccione operador actual…')}</option>
                        {PORT_CARRIERS.map(name => <option key={name} value={name}>{name}</option>)}
                      </select>
                      <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </div>
                    <FieldLabel className="mt-3">{L('Number to port','Número a portar')}</FieldLabel>
                    <div className="flex gap-2 items-start">
                      <div className="flex-1"><FieldInput mono placeholder="(305) 555-0198" value={fmtPhone(alPort.phone)} onChange={e => { setAlPort({...alPort, phone: e.target.value.replace(/\D/g,'').slice(0,10)}); setAlPortElig('idle'); }} /></div>
                      <button onClick={checkAlEligibility} disabled={alPort.phone.replace(/\D/g,'').length !== 10 || alPortElig==='checking'}
                        className="h-[46px] px-4 rounded-lg bg-qp-black text-qp-yellow text-[12px] font-bold whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition-all">
                        {alPortElig === 'checking' ? <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white q-spin inline-block" /> : L('Check eligibility','Verificar')}
                      </button>
                    </div>
                    {alPortElig === 'eligible' && <div className="mt-2 text-[11.5px] font-bold text-qp-sage">{L('✓ Eligible to port','✓ Elegible para portar')}</div>}
                    {alPortElig === 'ineligible' && (
                      <div className="mt-2 flex items-start gap-2.5 rounded-xl border p-3"
                        style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                        <span className="w-4 h-4 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                        <div>
                          <div className="text-[12.5px] font-bold text-text-1">{L('Not eligible to port','No elegible para portar')}</div>
                          <p className="text-[11.5px] text-text-2 m-0 mt-0.5">{L('This number can’t be ported in right now. Verify the details or try again.','Este número no se puede portar en este momento. Verifique los datos o inténtelo de nuevo.')}</p>
                        </div>
                      </div>
                    )}
                  </FlowSection>
                  <FlowSection num={5} title={L('Account Credentials','Credenciales de Cuenta')} sub={L('Required by the losing carrier to release the number.','Requerido por el operador anterior para liberar el número.')}>
                    <FieldLabel>{L('Account billing number','Número de cuenta de facturación')}</FieldLabel>
                    <FieldInput mono placeholder="12345678" value={alPort.billingAcct} onChange={e => setAlPort({...alPort, billingAcct: e.target.value.replace(/[^a-zA-Z0-9]/g,'')})} />
                    <FieldLabel className="mt-3">{L('Last 4 of SSN','Últimos 4 del SSN')}</FieldLabel>
                    <FieldInput mono placeholder="1234" value={alPort.ssn} onChange={e => setAlPort({...alPort, ssn: e.target.value.replace(/\D/g,'').slice(0,4)})} />
                    <FieldLabel className="mt-3">{L('Pin number','Número de PIN')}</FieldLabel>
                    <FieldInput mono placeholder="••••••" value={alPort.pin} onChange={e => setAlPort({...alPort, pin: e.target.value.replace(/[^a-zA-Z0-9]/g,'')})} />
                    <FieldLabel className="mt-3">{L('Port-In ZIP Code','Código Postal de Portabilidad')}</FieldLabel>
                    <FieldInput mono placeholder="33135" value={alPort.zip} onChange={e => setAlPort({...alPort, zip: e.target.value.replace(/\D/g,'').slice(0,5)})} />
                  </FlowSection>
                </FlowGrid>
              </div>
            )}
            <FlowFooter>
              {backBtn(() => setStage(skippedSession ? 'lookup' : 'cpni'))}
              <div className="flex-1" />
              <BtnPrimary disabled={!alDeviceOk} onClick={() => setStage('alplan')}>{L('Continue','Continuar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ADD LINE 05 — Plan selection */}
        {stage === 'alplan' && (
          <div className="anim-in">
            <div className="flex items-center gap-2.5 mb-1">
              <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-0">{L('Select Cricket Plan','Seleccionar Plan Cricket')}</h3>
              {alSimType === 'esim' && <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-1.5 py-0.5 leading-none">eSIM</span>}
            </div>
            <div className="text-[12px] text-text-2 mb-4">{L(<>You may be able to lower the monthly cost of your wireless service if you are eligible for the federal government’s Affordable Connectivity Program. Visit <a href="https://cricketwireless.com/acp" target="_blank" rel="noopener noreferrer" className="text-qp-red font-semibold hover:underline">cricketwireless.com/acp</a> for details.</>,<>Es posible que pueda reducir el costo mensual de su servicio inalámbrico si es elegible para el Programa de Conectividad Asequible del gobierno federal. Visite <a href="https://cricketwireless.com/acp" target="_blank" rel="noopener noreferrer" className="text-qp-red font-semibold hover:underline">cricketwireless.com/acp</a> para más detalles.</>)}</div>
            <div role="radiogroup" aria-label={L('Available plans','Planes disponibles')} className="grid grid-cols-3 gap-3 items-stretch pt-2">
              {PLANS.cricket.map(p => (
                <window.PlanCardDetailed key={p.id} plan={p} selected={alPlan?.id === p.id} onSelect={() => { setAlPlan(p); alPriceIt(p); }} onDetails={setDetailsPlan} />
              ))}
            </div>
            <AddonsPanel addons={alAddons} setAddons={setAlAddons} lang={lang} />
            <FlowFooter>
              {backBtn(() => setStage('aldevice'))}
              <div className="flex-1" />
              <BtnPrimary disabled={!alPlan || !alPs} onClick={() => {
                setAlLines([{ id: 'AL' + Date.now(), imei: alImei, sim: alSim, simType: alSimType, deviceUnit: alDeviceUnit, plan: alPlan, addons: [...alAddons], isPort: alIsPort, port: alIsPort ? { ...alPort } : null, linePhone: alIsPort ? alPort.phone : window.genPhone() }]);
                setAlAddons([]);
                setAlAck(false);
                setAlAutopay(false);
                setAlRateAck(false);
                setAlCsaAck(false);
                setStage('aldisclaimer');
              }}>{L('Continue','Continuar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {alLineAsk && (
          <div className="absolute inset-0 z-50 grid place-items-center anim-in">
            <div className="absolute inset-0 bg-black/40" onClick={() => setAlLineAsk(false)} />
            <div role="alertdialog" aria-modal="true" aria-labelledby="ck-al2-ask" className="relative w-[440px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
              <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
                <span className="w-8 h-8 rounded-lg grid place-items-center text-qp-moss flex-shrink-0 bg-qp-moss/10"><span className="w-[18px] h-[18px] inline-flex">{Icon.plus}</span></span>
                <h3 id="ck-al2-ask" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{L('Add another line?','¿Agregar otra línea?')}</h3>
                <button onClick={() => setAlLineAsk(false)} aria-label={L('Close','Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0 -mr-1.5"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
              </div>
              <div className="px-6 py-5">
                <p className="text-[13px] text-text-2 m-0" style={{ textWrap: 'pretty' }}>{L('Continue to add another line to this order, or check out with the lines you’ve already added.','Continúe para agregar otra línea a este pedido, o pague con las líneas que ya agregó.')}</p>
                <label className="mt-4 flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={alAck} onChange={e => setAlAck(e.target.checked)} className="mt-0.5 w-4 h-4 accent-qp-red flex-shrink-0" />
                  <span className="text-[12px] text-text-2 leading-snug">{L('I have read the disclosure below to the customer.','He leído el aviso a continuación al cliente.')}</span>
                </label>
              </div>
              <div className="px-6 pb-5 flex justify-end gap-2.5">
                <ALNeg onClick={() => { setAlLineAsk(false); setAlImei(''); setAlDeviceUnit(null); setAlSimType('physical'); setAlSim(''); setAlIsPort(false); setAlPort({ carrier: '', phone: '', billingAcct: '', ssn: '', pin: '', zip: '' }); setAlPortElig('idle'); setAlPlan(null); setAlAddons([]); setAlPricing({ status: 'idle', data: null }); setStage('aldevice'); }}>{L('Continue adding line','Continuar agregando línea')}</ALNeg>
                <BtnPrimary autoFocus disabled={!alAck} onClick={() => { setAlLineAsk(false); setStage('aldisclaimer'); }}>{L('Checkout','Finalizar compra')}</BtnPrimary>
              </div>
            </div>
          </div>
        )}

        {/* ADD LINE 06 — review cards + disclosure + cart hand-off (mirrors Activation's Review step) */}
        {stage === 'aldisclaimer' && alLines.length > 0 && (
          <div className="anim-in">
            <StepHeading title={L('Review','Revisar')} sub={L('Review lines, then read disclosure and add to cart','Revise las líneas, luego lea el aviso y agregue al carrito')} />
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{L('Lines Information','Información de Líneas')} ({alLines.length})</div>
            <div className="space-y-2.5 mb-5">
              {alLines.map((l, idx) => { const isOpen = alOpenLines.has(idx); const sub = calcCricketTotals([l], alEsimComp).total; return (
                <div key={l.id} className="bg-surface border border-border-soft rounded-xl overflow-hidden">
                  <div onClick={() => setAlOpenLines(s => { const n = new Set(s); if (isOpen) n.delete(idx); else n.add(idx); return n; })} className="flex items-center gap-3 p-4 cursor-pointer">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-border-soft px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-text-3 shadow-[0_0_0_3px_rgba(100,100,100,0.18)]" />{L('Line','Línea')} {idx + 1}</span>
                    <div className="flex-1" />
                    <button onClick={(e) => { e.stopPropagation(); editAlLine(idx); }} title={L('Edit','Editar')} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red"><span className="w-4 h-4 inline-flex">{Icon.edit}</span></button>
                    <button onClick={(e) => { e.stopPropagation(); removeAlLine(idx); }} title={L('Remove','Eliminar')} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red"><span className="w-4 h-4 inline-flex">{Icon.trash}</span></button>
                    <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0 transition-transform" style={{ transform: isOpen ? 'none' : 'rotate(-90deg)' }}>{Icon.chevronDown}</span>
                  </div>
                  {isOpen && (
                    <div className="px-4 pb-4 space-y-2">
                      <div className="text-[15px] font-semibold text-text-1">{l.plan.name}</div>
                      <div className="text-[11px] text-text-2 font-mono">{l.simType === 'esim' ? 'eSIM' : `SIM ${l.sim.slice(-4).padStart(l.sim.length,'•')}`} · IMEI {l.imei}</div>
                      {l.isPort && <div className="text-[11px] text-qp-sage">{L('Porting from','Portando de')} {l.port.carrier}</div>}
                      <div className="pt-2 mt-1 border-t border-dashed border-border-soft space-y-1">
                        <div className="flex justify-between text-[12px] text-text-2"><span>{l.plan.name}</span><span className="font-mono tabular-nums">${l.plan.price.toFixed(2)}</span></div>
                        {l.simType === 'esim' && alEsimComp > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('eSIM fee','Cargo eSIM')}</span><span className="font-mono tabular-nums">${alEsimComp.toFixed(2)}</span></div>}
                        {(l.addons || []).map(a => { const ad = CRICKET_ADDONS.find(x=>x.id===a.addonId); return ad ? <div key={a.addonId} className="flex justify-between text-[12px] text-text-2"><span>{ad.name}{a.qty > 1 ? ` × ${a.qty}` : ''}</span><span className="font-mono tabular-nums">${(ad.rate * (a.qty || 1)).toFixed(2)}{ad.billing === 'monthly' ? L('/mo','/mes') : ''}</span></div> : null; })}
                        <div className="flex justify-between pt-1.5 mt-0.5 border-t border-border-soft text-[13px] font-bold text-text-1"><span>{L('Line total','Total de línea')}</span><span className="font-mono tabular-nums">${sub.toFixed(2)}</span></div>
                      </div>
                    </div>
                  )}
                </div>
              ); })}
            </div>
            <div className="bg-surface-2 border border-border-soft rounded-xl p-4 mb-4 space-y-1.5">
              <div className="flex justify-between text-[12px] text-text-2"><span>{L('Plans','Planes')} ({alLines.length})</span><span className="font-mono tabular-nums">${alTotals.planTotal.toFixed(2)}</span></div>
              {alTotals.esimFee > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('eSIM fee','Cargo eSIM')} ({alLines.filter(l => l.simType === 'esim').length} × ${alEsimComp.toFixed(2)})</span><span className="font-mono tabular-nums">${alTotals.esimFee.toFixed(2)}</span></div>}
              {alTotals.addonOnce > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('Add-ons · one-time','Complementos · único')}</span><span className="font-mono tabular-nums">${alTotals.addonOnce.toFixed(2)}</span></div>}
              {alTotals.addonMrc > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('Add-ons · monthly (first month)','Complementos · mensual (primer mes)')}</span><span className="font-mono tabular-nums">${alTotals.addonMrc.toFixed(2)}</span></div>}
              <div className="flex justify-between pt-2 mt-1 border-t border-border-soft text-[14px] font-bold text-text-1"><span>{L('Total','Total')}</span><span className="font-mono tabular-nums">${alTotals.total.toFixed(2)}</span></div>
            </div>
            <div className="flex items-start justify-between gap-4 bg-surface-2 border border-border-soft rounded-xl p-4 mb-4">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0 mt-0.5"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-text-1">{L('Enroll in Autopay','Inscribir en AutoPay')}</div>
                  <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('MUST READ: $10/mo AutoPay discount with bank account. Reduced to $5/mo with debit card, and no discount with credit card.','DEBE LEER: Descuento de AutoPay de $10/mes con cuenta bancaria. Se reduce a $5/mes con tarjeta de débito, y sin descuento con tarjeta de crédito.')}</div>
                </div>
              </div>
              <Seg options={[{value:false, label:L('No','No')}, {value:true, label:L('Yes','Sí')}]} value={alAutopay} onChange={(v) => { setAlAutopay(v); if (v) setToast({ severity: 'success', summary: L('AUTOPAY ENROLLMENT. Customer will receive a link from Cricket on their device to Enroll.','INSCRIPCIÓN A AUTOPAY. El cliente recibirá un enlace de Cricket en su dispositivo para inscribirse.') }); }} />
            </div>

            <Disclosure body={L('Rate Plan Acknowledgment','Reconocimiento del Plan de Tarifas')}
              acked={alRateAck} onAck={setAlRateAck}
              label={L('I understand that I have selected new plans for all phone lines on my account, and I have reviewed and agree to the pricing and discounts for the plans selected.','Entiendo que he seleccionado nuevos planes para todas las líneas telefónicas de mi cuenta, y he revisado y acepto los precios y descuentos de los planes seleccionados.')} />

            <div className="relative mt-3">
              <Disclosure body={L('All sales are final. No cancellation or refunds will be accepted after processing of payment.','Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.')}
                acked={alAck} onAck={setAlAck} label={L('I have read the message below to the customer.','He leído el mensaje a continuación al cliente.')} />
              <button type="button" onClick={() => setTcOpen(true)}
                className="absolute right-4 bottom-0 h-[52px] flex items-center text-[12px] font-semibold text-qp-red hover:underline whitespace-nowrap">{L('Terms & Conditions ›','Términos y Condiciones ›')}</button>
            </div>

            {alAck && (
            <div className="mt-3 bg-surface border border-border-soft rounded-xl overflow-hidden anim-in">
              <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
                <div>
                  <div className="text-[14px] font-bold text-text-1">{L('Agreements - Read Aloud To The Customer','Acuerdos - Leído en Voz Alta al Cliente')}</div>
                  <div className="text-[12px] text-text-2 mt-0.5">{L('Check each box after reading it, or accept everything at once below.','Marque cada casilla después de leerla, o acepte todo a la vez abajo.')}</div>
                </div>
                <div className="text-[11.5px] font-semibold text-text-3 whitespace-nowrap mt-0.5">{L(`${alAgreementsAccepted} of 2 accepted`,`${alAgreementsAccepted} de 2 aceptados`)}</div>
              </div>
              <div className="border-t border-border-soft divide-y divide-border-soft">
                {[
                  { id: 'tc', label: L('Electronic Delivery of Disclosures','Entrega Electrónica de Divulgaciones'), acked: alAck, onToggle: () => setAlAck(v => !v), onRead: () => setAlTcAckOpen(true) },
                  { id: 'csa', label: L('Terms Read to Customer','Términos Leídos al Cliente'), acked: alCsaAck, onToggle: () => setAlCsaAck(v => !v), onRead: () => setAlCsaOpen(true) },
                ].map(row => (
                  <div key={row.id} className={'flex items-center gap-3 px-4 py-3 transition-colors'} style={row.acked ? { background: 'rgba(22,139,106,0.06)' } : {}}>
                    <button type="button" onClick={row.onToggle} aria-pressed={row.acked}
                      className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' +
                        (row.acked ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}>
                      <span className="w-3 h-3 inline-flex">{Icon.check}</span>
                    </button>
                    <span className="text-[12.5px] font-semibold text-text-1 flex-1">{row.label}</span>
                    <button type="button" onClick={row.onRead}
                      className="text-[12px] font-semibold text-qp-red hover:underline whitespace-nowrap">{L('Read it ›','Leer ›')}</button>
                  </div>
                ))}
              </div>
              <div className="px-4 py-3.5 border-t border-border-soft">
                <button type="button" disabled={alAck && alCsaAck} onClick={() => { setAlAck(true); setAlCsaAck(true); }}
                  className="px-3.5 py-2 rounded-lg border border-border-soft text-[12.5px] font-semibold text-text-1 hover:bg-surface-2 disabled:bg-border-strong disabled:text-text-3 disabled:border-border-strong disabled:cursor-not-allowed transition-colors">{L('Accept all 2 agreements','Aceptar los 2 acuerdos')}</button>
              </div>
            </div>
            )}

            <FlowFooter>
              {backBtn(() => setStage('alplan'))}
              <div className="flex-1" />
              <BtnPrimary disabled={!alAck || !alCsaAck} onClick={addLineToCart}>{L('Add line to cart','Agregar línea al carrito')} · {money(alTotals.total)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ADD-ONS 04 — reuses the Cricket Activation AddonsPanel as-is; adds Current Add-Ons (remove) */}
        {stage === 'addons' && (
          <div className="anim-in">
            <StepHeading title={L('Select Add-on','Seleccionar complemento')} sub={L('Add or remove international calling & roaming packs on this line','Agregue o quite paquetes de llamadas y roaming internacional en esta línea')} />
            {currentActive.length > 0 && (
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{L('Current Add-Ons','Complementos actuales')}</div>
                <div className="flex flex-wrap gap-2">
                  {currentActive.map(c => (
                    <span key={c.addOnCode} className="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full bg-surface-2 border border-border-soft">
                      <button type="button" onClick={() => setAoDetails(currentDetails(c))} className="text-[12px] font-semibold text-text-1 hover:text-qp-red">{c.addOnName}{c.quantity > 1 ? ' ×' + c.quantity : ''}</button>
                      <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 ml-1">{c.addOnType === 'REGULAR' ? L('Monthly','Mensual') : L('One-time','Único')}</span>
                      <button type="button" onClick={() => setAoRemoved(r => [...r, c.addOnCode])} aria-label={L('Remove ','Quitar ') + c.addOnName}
                        className="w-6 h-6 grid place-items-center rounded-full text-text-3 hover:bg-qp-red/10 hover:text-qp-red transition-colors"><span className="w-3.5 h-3.5 inline-flex">{Icon.close}</span></button>
                    </span>
                  ))}
                </div>
              </div>
            )}
            {removedAddOns.length > 0 && (
              <div className="mt-3 text-[12px] text-text-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-qp-red">{L('To be removed:','Se eliminará:')}</span>
                {removedAddOns.map(c => <span key={c.addOnCode} className="line-through">{c.addOnName}</span>)}
              </div>
            )}
            <div className="flex flex-col">
              <AddonsPanel addons={aoAdds} setAddons={aoSetAddons} lang={lang} defaultExpanded />
            </div>
            {aoHasChange && (
              <div aria-live="polite" className="mt-4 rounded-xl border border-border-soft bg-surface-2 px-4 py-3 flex items-center gap-6 text-[12px] text-text-2">
                {(aoValidating || aoPricing.status === 'loading') && <span className="inline-flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-border-strong border-t-qp-red animate-spin"></span>{aoValidating ? L('Validating…','Validando…') : L('Updating price…','Actualizando precio…')}</span>}
                {aoPs && !aoValidating && <>
                  <span>{L('Due today','A pagar hoy')} <span className="font-mono tabular-nums font-bold text-text-1 ml-1">{money(aoPs.costToday)}</span></span>
                  <span>{L('Starting next bill','A partir de la próxima factura')} <span className="font-mono tabular-nums font-bold text-text-1 ml-1">{money(aoPs.costNextMonth)}</span></span>
                </>}
              </div>
            )}
            <FlowFooter>
              {backBtn(keepCurrentAddons)}
              <div className="flex-1" />
              <ALNeg onClick={keepCurrentAddons}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current add-ons','No, mantener complementos')}</ALNeg>
              <BtnPrimary disabled={!aoReady} onClick={() => setStage('aoconfirm')}>{L('Continue','Continuar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ADD-ONS 05 — read-only review */}
        {stage === 'aoconfirm' && (
          <div className="anim-in">
            <StepHeading title={L('Review changes','Revisar cambios')} sub={L('Confirm the add-on changes before cart','Confirme los cambios antes del carrito')} />
            <div className="rounded-xl border border-border-soft bg-surface overflow-hidden">
              <div className="grid grid-cols-[minmax(0,1fr)_80px_64px_88px_96px] gap-3 px-4 py-2.5 bg-surface-2 border-b border-border-soft text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">
                <span>{L('Add-On Name','Complemento')}</span><span className="text-right">{L('Rate','Tarifa')}</span><span className="text-center">{L('Quantity','Cantidad')}</span><span>{L('Action','Acción')}</span><span className="text-right">{L('Full Details','Detalles')}</span>
              </div>
              {aoRows.map(r => (
                <div key={r.key + r.action} className="grid grid-cols-[minmax(0,1fr)_80px_64px_88px_96px] gap-3 px-4 py-3 border-b border-border-soft last:border-b-0 items-center text-[12.5px]">
                  <span className="font-semibold text-text-1 min-w-0" style={{ textWrap: 'pretty' }}>{r.name}</span>
                  <span className="font-mono tabular-nums text-right text-text-1">{money(r.rate)}{r.billing === 'monthly' && <span className="text-text-3">/mo</span>}</span>
                  <span className="font-mono tabular-nums text-center text-text-1">{r.qty}</span>
                  <span><span className={'inline-flex items-center h-6 px-2 rounded-full text-[10.5px] font-bold ' + (r.action === 'added' ? 'bg-qp-sage/10 text-qp-sage' : 'bg-qp-red/10 text-qp-red')}>{r.action === 'added' ? L('Added','Agregado') : L('Removed','Eliminado')}</span></span>
                  <span className="text-right"><button type="button" onClick={() => setAoDetails(r.details)} className="text-[11.5px] font-bold text-qp-red hover:underline">{L('View details','Ver detalles')}</button></span>
                </div>
              ))}
            </div>
            <FlowFooter>
              {backBtn(() => setStage('addons'))}
              <div className="flex-1" />
              <ALNeg onClick={keepCurrentAddons}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current add-ons','No, mantener complementos')}</ALNeg>
              <BtnPrimary onClick={() => setStage('aopay')}>{L('Continue','Continuar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ADD-ONS 06 — disclosure & cart hand-off */}
        {stage === 'aopay' && (
          <div className="anim-in">
            <StepHeading title={L('Must Read Aloud To The Customer','Debe leer en voz alta al cliente')} sub={L('Read disclosure, then add to cart','Lea el aviso, luego agregue al carrito')} />
            <div className="mt-1 flex items-start gap-3 rounded-xl border border-border-soft bg-surface-2 p-3.5">
              <span className="w-5 h-5 inline-flex text-text-3 flex-shrink-0 mt-px">{Icon.info || Icon.phone}</span>
              <p className="text-[12.5px] text-text-2 m-0 leading-snug" style={{ textWrap: 'pretty' }}>{L('If the customer does not know their account balance or plan details advise them to: Dial * 777# from their mobile phone to get a text message with account balance and rate plan details.','Si el cliente no conoce el saldo de su cuenta o los detalles de su plan, indíquele: marque * 777# desde su teléfono móvil para recibir un mensaje de texto con el saldo y los detalles del plan.')}</p>
            </div>
            <div aria-live="polite" className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              {aoRows.map(r => <SPRow key={r.key + r.action} label={`${r.name} · ${r.qty} × ${money(r.rate)}${r.action === 'removed' ? ' — ' + L('removed','eliminado') : ''}`} value={money(r.action === 'added' ? r.rate * r.qty : 0)} />)}
              {aoPs && aoPs.todaysDiscount > 0 && <SPRow label={L('Today\u2019s discount','Descuento de hoy')} value={'−' + money(aoPs.todaysDiscount)} />}
              {aoPs && aoPs.nextMonthDiscount > 0 && <SPRow label={L('Next month discount','Descuento del próximo mes')} value={'−' + money(aoPs.nextMonthDiscount)} />}
              {aoPs && aoPs.taxesandFees > 0 && <SPRow label={L('Taxes & fees','Impuestos y cargos')} value={money(aoPs.taxesandFees)} />}
              <div className="pt-2.5 mt-1 border-t border-border-soft space-y-1.5">
                <SPRow label={L('Due today','A pagar hoy')} value={aoPs ? money(aoPs.costToday) : '—'} big />
                <SPRow label={L('Starting next bill','A partir de la próxima factura')} value={aoPs ? money(aoPs.costNextMonth) : '—'} />
              </div>
            </div>
            <div className="relative mt-5">
              <Disclosure body={L('All sales are final. No cancellation or refunds will be accepted after processing of payment.','Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.')}
                acked={aoAck} onAck={setAoAck} label={L('I have read the message below to the customer.','He leído el mensaje a continuación al cliente.')} />
              <button type="button" onClick={() => setAoTermsOpen(true)}
                className="absolute right-4 bottom-0 h-[52px] flex items-center text-[12px] font-semibold text-qp-red hover:underline whitespace-nowrap">{L('Review Terms & Conditions ›','Revisar Términos y Condiciones ›')}</button>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('aoconfirm'))}
              <div className="flex-1" />
              <ALNeg onClick={keepCurrentAddons}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current add-ons','No, mantener complementos')}</ALNeg>
              <BtnPrimary disabled={!aoAck || !aoReady || aoBusy} onClick={addAddonsToCart}>{aoBusy ? L('Creating order…','Creando orden…') : L('Add add-ons to cart','Agregar complementos al carrito') + (aoPs ? ' · ' + money(aoPs.costToday) : '')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ACCESS DENIED — hard stop */}
        {stage === 'fail' && fail && (
          <div className="anim-in">
            <div className="py-4 flex flex-col items-center text-center">
              <span className="w-16 h-16 rounded-2xl grid place-items-center text-qp-red mb-4" style={{ background: 'rgba(185,35,29,0.08)' }}>
                <span className="w-8 h-8 inline-flex">{ALStop}</span>
              </span>
              <h3 className="text-[20px] font-bold tracking-tight-3 text-text-1 m-0">{L('Identity not verified','Identidad no verificada')}</h3>
              <p className="text-[13px] text-text-2 max-w-[420px] mt-2 mb-0 leading-relaxed" style={{ textWrap: 'pretty' }}>{L('Account access is blocked for this interaction. No customer information can be displayed.','El acceso a la cuenta está bloqueado para esta interacción. No se puede mostrar información del cliente.')}</p>
              <div className="mt-5 w-full max-w-[480px] rounded-xl border p-4 flex items-start gap-3 text-left" style={{ background: 'rgba(185,35,29,0.05)', borderColor: 'rgba(185,35,29,0.25)' }}>
                <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                <div>
                  <div className="text-[13px] font-bold text-text-1">{L('Reason','Motivo')}: {fail.reason}</div>
                  <p className="text-[12px] text-text-2 m-0 mt-0.5">{L('Ask the customer to contact care, or restart once a valid matching ID is presented.','Pida al cliente que contacte a atención al cliente, o reinicie cuando se presente una identificación válida que coincida.')}</p>
                </div>
              </div>
            </div>
            <FlowFooter>
              <div className="flex-1" />
              <ALNeg onClick={reset}><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{L('Start over','Empezar de nuevo')}</ALNeg>
              <BtnPrimary onClick={onCancel}>{L('Close','Cerrar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {tcOpen && <CricketTermsDialog lang={lang} onAgree={() => { setSaleAck(true); setIdAck(true); setTcOpen(false); }} onClose={() => setTcOpen(false)} />}

      {cpTermsOpen && <CricketChangePlanTermsDialog lang={lang} onAgree={() => { setPlanAck(true); setCpTermsOpen(false); }} onClose={() => setCpTermsOpen(false)} />}
      {alTcAckOpen && (
        <CricketReadDrawer lang={lang} title={L('Acknowledgement','Confirmación')}
          paragraphs={[L('By checking this box, I acknowledge that I spelled out where the customer can review the Consent to Electronic Delivery of Disclosures online at cricketwireless.com/electronic-disclosures, and that they agree to receive notices electronically.','Al marcar esta casilla, reconozco que le indiqué al cliente dónde puede revisar el Consentimiento de Entrega Electrónica de Divulgaciones en línea en cricketwireless.com/electronic-disclosures, y que acepta recibir avisos electrónicamente.')]}
          onAgree={() => { setAlAck(true); setAlTcAckOpen(false); }} onClose={() => setAlTcAckOpen(false)} />
      )}
      {alCsaOpen && (
        <CricketReadDrawer lang={lang} title={L('Acknowledgement','Confirmación')}
          paragraphs={[L('By checking this box, I acknowledge that I have read the above terms verbatim to the customer, and I spelled out where the customer can review the terms online at cricketwireless.com/terms.','Al marcar esta casilla, reconozco que he leído los términos anteriores textualmente al cliente, y le indiqué dónde puede revisar los términos en línea en cricketwireless.com/terms.')]}
          onAgree={() => { setAlCsaAck(true); setAlCsaOpen(false); }} onClose={() => setAlCsaOpen(false)} />
      )}

      {aoTermsOpen && <CricketChangePlanTermsDialog lang={lang}
        intro={L('Cricket add-on services are subject to the Cricket Wireless Customer Service Agreement, including rate plan terms, network management practices, and dispute resolution by arbitration.','Los complementos de Cricket están sujetos al Acuerdo de Servicio al Cliente de Cricket Wireless, incluidos los términos del plan, las prácticas de gestión de red y la resolución de disputas por arbitraje.')}
        onAgree={() => { setAoAck(true); setAoTermsOpen(false); }} onClose={() => setAoTermsOpen(false)} />}

      {aoDetails && <AddonDetailsDrawer addon={aoDetails} lang={lang} onClose={() => setAoDetails(null)} />}

      {aoDialog && (() => {
        const stageEl = typeof document !== 'undefined' ? document.getElementById('stage') : null;
        if (!stageEl) return null;
        return ReactDOM.createPortal(
          <>
            <div onClick={aoDialogCancel} className="absolute inset-0 bg-black/40 z-40" />
            <div role="dialog" aria-modal="true" aria-labelledby="ck-ao-req" className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
              <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
                <h3 id="ck-ao-req" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{L('Your Selection Requires Changes','Su selección requiere cambios')}</h3>
                <button onClick={aoDialogCancel} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
              </div>
              <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 space-y-3">
                <p className="text-[13px] text-text-2 m-0 leading-relaxed">{L('Changing','Cambiar')} <strong className="text-text-1">{aoDialog.addon.name}</strong> {L('will also change the following:','también cambiará lo siguiente:')}</p>
                {aoDialog.toBeAdded.length > 0 && (
                  <div className="rounded-xl border border-qp-sage/25 bg-qp-sage/5 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-sage mb-1.5">{L('Add','Agregar')}</div>
                    {aoDialog.toBeAdded.map(a => <div key={a.id || a.name} className="text-[12.5px] font-semibold text-text-1">{a.name}</div>)}
                  </div>
                )}
                {aoDialog.toBeRemoved.length > 0 && (
                  <div className="rounded-xl border border-qp-red/25 bg-qp-red/5 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-red mb-1.5">{L('Removed','Eliminado')}</div>
                    {aoDialog.toBeRemoved.map(c => <div key={c.addOnCode || c.id} className="text-[12.5px] font-semibold text-text-1">{c.addOnName}</div>)}
                  </div>
                )}
              </div>
              <div className="px-5 py-4 border-t border-border-soft flex gap-2.5">
                <BtnGhost onClick={aoDialogCancel} className="flex-1 justify-center border border-border-strong">{L('Cancel','Cancelar')}</BtnGhost>
                <BtnPrimary autoFocus onClick={aoDialogContinue} className="flex-1 justify-center">{L('Continue','Continuar')}</BtnPrimary>
              </div>
            </div>
          </>, stageEl);
      })()}

      {rateNoticeOpen && (() => {
        const stageEl = typeof document !== 'undefined' ? document.getElementById('stage') : null;
        if (!stageEl) return null;
        return ReactDOM.createPortal(
          <>
            <div onClick={() => setRateNoticeOpen(false)} className="absolute inset-0 bg-black/40 z-40" />
            <div role="dialog" aria-modal="true" aria-labelledby="ck-rate-notice" className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
              <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
                <h3 id="ck-rate-notice" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{L('Important Rate Plan Information','Información importante sobre el plan de tarifas')}</h3>
                <button onClick={() => setRateNoticeOpen(false)} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
              </div>
              <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
                <p className="text-[13px] text-text-2 leading-relaxed m-0" style={{ textWrap: 'pretty' }}>{L('Changing rate plans impacts all lines on the account. Pricing and discounts will change to current plan offers, which may be higher or lower than today. Before proceeding, ask if the customer has any questions about the new plan details or pricing.','Cambiar de plan de tarifas afecta a todas las líneas de la cuenta. Los precios y descuentos cambiarán a las ofertas de planes actuales, que pueden ser más altos o más bajos que los actuales. Antes de continuar, pregunte al cliente si tiene dudas sobre los nuevos detalles o precios del plan.')}</p>
              </div>
              <div className="px-5 py-4 border-t border-border-soft">
                <BtnPrimary onClick={() => setRateNoticeOpen(false)} className="w-full justify-center">{L('Ok','Aceptar')}</BtnPrimary>
              </div>
            </div>
          </>, stageEl);
      })()}

      {detailsPlan && (
        <PlanDetailsDrawer plan={detailsPlan} carrier={carrier} isSelected={selectedPlan?.id === detailsPlan.id}
          addons={null}
          onClose={() => setDetailsPlan(null)} onSelect={() => { if (!isCurrent(detailsPlan) && stage === 'selectplan') setSelectedPlan(detailsPlan); setDetailsPlan(null); }} />
      )}

      <ConfirmModal open={!!enrollAsk}
        title={enrollAsk === 'autopay' ? L('Enroll in AutoPay','Inscribir en AutoPay') : L('Enroll in International Roaming','Inscribir en Roaming Internacional')}
        sub={ckqFmtPhone(phone)}
        body={enrollAsk === 'autopay'
          ? L('An SMS enrollment link will be sent to the customer\u2019s phone to set up AutoPay.','Se enviar\u00e1 un enlace de inscripci\u00f3n por SMS al tel\u00e9fono del cliente para configurar AutoPay.')
          : L('An SMS enrollment link will be sent to the customer\u2019s phone to activate International Roaming.','Se enviar\u00e1 un enlace de inscripci\u00f3n por SMS al tel\u00e9fono del cliente para activar el Roaming Internacional.')}
        confirmLabel={L('Send SMS','Enviar SMS')} cancelLabel={L('Cancel','Cancelar')}
        onClose={() => setEnrollAsk(null)}
        onConfirm={() => {
          setEnrolled(x => ({ ...x, [enrollAsk]: true }));
          setToast({ msg: L('SMS sent successfully!','\u00a1SMS enviado con \u00e9xito!') });
          setEnrollAsk(null);
        }} />

      {consentDenied && (() => {
        const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
        if (!stage) return null;
        return ReactDOM.createPortal(
          <>
            <div onClick={() => { setConsentDenied(false); attest(false); }} className="absolute inset-0 bg-black/40 z-40" />
            <div role="dialog" aria-modal="true" className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
              <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
                <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{L('Customer consent denied','Consentimiento del cliente denegado')}</h3>
                <button onClick={() => { setConsentDenied(false); attest(false); }} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
              </div>
              <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
                <p className="text-[13px] text-text-2 leading-relaxed m-0" style={{ textWrap: 'pretty' }}>{L('Since consent was denied, you should not use information about this customer’s wireless services to market third-party products or services to them.','Dado que se denegó el consentimiento, no debe usar la información sobre los servicios inalámbricos de este cliente para promocionarle productos o servicios de terceros.')}</p>
              </div>
              <div className="px-5 py-4 border-t border-border-soft">
                <BtnPrimary onClick={() => { setConsentDenied(false); attest(false); }} className="w-full justify-center">{L('Ok','Aceptar')}</BtnPrimary>
              </div>
            </div>
          </>, stage);
      })()}

      {toast && (toast.severity === 'success' || toast.severity === 'danger' ? (
        <div role="alert" className={'fixed top-5 right-5 z-[70] anim-toast qp-toast qp-toast--' + toast.severity} style={{ position: 'absolute' }}>
          <div className="qp-toast__content">
            <span className={'qp-toast__icon qp-toast__icon--' + toast.severity}>
              <span className="w-3.5 h-3.5 inline-flex">{toast.severity === 'danger' ? Icon.warning : Icon.check}</span>
            </span>
            <div className="qp-toast__body">
              {toast.summary && <span className="qp-toast__summary">{toast.summary}</span>}
              {toast.detail && <div className="qp-toast__detail">{toast.detail}</div>}
            </div>
            <button type="button" className="qp-toast__close" onClick={() => setToast(null)} aria-label={L('Dismiss notification','Descartar notificación')}>
              <span className="w-4 h-4 inline-flex">{Icon.close}</span>
            </button>
          </div>
        </div>
      ) : (
        <div role="status" className={'fixed top-5 right-5 z-[70] anim-toast rounded-xl shadow-qp-lg px-4 py-3 flex items-center gap-3 max-w-[360px] ' + (toast.kind === 'error' ? 'bg-surface border border-qp-red/30' : 'bg-text-1 text-bg')} style={{ position: 'absolute' }}>
          <span className={'w-6 h-6 rounded-full grid place-items-center flex-shrink-0 text-white ' + (toast.kind === 'error' ? 'bg-qp-red' : 'bg-qp-sage')}>
            <span className="w-3.5 h-3.5 inline-flex">{toast.kind === 'error' ? Icon.warning : Icon.check}</span>
          </span>
          <span className={'text-[13px] font-semibold leading-snug ' + (toast.kind === 'error' ? 'text-text-1' : 'text-bg')}>{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)} aria-label={L('Dismiss notification','Descartar notificación')}
            className={'ml-2 flex-shrink-0 transition-colors ' + (toast.kind === 'error' ? 'text-text-3 hover:text-text-1' : 'text-bg/60 hover:text-bg')}>
            <span className="w-4 h-4 inline-flex">{Icon.close}</span>
          </button>
        </div>
      ))}

      {showTweaksBtn && (
      <button onClick={() => setTwOpen(v => !v)} title="Cricket Account Lookup flows"
        className="absolute bottom-4 right-4 z-[65] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all">
        <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
      </button>
      )}
      {twOpen && (
        <div className="absolute bottom-[70px] right-4 z-[65] w-[300px] bg-surface border border-border-soft rounded-2xl shadow-qp-lg p-4 anim-in">
          <div className="flex items-center justify-between mb-3">
            <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">{L('Cricket Account Lookup flows','Flujos de Búsqueda de Cuenta Cricket')}</h5>
            <button onClick={() => setTwOpen(false)} className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded">
              <span className="w-4 h-4 inline-flex">{Icon.close}</span>
            </button>
          </div>
          {isAL && (
            <div className="border-t border-border-soft py-2.5 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-text-1">allowAddLine</div>
                <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('Matched-line flag. Off shows the “Can\'t add a new line.” warning and blocks 03 Verify.','Indicador de la línea. Apagado muestra la advertencia y bloquea 03 Verificar.')}</div>
              </div>
              <button type="button" role="switch" aria-checked={allowAddLine} aria-label="allowAddLine" onClick={() => setAllowAddLine(!allowAddLine)}
                className={'relative w-10 h-6 rounded-full flex-shrink-0 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red ' + (allowAddLine ? 'bg-qp-red' : 'bg-border-strong')}>
                <span className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-all ' + (allowAddLine ? 'left-[18px]' : 'left-0.5')}></span>
              </button>
            </div>
          )}
          <div className="border-t border-border-soft pt-2.5">
            <div className="text-[13px] font-semibold text-text-1">{L('eSIM resubmit test numbers','Números de prueba de reenvío de eSIM')}</div>
            <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('"New eSIM" and "Lookup Number" are separate actions, shared across Lookup, Add Line, Add-ons, and Change Plan — both enable once 10 digits are entered. New eSIM always fires a simulated resubmit call; entering 8888888880 simulates its failure toast, any other number simulates success. Lookup Number runs the match check and reveals the matched/not-found block; Begin verification only enables after a successful lookup.','"Nuevo eSIM" y "Buscar Número" son acciones separadas, compartidas en Búsqueda, Añadir Línea, Complementos y Cambiar Plan — ambas se habilitan al ingresar 10 dígitos. Nuevo eSIM siempre simula un reenvío; 8888888880 simula su error, cualquier otro número simula éxito. Buscar Número ejecuta la coincidencia y muestra el bloque de línea encontrada/no encontrada; "Iniciar verificación" solo se habilita tras una búsqueda exitosa.')}</div>
          </div>
        </div>
      )}
      {idFormsOpen && <CricketIdFormsDrawer lang={lang} onAgree={() => { setIdAck(true); setIdFormsOpen(false); }} onClose={() => setIdFormsOpen(false)} />}
    </div>
  );
}

function CricketIdFormsDrawer({ lang, onAgree, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  const items = [
    L('U.S. DL / Permanent DL','Licencia de Conducir de EE. UU. / Permanente'),
    L('Temporary or paper license not accepted','No se acepta licencia temporal o de papel'),
    L('U.S. Passport / U.S. Government ID','Pasaporte de EE. UU. / ID del Gobierno de EE. UU.'),
    L('U.S. Military ID','ID Militar de EE. UU.'),
    L('U.S. Military ID card','Tarjeta de ID Militar de EE. UU.'),
    L('U.S. VA card','Tarjeta VA de EE. UU.'),
    L('U.S. Municipal or City ID','ID Municipal o de Ciudad de EE. UU.'),
    L('State ID','ID Estatal'),
    L('Coast Guard Merchant Mariner','Marino Mercante de la Guardia Costera'),
    L('Alien Registration Receipt Card With photo (INS form I-151 or U-551)','Tarjeta de Registro de Extranjero con foto (formulario INS I-151 o U-551)'),
    L('Employment authorization With photo (INS form 1-6883)','Autorización de Empleo con foto (formulario INS 1-6883)'),
    L('Matricula Consular card issued after March','Tarjeta de Matrícula Consular emitida después de marzo'),
    L('Tribal ID Citizen 1-1971)','ID Tribal Ciudadano 1-1971)'),
    L('U.S. Resident ID card (INS I-179)','Tarjeta de ID de Residente de EE. UU. (INS I-179)'),
    L('Employment Authorization Document (Form 1-766)','Documento de Autorización de Empleo (Formulario 1-766)'),
    L('Certificate of Naturalization (INS Form N-550 or N-570)','Certificado de Naturalización (Formulario INS N-550 o N-570)'),
    L('Certificate Of U.S. Citizenship (INS Form N-560 or N-561)','Certificado de Ciudadanía de EE. UU. (Formulario INS N-560 o N-561)'),
    L('Foreign passport','Pasaporte extranjero'),
  ];
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div>
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0">{L('Acceptable Forms of I.D.','Formas Aceptables de Identificación')}</h3>
            <div className="text-[11px] text-text-3">{L('Primary I.D.','ID Primaria')}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="rounded-xl border border-border-soft divide-y divide-border-soft overflow-hidden">
            {items.map((t, i) => (
              <div key={i} className="flex items-start gap-2.5 px-3.5 py-2.5">
                <span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.check}</span>
                <span className="text-[12.5px] font-medium text-text-1 leading-snug">{t}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-surface-2 border border-border-soft p-3.5 text-[11.5px] text-text-2 leading-relaxed">
            <span className="font-bold text-text-1">{L('Note:','Nota:')}</span> {L('If a customer provides a temporary ID with no picture, request to see another type of primary identification or an additional item that matches the details on the account from the secondary ID. The secondary ID must match the first and last name of the temporary ID or non-photo primary ID and the account. The secondary ID can, but need not, include a picture or government-issued ID.','Si un cliente presenta una ID temporal sin foto, solicite otro tipo de identificación primaria o un elemento adicional que coincida con los datos de la cuenta de la ID secundaria. La ID secundaria debe coincidir con el nombre y apellido de la ID temporal o primaria sin foto y con la cuenta. La ID secundaria puede, pero no es necesario, incluir una foto o ser emitida por el gobierno.')}
          </div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Decline','Rechazar')}</BtnGhost>
          <BtnPrimary onClick={onAgree} className="flex-1 justify-center">{L('Agree','Aceptar')}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

Object.assign(window, { CricketAccountLookup });
