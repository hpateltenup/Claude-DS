// GenMobile — Account Lookup ACCOUNT view and Change Plan CHANGE · CONFIRM · PAY.
// Rendered inside GenService after LOOKUP + VERIFY. Reads only GEN_RES fields
// passed in as `res`; toasts come in as ok / bad props.

function GenAccountView({ lang, tr, phone, skipped, res, onBack, onOpenService, onRefill }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const cd = res.customerDetails;
  const catalog = genCatalog(res.serviceProductsError ? [] : res.serviceProducts);
  const plan = genCurrentPlan(catalog.plans, cd);
  const portStatus = genPortStatus(res);
  const [menu, setMenu] = React.useState(false);
  const today = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  const services = [
    { k: 'changePlan', label: tr.planChangeTitle, icon: Icon.plan },
    ...(catalog.hasAddons ? [{ k: 'addons', label: tr.addonsTitle, icon: Icon.puzzle }] : []),
    { k: 'simSwap', label: tr.simSwapTitle, icon: Icon.sim },
    { k: 'numberChange', label: tr.numberChangeTitle, icon: Icon.phone },
  ];
  // Static detail panels — same as AT&T Account Lookup (no accordion).
  const panel = (k, icon, title, body) => (
    <div className="rounded-xl border border-border-soft bg-surface-2 p-4 min-w-0">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{icon}</span>
        <span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{title}</span>
      </div>
      {body}
    </div>
  );
  const fields = (children) => <div className="grid gap-x-6 gap-y-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>{children}</div>;
  const F = ({ label, children, mono }) => (
    <div className="min-w-0">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 leading-tight min-h-[24px] flex items-end">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
  return (
    <div className="anim-in">
      <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold">
        <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
        {skipped ? L('PIN verification skipped — verified within the last 15 minutes.', 'Verificación de PIN omitida — verificado en los últimos 15 minutos.') : L('Customer verified', 'Cliente verificado')}
      </div>
      <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
        <div className="flex items-center gap-5">
          <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0 min-w-0 max-w-[40%]">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Account owner', 'Titular de la cuenta')}</div>
            <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap truncate" title={genName(cd)}>{genName(cd)}</div>
          </div>
          <ALCol label={L('Primary Account', 'Cuenta Principal')} mono>{ckqFmtPhone(cd.phoneNumber || phone)}</ALCol>
          <ALCol label={L("Today's Date", 'Fecha de Hoy')} mono>{today}</ALCol>
        </div>
      </div>

      <div className="flex flex-col gap-4 mt-5">
        {panel('acct', Icon.phone, L('Account Information', 'Información de la cuenta'), fields(
          <>
            <F label={L('Phone Number', 'Número de teléfono')} mono>{ckqFmtPhone(cd.phoneNumber || phone)}</F>
            <F label={L('Name', 'Nombre')}>{genName(cd)}</F>
            <F label={L('SIM Number', 'Número de SIM')} mono>{genSimText(cd.sim)}</F>
            <F label={L('IMEI Number', 'Número de IMEI')} mono>{genDash(cd.deviceImei)}</F>
            {portStatus && <F label={L('Port Status', 'Estado de la Portabilidad')}>{portStatus}</F>}
          </>
        ))}
        {panel('plan', Icon.plan, L('Plan Information', 'Información del plan'), !plan ? <GenNotOffered lang={lang} /> : fields(
          <>
            <F label={L('Pricing', 'Precio')} mono>{`$${plan.price.toFixed(2)}`}</F>
            <F label={L('Plan Name', 'Nombre del Plan')}>{plan.name}</F>
            {!res.balanceError && <F label={L('Data Details', 'Detalles de Datos')}>{(res.balance && res.balance.data) || 'N/A'}</F>}
            <F label={L('Talk Time', 'Tiempo de Llamada')}>{L('Unlimited', 'Ilimitado')}</F>
            <F label={L('Current Plan Expiration Date', 'Fecha de Vencimiento del Plan Actual')} mono>{genFmtDate(cd.planExpiracionDate)}</F>
            <F label={L('Number of Advance Months (Stacked Plans)', 'Número de Meses Pagados por Adelantado (Planes Apilados)')} mono>{Number(cd.advanceMonths) || 0}</F>
            <F label={L('Last Plan Expiration Date (Stacked Plans)', 'Última Fecha de Vencimiento (Planes Apilados)')} mono>{genFmtDate(cd.lastStackedPlan && cd.lastStackedPlan.planExpirationDate)}</F>
          </>
        ))}
      {plan && (
        <div className="rounded-xl border border-border-soft bg-surface-2 p-4 min-w-0">
          <div className="flex items-center gap-2 mb-2.5">
            <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.info || Icon.plan}</span>
            <span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{L('Additional information', 'Información adicional')}</span>
          </div>
          {plan.fullDescription.length ? (
            <ul className="m-0 pl-0 list-none grid gap-x-8 gap-y-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
              {plan.fullDescription.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[13px] text-text-1 leading-snug">
                  <span className="w-1.5 h-1.5 rounded-full bg-qp-sage flex-shrink-0 mt-[7px]"></span>
                  <span style={{ textWrap: 'pretty' }}>{item}</span>
                </li>
              ))}
            </ul>
          ) : <div className="text-[13px] text-text-2">{L('No plan information available.', 'No hay información del plan disponible.')}</div>}
        </div>
      )}
      </div>

      <FlowFooter>
        <BtnGhost onClick={onBack}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
        <div className="flex-1" />
        <div className="relative inline-flex">
          {menu && <div className="absolute inset-0 z-40" onClick={() => setMenu(false)} />}
          <div className="inline-flex">
            <ALNeg onClick={() => setMenu(m => !m)}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>{L('Manage account', 'Administrar cuenta')}<span className={'w-3 h-3 inline-flex ml-0.5 transition-transform ' + (menu ? 'rotate-180' : '')}>{Icon.chevronDown || Icon.chevron}</span></ALNeg>
          </div>
          {menu && (
            <div role="menu" className="absolute z-50 bottom-full mb-2 right-0 w-56 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
              {services.map((s, i) => (
                <button key={s.k} role="menuitem" type="button" onClick={() => { setMenu(false); onOpenService(s.k); }}
                  className={'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left' + (i ? ' border-t border-border-soft' : '')}>
                  <span className="w-4 h-4 inline-flex text-text-2">{s.icon}</span>{s.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <BtnPrimary disabled={!plan} onClick={onRefill}>{L('Refill current plan', 'Recargar plan actual')}</BtnPrimary>
      </FlowFooter>
    </div>
  );
}

function GenChangePlan({ lang, tr, phone, step, setStep, skipped, res, wait, ok, bad, onBackFromChange, onKeep, onAdd }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const cd = res.customerDetails;
  const carrier = CARRIERS.find(x => x.id === 'genmobile');
  const plans = genWithNet(genCatalog(res.serviceProductsError ? [] : res.serviceProducts).plans, cd);
  const current = genCurrentPlan(plans, cd);
  const [months, setMonths] = React.useState(1);
  const [sel, setSel] = React.useState(current);
  const [selErr, setSelErr] = React.useState(false);
  const [detailsPlan, setDetailsPlan] = React.useState(null);
  const [effective, setEffective] = React.useState('next');
  const [pinOpen, setPinOpen] = React.useState(false);
  const [pin, setPin] = React.useState('');
  const [pinOk, setPinOk] = React.useState(false);
  const [pinBad, setPinBad] = React.useState(false);
  const [pinKey, setPinKey] = React.useState(0);
  const [ack, setAck] = React.useState(false);
  const same = !!sel && !!current && sel.id === current.id;
  const showEffective = !!current && !same && !GEN_INACTIVE_PLAN_CODES.includes(String(cd.carrierProductCode));
  const pa = genPayAhead(sel, months, res.discounts);
  const effLabel = effective === 'now' && showEffective ? L('Immediately', 'Inmediatamente') : L('Next Billing', 'Próxima Facturación');
  const resetEffective = () => { setEffective('next'); setPin(''); setPinOk(false); setPinOpen(false); };
  const pickPlan = (p) => { setSel(p); setSelErr(false); setAck(false); if (current && p.id === current.id) resetEffective(); };
  const pickMonths = (n) => { setMonths(n); setAck(false); };
  const setEff = (v) => { setAck(false); if (v === 'next') resetEffective(); else { setEffective('now'); setPin(''); setPinBad(false); setPinKey(k => k + 1); setPinOk(false); setPinOpen(true); } };
  const confirmPin = () => {
    if (!genPinOk(cd, pin)) { bad(L('Invalid PIN, please try again', 'PIN inválido, por favor intente de nuevo')); setPinBad(true); setPin(''); setPinKey(k => k + 1); return; }
    setPinBad(false);
    setPinOk(true); setPinOpen(false);
  };
  const confirmOk = same || !showEffective || effective === 'next' || pinOk;
  const sendLink = () => wait(L('Sending link…Please Wait', 'Enviando enlace…Espere'), 700, () => {
    if (res.sendPassword.ok) ok(L('SUCCESS! You have successfully sent the password link', '¡ÉXITO! Ha enviado correctamente el enlace de contraseña'));
    else bad(L('We are having a problem sending the link', 'Tenemos un problema al enviar el enlace'));
  });
  const strip = [[L('Phone Number', 'Número de Teléfono'), ckqFmtPhone(phone)], [L('Customer ID', 'ID del Cliente'), genDash(cd.customerID)], [L('Product Code', 'Código del Producto'), genDash(cd.carrierProductCode)], ['SIM', genSimText(cd.sim)]];
  const back = (n) => () => { setAck(false); setStep(n); };
  // Plan no longer offered → there is no current plan to keep, so the same exit reads "Cancel".
  const keepBtn = <ALNeg onClick={onKeep}><span className="w-4 h-4 inline-flex">{ALStop}</span>{current ? L('No, keep current plan', 'No, mantener plan actual') : L('Cancel', 'Cancelar')}</ALNeg>;

  return (
    <div className="anim-in">
      {step === 4 && (
        <>
          {skipped && <GenSessionNote lang={lang} />}
          <div className="rounded-xl border border-border-soft bg-surface-2 px-4 py-3 grid gap-x-6 gap-y-3 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
            {strip.map(([k, v]) => <div key={k} className="min-w-0"><div className={genLbl + ' mb-0.5'}>{k}</div><div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums break-all" title={String(v)}>{v}</div></div>)}
          </div>
          {!current && <GenNotOffered lang={lang} className="mt-4" />}
          <div className="mt-5"><StepHeading title={L('Select new plan', 'Seleccionar nuevo plan')} sub={L('Choose the new plan for this line', 'Elija el nuevo plan para esta línea')} /></div>
          {plans.length === 0 ? <GenEmpty title={L('No plans available', 'No hay planes disponibles')} body={L('GenMobile returned no eligible plans. Try again later or contact GenMobile support.', 'GenMobile no devolvió planes elegibles. Intente más tarde o comuníquese con el soporte de GenMobile.')} /> : (
            <div className="grid grid-cols-3 gap-3 items-stretch">
              {plans.map(p => <window.PlanCardDetailed key={p.id} plan={p} selected={sel?.id === p.id} current={current?.id === p.id} onSelect={() => pickPlan(p)} onDetails={setDetailsPlan} />)}
            </div>
          )}
          {selErr && <GenErr>{L('Please select a plan', 'Por favor seleccione un plan')}</GenErr>}
          {sel && plans.length > 0 && <GenPayAheadGrid lang={lang} months={months} onChange={pickMonths} plan={sel} discounts={res.discounts} />}
          <FlowFooter>
            <BtnGhost onClick={onBackFromChange}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
            <div className="flex-1" />
            {keepBtn}
            <BtnPrimary disabled={plans.length === 0} onClick={() => { if (!sel) { setSelErr(true); return; } setStep(5); }}>{L('Continue', 'Continuar')}</BtnPrimary>
          </FlowFooter>
        </>
      )}

      {step === 5 && sel && (
        <>
          <StepHeading title={L('Plan Comparison', 'Comparación de Planes')} sub={L('Confirm the switch before cart', 'Confirme el cambio antes del carrito')} />
          {same ? (
            <>
            <div className="rounded-xl border px-4 py-3.5 flex items-start gap-3" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
              <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0">{Icon.info}</span>
              <div><div className="text-[13px] font-bold text-text-1">{L('NO PLAN CHANGE', 'SIN CAMBIO DE PLAN')}</div><p className="text-[12.5px] text-text-2 m-0 mt-0.5">{L('You have chosen not to change your plan.', 'Ha elegido no cambiar su plan.')}</p></div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
              <div className="col-start-2 self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red">{L('Selected Plan', 'Plan Seleccionado')}</div>
              <div className="col-start-2"><window.PlanCardDetailed plan={sel} selected onDetails={setDetailsPlan} /></div>
            </div>
          </>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
                {current ? (
                  <>
                    <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">{L('Current Plan', 'Plan Actual')}</div>
                    <div></div>
                  </>
                ) : <div className="col-span-1" />}
                <div className={'self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red ' + (current ? '' : 'col-start-2')}>{L('New Selected Plan', 'Nuevo Plan Seleccionado')}</div>
                {current && <window.PlanCardDetailed plan={current} current onDetails={setDetailsPlan} />}
                {current && <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2" aria-hidden="true"><span className="w-4 h-4 inline-flex rotate-180">{Icon.back}</span></div>}
                <div className={current ? '' : 'col-start-2'}><window.PlanCardDetailed plan={sel} selected onDetails={setDetailsPlan} /></div>
              </div>
              <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
                {current && <SPRow label={`${current.name} — ${L('current', 'actual')}`} value={'$' + current.price.toFixed(2)} />}
                <SPRow label={`${pa.name} — ${L('new', 'nuevo')}`} value={'$' + pa.price.toFixed(2)} />
                <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={L('Due today', 'A pagar hoy')} value={'$' + pa.price.toFixed(2)} big /></div>
              </div>
            </>
          )}
          {showEffective && (
            <div className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0 mt-0.5"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
                  <div className="min-w-0">
                    <div id="gen-eff-label" className="text-[13px] font-bold text-text-1">{L('Effective date of change:', 'Fecha efectiva del cambio:')}</div>
                    <div className="text-[11px] text-text-2 mt-0.5 leading-snug" style={{ textWrap: 'pretty' }}>{L('*Please note — any remaining balance and/or remaining days in your current plan will be lost.', '*Tenga en cuenta - Se perderá todo el saldo restante y/o días restantes en el plan actual.')}</div>
                    {effective === 'now' && !pinOk && <button type="button" onClick={() => setPinOpen(true)} className="mt-1.5 text-[12px] font-semibold text-qp-red hover:underline">{L('Enter account PIN ›', 'Ingresar PIN ›')}</button>}
                  </div>
                </div>
                <div role="radiogroup" aria-labelledby="gen-eff-label" className="inline-flex bg-surface border border-border-soft rounded-full p-0.5 flex-shrink-0">
                  {[['next', L('Next Billing', 'Próxima Facturación')], ['now', L('Immediately', 'Inmediatamente')]].map(([v, l]) => (
                    <button key={v} type="button" role="radio" aria-checked={effective === v} onClick={() => setEff(v)}
                      className={'h-9 px-4 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap ' + (effective === v ? 'bg-qp-red text-white shadow-qp-sm' : 'text-text-2 hover:text-text-1')}>{l}</button>
                  ))}
                </div>
              </div>
              {effective === 'now' && pinOk && (
                <div className="mt-3 flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[12.5px] font-bold text-text-1 anim-in" style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
                  <span className="w-4 h-4 inline-flex text-qp-orange">{Icon.warning}</span>{L('PLAN CHANGE will occur IMMEDIATELY once PAYMENT is made.', 'El CAMBIO DE PLAN ocurrirá INMEDIATAMENTE al realizar el PAGO.')}
                </div>
              )}
            </div>
          )}
          <FlowFooter>
            <BtnGhost onClick={back(4)}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
            <div className="flex-1" />
            {keepBtn}
            <BtnPrimary disabled={!confirmOk} onClick={() => setStep(6)}>{L('Continue', 'Continuar')}</BtnPrimary>
          </FlowFooter>
        </>
      )}

      {step === 6 && sel && (
        <>
          <StepHeading title={L('Review & pay', 'Revisar y pagar')} sub={L('Read disclaimer, then add to cart', 'Lea el aviso, luego agregue al carrito')} />
          <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
            {current && <SPRow label={L('Current plan', 'Plan actual')} value={<span className="font-sans">{current.name}</span>} />}
            <SPRow label={same ? L('Plan', 'Plan') : L('New plan', 'Plan nuevo')} value={<span className="font-sans">{pa.name}</span>} />
            <SPRow label={L('Effective date', 'Fecha efectiva')} value={<span className="font-sans">{effLabel}</span>} />
            <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={L('Due today', 'Total hoy')} value={'$' + pa.price.toFixed(2)} big /></div>
          </div>
          <GenAllSalesFinal lang={lang} acked={ack} onAck={setAck} />
          <FlowFooter>
            <BtnGhost onClick={back(5)}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
            <div className="flex-1" />
            {keepBtn}
            <BtnPrimary disabled={!ack} onClick={() => onAdd({
              title: same ? `${carrier.name} ${L('Service Payment', 'Pago de Servicio')}` : `${carrier.name} ${L('Change Plan', 'Cambio de Plan')}`, sub: `${ckqFmtPhone(phone)} · ${pa.name} · ${effLabel}`,
              price: pa.price, icon: Icon.plan, meta: { carrier, phoneNumber: phone, effective: showEffective ? effective : 'next', genmobile: genMeta(same ? 'servicePayment' : 'changePlan', genServiceRequest(cd, phone, sel, months, showEffective && effective === 'now', pa.price)) },
            })}>{L('Add change to cart', 'Agregar cambio al carrito')} · ${pa.price.toFixed(2)}</BtnPrimary>
          </FlowFooter>
        </>
      )}

      {pinOpen && document.getElementById('stage') && ReactDOM.createPortal(
        <>
          <div onClick={() => setPinOpen(false)} className="absolute inset-0 bg-black/40 z-40" />
          <div role="dialog" aria-modal="true" aria-labelledby="gen-cp-pin" className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
            <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
              <div className="min-w-0">
                <h3 id="gen-cp-pin" className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">{L('Confirm with account PIN', 'Confirme con el PIN de la cuenta')}</h3>
                <div className="text-[11px] text-text-3 mt-0.5 truncate">{ckqFmtPhone(phone)}</div>
              </div>
              <button type="button" onClick={() => setPinOpen(false)} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
            </div>
            <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-lg grid place-items-center text-qp-moss flex-shrink-0 bg-qp-moss/10"><span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span></span>
                <p className="text-[13px] text-text-2 m-0 pt-2" style={{ textWrap: 'pretty' }}>{L('An immediate plan change needs the account PIN again.', 'Un cambio inmediato requiere el PIN de la cuenta otra vez.')}</p>
              </div>
              <div className="mt-5">
                <FieldLabel>{L('Enter PIN', 'Ingrese el PIN')}</FieldLabel>
                <GenPinBoxes resetKey={pinKey} invalid={pinBad} onChange={v => { setPin(v); setPinBad(false); }} onEnter={() => genPinLenOk(pin) && confirmPin()} />
                {pinBad ? <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{L('Invalid PIN, please try again', 'PIN inválido, por favor intente de nuevo')}</div>
                  : <FieldHint>{L(`(Demo PIN: ${(cd.secretInformation && cd.secretInformation.accountPassword) || '—'})`, `(PIN demo: ${(cd.secretInformation && cd.secretInformation.accountPassword) || '—'})`)}</FieldHint>}
              </div>
              <div className="mt-5 pt-4 border-t border-border-soft">
                <GenSendLink lang={lang} onSend={sendLink} />
              </div>
            </div>
            <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
              <BtnGhost onClick={() => setPinOpen(false)} className="flex-1 justify-center">{L('Cancel', 'Cancelar')}</BtnGhost>
              <BtnPrimary disabled={!genPinLenOk(pin)} onClick={confirmPin} className="flex-1 justify-center">{L('Validate PIN', 'Validar PIN')}</BtnPrimary>
            </div>
          </div>
        </>, document.getElementById('stage'))}
      {detailsPlan && (
        <PlanDetailsDrawer plan={genDetailsPlan(detailsPlan, lang)} carrier={carrier} isSelected={sel?.id === detailsPlan.id}
          onClose={() => setDetailsPlan(null)} onSelect={() => { pickPlan(detailsPlan); setDetailsPlan(null); }} />
      )}
    </div>
  );
}

Object.assign(window, { GenAccountView, GenChangePlan });
