// Cricket Activation — 4-step wizard (Account, Device, Plan, Review) that ends
// by adding each line to the shared POS Cart, exactly like the AT&T Activation
// flow (Activation.commit() → onCancel()). No separate payment or confirmation
// screen — checkout, receipt, and eSIM/port notes all flow through the existing
// Cart → PayDrawer → receipt pipeline, same as every other carrier.

function genPhone() {
  const npa = ['305','786','954','561'][Math.floor(Math.random()*4)];
  const nxx = 200 + Math.floor(Math.random()*700);
  const line = 1000 + Math.floor(Math.random()*9000);
  return `${npa}${nxx}${line}`;
}
function fmtPhone(d) {
  d = (d||'').replace(/\D/g,'').slice(0,10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0,3)}) ${d.slice(3)}`;
  return `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`;
}
function formatSim(s) { return (s||'').replace(/\D/g,'').slice(0,20).replace(/(.{4})/g, '$1 ').trim(); }
// eSIM fee = esimCompensation, server-supplied via GET /esim/get-compensation
// (legacy store default 0). Not a hardcoded amount — demo simulates the fetch.
function ckFetchEsimCompensation() { return new Promise(res => setTimeout(() => res(CRICKET_ESIM_FEE), 300)); }
function calcCricketTotals(lines, esimCompensation = 0) {
  let planTotal = 0, esimFee = 0, addonOnce = 0, addonMrc = 0;
  lines.forEach(l => {
    planTotal += l.plan.price;
    if (l.simType === 'esim') esimFee += esimCompensation;
    (l.addons || []).forEach(a => {
      const ad = CRICKET_ADDONS.find(x => x.id === a.addonId);
      if (!ad) return;
      const amt = ad.rate * (a.qty || 1);
      if (ad.billing === 'onetime') addonOnce += amt; else addonMrc += amt;
    });
  });
  return { planTotal, esimFee, addonOnce, addonMrc, total: +(planTotal + esimFee + addonOnce + addonMrc).toFixed(2) };
}

function CricketActivation({ tr, lang, dealer, mode = 'new', prefillAccount, showTweaksBtn, onCancel, onChangeCarrier, onAdd }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'cricket');
  const inv = useInventory();

  const [step, setStep] = React.useState(1); // 1-4
  const [existingLookup, setExistingLookup] = React.useState(prefillAccount
    ? { acct: prefillAccount.accountNumber, phone: prefillAccount.phone, found: true, currentPlanId: (PLANS.cricket.find(p => p.name === prefillAccount.planName) || PLANS.cricket[0]).id }
    : { acct: '', phone: '', found: false, currentPlanId: null });
  const [cust, setCust] = React.useState({ first: '', last: '', email: '', phone: '', address: '', city: '', state: '', zip: '', language: 'English' });
  const [lines, setLines] = React.useState([]);

  // In-progress line fields (steps 2-3)
  const [imei, setImei] = React.useState('');
  const [deviceUnit, setDeviceUnit] = React.useState(null);
  const [simType, setSimType] = React.useState('physical');
  const [sim, setSim] = React.useState('');
  const [isPort, setIsPort] = React.useState(false);
  const [port, setPort] = React.useState({ carrier: '', phone: '', billingAcct: '', ssn: '', pin: '', zip: '' });
  const [portElig, setPortElig] = React.useState('idle'); // idle|checking|eligible|ineligible
  const [plan, setPlan] = React.useState(null);
  const [detailsPlan, setDetailsPlan] = React.useState(null);
  const [addons, setAddons] = React.useState([]); // [{addonId, qty}]

  const [autopay, setAutopay] = React.useState(false);
  const [tcAck, setTcAck] = React.useState(false);
  const [tcOpen, setTcOpen] = React.useState(false);
  const [tcAckOpen, setTcAckOpen] = React.useState(false);
  const [csaAck, setCsaAck] = React.useState(false);
  const [mktLang, setMktLang] = React.useState('en'); // Cricket promotional messages language
  const [csaOpen, setCsaOpen] = React.useState(false);
  const [plan55Ack, setPlan55Ack] = React.useState(false);
  const [rateMsgAck, setRateMsgAck] = React.useState(false);
  const [rateMsgOpen, setRateMsgOpen] = React.useState(false);
  const [removeConfirmIdx, setRemoveConfirmIdx] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [addLineAsk, setAddLineAsk] = React.useState(false);
  const [openLines, setOpenLines] = React.useState(() => new Set());
  React.useEffect(() => { setOpenLines(new Set([lines.length - 1])); }, [lines.length]);
  const [sentLineIds, setSentLineIds] = React.useState(() => new Set());
  const [acctSent, setAcctSent] = React.useState(false);

  React.useEffect(() => { if (!toast) return; const t0 = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t0); }, [toast]);
  React.useEffect(() => { setPlan55Ack(false); }, [plan?.id]);
  React.useEffect(() => {
    if (deviceUnit) { if (deviceUnit.esim) { setSimType('esim'); setSim(''); } else setSimType('physical'); }
  }, [deviceUnit]);
  const [flow, setFlowState] = React.useState({ caBranch: (dealer?.branchState || 'FL') === 'CA', rateMsgFlag: true, portOutcome: 'random' });
  const setFlow = (key, val) => setFlowState(f => ({ ...f, [key]: val }));
  const [twOpen, setTwOpen] = React.useState(false);
  const branchState = flow.caBranch ? 'CA' : 'FL';
  const zipLocked = lines.length >= 1;
  const maxLines = 9;

  const [editIdxEarly, setEditIdxEarly] = React.useState(null);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cust.email.trim());
  const custOk = mode === 'existing'
    ? (existingLookup.found)
    : (cust.first && cust.last && emailOk && cust.phone.replace(/\D/g,'').length === 10 && cust.address && cust.city && cust.state && cust.zip.length === 5);

  const imeiOk = imei.replace(/\D/g,'').length === 15 && !lines.some((l, i) => l.imei === imei && i !== editIdxEarly);
  const simOk = simType === 'esim' || (sim.replace(/\D/g,'').length >= 19 && sim.replace(/\D/g,'').length <= 20 && !lines.some((l, i) => l.sim === sim && i !== editIdxEarly));
  const portOk = !isPort || (portElig === 'eligible' && port.carrier && port.billingAcct && port.pin && port.ssn.length === 4 && port.zip.length === 5);
  // Auto-runs a simulated port-eligibility check as soon as the full 10-digit
  // number to port is entered — no separate "Check eligibility" button.
  React.useEffect(() => {
    if (!isPort) { setPortElig('idle'); return; }
    const digits = port.phone.replace(/\D/g,'');
    if (digits.length !== 10) { setPortElig('idle'); return; }
    setPortElig('checking');
    const t = setTimeout(() => {
      if (flow.portOutcome === 'eligible') { setPortElig('eligible'); return; }
      if (flow.portOutcome === 'ineligible') { setPortElig('ineligible'); return; }
      const lastDigit = parseInt(digits.slice(-1) || '0', 10);
      setPortElig(lastDigit % 5 === 0 ? 'ineligible' : 'eligible');
    }, 900);
    return () => clearTimeout(t);
  }, [port.phone, isPort, flow.portOutcome]);
  const deviceOk = imeiOk && simOk && portOk;
  const planOk = !!plan;

  const [esimCompensation, setEsimCompensation] = React.useState(0);
  React.useEffect(() => { let live = true; ckFetchEsimCompensation().then(v => { if (live) setEsimCompensation(+v || 0); }).catch(() => {}); return () => { live = false; }; }, []);
  const totals = calcCricketTotals(lines, esimCompensation);

  const canComplete = tcAck && csaAck && lines.length > 0;
  const reviewAgreementsAccepted = [tcAck, csaAck].filter(Boolean).length;
  // newRatePlansMessagingIsEnabled — runtime flag (fetched from API in production);
  // simulated true here. Gates the Rate Plan Acknowledgment dialog before a line commits.
  const newRatePlansMessagingIsEnabled = flow.rateMsgFlag;

  const resetLineFields = () => {
    setImei(''); setDeviceUnit(null); setSimType('physical'); setSim('');
    setIsPort(false); setPort({ carrier:'', phone:'', billingAcct:'', ssn:'', pin:'', zip:'' }); setPortElig('idle');
    setPlan(null); setAddons([]); setRateMsgAck(false);
  };

  // editIdx: index of the line being edited (Back from Review or the line's
  // edit button). Committing replaces that line in place; only "Add Additional
  // Line" (editIdx === null) appends a new one.
  const editIdx = editIdxEarly;
  const setEditIdx = setEditIdxEarly;
  const [editingCustomer, setEditingCustomer] = React.useState(false);
  const commitCurrentLine = () => {
    const prev = editIdx != null ? lines[editIdx] : null;
    const l = {
      id: prev ? prev.id : 'L' + Date.now(),
      imei, sim, simType, deviceUnit, isPort, port: isPort ? { ...port } : null,
      plan, addons: [...addons],
      phone: isPort ? port.phone : (prev && !prev.isPort ? prev.phone : genPhone()),
    };
    if (prev) setLines(arr => arr.map((x, i) => (i === editIdx ? l : x)));
    else setLines(arr => [...arr, l]);
    setEditIdx(null);
    resetLineFields();
    return l;
  };

  const goPlanToReview = () => {
    if (newRatePlansMessagingIsEnabled && !rateMsgAck) {
      setRateMsgOpen(true);
      return;
    }
    commitCurrentLine();
    setStep(4);
  };

  const addAdditionalLine = () => {
    if (lines.length >= maxLines) { setToast({ kind: 'maxLines', msg: L('Sorry! You already have the maximum amount of lines (9).', '¡Lo siento! Ya tiene el máximo de líneas (9).') }); return; }
    resetLineFields(); setEditIdx(null);
    setStep(2);
  };

  const editLine = (idx, toStep = 2) => {
    const l = lines[idx];
    if (!l) return;
    setImei(l.imei); setDeviceUnit(l.deviceUnit); setSimType(l.simType); setSim(l.sim);
    setIsPort(l.isPort); setPort(l.port || { carrier:'', phone:'', billingAcct:'', ssn:'', pin:'', zip:'' }); setPortElig(l.isPort ? 'eligible' : 'idle');
    setPlan(l.plan); setAddons(l.addons || []);
    setEditIdx(idx);
    setStep(toStep);
  };

  const removeLine = (idx) => {
    if (lines.length === 1) { setRemoveConfirmIdx(idx); return; }
    if (editIdx != null) setEditIdx(null);
    setLines(arr => arr.filter((_, i) => i !== idx));
  };
  const confirmRemoveLast = () => {
    setLines([]); resetLineFields(); setEditIdx(null); setStep(1);
    setCust({ first:'', last:'', email:'', phone:'', address:'', city:'', state:'', zip:'', language:'English' });
    setRemoveConfirmIdx(null); setAutopay(false); setTcAck(false); setCsaAck(false); setPlan55Ack(false); setRateMsgAck(false);
  };

  // Add every line to the shared POS cart — same pattern as Activation.commit():
  // account rows are informational, the plan row carries the price, and the
  // rest (SIM/IMEI/port/add-ons) ride along as info rows. Checkout, payment,
  // and the receipt all happen afterward in the standard Cart → PayDrawer flow.
  const imei_ify = (s) => (s || '').replace(/\D/g,'').slice(0,15);
  const ensureAcctSent = () => {
    if (acctSent) return;
    if (mode === 'new') {
      const addr = [cust.address, cust.city, cust.state, cust.zip].filter(Boolean).join(', ');
      [['First name', cust.first], ['Last name', cust.last], ['Email', cust.email], ['Phone', fmtPhone(cust.phone)], ['Address', addr]]
        .forEach(([label, value]) => onAdd({ cat: 'account', title: value || '—', sub: label, info: true, icon: Icon.users }));
    } else {
      onAdd({ cat: 'account', title: existingLookup.acct || fmtPhone(existingLookup.phone), sub: L('Existing account', 'Cuenta existente'), info: true, icon: Icon.users });
    }
    setAcctSent(true);
  };
  const sendLineToCart = (l) => {
    if (!l || sentLineIds.has(l.id)) return;
    const lineNum = lines.findIndex(x => x.id === l.id) + 1;
    const group = L(`Line ${lineNum}`, `Línea ${lineNum}`);
    const addonTotal = (l.addons || []).reduce((s, a) => { const ad = CRICKET_ADDONS.find(x => x.id === a.addonId); return ad ? s + ad.rate * (a.qty || 1) : s; }, 0);
    const linePrice = l.plan.price + (l.simType === 'esim' ? esimCompensation : 0) + addonTotal;
    onAdd({ cat: 'activation', group, title: `Cricket · ${l.plan.name}`, sub: 'Plan', price: linePrice, asField: true, icon: Icon.plan, meta: { carrier, plan: l.plan, line: l } });
    onAdd({ cat: 'activation', group, title: l.simType === 'esim' ? 'eSIM' : formatSim(l.sim), sub: l.simType === 'esim' ? 'SIM · eSIM QR will be printed/emailed at checkout' : 'SIM', info: true, icon: Icon.sim });
    onAdd({ cat: 'activation', group, title: imei_ify(l.imei), sub: l.deviceUnit ? `IMEI · from stock (${l.deviceUnit.skuId})` : 'IMEI', info: true });
    onAdd({ cat: 'activation', group, title: fmtPhone(l.phone), sub: l.isPort ? `Porting from ${l.port.carrier} — completes once released` : 'New number', info: true });
    (l.addons || []).forEach(a => { const ad = CRICKET_ADDONS.find(x => x.id === a.addonId); if (ad) onAdd({ cat: 'activation', group, title: ad.name, sub: L('Add-on','Complemento'), note: `${a.qty > 1 ? a.qty + ' × ' : ''}$${(ad.rate * (a.qty || 1)).toFixed(2)}${ad.billing === 'monthly' ? '/mo' : ''}`, info: true }); });
    if (inv && l.deviceUnit) inv.assignUnit(l.deviceUnit.skuId, l.deviceUnit.serial, `CKT ${cust.last || 'ADDLINE'}`);
    setSentLineIds(s => new Set([...s, l.id]));
  };
  const addToCart = () => {
    ensureAcctSent();
    lines.forEach(sendLineToCart);
    onCancel();
  };

  const steps = [
    { n: 1, label: L('CARRIER','OPERADOR') }, { n: 2, label: L('ACCOUNT','CUENTA') }, { n: 3, label: L('DEVICE','EQUIPO') }, { n: 4, label: L('PLAN','PLAN') },
    { n: 5, label: L('REVIEW','REVISAR') },
  ];

  return (
    <div>
      <FlowHead onBack={onCancel} title={L('Activation','Activación')}
        sub={L('Activate a new Cricket line','Active una línea Cricket nueva')}
        step={step + 1} steps={steps}
        carrierId="cricket" onChangeCarrier={onChangeCarrier} tr={tr} />

      {branchState === 'CA' && step === 1 && (
        <div className="mb-4 flex items-start gap-2.5 bg-qp-orange/10 border border-qp-orange/25 rounded-xl p-3.5 anim-in">
          <span className="w-[18px] h-[18px] inline-flex text-qp-orange flex-shrink-0 mt-0.5">{Icon.shield}</span>
          <div className="text-[12px] text-text-1 leading-snug">
            <b>{L('California Privacy Notice (CCPA):', 'Aviso de Privacidad de California (CCPA):')}</b> {L('Customer data collected in this transaction is subject to CCPA rights — access, deletion, and opt-out of sale.', 'Los datos recopilados en esta transacción están sujetos a los derechos de la CCPA: acceso, eliminación y exclusión de venta.')}
          </div>
        </div>
      )}

      <FlowCard>
        {step === 1 && (
          <div className="anim-in">
            {mode === 'existing' ? (
              <FlowSection num={1} title={L('Find Customer','Buscar Cliente')} sub={L('Look up the account this line will be added to.','Busque la cuenta a la que se agregará esta línea.')}>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <FieldLabel>{L('Billing account number','Número de cuenta')}</FieldLabel>
                    <FieldInput mono placeholder="CKT-ACCT-482910" value={existingLookup.acct} onChange={e => setExistingLookup(x => ({ ...x, acct: e.target.value, found: false }))} />
                  </div>
                  <div>
                    <FieldLabel>{L('Phone on account','Teléfono en la cuenta')}</FieldLabel>
                    <FieldInput mono placeholder="(305) 555-0198" value={fmtPhone(existingLookup.phone)} onChange={e => setExistingLookup(x => ({ ...x, phone: e.target.value.replace(/\D/g,'').slice(0,10), found: false }))} />
                  </div>
                </div>
                {!existingLookup.found ? (
                  <BtnGhost className="mt-3" disabled={!existingLookup.acct && !existingLookup.phone} onClick={() => setExistingLookup(x => ({ ...x, found: true, currentPlanId: PLANS.cricket[0].id }))}>
                    <span className="w-4 h-4 inline-flex">{Icon.lookup}</span><span>{L('Find customer','Buscar cliente')}</span>
                  </BtnGhost>
                ) : (
                  <div className="mt-3 flex items-center gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-lg p-3 anim-in">
                    <div className="w-7 h-7 rounded-full bg-qp-sage text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.check}</span></div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-1">{L('Customer found — Maria Delgado','Cliente encontrado — Maria Delgado')}</div>
                      <div className="text-[11px] text-text-2 mt-0.5">{L('Current plan on file:','Plan actual en archivo:')} {PLANS.cricket[0].name}</div>
                    </div>
                  </div>
                )}
              </FlowSection>
            ) : (
              <>
              <FlowGrid>
                <FlowSection num={1} title={L('Customer Details','Datos del Cliente')} sub={L('Used for account creation and receipt.','Se usa para crear la cuenta y el recibo.')}>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><FieldLabel>{L('First name','Nombre')}</FieldLabel><FieldInput value={cust.first} onChange={e => setCust({...cust, first:e.target.value})} /></div>
                    <div><FieldLabel>{L('Last name','Apellido')}</FieldLabel><FieldInput value={cust.last} onChange={e => setCust({...cust, last:e.target.value})} /></div>
                  </div>
                  <FieldLabel className="mt-3">{L('Email','Correo electrónico')}</FieldLabel>
                  <FieldInput type="email" placeholder="name@example.com" value={cust.email} onChange={e => setCust({...cust, email:e.target.value})} />
                  {cust.email.length > 0 && !emailOk && (
                    <div className="mt-1.5 text-[11px] text-qp-red font-semibold">{L('Enter a valid email address.','Ingrese un correo electrónico válido.')}</div>
                  )}
                  <FieldLabel className="mt-3">{L('Phone','Teléfono')}</FieldLabel>
                  <FieldInput mono placeholder="(305) 555-0198" value={fmtPhone(cust.phone)} onChange={e => setCust({...cust, phone: e.target.value.replace(/\D/g,'').slice(0,10)})} />
                </FlowSection>
                <FlowSection num={2} title={L('Service Address','Dirección de Servicio')} sub={L('For tax; ZIP locks after first line','Para impuestos; ZIP se bloquea tras 1ª línea')}>
                  <FieldLabel>{L('Street address','Dirección')}</FieldLabel>
                  <FieldInput placeholder="123 Main St, Apt 4" value={cust.address} onChange={e => setCust({...cust, address:e.target.value})} />
                  <FieldLabel className="mt-3">{L('City','Ciudad')}</FieldLabel>
                  <FieldInput placeholder="Miami" value={cust.city} onChange={e => setCust({...cust, city:e.target.value})} />
                  <div className="grid grid-cols-2 gap-2.5 mt-3">
                    <div>
                      <FieldLabel>{L('State','Estado')}</FieldLabel>
                      <div className="relative">
                        <select value={cust.state} onChange={e => setCust({...cust, state: e.target.value})}
                          className="w-full h-[46px] pl-3 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all">
                          <option value="" disabled>{L('Select…','Seleccionar…')}</option>
                          {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </div>
                    </div>
                    <div>
                      <FieldLabel>ZIP</FieldLabel>
                      <FieldInput mono placeholder="33135" disabled={zipLocked} value={cust.zip} onChange={e => setCust({...cust, zip: e.target.value.replace(/\D/g,'').slice(0,5)})} />
                    </div>
                  </div>
                  {zipLocked && <FieldHint>{L('ZIP is locked — all lines on this order share one account & ZIP.','El código postal está bloqueado — todas las líneas comparten cuenta y código postal.')}</FieldHint>}
                </FlowSection>
              </FlowGrid>
              <div className="mt-4 flex items-start gap-3 px-4 py-3.5 rounded-xl border bg-surface border-border-soft">
                <span className="w-7 h-7 rounded-full bg-qp-moss text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.info}</span></span>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-text-1">{L('Commission eligibility','Elegibilidad de comisión')}</div>
                  <div className="text-[11px] text-text-2 mt-0.5">{L("Only Cricket Wireless SIM's purchased through RT² or RT² approved affiliate are commissionable.","Solo las SIM de Cricket Wireless compradas a través de RT² o un afiliado aprobado por RT² son comisionables.")}</div>
                </div>
              </div>
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="anim-in">
            {lines.length > 0 && <LineChip count={editIdx != null ? editIdx : lines.length} editing={editIdx != null} max={maxLines} lang={lang} />}
            <FlowGrid>
              <FlowSection num={1} title={L('Device IMEI','IMEI del Equipo')} sub={L('Scan, type, or pick from stock · dial *#06#','Escanee, escriba o elija de inventario · marque *#06#')}>
                <window.SerialField kind="device" carrierId="cricket" value={imei} unit={deviceUnit} maxLength={15}
                  label="IMEI" placeholder={L('Search by IMEI, SKU, or device name','Buscar por IMEI, SKU o nombre del equipo')}
                  onChange={(d, u) => { setImei(d); setDeviceUnit(u); }} />
                {imei.replace(/\D/g,'').length === 15 && !imeiOk && (
                  <div className="mt-2 text-[11.5px] text-qp-red font-semibold">{L('IMEI is already in use on another line.','Este IMEI ya está en uso en otra línea.')}</div>
                )}
              </FlowSection>
              <FlowSection num={2} title={L('eSIM','eSIM')} sub={esimCompensation > 0 ? L(`eSIM fee (server-supplied): $${esimCompensation.toFixed(2)}; QR issued at checkout`, `Cargo eSIM (del servidor): $${esimCompensation.toFixed(2)}; QR se emite al cobrar`) : L('No eSIM fee; QR issued at checkout','Sin cargo eSIM; QR se emite al cobrar')}>
                <Seg fullWidth options={[{value:'physical', label:L('No eSIM','Sin eSIM')}, {value:'esim', label:'eSIM'}]}
                  value={simType} onChange={(v) => { if (!deviceUnit) setSimType(v); }} />
                {simType === 'physical' ? (
                  <div className="mt-3">
                    <FieldLabel>{L('SIM (ICCID, 19–20 digits)','SIM (ICCID, 19–20 dígitos)')}</FieldLabel>
                    <window.SerialField kind="sim" carrierId="cricket" value={sim} maxLength={20}
                      label="" placeholder={L('Scan or search SIM stock','Escanee o busque SIM en inventario')}
                      onChange={(d) => setSim(d)} />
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
                  value={isPort} onChange={(v) => setIsPort(v)} />
              </FlowSection>
            </div>

            {isPort && (
              <div className="mt-5">
                <FlowGrid>
                  <FlowSection num={4} title={L('Current Carrier & Number','Operador y Número Actual')} sub={L('The number and carrier being ported','El número y operador a portar')}>
                    <FieldLabel>{L('Current carrier','Operador actual')}</FieldLabel>
                    <div className="relative">
                      <select value={port.carrier} onChange={e => setPort({...port, carrier: e.target.value})}
                        className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all">
                        <option value="" disabled>{L('Select current carrier…','Seleccione operador actual…')}</option>
                        {PORT_CARRIERS.map(name => <option key={name} value={name}>{name}</option>)}
                      </select>
                      <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </div>
                    <FieldLabel className="mt-3">{L('Number to port','Número a portar')}</FieldLabel>
                    <FieldInput mono placeholder="(305) 555-0198" value={fmtPhone(port.phone)} onChange={e => setPort({...port, phone: e.target.value.replace(/\D/g,'').slice(0,10)})} />
                    {portElig === 'checking' && <div className="mt-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-text-2"><span className="w-3.5 h-3.5 rounded-full border-2 border-text-3/30 border-t-text-3 q-spin inline-block" />{L('Checking eligibility…','Verificando elegibilidad…')}</div>}
                    {portElig === 'eligible' && <div className="mt-2">{React.createElement(window.QpayDesignSystem_d083ea.VMessage, { severity: 'success' }, L('Eligible to port','Elegible para portar'))}</div>}
                    {portElig === 'ineligible' && (
                      <div className="mt-2 flex items-start gap-2.5 rounded-xl border p-3" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                        <span className="w-4 h-4 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                        <div>
                          <div className="text-[12.5px] font-bold text-text-1">{L('Not eligible to port','No elegible para portar')}</div>
                          <p className="text-[11.5px] text-text-2 m-0 mt-0.5">{L('This number can’t be ported in right now. Verify the details or try again.','Este número no se puede portar en este momento. Verifique los datos o intente de nuevo.')}</p>
                        </div>
                      </div>
                    )}
                  </FlowSection>
                  <FlowSection num={5} title={L('Account Credentials','Credenciales de Cuenta')} sub={L('Required by the losing carrier to release the number.','Requerido por el operador anterior para liberar el número.')}>
                    <FieldLabel>{L('Account billing number','Número de cuenta de facturación')}</FieldLabel>
                    <FieldInput mono placeholder="12345678" value={port.billingAcct} onChange={e => setPort({...port, billingAcct: e.target.value.replace(/[^a-zA-Z0-9]/g,'')})} />
                    <FieldLabel className="mt-3">{L('Last 4 of SSN','Últimos 4 del SSN')}</FieldLabel>
                    <FieldInput mono placeholder="1234" value={port.ssn} onChange={e => setPort({...port, ssn: e.target.value.replace(/\D/g,'').slice(0,4)})} />
                    <FieldLabel className="mt-3">{L('Pin number','Número de PIN')}</FieldLabel>
                    <FieldInput mono placeholder="••••••" value={port.pin} onChange={e => setPort({...port, pin: e.target.value.replace(/[^a-zA-Z0-9]/g,'')})} />
                    <FieldLabel className="mt-3">{L('Port-In ZIP Code','Código Postal de Portabilidad')}</FieldLabel>
                    <FieldInput mono placeholder="33135" value={port.zip} onChange={e => setPort({...port, zip: e.target.value.replace(/\D/g,'').slice(0,5)})} />
                  </FlowSection>
                </FlowGrid>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="anim-in">
            {lines.length > 0 && <LineChip count={editIdx != null ? editIdx : lines.length} editing={editIdx != null} max={maxLines} lang={lang} />}
            <div className="flex items-center gap-2.5 mb-1">
              <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-0">{L('Select Cricket Plan','Seleccionar Plan Cricket')}</h3>
              {simType === 'esim' && <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-1.5 py-0.5 leading-none">eSIM</span>}
            </div>
            <div className="text-[12px] text-text-2 mb-4">{L(<>You may be able to lower the monthly cost of your wireless service if you are eligible for the federal government’s Affordable Connectivity Program. Visit <a href="https://cricketwireless.com/acp" target="_blank" rel="noopener noreferrer" className="text-qp-red font-semibold hover:underline">cricketwireless.com/acp</a> for details.</>,<>Es posible que pueda reducir el costo mensual de su servicio inalámbrico si es elegible para el Programa de Conectividad Asequible del gobierno federal. Visite <a href="https://cricketwireless.com/acp" target="_blank" rel="noopener noreferrer" className="text-qp-red font-semibold hover:underline">cricketwireless.com/acp</a> para más detalles.</>)}</div>
            <div className="grid grid-cols-3 gap-3 items-stretch">
              {PLANS.cricket.map(p => (
                <window.PlanCardDetailed key={p.id} plan={p} selected={plan?.id === p.id} onSelect={() => setPlan(p)} onDetails={setDetailsPlan} />
              ))}
            </div>

            <AddonsPanel addons={addons} setAddons={setAddons} lang={lang} />
          </div>
        )}

        {step === 4 && (
          <div className="anim-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{L('Review & Accept','Revisar y Aceptar')}</h3>
              <button onClick={() => { setEditingCustomer(true); setStep(1); }} className="text-[11px] font-semibold text-text-2 hover:text-text-1 flex items-center gap-1"><span className="w-3.5 h-3.5 inline-flex">{Icon.edit}</span>{L('Edit account','Editar cuenta')}</button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              {mode === 'existing' ? (
                <div className="col-span-2">
                  <window.ReviewCard label={L('Account','Cuenta')}>
                    {existingLookup.acct || fmtPhone(existingLookup.phone)}
                  </window.ReviewCard>
                </div>
              ) : (
                <React.Fragment>
                  <window.ReviewCard label={L('Customer','Cliente')} sub={`${cust.email} · ${fmtPhone(cust.phone)}`}>
                    {cust.first} {cust.last}
                  </window.ReviewCard>
                  <window.ReviewCard label={L('Service Address','Dirección de Servicio')}>
                    {cust.address}, {cust.city} {cust.state} {cust.zip}
                  </window.ReviewCard>
                </React.Fragment>
              )}
            </div>

            <div className="mb-5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">{L('Lines Information','Información de Líneas')} ({lines.length}/{maxLines})</div>
              <div className="space-y-2.5">
                {lines.map((l, idx) => { const isOpen = openLines.has(idx); const sub = calcCricketTotals([l], esimCompensation).total; return (
                  <div key={l.id} className="bg-surface border border-border-soft rounded-xl overflow-hidden">
                    <div onClick={() => setOpenLines(s => { const n = new Set(s); if (isOpen) n.delete(idx); else n.add(idx); return n; })} className="flex items-center gap-3 p-4 cursor-pointer">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-border-soft px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-text-3 shadow-[0_0_0_3px_rgba(100,100,100,0.18)]" />{L('Line','Línea')} {idx + 1}</span>
                      <div className="flex-1" />
                      <button onClick={(e) => { e.stopPropagation(); editLine(idx); }} title={L('Edit','Editar')} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red"><span className="w-4 h-4 inline-flex">{Icon.edit}</span></button>
                      <button onClick={(e) => { e.stopPropagation(); removeLine(idx); }} title={L('Remove','Eliminar')} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red"><span className="w-4 h-4 inline-flex">{Icon.trash}</span></button>
                      <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0 transition-transform" style={{ transform: isOpen ? 'none' : 'rotate(-90deg)' }}>{Icon.chevronDown}</span>
                    </div>
                    {isOpen && (
                      <div className="px-4 pb-4 space-y-2">
                        <div className="text-[15px] font-semibold text-text-1">{l.plan.name}</div>
                        <div className="text-[11px] text-text-2 font-mono">{fmtPhone(l.phone)} · {l.simType === 'esim' ? 'eSIM' : `SIM ${l.sim.slice(-4).padStart(l.sim.length,'•')}`} · IMEI {l.imei}</div>
                        {l.isPort && <div className="text-[11px] text-qp-sage">{L('Porting from','Portando de')} {l.port.carrier}</div>}
                        <div className="pt-2 mt-1 border-t border-dashed border-border-soft space-y-1">
                          <div className="flex justify-between text-[12px] text-text-2"><span>{l.plan.name}</span><span className="font-mono tabular-nums">${l.plan.price.toFixed(2)}</span></div>
                          {l.simType === 'esim' && esimCompensation > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('eSIM fee','Cargo eSIM')}</span><span className="font-mono tabular-nums">${esimCompensation.toFixed(2)}</span></div>}
                          {(l.addons || []).map(a => { const ad = CRICKET_ADDONS.find(x=>x.id===a.addonId); return ad ? <div key={a.addonId} className="flex justify-between text-[12px] text-text-2"><span>{ad.name}{a.qty > 1 ? ` × ${a.qty}` : ''}</span><span className="font-mono tabular-nums">${(ad.rate * (a.qty || 1)).toFixed(2)}{ad.billing === 'monthly' ? L('/mo','/mes') : ''}</span></div> : null; })}
                          <div className="flex justify-between pt-1.5 mt-0.5 border-t border-border-soft text-[13px] font-bold text-text-1"><span>{L('Line total','Total de línea')}</span><span className="font-mono tabular-nums">${sub.toFixed(2)}</span></div>
                        </div>
                      </div>
                    )}
                  </div>
                ); })}
              </div>
            </div>


            <div className="bg-surface-2 border border-border-soft rounded-xl p-4 mb-4 space-y-1.5">
              <div className="flex justify-between text-[12px] text-text-2"><span>{L('Plans','Planes')} ({lines.length})</span><span className="font-mono tabular-nums">${totals.planTotal.toFixed(2)}</span></div>
              {totals.esimFee > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('eSIM fee','Cargo eSIM')} ({lines.filter(l => l.simType === 'esim').length} × ${esimCompensation.toFixed(2)})</span><span className="font-mono tabular-nums">${totals.esimFee.toFixed(2)}</span></div>}
              {totals.addonOnce > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('Add-ons · one-time','Complementos · único')}</span><span className="font-mono tabular-nums">${totals.addonOnce.toFixed(2)}</span></div>}
              {totals.addonMrc > 0 && <div className="flex justify-between text-[12px] text-text-2"><span>{L('Add-ons · monthly (first month)','Complementos · mensual (primer mes)')}</span><span className="font-mono tabular-nums">${totals.addonMrc.toFixed(2)}</span></div>}
              <div className="flex justify-between pt-2 mt-1 border-t border-border-soft text-[14px] font-bold text-text-1"><span>{L('Total','Total')}</span><span className="font-mono tabular-nums">${totals.total.toFixed(2)}</span></div>
            </div>

            <div className="flex items-start justify-between gap-4 bg-surface-2 border border-border-soft rounded-xl p-4 mb-4">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0 mt-0.5"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-text-1">{L('Enroll in Autopay','Inscribir en AutoPay')}</div>
                  <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('MUST READ: $10/mo AutoPay discount with bank account. Reduced to $5/mo with debit card, and no discount with credit card.','DEBE LEER: Descuento de AutoPay de $10/mes con cuenta bancaria. Se reduce a $5/mes con tarjeta de débito, y sin descuento con tarjeta de crédito.')}</div>
                </div>
              </div>
              <Seg options={[{value:false, label:L('No','No')}, {value:true, label:L('Yes','Sí')}]} value={autopay} onChange={(v) => { setAutopay(v); if (v) setToast({ kind: 'success', msg: L('AUTOPAY ENROLLMENT. Customer will receive a link from Cricket on their device to Enroll.','INSCRIPCIÓN A AUTOPAY. El cliente recibirá un enlace de Cricket en su dispositivo para inscribirse.') }); }} />
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap bg-surface-2 border border-border-soft rounded-xl px-4 py-3 mb-4">
              <div className="min-w-0">
                <span id="cra-mkt-lang-lbl" className="block text-[13px] font-semibold text-text-1">{L('Promotional messages','Mensajes promocionales')}</span>
                <span className="block text-[11.5px] text-text-2 mt-0.5">{L('Language for Cricket offers and promotions','Idioma para ofertas y promociones de Cricket')}</span>
              </div>
              <div className="w-[160px] flex-shrink-0" aria-labelledby="cra-mkt-lang-lbl">
                {React.createElement(window.QpayDesignSystem_d083ea.VSelect, {
                  options: [{ value: 'en', label: L('English','Inglés') }, { value: 'es', label: L('Spanish','Español') }],
                  modelValue: mktLang, onChange: (v) => setMktLang(v || 'en'), fluid: true, ariaLabel: L('Promotional messages language','Idioma de mensajes promocionales')
                })}
              </div>
            </div>

            <Disclosure review acked={tcAck} onAck={setTcAck} terms={L('Terms & Conditions','Términos y Condiciones')} onTerms={() => setTcOpen(true)}
              label={L('I have read the above information to the customer.','He leído la información anterior al cliente.')} />

            {tcAck && (
            <div className="mt-3 bg-surface border border-border-soft rounded-xl overflow-hidden anim-in">
              <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
                <div>
                  <div className="text-[14px] font-bold text-text-1">{L('Agreements - Read Aloud To The Customer','Acuerdos - Leído en Voz Alta al Cliente')}</div>
                  <div className="text-[12px] text-text-2 mt-0.5">{L('Check each box after reading it, or accept everything at once below.','Marque cada casilla después de leerla, o acepte todo a la vez abajo.')}</div>
                </div>
                <div className="text-[11.5px] font-semibold text-text-3 whitespace-nowrap mt-0.5">{L(`${reviewAgreementsAccepted} of 2 accepted`,`${reviewAgreementsAccepted} de 2 aceptados`)}</div>
              </div>
              <div className="border-t border-border-soft divide-y divide-border-soft">
                {[
                  { id: 'tc', label: L('Electronic Delivery of Disclosures','Entrega Electrónica de Divulgaciones'), acked: tcAck, onToggle: () => setTcAck(v => !v), onRead: () => setTcAckOpen(true) },
                  { id: 'csa', label: L('Terms Read to Customer','Términos Leídos al Cliente'), acked: csaAck, onToggle: () => setCsaAck(v => !v), onRead: () => setCsaOpen(true) },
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
                <button type="button" disabled={tcAck && csaAck} onClick={() => { setTcAck(true); setCsaAck(true); }}
                  className="px-3.5 py-2 rounded-lg border border-border-soft text-[12.5px] font-semibold text-text-1 hover:bg-surface-2 disabled:bg-border-strong disabled:text-text-3 disabled:border-border-strong disabled:cursor-not-allowed transition-colors">{L('Accept all 2 agreements','Aceptar los 2 acuerdos')}</button>
              </div>
            </div>
            )}
          </div>
        )}

        <FlowFooter>
          {step > 1 && (
            <BtnGhost onClick={() => { if (step === 4 && lines.length) editLine(editIdx != null ? editIdx : lines.length - 1, 3); else setStep(s => s - 1); }}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
          )}
          <div className="flex-1" />
          {step === 1 && <BtnPrimary disabled={!custOk} onClick={() => { if (editingCustomer && lines.length > 0) { setEditingCustomer(false); setStep(4); } else setStep(2); }}>{editingCustomer && lines.length > 0 ? L('Save & return to Review','Guardar y volver a Revisar') : tr.continue}</BtnPrimary>}
          {step === 2 && <BtnPrimary disabled={!deviceOk} onClick={() => setStep(3)}>{L('Now, Pick A Plan','Ahora, Elija un Plan')}</BtnPrimary>}
          {step === 3 && <BtnPrimary disabled={!planOk} onClick={goPlanToReview}>{L('Review','Revisar')}</BtnPrimary>}
          {step === 4 && (
            <ALNeg onClick={() => { ensureAcctSent(); sendLineToCart(lines[lines.length - 1]); setAddLineAsk(true); setTcAck(true); setCsaAck(true); }}><span className="w-4 h-4 inline-flex">{Icon.plus}</span>{L('Add Additional Line','Agregar Línea Adicional')}</ALNeg>
          )}
          {step === 4 && <BtnPrimary disabled={!canComplete} onClick={addToCart}>{L('Add to cart','Agregar al carrito')} · ${totals.total.toFixed(2)}</BtnPrimary>}
        </FlowFooter>
      </FlowCard>

      {addLineAsk && (
        <div className="absolute inset-0 z-50 grid place-items-center anim-in">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAddLineAsk(false)} />
          <div role="alertdialog" aria-modal="true" aria-labelledby="ck-al-ask" className="relative w-[440px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
            <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
              <span className="w-8 h-8 rounded-lg grid place-items-center text-qp-moss flex-shrink-0 bg-qp-moss/10"><span className="w-[18px] h-[18px] inline-flex">{Icon.plus}</span></span>
              <h3 id="ck-al-ask" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{L('Add another line?','¿Agregar otra línea?')}</h3>
              <button onClick={() => setAddLineAsk(false)} aria-label={L('Close','Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0 -mr-1.5"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
            </div>
            <div className="px-6 py-5">
              <p className="text-[13px] text-text-2 m-0" style={{ textWrap: 'pretty' }}>{L('Continue to add another line to this order, or check out with the lines you’ve already added.','Continúe para agregar otra línea a este pedido, o pague con las líneas que ya agregó.')}</p>
              <label className="mt-4 flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={tcAck && csaAck} onChange={e => { setTcAck(e.target.checked); setCsaAck(e.target.checked); }} className="mt-0.5 w-4 h-4 rounded border-border-strong text-qp-red accent-qp-red focus:ring-[rgba(185,35,29,0.18)] flex-shrink-0" />
                <span className="text-[12px] text-text-2 leading-snug">{L('I confirm the customer agrees to the Terms & Conditions.','Confirmo que el cliente acepta los Términos y Condiciones.')}</span>
              </label>
            </div>
            <div className="px-6 pb-5 flex justify-end gap-2.5">
              <ALNeg onClick={() => { setAddLineAsk(false); addAdditionalLine(); }}>{L('Continue adding line','Continuar agregando línea')}</ALNeg>
              <BtnPrimary autoFocus disabled={!tcAck || !csaAck} onClick={() => { setAddLineAsk(false); addToCart(); }}>{L('Checkout','Finalizar compra')}</BtnPrimary>
            </div>
          </div>
        </div>
      )}

      {detailsPlan && (
        <PlanDetailsDrawer plan={detailsPlan} carrier={carrier} isSelected={plan?.id === detailsPlan.id}
          onClose={() => setDetailsPlan(null)} onSelect={() => { setPlan(detailsPlan); setDetailsPlan(null); }} />
      )}
      {tcOpen && <CricketTermsDialog lang={lang} onAgree={() => { setTcAck(true); setTcOpen(false); }} onClose={() => setTcOpen(false)} />}
      {tcAckOpen && (
        <CricketReadDrawer lang={lang} title={L('Acknowledgement','Confirmación')}
          paragraphs={[L('By checking this box, I acknowledge that I spelled out where the customer can review the Consent to Electronic Delivery of Disclosures online at cricketwireless.com/electronicconsent, and the customer states that they understand that by activating or using Cricket\'s service, they are agreeing to these terms.','Al marcar esta casilla, confirmo que le indiqué al cliente dónde puede revisar el Consentimiento para la Entrega Electrónica de Divulgaciones en línea en cricketwireless.com/electronicconsent, y el cliente declara que entiende que al activar o usar el servicio de Cricket, acepta estos términos.')]}
          onAgree={() => { setTcAck(true); setTcAckOpen(false); }} onClose={() => setTcAckOpen(false)} />
      )}
      {csaOpen && (
        <CricketReadDrawer lang={lang} title={L('Acknowledgement','Confirmación')}
          paragraphs={[L('By checking this box, I acknowledge that I have read the above terms verbatim to the customer, and I spelled out where the customer can review the terms online at cricketwireless.com/terms before activating or using their service. The customer stated that they understand that by activating or using Cricket\'s service, they are agreeing to these terms.','Al marcar esta casilla, confirmo que le leí los términos anteriores textualmente al cliente, y le indiqué dónde puede revisar los términos en línea en cricketwireless.com/terms antes de activar o usar su servicio. El cliente declaró que entiende que al activar o usar el servicio de Cricket, acepta estos términos.')]}
          onAgree={() => { setCsaAck(true); setCsaOpen(false); }} onClose={() => setCsaOpen(false)} />
      )}
      {rateMsgOpen && (
        <CricketRateMsgDialog lang={lang} plan={plan}
          onAck={() => { setRateMsgAck(true); setRateMsgOpen(false); commitCurrentLine(); setStep(4); }}
          onClose={() => setRateMsgOpen(false)} />
      )}
      {removeConfirmIdx !== null && (
        <CricketConfirmDialog lang={lang}
          title={lang === 'es' ? 'Eliminar la última línea' : 'Remove last line'}
          body={lang === 'es' ? 'Esto eliminará la única línea de este pedido y reiniciará la activación. ¿Continuar?' : 'This will remove the only line on this order and reset the activation. Continue?'}
          onConfirm={confirmRemoveLast} onClose={() => setRemoveConfirmIdx(null)} />
      )}
      {toast && toast.kind === 'maxLines' && (
        <div className="fixed top-5 right-5 z-[70] anim-toast" style={{ position: 'absolute' }}>
          {React.createElement(window.QpayDesignSystem_d083ea.VToast, { severity: 'danger', summary: toast.msg, onClose: () => setToast(null) })}
        </div>
      )}
      {toast && toast.kind !== 'maxLines' && (
        <div className={'fixed top-5 right-5 z-[70] anim-toast rounded-xl shadow-qp-lg px-4 py-3 flex items-center gap-3 max-w-[360px] bg-text-1 text-bg'} style={{ position: 'absolute' }}>
          <span className="w-6 h-6 rounded-full grid place-items-center flex-shrink-0 bg-qp-sage text-white">
            <span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>
          </span>
          <span className="text-[13px] font-semibold leading-snug text-bg">{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)} aria-label={L('Dismiss notification','Descartar notificaci\u00f3n')}
            className="ml-2 flex-shrink-0 transition-colors text-bg/60 hover:text-bg">
            <span className="w-4 h-4 inline-flex">{Icon.close}</span>
          </button>
        </div>
      )}

      {showTweaksBtn && (
      <button onClick={() => setTwOpen(v => !v)} title="Cricket Activation flows"
        className="absolute bottom-4 right-4 z-[65] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all">
        <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
      </button>
      )}
      {twOpen && (
        <div className="absolute bottom-[70px] right-4 z-[65] w-[300px] bg-surface border border-border-soft rounded-2xl shadow-qp-lg p-4 anim-in">
          <div className="flex items-center justify-between mb-3">
            <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">{L('Cricket Activation flows','Flujos de Activación Cricket')}</h5>
            <button onClick={() => setTwOpen(false)} className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded">
              <span className="w-4 h-4 inline-flex">{Icon.close}</span>
            </button>
          </div>

          <div className="flex items-start justify-between py-1.5 gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-text-1">{L('California branch','Sucursal de California')}</div>
              <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('Shows the CCPA privacy banner at the top of Step 2 \u2014 Account, above the customer form. Defaults from the dealer\u2019s branch setting; toggle here to preview it regardless of that setting.','Muestra el aviso de privacidad CCPA en la parte superior del Paso 2 \u2014 Cuenta, sobre el formulario del cliente. Toma el valor de la sucursal del distribuidor; act\u00edvelo aqu\u00ed para previsualizarlo sin importar ese ajuste.')}</div>
            </div>
            <button onClick={() => setFlow('caBranch', !flow.caBranch)}
              className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 ' + (flow.caBranch ? 'bg-qp-red' : 'bg-border-strong')}>
              <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (flow.caBranch ? 'translate-x-[22px]' : 'translate-x-0.5')} />
            </button>
          </div>

          <div className="flex items-start justify-between py-1.5 gap-3 border-t border-border-soft mt-2 pt-2.5">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-text-1">newRatePlansMessagingIsEnabled</div>
              <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('Gates the Rate Plan Acknowledgment dialog before a line commits.','Bloquea el diálogo de Confirmación de Plan antes de guardar la línea.')}</div>
            </div>
            <button onClick={() => setFlow('rateMsgFlag', !flow.rateMsgFlag)}
              className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 ' + (flow.rateMsgFlag ? 'bg-qp-red' : 'bg-border-strong')}>
              <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (flow.rateMsgFlag ? 'translate-x-[22px]' : 'translate-x-0.5')} />
            </button>
          </div>

          <div className="border-t border-border-soft mt-2 pt-2.5">
            <div className="text-[13px] font-semibold text-text-1">{L('Port-in eligibility check','Verificación de elegibilidad de portabilidad')}</div>
            <div className="text-[11px] text-text-2 mt-0.5 mb-1.5 leading-snug">{L('Simulated API check \u2014 on Step 2 \u2014 Device, once the full 10-digit number to port is entered, the request fires automatically (no button). Random decides by the number\u2019s last digit: ending in 0 or 5 fails.','Verificación de API simulada \u2014 en el Paso 2 \u2014 Equipo, al ingresar el número completo de 10 dígitos a portar, la verificación se dispara automáticamente (sin botón). Aleatorio decide según el último dígito: termina en 0 o 5 falla.')}</div>
            <Seg fullWidth options={[{value:'random', label:L('Random','Aleatorio')}, {value:'eligible', label:L('Eligible','Elegible')}, {value:'ineligible', label:L('Ineligible','No elegible')}]}
              value={flow.portOutcome} onChange={(v) => setFlow('portOutcome', v)} />
          </div>

          <div className="border-t border-border-soft mt-2 pt-2.5">
            <div className="text-[13px] font-semibold text-text-1">{L('eSIM auto-detect','Detecci\u00f3n autom\u00e1tica de eSIM')}</div>
            <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('Not a toggle \u2014 built-in behavior. On Step 3 \u2014 Device, picking a device from stock sets SIM type to eSIM automatically if that unit supports it, and hides the ICCID field. Devices without eSIM fall back to physical SIM entry.','No es un interruptor \u2014 comportamiento incorporado. En el Paso 3 \u2014 Equipo, elegir un dispositivo del inventario pone el tipo de SIM en eSIM autom\u00e1ticamente si ese equipo lo admite, y oculta el campo ICCID. Los equipos sin eSIM piden el ICCID f\u00edsico.')}</div>
          </div>

          <div className="border-t border-border-soft mt-2 pt-2.5">
            <div className="text-[13px] font-semibold text-text-1">{L('Multi-line limit','L\u00edmite de l\u00edneas')}</div>
            <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{L('Not a toggle \u2014 built-in behavior. Up to 9 lines per order; the line counter appears on Step 3 \u2014 Device once the first line is added, and "Add another line" disables at the cap. The 10th attempt shows a VToast (danger severity) with the max-lines message.','No es un interruptor \u2014 comportamiento incorporado. Hasta 9 l\u00edneas por pedido; el contador aparece en el Paso 3 \u2014 Equipo despu\u00e9s de agregar la primera l\u00ednea, y "Agregar otra l\u00ednea" se deshabilita al llegar al l\u00edmite. El d\u00e9cimo intento muestra un VToast (severidad danger) con el mensaje de l\u00edmite.')}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function LineChip({ count, max, lang, editing }) {
  return (
    <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-text-3 bg-surface-2 border border-border-soft rounded-full px-2.5 py-1 mb-3">
      <span className="w-3.5 h-3.5 inline-flex">{Icon.sim}</span>
      {editing ? (lang === 'es' ? `Editando línea ${count + 1} de ${max}` : `Editing line ${count + 1} of ${max}`) : (lang === 'es' ? `Agregando línea ${count + 1} de ${max}` : `Adding line ${count + 1} of ${max}`)}
    </div>
  );
}

// New pattern: no existing QPAY component has ONE-TIME/MRC tabs + type/country
// filters + quantity — the ATT plan-card grid stops at plan selection.
function AddonsPanel({ addons, setAddons, lang, defaultExpanded = false }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [billing, setBilling] = React.useState('onetime');
  const [type, setType] = React.useState('all');
  const [country, setCountry] = React.useState('');

  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const [detailsAddon, setDetailsAddon] = React.useState(null);
  const filtered = CRICKET_ADDONS.filter(a => a.billing === billing && (type === 'all' || a.type === type) && (!country || a.country === country));
  const selMap = Object.fromEntries(addons.map(a => [a.addonId, a.qty]));
  const toggle = (id) => setAddons(arr => arr.some(a => a.addonId === id) ? arr.filter(a => a.addonId !== id) : [...arr, { addonId: id, qty: 1 }]);
  const setQty = (id, qty) => setAddons(arr => arr.map(a => a.addonId === id ? { ...a, qty: Math.max(1, Math.min(9, qty)) } : a));

  return (
    <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl overflow-hidden">
      <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-surface/60 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red focus-visible:ring-inset">
        <span className="text-[13px] font-bold text-text-1">{L('Interested in adding an add-on to this plan?','¿Interesado en agregar un complemento a este plan?')}</span>
        <span className="flex items-center gap-1.5 text-[12px] font-bold text-qp-red flex-shrink-0">
          {expanded ? L('Hide add-ons','Ocultar complementos') : L('Yes, show me add-ons','Sí, muéstrame complementos')}
          <svg viewBox="0 0 16 16" fill="none" className={'w-3.5 h-3.5 flex-shrink-0 transition-transform' + (expanded ? ' rotate-180' : '')}><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      </button>
      {expanded && <div className="px-4 pb-4 pt-1 border-t border-border-soft">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2.5">
        <div className="text-[13px] font-bold text-text-1">{L('Add-ons','Complementos')} <span className="text-text-3 font-normal">— {L('International calling & roaming','Llamadas y roaming internacional')}</span></div>
        <Seg options={[{value:'onetime', label:L('One-Time','Único')}, {value:'monthly', label:L('Monthly (MRC)','Mensual (MRC)')}]} value={billing} onChange={setBilling} />
      </div>
      <div className="flex gap-2.5 mb-3 flex-wrap">
        <div className="relative">
          <select value={type} onChange={e => setType(e.target.value)} className="h-9 pl-3 pr-8 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 appearance-none cursor-pointer">
            <option value="all">{L('All types','Todos los tipos')}</option>
            <option value="International Calling">{L('International Calling','Llamadas Internacionales')}</option>
            <option value="International Roaming">{L('International Roaming','Roaming Internacional')}</option>
          </select>
          <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <div className="relative">
          <select value={country} onChange={e => setCountry(e.target.value)} className="h-9 pl-3 pr-8 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 appearance-none cursor-pointer">
            <option value="">{L('All countries','Todos los países')}</option>
            {CRICKET_ADDON_COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-6 text-[12px] text-text-2">{L('No add-ons match these filters.','No hay complementos con estos filtros.')}</div>
      ) : (
        <div className="bg-surface border border-border-soft rounded-lg divide-y divide-border-soft">
          {filtered.map(a => {
            const sel = a.id in selMap;
            return (
              <div key={a.id} className="grid items-center gap-3 px-3.5 py-3" style={{ gridTemplateColumns: 'auto minmax(0,1fr) 96px 68px' }}>
                <button onClick={() => toggle(a.id)} aria-pressed={sel}
                  className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' + (sel ? 'bg-qp-red border-qp-red text-white' : 'border-border-strong text-transparent')}>
                  <span className="w-3 h-3 inline-flex">{Icon.check}</span>
                </button>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-text-1">{a.name}</div>
                  <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{a.desc}</div>
                  <button type="button" onClick={() => setDetailsAddon(a)} className="text-[10.5px] font-bold text-qp-red hover:underline mt-1">{L('View details','Ver detalles')}</button>
                </div>
                <div className="flex justify-end">
                  {a.billing === 'onetime' && (
                    <div className="inline-flex items-center h-7 rounded-lg border border-border-soft bg-surface-2 overflow-hidden flex-shrink-0">
                      <button type="button" onClick={() => setQty(a.id, (selMap[a.id]||1) - 1)} disabled={(selMap[a.id]||1) <= 1} aria-label={L('Decrease quantity','Disminuir cantidad')}
                        className="w-7 h-full grid place-items-center text-text-2 hover:text-qp-red hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                        <span className="w-3 h-3 inline-flex"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14"/></svg></span>
                      </button>
                      <span className="w-6 text-center text-[12px] font-mono font-bold text-text-1" aria-live="polite">{selMap[a.id]||1}</span>
                      <button type="button" onClick={() => setQty(a.id, (selMap[a.id]||1) + 1)} aria-label={L('Increase quantity','Aumentar cantidad')}
                        className="w-7 h-full grid place-items-center text-text-2 hover:text-qp-red hover:bg-surface transition-colors">
                        <span className="w-3 h-3 inline-flex">{Icon.plus}</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums whitespace-nowrap text-right">${a.rate.toFixed(2)}{a.billing==='monthly' && <span className="text-text-3">/mo</span>}</div>
              </div>
            );
          })}
        </div>
      )}
      </div>}
      {detailsAddon && (
        <AddonDetailsDrawer addon={detailsAddon} lang={lang} isSelected={detailsAddon.id in selMap}
          onClose={() => setDetailsAddon(null)} onSelect={() => { toggle(detailsAddon.id); setDetailsAddon(null); }} />
      )}
    </div>
  );
}

function AddonDetailsDrawer({ addon, lang, onClose, onSelect, isSelected }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!addon || !stage) return null;

  const Stat = ({ label, value }) => (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{label}</div>
      <div className="text-[14px] font-bold text-text-1 mt-1">{value}</div>
    </div>
  );

  const content = (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">{L('Add-on details','Detalles del complemento')}</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">{addon.type}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="bg-surface-2 border border-border-soft rounded-2xl p-5 text-center">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-[16px] font-bold text-text-2">$</span>
              <span className="text-[44px] font-extrabold tracking-tight-3 text-text-1 leading-none">{addon.rate.toFixed(2)}</span>
              <span className="text-[14px] text-text-3 ml-1">{addon.billing === 'monthly' ? `/${L('mo','mes')}` : L(' one-time',' pago único')}</span>
            </div>
            <div className="text-[14px] font-bold tracking-tight-2 text-text-1 mt-2">{addon.name}</div>
            <div className="flex items-center justify-center gap-2 mt-2">
              <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-red bg-qp-red/10 border border-qp-red/25 rounded-full px-1.5 py-0.5 leading-none">{addon.billing === 'monthly' ? L('Monthly','Mensual') : L('One-time','Único')}</span>
            </div>
          </div>

          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Description','Descripción')}</div>
            <div className="bg-surface border border-border-soft rounded-xl px-4 py-3">
              <span className="text-[12px] text-text-1 leading-snug">{addon.desc}</span>
            </div>
          </div>

          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Specs','Especificaciones')}</div>
            <div className="bg-surface border border-border-soft rounded-xl p-4 grid grid-cols-2 gap-x-4 gap-y-4">
              <Stat label={L('Type','Tipo')} value={addon.type} />
              <Stat label={L('Country','País')} value={addon.country || L('Any','Cualquiera')} />
              <Stat label={L('Billing','Facturación')} value={addon.billing === 'monthly' ? L('Monthly recurring','Recurrente mensual') : L('One-time charge','Cargo único')} />
              <Stat label={L('Rate','Tarifa')} value={`$${addon.rate.toFixed(2)}`} />
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Close','Cerrar')}</BtnGhost>
          {onSelect && <BtnPrimary onClick={onSelect} className="flex-1 justify-center">
            {isSelected ? L('✓ Remove','✓ Quitar') : `${L('Add','Agregar')} · $${addon.rate.toFixed(2)}`}
          </BtnPrimary>}
        </div>
      </div>
    </>
  );
  return ReactDOM.createPortal(content, stage);
}

function CricketTermsDialog({ lang, onAgree, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0">{L('Terms & Conditions','Términos y Condiciones')}</h3>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 text-[12.5px] text-text-2 leading-relaxed space-y-3">
          <p>{L('Before we can get your service turned on, I need to read some important details and make sure you agree to Cricket\'s terms and conditions. It should only take a couple of minutes.','Antes de activar su servicio, necesito leerle algunos detalles importantes y confirmar que acepta los términos y condiciones de Cricket. Solo tomará un par de minutos.')}</p>
          <p>{L('When you activate or use Cricket\'s service, you agree that Cricket can send you notices electronically and that you can receive those notices electronically. If you want to read the Consent to Electronic Delivery of Disclosures, you can go to cricketwireless.com/electronicconsent.','Al activar o usar el servicio de Cricket, usted acepta que Cricket puede enviarle avisos electrónicamente y que usted puede recibirlos electrónicamente. Si desea leer el Consentimiento para la Entrega Electrónica de Divulgaciones, puede visitar cricketwireless.com/electronicconsent.')}</p>
          <p>{L(<>Cricket service is subject to the Cricket Wireless Conditions of Service. When you activate or use Cricket's service, that means you accept all the terms in the service agreement, which include the Cricket Wireless <b><a href="https://www.cricketwireless.com/privacy"><span style={{ fontWeight: 'normal', color: '#b9231d' }}>Privacy Notice</span></a></b> and require disputes to be resolved <b>through binding individual arbitration</b> (or small claims court, if you're eligible) rather than in court. It also requires you and Cricket to <b>give up the right to a jury trial or class action.</b></>,'El servicio de Cricket está sujeto a las Condiciones de Servicio de Cricket Wireless. Al activar o usar el servicio de Cricket, usted acepta todos los términos del acuerdo de servicio, que incluyen el Aviso de Privacidad de Cricket Wireless y exigen que las disputas se resuelvan mediante arbitraje individual vinculante (o en un tribunal de reclamos menores, si califica) en lugar de en un tribunal. También exige que usted y Cricket renuncien al derecho a un juicio con jurado o a una demanda colectiva.')}</p>
          <div>{L(<>Now, if you'd like to read all of this for yourself, I can give you two websites. You might want to grab a pen or pull out your phone to write these down:<br/><br/>First, Cricket's service terms are at <a href="https://www.cricketwireless.com/terms" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com/terms</a><br/>And the privacy info is at <a href="https://www.cricketwireless.com/privacy" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com/privacy</a><br/><br/>You can look those up now or anytime. (Pause)<br/><br/><p>Also, this product is NON-REFUNDABLE. Service payments cannot be transferred or refunded. You can go to <a href="https://www.cricketwireless.com/legal-info/mobile-broadband-information.html" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com/legal-info/mobilie-broadband-information</a> for information on Cricket network management practices. Plans, changes, rates, coverage area, and services are subject to change at any time. Service is not available in all areas. Geographic, usage, and other terms, conditions, and restrictions apply. For more information, go to <a href="https://www.cricketwireless.com" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com</a></p><p><strong>For CA customers only – California Consumer Privacy Act:</strong> The CCPA sets rules for how we handle the personal information of California residents. You can find out about the categories of information we collect, request a report to view the information we have, ask us not to sell the information, and ask us to delete it. Learn more at <a href="https://www.cricketwireless.com/privacyfaqs" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>cricketwireless.com/privacyfaqs</a> or call 844-246-1628.</p></>,
          <>Ahora, si desea leer todo esto usted mismo, puedo darle dos sitios web. Quizás quiera tomar un bolígrafo o su teléfono para anotarlos:<br/><br/>Primero, los términos de servicio de Cricket están en <a href="https://www.cricketwireless.com/terms" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com/terms</a><br/>Y la información de privacidad está en <a href="https://www.cricketwireless.com/privacy" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com/privacy</a><br/><br/>Puede consultarlos ahora o en cualquier momento. (Pausa)<br/><br/><p>Además, este producto NO ES REEMBOLSABLE. Los pagos de servicio no se pueden transferir ni reembolsar. Puede visitar <a href="https://www.cricketwireless.com/legal-info/mobile-broadband-information.html" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com/legal-info/mobilie-broadband-information</a> para obtener información sobre las prácticas de gestión de red de Cricket. Los planes, cambios, tarifas, área de cobertura y servicios están sujetos a cambios en cualquier momento. El servicio no está disponible en todas las áreas. Aplican restricciones geográficas, de uso y otros términos y condiciones. Para más información, visite <a href="https://www.cricketwireless.com" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>www.cricketwireless.com</a></p><p><strong>Solo para clientes de CA – Ley de Privacidad del Consumidor de California:</strong> La CCPA establece reglas sobre cómo manejamos la información personal de los residentes de California. Puede conocer las categorías de información que recopilamos, solicitar un informe para ver la información que tenemos, pedirnos que no vendamos la información y pedirnos que la eliminemos. Más información en <a href="https://www.cricketwireless.com/privacyfaqs" target="_blank" rel="noopener noreferrer" style={{ color: '#B9231D' }}>cricketwireless.com/privacyfaqs</a> o llame al 844-246-1628.</p></>)}</div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Close','Cerrar')}</BtnGhost>
          <BtnPrimary onClick={onAgree} className="flex-1 justify-center">{L('Agree','Aceptar')}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

function CricketReadDrawer({ lang, title, paragraphs, onAgree, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0">{title}</h3>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 text-[12.5px] text-text-2 leading-relaxed space-y-3">
          {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Close','Cerrar')}</BtnGhost>
          <BtnPrimary onClick={onAgree} className="flex-1 justify-center">{L('Agree','Aceptar')}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

function CricketRateMsgDialog({ lang, plan, onAck, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[420px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div className="flex items-center gap-2.5">
            <span className="w-[18px] h-[18px] inline-flex text-[#8A6A00]">{Icon.warning}</span>
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0">{L('Rate Plan Acknowledgment','Confirmación de Plan')}</h3>
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 text-[12.5px] text-text-2 leading-relaxed">
          <p>{L(`Confirm the customer has been told the current rate, terms, and any promotional pricing for ${plan?.name || 'this plan'} before continuing.`, `Confirme que se informó al cliente la tarifa actual, los términos y cualquier precio promocional de ${plan?.name || 'este plan'} antes de continuar.`)}</p>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Cancel','Cancelar')}</BtnGhost>
          <BtnPrimary onClick={onAck} className="flex-1 justify-center">{L('Acknowledge','Confirmar')}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

function CricketConfirmDialog({ lang, title, body, onConfirm, onClose }) {
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  return ReactDOM.createPortal(
    <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40 grid place-items-center">
      <div onClick={e => e.stopPropagation()} className="w-[400px] bg-surface border border-border-soft rounded-2xl shadow-qp-lg p-5 anim-in">
        <h3 className="text-[15px] font-bold text-text-1 m-0 mb-2">{title}</h3>
        <p className="text-[12.5px] text-text-2 leading-snug mb-4">{body}</p>
        <div className="flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{lang === 'es' ? 'Cancelar' : 'Cancel'}</BtnGhost>
          <BtnPrimary onClick={onConfirm} className="flex-1 justify-center">{lang === 'es' ? 'Confirmar' : 'Confirm'}</BtnPrimary>
        </div>
      </div>
    </div>, stage);
}

Object.assign(window, { CricketActivation, calcCricketTotals, fmtPhone, genPhone });
