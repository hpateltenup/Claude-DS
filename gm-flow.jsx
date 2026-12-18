// GenMobile — Account Lookup hub (A) + Change Plan / Service Payment (B), SIM Swap (C),
// Number Change (D), Add-ons (E). Every service is a QPAY POS stepper that ends in Add to Cart.
// Built on the Cricket/ATT shells: FlowHead + FlowCard + keypad phone step + sage matched card +
// Disclosure + FlowFooter. Black cog Flows panel = Cricket Activation / Ultra Quick Pay control.

function GMDetailRow({ label, children, mono }) {
  return (
    <div className="py-2 border-b border-border-soft last:border-0">
      <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-text-3 mb-0.5">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}

const GM_SVC = {
  A: { steps: ['CARRIER', 'PHONE', 'VERIFY', 'REVIEW'], first: 'hub' },
  B: { steps: ['CARRIER', 'PHONE', 'VERIFY', 'CHANGE', 'CONFIRM', 'REVIEW'], first: 'plan' },
  C: { steps: ['CARRIER', 'PHONE', 'VERIFY', 'NEW SIM', 'REVIEW'], first: 'sim' },
  D: { steps: ['CARRIER', 'PHONE', 'VERIFY', 'DETAILS', 'CONFIRM'], first: 'mdn' },
  E: { steps: ['CARRIER', 'PHONE', 'VERIFY', 'ADD-ON', 'REVIEW'], first: 'addon' },
};
const GM_SVC_FROM_TILE = { accountLookup: 'A', plan: 'B', simSwap: 'C', numberChange: 'D', addons: 'E' };

function GenMobileFlow({ tr, service = 'accountLookup', showTweaksBtn, onCancel, onChangeCarrier, onAdd, onAddStay }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const carrierObj = CARRIERS.find(c => c.id === 'genmobile');

  // Home-card entry (Change Plan / SIM Swap / …) always starts a fresh lookup: 02 Phone → 03 Verify → service steps.
  const homeEntry = (GM_SVC_FROM_TILE[service] || 'A') !== 'A';
  const [tw, setTwState] = React.useState(() => {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('gm-flows-v2') || '{}'); } catch {}
    const t = { ...GM_TWEAK_DEFAULTS }; Object.keys(t).forEach(k => { if (k in saved) t[k] = saved[k]; });
    return { ...t, terms: false, ...(homeEntry ? { launch: 'standalone', pinState: 'notVerified' } : {}) };
  });
  const setTw = (k, v) => setTwState(s => ({ ...s, [k]: v }));
  React.useEffect(() => { localStorage.setItem('gm-flows-v2', JSON.stringify(tw)); }, [tw]);
  const [twOpen, setTwOpen] = React.useState(false);

  const initSvc = GM_SVC_FROM_TILE[service] || 'A';
  const preHub = initSvc !== 'A' && tw.launch === 'hub';
  const [svc, setSvc] = React.useState(initSvc);
  const [bEntry, setBEntry] = React.useState('change');
  const [fromHub, setFromHub] = React.useState(false); // home-card entry: Back walks the stepper (Cricket pattern); only hub tiles return to the hub
  const [stage, setStage] = React.useState(preHub ? GM_SVC[initSvc].first : 'phone');
  const [phone, setPhone] = React.useState(preHub ? GM_CUSTOMER.phoneNumber : '');
  const [valInit, setValInit] = React.useState(false);
  const [lookedUp, setLookedUp] = React.useState(preHub);
  const [notFound, setNotFound] = React.useState(false);
  const [backFlag, setBackFlag] = React.useState(false);
  const [phoneOverride, setPhoneOverride] = React.useState(null);
  const [simOverride, setSimOverride] = React.useState(null);
  const [pending, setPending] = React.useState(false);
  // B
  const [selCode, setSelCode] = React.useState(null);
  const [selErr, setSelErr] = React.useState(false);
  const [details, setDetails] = React.useState(null);
  const [planPin, setPlanPin] = React.useState(false);
  const [cpniDlg, setCpniDlg] = React.useState(false);
  // C
  const [sPin, setSPin] = React.useState(''); const [sSim, setSSim] = React.useState('');
  const [sTouch, setSTouch] = React.useState({}); const [simBanner, setSimBanner] = React.useState(false);
  // D
  const [dPin, setDPin] = React.useState(''); const [dZip, setDZip] = React.useState('');
  const [dTouch, setDTouch] = React.useState({}); const [mdnBanner, setMdnBanner] = React.useState(false);
  const [cDone, setCDone] = React.useState(false); // C-05: SIM Swap sent directly (no cart) — result screen like Number Change
  const [dDone, setDDone] = React.useState(false); // D-05: Number Change sent directly (no cart) — success screen like Simple Mobile Number Change
  // E
  const [addonId, setAddonId] = React.useState(null);
  const [acctMenuOpen, setAcctMenuOpen] = React.useState(false);

  const [toasts, setToasts] = React.useState([]);
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const toast = (severity, summary) => {
    const id = Date.now() + Math.random();
    setToasts(a => [...a, { id, severity, summary }]);
    timers.current.push(setTimeout(() => setToasts(a => a.filter(t => t.id !== id)), 6000));
  };

  // ── Derived mocks ──
  const cust = { ...GM_CUSTOMER, carrier: tw.network, carrierProductCode: tw.currentPlan, phoneNumber: phoneOverride || GM_CUSTOMER.phoneNumber, sim: simOverride || GM_CUSTOMER.sim };
  const suffix = gmSuffix(cust.carrier);
  const allProducts = tw.products === 'error' ? [] : (tw.hasAddons ? GM_PRODUCTS : GM_PRODUCTS.filter(p => !p.isAddon));
  const plans = allProducts.filter(p => !p.isAddon);
  const hasAddons = allProducts.length > plans.length; // HAS_ADDONS
  const addons = tw.products === 'error' || tw.addonList === 'empty' ? [] : GM_PRODUCTS.filter(p => p.isAddon);
  const currentPlan = plans.find(p => p.carrierProductCode === cust.carrierProductCode) || null;
  const balance = tw.balance === 'success' ? GM_BALANCE : null;
  const portStatus = tw.port === 'present' && GM_PORT.responseDescription ? GM_PORT.responseDescription.split('-').pop() : null;
  const validPin = tw.pinState === 'verified';
  const cpniAccepted = validPin || backFlag;

  const N = tw.payAhead;
  const discounts = tw.discounts === 'present' ? GM_DISCOUNTS : []; // [] = API failed
  const priceFor = (p, n = N) => gmMultiMonth(p, n, discounts).amount;
  const selPlan = plans.find(p => p.carrierProductCode === selCode) || null;
  const selectedPlan = selPlan ? { ...selPlan, ...gmMultiMonth(selPlan, N, discounts), additionalMonths: N } : null;
  const gmBreakdown = () => {
    const months = N + 1, full = selPlan.amount * months, save = Math.max(0, full - selectedPlan.amount);
    const row = 'flex justify-between items-center gap-4';
    return (
      <div aria-live="polite" className="space-y-1.5 text-[12px] text-text-2">
        {N > 0 && <div className={row}><span>{gmMoney(selPlan.amount)} × {months} months</span><span className="font-mono tabular-nums">{gmMoney(full)}</span></div>}
        {save > 0 && <div className={row + ' text-qp-sage font-semibold'}><span>Multi-month discount</span><span className="font-mono tabular-nums">−{gmMoney(save)}</span></div>}
        <div className={row + ' text-[13px] font-bold text-text-1'}><span>Due today{N > 0 && <span className="font-normal text-text-3 ml-1">({months} months)</span>}</span><span className="font-mono tabular-nums">{gmMoney(selectedPlan.amount)}</span></div>
        <div className={row}><span>Starting next bill</span><span className="font-mono tabular-nums">{gmMoney(selPlan.amount)}</span></div>
      </div>
    );
  };
  const changePlan = !!currentPlan && !!selPlan && selPlan.carrierProductCode !== currentPlan.carrierProductCode;
  const isCurrentPlanActive = changePlan && !GM_INACTIVE_CODES.includes(cust.carrierProductCode);
  const isImm = isCurrentPlanActive && tw.effDate === 'immediate';
  const confirmBtnDisabled = isImm && !planPin;
  const planIsOverride = isImm; // reset when the same plan / Next Billing is chosen (intended)
  const selAddon = addons.find(a => a.id === addonId) || null;

  // ── Tweak ↔ flow sync ──
  const skip = React.useRef({ launch: true, plan: true, eff: true, pin: true, cust: true, mdn: true });
  const once = (k) => { if (skip.current[k]) { skip.current[k] = false; return true; } return false; };

  const resetSvcState = () => {
    setSelErr(false); setDetails(null); setPlanPin(false); setCpniDlg(false);
    setSPin(''); setSSim(''); setSTouch({}); setSimBanner(false);
    setDPin(''); setDZip(''); setDTouch({}); setMdnBanner(false);
    setAddonId(null); setPending(false);
  };
  const enterStage = (s, st) => {
    if (st === 'plan') setSelCode(tw.planChoice === 'different' ? (plans.find(p => p.carrierProductCode !== cust.carrierProductCode) || {}).carrierProductCode || null : (currentPlan ? currentPlan.carrierProductCode : null));
    if (st === 'review' || st === 'addonReview') setTw('terms', false);
    setStage(st);
  };
  const afterLookupStage = (s) => s === 'A' ? (cpniAccepted ? 'hub' : 'cpni') : (validPin ? GM_SVC[s].first : 'cpni');

  React.useEffect(() => {
    if (once('launch') || svc === 'A') return;
    resetSvcState(); setBackFlag(false); setNotFound(false);
    if (tw.launch === 'hub') {
      setPhone(cust.phoneNumber); setLookedUp(true); setFromHub(true);
      if (!validPin) setTw('pinState', 'verified');
      enterStage(svc, GM_SVC[svc].first);
    } else { setFromHub(false); setLookedUp(false); setPhone(''); setValInit(false); setStage('phone'); }
  }, [tw.launch]);

  React.useEffect(() => {
    if (once('plan')) return;
    if (!plans.length) return;
    setSelCode(tw.planChoice === 'different' ? (plans.find(p => p.carrierProductCode !== cust.carrierProductCode) || {}).carrierProductCode : (currentPlan ? currentPlan.carrierProductCode : null));
  }, [tw.planChoice, tw.currentPlan]);

  React.useEffect(() => {
    if (once('eff')) return;
    if (tw.effDate === 'next') { setPlanPin(false); setCpniDlg(false); }
    else if (stage === 'change' && isCurrentPlanActive && !planPin) setCpniDlg(true);
  }, [tw.effDate]);

  React.useEffect(() => {
    if (once('pin')) return;
    if (tw.pinState === 'expired' && svc === 'A' && stage === 'hub' && !backFlag) setStage('cpni');
    if (tw.pinState === 'verified' && stage === 'cpni') { if (svc === 'A') setStage('hub'); else enterStage(svc, GM_SVC[svc].first); }
  }, [tw.pinState]);

  React.useEffect(() => {
    if (once('cust')) return;
    if (tw.customer === 'notfound' && lookedUp) { setLookedUp(false); setStage('phone'); if (svc === 'E') toast('danger', GM_T.unableFind); else setNotFound(true); }
    if (tw.customer === 'found') setNotFound(false);
  }, [tw.customer]);

  React.useEffect(() => {
    if (once('mdn')) return;
    if (tw.mdnConfirm === 'confirm' && svc === 'D') {
      if (!(dPin === GM_DEMO.pin)) setDPin(GM_DEMO.pin);
      if (dZip.length !== 5) setDZip(GM_DEMO.zip);
      setMdnBanner(false);
    }
  }, [tw.mdnConfirm]);


  // ── 02 Phone (F1) ──
  const enableSearchCustomer = phone.length === 10;
  const phoneErr = !valInit ? null : phone.length === 0 ? GM_T.numberRequired : phone.length !== 10 ? GM_T.numberInvalid : null;
  const press = (k) => {
    setNotFound(false);
    if (k === 'clr') { setPhone(''); setValInit(false); return; }
    if (k === 'del') { setPhone(p => p.slice(0, -1)); return; }
    setPhone(p => { if (p.length >= 10) return p; const n = p + k; if (n.length === 10) setValInit(true); return n; });
  };
  const submitLookup = () => {
    if (!enableSearchCustomer) return;
    const found = tw.customer === 'found' && phone === cust.phoneNumber;
    if (!found) { if (svc === 'E') toast('danger', GM_T.unableFind); else setNotFound(true); return; }
    setLookedUp(true); setNotFound(false);
    if (tw.balance === 'error') toast('danger', GM_T.balanceErr + ' — mock detail ⚠');
    if (tw.products === 'error') toast('danger', GM_T.productsErr + ' — mock detail ⚠');
    enterStage(svc, afterLookupStage(svc));
  };
  React.useEffect(() => {
    if (stage !== 'phone' || details || cpniDlg) return;
    const onKey = (e) => {
      const tgt = e.target;
      if (tgt.closest && tgt.closest('input,select,textarea,[role="dialog"]')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter' && tgt.tagName !== 'BUTTON') { e.preventDefault(); submitLookup(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, phone, tw, details, cpniDlg]);

  // ── Navigation ──
  const launch = (s, entry) => {
    resetSvcState(); setSvc(s); setFromHub(true); setBackFlag(false);
    if (s === 'B') setBEntry(entry || 'change');
    if (tw.launch !== 'hub') { skip.current.launch = true; setTw('launch', 'hub'); }
    if (s === 'D' && tw.mdnConfirm !== 'details') { skip.current.mdn = true; setTw('mdnConfirm', 'details'); }
    enterStage(s, GM_SVC[s].first);
  };
  const cancelToHub = () => {
    resetSvcState(); setSvc('A');
    if (tw.backToLookUp) { setBackFlag(true); setStage('hub'); } else setStage(validPin ? 'hub' : 'cpni');
  };
  const backFromFirst = () => { if (fromHub) cancelToHub(); else setStage('cpni'); };
  const sendLink = () => toast(tw.sendLink === 'success' ? 'success' : 'danger', tw.sendLink === 'success' ? GM_T.sendOk : GM_T.sendErr);
  const onCpniValid = () => { skip.current.pin = true; setTw('pinState', 'verified'); if (svc === 'A') setStage('hub'); else enterStage(svc, GM_SVC[svc].first); };

  // ── Cart hand-off (E13) — same line shape as the ATT / Cricket / Ultra service lines ──
  const buildLine = (desc, unitPrice, fullUrl, body, icon) => {
    const invoiceItem = {
      SKUCode: 'spifd-transaction', InvoiceItemDesc: desc, Quantity: 1, UnitPrice: unitPrice, CarrierSKUTypeID: 3,
      Extensions: [{ InvoiceItemExtensionMasterID: 4, value: 'GenMobile' }, { InvoiceItemExtensionMasterID: 6, value: JSON.stringify({ fullUrl, body }) }],
    };
    return { title: desc, sub: `${gmFmtPhone(cust.phoneNumber)} · ${gmMoney(unitPrice)}`, price: unitPrice, icon,
      meta: { carrier: carrierObj, servicePayment: true, cartPayload: { items: [invoiceItem], suppressOpenCart: true } } };
  };

  const sendB = () => {
    if (!tw.terms || !selectedPlan) return;
    const body = { paymentType: 0, amount: selectedPlan.amount, rtrProductCode: selPlan.productCode, customerId: cust.customerID.toString(), carrierProductCode: selPlan.carrierProductCode,
      currentPlanCode: cust.carrierProductCode, phoneNumber: cust.phoneNumber, enrollmentId: cust.enrollmentId, overrideExistingPlan: planIsOverride, carrier: cust.carrier, additionalMonths: selectedPlan.additionalMonths };
    onAdd(buildLine(`GenMobile Service Payment - ${selectedPlan.name}`, selectedPlan.amount, `${GM_BASE}/payment/rtr`, body, Icon.refill));
  };
  const sendE = () => {
    if (!tw.terms || !selAddon) return;
    const body = { paymentType: 0, amount: selAddon.amount, rtrProductCode: selAddon.productCode, customerId: cust.customerID.toString(), carrierProductCode: selAddon.carrierProductCode,
      currentPlanCode: cust.carrierProductCode, phoneNumber: cust.phoneNumber, enrollmentId: cust.enrollmentId, carrier: cust.carrier };
    onAdd(buildLine(`GenMobile Addon - ${selAddon.name}`, selAddon.amount, `${GM_BASE}/payment/rtr`, body, Icon.puzzle));
  };
  const sendC = () => {
    if (tw.simResult === 'errNoDetail') { setSimBanner(true); setStage('sim'); return; }
    if (tw.simResult === 'errDetail') { toast('danger', 'Mock error detail returned by GenMobile ⚠'); return; }
    const body = { customerId: cust.customerID.toString(), phoneNumber: cust.phoneNumber, oldSim: cust.sim, newSim: sSim, carrier: cust.carrier, branchCode: GM_BRANCH_CODE };
    try { console.info('[API] POST ' + GM_BASE + '/customer/sim-swap', body); } catch (e) {}
    setCDone(true); // no cart line — the final screen shows the result
  };
  const sendD = () => {
    if (tw.mdnResult === 'error') { setMdnBanner(true); toast('danger', 'Mock error detail returned by GenMobile ⚠'); skip.current.mdn = true; setTw('mdnConfirm', 'details'); return; }
    const body = { customerId: cust.customerID.toString(), esn: cust.sim, oldMdn: cust.phoneNumber, carrier: cust.carrier, zipCode: dZip };
    try { console.info('[API] POST ' + GM_BASE + '/customer/mdn-swap', body); } catch (e) {}
    setMdnBanner(false); setDDone(true); // no cart line — the final screen shows the result (same UI as Simple Mobile Number Change)
  };

  // ── C / D validation (V8–V15) ──
  const swapPinErr = (pin, strict) => !pin ? GM_T.pinRequired : !(pin.length === 4 || pin.length === 6) ? GM_T.swapPinLen
    : (strict ? pin.toString() !== cust.secretInformation.accountPassword.toString() : pin != cust.secretInformation.accountPassword) ? GM_T.swapPinBad : null; // eslint-disable-line eqeqeq
  const cPinErr = swapPinErr(sPin, false);
  const cSimErr = !sSim ? GM_T.simRequired : (sSim.length < 19 || sSim.length > 20) ? GM_T.simLen : null;
  const cValid = !cPinErr && !cSimErr;
  const dPinErr = swapPinErr(dPin, true);
  const dZipErr = !dZip ? GM_T.zipRequired : dZip.length !== 5 ? GM_T.zipLen : null;
  const dValid = !dPinErr && !dZipErr;
  const formSubmitConfirmation = svc === 'D' && tw.mdnConfirm === 'confirm';
  React.useEffect(() => { if (!formSubmitConfirmation) setDDone(false); }, [formSubmitConfirmation, svc]);
  React.useEffect(() => { if (stage !== 'simReview') setCDone(false); }, [stage, svc]);

  // ── Step indicator ──
  const stepNo = { phone: 2, cpni: 3, hub: 4, plan: 4, change: 5, review: 6, sim: 4, simReview: 5, mdn: formSubmitConfirmation ? 5 : 4, addon: 4, addonReview: 5 }[stage] || 2;
  const steps = GM_SVC[svc].steps.map((label, i) => ({ n: i + 1, label }));
  // Header stays constant for the whole flow (step-02 title/desc); per-step labels live in-card.
  const isLookup = svc === 'A' || fromHub;
  const isCP = !isLookup && svc === 'B' && bEntry !== 'payment';
  const title = isLookup ? tr.accountLookupTitle : isCP ? tr.planChangeTitle : svc === 'B' ? 'Make Payment' : svc === 'C' ? 'SIM Swap' : svc === 'D' ? 'Number Change' : 'Add-ons';
  const sub = isLookup ? tr.accountLookupDesc : isCP ? tr.planChangeDesc : { B: 'Pay the GenMobile line balance', C: 'Move the line to a new SIM', D: 'Give the line a new phone number', E: 'Add a feature to the line' }[svc];

  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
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
  const summaryCard = (saleType, name, amount, emptyText) => (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4" aria-live="polite">
      {!name ? <div className="text-[13px] text-text-2 py-4 text-center">{emptyText}</div> : (
        <div className="space-y-1.5">
          <SPRow label="Sale Type" value={saleType} />
          <div className="flex justify-between items-start gap-4 text-[12px] text-text-2"><span className="min-w-0">{name}</span><span className="font-mono tabular-nums">{gmMoney(amount)}</span></div>
          <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label="TOTAL" value={gmMoney(amount)} big /></div>
        </div>
      )}
    </div>
  );
  const banner = tw.bannerFlag && (
    <div className="mt-4">
      <div className="flex items-center gap-2 mb-1.5"><span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Promo banner</span><GMFlag name="dynamicSmallBannerIsEnabled" /></div>
      <div style={{ height: 96 }}>{React.createElement('image-slot', { id: 'gm-small-banner', shape: 'rounded', radius: '12', placeholder: 'Small banner (E12 get-small-banners)', style: { width: '100%', height: '100%' } })}</div>
    </div>
  );
  const emptyState = (titleTxt) => (
    <div role="status">
      {React.createElement(DS.VEmptyState, {
        icon: <span className="w-12 h-12 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.box}</span>,
        title: titleTxt,
        action: <BtnPrimary onClick={cancelToHub}>Cancel</BtnPrimary>,
      })}
    </div>
  );

  return (
    <GMAnnotCtx.Provider value={!!showTweaksBtn && tw.showAnnot !== false}>
      <div>
        <FlowHead onBack={onCancel} title={title} sub={sub} step={stepNo} steps={steps} carrierId="genmobile" onChangeCarrier={onChangeCarrier} tr={tr} />
        <FlowCard>
          {/* 02 PHONE — F1 */}
          {stage === 'phone' && (
            <div className="anim-in">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-8 items-start">
                <div className="flex flex-col gap-3 min-w-0">
                  <div>
                    <PhoneEntryField label={GM_T.wireless} display={gmFmtPhone(phone)} empty={!phone.length} active cursor={phone.length < 10} onClick={() => {}} />
                    <div aria-live="polite">{phoneErr && <div className={errCls}>{phoneErr}</div>}</div>
                  </div>
                  <div className="flex items-center gap-2"><GMFlag name="enableSearchCustomer" /><GMFlag name="validationInitialized" /></div>
                  <div aria-live="polite">
                    {(notFound || (phone.length === 10 && !(tw.customer === 'found' && phone === cust.phoneNumber))) && (
                      <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                        <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                        <div><div className="text-[13px] font-bold text-text-1">Account Not Found</div><p className="text-[12px] text-text-2 m-0 mt-0.5">{GM_T.unableFind}</p></div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 w-[260px]" aria-label="Keypad" role="group">
                  {['1','2','3','4','5','6','7','8','9','clr','0','del'].map((k, i) => {
                    if (k === 'clr') return <KeypadClearKey key={i} onClick={() => press('clr')} disabled={!phone} />;
                    if (k === 'del') return (
                      <button key={i} type="button" onClick={() => press('del')} aria-label="Delete digit"
                        className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">
                        <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
                      </button>
                    );
                    return <button key={i} type="button" onClick={() => press(k)} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">{k}</button>;
                  })}
                </div>
              </div>

              {phone.length === 10 && tw.customer === 'found' && phone === cust.phoneNumber && (
                <div className="mt-6 anim-in">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched Line</div>
                  <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                    <div className="flex items-center gap-6">
                      <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Number</div>
                        <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{gmFmtPhone(phone)}</div>
                      </div>
                      <GMField label="Status" className="flex-1"><span className="text-qp-sage font-semibold">● Active</span></GMField>
                      <GMField label="Account details" className="flex-1"><span className="inline-flex items-center gap-1.5 text-text-3"><span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>Hidden until verified</span></GMField>
                    </div>
                  </div>
                </div>
              )}

              <FlowFooter>
                {backBtn(onChangeCarrier)}
                <div className="flex-1" />
                <BtnPrimary disabled={!enableSearchCustomer} onClick={submitLookup}>{GM_T.submit}</BtnPrimary>
              </FlowFooter>
            </div>
          )}

          {/* 03 CPNI PIN — F2 */}
          {stage === 'cpni' && (
            <div className="anim-in">
              <StepHeading title="CPNI PIN" sub={<span className="inline-flex items-center gap-2">Account PIN for {gmFmtPhone(cust.phoneNumber)} <GMFlag name="validPin" /></span>} />
              {tw.pinState === 'expired' && (
                <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-qp-orange" role="status"><span className="w-4 h-4 inline-flex">{Icon.history}</span>CPNI session expired after 15 minutes — enter the PIN again.</div>
              )}
              <GMCpniForm key={svc + tw.pinState} expected={cust.secretInformation.accountPassword} onValid={onCpniValid} onSendLink={sendLink} backBtn={backBtn(() => setStage('phone'))} />
            </div>
          )}

          {/* 04 ACCOUNT HUB — A-04 */}
          {stage === 'hub' && svc === 'A' && (
            <div className="anim-in">
              <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold" role="status">
                <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
                {validPin ? 'CPNI PIN verified · expires in 15 min' : 'CPNI skipped — returned with backToLookUp'}
                <GMFlag name={validPin ? 'validPin' : 'backToLookUp'} />
              </div>
              {pending && (
                <div className="mt-4" role="status">
                  {React.createElement(DS.VMessage, { severity: 'warn' }, 'Pending Orders — the number change was sent without a new number (newMdn empty). Track it in Pending Orders.')}
                </div>
              )}

              <div className="rounded-xl border p-5 mt-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                <div className="flex items-center gap-5">
                  <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Matched Line</div>
                    <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap uppercase">{cust.firstName} {cust.lastName}</div>
                  </div>
                  <div className="min-w-0 flex-1"><div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">Number</div><div className="text-[13px] font-semibold text-text-1 truncate font-mono tabular-nums">{gmFmtPhone(cust.phoneNumber)}</div></div>
                  {portStatus
                    ? <div className="min-w-0 flex-1"><div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap inline-flex items-center gap-1.5">Port Status <GMFlag name="portStatus" /></div><div className="text-[13px] font-semibold text-text-1 truncate">{portStatus}</div></div>
                    : <div className="min-w-0 flex-1"><div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">Status</div><div className="text-[13px] font-semibold text-text-1 truncate"><span className="text-qp-sage font-semibold">● Active</span></div></div>}
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">Amount Due</div>
                    <div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums">{currentPlan ? gmMoney(currentPlan.amount) : 'N/A'}</div>
                    {gmDate(cust.planExpiracionDate) && <div className="text-[11px] text-text-2 mt-0.5 whitespace-nowrap">Expires {gmDate(cust.planExpiracionDate)}</div>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-5 items-stretch">
                {sectionCard(Icon.phone, 'Account Information', (
                  <div>
                    <GMDetailRow label="SIM Number" mono>{cust.sim}</GMDetailRow>
                    <GMDetailRow label="IMEI Number" mono>{cust.deviceImei}</GMDetailRow>
                  </div>
                ))}
                {sectionCard(Icon.plan, 'Plan Information', currentPlan ? (
                  <div>
                    <GMDetailRow label="Pricing" mono>${currentPlan.amount}</GMDetailRow>
                    <GMDetailRow label="Plan Name">{currentPlan.name}</GMDetailRow>
                    {balance && <GMDetailRow label="Data Details">{balance.data || 'N/A'}</GMDetailRow>}
                    <GMDetailRow label="Talk Time">UNLIMITED</GMDetailRow>
                    <GMDetailRow label={<span title="Current Plan Expiration Date">Plan Expires</span>} mono>{gmDate(cust.planExpiracionDate) || 'N/A'}</GMDetailRow>
                    <GMDetailRow label={<span title="Number of Advance Months (Stacked Plans)">Advance Months</span>} mono>{cust.advanceMonths || 0}</GMDetailRow>
                    <GMDetailRow label={<span title="Last Plan Expiration Date (Stacked Plans)">Stacked Plan Expires</span>} mono>{gmDate(cust.lastStackedPlan && cust.lastStackedPlan.planExpirationDate) || 'N/A'}</GMDetailRow>
                  </div>
                ) : (
                  <div className="text-[13px] text-text-2 py-3">{GM_T.notOffered}</div>
                ), !balance && currentPlan ? <GMFlag name="customerBalance = null" /> : null)}
              </div>
              {currentPlan && (
                <div className="rounded-xl border border-border-soft bg-surface-2 p-4 mt-4">
                  <div className="flex items-center gap-2 mb-2.5"><span className="w-4 h-4 inline-flex text-text-3">{Icon.info}</span><span className="text-[12px] font-bold tracking-tight-2 text-text-1">Additional Details</span></div>
                  <ul className="m-0 pl-0 list-none grid grid-cols-2 gap-x-8 gap-y-1.5">
                    {currentPlan.fullDescription.map(item => (
                      <li key={item} className="flex items-start gap-2.5 text-[13px] text-text-1 leading-snug"><span className="w-1.5 h-1.5 rounded-full bg-qp-sage flex-shrink-0 mt-[7px]"></span><span style={{ textWrap: 'pretty' }}>{item}</span></li>
                    ))}
                  </ul>
                </div>
              )}
              <FlowFooter>
                {backBtn(() => { setStage('phone'); setLookedUp(false); })}
                <div className="flex-1" />
                {cpniAccepted && (
                  <div className="relative inline-flex">
                    {acctMenuOpen && <div className="absolute inset-0 z-40" onClick={() => setAcctMenuOpen(false)} />}
                    <span className="inline-flex items-center gap-2"><GMFlag name="cpniAccepted" />
                      <ALNeg onClick={() => setAcctMenuOpen(o => !o)}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>Manage account<span className={'w-3 h-3 inline-flex ml-0.5 transition-transform ' + (acctMenuOpen ? 'rotate-180' : '')}>{Icon.chevronDown}</span></ALNeg>
                    </span>
                    {acctMenuOpen && (
                      <div role="menu" aria-label="Manage account" className="absolute z-50 bottom-full mb-2 right-0 w-60 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in"
                        onKeyDown={e => { if (e.key === 'Escape') setAcctMenuOpen(false); }}>
                        {[
                          { id: 'C', label: 'SIM Swap', icon: Icon.sim },
                          { id: 'D', label: 'Number Change', icon: Icon.phone },
                          { id: 'B', label: 'Change Plan', icon: Icon.plan },
                          ...(hasAddons ? [{ id: 'E', label: 'Add-ons', icon: Icon.puzzle, flag: 'HAS_ADDONS' }] : []),
                        ].map((m, i) => (
                          <button key={m.id} type="button" role="menuitem" autoFocus={i === 0} onClick={() => { setAcctMenuOpen(false); launch(m.id, 'change'); }}
                            className={'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left focus-visible:bg-surface-2 outline-none ' + (i ? 'border-t border-border-soft' : '')}>
                            <span className="w-4 h-4 inline-flex text-text-2">{m.icon}</span><span className="flex-1">{m.label}</span>{m.flag && <GMFlag name={m.flag} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <span className="inline-flex items-center gap-2"><GMFlag name="showPaymentButton" /><BtnPrimary onClick={() => launch('B', 'payment')}>Make Payment</BtnPrimary></span>
              </FlowFooter>
            </div>
          )}

          {/* B-03 PLAN + PAY AHEAD — F3 / F4 */}
          {stage === 'plan' && svc === 'B' && (
            <div className="anim-in">
              <div className="flex items-start gap-2"><div className="flex-1 min-w-0"><StepHeading title="Select new plan" sub={'Tap \u201cMore\u201d on a plan for the full breakdown.'} /></div><GMFlag name="selectedIndex" /><GMFlag name="firstTimeLanding" /></div>
              {plans.length === 0 ? <div>{emptyState(GM_T.noPlans)}</div> : (<>
                <PayAheadBar className="mt-5" labelId="gm-pa-lbl" title={GM_T.payAheadQ} sub={GM_T.chooseMonths} flag={<GMFlag name={'additionalMonths = ' + N} />} options={GM_PAY_AHEAD} value={N} onChange={v => setTw('payAhead', v)} />
                <div role="radiogroup" aria-labelledby="gm-plan-lbl" className="grid grid-cols-3 gap-3 items-stretch mt-5">
                  {plans.map(p => (
                    <window.PlanCardDetailed key={p.id} plan={gmPlanShape(p, suffix, 0, null)} selected={selCode === p.carrierProductCode} current={currentPlan && currentPlan.id === p.id}
                      onSelect={() => { setSelCode(p.carrierProductCode); setSelErr(false); skip.current.plan = true; setTw('planChoice', currentPlan && p.id === currentPlan.id ? 'same' : 'different'); }}
                      onDetails={setDetails} />
                  ))}
                </div>
                <div aria-live="polite">{selErr && <div className={errCls}>{GM_T.selectPlanErr}</div>}</div>
              </>)}
              {selectedPlan && !isCurrentPlanActive && (
                <div className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4">{gmBreakdown()}</div>
              )}
              {isCurrentPlanActive && (
                <div className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0 mt-0.5"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
                      <div className="min-w-0">
                        <div id="gm-eff-lbl" className="text-[13px] font-bold text-text-1 inline-flex items-center gap-2">{GM_T.effLabel}<GMFlag name="IsCurrentPlanActive" /><GMFlag name="isImmediatly" /></div>
                        <div id="gm-eff-note" className="text-[11px] text-text-2 mt-0.5 leading-snug" style={{ textWrap: 'pretty' }}>{GM_T.effNote}</div>
                      </div>
                    </div>
                    <div aria-labelledby="gm-eff-lbl" aria-describedby="gm-eff-note" className="flex-shrink-0 self-start mt-0.5">
                      {React.createElement(window.QpayDesignSystem_d083ea.VSelectButton, { key: 'gmeff' + tw.effDate, options: [{ value: 'next', label: 'Next Billing' }, { value: 'immediate', label: 'Immediately' }], modelValue: tw.effDate, onChange: v => setTw('effDate', v) })}
                    </div>
                  </div>
                  {selectedPlan && <div className="mt-3 pt-3 border-t border-border-soft">{gmBreakdown()}</div>}
                  {isImm && !planPin && (
                    <div className="mt-3 pt-3 border-t border-border-soft flex items-center justify-between gap-3 flex-wrap">
                      <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-qp-red"><span className="w-4 h-4 inline-flex">{Icon.pin}</span>Immediately needs a valid CPNI PIN. <GMFlag name="confirmBtnDisabled" /></span>
                      <button type="button" onClick={() => setCpniDlg(true)} className="h-10 px-4 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-1 hover:border-text-3 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Enter PIN</button>
                    </div>
                  )}
                </div>
              )}
              <FlowFooter>
                {backBtn(backFromFirst)}
                <div className="flex-1" />
                {plans.length > 0 && <button type="button" onClick={() => { if (currentPlan) { skip.current.plan = true; setSelCode(currentPlan.carrierProductCode); setSelErr(false); setTw('planChoice', 'same'); enterStage('B', 'change'); } else if (fromHub) cancelToHub(); else if (onCancel) onCancel(); }}
                  className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-qp-red hover:border-qp-red/50 transition-colors flex items-center gap-2 whitespace-nowrap">
                  <span className="w-4 h-4 inline-flex"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" strokeLinecap="round" /></svg></span>No, keep current plan</button>}
                {plans.length > 0 && <BtnPrimary onClick={() => { if (!selPlan) { setSelErr(true); return; } enterStage('B', 'change'); }}>Continue</BtnPrimary>}
              </FlowFooter>
            </div>
          )}

          {/* B-04 PLAN CHANGE CONFIRMATION — F5 */}
          {stage === 'change' && svc === 'B' && selectedPlan && (
            <div className="anim-in">
              <div className="flex items-start gap-2"><div className="flex-1 min-w-0 mb-4"><h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">Change plan confirmation</h3><p className="text-[12px] text-text-2 m-0 mt-1">{tr.cpConfirmSub}</p></div><GMFlag name="changePlan" /></div>
              {!changePlan ? (<>
                <div className="flex items-center gap-3 rounded-xl border px-4 py-3.5 mb-5" role="status" style={{ background: 'rgba(250,174,66,0.12)', borderColor: 'rgba(250,174,66,0.4)' }}>
                  <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
                  <div><div className="text-[13px] font-bold uppercase text-text-1">{GM_T.noPlanChange}</div><p className="text-[11.5px] text-text-2 m-0 mt-0.5">{GM_T.noPlanChangeBody}</p></div>
                </div>
                <div className="w-[240px] mx-auto">
                  <div className="text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red mb-2">Selected Plan</div>
                  <window.PlanCardDetailed plan={gmPlanShape(selPlan, '/ 30 Days', 0, null)} current={!!currentPlan && selPlan.id === currentPlan.id} onDetails={setDetails} />
                </div>
              </>) : (
                <div className="grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
                  <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{tr.cpCurrentPlan}</div><div></div>
                  <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red mb-2">{tr.cpNewPlan}</div>
                  <window.PlanCardDetailed plan={gmPlanShape(currentPlan, suffix, 0, null)} current onDetails={setDetails} />
                  <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2"><svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
                  <window.PlanCardDetailed plan={gmPlanShape(selPlan, suffix, 0, null)} selected onDetails={setDetails} />
                </div>
              )}
              <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4">
                {changePlan && (
                  <div className="space-y-1.5 pb-2.5 mb-2.5 border-b border-border-soft">
                    {[[`${currentPlan.name} — current`, gmMoney(currentPlan.amount)], [`${selPlan.name} — new`, gmMoney(selPlan.amount)]].map(([l, v]) => (
                      <div key={l} className="flex justify-between items-center gap-4 text-[12px] text-text-2"><span>{l}</span><span className="font-mono tabular-nums">{v}</span></div>
                    ))}
                  </div>
                )}
                {gmBreakdown()}
              </div>
              {planPin && isImm && (
                <div className="mt-4">{React.createElement(DS.VMessage, { severity: 'info' }, GM_T.immediate)}</div>
              )}
              <div className="mt-2 flex items-center gap-2"><GMFlag name={'PLAN_IsOverride = ' + planIsOverride} /></div>
              <FlowFooter>
                {backBtn(() => setStage('plan'))}
                <div className="flex-1" />
                <BtnPrimary disabled={confirmBtnDisabled} onClick={() => enterStage('B', 'review')}>Confirm Change</BtnPrimary>
              </FlowFooter>
            </div>
          )}

          {/* B-05 REVIEW & TERMS — F6 */}
          {stage === 'review' && svc === 'B' && (
            <div className="anim-in">
              <StepHeading title="Review & Terms" />
              <div className="flex flex-col gap-4">
                {summaryCard('GenMobile Top Up', selectedPlan && selectedPlan.name, selectedPlan && selectedPlan.amount, GM_T.noItemsB)}
                <Disclosure head={GM_T.termsTitle} body={GM_T.mustRead} acked={tw.terms} onAck={v => setTw('terms', v)} label={GM_T.agree} />
              </div>
              {banner}
              <FlowFooter>
                {backBtn(() => { setTw('terms', false); setStage('change'); })}
                <div className="flex-1" />
                <span className="inline-flex items-center gap-2"><GMFlag name="readyForm" /><BtnPrimary disabled={!tw.terms || !selectedPlan} onClick={sendB}>Add to Cart · {gmMoney(selectedPlan ? selectedPlan.amount : 0)}</BtnPrimary></span>
              </FlowFooter>
            </div>
          )}

          {/* C-04 NEW SIM — F7 */}
          {stage === 'sim' && svc === 'C' && (
            <div className="anim-in">
              <StepHeading title={GM_T.simTitle} />
              <div className="text-[12.5px] text-text-2 leading-relaxed mb-4" style={{ textWrap: 'pretty' }}><p className="m-0">{GM_T.simInstr1}</p><p className="m-0 mt-1">{GM_T.simInstr2}</p></div>
              {simBanner && <div className="mb-4"><GMErrorBanner text={GM_T.simBanner} flag="showErrorBanner" /></div>}
              <FlowGrid>
                <FlowSection num={1} title={GM_T.enterPinNumber} sub="The account PIN confirms the customer owns this line.">
                  <label htmlFor="gm-s-pin" className="sr-only">{GM_T.enterPinNumber}</label>
                  <FieldInput id="gm-s-pin" type="password" inputMode="numeric" autoComplete="off" mono maxLength={6} value={sPin} aria-invalid={!!(sTouch.pin && cPinErr)} aria-describedby="gm-s-pin-e"
                    onChange={e => setSPin(e.target.value.replace(/\D/g, '').slice(0, 6))} onBlur={() => setSTouch(t => ({ ...t, pin: true }))} />
                  <div className="flex justify-between gap-2"><div id="gm-s-pin-e" aria-live="polite">{sTouch.pin && cPinErr && <div className={errCls}>{cPinErr}</div>}</div></div>
                </FlowSection>
                <FlowSection num={2} title={GM_T.newSimLabel} sub="Scan or type the replacement SIM — numbers only.">
                  <label htmlFor="gm-s-sim" className="sr-only">{GM_T.newSimLabel}</label>
                  <FieldInput id="gm-s-sim" inputMode="numeric" autoComplete="off" mono maxLength={20} value={sSim} aria-invalid={!!(sTouch.sim && cSimErr)} aria-describedby="gm-s-sim-e"
                    onChange={e => setSSim(e.target.value.replace(/\D/g, '').slice(0, 20))} onBlur={() => setSTouch(t => ({ ...t, sim: true }))} />
                  <div className="flex justify-between gap-2"><div id="gm-s-sim-e" aria-live="polite">{sTouch.sim && cSimErr && <div className={errCls}>{cSimErr}</div>}</div></div>
                </FlowSection>
              </FlowGrid>
              <FlowFooter>
                {backBtn(backFromFirst)}
                <div className="flex-1" />
                <BtnPrimary disabled={!cValid} onClick={() => { setSimBanner(false); setStage('simReview'); }}>Continue</BtnPrimary>
              </FlowFooter>
            </div>
          )}

          {/* C-05 REVIEW */}
          {stage === 'simReview' && svc === 'C' && (
            <div className="anim-in">
              <StepHeading title="Review" sub={cDone ? 'GenMobile has moved this line to the new SIM.' : 'Confirm the SIM change, then tap Confirm.'} />
              {cDone && DS.VMessage && (
                <div role="status" className="mb-4 anim-in">{React.createElement(DS.VMessage, { severity: 'success', subtitle: 'The line keeps the same phone number. Tap Done to go back to GenMobile.' }, 'SIM swapped successfully!')}</div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><GAReviewCard label="Phone Number" mono sub={`${cust.firstName} ${cust.lastName}`}>{gmFmtPhone(cust.phoneNumber)}</GAReviewCard></div>
                <GAReviewCard label="Current SIM" mono>{cust.sim}</GAReviewCard>
                <GAReviewCard label="New SIM" mono>{sSim}</GAReviewCard>
              </div>
              <FlowFooter>
                {!cDone && backBtn(() => setStage('sim'))}
                <div className="flex-1" />
                {cDone ? <BtnPrimary onClick={onChangeCarrier}>Done</BtnPrimary> : <BtnPrimary onClick={sendC}>Confirm</BtnPrimary>}
              </FlowFooter>
            </div>
          )}

          {/* D-04 DETAILS — F8 */}
          {stage === 'mdn' && svc === 'D' && !formSubmitConfirmation && (
            <div className="anim-in">
              <StepHeading title={GM_T.mdnTitle} sub={<span className="inline-flex items-center gap-2 flex-wrap">{GM_T.mdnInstrShort}<GMFlag name={'formSubmitConfirmation = ' + formSubmitConfirmation} /></span>} />
              
              {mdnBanner && <div className="mb-4"><GMErrorBanner text={GM_T.mdnBanner} flag="showErrorBanner" /></div>}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
                  <label htmlFor="gm-d-pin" className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{GM_T.enterPinNumber}</label>
                  <FieldInput id="gm-d-pin" type="password" inputMode="numeric" autoComplete="off" mono maxLength={6} value={dPin} disabled={formSubmitConfirmation} aria-invalid={!!(dTouch.pin && dPinErr)} aria-describedby="gm-d-pin-e"
                    onChange={e => setDPin(e.target.value.replace(/\D/g, '').slice(0, 6))} onBlur={() => setDTouch(t => ({ ...t, pin: true }))} />
                  <div className="flex justify-between gap-2"><div id="gm-d-pin-e" aria-live="polite">{dTouch.pin && dPinErr && !formSubmitConfirmation && <div className={errCls}>{dPinErr}</div>}</div></div>
                </div>
                <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
                  <label htmlFor="gm-d-zip" className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{GM_T.zipLabel}</label>
                  <FieldInput id="gm-d-zip" inputMode="numeric" autoComplete="off" mono maxLength={5} value={dZip} disabled={formSubmitConfirmation} aria-invalid={!!(dTouch.zip && dZipErr)} aria-describedby="gm-d-zip-e"
                    onChange={e => setDZip(e.target.value.replace(/\D/g, '').slice(0, 5))} onBlur={() => setDTouch(t => ({ ...t, zip: true }))} />
                  <div className="flex justify-between gap-2"><div id="gm-d-zip-e" aria-live="polite">{dTouch.zip && dZipErr && !formSubmitConfirmation && <div className={errCls}>{dZipErr}</div>}</div></div>
                </div>
              </div>
              <FlowFooter>
                {backBtn(backFromFirst)}
                <div className="flex-1" />
                <BtnPrimary disabled={!dValid} onClick={() => { setMdnBanner(false); skip.current.mdn = true; setTw('mdnConfirm', 'confirm'); }}>Continue</BtnPrimary>
              </FlowFooter>
            </div>
          )}

          {/* D-05 CONFIRM (review) */}
          {stage === 'mdn' && svc === 'D' && formSubmitConfirmation && (
            <div className="anim-in">
              <StepHeading title="Review" sub={dDone ? (tw.mdnResult === 'empty' ? 'The number change was sent to GenMobile.' : 'GenMobile has given this line a new phone number.') : 'Confirm the number change, then tap Confirm.'} />
              {mdnBanner && <div className="mb-4"><GMErrorBanner text={GM_T.mdnBanner} flag="showErrorBanner" /></div>}
              {dDone && DS.VMessage && (
                <div role="status" className="mb-4 anim-in">
                  {tw.mdnResult === 'empty'
                    ? React.createElement(DS.VMessage, { severity: 'info', subtitle: 'No new number came back yet (newMdn empty). Track it in Pending Orders. Tap Done to go back to GenMobile.' }, 'Number change submitted')
                    : React.createElement(DS.VMessage, { severity: 'success', subtitle: 'The line keeps the same SIM. Tap Done to go back to GenMobile.' }, 'Phone number changed successfully!')}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">{dDone ? (
                  <div className="rounded-xl border border-border-soft bg-surface-2 p-4 anim-in">
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">Change record</div>
                    <ol className="m-0 p-0 list-none">
                      <li className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span className="w-6 h-6 rounded-full grid place-items-center bg-surface border border-border-strong text-text-3 flex-shrink-0"><i className="pi pi-minus text-[10px]" aria-hidden="true"></i></span>
                          <span className="w-px flex-1 bg-border-strong my-1" />
                        </div>
                        <div className="pb-4">
                          <div className="text-[12px] font-semibold text-text-2">Previous number removed</div>
                          <div className="text-[15px] font-semibold font-mono tabular-nums text-text-3 line-through mt-0.5">{gmFmtPhone(cust.phoneNumber)}</div>
                          <div className="text-[11.5px] text-text-3 mt-0.5">{cust.firstName} {cust.lastName}</div>
                        </div>
                      </li>
                      <li className="flex gap-3">
                        {tw.mdnResult === 'empty'
                          ? <span className="w-6 h-6 rounded-full grid place-items-center bg-surface border border-border-strong text-text-2 flex-shrink-0"><span className="w-3.5 h-3.5 inline-flex">{Icon.history}</span></span>
                          : <span className="w-6 h-6 rounded-full grid place-items-center bg-qp-sage text-white flex-shrink-0"><i className="pi pi-check text-[10px]" aria-hidden="true"></i></span>}
                        <div>
                          <div className="text-[12px] font-semibold text-text-1">{tw.mdnResult === 'empty' ? 'New number pending' : 'New number assigned by the carrier'}</div>
                          {tw.mdnResult === 'empty'
                            ? <div className="text-[11.5px] text-text-2 mt-0.5">Track it in Pending Orders.</div>
                            : <div className="text-[15px] font-semibold font-mono tabular-nums text-text-1 mt-0.5">{gmFmtPhone(GM_MDNSWAP.newMdn)}</div>}
                        </div>
                      </li>
                    </ol>
                  </div>
                ) : <GAReviewCard label="Current Phone Number" mono sub={`${cust.firstName} ${cust.lastName}`}>{gmFmtPhone(cust.phoneNumber)}</GAReviewCard>}</div>
                <GAReviewCard label="SIM (ESN)" mono>{cust.sim}</GAReviewCard>
                <GAReviewCard label="New Number ZIP Code" mono>{dZip}</GAReviewCard>
              </div>
              <FlowFooter>
                {!dDone && backBtn(() => setTw('mdnConfirm', 'details'))}
                <div className="flex-1" />
                {dDone ? <BtnPrimary onClick={onChangeCarrier}>Done</BtnPrimary> : <BtnPrimary onClick={sendD}>Confirm</BtnPrimary>}
              </FlowFooter>
            </div>
          )}

          {/* E-04 CHOOSE ADD-ON — F9 · DS VAddonsBlock (single-select, no billing/type/country filters, no quantity) */}
          {stage === 'addon' && svc === 'E' && (
            <div className="anim-in">
              {addons.length === 0 ? emptyState(GM_T.noAddons) : (
                <GMAddonsBlock
                  items={addons.map(a => ({ id: a.id, name: a.name, description: (a.abbreviatedDescription || []).join(' '), rate: a.amount }))}
                  modelValue={selAddon ? [{ id: selAddon.id, qty: 1 }] : []}
                  rows={5}
                  header={<span className="flex items-center gap-2 min-w-0"><span className="text-[13px] font-bold text-text-1">{GM_T.chooseAddon}</span><GMFlag name={'selectedIndex = ' + (selAddon ? addons.indexOf(selAddon) : -1)} /></span>}
                  onChange={c => setAddonId(c.type === 'removed' ? null : c.item.id)}
                  onDetails={item => { const a = addons.find(x => x.id === item.id); if (a) setDetails(gmPlanShape(a, suffix, 0, null)); }}
                  rate={item => <span className="qpab-rate">{gmMoney(item.rate)}</span>}
                />
              )}
              <FlowFooter>
                {backBtn(backFromFirst)}
                <div className="flex-1" />
                {addons.length > 0 && <BtnPrimary disabled={!selAddon} onClick={() => enterStage('E', 'addonReview')}>Next</BtnPrimary>}
              </FlowFooter>
            </div>
          )}

          {/* E-05 REVIEW & TERMS — F10 */}
          {stage === 'addonReview' && svc === 'E' && (
            <div className="anim-in">
              <StepHeading title="Review & Terms" />
              <div className="flex flex-col gap-4">
                <div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2"><GAReviewCard label="Phone Number" mono sub={`${cust.firstName} ${cust.lastName}`}>{gmFmtPhone(cust.phoneNumber)}</GAReviewCard></div>
                    <GAReviewCard label="Product">{selAddon ? selAddon.name : '—'}</GAReviewCard>
                    <GAReviewCard label="Plan Cost" mono>{gmMoney(selAddon ? selAddon.amount : 0)}</GAReviewCard>
                  </div>
                  <div className="mt-3 bg-surface-2 border border-border-soft rounded-xl p-4">
                    <div className="space-y-1.5 text-[12.5px] text-text-2">
                      <div className="flex justify-between gap-4"><span>Plan Cost</span><span className="font-mono tabular-nums text-text-1">{gmMoney(selAddon ? selAddon.amount : 0)}</span></div>
                      <div className="flex justify-between gap-4"><span>Fee</span><span className="font-mono tabular-nums text-text-1">{gmMoney(0)}</span></div>
                    </div>
                    <div className="mt-2.5 pt-2.5 border-t border-border-soft flex justify-between text-[14px] font-bold text-text-1"><span>Total Payment</span><span className="font-mono tabular-nums">{gmMoney(selAddon ? selAddon.amount : 0)}</span></div>
                  </div>
                </div>
                {banner}
                <Disclosure head={GM_T.termsTitle} body={GM_T.mustRead} acked={tw.terms} onAck={v => setTw('terms', v)} label={GM_T.agree} />
              </div>
              <FlowFooter>
                {backBtn(() => { setTw('terms', false); setStage('addon'); })}
                <div className="flex-1" />
                <span className="inline-flex items-center gap-2"><GMFlag name="readyForm" /><BtnPrimary disabled={!tw.terms || !selAddon} onClick={sendE}>Add to Cart · {gmMoney(selAddon ? selAddon.amount : 0)}</BtnPrimary></span>
              </FlowFooter>
            </div>
          )}
        </FlowCard>

        {details && window.PlanDetailsDrawer && (
          <window.PlanDetailsDrawer plan={details} carrier={carrierObj}
            isSelected={!!details._raw && ((details._raw.isAddon && addonId === details._raw.id) || (!details._raw.isAddon && selCode === details._raw.carrierProductCode))}
            onClose={() => setDetails(null)}
            onSelect={() => {
              if (!details._raw) { setDetails(null); return; }
              if (details._raw.isAddon) setAddonId(details._raw.id);
              else { setSelCode(details._raw.carrierProductCode); setSelErr(false); skip.current.plan = true; setTw('planChoice', currentPlan && details._raw.id === currentPlan.id ? 'same' : 'different'); }
              setDetails(null);
            }} />
        )}

        {cpniDlg && (
          <GMDialog title="CPNI PIN" icon={Icon.pin} labelId="gm-cpni-dlg" onClose={() => setCpniDlg(false)} width={520}>
            <GMCpniForm idPrefix="gm-cpni-dlg" expected={cust.secretInformation.accountPassword} onValid={() => { setPlanPin(true); setCpniDlg(false); }} onSendLink={sendLink} />
          </GMDialog>
        )}


        {toasts.length > 0 && (
          <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
            {toasts.map(t => DS.VToast ? <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div> : null)}
          </div>
        )}

        {showTweaksBtn && (
          <button onClick={() => setTwOpen(v => !v)} title="GenMobile flows" aria-label="GenMobile flows" aria-expanded={twOpen}
            className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
            <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
          </button>
        )}
        {showTweaksBtn && twOpen && <GMFlowsPanel tw={tw} setTw={setTw} svc={svc} pricing={{ plans, selCode, onPick: setSelCode }} onClose={() => setTwOpen(false)} onReset={() => setTwState({ ...GM_TWEAK_DEFAULTS })} />}
      </div>
    </GMAnnotCtx.Provider>
  );
}

Object.assign(window, { GenMobileFlow });
