// GenMobile — Quick Pay:
// CARRIER · PHONE (double entry + keypad + matched account) · PAY → Add to cart.
// No PIN (legacy Make Payment is not CPNI-gated). Values come from
// customer/details, balance, port-status, service products and discounts.

function GenQuickPay({ tr, lang, showTweaksBtn, onCancel, onChangeCarrier, onGoChangePlan, onAdd, initialPhone, onBackToAccount }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'genmobile');
  const [res, setRes] = useGenRes();
  const { toast, setToast, bad } = useGenToast();
  const { busy, setBusy } = useGenBusy();
  const plans = res.serviceProductsError ? [] : genCatalog(res.serviceProducts).plans;

  const [phone, setPhone] = React.useState(initialPhone || '');
  const [confirm, setConfirm] = React.useState(initialPhone || '');
  const [active, setActive] = React.useState('enter');
  const [stage, setStage] = React.useState(initialPhone ? 'pay' : 'phone');
  const [looked, setLooked] = React.useState(initialPhone || null);
  const [months, setMonths] = React.useState(1);
  const [ack, setAck] = React.useState(false);
  const [tried, setTried] = React.useState(false);
  React.useEffect(() => { if (initialPhone && res.serviceProductsError) bad(L('We are having trouble retrieving the available products', 'Estamos teniendo problemas para recuperar los productos disponibles')); }, []);
  const numErr = (v) => !v ? L('Number required', 'Número requerido') : v.length !== 10 ? L('Wireless Number must be valid', 'El número inalámbrico debe ser válido') : '';
  const clearPhones = () => { setPhone(''); setConfirm(''); setActive('enter'); setLooked(null); setTried(false); setAck(false); };

  const bothComplete = phone.length === 10 && confirm.length === 10;
  const match = bothComplete && phone === confirm;
  const mismatch = bothComplete && phone !== confirm;
  React.useEffect(() => {
    if (!match || looked === phone) return;
    setBusy(L('Looking up customer...Please wait', 'Buscando al cliente... Por favor espere'));
    const t0 = setTimeout(() => {
      setBusy(null); setLooked(phone);
      if (res.serviceProductsError) bad(L('We are having trouble retrieving the available products', 'Estamos teniendo problemas para recuperar los productos disponibles'));
    }, 700);
    return () => clearTimeout(t0);
  }, [match, phone]);
  const resolved = match && looked === phone;
  const lookup = resolved ? genLookup(res, phone) : null;
  const customer = lookup && lookup.customer;
  const found = !!customer;
  const currentPlan = genCurrentPlan(plans, customer);
  const pa = genPayAhead(currentPlan, months, res.discounts);
  const pickMonths = (n) => { setMonths(n); setAck(false); };

  const step = stage === 'pay' ? 3 : 2;
  const press = (k) => {
    if (k === 'del') { if (active === 'enter') setPhone(p => p.slice(0, -1)); else setConfirm(p => p.slice(0, -1)); return; }
    if (active === 'enter') { if (phone.length < 10) { const n = phone + k; setPhone(n); if (n.length === 10) setActive('confirm'); } }
    else if (confirm.length < 10) setConfirm(confirm + k);
  };
  React.useEffect(() => {
    if (step !== 2) return;
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Tab') { setActive(a => a === 'enter' ? 'confirm' : 'enter'); e.preventDefault(); }
      else if (e.key === 'Enter') { if (found) setStage('pay'); else setTried(true); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, active, phone, confirm, found]);

  const canAdd = found && !!currentPlan && ack && pa.price > 0;
  const add = () => {
    if (!canAdd) return;
    onAdd({
      title: `${carrier.name} ${L('Service Payment', 'Pago de Servicio')}`,
      sub: `${ckqFmtPhone(phone)} · ${pa.name}`,
      price: pa.price, icon: Icon.refill,
      meta: { carrier, servicePayment: true, genmobile: genMeta('servicePayment', genServiceRequest(customer, phone, currentPlan, months, false, pa.price)) },
    });
    onCancel();
  };
  // Opened from Account Lookup's "Refill current plan" → Back returns to that account (session still valid).
  const backOut = onBackToAccount ? () => onBackToAccount(phone) : onCancel;
  const accountCard = (detailed) => found && <GenAccountCard lang={lang} customer={customer} plan={currentPlan} netTag={genNetTag(customer)} portStatus={genPortStatus(res)} stacked={detailed} />;

  return (
    <div>
      <FlowHead onBack={backOut} title={L('Quick Pay', 'Pago Rápido')}
        sub={stage === 'pay' ? L('Confirm amount, add to cart', 'Confirme el monto y agregue') : L('Pay an existing GenMobile line', 'Pague una línea GenMobile existente')}
        step={step} steps={[{ n: 1, label: L('CARRIER', 'OPERADOR') }, { n: 2, label: L('PHONE', 'TELÉFONO') }, { n: 3, label: L('PAY', 'PAGAR') }]}
        carrierId="genmobile" onChangeCarrier={onChangeCarrier} tr={tr} />

      <FlowCard>
        {step === 2 && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="flex flex-col gap-3">
                <PhoneEntryField label={L('Enter Wireless Number', 'Ingrese el número del móvil')} display={ckqFmtPhone(phone)} empty={phone.length === 0}
                  active={active === 'enter'} cursor={active === 'enter' && phone.length < 10} onClick={() => setActive('enter')} />
                {tried && numErr(phone) && <GenErr>{numErr(phone)}</GenErr>}
                <PhoneEntryField label={L('Confirm Wireless Number', 'Confirme el número del móvil')} display={ckqFmtPhone(confirm)} empty={confirm.length === 0}
                  active={active === 'confirm'} cursor={active === 'confirm' && confirm.length < 10} onClick={() => setActive('confirm')} />
                {tried && numErr(confirm) && <GenErr>{numErr(confirm)}</GenErr>}
                {!resolved && !mismatch && (
                  <FieldHint>{L('Re-enter the number to confirm it\'s correct.', 'Vuelva a ingresar el número para confirmarlo.')} <span className="text-text-3">{L('(Demo: a number ending in 0000 returns “not found”.)', '(Demo: un número que termina en 0000 no se encuentra.)')}</span></FieldHint>
                )}
                {mismatch && <GenAlert tone="orange" title={L('Wireless Numbers don\'t match', 'Los Números Inalámbricos no coinciden')} />}
                {lookup && lookup.error != null && <GenAlert title={L('Account not found', 'Cuenta no encontrada')} body={lookup.error || L('Unable to find the customer', 'No se puede encontrar al cliente')} />}
              </div>
              <GenKeypad onPress={press} deleteLabel={L('Delete', 'Borrar')} />
            </div>
            {found && (
              <div className="mt-6 anim-in">
                <div className={genLbl + ' mb-2.5'}>{L('Matched account', 'Cuenta encontrada')}</div>
                {accountCard(false)}
              </div>
            )}
            <FlowFooter>
              <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              {(phone || confirm) && <BtnGhost onClick={clearPhones}>{L('Clear', 'Borrar')}</BtnGhost>}
              <BtnPrimary onClick={() => { if (found) setStage('pay'); else setTried(true); }}>{L('Continue to payment', 'Continuar al pago')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {step === 3 && found && (
          <div className="anim-in">
            <div className={genLbl + ' mb-2.5'}>{L('Matched account', 'Cuenta encontrada')}</div>
            {accountCard(true)}
            {!currentPlan ? (
              <GenNotOffered lang={lang} className="mt-6"
                action={<BtnPrimary onClick={() => onGoChangePlan(phone)} className="!h-9 !px-4 flex-shrink-0">{L('Go to Change Plan', 'Ir a Cambiar Plan')}</BtnPrimary>} />
            ) : (
              <>
                <GenPayAheadGrid lang={lang} months={months} onChange={pickMonths} plan={currentPlan} discounts={res.discounts} />
                <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
                  <SPRow label={`${carrier.name} ${L('Service Payment', 'Pago de Servicio')} · ${pa.name}`} value={'$' + pa.price.toFixed(2)} />
                  <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={L('Due today', 'Total hoy')} value={'$' + pa.price.toFixed(2)} big /></div>
                </div>
                <GenAllSalesFinal lang={lang} acked={ack} onAck={setAck} />
              </>
            )}
            <FlowFooter>
              <BtnGhost onClick={onBackToAccount ? backOut : () => { setAck(false); setStage('phone'); }}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!canAdd} onClick={add}>{L('Add to cart', 'Agregar al carrito')} · ${pa.price.toFixed(2)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>
      <GenPromoBanner res={res} lang={lang} />

      <GenBusy msg={busy} />
      <GenToast toast={toast} onClose={() => setToast(null)} closeLabel={L('Dismiss notification', 'Descartar notificación')} />
      <GenQPTweaks show={showTweaksBtn} lang={lang} res={res} setRes={setRes} phone={phone} />
    </div>
  );
}

const GEN_OPTIONAL_FIELDS = [['firstName · lastName', ['firstName', 'lastName']], ['sim', ['sim']], ['deviceImei', ['deviceImei']], ['planExpiracionDate', ['planExpiracionDate']], ['advanceMonths', ['advanceMonths']], ['lastStackedPlan', ['lastStackedPlan']], ['secretInformation.accountPassword', ['secretInformation']]];

// Value used when a tweak turns a field on and the demo default is empty (lastStackedPlan shape from the real response).
const GEN_TW_SAMPLES = { lastStackedPlan: { oldPlan: '$50 Plan - Unlimited Data (10GB Hotspot)', newPlan: '$50 Plan - Unlimited Data (10GB Hotspot)', planEffectiveDate: '2026-11-07 03:00:00', planChangeMode: 'On Expiry', requestId: '11300712', planExpirationDate: '2027-01-07' } };
const genTwOnValue = (k) => (GEN_RES.customerDetails[k] ?? GEN_TW_SAMPLES[k]);

// One tweak set for Quick Pay and every LOOKUP-based service — same rows on every screen.
function GenQPTweaks({ show, lang, res, setRes, phone, onSession, onPinChange }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const cd = res.customerDetails;
  const [, setTick] = React.useState(0);
  const num = phone || cd.phoneNumber;
  return (
    <GenTwPanel resetLabel={lang === 'es' ? 'Restablecer ajustes' : 'Reset tweaks'} show={show} title={L('GenMobile responses', 'Respuestas GenMobile')} closeLabel={L('Close', 'Cerrar')}>
      <div className="text-[11px] text-text-2 leading-snug">{L('Edits the demo API responses. A number ending in 0000 always fails lookup. Look up again to apply.', 'Edita las respuestas demo. Un número que termina en 0000 siempre falla. Busque otra vez para aplicar.')}</div>
      <GenTwRow title="customer/details">
        <GenTwSelect value={res.customerDetailsError ? (res.customerDetailsError.detail ? 'detail' : 'nodetail') : 'ok'}
          onChange={v => setRes('customerDetailsError', v === 'ok' ? null : v === 'detail' ? { detail: L('Customer account is suspended', 'La cuenta del cliente está suspendida') } : {})}
          options={[['ok', L('Customer found', 'Cliente encontrado')], ['detail', L('Error with detail', 'Error con detalle')], ['nodetail', L('Error without detail', 'Error sin detalle')]]} />
      </GenTwRow>
      <GenTwRow title="carrierProductCode" hint={L('63 / 119 are not in the product list → “no longer offered”.', '63 / 119 no están en la lista → “ya no se ofrece”.')}>
        <Seg fullWidth options={['108', '109', '112', '63', '119'].map(v => ({ value: v, label: v }))} value={String(cd.carrierProductCode)} onChange={v => setRes('customerDetails', { ...cd, carrierProductCode: v })} />
      </GenTwRow>
      <GenTwRow title={L('Customer carrier', 'Operador del cliente')} hint={L('TMB shows PINK, TELGOOATT shows BLU after the price. Look up again to apply.', 'TMB muestra PINK, TELGOOATT muestra BLU después del precio. Busque otra vez para aplicar.')}>
        <Seg fullWidth options={['DISHATT', 'TMB', 'TELGOOATT'].map(v => ({ value: v, label: v }))} value={String(cd.carrier || 'DISHATT').toUpperCase()} onChange={v => setRes('customerDetails', { ...cd, carrier: v })} />
      </GenTwRow>
      <GenTwRow title={L('Optional customer fields', 'Campos opcionales del cliente')} hint={L('On = field returned. Off = blank, to check the fallback.', 'Encendido = campo devuelto. Apagado = vacío, para ver el valor de respaldo.')}>
        <div className="flex flex-col gap-0.5">
          {GEN_OPTIONAL_FIELDS.map(([label, keys]) => {
            const on = keys.some(k => cd[k] !== null && cd[k] !== undefined && cd[k] !== '');
            return <GenTwToggle key={label} title={label} on={on} onClick={() => setRes('customerDetails', keys.reduce((n, k) => ({ ...n, [k]: on ? null : genTwOnValue(k) }), cd))} />;
          })}
        </div>
      </GenTwRow>
      <GenTwRow title="balance" hint={L('Used by Account Lookup only.', 'Solo lo usa la Búsqueda de cuenta.')}>
        <Seg fullWidth options={[{ value: 'data', label: '6.2 GB' }, { value: 'empty', label: L('Empty', 'Vacío') }, { value: 'error', label: 'Error' }]}
          value={res.balanceError ? 'error' : res.balance.data ? 'data' : 'empty'}
          onChange={v => { setRes('balanceError', v === 'error'); setRes('balance', { data: v === 'data' ? '6.2 GB' : '' }); }} />
      </GenTwRow>
      <GenTwRow title="port-status · responseDescription">
        <Seg fullWidth options={[{ value: 'set', label: L('Returned', 'Devuelto') }, { value: 'empty', label: L('Empty', 'Vacío') }]}
          value={res.portStatus.responseDescription ? 'set' : 'empty'}
          onChange={v => setRes('portStatus', { responseDescription: v === 'set' ? 'PS-104 - Account number required or incorrect' : '' })} />
      </GenTwRow>
      <GenTwToggle title={L('Service products fail', 'Fallan productos de servicio')} on={!!res.serviceProductsError} onClick={() => setRes('serviceProductsError', !res.serviceProductsError)} />
      <GenTwRow title={L('Add-ons returned', 'Complementos devueltos')} hint={L('isAddon products in the service list. None hides Add-ons.', 'Productos isAddon en la lista. Ninguno oculta Complementos.')}>
        <Seg fullWidth value={res.serviceProducts.some(p => p.isAddon) ? 'yes' : 'none'}
          onChange={v => setRes('serviceProducts', v === 'yes' ? [...GEN_PLAN_PRODUCTS, ...GEN_ADDON_PRODUCTS] : GEN_PLAN_PRODUCTS)}
          options={[{ value: 'yes', label: L('Yes', 'Sí') }, { value: 'none', label: L('None', 'Ninguno') }]} />
      </GenTwRow>
      <GenTwToggle title={L('/product/discounts returns options', '/product/discounts con opciones')} on={res.discounts.length > 0} onClick={() => setRes('discounts', res.discounts.length ? [] : GEN_SAMPLE_DISCOUNTS)} />
      <GenTwRow title={L('PIN verification', 'Verificación de PIN')} hint={L('Pending shows the VERIFY step; Verified skips it (15-min session).', 'Pendiente muestra VERIFICAR; Verificado lo omite (sesión de 15 min).')}>
        <Seg fullWidth options={[{ value: 'pending', label: L('Pending', 'Pendiente') }, { value: 'done', label: L('Verified', 'Verificado') }]}
          value={genSession.valid(num) ? 'done' : 'pending'}
          onChange={v => { if (v === 'done') genSession.start(num); else genSession.clear(num); setTick(t => t + 1); if (onSession) onSession(v); }} />
      </GenTwRow>
      <GenTwRow title={L('Account PIN', 'PIN de la cuenta')} hint={L('4-digit = existing account · 6-digit = created by GenMobile Activation.', '4 dígitos = cuenta existente · 6 dígitos = creada por Activación GenMobile.')}>
        <Seg fullWidth options={[{ value: '1234', label: L('4-digit · 1234', '4 dígitos · 1234') }, { value: '314159', label: L('6-digit · 314159', '6 dígitos · 314159') }]}
          value={(cd.secretInformation && cd.secretInformation.accountPassword) === '314159' ? '314159' : '1234'}
          onChange={v => { setRes('customerDetails', { ...cd, secretInformation: { ...(cd.secretInformation || {}), accountPassword: v } }); if (onPinChange) onPinChange(); }} />
      </GenTwRow>
      <GenTwToggle title={L('send-password succeeds', 'send-password exitoso')} on={res.sendPassword.ok} onClick={() => setRes('sendPassword', { ok: !res.sendPassword.ok })} />
        <GenTwRow title="sim-swap">
          <GenTwSelect value={res.simSwap.ok ? 'ok' : res.simSwap.detail ? 'detail' : 'nodetail'}
            onChange={v => setRes('simSwap', v === 'ok' ? { ok: true } : v === 'detail' ? { ok: false, detail: L('SIM is already in use', 'La SIM ya está en uso') } : { ok: false })}
            options={[['ok', L('Success', 'Éxito')], ['detail', L('Error with detail', 'Error con detalle')], ['nodetail', L('Error without detail', 'Error sin detalle')]]} />
        </GenTwRow>
        <GenTwRow title="mdn-swap">
          <GenTwSelect value={!res.mdnSwap.ok ? (res.mdnSwap.detail ? 'detail' : 'nodetail') : res.mdnSwap.newMdn ? 'ok' : 'pending'}
            onChange={v => setRes('mdnSwap', v === 'ok' ? { ok: true, newMdn: '7865550142' } : v === 'pending' ? { ok: true, newMdn: '' } : v === 'detail' ? { ok: false, detail: L('No numbers available in this ZIP', 'No hay números disponibles en este código postal') } : { ok: false })}
            options={[['ok', L('newMdn returned', 'newMdn devuelto')], ['pending', L('newMdn empty (pending)', 'newMdn vacío (pendiente)')], ['detail', L('Error with detail', 'Error con detalle')], ['nodetail', L('Error without detail', 'Error sin detalle')]]} />
        </GenTwRow>
      <GenBannerTweaks lang={lang} res={res} setRes={setRes} />
    </GenTwPanel>
  );
}

// Matched-account card — single line (Cricket / AT&T). On PAY, Port Status sits on its own line under the columns.
function GenAccountCard({ lang, customer, plan, netTag, portStatus, stacked }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const lbl = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1';
  const portLabel = L('Port Status', 'Estado de la Portabilidad');
  return (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-stretch gap-6">
        <div className="pr-6 border-r border-qp-sage/20 flex flex-col justify-center">
          <div className={lbl}>{L('Plan price', 'Precio del plan')}</div>
          <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{plan ? '$' + plan.price.toFixed(2) : '—'}{plan && netTag && <span className="ml-1.5 text-[13px] font-bold text-text-2">{netTag}</span>}</div>
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-center gap-4">
          <div className="flex items-center gap-6">
            <LineCol label={L('Number', 'Número')} mono>{ckqFmtPhone(customer.phoneNumber)}</LineCol>
            <LineCol label={L('Current plan', 'Plan actual')}>{plan ? plan.name : '—'}</LineCol>
            {portStatus && !stacked && <LineCol label={portLabel}><span title={portStatus}>{portStatus}</span></LineCol>}
          </div>
          {stacked && (
            <div className="flex items-center gap-6">
              <LineCol label={L('Customer ID', 'ID del Cliente')} mono>{genDash(customer.customerID)}</LineCol>
              <LineCol label={L('Product Code', 'Código del Producto')} mono>{genDash(customer.carrierProductCode)}</LineCol>
              <LineCol label="SIM" mono>{genSimText(customer.sim)}</LineCol>
            </div>
          )}
          {portStatus && stacked && (
            <div className="min-w-0">
              <div className={lbl}>{portLabel}</div>
              <div className="text-[13px] font-semibold text-text-1 break-words" style={{ textWrap: 'pretty' }}>{portStatus}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { GenQuickPay, GenQPTweaks, GenAccountCard });
