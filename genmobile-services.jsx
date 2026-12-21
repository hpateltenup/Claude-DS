// GenMobile — LOOKUP-based services: Account Lookup, Change Plan, Add-ons,
// SIM Swap, Number Change. Shared LOOKUP (phone + keypad +
// explicit Lookup) and VERIFY (accountPassword) with a 15-minute verified
// session. Outcomes come from GEN_RES (customer/details, sim-swap, mdn-swap …).

function GenService({ kind, tr, lang, showTweaksBtn, onCancel, onChangeCarrier, onAdd, onOrders, initialPhone, onOpenService, onRefill }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'genmobile');
  const [res, setRes] = useGenRes();
  const { toast, setToast, ok, bad } = useGenToast();
  const { busy, wait } = useGenBusy();
  const cd = res.customerDetails;
  const fromAccount = !!initialPhone && kind !== 'accountLookup';
  const startVerified = !!initialPhone && genSession.valid(initialPhone);

  // LOOKUP
  const [phone, setPhone] = React.useState(initialPhone || '');
  const [lookup, setLookup] = React.useState(initialPhone ? genLookup(res, initialPhone) : null);
  const found = !!(lookup && lookup.customer);
  // Add-ons are one product list for every customer: loaded with the lookup; none / error stops on LOOKUP (no PIN asked).
  const addons = kind === 'addons' && !res.serviceProductsError ? genCatalog(res.serviceProducts).addons : [];
  const addonsBlock = kind === 'addons' && found && (res.serviceProductsError ? 'error' : addons.length === 0 ? 'none' : null);
  const netTag = genNetTag(cd);
  const [lookErr, setLookErr] = React.useState('');
  // Like AT&T: the lookup runs as soon as the 10th digit lands (keypad or keyboard).
  const runLookup = (n) => wait(L('Looking up customer...Please wait', 'Buscando al cliente... Por favor espere'), 700, () => setLookup(genLookup(res, n)));
  const press = (k) => {
    setLookErr('');
    if (k === 'del') { setLookup(null); setPhone(p => p.slice(0, -1)); return; }
    if (phone.length >= 10) return;
    const n = phone + k;
    setLookup(null); setPhone(n);
    if (n.length === 10) runLookup(n);
  };
  // VERIFY
  const [step, setStep] = React.useState(startVerified && !addonsBlock ? 4 : 2);
  const [pin, setPin] = React.useState('');
  const [pinTouched, setPinTouched] = React.useState(false);
  const [pinBad, setPinBad] = React.useState(false);
  const [otpKey, setOtpKey] = React.useState(0);
  const [, setTwTick] = React.useState(0);
  const pinReady = genPinLenOk(pin);
  const [skipped, setSkipped] = React.useState(startVerified);
  const leave = () => (fromAccount ? onOpenService('accountLookup', phone) : onCancel());
  const backToStart = () => (fromAccount ? leave() : setStep(skipped ? 2 : 3));

  // ADD-ONS
  const [addonId, setAddonId] = React.useState(null);
  const [addonDetails, setAddonDetails] = React.useState(null);
  const [aoOpen, setAoOpen] = React.useState(true);
  const [ack, setAck] = React.useState(false);
  const addon = addons.find(a => a.id === addonId);
  // SIM SWAP
  const [swapPin, setSwapPin] = React.useState('');
  const [newSim, setNewSim] = React.useState('');
  const [touched, setTouched] = React.useState({});
  const touch = (k) => () => setTouched(t => ({ ...t, [k]: true }));
  const [banner, setBanner] = React.useState(null);
  const [doneInfo, setDoneInfo] = React.useState(null);
  // NUMBER CHANGE
  const [ncPin, setNcPin] = React.useState('');
  const [ncZip, setNcZip] = React.useState('');
  const [ncState, setNcState] = React.useState(1);

  const [prodReady, setProdReady] = React.useState(kind !== 'changePlan' && kind !== 'addons');
  const enterService = () => {
    setBanner(null); setStep(4);
    if (kind === 'changePlan' || kind === 'addons') {
      setProdReady(false);
      wait(kind === 'changePlan' ? L('Getting Available Products...Please Wait', 'Obteniendo productos disponibles...Por favor espere') : L('Getting Available Addons...Please Wait', 'Obteniendo complementos disponibles...Por favor espere'), 800, () => {
        setProdReady(true);
        if (kind === 'changePlan' && res.serviceProductsError) bad(L('We are having trouble retrieving the available products', 'Estamos teniendo problemas para recuperar los productos disponibles'));
      });
    }
    if (kind === 'accountLookup') {
      if (res.balanceError) bad(L("We are having trouble obtaining the customer's data balance", 'Estamos teniendo problemas para obtener el saldo de datos del cliente'));
      if (res.serviceProductsError) bad(L('We are having trouble retrieving the available products', 'Estamos teniendo problemas para recuperar los productos disponibles'));
    }
    if (kind === 'addons') { setAddonId(null); setAck(false); }
  };
  React.useEffect(() => { if (startVerified && !addonsBlock) enterService(); }, []);
  const lookupNumErr = () => !phone ? L('Number required', 'Número requerido') : phone.length !== 10 ? L('Wireless Number must be valid', 'El número inalámbrico debe ser válido') : '';
  const beginVerify = () => {
    if (!found) { const e = lookupNumErr(); if (e) setLookErr(e); return; }
    if (addonsBlock) return;
    if (genSession.valid(phone)) { setSkipped(true); enterService(); return; }
    setSkipped(false); setPin(''); setPinTouched(false); setPinBad(false); setOtpKey(k => k + 1); setStep(3);
  };
  const validatePin = () => {
    setPinTouched(true);
    if (!pinReady) return;
    if (!genPinOk(cd, pin)) { bad(L('Invalid PIN, please try again', 'PIN inválido, por favor intente de nuevo')); setPinBad(true); setPin(''); setOtpKey(k => k + 1); return; }
    genSession.start(phone); enterService();
  };
  const sendLink = () => wait(L('Sending link…Please Wait', 'Enviando enlace…Espere'), 700, () => {
    if (res.sendPassword.ok) ok(L('SUCCESS! You have successfully sent the password link', '¡ÉXITO! Ha enviado correctamente el enlace de contraseña'));
    else bad(L('We are having a problem sending the link', 'Tenemos un problema al enviar el enlace'));
  });
  React.useEffect(() => {
    if (step !== 2 && step !== 3) return;
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select')) { if (step === 3 && e.key === 'Enter') { validatePin(); e.preventDefault(); } return; }
      if (step !== 2) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter') { beginVerify(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, phone, found, pin]);

  // PIN (4 or 6) / SIM / ZIP field errors
  const pinErr = (v) => !v ? L('PIN is required', 'El PIN es requerido') : (v.length !== 4 && v.length !== 6) ? L('PIN must be 4 digits or 6 digits long', 'El PIN debe tener 4 dígitos o 6 dígitos') : '';
  const simDigits = newSim.replace(/\D/g, '');
  const simErr = !simDigits ? L('SIM number is required', 'El número de SIM es requerido') : (simDigits.length < 19 || simDigits.length > 20) ? L('SIM must be between 19 and 20 digits', 'La SIM debe tener entre 19 y 20 dígitos') : '';
  const zipErr = !ncZip ? L('ZIP code is required', 'El código postal es requerido') : ncZip.length !== 5 ? L('ZIP code must be 5 digits', 'El código postal debe tener 5 dígitos') : '';
  const wrongPin = (v) => !genPinOk(cd, v);
  const [badPinFor, setBadPinFor] = React.useState('');
  const activateSim = () => wait(L('SIM Change in Progress', 'Cambio de SIM en progreso'), 1000, () => {
    if (wrongPin(swapPin)) { bad(L('Invalid Password/PIN.', 'La Contraseña/PIN es inválida.')); setBadPinFor('swap'); return; }
    const r = res.simSwap;
    if (!r.ok) {
      if (r.detail) bad(r.detail);
      else setBanner(L('Oh no! Something must have happened while trying to communicate with GenMobile. Please click "Activate SIM" to try again.', '¡Oh no! Algo debe haber sucedido al intentar comunicarse con GenMobile. Por favor haga clic en "Activar SIM" para intentarlo de nuevo.'));
      return;
    }
    setBanner(null); ok(L('SIM change successful!', '¡Cambio de SIM exitoso!'));
    setRes('customerDetails', { ...cd, sim: simDigits });
    setDoneInfo({ from: cd.sim, to: simDigits }); setStep(5);
  });
  const ncContinue = () => {
    if (wrongPin(ncPin)) { bad(L('Invalid Password/PIN.', 'La Contraseña/PIN es inválida.')); setBadPinFor('nc'); return; }
    setBanner(null); setNcState(2);
  };
  const ncConfirm = () => wait(L('Phone Number Change In Progress', 'Cambio de Número de Teléfono en Progreso'), 1100, () => {
    const r = res.mdnSwap;
    if (!r.ok) {
      if (r.detail) bad(r.detail);
      setBanner(L('Oh no! Something went wrong while trying to communicate with GenMobile. Please click "Continue" to try again.', '¡Oh no! Algo sucedió al intentar comunicarse con GenMobile. Por favor haga clic en "Continuar" para intentar de nuevo.'));
      setNcState(1); return;
    }
    if (!r.newMdn) {
      const orderId = 'MDN-' + String(Math.floor(1e5 + Math.random() * 9e5));
      window.poAddGenOrder && window.poAddGenOrder({ id: orderId, customer: cd.firstName, phone: ckqFmtPhone(phone), mdn: true, lang });
      onOrders(orderId); return;
    }
    ok(L('Phone Number Change Successful!', '¡Cambio de Número de Teléfono Exitoso!'));
    genSession.start(r.newMdn);
    setRes('customerDetails', { ...cd, phoneNumber: r.newMdn });
    setDoneInfo({ from: phone, to: r.newMdn }); setStep(5);
  });

  const svcLabel = { accountLookup: L('ACCOUNT', 'CUENTA'), changePlan: L('CHANGE', 'CAMBIAR'), addons: L('ADD-ONS', 'COMPLEMENTOS'), simSwap: L('SIM SWAP', 'CAMBIO DE SIM'), numberChange: L('NUMBER CHANGE', 'CAMBIO DE NÚMERO') }[kind];
  const tail = kind === 'accountLookup' ? [] : kind === 'changePlan' ? [{ n: 5, label: L('CONFIRM', 'CONFIRMAR') }, { n: 6, label: L('PAY', 'PAGAR') }]
    : [{ n: 5, label: kind === 'addons' ? L('PAY', 'PAGAR') : L('DONE', 'LISTO') }];
  const steps = [{ n: 1, label: L('CARRIER', 'OPERADOR') }, { n: 2, label: L('LOOKUP', 'BUSCAR') }, { n: 3, label: L('VERIFY', 'VERIFICAR') }, { n: 4, label: svcLabel }, ...tail];
  const title = { accountLookup: tr.accountLookupTitle, changePlan: tr.planChangeTitle, addons: tr.addonsTitle, simSwap: tr.simSwapTitle, numberChange: tr.numberChangeTitle }[kind];
  const sub = { accountLookup: tr.accountLookupDesc, changePlan: tr.planChangeDesc, addons: L('Add an add-on to this line', 'Agregue un complemento a esta línea'), simSwap: tr.simSwapDesc, numberChange: tr.numberChangeDesc }[kind];
  const portStatus = genPortStatus(res);
  const today = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  const backBtn = (fn) => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
  const orangeBanner = banner && <div className="mb-4"><GenAlert tone="orange" body={banner} /></div>;

  return (
    <div>
      <FlowHead onBack={onCancel} title={title} sub={sub} step={step} steps={steps} carrierId="genmobile" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {step === 2 && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div>
                <div className="bg-surface-2 border border-border-soft rounded-2xl p-5">
                  <div className={genLbl + ' mb-2'}>{L('Phone number', 'Número de teléfono')}</div>
                  <div className="font-mono text-[34px] font-bold tabular-nums tracking-tight-3 text-text-1 flex items-center whitespace-nowrap">
                    <span className={phone.length === 0 ? 'text-text-3' : ''}>{ckqFmtPhone(phone)}</span>
                    {phone.length < 10 && <span className="inline-block w-0.5 h-7 bg-qp-red animate-pulse ml-1" />}
                  </div>
                </div>
                {lookErr && <GenErr>{lookErr}</GenErr>}
                {!lookup && !lookErr && <FieldHint>{L('Type or use the keypad. The lookup runs on the 10th digit.', 'Escriba o use el teclado. La búsqueda se hace al 10.º dígito.')} <span className="text-text-3">{L('(Demo: a number ending in 0000 returns “not found”.)', '(Demo: un número que termina en 0000 no se encuentra.)')}</span></FieldHint>}
                {lookup && lookup.error != null && <div className="mt-4"><GenAlert title={L('Account not found', 'Cuenta no encontrada')} body={lookup.error || L('Unable to find the customer', 'No se puede encontrar al cliente')} /></div>}
                {addonsBlock === 'error' && <div className="mt-4"><GenAlert title={L('Add-ons unavailable', 'Complementos no disponibles')} body={L('We are having trouble retrieving the available add-ons', 'Tenemos problemas para obtener los complementos disponibles')} /></div>}
                {addonsBlock === 'none' && <div className="mt-4"><GenAlert tone="orange" title={L('No add-ons available', 'No hay complementos disponibles')} body={L('GenMobile has no add-ons to offer right now.', 'GenMobile no tiene complementos disponibles en este momento.')} /></div>}
              </div>
              <GenKeypad onPress={press} deleteLabel={L('Delete', 'Borrar')} />
            </div>
            {found && (
              <div className="mt-6 anim-in">
                <div className={genLbl + ' mb-2.5'}>{L('Matched line', 'Línea encontrada')}</div>
                <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                  <div className="flex items-center gap-6 flex-wrap">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      <div className={genLbl + ' mb-1'}>{L('Number', 'Número')}</div>
                      <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{ckqFmtPhone((lookup.customer && lookup.customer.phoneNumber) || phone)}</div>
                    </div>
                    {portStatus && <ALCol label={L('Port Status', 'Estado de la Portabilidad')}><span className="truncate" title={portStatus}>{portStatus}</span></ALCol>}
                    <ALCol label={L("Today's Date", 'Fecha de Hoy')}><span className="tabular-nums">{today}</span></ALCol>
                  </div>
                </div>
              </div>
            )}
            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              {kind === 'accountLookup' && found && <BtnGhost onClick={() => onRefill(phone)}><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{L('Make Payment', 'Realizar Pago')}</BtnGhost>}
              <BtnPrimary disabled={(phone.length === 10 && !found) || !!addonsBlock} onClick={beginVerify}>{L('Begin verification', 'Iniciar verificación')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {step === 3 && (
          <div className="anim-in">
            <StepHeading title={L('PIN verification', 'Verificación de PIN')} sub={L('Please enter the account PIN to access additional features.', 'Por favor ingrese el PIN de la cuenta para acceder a funciones adicionales.')} />
            <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
              <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.shield}</span>
              <div>
                <div className="text-[13px] font-bold text-text-1">{L('Account PIN for', 'PIN de la cuenta de')} <span className="font-mono tabular-nums">{ckqFmtPhone(phone)}</span></div>
                <p className="text-[12px] text-text-2 m-0 mt-0.5">{L('Ask the customer for the PIN on their GenMobile account, then enter it below.', 'Pida al cliente el PIN de su cuenta GenMobile y luego ingréselo abajo.')}</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-border-soft bg-surface-2 p-5">
              <FieldLabel>{L('Enter PIN', 'Ingrese el PIN')}</FieldLabel>
              <GenPinBoxes resetKey={otpKey} invalid={pinBad} onChange={v => { setPin(v); setPinBad(false); setPinTouched(false); }} onEnter={validatePin} />
              {pinBad ? <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{L('Invalid PIN, please try again', 'PIN inválido, por favor intente de nuevo')}</div>
                : pinTouched && !pin ? <GenErr>{L('PIN is required', 'El PIN es requerido')}</GenErr>
                : pinTouched && !pinReady ? <GenErr>{L('PIN must be 4 or 6 digits', 'El PIN debe tener 4 o 6 dígitos')}</GenErr>
                : <FieldHint>{L('Enter the customer’s 4- or 6-digit account PIN to verify.', 'Ingrese el PIN de cuenta de 4 o 6 dígitos del cliente para verificar.')} <span className="text-text-3">{L(`(Demo PIN: ${(cd.secretInformation && cd.secretInformation.accountPassword) || '—'})`, `(PIN demo: ${(cd.secretInformation && cd.secretInformation.accountPassword) || '—'})`)}</span></FieldHint>}
              <div className="mt-4 pt-3.5 border-t border-border-soft flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-text-2">
                <span>{L('Forgot your password?', '¿Olvidó su contraseña?')}</span>
                <span className="text-text-3" aria-hidden="true">|</span>
                <span>{L('Resend password reset link.', 'Reenviar enlace de contraseña para restablecer.')}</span>
                <button type="button" onClick={sendLink} className="font-semibold text-qp-red hover:underline focus-visible:ring-2 focus-visible:ring-qp-red rounded">{L('Send Link', 'Enviar Enlace')}</button>
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStep(2))}
              <div className="flex-1" />
              <BtnPrimary disabled={!pinReady} onClick={validatePin}>{L('Validate PIN', 'Validar PIN')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {kind === 'accountLookup' && step === 4 && (
          <GenAccountView lang={lang} tr={tr} phone={phone} skipped={skipped} res={res}
            onBack={backToStart} onOpenService={(k) => onOpenService(k, phone)} onRefill={() => onRefill(phone)} />
        )}
        {kind === 'changePlan' && step >= 4 && (step > 4 || prodReady) && (
          <GenChangePlan lang={lang} tr={tr} phone={phone} step={step} setStep={setStep} skipped={skipped} res={res} wait={wait} ok={ok} bad={bad}
            onBackFromChange={backToStart} onKeep={leave} onAdd={(it) => { onAdd(it); onCancel(); }} />
        )}

        {kind === 'addons' && step === 4 && prodReady && (
          <div className="anim-in">
            {skipped && <GenSessionNote lang={lang} />}
            <StepHeading title={L('Select Add-on', 'Seleccionar complemento')} sub={L('Choose one add-on for this line', 'Elija un complemento para esta línea')} />
            {addons.length > 0 && (
              <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl overflow-hidden">
                <button type="button" onClick={() => setAoOpen(v => !v)} aria-expanded={aoOpen}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-surface/60 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red focus-visible:ring-inset">
                  <span className="text-[13px] font-bold text-text-1">{L('Interested in adding an add-on to this plan?', '¿Interesado en agregar un complemento a este plan?')}</span>
                  <span className="flex items-center gap-1.5 text-[12px] font-bold text-qp-red flex-shrink-0">
                    {aoOpen ? L('Hide add-ons', 'Ocultar complementos') : L('Yes, show me add-ons', 'Sí, muéstrame complementos')}
                    <span className={'w-3.5 h-3.5 inline-flex transition-transform' + (aoOpen ? ' rotate-180' : '')}>{Icon.chevronDown}</span>
                  </span>
                </button>
                {aoOpen && (
                  <div className="px-4 pb-4 pt-1 border-t border-border-soft">
                    <div className="flex items-center justify-between mb-3 mt-2.5 flex-wrap gap-2.5">
                      <div className="text-[13px] font-bold text-text-1">{L('Add-ons', 'Complementos')} <span className="text-text-3 font-normal">— {L('one per purchase', 'uno por compra')}</span></div>
                    </div>
                    <div className="bg-surface border border-border-soft rounded-lg divide-y divide-border-soft">
                      {addons.map(a => {
                        const on = addonId === a.id;
                        return (
                          <div key={a.id} className="grid items-center gap-3 px-3.5 py-3" style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto' }}>
                            <button type="button" onClick={() => setAddonId(on ? null : a.id)} aria-pressed={on} aria-label={a.name}
                              className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' + (on ? 'bg-qp-red border-qp-red text-white' : 'border-border-strong text-transparent')}>
                              <span className="w-3 h-3 inline-flex">{Icon.check}</span>
                            </button>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-semibold text-text-1">{a.name}</div>
                              {a.perks.length > 0 && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{a.perks.join(' · ')}</div>}
                              <button type="button" onClick={() => setAddonDetails(a)} className="text-[10.5px] font-bold text-qp-red hover:underline mt-1">{L('View details', 'Ver detalles')}</button>
                            </div>
                            <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums whitespace-nowrap text-right">${a.price.toFixed(2)}{netTag && <span className="ml-1 text-[10px] font-semibold text-text-3">{netTag}</span>}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
            {addon && (
              <div aria-live="polite" className="mt-4 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
                <SPRow label={`${addon.name} · 1 × $${addon.price.toFixed(2)}`} value={'$' + addon.price.toFixed(2)} />
                <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={L('Due today', 'A pagar hoy')} value={'$' + addon.price.toFixed(2)} big /></div>
              </div>
            )}
            <FlowFooter>
              {backBtn(backToStart)}
              <div className="flex-1" />
              <ALNeg onClick={leave}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current add-ons', 'No, mantener complementos')}</ALNeg>
              <BtnPrimary disabled={!addon} onClick={() => { setAck(false); setStep(5); }}>{L('Continue', 'Continuar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {kind === 'addons' && step === 5 && addon && (
          <div className="anim-in">
            <StepHeading title={L('Must Read Aloud To The Customer', 'Debe leerse en voz alta al cliente')} sub={L('Read disclosure, then add to cart', 'Lea el aviso, luego agregue al carrito')} />
            <div className={genLbl + ' mt-1 mb-2.5'}>{L('Add on Info', 'Información del complemento')}</div>
            <div aria-live="polite" className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={`${addon.name} · 1 × $${addon.price.toFixed(2)}`} value={'$' + addon.price.toFixed(2)} />
              <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={L('Due today', 'A pagar hoy')} value={'$' + addon.price.toFixed(2)} big /></div>
            </div>
            <GenAllSalesFinal lang={lang} acked={ack} onAck={setAck} />
            <FlowFooter>
              {backBtn(() => { setAck(false); setStep(4); })}
              <div className="flex-1" />
              <ALNeg onClick={leave}><span className="w-4 h-4 inline-flex">{ALStop}</span>{L('No, keep current add-ons', 'No, mantener complementos')}</ALNeg>
              <BtnPrimary disabled={!ack} onClick={() => {
                onAdd({ title: `${carrier.name} ${L('Add-on', 'Complemento')}`, sub: `${ckqFmtPhone(phone)} · ${addon.name}`, price: addon.price, icon: Icon.puzzle, meta: { carrier, phoneNumber: phone, genmobile: genMeta('addon', (({ additionalMonths, overrideExistingPlan, ...r }) => r)(genServiceRequest(cd, phone, addon, 1, false, addon.price))) } });
                onCancel();
              }}>{L('Add add-on to cart', 'Agregar complemento al carrito')} · ${addon.price.toFixed(2)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {kind === 'simSwap' && step === 4 && (
          <div className="anim-in">
            {orangeBanner}
            <StepHeading title={L("Transfer the customer's phone number to a new SIM card.", 'Transferir el número de teléfono del cliente a una nueva tarjeta SIM.')}
              sub={L("Please complete the form below. After successful completion, place the replacement SIM into the back of the customer's phone and power it on. The customer's existing number will be transferred to the new SIM.", 'Complete el formulario a continuación. Tras el éxito, coloque la SIM de reemplazo en la parte posterior del teléfono del cliente y enciéndalo. El número existente del cliente se transferirá a la nueva SIM.')} />
            <FlowGrid>
              <FlowSection num={1} title={L('Current SIM', 'SIM actual')} sub={ckqFmtPhone(phone)}>
                <GenReadOnly label={L('SIM number', 'Número de SIM')} value={genSimText(cd.sim)} mono />
                <FieldLabel className="mt-3">{L('Enter PIN Number', 'Ingrese el Número PIN')}</FieldLabel>
                <FieldInput mono type="password" inputMode="numeric" placeholder="••••" value={swapPin} onBlur={touch('swapPin')} aria-invalid={badPinFor === 'swap' || undefined} onChange={e => { setSwapPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setBadPinFor(''); }} />
                {touched.swapPin && pinErr(swapPin) ? <GenErr>{pinErr(swapPin)}</GenErr> : badPinFor === 'swap' ? <GenErr>{L('Invalid Password/PIN.', 'La Contraseña/PIN es inválida.')}</GenErr> : <FieldHint>{L('4 or 6 digits.', '4 o 6 dígitos.')}</FieldHint>}
              </FlowSection>
              <FlowSection num={2} title={L('New SIM', 'SIM nueva')} sub={L('Scan or type the new SIM', 'Escanee o escriba la nueva SIM')}>
                <FieldLabel>{L('Enter the new SIM number', 'Ingrese el nuevo número de SIM')}</FieldLabel>
                <FieldInput mono inputMode="numeric" placeholder={L('19–20 digit SIM number', 'SIM de 19–20 dígitos')} value={newSim} onBlur={touch('newSim')} onChange={e => setNewSim(e.target.value.replace(/\D/g, '').slice(0, 20))} />
                {touched.newSim && simErr ? <GenErr>{simErr}</GenErr> : <FieldHint>{L('19–20 digits.', '19–20 dígitos.')}</FieldHint>}
              </FlowSection>
            </FlowGrid>
            <FlowFooter>
              {backBtn(backToStart)}
              <div className="flex-1" />
              <BtnGhost onClick={leave}>{L('Cancel', 'Cancelar')}</BtnGhost>
              <BtnPrimary disabled={!!pinErr(swapPin) || !!simErr} onClick={activateSim}>{L('Activate SIM', 'Activar SIM')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {kind === 'numberChange' && step === 4 && (
          <div className="anim-in">
            {orangeBanner}
            <StepHeading title={L('Change Device Phone Number', 'Cambiar Número de Teléfono del Dispositivo')}
              sub={L("Please complete the form to change the customer's phone number. The customer's current phone number will be replaced with the new number.", 'Por favor complete el formulario para cambiar el número de teléfono del cliente. El número de teléfono actual del cliente será reemplazado con el nuevo número.')} />
            <FlowGrid>
              <FlowSection num={1} title={L('Current number', 'Número actual')} sub={L('Being replaced', 'Será reemplazado')}>
                <GenReadOnly label={L('Phone Number', 'Número de teléfono')} value={ckqFmtPhone(phone)} mono />
                {ncState === 1 ? (
                  <>
                    <FieldLabel className="mt-3">{L('Enter PIN Number', 'Ingrese el Número PIN')}</FieldLabel>
                    <FieldInput mono type="password" inputMode="numeric" placeholder="••••" value={ncPin} onBlur={touch('ncPin')} aria-invalid={badPinFor === 'nc' || undefined} onChange={e => { setNcPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setBadPinFor(''); }} />
                    {touched.ncPin && pinErr(ncPin) ? <GenErr>{pinErr(ncPin)}</GenErr> : badPinFor === 'nc' ? <GenErr>{L('Invalid Password/PIN.', 'La Contraseña/PIN es inválida.')}</GenErr> : <FieldHint>{L('4 or 6 digits.', '4 o 6 dígitos.')}</FieldHint>}
                  </>
                ) : <div className="mt-3"><GenReadOnly label="PIN" value="••••" mono /></div>}
              </FlowSection>
              <FlowSection num={2} title={L('New number', 'Número nuevo')} sub={L('Assigned in this ZIP code', 'Se asigna en este código postal')}>
                {ncState === 1 ? (
                  <>
                    <FieldLabel>{L('Enter ZIP Code', 'Ingrese el Código Postal')}</FieldLabel>
                    <FieldInput mono inputMode="numeric" placeholder="33135" value={ncZip} onBlur={touch('ncZip')} onChange={e => setNcZip(e.target.value.replace(/\D/g, '').slice(0, 5))} />
                    {touched.ncZip && zipErr ? <GenErr>{zipErr}</GenErr> : <FieldHint>{L('5 digits.', '5 dígitos.')}</FieldHint>}
                  </>
                ) : <GenReadOnly label={L('ZIP Code', 'Código Postal')} value={ncZip} mono />}
              </FlowSection>
            </FlowGrid>
            {ncState === 2 && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
                <div className="w-10 h-10 rounded-lg bg-qp-orange text-white grid place-items-center flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.warning}</span></div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-text-1">{L('Confirm number change', 'Confirme el cambio de número')}</div>
                  <div className="text-[11px] text-text-2 mt-0.5">{L(`${ckqFmtPhone(phone)} will be replaced with a new number in ZIP ${ncZip}.`, `${ckqFmtPhone(phone)} será reemplazado con un nuevo número en el CP ${ncZip}.`)}</div>
                </div>
              </div>
            )}
            <FlowFooter>
              {backBtn(() => { if (ncState === 2) setNcState(1); else backToStart(); })}
              <div className="flex-1" />
              {ncState === 1
                ? <BtnPrimary disabled={!!pinErr(ncPin) || !!zipErr} onClick={ncContinue}>{L('Continue', 'Continuar')}</BtnPrimary>
                : <BtnPrimary onClick={ncConfirm}>{L('Confirm', 'Confirmar')}</BtnPrimary>}
            </FlowFooter>
          </div>
        )}

        {kind !== 'addons' && step === 5 && doneInfo && (
          <div className="anim-in">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-qp-sage text-white grid place-items-center shadow-[0_0_0_8px_rgba(22,139,106,0.12)]"><span className="w-9 h-9 inline-flex">{Icon.check}</span></div>
              <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0">{kind === 'simSwap' ? L('SIM change successful!', '¡Cambio de SIM exitoso!') : L('Phone Number Change Successful!', '¡Cambio de Número de Teléfono Exitoso!')}</h2>
              <p className="text-[13px] text-text-2 mt-1.5 mb-0 mx-auto max-w-[460px]" style={{ textWrap: 'pretty' }}>{kind === 'simSwap' ? L("Place the replacement SIM into the back of the customer's phone and power it on.", 'Coloque la SIM de reemplazo en la parte posterior del teléfono del cliente y enciéndalo.') : L("The customer's current phone number has been replaced with the new number.", 'El número de teléfono actual del cliente fue reemplazado con el nuevo número.')}</p>
            </div>
            <div className="max-w-[640px] mx-auto flex flex-col gap-3">
              {kind === 'simSwap' && <GenReadOnly label={L('Phone Number', 'Número de teléfono')} value={ckqFmtPhone(phone)} mono />}
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3">
                <GenReadOnly label={kind === 'simSwap' ? L('Old SIM', 'SIM anterior') : L('Old number', 'Número anterior')} value={kind === 'simSwap' ? genSimText(doneInfo.from) : ckqFmtPhone(doneInfo.from)} mono />
                <span className="w-8 h-8 mb-1.5 rounded-full bg-surface border border-border-soft grid place-items-center text-text-2" aria-hidden="true"><span className="w-4 h-4 inline-flex rotate-180">{Icon.back}</span></span>
                <GenReadOnly label={kind === 'simSwap' ? L('New SIM', 'SIM nueva') : L('New number', 'Número nuevo')} value={kind === 'simSwap' ? genSimText(doneInfo.to) : ckqFmtPhone(doneInfo.to)} mono />
              </div>
            </div>
            <FlowFooter>
              {kind === 'numberChange' ? <>
                <div className="flex-1" />
                <BtnPrimary onClick={() => onOpenService('accountLookup', doneInfo.to || phone)}>{L('Go to account', 'Ir a la cuenta')}</BtnPrimary>
              </> : <>
                <BtnGhost onClick={() => onOpenService('accountLookup', phone)}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
                <div className="flex-1" />
                <BtnPrimary onClick={onCancel}>{L('Done', 'Listo')}</BtnPrimary>
              </>}
            </FlowFooter>
          </div>
        )}
      </FlowCard>
      {(kind === 'changePlan' || kind === 'addons') && step >= 4 && prodReady && <GenPromoBanner res={res} lang={lang} />}

      {addonDetails && <GenAddonDrawer addon={addonDetails} netTag={netTag} lang={lang} isSelected={addonId === addonDetails.id}
        onClose={() => setAddonDetails(null)} onSelect={() => { setAddonId(addonDetails.id); setAddonDetails(null); }} />}

      <GenBusy msg={busy} />
      <GenToast toast={toast} onClose={() => setToast(null)} closeLabel={L('Dismiss notification', 'Descartar notificación')} />

      <GenQPTweaks show={showTweaksBtn} lang={lang} res={res} setRes={setRes} phone={phone}
        onSession={v => {
          if (v === 'done') { setSkipped(true); if (step <= 3 && found) enterService(); else setTwTick(t => t + 1); }
          else { setSkipped(false); if (step >= 4) { setPin(''); setPinTouched(false); setPinBad(false); setOtpKey(k => k + 1); setStep(found ? 3 : 2); } else setTwTick(t => t + 1); }
        }}
        onPinChange={() => { setPin(''); setPinBad(false); setOtpKey(k => k + 1); }} />
    </div>
  );
}

// Same layout as Cricket's AddonDetailsDrawer; its props (type, country, billing) don't exist on GenMobile add-ons.
function GenAddonDrawer({ addon, netTag, lang, isSelected, onClose, onSelect }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = document.getElementById('stage');
  if (!addon || !stage) return null;
  const stat = (label, value) => (
    <div><div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{label}</div><div className="text-[14px] font-bold text-text-1 mt-1">{value}</div></div>
  );
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">{L('Add-on details', 'Detalles del complemento')}</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">GenMobile</div>
          </div>
          <button type="button" onClick={onClose} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="bg-surface-2 border border-border-soft rounded-2xl p-5 text-center">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-[16px] font-bold text-text-2">$</span>
              <span className="text-[44px] font-extrabold tracking-tight-3 text-text-1 leading-none">{addon.price.toFixed(2)}</span>
              {netTag && <span className="text-[14px] font-semibold text-text-3 ml-1">{netTag}</span>}
            </div>
            <div className="text-[14px] font-bold tracking-tight-2 text-text-1 mt-2">{addon.name}</div>
          </div>
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Description', 'Descripción')}</div>
            <div className="bg-surface border border-border-soft rounded-xl px-4 py-3">
              {addon.fullDescription.length ? <ul className="m-0 pl-4 list-disc space-y-0.5 text-[12px] text-text-1 leading-snug marker:text-text-3">{addon.fullDescription.map((p, i) => <li key={i}>{p}</li>)}</ul> : <span className="text-[12px] text-text-2">{L('No plan information available.', 'No hay información del plan disponible.')}</span>}
            </div>
          </div>
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Specs', 'Especificaciones')}</div>
            <div className="bg-surface border border-border-soft rounded-xl p-4 grid grid-cols-2 gap-x-4 gap-y-4">
              {stat(L('Data', 'Datos'), addon.data)}
              {stat(L('Talk', 'Voz'), addon.talk)}
              {stat(L('Text', 'Texto'), addon.text)}
              {stat(L('Rate', 'Tarifa'), `$${addon.price.toFixed(2)}`)}
            </div>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Close', 'Cerrar')}</BtnGhost>
          <BtnPrimary onClick={onSelect} className="flex-1 justify-center">{isSelected ? L('✓ Selected', '✓ Seleccionado') : `${L('Select', 'Seleccionar')} · $${addon.price.toFixed(2)}`}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

Object.assign(window, { GenService });
