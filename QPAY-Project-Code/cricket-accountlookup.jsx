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
function CricketAccountLookup({ tr, lang, mode = 'lookup', onCancel, onChangeCarrier, onAdd }) {
  const isCP = mode === 'changePlan';
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'cricket');

  const [phone, setPhone] = React.useState('');
  const [stage, setStage] = React.useState('lookup'); // lookup|id|identity|name|pin|cpni|review|selectplan|confirm|disclaimer|fail
  const [idAck, setIdAck] = React.useState(false);
  const [cpniAck, setCpniAck] = React.useState(false);
  const [saleAck, setSaleAck] = React.useState(false);
  const [planAck, setPlanAck] = React.useState(false);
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
  const [toast, setToast] = React.useState(null);

  React.useEffect(() => { if (!toast) return; const t0 = setTimeout(() => setToast(null), 2800); return () => clearTimeout(t0); }, [toast]);

  const account = CRICKET_SERVICE_ACCOUNT;
  const planDetail = PLANS.cricket.find(p => p.name === account.plan.name) || account.plan;
  // Demo account-status guards (spec: S suspended, R reserved, cancelled, not-found)
  const blockKey = phone.length !== 10 ? null : phone === '1111111111' ? null : phone === '9999999999' ? 'suspended' : 'notfound';
  const found = phone.length === 10 && !blockKey;
  const notFound = !!blockKey;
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
    if (k === 'del') setPhone(p => p.slice(0, -1));
    else if (phone.length < 10) setPhone(p => p + k);
  };
  React.useEffect(() => {
    if (stage !== 'lookup') return;
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter' && found) { beginVerify(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, phone, found]);

  const beginVerify = () => {
    if (ckReadSession(phone)) { setSkippedSession(true); if (isCP) enterChangePlan(); else setStage('review'); }
    else { setSkippedSession(false); setStage('id'); }
  };
  const hardStop = (reason) => { setFail({ reason }); setStage('fail'); };
  const [pinFrom, setPinFrom] = React.useState('identity');
  const sendPin = (from) => { setPin(''); setPinResent(false); setPinError(false); setCooldown(30); setPinFrom(from || 'identity'); setStage('pin'); };
  const submitPin = () => {
    if (!/^\d{4}$/.test(pin)) return;
    if (pin === '0000') { setPinError(true); setToast({ kind: 'error', msg: L('Invalid PIN. Please verify with the customer and try again.','PIN inválido. Verifique con el cliente e intente de nuevo.') }); return; }
    setPinError(false); setStage('cpni');
  };
  const resendPin = () => {
    if (cooldown > 0) return;
    setPin(''); setPinResent(true); setPinError(false); setCooldown(30);
    if (resendTimer.current) clearTimeout(resendTimer.current);
    resendTimer.current = setTimeout(() => setPinResent(false), 2800);
  };
  const attest = (granted) => {
    // Attestation audit logged for BOTH grant and deny — either way the
    // agent proceeds to Review (deny just skips the session write).
    if (granted) ckWriteSession(phone);
    if (isCP) enterChangePlan(); else setStage('review');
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
  const steps = inAddons
    ? [
        { n: 1, label: L('CARRIER','OPERADOR') }, { n: 2, label: L('LOOKUP','BÚSQUEDA') }, { n: 3, label: L('VERIFY','VERIFICAR') },
        { n: 4, label: L('ADD-ONS','COMPLEMENTOS') }, { n: 5, label: L('CONFIRM','CONFIRMAR') }, { n: 6, label: L('PAY','PAGAR') },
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
  const stepMap = { lookup: 2, id: 3, identity: 3, name: 3, pin: 3, cpni: 3, review: 4, selectplan: 4, confirm: 5, disclaimer: 6, addons: 4, aoconfirm: 5, aopay: 6 };
  const step = stepMap[stage] || (fail ? 3 : 2);

  const backBtn = (to) => (<BtnGhost onClick={to}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>);

  return (
    <div>
      <FlowHead onBack={onCancel} title={isCP ? tr.planChangeTitle : L('Account Lookup','Buscar Cuenta')}
        sub={isCP ? tr.planChangeDesc : L('Look up a customer by mobile number','Busque un cliente por número móvil')}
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
                {['1','2','3','4','5','6','7','8','9','',0,'del'].map((k, i) => {
                  if (k === '') return <div key={i} />;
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
              </div>
            )}

            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              <BtnPrimary disabled={!found} onClick={beginVerify}>{L('Begin verification','Iniciar verificación')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ID PRESENTED */}
        {stage === 'id' && (
          <div className="anim-in">
            <StepHeading title={L('Present government ID','Presentar identificación oficial')} sub={L('Visually inspect a valid photo ID','Inspeccione visualmente una identificación válida con foto')} />
            <Disclosure body={L('For the protection of your identity and account, we need to visually inspect a valid government-issued photo ID. May I see your ID, please?','Para proteger su identidad y su cuenta, debemos inspeccionar visualmente una identificación oficial vigente con foto. ¿Me permite ver su identificación, por favor?')}
              acked={idAck} onAck={setIdAck} label={L('I have read this information to the customer.','He leído esta información al cliente.')} />
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <ALNeg onClick={() => hardStop(L('No government ID was presented.','No se presentó identificación oficial.'))}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No ID available','Sin ID disponible')}</ALNeg>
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
                <FieldLabel>{L('Customer presenting ID','Cliente que presenta ID')}</FieldLabel>
                <select value={authUser} onChange={e => setAuthUser(e.target.value)} style={{ colorScheme: 'light' }}
                  className="w-full max-w-[250px] h-11 px-3.5 rounded-xl bg-surface border border-border-soft text-[13px] font-semibold text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-qp-red/15 cursor-pointer">
                  <option value="">{account.firstName} {account.lastName} · {L('Account owner','Titular')}</option>
                  {authUsers.map(u => <option key={u} value={u}>{u} · {L('Authorized user','Usuario autorizado')}</option>)}
                </select>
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
              <FieldInput big mono autoFocus inputMode="numeric" placeholder="••••" value={pin} maxLength={4}
                onChange={e => { setPin(e.target.value.replace(/\D/g,'').slice(0,4)); setPinError(false); }}
                onKeyDown={e => { if (e.key === 'Enter' && pin.length === 4) submitPin(); }} />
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
            <StepHeading title={L('CPNI attestation','Atestación CPNI')} sub={L('Customer consent for this interaction','Consentimiento del cliente para esta interacción')} />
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

            <div className="flex items-center gap-2.5 mt-4">
              <BtnPrimary disabled={enrolled.autopay} onClick={() => setEnrollAsk('autopay')} className="!rounded-lg">
                {enrolled.autopay ? L('AutoPay enrollment sent ✓','Inscripción AutoPay enviada ✓') : L('AutoPay · Click to Enroll','AutoPay · Clic para Inscribir')}
              </BtnPrimary>
              <BtnPrimary disabled={enrolled.roaming} onClick={() => setEnrollAsk('roaming')} className="!rounded-lg">
                {enrolled.roaming ? L('Int\'l Roaming enrollment sent ✓','Inscripción Roaming enviada ✓') : L('Int\'l Roaming · Click to Enroll','Roaming Int\'l · Clic para Inscribir')}
              </BtnPrimary>
            </div>

            <Disclosure className="mt-5"
              body={L('All sales are final. No cancellation or refunds will be accepted after the payment is processed.','Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.')}
              acked={saleAck} onAck={setSaleAck} terms onTerms={() => setTcOpen(true)}
              label={L('I have read this disclosure to the customer.','He leído este aviso al cliente.')} />

            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <ALNeg onClick={enterAddons}><span className="w-4 h-4 inline-flex">{Icon.plus}</span>{L('Manage add-ons','Administrar complementos')}</ALNeg>
              <ALNeg onClick={enterChangePlan}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>{L('Change plan','Cambiar plan')}</ALNeg>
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
                        {cur && <span className="absolute -top-2.5 left-4 z-10 px-2 h-5 inline-flex items-center rounded-full bg-qp-sage text-white text-[10px] font-bold uppercase tracking-[0.06em]">{L('Current plan','Plan actual')}<span className="sr-only"> — {L('not selectable','no seleccionable')}</span></span>}
                        <div className={cur ? 'h-full opacity-75' : 'h-full'}>
                          <window.PlanCardDetailed plan={p} selected={sel} current={cur}
                            onSelect={cur ? undefined : () => setSelectedPlan(p)} onDetails={setDetailsPlan} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 items-center">
                  <div>
                    <div id="ck-eff-label" className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{L('Effective date','Fecha efectiva')}</div>
                    <div role="radiogroup" aria-labelledby="ck-eff-label" aria-describedby="ck-eff-warn" className="inline-flex bg-surface border border-border-soft rounded-full p-0.5">
                      {[['NEXT BILL', L('Next Billing','Próxima factura')], ['TODAY', L('Immediately','Inmediatamente')]].map(([v, l]) => (
                        <button key={v} type="button" role="radio" aria-checked={effDate === v} onClick={() => setEffDate(v)}
                          className={'h-9 px-4 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap ' + (effDate === v ? 'bg-qp-red text-white shadow-qp-sm' : 'text-text-2 hover:text-text-1')}>{l}</button>
                      ))}
                    </div>
                  </div>
                  <div id="ck-eff-warn" className="flex items-start gap-2 text-[12.5px] font-semibold text-text-1 leading-snug">
                    <span className="w-4 h-4 inline-flex text-[#8A6A00] flex-shrink-0 mt-px">{Icon.warning}</span>
                    <span style={{ textWrap: 'pretty' }}>{L('*Be Aware - All remaining balance and/or days remaining on current plan will be lost.','*Atención - Todo el saldo restante y/o los días restantes del plan actual se perderán.')}</span>
                  </div>
                  {selectedPlan && (
                    <div aria-live="polite" className="col-span-2 pt-3 border-t border-border-soft flex items-center gap-6 text-[12px] text-text-2">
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
            <div className="relative">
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
            <div aria-live="polite" className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={`${selectedPlan.name} — ${L('change plan','cambio de plan')}`} value={money(selectedPlan.price)} />
              {ps && ps.todaysDiscount > 0 && <SPRow label={L('Today\u2019s discount','Descuento de hoy')} value={'−' + money(ps.todaysDiscount)} />}
              {ps && ps.nextMonthDiscount > 0 && <SPRow label={L('Next month discount','Descuento del próximo mes')} value={'−' + money(ps.nextMonthDiscount)} />}
              <div className="pt-2.5 mt-1 border-t border-border-soft space-y-1.5">
                <SPRow label={L('Due today','A pagar hoy')} value={ps ? money(ps.costToday) : '—'} big />
                <SPRow label={L('Starting next bill','A partir de la próxima factura')} value={ps ? money(ps.costNextMonth) : '—'} />
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('confirm'))}
              <div className="flex-1" />
              <ALNeg onClick={keepCurrentPlan}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current plan','No, mantener plan actual')}</ALNeg>
              <BtnPrimary disabled={!canAddChange} onClick={addChangePlan}>{L('Add change to cart','Agregar cambio al carrito')}{ps ? ' · ' + money(ps.costToday) : ''}</BtnPrimary>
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
            <div className="relative">
              <Disclosure body={L('All sales are final. No cancellation or refunds will be accepted after processing of payment.','Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.')}
                acked={aoAck} onAck={setAoAck} label={L('I have read the message below to the customer.','He leído el mensaje a continuación al cliente.')} />
              <button type="button" onClick={() => setAoTermsOpen(true)}
                className="absolute right-4 bottom-0 h-[52px] flex items-center text-[12px] font-semibold text-qp-red hover:underline whitespace-nowrap">{L('Review Terms & Conditions ›','Revisar Términos y Condiciones ›')}</button>
            </div>
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-border-soft bg-surface-2 p-3.5">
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

      {tcOpen && <CricketTermsDialog lang={lang} onAgree={() => { setSaleAck(true); setTcOpen(false); }} onClose={() => setTcOpen(false)} />}

      {cpTermsOpen && <CricketChangePlanTermsDialog lang={lang} onAgree={() => { setPlanAck(true); setCpTermsOpen(false); }} onClose={() => setCpTermsOpen(false)} />}

      {aoTermsOpen && <CricketChangePlanTermsDialog lang={lang}
        intro={L('Cricket add-on services are subject to the Cricket Wireless Customer Service Agreement, including rate plan terms, network management practices, and dispute resolution by arbitration.','Los complementos de Cricket están sujetos al Acuerdo de Servicio al Cliente de Cricket Wireless, incluidos los términos del plan, las prácticas de gestión de red y la resolución de disputas por arbitraje.')}
        onAgree={() => { setAoAck(true); setAoTermsOpen(false); }} onClose={() => setAoTermsOpen(false)} />}

      {aoDetails && <AddonDetailsDrawer addon={aoDetails} lang={lang} onClose={() => setAoDetails(null)} />}

      {aoDialog && (
        <div className="absolute inset-0 z-50 grid place-items-center anim-in">
          <div className="absolute inset-0 bg-black/40" />
          <div role="alertdialog" aria-modal="true" aria-labelledby="ck-ao-req" className="relative w-[480px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
            <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
              <span className="w-8 h-8 rounded-lg grid place-items-center text-[#8A6A00] flex-shrink-0 bg-qp-yellow/20"><span className="w-[18px] h-[18px] inline-flex">{Icon.warning}</span></span>
              <h3 id="ck-ao-req" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{L('Your Selection Requires Changes','Su selección requiere cambios')}</h3>
            </div>
            <div className="px-6 py-5 space-y-3">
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
            <div className="px-6 pb-5 flex justify-end gap-2.5">
              <BtnGhost onClick={aoDialogCancel}>{L('Cancel','Cancelar')}</BtnGhost>
              <BtnPrimary autoFocus onClick={aoDialogContinue}>{L('Continue','Continuar')}</BtnPrimary>
            </div>
          </div>
        </div>
      )}

      {rateNoticeOpen && (
        <div className="absolute inset-0 z-50 grid place-items-center anim-in">
          <div className="absolute inset-0 bg-black/40" />
          <div role="dialog" aria-modal="true" aria-labelledby="ck-rate-notice" className="relative w-[460px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
            <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
              <span className="w-8 h-8 rounded-lg grid place-items-center text-[#8A6A00] flex-shrink-0 bg-qp-yellow/20"><span className="w-[18px] h-[18px] inline-flex">{Icon.warning}</span></span>
              <h3 id="ck-rate-notice" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{L('Rate plan change notice','Aviso de cambio de plan')}</h3>
            </div>
            <div className="px-6 py-5">
              <p className="text-[13px] text-text-2 leading-relaxed m-0" style={{ textWrap: 'pretty' }}>{L('Cricket rate plans and pricing have changed. Review the current rate, terms, and any promotional pricing with the customer before selecting a new plan.','Los planes y precios de Cricket han cambiado. Revise con el cliente la tarifa actual, los términos y cualquier precio promocional antes de seleccionar un nuevo plan.')}</p>
            </div>
            <div className="px-6 pb-5 flex justify-end">
              <BtnPrimary onClick={() => setRateNoticeOpen(false)}>{L('Ok','Aceptar')}</BtnPrimary>
            </div>
          </div>
        </div>
      )}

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

      {consentDenied && (
        <div className="absolute inset-0 z-50 grid place-items-center anim-in">
          <div className="absolute inset-0 bg-black/40" />
          <div role="dialog" aria-modal="true" className="relative w-[460px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
            <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
              <span className="w-8 h-8 rounded-lg grid place-items-center text-qp-orange flex-shrink-0 bg-qp-orange/10">
                <span className="w-[18px] h-[18px] inline-flex">{ALStop}</span>
              </span>
              <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{L('Customer consent denied','Consentimiento del cliente denegado')}</h3>
            </div>
            <div className="px-6 py-5">
              <p className="text-[13px] text-text-2 leading-relaxed m-0" style={{ textWrap: 'pretty' }}>{L('Since consent was denied, you should not use information about this customer’s wireless services to market third-party products or services to them.','Dado que se denegó el consentimiento, no debe usar la información sobre los servicios inalámbricos de este cliente para promocionarle productos o servicios de terceros.')}</p>
            </div>
            <div className="px-6 pb-5 flex justify-end">
              <BtnPrimary onClick={() => { setConsentDenied(false); attest(false); }}>{L('Ok','Aceptar')}</BtnPrimary>
            </div>
          </div>
        </div>
      )}

      {toast && (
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
      )}
    </div>
  );
}

Object.assign(window, { CricketAccountLookup });
