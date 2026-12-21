// GenMobile — New Activation:
// CARRIER · SIM · NUMBER · PLAN · CUSTOMER · REVIEW → Add to cart.
// Every value comes from GEN_RES (device-info, validate-sim, activation products,
// discounts, flags). Like AT&T, Service ZIP is entered on NUMBER; the device check
// uses the IMEI only. Payment / receipt / eSIM QR are the cart's job.

// Legacy core/utility/states.js — USStates order; only entries with a postal code ("Army Pacific" has none). Guam = GU (PurchaseDetailsComponent.vue name→code map).
// Display names for Review only — the request still sends the postal code.
const GEN_STATE_NAMES = { AL: 'Alabama', AK: 'Alaska', AS: 'American Samoa', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FM: 'Federated States of Micronesia', FL: 'Florida', GA: 'Georgia', GU: 'Guam', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MH: 'Marshall Islands', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', MP: 'Northern Mariana Islands', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PW: 'Palau', PA: 'Pennsylvania', PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VI: 'Virgin Islands', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', AA: 'Armed Forces Americas', AE: 'Armed Forces Europe', AP: 'Armed Forces Pacific' };
const GEN_STATES = [['Alaska','AK'],['Alabama','AL'],['Arkansas','AR'],['Arizona','AZ'],['Armed Forces','AE'],['Armed Forces Americas','AA'],['Armed Forces Pacific','AP'],['California','CA'],['Colorado','CO'],['Connecticut','CT'],['District Of Columbia','DC'],['Delaware','DE'],['Florida','FL'],['Georgia','GA'],['Guam','GU'],['Hawaii','HI'],['Iowa','IA'],['Idaho','ID'],['Illinois','IL'],['Indiana','IN'],['Kansas','KS'],['Kentucky','KY'],['Louisiana','LA'],['Massachusetts','MA'],['Maryland','MD'],['Maine','ME'],['Michigan','MI'],['Minnesota','MN'],['Missouri','MO'],['Mississippi','MS'],['Montana','MT'],['North Carolina','NC'],['North Dakota','ND'],['Nebraska','NE'],['New Hampshire','NH'],['New Jersey','NJ'],['New Mexico','NM'],['Nevada','NV'],['New York','NY'],['Ohio','OH'],['Oklahoma','OK'],['Oregon','OR'],['Pennsylvania','PA'],['Puerto Rico','PR'],['Rhode Island','RI'],['South Carolina','SC'],['South Dakota','SD'],['Tennessee','TN'],['Texas','TX'],['Utah','UT'],['Virginia','VA'],['Virgin Islands','VI'],['Vermont','VT'],['Washington','WA'],['Wisconsin','WI'],['West Virginia','WV'],['Wyoming','WY']];
const GEN_EMPTY_PORT = { phone: '', first: '', last: '', account: '', pin: '', address: '' };

function GenActivation({ tr, lang, showTweaksBtn, onCancel, onChangeCarrier, onAdd, spApproval, setSpApproval }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'genmobile');
  const [res, setRes] = useGenRes();
  const { toast, setToast, bad } = useGenToast();
  const { busy, wait } = useGenBusy();
  const plans = genCatalog(res.activationProducts).plans;

  const [step, setStep] = React.useState(2);
  const [touched, setTouched] = React.useState({});
  const touch = (k) => () => setTouched(t => ({ ...t, [k]: true }));
  // SIM
  const [imei, setImei] = React.useState('');
  const [zip, setZip] = React.useState('');
  const [deviceUnit, setDeviceUnit] = React.useState(null);
  const [check, setCheck] = React.useState(null); // null | { isEsim, isPsim, networks } | { error }
  const [simType, setSimType] = React.useState('esim');
  const [sim, setSim] = React.useState('');
  const [simErr, setSimErr] = React.useState('');
  const [network, setNetwork] = React.useState('');
  const [actCarrier, setActCarrier] = React.useState('');
  const [dialog, setDialog] = React.useState(null); // 'blacklisted' | 'locked'
  // NUMBER
  const [numberMode, setNumberMode] = React.useState('new');
  const [port, setPort] = React.useState(GEN_EMPTY_PORT);
  // PLAN
  const [months, setMonths] = React.useState(1);
  const [plan, setPlan] = React.useState(null);
  const [planAck, setPlanAck] = React.useState(false);
  const [detailsPlan, setDetailsPlan] = React.useState(null);
  // CUSTOMER
  const [city, setCity] = React.useState('');
  const [stateCode, setStateCode] = React.useState('');
  const [pin, setPin] = React.useState('');
  const [pin2, setPin2] = React.useState('');
  // REVIEW
  const [reviewAck, setReviewAck] = React.useState(false);

  const imeiDigits = imei.replace(/\D/g, '');
  const imeiOk = imeiDigits.length === 15;
  const checked = check && !check.error;
  const checkedPair = React.useRef('');
  const resetCheck = () => { checkedPair.current = ''; setCheck(null); setSim(''); setSimErr(''); setNetwork(''); setActCarrier(''); setDialog(null); };
  const changeImei = (d, u) => { setImei(d); setDeviceUnit(u); resetCheck(); };

  const byodLink = (cls = '') => <a href={GEN_BYOD_URL} target="_blank" rel="noopener" className={'inline-flex items-center gap-1 text-[12px] font-semibold text-qp-red hover:underline whitespace-nowrap ' + cls}>{L('Validate IMEI', 'Validar IMEI')}<span aria-hidden="true">↗</span></a>;
  const applyDevice = (di) => {
    const networks = genNetworks(di.networkCodes);
    setCheck({ isEsim: di.isEsim, isPsim: di.isPsim, networks, lock: di.carrierLocked });
    setSimType(di.isEsim ? 'esim' : 'physical');
    setNetwork(''); setSim(''); setSimErr('');
  };
  const checkDevice = () => wait(L('Checking device…Please Wait', 'Verificando dispositivo…Espere'), 900, () => {
    if (res.deviceInfoError) { const d = res.deviceInfoError.detail; bad(L('We are having a problem', 'Estamos teniendo un problema'), <span className="flex flex-col gap-1 items-start">{d && <span>{d}</span>}{byodLink()}</span>); setCheck({ error: L('We are having a problem', 'Estamos teniendo un problema') + (d ? ': ' + d : ''), retry: true }); return; }
    const di = res.capsValues ? { ...res.deviceInfo, blocked: String(res.deviceInfo.blocked).toUpperCase(), carrierLocked: String(res.deviceInfo.carrierLocked).toUpperCase() } : res.deviceInfo;
    const blocked = String(di.blocked || '').toLowerCase(), lock = String(di.carrierLocked || '').toLowerCase();
    if (!di.isEsim && !di.isPsim) { const m = L('This device is not compatible with eSIM or physical SIM activation.', 'Este dispositivo no es compatible con la activación eSIM ni con la SIM física.'); bad(m); setCheck({ error: m }); return; }
    if (blocked === 'blocked') { setDialog('blacklisted'); return; }
    if (lock === 'locked' || lock === 'unknown') { setDialog('locked'); return; }
    applyDevice(di);
  });

  // Like AT&T: the device check runs by itself once the IMEI has 15 digits — once per IMEI.
  React.useEffect(() => {
    if (step !== 2 || !imeiOk) return;
    if (checkedPair.current === imeiDigits) return;
    checkedPair.current = imeiDigits;
    checkDevice();
  }, [step, imeiDigits]);
  const retryCheck = () => { setCheck(null); checkDevice(); };

  const simRaw = sim.trim();
  const simFormatOk = /^\d{19,20}$/.test(simRaw);
  const simFieldErr = !simRaw ? L('Sim is required', 'Se requiere la SIM') : !simFormatOk ? L('Please enter SIM Card numbers only. Do not include "F" at the end.', 'Por favor, ingrese solo números de tarjeta SIM. No incluya la "F" al final.') : '';
  const zipErr = !zip ? L('Zipcode is required', 'Se requiere el código postal') : zip.length !== 5 ? L('Zipcode must be 5 digits long', 'El código postal debe tener 5 dígitos') : '';
  const simOk = !!checked && (simType === 'esim' ? !!network : simFormatOk);
  const [prodErr, setProdErr] = React.useState(null);
  React.useEffect(() => { setProdErr(null); }, [sim, simType, network]);
  // Legacy: activation products load on SIM Continue; a failure keeps the clerk on SIM.
  const loadProducts = (carrierCode) => wait(L('Getting Available Plans…Please Wait', 'Obteniendo planes disponibles…Espere'), 700, () => {
    if (res.activationProductsError) { const d = res.activationProductsError.detail; setProdErr(d ? L(`We are having a problem: ${d}`, `Estamos teniendo un problema: ${d}`) : L('We are having trouble retrieving the available products', 'Estamos teniendo problemas para recuperar los productos disponibles')); return; }
    setActCarrier(carrierCode); setStep(3);
  });
  const continueSim = () => {
    setProdErr(null);
    if (simType === 'esim') { loadProducts(network); return; }
    wait(L('Validating SIM…Please Wait', 'Validando SIM…Espere'), 800, () => {
      if (res.validateSimError) {
        const d = res.validateSimError.detail;
        const m = d ? L('We are having a problem: ', 'Estamos teniendo un problema: ') + d : L('We are having a problem', 'Estamos teniendo un problema');
        bad(m); setSimErr(m); return;
      }
      const vs = res.validateSim;
      if (!vs.isValidSim) { const m = L('We are having a problem: SIM is Invalid', 'Estamos teniendo un problema: SIM es Inválida'); bad(m); setSimErr(m); return; }
      if (String(vs.carrier || '').toUpperCase() === 'TMB') { const m = L('Invalid SIM; Use an alternate SIM', 'SIM inválida; utilice una SIM alternativa'); bad(m); setSim(''); setSimErr(m); return; }
      setSimErr(''); loadProducts(vs.carrier);
    });
  };

  const canPortIn = !!checked && (simType === 'physical' || res.flags.GenMobileEsimForPortIsEnabled);
  const mode = canPortIn ? numberMode : 'new';
  const setMode = (v) => { setNumberMode(v); if (v === 'new') setPort(GEN_EMPTY_PORT); };
  const portErr = {
    phone: !port.phone ? L('Number to port is required', 'El número a portar es obligatorio') : port.phone.length !== 10 ? L('Phone Number have 10 digits', 'El número debe tener 10 dígitos') : '',
    first: !port.first.trim() ? L('First Name is required', 'Se requiere el primer nombre') : '',
    last: !port.last.trim() ? L('Last name is required', 'El apellido es obligatorio') : '',
    account: !port.account ? L('Account number is required', 'El número de cuenta es obligatorio') : '',
    pin: !port.pin ? L('PIN is required', 'El PIN es obligatorio') : '',
    address: !port.address.trim() ? L('Address is required', 'Se requiere la dirección') : '',
  };
  const numberOk = !!checked && !zipErr && (mode === 'new' || Object.values(portErr).every(e => !e));

  const pa = genPayAhead(plan, months, res.discounts);
  const pickPlan = (p) => { setPlan(p); setPlanAck(false); };
  const pickMonths = (n) => { setMonths(n); setPlanAck(false); };
  const planOk = !!plan && planAck;

  const pinI = genPinIssues(pin);
  const pinErr = !pin ? L('PIN is required', 'Se requiere el PIN') : !pinI.six ? L('PIN must be 6 digits long', 'El PIN debe tener 6 dígitos') : pinI.same ? L('PIN cannot have all repeated digits', 'El PIN no puede tener todos los dígitos repetidos') : pinI.seq ? L('PIN cannot have all sequential digits', 'El PIN no puede tener todos los dígitos secuenciales') : '';
  const pin2Err = !pin2 ? L('PIN Confirm is required', 'Se requiere confirmar el PIN') : pin2.length !== 6 ? L('PIN must be 6 digits long', 'El PIN debe tener 6 dígitos') : pin2 !== pin ? L('PIN and PIN Confirm must be the same', 'El PIN y la confirmación del PIN deben ser iguales') : '';
  const cityErr = !city.trim() ? L('City is required', 'Se requiere la Ciudad') : '';
  const stateErr = !stateCode ? L('State is required', 'Se requiere el Estado') : '';
  const customerOk = !cityErr && !stateErr && !pinErr && !pin2Err;

  const goBack = () => {
    if (step === 6) setReviewAck(false);
    if (step === 2) { onChangeCarrier(); return; }
    setStep(s => s - 1);
  };
  const simLabel = simType === 'esim' ? `eSIM · ${genNetworkLabel(network)}` : `SIM ${formatSim(sim)}`;
  const commit = () => {
    const isPort = mode === 'port';
    const group = `${carrier.name} · ${Date.now()}`;
    const request = {
      accountPassword: pin, city, state: stateCode, zipCode: zip, imei: imeiDigits, sim: simType === 'esim' ? '' : sim, isEsim: simType === 'esim',
      carrier: actCarrier, isPort,
      portInfo: isPort ? { phoneNumber: port.phone, firstName: port.first, lastName: port.last, accountNumber: port.account, pin: port.pin, address: port.address }
        : { phoneNumber: '', firstName: '', lastName: '', accountNumber: '', pin: '', address: '' },
      planCode: plan.code, rtrProductCode: plan.id, productName: pa.name, additionalMonths: months - 1, dueAmount: pa.price,
    };
    onAdd({ cat: 'activation', group, title: `${carrier.name} · ${pa.name}`, sub: L('Plan', 'Plan'), price: pa.price, asField: true, icon: Icon.plan,
      meta: { carrier, months, simType, network, numberMode: mode, genmobile: genMeta('activation', request) } });
    onAdd({ cat: 'activation', group, title: simType === 'esim' ? simLabel : formatSim(sim), sub: simType === 'esim' ? L('SIM · eSIM', 'SIM · eSIM') : 'SIM', info: true, icon: Icon.sim });
    onAdd({ cat: 'activation', group, title: imeiDigits, sub: deviceUnit ? `IMEI · ${L('from stock', 'del inventario')} (${deviceUnit.skuId})` : 'IMEI', info: true });
    onAdd({ cat: 'activation', group, title: zip, sub: L('Service ZIP', 'Código postal del servicio'), info: true });
    onAdd({ cat: 'activation', group, title: isPort ? ckqFmtPhone(port.phone) : L('New number', 'Número nuevo'), sub: isPort ? L('Number · Port-in', 'Número · Portabilidad') : L('Number', 'Número'), info: true });
    onAdd({ cat: 'activation', group, title: `${city}, ${stateCode}`, sub: L('Location', 'Ubicación'), info: true });
  };

  const nextRef = React.useRef(null);
  nextRef.current = () => {
    if (dialog || detailsPlan || busy) return;
    if (step === 2) { if (checked && simOk) continueSim(); return; }
    if (step >= 3 && step <= 5 && canNext) setStep(s => s + 1);
  };
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Enter' || e.defaultPrevented) return;
      const t = e.target;
      if (t && t.closest && t.closest('button,a,select,textarea,[role="radio"],[role="dialog"]')) return;
      e.preventDefault(); nextRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const steps = [
    { n: 1, label: L('CARRIER', 'OPERADOR') }, { n: 2, label: 'SIM' }, { n: 3, label: L('NUMBER', 'NÚMERO') },
    { n: 4, label: L('PLAN', 'PLAN') }, { n: 5, label: L('CUSTOMER', 'CLIENTE') }, { n: 6, label: L('REVIEW', 'REVISAR') },
  ];
  const canNext = { 3: numberOk, 4: planOk, 5: customerOk }[step];
  const portField = (k, label, props = {}) => (
    <div className={props.className}>
      <FieldLabel>{label}</FieldLabel>
      <FieldInput {...props.input} value={props.display ? props.display(port[k]) : port[k]} onBlur={touch('p_' + k)}
        onChange={e => setPort({ ...port, [k]: props.filter ? props.filter(e.target.value) : e.target.value })} />
      {touched['p_' + k] && portErr[k] && <GenErr>{portErr[k]}</GenErr>}
    </div>
  );
  const di = res.deviceInfo;
  const setDI = (k, v) => setRes('deviceInfo', { ...di, [k]: v });

  return (
    <div>
      <FlowHead onBack={onCancel} title={tr.activationTitle} sub={tr.activationDesc} step={step} steps={steps}
        carrierId="genmobile" onChangeCarrier={onChangeCarrier} tr={tr} />

      <window.SmartPayActivation approval={spApproval} setApproval={setSpApproval} />

      <FlowCard>
        {step === 2 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title={L('Device IMEI', 'IMEI del Equipo')} sub={L('Scan, type, or pick from stock · dial *#06#', 'Escanee, escriba o elija del inventario · marque *#06#')}>
                <div onBlur={touch('imei')}>
                  <SerialField kind="device" carrierId="genmobile" value={imei} unit={deviceUnit} maxLength={15}
                    label="IMEI" placeholder={L('15-digit IMEI', 'IMEI de 15 dígitos')} onChange={changeImei} />
                </div>
                {touched.imei && !imeiDigits && <GenErr>{L('IMEI is required', 'Se requiere el IMEI')}</GenErr>}
                {touched.imei && imeiDigits && !imeiOk && <GenErr>{L('IMEI must be 15 digits long', 'El IMEI debe tener 15 dígitos')}</GenErr>}
                {checked && (
                  <div className="mt-3 flex items-center gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-lg p-3 anim-in">
                    <div className="w-7 h-7 rounded-full bg-qp-sage text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.check}</span></div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-1">{L('Compatible with GenMobile', 'Compatible con GenMobile')}</div>
                      <div className="text-[11px] text-text-2 mt-0.5">{[deviceUnit && deviceUnit.name, check.isEsim && check.isPsim ? L('eSIM + physical SIM', 'eSIM + SIM física') : check.isEsim ? L('eSIM only', 'Solo eSIM') : L('Physical SIM only', 'Solo SIM física'), check.lock === 'locked' ? L('May be carrier locked', 'Puede estar bloqueado por operador') : check.lock === 'unknown' ? L('Lock status unknown', 'Estado de bloqueo desconocido') : L('Unlocked', 'Desbloqueado')].filter(Boolean).join(' · ')}</div>
                    </div>
                  </div>
                )}
                {check && check.error && <div className="mt-3"><GenAlert body={<>{check.error}{check.retry && <button type="button" onClick={retryCheck} className="ml-1 font-semibold text-qp-red hover:underline">{L('Try again', 'Intentar de nuevo')}</button>}</>} /></div>}
                <div className="mt-4 pt-4 border-t border-border-soft flex items-center justify-end gap-2.5">
                  <a href={GEN_BYOD_URL} target="_blank" rel="noopener" className="h-11 px-5 rounded-xl text-[13px] font-semibold text-text-2 transition-colors flex items-center gap-1.5 hover:bg-surface-2 hover:text-text-1">{L('Validate IMEI', 'Validar IMEI')}<span aria-hidden="true">↗</span></a>
                </div>
              </FlowSection>

              <FlowSection num={2} title="SIM" sub={checked ? L('Detected from the device', 'Detectada del equipo') : L('Available after the device check', 'Disponible tras verificar el equipo')}>
                {checked && check.isEsim && !check.isPsim ? (
                  <div className="anim-in">
                    <div className="flex items-start gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-xl p-3.5">
                      <div className="w-10 h-10 rounded-lg bg-qp-sage text-white grid place-items-center flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.check}</span></div>
                      <div>
                        <div className="text-[13px] font-semibold text-text-1">{L('eSIM detected on', 'eSIM detectada en')} {(deviceUnit ? deviceUnit.name : L('this device', 'este equipo'))}</div>
                        <div className="text-[11px] text-text-2 mt-0.5">{L('No physical SIM needed — select the network below.', 'No necesita SIM física — seleccione la red abajo.')}</div>
                      </div>
                    </div>
                    <FieldLabel className="mt-3">{L('Network', 'Red')}</FieldLabel>
                    <GenSelect value={network} onChange={e => setNetwork(e.target.value)} placeholder={L('Select network…', 'Seleccione la red…')} options={check.networks} />
                    <FieldHint>{L('Only networks this device supports are listed.', 'Solo se muestran las redes que admite este equipo.')}</FieldHint>
                    <div className="mt-3 flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                        <div className="w-11 h-11 bg-qp-black rounded-lg grid place-items-center text-qp-yellow flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.qr}</span></div>
                        <div>
                          <div className="text-[13px] font-semibold text-text-1">{L('eSIM QR will be printed at checkout', 'El QR de la eSIM se imprimirá al cobrar')}</div>
                          <div className="text-[11px] text-text-2">{L('Customer scans with device during setup.', 'El cliente lo escanea con el equipo durante la configuración.')}</div>
                        </div>
                      </div>
                  </div>
                ) : checked && !check.isEsim ? (
                  <div className="anim-in" onBlur={touch('sim')}>
                    <FieldLabel>{L('ICCID (19–20 digits)', 'ICCID (19–20 dígitos)')}</FieldLabel>
                    <FieldWithScan value={sim} onChange={e => { setSim(e.target.value.toUpperCase().slice(0, 21)); setSimErr(''); }} placeholder="8901 2401 •••• •••• •••" mono scan={false} />
                    {simErr ? <GenErr>{simErr}</GenErr> : touched.sim && simFieldErr ? <GenErr>{simFieldErr}</GenErr> : <FieldHint>{L('Do not include "F" at the end.', 'No incluya la "F" al final.')}</FieldHint>}
                    <div className="mt-3 flex items-start gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                      <div className="w-7 h-7 rounded-lg bg-surface-2 text-text-2 border border-border-soft grid place-items-center flex-shrink-0 mt-0.5"><span className="w-[15px] h-[15px] inline-flex">{Icon.sim}</span></div>
                      <div>
                        <div className="text-[13px] font-semibold text-text-1">{(deviceUnit ? deviceUnit.name : L('this device', 'este equipo'))} {L('uses a physical SIM', 'usa una SIM física')}</div>
                        <div className="text-[11px] text-text-2 mt-0.5">{L('This device has no eSIM — enter the SIM\'s ICCID above.', 'Este equipo no tiene eSIM — ingrese el ICCID arriba.')}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={checked ? 'anim-in' : ''}>
                    <div className={!checked ? 'opacity-50 pointer-events-none' : ''} aria-disabled={!checked}>
                      <Seg options={[{ value: 'physical', label: L('Physical SIM', 'SIM física') }, { value: 'esim', label: 'eSIM' }]} value={checked ? simType : null}
                        onChange={(v) => { setSimType(v); setNetwork(''); setSim(''); setSimErr(''); }} />
                    </div>
                    <FieldHint>{!checked ? L('Enter the IMEI — the device is checked automatically.', 'Ingrese el IMEI — el equipo se verifica automáticamente.') : L('This device supports both — choose the SIM type here.', 'Este equipo admite ambas — elija el tipo de SIM.')}</FieldHint>
                    <fieldset disabled={!checked} className={'m-0 p-0 border-0 min-w-0 ' + (!checked ? 'opacity-50' : '')}>
                      {(checked ? simType : 'esim') === 'physical' ? (
                        <div className="mt-3" onBlur={touch('sim')}>
                          <FieldLabel>{L('ICCID (19–20 digits)', 'ICCID (19–20 dígitos)')}</FieldLabel>
                          <FieldWithScan value={sim} onChange={e => { setSim(e.target.value.toUpperCase().slice(0, 21)); setSimErr(''); }} placeholder="8901 2401 •••• •••• •••" mono scan={false} />
                          {checked && simErr ? <GenErr>{simErr}</GenErr> : checked && touched.sim && simFieldErr ? <GenErr>{simFieldErr}</GenErr> : <FieldHint>{L('Do not include "F" at the end.', 'No incluya la "F" al final.')}</FieldHint>}
                        </div>
                      ) : (
                        <div className="mt-3">
                          <FieldLabel>{L('Network', 'Red')}</FieldLabel>
                          <GenSelect value={network} onChange={e => setNetwork(e.target.value)} placeholder={L('Select network…', 'Seleccione la red…')} options={checked ? check.networks : []} />
                          <FieldHint>{L('Only networks this device supports are listed.', 'Solo se muestran las redes que admite este equipo.')}</FieldHint>
                          <div className="mt-3 flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                        <div className="w-11 h-11 bg-qp-black rounded-lg grid place-items-center text-qp-yellow flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.qr}</span></div>
                        <div>
                          <div className="text-[13px] font-semibold text-text-1">{L('eSIM QR will be printed at checkout', 'El QR de la eSIM se imprimirá al cobrar')}</div>
                          <div className="text-[11px] text-text-2">{L('Customer scans with device during setup.', 'El cliente lo escanea con el equipo durante la configuración.')}</div>
                        </div>
                      </div>
                        </div>
                      )}
                    </fieldset>
                  </div>
                )}
              </FlowSection>
            </FlowGrid>
          </div>
        )}

        {step === 3 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title={L('Number Source', 'Origen del número')} sub={canPortIn ? L('New line or porting an existing number.', 'Línea nueva o portar un número existente.') : L('eSIM activations use a new number.', 'Las activaciones eSIM usan un número nuevo.')}>
                {canPortIn ? (
                  <Seg options={[{ value: 'new', label: L('New Number', 'Nuevo número') }, { value: 'port', label: L('Port-in', 'Portabilidad') }]} value={mode} onChange={setMode} />
                ) : (
                  <Seg options={[{ value: 'new', label: L('New Number', 'Nuevo número') }]} value="new" onChange={() => {}} />
                )}
              </FlowSection>
              <FlowSection num={2} title={L('Service ZIP', 'Código postal del servicio')} sub={L('Service area for the new line.', 'Área de servicio de la nueva línea.')}>
                <FieldLabel>{L('Zip Code', 'Código postal')}</FieldLabel>
                <FieldInput mono inputMode="numeric" placeholder="33135" value={zip} onBlur={touch('zip')} onChange={e => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))} />
                {touched.zip && zipErr && <GenErr>{zipErr}</GenErr>}
              </FlowSection>
            </FlowGrid>
            {mode === 'port' && (
              <div className="mt-5 anim-in">
                <FlowGrid>
                  <FlowSection num={3} title={L('Port-In Information', 'Información de portabilidad')} sub={L('The customer\'s existing number and the name on that account.', 'El número actual del cliente y el titular de esa cuenta.')}>
                    {portField('phone', L('Phone Number', 'Número de teléfono'), { input: { mono: true, placeholder: '(305) 555-0198' }, display: fmtPhone, filter: v => v.replace(/\D/g, '').slice(0, 10) })}
                    <div className="grid grid-cols-2 gap-2.5 mt-3">
                      {portField('first', L('First Name', 'Nombre'))}
                      {portField('last', L('Last Name', 'Apellido'))}
                    </div>
                    <FieldHint>{L('Must match the current carrier\'s records exactly.', 'Debe coincidir exactamente con los registros del operador actual.')}</FieldHint>
                  </FlowSection>
                  <FlowSection num={4} title={L('Current Carrier Account', 'Cuenta del operador actual')} sub={L('Required by the losing carrier to release the number.', 'Las pide el operador anterior para liberar el número.')}>
                    {portField('account', L('Account Number', 'Número de cuenta'), { input: { mono: true, placeholder: '12345678' }, filter: v => v.replace(/\D/g, '') })}
                    {portField('pin', 'PIN', { className: 'mt-3', input: { mono: true, type: 'password', inputMode: 'numeric', placeholder: '••••••' }, filter: v => v.replace(/\D/g, '') })}
                    {portField('address', L('Address', 'Dirección'), { className: 'mt-3', input: { placeholder: '123 Main St, Apt 4' } })}
                  </FlowSection>
                </FlowGrid>
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="anim-in">
            <div className="mb-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{L('Select GenMobile Prepaid Plan', 'Seleccione un plan prepago GenMobile')}</h3>
                  <span className="inline-flex items-center h-5 px-2 rounded-full bg-surface-2 border border-border-soft text-[10.5px] font-bold uppercase tracking-wider text-text-2">{simType === 'esim' ? 'eSIM' : 'SIM'}</span>
                </div>
                <div className="text-[12px] text-text-2 mt-1">{L('Select a plan that fits your needs.', 'Seleccione un plan que se ajuste a sus necesidades.')}</div>
              </div>
            </div>
            {plans.length === 0 ? <GenEmpty title={L('No plans available', 'No hay planes disponibles')} body={L('GenMobile returned no eligible plans. Try again later or contact GenMobile support.', 'GenMobile no devolvió planes elegibles. Intente más tarde o comuníquese con el soporte de GenMobile.')} /> : <div role="radiogroup" aria-label={L('Select GenMobile Prepaid Plan', 'Seleccione un plan prepago GenMobile')} className="grid grid-cols-3 gap-3 items-stretch">
              {plans.map(p => (
                <div key={p.id} role="radio" aria-checked={plan?.id === p.id} tabIndex={0} className="h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qp-red"
                  onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickPlan(p); } }}>
                  <window.PlanCardDetailed plan={p} selected={plan?.id === p.id} onSelect={() => pickPlan(p)} onDetails={setDetailsPlan} />
                </div>
              ))}
            </div>}
            {plan && plans.length > 0 && <GenPayAheadGrid lang={lang} months={months} onChange={pickMonths} plan={plan} discounts={res.discounts} />}
            {plan && (
              <Disclosure className="mt-5"
                headLabel={`$${pa.price.toFixed(2)} | ${L('Plan Disclaimer. Must Read Out Loud.', 'Aviso del Plan. Debe Leerse en Voz Alta.')}`}
                body={GEN_PLAN_DISCLAIMER[lang === 'es' ? 'es' : 'en']}
                terms={L('Terms & Conditions ›', 'Términos y condiciones ›')} onTerms={() => window.open(GEN_TERMS_URL, '_blank', 'noopener')}
                acked={planAck} onAck={setPlanAck}
                label={L('I have read the above information to the customer.', 'He leído la información anterior al cliente.')} />
            )}
          </div>
        )}

        {step === 5 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title={L('Service Address', 'Dirección del servicio')} sub={L('Where the customer will use the line.', 'Dónde usará la línea el cliente.')}>
                <FieldLabel>{L('City', 'Ciudad')}</FieldLabel>
                <FieldInput placeholder="Miami" value={city} onBlur={touch('city')} onChange={e => setCity(e.target.value.replace(/[^A-Za-z ]/g, ''))} />
                {touched.city && cityErr && <GenErr>{cityErr}</GenErr>}
                <FieldLabel className="mt-3">{L('State', 'Estado')}</FieldLabel>
                <GenSelect value={stateCode} onBlur={touch('state')} onChange={e => setStateCode(e.target.value)} placeholder={L('Select…', 'Seleccione…')} options={GEN_STATES.map(([name, code]) => ({ value: code, label: name }))} />
                {touched.state && stateErr && <GenErr>{stateErr}</GenErr>}
              </FlowSection>
              <FlowSection num={2} title={L('Account PIN', 'PIN de la cuenta')} sub={L('The customer uses this PIN to manage the account.', 'El cliente usa este PIN para administrar la cuenta.')}>
                <FieldLabel>{L('Enter 6 digits PIN', 'Ingrese un PIN de 6 dígitos')}</FieldLabel>
                <FieldInput mono type="password" inputMode="numeric" placeholder="••••••" value={pin} onBlur={touch('pin')} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                {touched.pin && pinErr && <GenErr>{pinErr}</GenErr>}
                <FieldLabel className="mt-3">{L('Confirm 6 digits PIN', 'Confirme el PIN de 6 dígitos')}</FieldLabel>
                <FieldInput mono type="password" inputMode="numeric" placeholder="••••••" value={pin2} onBlur={touch('pin2')} onChange={e => setPin2(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                {touched.pin2 && pin2Err && <GenErr>{pin2Err}</GenErr>}
                <ul className="m-0 mt-3 p-0 list-none flex flex-col gap-1.5">
                  <GenRule ok={pinI.six}>{L('Exactly 6 digits', 'Exactamente 6 dígitos')}</GenRule>
                  <GenRule ok={pinI.six && !pinI.same}>{L('Not all the same digit (e.g. 111111)', 'No todos iguales (ej. 111111)')}</GenRule>
                  <GenRule ok={pinI.six && !pinI.seq}>{L('Not sequential (e.g. 123456, 654321)', 'No consecutivo (ej. 123456, 654321)')}</GenRule>
                  <GenRule ok={pinI.six && pin2 === pin}>{L('Both PINs match', 'Ambos PIN coinciden')}</GenRule>
                </ul>
              </FlowSection>
            </FlowGrid>
          </div>
        )}

        {step === 6 && (
          <div className="anim-in">
            <div className="grid grid-cols-2 gap-3 mb-5">
              <ReviewCard label={L('Carrier', 'Operador')}>
                <div className="flex items-center gap-2"><CarrierLogo id={carrier.id} size={28} radius={6} /><span>{carrier.name}</span></div>
              </ReviewCard>
              <ReviewCard label={L('Plan', 'Plan')} sub={[plan?.data && plan.data !== '—' ? plan.data : null, months > 1 ? `${months} ${L('months', 'meses')}` : L('30 days', '30 días')].filter(Boolean).join(' · ')}>{pa.name}</ReviewCard>
              <ReviewCard label={L('Number', 'Número')} sub={`${mode === 'port' ? L('Port-in', 'Portabilidad') : L('New', 'Nuevo')} · ZIP ${zip}`}>
                {mode === 'new' ? L('Assigned at activation', 'Asignado al activar') : ckqFmtPhone(port.phone)}
              </ReviewCard>
              <ReviewCard label={L('SIM / Device', 'SIM / Equipo')} subMono={`IMEI ${imeiDigits}`}
                sub={deviceUnit ? `${L('Device from stock', 'Equipo del inventario')} · ${deviceUnit.skuId}` : null}>{simLabel}</ReviewCard>
              <div className="col-span-2"><ReviewCard label={L('Customer', 'Cliente')} sub={L('Account PIN set', 'PIN de cuenta configurado')}>{city}, {GEN_STATE_NAMES[stateCode] || stateCode}</ReviewCard></div>
              {mode === 'port' && (
                <div className="col-span-2">
                  <ReviewCard label={L('Port info', 'Datos de portabilidad')} sub={`${L('Account', 'Cuenta')} ${port.account} · PIN ${port.pin} · ${port.address}`}>
                    {port.first} {port.last} · {ckqFmtPhone(port.phone)}
                  </ReviewCard>
                </div>
              )}
            </div>
            <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <Row label={pa.name} value={`$${pa.price.toFixed(2)}`} />
              <div className="pt-2.5 mt-1 border-t border-border-soft"><Row label={L('Due today', 'Total hoy')} value={`$${pa.price.toFixed(2)}`} big /></div>
            </div>
            <Disclosure review terms="" headLabel={L('Review Terms & Conditions', 'Revisar Términos y Condiciones')} acked={reviewAck} onAck={setReviewAck} className="mt-3"
              label={L('I have read the following information to the customer.', 'He leído la siguiente información al cliente.')} />
          </div>
        )}

        {step === 2 && prodErr && window.QpayDesignSystem_d083ea && <div className="mt-5">{React.createElement(window.QpayDesignSystem_d083ea.VMessage, { severity: 'error' }, prodErr)}</div>}

        <FlowFooter>
          <BtnGhost onClick={goBack}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
          <div className="flex-1" />
          {step === 2 && <BtnPrimary disabled={!simOk} onClick={continueSim}>{tr.continue}</BtnPrimary>}
          {step > 2 && step < 6 && <BtnPrimary disabled={!canNext} onClick={() => setStep(s => s + 1)}>{tr.continue}</BtnPrimary>}
          {step === 6 && <BtnPrimary disabled={!reviewAck} onClick={() => { commit(); onCancel(); }}>{L('Add to cart', 'Agregar al carrito')} · ${pa.price.toFixed(2)}</BtnPrimary>}
        </FlowFooter>
      </FlowCard>
      <GenPromoBanner res={res} lang={lang} />

      {detailsPlan && (
        <PlanDetailsDrawer plan={genDetailsPlan(detailsPlan, lang)} carrier={carrier} isSelected={plan?.id === detailsPlan.id}
          onClose={() => setDetailsPlan(null)} onSelect={() => { pickPlan(detailsPlan); setDetailsPlan(null); }} />
      )}

      {dialog && (() => {
        const bl = dialog === 'blacklisted';
        const close = () => { setDialog(null); if (bl) changeImei('', null); };
        return ReactDOM.createPortal(
          <>
            {/* Not dismissable by the backdrop (legacy) — only the footer actions close it. */}
            <div className="absolute inset-0 bg-black/40 z-40 anim-in" />
            <div role="alertdialog" aria-modal="true" aria-labelledby="gen-dlg"
              className="absolute right-0 top-0 bottom-0 w-[480px] max-w-full bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer shadow-qp-lg">
              <div className="flex items-center gap-3 px-5 h-14 border-b border-border-soft flex-shrink-0">
                <span className={'w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 ' + (bl ? 'text-qp-red bg-qp-red/10' : 'text-qp-orange bg-qp-orange/10')}><span className="w-[18px] h-[18px] inline-flex">{Icon.warning}</span></span>
                <h3 id="gen-dlg" className="text-base font-bold tracking-tight-2 text-text-1 m-0 flex-1">{bl ? L('IMEI Blacklisted', 'IMEI en lista negra') : L('Carrier Locked', 'Bloqueado por operador')}</h3>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <div className="rounded-xl border p-4 flex items-start gap-3" style={bl ? { background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' } : { background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
                  <span className={'w-5 h-5 inline-flex flex-shrink-0 mt-px ' + (bl ? 'text-qp-red' : 'text-qp-orange')}>{Icon.warning}</span>
                  <p className="text-[13px] text-text-1 m-0 leading-snug" style={{ textWrap: 'pretty' }}>
                    {bl
                      ? L('The device IMEI you have entered is blacklisted. Please enter a different IMEI in order to proceed', 'El IMEI del dispositivo que ingresó está en la lista negra. Ingrese un IMEI diferente para continuar')
                      : L('The device IMEI you have entered may be carrier locked. Proceed with caution', 'El IMEI del dispositivo que ingresó podría estar bloqueado por el operador. Continúe con precaución')}
                  </p>
                </div>
              </div>
              <div className="px-5 py-4 border-t border-border-soft flex items-center justify-end gap-2.5 flex-shrink-0">
                {bl ? (
                  <BtnPrimary autoFocus onClick={close}>{L('Re-enter IMEI', 'Reingresar IMEI')}</BtnPrimary>
                ) : (
                  <>
                    <ALNeg onClick={() => { setDialog(null); setCheck({ error: L('The device IMEI you have entered may be carrier locked. Proceed with caution', 'El IMEI del dispositivo que ingresó podría estar bloqueado por el operador. Continúe con precaución'), retry: true }); }}>{L('Cancel', 'Cancelar')}</ALNeg>
                    <BtnPrimary autoFocus onClick={() => { setDialog(null); applyDevice(res.deviceInfo); }}>{L('Proceed', 'Continuar')}</BtnPrimary>
                  </>
                )}
              </div>
            </div>
          </>, document.getElementById('stage') || document.body);
      })()}

      <GenBusy msg={busy} />
      <GenToast toast={toast} onClose={() => setToast(null)} closeLabel={L('Dismiss notification', 'Descartar notificación')} />

      <GenTwPanel resetLabel={lang === 'es' ? 'Restablecer ajustes' : 'Reset tweaks'} show={showTweaksBtn} title={L('GenMobile Activation responses', 'Respuestas de Activación GenMobile')} closeLabel={L('Close', 'Cerrar')}>
        <div className="text-[11px] text-text-2 leading-snug">{L('Demo answers from the GenMobile API. Device changes apply on the next IMEI check (edit the IMEI).', 'Respuestas demo de la API de GenMobile. Los cambios del equipo se aplican en la próxima verificación del IMEI (edite el IMEI).')}</div>
        <GenTwRow title={L('Device check result', 'Resultado de la verificación')} hint={L('What device-info returns for the IMEI.', 'Lo que devuelve device-info para el IMEI.')}>
          <GenTwSelect
            value={res.deviceInfoError ? (res.deviceInfoError.detail ? 'err' : 'errnd') : di.blocked === 'blocked' ? 'blacklisted' : di.carrierLocked !== 'unlocked' ? 'locked' : !di.isEsim && !di.isPsim ? 'none' : di.isEsim && di.isPsim ? 'both' : di.isEsim ? 'esim' : 'psim'}
            onChange={v => {
              const base = { ...di, blocked: 'clean', carrierLocked: 'unlocked', isEsim: true, isPsim: true };
              const next = v === 'esim' ? { ...base, isPsim: false } : v === 'psim' ? { ...base, isEsim: false } : v === 'none' ? { ...base, isEsim: false, isPsim: false }
                : v === 'blacklisted' ? { ...base, blocked: 'blocked' } : v === 'locked' ? { ...base, carrierLocked: 'locked' } : base;
              setRes('deviceInfo', next);
              setRes('deviceInfoError', v === 'err' ? { detail: L('IMEI not found in device database', 'IMEI no encontrado en la base de equipos') } : v === 'errnd' ? {} : null);
            }}
            options={[
              ['both', L('Compatible · eSIM + physical SIM', 'Compatible · eSIM + SIM física')],
              ['esim', L('Compatible · eSIM only', 'Compatible · solo eSIM')],
              ['psim', L('Compatible · physical SIM only', 'Compatible · solo SIM física')],
              ['none', L('Not compatible', 'No compatible')],
              ['blacklisted', L('IMEI blacklisted', 'IMEI en lista negra')],
              ['locked', L('Carrier locked', 'Bloqueado por operador')],
              ['err', L('API error (with detail)', 'Error de API (con detalle)')],
              ['errnd', L('API error (no detail)', 'Error de API (sin detalle)')],
            ]} />
        </GenTwRow>
        <GenTwRow title={L('eSIM networks offered', 'Redes eSIM ofrecidas')} hint={L('Networks listed in the eSIM Network dropdown.', 'Redes del menú de red eSIM.')}>
          <div className="flex flex-wrap gap-1.5">
            {[['TMO_MVNO', 'ROSE'], ['ATT_MVNO', 'SKY'], ['DISH_5G', 'ORANGE']].map(([c, lbl]) => {
              const on = di.networkCodes.includes(c);
              return <button key={c} type="button" onClick={() => setDI('networkCodes', on ? di.networkCodes.filter(x => x !== c) : [...di.networkCodes, c])} className={'h-7 px-2.5 rounded-full border text-[11.5px] font-semibold ' + (on ? 'bg-qp-red text-white border-qp-red' : 'bg-surface text-text-2 border-border-soft')}>{lbl}</button>;
            })}
          </div>
        </GenTwRow>
        <GenTwRow title={L('Physical SIM check', 'Verificación de SIM física')} hint={L('validate-sim result when Continue is pressed.', 'Resultado de validate-sim al continuar.')}>
          <GenTwSelect value={res.validateSimError ? (res.validateSimError.detail ? 'err' : 'errnd') : !res.validateSim.isValidSim ? 'invalid' : String(res.validateSim.carrier).toUpperCase() === 'TMB' ? 'tmb' : 'ok'}
            onChange={v => {
              setRes('validateSimError', v === 'err' ? { detail: L('SIM not found in inventory', 'SIM no encontrada en el inventario') } : v === 'errnd' ? {} : null);
              if (v !== 'err' && v !== 'errnd') setRes('validateSim', v === 'invalid' ? { isValidSim: false, carrier: 'DISHATT' } : v === 'tmb' ? { isValidSim: true, carrier: 'TMB' } : { isValidSim: true, carrier: 'DISHATT' });
            }}
            options={[['ok', L('Valid SIM', 'SIM válida')], ['invalid', L('SIM is invalid', 'SIM inválida')], ['tmb', L('TMB SIM (use alternate)', 'SIM TMB (usar otra)')], ['err', L('API error (with detail)', 'Error de API (con detalle)')], ['errnd', L('API error (no detail)', 'Error de API (sin detalle)')]]} />
        </GenTwRow>
        <GenTwToggle title={L('Values in capital letters', 'Valores en mayúsculas')} hint={L('Results must be the same as with lower-case values.', 'El resultado debe ser igual que con minúsculas.')} on={!!res.capsValues} onClick={() => setRes('capsValues', !res.capsValues)} />
        <GenTwToggle title={L('Port-in allowed for eSIM', 'Portabilidad permitida con eSIM')} hint={L('Off: eSIM activations can only use a new number.', 'Apagado: eSIM solo con número nuevo.')} on={res.flags.GenMobileEsimForPortIsEnabled} onClick={() => setRes('flags', { ...res.flags, GenMobileEsimForPortIsEnabled: !res.flags.GenMobileEsimForPortIsEnabled })} />
        <GenTwToggle title={L('Pay-ahead discounts', 'Descuentos de pago adelantado')} hint={L('Off: price = plan × months.', 'Apagado: precio = plan × meses.')} on={res.discounts.length > 0} onClick={() => setRes('discounts', res.discounts.length ? [] : GEN_SAMPLE_DISCOUNTS)} />
        <GenBannerTweaks lang={lang} res={res} setRes={setRes} />
        <GenTwToggle title={L('Plans fail to load', 'Fallan los planes')} hint={L('Shown when Continue is pressed on SIM.', 'Se muestra al continuar desde SIM.')} on={!!res.activationProductsError} onClick={() => setRes('activationProductsError', !res.activationProductsError)} />
      </GenTwPanel>
    </div>
  );
}

Object.assign(window, { GenActivation });
