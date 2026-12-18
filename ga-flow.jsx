// GenMobile — New Line Activation. QPAY POS stepper (Cricket Activation shell):
// 01 Carrier → 02 Account Setup → 03 Device Information (check → details) → 04 Plan Selection → 05 Review & Accept → Send to Cart.

function GenMobileActivation({ tr, showTweaksBtn, onCancel, onChangeCarrier, onAdd, onDone }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const carrierObj = CARRIERS.find(c => c.id === 'genmobile');
  const Flag = window.GMFlag;

  const [tw, setTwState] = React.useState(() => { let saved = {}; try { saved = JSON.parse(localStorage.getItem('ga-flows-v2') || '{}'); } catch {} const t = { ...GA_TWEAK_DEFAULTS }; Object.keys(t).forEach(k => { if (k in saved) t[k] = saved[k]; }); return t; });
  const setTw = (k, v) => setTwState(s => ({ ...s, [k]: v }));
  React.useEffect(() => { localStorage.setItem('ga-flows-v2', JSON.stringify(tw)); }, [tw]);
  const [twOpen, setTwOpen] = React.useState(false);

  const [step, setStep] = React.useState(2);
  // F1
  const [acct, setAcct] = React.useState({ city: '', state: '', pin: '', pin2: '' });
  const [aTouch, setATouch] = React.useState({});
  const [aSubmit, setASubmit] = React.useState(false);
  const [showPin, setShowPin] = React.useState(false);
  // F2 / F3
  const [imei, setImei] = React.useState(''); const [zip, setZip] = React.useState('');
  const [dTouch, setDTouch] = React.useState({});
  const [deviceChecked, setDeviceChecked] = React.useState(false);
  const [deviceInfo, setDeviceInfo] = React.useState(null);
  const [flow, setFlow] = React.useState('');
  const [network, setNetwork] = React.useState('');
  const [sim, setSim] = React.useState(''); const [simCarrier, setSimCarrier] = React.useState('');
  const [isPort, setIsPort] = React.useState(false);
  const emptyPort = { phoneNumber: '', firstName: '', lastName: '', accountNumber: '', pin: '', address: '' };
  const [port, setPort] = React.useState(emptyPort);
  const [pTouch, setPTouch] = React.useState({});
  const [resetNote, setResetNote] = React.useState(false);
  const [dialog, setDialog] = React.useState(null); // 'blocked' | 'locked'
  const [pendingInfo, setPendingInfo] = React.useState(null);
  // F4 / F5 / F6
  const [selCode, setSelCode] = React.useState(null);
  const [months, setMonths] = React.useState(0);
  const [disc, setDisc] = React.useState(false);
  const [details, setDetails] = React.useState(null);
  const [terms, setTerms] = React.useState(false);

  const [busy, setBusy] = React.useState(null);
  const [toasts, setToasts] = React.useState([]);
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const toast = (severity, summary) => {
    const id = Date.now() + Math.random();
    setToasts(a => [...a, { id, severity, summary }]);
    timers.current.push(setTimeout(() => setToasts(a => a.filter(t => t.id !== id)), 6000));
  };
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const detail = 'Mock error detail ⚠';

  // ── F1 validation ──
  const cityErr = !acct.city.trim() ? GA_T.cityReq : null;
  const stateErr = !acct.state ? GA_T.stateReq : null;
  const pinErr = !acct.pin ? GA_T.pinReq : !/^\d{6}$/.test(acct.pin) ? GA_T.pinLen : /(\d)\1{5}/.test(acct.pin) ? GA_T.pinRepeat : GA_SEQ_PINS.includes(acct.pin) ? GA_T.pinSeq : null;
  const pin2Err = !acct.pin2 ? GA_T.pinConfReq : acct.pin2.length !== 6 ? GA_T.pinLen : acct.pin2 !== acct.pin ? GA_T.pinMatch : null;
  const f1Valid = !cityErr && !stateErr && !pinErr && !pin2Err;
  const showA = (k) => aSubmit || aTouch[k];
  const submitF1 = () => { setASubmit(true); if (f1Valid) setStep(3); };

  // ── F2 / F3 validation ──
  const imeiErr = !imei ? GA_T.imeiReq : imei.length !== 15 ? GA_T.imeiLen : null;
  const zipErr = !zip ? GA_T.zipReq : zip.length !== 5 ? GA_T.zipLen : null;
  const simErr = !sim ? GA_T.simReq : !(sim.length > 18 && sim.length < 21) ? GA_T.simLen : null;
  const portErrs = {
    phoneNumber: !port.phoneNumber ? GA_T.phoneReq : port.phoneNumber.length !== 10 ? GA_T.phoneLen : null,
    firstName: !port.firstName.trim() ? GA_T.firstReq : null, lastName: !port.lastName.trim() ? GA_T.lastReq : null,
    accountNumber: !port.accountNumber ? GA_T.accountReq : null, pin: !port.pin ? GA_T.pinReq : null, address: !port.address.trim() ? GA_T.addressReq : null,
  };
  const isValidPort = Object.values(portErrs).every(v => !v);
  const phase1Valid = !imeiErr && !zipErr;
  const isValid = phase1Valid && deviceChecked && (flow === 'esim' ? !!network : !simErr) && (!isPort || isValidPort);
  const bothCompatible = !!deviceInfo && deviceInfo.isEsim && deviceInfo.isPsim;
  const showNumberType = deviceChecked && (tw.esimPortFlag || flow !== 'esim');
  const carrierList = (deviceInfo ? deviceInfo.networkCodes : []).map(c => GA_NETWORKS[c]).filter(Boolean);
  const activationCarrier = flow === 'esim' ? network : simCarrier;

  const resetCheck = () => { setDeviceChecked(false); setFlow(''); setNetwork(''); setSim(''); setSimCarrier(''); };
  const editImeiZip = (setter, v) => { setter(v); if (deviceChecked) { resetCheck(); setResetNote(true); } };

  const buildInfo = () => ({
    isEsim: tw.device === 'esim' || tw.device === 'both',
    isPsim: tw.device === 'psim' || tw.device === 'both',
    networkCodes: { all: GA_DEVICE_BOTH.networkCodes, tmo: ['TMO_MVNO'], att: ['ATT_MVNO'], dish: ['DISH_5G'], tmb: [...GA_DEVICE_BOTH.networkCodes, 'TMB'], none: [] }[tw.net],
    blocked: tw.blocked === 'blocked' ? 'blocked' : '', carrierLocked: tw.locked === 'clean' ? '' : tw.locked,
  });
  const finishCheck = (info) => {
    setDeviceInfo(info); setDeviceChecked(true); setResetNote(false);
    setFlow(info.isEsim ? 'esim' : 'psim'); setNetwork(''); setSim(''); setSimCarrier(''); // BR5
  };
  const evaluate = () => {
    if (tw.device === 'error') { toast('danger', `${GA_T.problem} ${detail}`); return; }
    const info = buildInfo();
    if (!info.isEsim && !info.isPsim) { toast('danger', GA_T.incompatible); return; }             // BR2
    if (info.blocked.toLowerCase() === 'blocked') { setPendingInfo(info); setDialog('blocked'); return; } // BR3
    if (['locked', 'unknown'].includes(info.carrierLocked.toLowerCase())) { setPendingInfo(info); setDialog('locked'); return; } // BR4
    finishCheck(info);
  };
  const runCheck = () => { if (!phase1Valid) return; setBusy('device'); later(700, () => { setBusy(null); evaluate(); }); };

  const loadProducts = () => {
    setBusy('products');
    later(700, () => {
      setBusy(null);
      if (tw.products === 'error') { toast('danger', `${GA_T.problem} ${detail}`); return; }
      setStep(4);
    });
  };
  const nextPhase2 = () => {
    if (!isValid) return;
    if (flow === 'esim') { loadProducts(); return; }
    setBusy('sim');
    later(700, () => {
      setBusy(null);
      if (tw.simResult === 'invalid') { toast('danger', GA_T.simInvalid); return; }
      if (tw.simResult === 'tmb') { toast('danger', GA_T.simTmb); setSim(''); return; }   // TMB rejected, SIM cleared
      if (tw.simResult === 'error') { toast('danger', `${GA_T.problem} ${detail}`); return; }
      setSimCarrier(GA_SIM_OK.carrier); loadProducts();
    });
  };
  const deviceAction = () => (deviceChecked ? nextPhase2() : runCheck());
  // Auto device check as soon as IMEI (15) and Zip (5) are complete — no Check device button.
  React.useEffect(() => { if (step === 3 && phase1Valid && !deviceChecked && !busy && !dialog) runCheck(); }, [imei, zip, step]);

  // Re-render current step when device-check tweaks change
  const first = React.useRef(true);
  React.useEffect(() => { if (first.current) { first.current = false; return; } if (step === 3 && deviceChecked) evaluate(); }, [tw.device, tw.blocked, tw.locked, tw.net]);
  const firstP = React.useRef(true);
  React.useEffect(() => { if (firstP.current) { firstP.current = false; return; } if (step === 4 && tw.products === 'error') { toast('danger', `${GA_T.problem} ${detail}`); setStep(3); } }, [tw.products]);

  // ── F4 pricing (BR8–BR11) ──
  const plans = tw.products === 'success' ? GM_PRODUCTS.filter(p => !p.isAddon) : [];
  const suffix = gaSuffix(activationCarrier);
  const discounts = tw.discounts === 'present' ? GM_DISCOUNTS : []; // [] = API failed
  const priceFor = (p, n = months) => gmMultiMonth(p, n, discounts).amount;
  const fmtPrice = (v) => (Number.isInteger(v) ? String(v) : Number(v).toFixed(2));
  const selPlan = plans.find(p => p.carrierProductCode === selCode) || null;
  const selectedPlan = selPlan ? { ...selPlan, ...gmMultiMonth(selPlan, months, discounts), additionalMonths: months } : null;
  const pickPlan = (code) => { if (code !== selCode) setDisc(false); setSelCode(code); }; // intended: disclaimer resets on plan change

  // ── UI-state tweaks (two-way) ──
  const ui = { isPort, portState: isValidPort ? 'valid' : 'empty', months, disc, terms, plans, selCode };
  const setUi = (k, v) => {
    if (k === 'isPort') { setIsPort(v); if (!v) { setPort(emptyPort); setPTouch({}); } }
    if (k === 'portState') { setPort(v === 'valid' ? { ...GA_MOCK.port } : emptyPort); setPTouch({}); }
    if (k === 'months') setMonths(v);
    if (k === 'disc') setDisc(v);
    if (k === 'terms') setTerms(v);
    if (k === 'selCode') pickPlan(v);
  };

  // ── Send to Cart (payload PA) ──
  const sendToCart = () => {
    if (!terms || !selectedPlan) return;
    setBusy('invoice');
    later(800, () => {
      setBusy(null);
      const body = {
        paymentType: 0, accountPassword: acct.pin, dueAmount: selectedPlan.amount, rtrProductCode: selectedPlan.productCode, productName: selectedPlan.name,
        imei, planCode: selectedPlan.carrierProductCode, sim: flow === 'esim' ? '' : sim, carrier: activationCarrier, city: acct.city, state: GA_ABBR[acct.state],
        zipCode: zip, portInfo: isPort ? { ...port } : emptyPort, additionalMonths: selectedPlan.additionalMonths, isEsim: flow === 'esim',
      };
      const desc = 'GenMobile Activation - ' + selectedPlan.name;
      const cartPayload = { items: [{ SKUCode: 'spifd-transaction', InvoiceItemDesc: desc, Quantity: 1, UnitPrice: selectedPlan.amount, CarrierSKUTypeID: 3,
        Extensions: [{ InvoiceItemExtensionMasterID: 4, Value: 'GenMobile' }, { InvoiceItemExtensionMasterID: 6, Value: JSON.stringify({ fullUrl: `${GM_BASE}/payment/activation`, body }) }] }], suppressOpenCart: true };
      onAdd({ cat: 'activation', title: desc, sub: 'Plan', price: selectedPlan.amount, asField: true, icon: Icon.plan, meta: { carrier: carrierObj, plan: selectedPlan, cartPayload } });
      onAdd({ cat: 'activation', title: flow === 'esim' ? 'eSIM' : sim.replace(/(.{4})/g, '$1 ').trim(), sub: 'SIM', info: true, icon: Icon.sim });
      onAdd({ cat: 'activation', title: imei, sub: 'IMEI', info: true });
      onAdd({ cat: 'activation', title: isPort ? gaFmtPhone(port.phoneNumber) : GA_T.newNumber, sub: isPort ? GA_T.porting : 'Number', info: true });
      onDone();
    });
  };

  // ── UI helpers ──
  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';
  const Err = ({ id, show, msg }) => <div id={id} aria-live="polite">{show && msg && <div className={errCls}>{msg}</div>}</div>;
  const Lbl = ({ htmlFor, children, extra }) => (
    <div className="flex items-center justify-between gap-2 mb-1.5">
      <label htmlFor={htmlFor} className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{children}</label>{extra}
    </div>
  );
  const digits = (v, n) => v.replace(/\D/g, '').slice(0, n);
  const selCls = 'w-full h-11 pl-3.5 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all';
  const Caret = () => <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  const onEnter = (fn) => (e) => { if (e.key === 'Enter') { e.preventDefault(); fn(); } };
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
  const chip = (txt) => <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-1.5 py-0.5 leading-none">{txt}</span>;
  const pinInput = (id, key, label, err) => (
    <div>
      <Lbl htmlFor={id}>{label}</Lbl>
      <div className="relative">
        <FieldInput id={id} mono type={showPin ? 'text' : 'password'} inputMode="numeric" maxLength={6} autoComplete="off" value={acct[key]} aria-invalid={!!(showA(key) && err)} aria-describedby={id + '-e'}
          onChange={e => setAcct(a => ({ ...a, [key]: digits(e.target.value, 6) }))} onBlur={() => setATouch(t => ({ ...t, [key]: true }))} onKeyDown={onEnter(submitF1)} className="pr-11" />
        <button type="button" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'} aria-pressed={showPin}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{showPin ? GAIco.eyeOff : GAIco.eye}</span></button>
      </div>
      <Err id={id + '-e'} show={showA(key)} msg={err} />
    </div>
  );
  const portField = (k, label, opts = {}) => (
    <div>
      <Lbl htmlFor={'ga-p-' + k}>{label}</Lbl>
      <FieldInput id={'ga-p-' + k} mono={opts.num} inputMode={opts.num ? 'numeric' : undefined} autoComplete="off" value={port[k]} aria-invalid={!!(pTouch[k] && portErrs[k])} aria-describedby={'ga-p-' + k + '-e'}
        onChange={e => setPort(p => ({ ...p, [k]: opts.num ? digits(e.target.value, opts.max || 20) : e.target.value }))} onBlur={() => setPTouch(t => ({ ...t, [k]: true }))} onKeyDown={onEnter(deviceAction)} />
      <Err id={'ga-p-' + k + '-e'} show={pTouch[k]} msg={portErrs[k]} />
    </div>
  );

  const steps = ['CARRIER', 'ACCOUNT', 'DEVICE', 'PLAN', 'REVIEW'].map((label, i) => ({ n: i + 1, label }));
  const loaderMsg = { device: GA_T.wait, sim: GA_T.wait, products: GA_T.wait, invoice: GA_T.creating }[busy];

  return (
    <GMAnnotCtx.Provider value={!!showTweaksBtn && tw.showAnnot !== false}>
      <div>
        <FlowHead onBack={onCancel} title={GA_T.title} sub={GA_T.sub} step={step} steps={steps} carrierId="genmobile" onChangeCarrier={onChangeCarrier} tr={tr} />
        <FlowCard>
          {/* 02 ACCOUNT SETUP — F1 */}
          {step === 2 && (
            <div className="anim-in">
              <div className="grid grid-cols-2 gap-5 items-stretch">
              <FlowSection num={1} title="Service Location" sub="City and state where this line will be used.">
                <div className="grid grid-cols-1 gap-y-3">
                  <div>
                    <Lbl htmlFor="ga-city">{GA_T.city}</Lbl>
                    <FieldInput id="ga-city" value={acct.city} autoComplete="off" aria-invalid={!!(showA('city') && cityErr)} aria-describedby="ga-city-e"
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submitF1(); return; } if (e.key.length === 1 && !/[a-zA-Z\s]/.test(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault(); }}
                      onChange={e => setAcct(a => ({ ...a, city: e.target.value.replace(/[^a-zA-Z\s]/g, '') }))} onBlur={() => setATouch(t => ({ ...t, city: true }))} />
                    <Err id="ga-city-e" show={showA('city')} msg={cityErr} />
                  </div>
                  <div>
                    <Lbl htmlFor="ga-state">{GA_T.state}</Lbl>
                    <div className="relative">
                      <select id="ga-state" value={acct.state} aria-invalid={!!(showA('state') && stateErr)} aria-describedby="ga-state-e" className={selCls}
                        onChange={e => setAcct(a => ({ ...a, state: e.target.value }))} onBlur={() => setATouch(t => ({ ...t, state: true }))} onKeyDown={onEnter(submitF1)}>
                        <option value="" disabled>{GA_T.state}</option>
                        {GA_US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select><Caret />
                    </div>
                    <Err id="ga-state-e" show={showA('state')} msg={stateErr} />
                  </div>
                </div>
              </FlowSection>
              <FlowSection num={2} title="Account PIN" sub="6 digits — no repeated or sequential numbers.">
                <div className="grid grid-cols-1 gap-y-3">
                  {pinInput('ga-pin', 'pin', GA_T.pin, pinErr)}
                  {pinInput('ga-pin2', 'pin2', GA_T.pinConfirm, pin2Err)}
                </div>
              </FlowSection>
              </div>
              <FlowFooter>
                {backBtn(onChangeCarrier)}
                <div className="flex-1" />
                <BtnPrimary onClick={submitF1}>{GA_T.btnNext}</BtnPrimary>
              </FlowFooter>
            </div>
          )}

          {/* 03 DEVICE INFORMATION — F2 (+ F3) */}
          {step === 3 && (
            <div className="anim-in">
              <div className="grid grid-cols-2 gap-5 items-stretch">
              <FlowSection num={1} sub="Dial *#06# to find the IMEI · ZIP sets the service area." title={<span className="inline-flex items-center gap-2">{GA_T.devTitle}<Flag name={'deviceChecked = ' + deviceChecked} /></span>}>
                <div className="grid grid-cols-1 gap-y-3">
                  <div>
                    <Lbl htmlFor="ga-imei" extra={<a href={GA_LINKS.byod} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.06em] text-qp-red hover:underline focus-visible:ring-2 focus-visible:ring-qp-red rounded">{GA_T.validateImei}<span className="w-3 h-3 inline-flex">{GAIco.ext}</span><span className="sr-only">(opens in a new tab)</span></a>}>{GA_T.imei}</Lbl>
                    <FieldInput id="ga-imei" mono inputMode="numeric" autoComplete="off" maxLength={15} value={imei} aria-invalid={!!(dTouch.imei && imeiErr)} aria-describedby="ga-imei-e"
                      onChange={e => editImeiZip(setImei, digits(e.target.value, 15))} onBlur={() => setDTouch(t => ({ ...t, imei: true }))} onKeyDown={onEnter(deviceAction)} />
                    <Err id="ga-imei-e" show={dTouch.imei} msg={imeiErr} />
                  </div>
                  <div>
                    <Lbl htmlFor="ga-zip">{GA_T.zip}</Lbl>
                    <FieldInput id="ga-zip" mono inputMode="numeric" autoComplete="off" maxLength={5} value={zip} aria-invalid={!!(dTouch.zip && zipErr)} aria-describedby="ga-zip-e"
                      onChange={e => editImeiZip(setZip, digits(e.target.value, 5))} onBlur={() => setDTouch(t => ({ ...t, zip: true }))} onKeyDown={onEnter(deviceAction)} />
                    <Err id="ga-zip-e" show={dTouch.zip} msg={zipErr} />
                  </div>
                </div>
              </FlowSection>

              {deviceChecked && (
                <FlowSection num={2} className="anim-in" sub="SIM type, then a new line or porting an existing number." title={<span className="inline-flex items-center gap-2">Connectivity{flow === 'esim' && chip('eSIM')}<Flag name={'flow = ' + flow} /></span>}>
                  <div>
                    <div className="flex items-end gap-5 flex-wrap">
                      {bothCompatible && (
                        <div>
                          <div className="flex items-center gap-2 mb-1.5"><span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">SIM type</span><Flag name="bothCompatible" /></div>
                          <Seg options={[{ value: 'esim', label: GA_T.esim }, { value: 'psim', label: GA_T.physical }]} value={flow}
                            onChange={v => { if (v !== flow) { setFlow(v); setNetwork(''); setSim(''); setSimCarrier(''); } }} />
                        </div>
                      )}
                      {showNumberType && (
                        <div>
                          <div className="flex items-center gap-2 mb-1.5"><span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Number type</span><Flag name={'GenMobileEsimForPortIsEnabled = ' + tw.esimPortFlag} /></div>
                          <Seg options={[{ value: false, label: GA_T.newNumber }, { value: true, label: GA_T.porting }]} value={isPort} onChange={v => setUi('isPort', v)} />
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 mt-4">
                      {flow === 'psim' && (
                        <div>
                          <Lbl htmlFor="ga-sim" extra={<Flag name='flow = "psim"' />}>{GA_T.sim}</Lbl>
                          <FieldInput id="ga-sim" mono inputMode="numeric" autoComplete="off" maxLength={20} value={sim} aria-invalid={!!(dTouch.sim && simErr)} aria-describedby="ga-sim-e"
                            onChange={e => setSim(digits(e.target.value, 20))} onBlur={() => setDTouch(t => ({ ...t, sim: true }))} onKeyDown={onEnter(deviceAction)} />
                          <Err id="ga-sim-e" show={dTouch.sim} msg={simErr} />
                        </div>
                      )}
                      {flow === 'esim' && (
                        <div>
                          <Lbl htmlFor="ga-net" extra={<Flag name='flow = "esim"' />}>{GA_T.network}</Lbl>
                          <div className="relative">
                            <select id="ga-net" value={network} onChange={e => setNetwork(e.target.value)} className={selCls}>
                              <option value="" disabled>{GA_T.network}</option>
                              {carrierList.map(c => <option key={c.value} value={c.value}>{c.text}</option>)}
                            </select><Caret />
                          </div>
                          {carrierList.length === 0 && <FieldHint>No eSIM networks returned for this device.</FieldHint>}
                        </div>
                      )}
                    </div>
                  </div>
                </FlowSection>
              )}
              </div>

              {deviceChecked && isPort && (
                <div className="grid grid-cols-2 gap-5 items-stretch mt-4 anim-in">
                <FlowSection num={3} sub="The number being ported in and who it's registered to." title={<span className="inline-flex items-center gap-2">Current Number &amp; Owner<Flag name="isPort" /><Flag name={'isValidPort = ' + isValidPort} /></span>}>
                  <div className="grid grid-cols-1 gap-y-3">
                    {portField('phoneNumber', GA_T.phone, { num: true, max: 10 })}
                    {portField('firstName', GA_T.first)}
                    {portField('lastName', GA_T.last)}
                  </div>
                </FlowSection>
                <FlowSection num={4} title="Account Credentials" sub="Required by the losing carrier to release the number.">
                  <div className="grid grid-cols-1 gap-y-3">
                    {portField('accountNumber', GA_T.account, { num: true, max: 20 })}
                    {portField('pin', GA_T.portPin, { num: true, max: 10 })}
                    {portField('address', GA_T.address)}
                  </div>
                </FlowSection>
                </div>
              )}
              <FlowFooter>
                {backBtn(() => setStep(2))}
                <div className="flex-1" />
                <BtnPrimary disabled={!isValid} onClick={nextPhase2}>{GA_T.next}</BtnPrimary>
              </FlowFooter>
            </div>
          )}

          {/* 04 PLAN SELECTION — F4 + F5 */}
          {step === 4 && (
            <div className="anim-in">
              <div className="flex items-center gap-2.5 mb-1">
                <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{GA_T.planTitle}</h3>
                {chip(flow === 'esim' ? 'eSIM' : 'SIM')}
              </div>
              <div className="text-[12px] text-text-2 mb-4">{GA_T.planSub}</div>
              {plans.length === 0 ? (
                <div role="status">{React.createElement(DS.VEmptyState, { icon: <span className="w-12 h-12 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.plan}</span>, title: '[Empty products copy — pending approval]', action: <BtnPrimary onClick={() => setStep(3)}>{tr.back}</BtnPrimary> })}</div>
              ) : (<>
                <PayAheadBar className="mb-4" labelId="ga-pa-lbl" title={GA_T.payAheadQ} sub={GA_T.chooseMonths} flag={<Flag name={'additionalMonths = ' + months} />} options={GA_PAY_AHEAD} value={months} onChange={v => setMonths(v)} />
                <div className="grid grid-cols-3 gap-3 items-stretch">
                  {plans.map(p => (
                    <window.PlanCardDetailed key={p.id} plan={gmPlanShape(p, suffix, 0, null)} selected={selCode === p.carrierProductCode}
                      onSelect={() => pickPlan(p.carrierProductCode)} onDetails={(sp) => setDetails(sp._raw || p)} />
                  ))}
                </div>
                {selectedPlan && (() => {
                  const m = months + 1, full = selPlan.amount * m, save = Math.max(0, full - selectedPlan.amount);
                  const row = 'flex justify-between items-center gap-4';
                  return (
                    <div aria-live="polite" className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4 space-y-1.5 text-[12px] text-text-2">
                      {months > 0 && <div className={row}><span>{gmMoney(selPlan.amount)} × {m} months</span><span className="font-mono tabular-nums">{gmMoney(full)}</span></div>}
                      {save > 0 && <div className={row + ' text-qp-sage font-semibold'}><span>Multi-month discount</span><span className="font-mono tabular-nums">−{gmMoney(save)}</span></div>}
                      <div className={row + ' text-[13px] font-bold text-text-1' + (months > 0 ? ' pt-2 mt-1 border-t border-border-soft' : '')}><span>Due today{months > 0 && <span className="font-normal text-text-3 ml-1">({m} months)</span>}</span><span className="font-mono tabular-nums">{gmMoney(selectedPlan.amount)}</span></div>
                    </div>
                  );
                })()}
                {selectedPlan && (
                  <div className="mt-4 anim-in">
                    <div className="flex items-center gap-2 mb-1.5"><Flag name={'disclaimerReadToUser = ' + disc} /></div>
                    <Disclosure head={GA_T.discHead(fmtPrice(selectedPlan.amount))} acked={disc} onAck={setDisc} label={GA_T.discAck}
                      body={<>
                        <span className="block">{(selectedPlan.disclaimer || '').trim()}</span>
                        <span className="block mt-2">{GA_T.discTerms} <a href={GA_LINKS.terms} target="_blank" rel="noopener noreferrer" className="text-qp-red font-semibold hover:underline">{GA_T.discLink}</a></span>
                      </>} />
                  </div>
                )}
              </>)}
              <FlowFooter>
                {backBtn(() => setStep(3))}
                <div className="flex-1" />
                {plans.length > 0 && <BtnPrimary disabled={!selectedPlan || !disc} onClick={() => { setTerms(false); setStep(5); }}>{GA_T.continue}</BtnPrimary>}
              </FlowFooter>
            </div>
          )}

          {/* 05 REVIEW & ACCEPT — F6 + cart summary */}
          {step === 5 && selectedPlan && (
            <div className="anim-in">
              <div className="grid grid-cols-2 gap-3 mb-5">
                <GAReviewCard label="Carrier">
                  <div className="flex items-center gap-2"><CarrierLogo id={carrierObj.id} size={28} radius={6} /><span>{carrierObj.name}</span></div>
                </GAReviewCard>
                <GAReviewCard label={GA_T.ratePlan} onOpen={() => { setTerms(false); setStep(4); }} sub={months > 0 ? null : `${GA_T.product} ${gaMoney(selectedPlan.amount)}`}
                  extra={months > 0 && (() => {
                    const m = months + 1, full = selPlan.amount * m, save = Math.max(0, full - selectedPlan.amount);
                    const row = 'flex justify-between items-center gap-4';
                    return (
                      <div className="mt-2.5 pt-2.5 border-t border-border-soft space-y-1 text-[11.5px] text-text-2">
                        <div className={row}><span>{gaMoney(selPlan.amount)} × {m} months</span><span className="font-mono tabular-nums">{gaMoney(full)}</span></div>
                        {save > 0 && <div className={row + ' text-qp-sage font-semibold'}><span>Multi-month discount</span><span className="font-mono tabular-nums">−{gaMoney(save)}</span></div>}
                        <div className={row + ' text-[12.5px] font-bold text-text-1'}><span>{GA_T.product.replace(/:\s*$/, '')}</span><span className="font-mono tabular-nums">{gaMoney(selectedPlan.amount)}</span></div>
                      </div>
                    );
                  })()}>{selectedPlan.name}</GAReviewCard>
                {isPort ? (
                  <GAReviewCard label="Number" sub={`${GA_T.porting} · ${GA_T.zip} ${zip}`} mono>{gaFmtPhone(port.phoneNumber)}</GAReviewCard>
                ) : (
                  <GAReviewCard label="Number" sub={`${GA_T.newNumber} · ${GA_T.zip} ${zip}`}>Assigned at activation</GAReviewCard>
                )}
                <GAReviewCard label="SIM / Device" subMono={`${GA_T.imei} ${imei}`} mono>
                  {flow === 'esim' ? 'eSIM' : (sim || '-')}
                </GAReviewCard>
                <div className="col-span-2">
                  <GAReviewCard label={GA_T.location} onEdit={() => { setTerms(false); setStep(2); }}>{acct.city}, {acct.state}</GAReviewCard>
                </div>
                {isPort && (
                  <div className="col-span-2">
                    <GAReviewCard label={<span className="inline-flex items-center gap-2">Port-In Details<Flag name="isPort" /></span>} onEdit={() => { setTerms(false); setStep(3); }}
                      extra={
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                          {[[GA_T.phone, gaFmtPhone(port.phoneNumber), true], ['Name', `${port.firstName} ${port.lastName}`], [GA_T.account, port.accountNumber, true], [GA_T.portPin, port.pin, true], [GA_T.address, port.address]].map(([l, v, m]) => (
                            <div key={l} className={'min-w-0' + (l === GA_T.address ? ' col-span-2' : '')}>
                              <div className="text-[11px] text-text-2">{String(l).replace(/:\s*$/, '')}</div>
                              <div className={'text-[13px] font-semibold text-text-1 break-words' + (m ? ' font-mono tabular-nums' : '')}>{v || '—'}</div>
                            </div>
                          ))}
                        </div>
                      } />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-3">
                <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5" aria-live="polite">
                  <div className="flex justify-between text-[12px] text-text-2"><span>Payment</span><span className="font-mono tabular-nums">{gaMoney(selectedPlan.amount)}</span></div>
                  <div className="flex justify-between text-[12px] text-text-2"><span>Fee</span><span className="font-mono tabular-nums">{gaMoney(selectedPlan.fee || 0)}</span></div>
                  <div className="flex justify-between pt-2 mt-1 border-t border-border-soft text-[14px] font-bold text-text-1"><span>{GA_T.total}</span><span className="font-mono tabular-nums">{gaMoney(selectedPlan.amount + (selectedPlan.fee || 0))}</span></div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1.5"><Flag name={'termsAccepted = ' + terms} /></div>
                  <Disclosure review terms="" acked={terms} onAck={setTerms} label={GA_T.termsAck} />
                </div>
              </div>
              <FlowFooter>
                {backBtn(() => { setTerms(false); setStep(4); })}
                <div className="flex-1" />
                <BtnPrimary disabled={!terms} onClick={sendToCart}>{GA_T.sendToCart} · {gaMoney(selectedPlan.amount)}</BtnPrimary>
              </FlowFooter>
            </div>
          )}
        </FlowCard>

        {tw.bannerFlag && (
          <div className="mt-4">
            <div className="flex items-center gap-2 mb-1.5"><span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Promo banner</span><Flag name="DynamicSmallBannerIsEnabled" /></div>
            <div style={{ height: 96 }}>{React.createElement('image-slot', { id: 'ga-small-banner', shape: 'rounded', radius: '12', placeholder: 'Small banner (E7 get-small-banners)', style: { width: '100%', height: '100%' } })}</div>
          </div>
        )}

        {dialog === 'blocked' && ReactDOM.createPortal(React.createElement(DS.VConfirmDrawer, {
          visible: true, position: 'right',
          header: <span className="inline-flex items-center gap-2.5"><span className="w-[18px] h-[18px] inline-flex text-qp-red">{GAIco.ban}</span>{GA_T.blTitle}<Flag name="blocked" /></span>,
          onCancel: () => { setDialog(null); setImei(''); setPendingInfo(null); },
          footer: ({ cancel }) => React.createElement(DS.VButton, { buttonType: 'button', severity: 'primary', customClass: 'w-full', label: GA_T.blBtn, onClick: cancel }),
        }, <p role="alert" className="text-[13px] text-text-2 leading-relaxed m-0">{GA_T.blMsg}</p>), document.getElementById('stage'))}
        {dialog === 'locked' && ReactDOM.createPortal(React.createElement(DS.VConfirmDrawer, {
          visible: true, position: 'right', cancelLabel: GA_T.clCancel, confirmLabel: GA_T.clProceed,
          header: <span className="inline-flex items-center gap-2.5"><span className="w-[18px] h-[18px] inline-flex text-[#8A6A00]">{Icon.warning}</span>{GA_T.clTitle}<Flag name="carrierLocked" /></span>,
          onCancel: () => { setDialog(null); setPendingInfo(null); resetCheck(); },
          onConfirm: () => { const i = pendingInfo; setDialog(null); setPendingInfo(null); finishCheck(i); },
        }, <p role="alert" className="text-[13px] text-text-2 leading-relaxed m-0">{GA_T.clMsg}</p>), document.getElementById('stage'))}
        {details && (
          <window.PlanDetailsDrawer plan={gmPlanShape(details, suffix, 0, null)} carrier={carrierObj} isSelected={selCode === details.carrierProductCode}
            onClose={() => setDetails(null)}
            onSelect={() => { if (selCode === details.carrierProductCode) { setSelCode(null); setDisc(false); } else pickPlan(details.carrierProductCode); setDetails(null); }} />
        )}

        {loaderMsg && DS.VLoader && ReactDOM.createPortal(
          <div className="absolute inset-0 z-[90]" role="status" aria-live="polite">{React.createElement(DS.VLoader, { visible: true, message: loaderMsg })}</div>, document.getElementById('stage'))}

        {toasts.length > 0 && (
          <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
            {toasts.map(t => DS.VToast ? <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div> : null)}
          </div>
        )}

        {showTweaksBtn && (
          <button onClick={() => setTwOpen(v => !v)} title="GenMobile Activation flows" aria-label="GenMobile Activation flows" aria-expanded={twOpen}
            className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
            <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
          </button>
        )}
        {showTweaksBtn && twOpen && (
          <GAFlowsPanel tw={tw} setTw={setTw} ui={ui} setUi={setUi} onClose={() => setTwOpen(false)}
            onReset={() => { setTwState({ ...GA_TWEAK_DEFAULTS }); setMonths(0); setDisc(false); setTerms(false); }} />
        )}
      </div>
    </GMAnnotCtx.Provider>
  );
}

function GAReviewCard({ label, children, sub, sub2, subMono, mono, onEdit, onOpen, extra }) {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4 h-full">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{label}</div>
        {onEdit && <button type="button" onClick={onEdit} title="Edit" aria-label="Edit" className="w-8 h-8 -mt-2 -mr-2 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red flex-shrink-0 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.edit}</span></button>}
        {onOpen && <button type="button" onClick={onOpen} title="Change" aria-label="Change" className="w-8 h-8 -mt-2 -mr-2 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red flex-shrink-0 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex -rotate-90">{Icon.chevronDown}</span></button>}
      </div>
      {children != null && children !== false && <div className={'text-[15px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>}
      {sub && <div className="text-[11px] text-text-2 mt-1">{sub}</div>}
      {sub2 && <div className="text-[11px] text-text-2 mt-0.5">{sub2}</div>}
      {subMono && <div className="text-[11px] text-text-2 mt-1 font-mono first:mt-0">{subMono}</div>}
      {extra}
    </div>
  );
}

Object.assign(window, { GenMobileActivation, GAReviewCard });
