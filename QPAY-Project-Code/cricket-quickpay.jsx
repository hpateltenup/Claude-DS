// Cricket Quick Pay — Service Payment on an existing Cricket account.
// Structured to match the ATT Quick Pay (ServicePay) flow exactly: same
// PHONE (double-entry + keypad + matched-account card) → PAY (account +
// amount + due-today summary + read-aloud disclosure) two-step shape, same
// footer pattern, same "Add to cart" hand-off. Only the amount control
// differs — a single validated field against the account's plan min/max/fee
// instead of preset chips, per the Cricket spec. No in-feature payment
// method/cash/change and no confirmation screen: the cart owns checkout,
// payment capture, and the receipt, exactly as ATT does.

function ckqFmtPhone(n) {
  const p = n.padEnd(10, '•');
  return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`;
}

function CricketQuickPay({ tr, lang, onCancel, onChangeCarrier, onAdd }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'cricket');

  const [phone, setPhone] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [active, setActive] = React.useState('enter');
  const [stage, setStage] = React.useState('phone'); // 'phone' | 'pay'
  const [amount, setAmount] = React.useState('');
  const [amountMode, setAmountMode] = React.useState('custom');
  const [ack, setAck] = React.useState(false);
  const [tcOpen, setTcOpen] = React.useState(false);

  const bothComplete = phone.length === 10 && confirm.length === 10;
  const match = bothComplete && phone === confirm;
  const mismatch = bothComplete && phone !== confirm;
  // Demo lookup: any matched number resolves to the account, except numbers
  // ending in 0000 (keeps the "not found" state easy to exercise).
  const account = match && !phone.endsWith('0000') ? CRICKET_SERVICE_ACCOUNT : null;
  const found = !!account;
  const notFound = match && !account;
  const plan = account?.plan;

  // Step model matches ATT ServicePay exactly: 1 CARRIER · 2 PHONE · 3 PAY.
  // Carrier arrives preset (Cricket already chosen upstream), so step starts at 2 —
  // same as ServicePay does when carrierId is preset — but the CARRIER node still
  // shows in the stepper as completed, for visual parity with the ATT flow.
  const step = stage === 'pay' ? 3 : 2;

  const press = (k) => {
    if (k === 'del') {
      if (active === 'enter') setPhone(p => p.slice(0, -1));
      else setConfirm(p => p.slice(0, -1));
      return;
    }
    if (active === 'enter') {
      if (phone.length < 10) { const n = phone + k; setPhone(n); if (n.length === 10) setActive('confirm'); }
    } else if (confirm.length < 10) setConfirm(confirm + k);
  };

  React.useEffect(() => {
    if (step !== 2) return;
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Tab') { setActive(a => a === 'enter' ? 'confirm' : 'enter'); e.preventDefault(); }
      else if (e.key === 'Enter' && found) { setStage('pay'); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, active, phone, confirm, found]);

  const amtNum = parseFloat(amount) || 0;
  const amountTouched = amount !== '';
  const amountError = !amountTouched ? null
    : amtNum <= 0 ? L('The value must be more than the minimum amount.', 'El valor debe ser mayor que el mínimo.')
    : plan && amtNum < plan.min ? L(`The value must be at least $${plan.min.toFixed(2)}.`, `El valor debe ser al menos $${plan.min.toFixed(2)}.`)
    : plan && amtNum > plan.max ? L(`The value must be at most $${plan.max.toFixed(2)}.`, `El valor debe ser como m\u00e1ximo $${plan.max.toFixed(2)}.`)
    : amtNum > 2000 ? L('The value must be less than $2000.', 'El valor debe ser menor que $2000.')
    : null;
  const amountOk = amountTouched && !amountError;
  const fee = plan?.fee || 0;
  const total = +(amtNum + fee).toFixed(2);
  const canAdd = found && amountOk && ack;

  const changeNumber = () => { setPhone(''); setConfirm(''); setActive('enter'); setAck(false); setStage('phone'); };
  const changeCarrier = () => { if (onChangeCarrier) onChangeCarrier(); else changeNumber(); };

  const add = () => {
    if (!canAdd) return;
    // Mirrors legacy performInvoiceFlow's send-to-cart payload shape:
    // SKUCode "spifd-transaction", CarrierSKUTypeID 3 (service), the
    // service-payment request serialized into the invoice extension.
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
  };

  return (
    <div>
      <FlowHead
        onBack={onCancel}
        title={L('Quick Pay','Pago Rápido')}
        sub={stage === 'pay' ? L('Confirm amount, add to cart','Confirme el monto y agregue') : L('Pay an existing Cricket account','Pague una cuenta Cricket existente')}
        step={step}
        steps={[{ n: 1, label: L('CARRIER','OPERADOR') }, { n: 2, label: L('PHONE','TELÉFONO') }, { n: 3, label: L('PAY','PAGAR') }]}
        carrierId="cricket"
        onChangeCarrier={changeCarrier}
        tr={tr}
      />

      <FlowCard>
        {/* STEP — Phone double-entry + lookup (identical shape to ATT ServicePay) */}
        {step === 2 && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="flex flex-col gap-3">
                <PhoneEntryField
                  label={L('Enter phone number','Ingrese el número de teléfono')}
                  display={ckqFmtPhone(phone)} empty={phone.length === 0}
                  active={active === 'enter'} cursor={active === 'enter' && phone.length < 10}
                  onClick={() => setActive('enter')}
                />
                <PhoneEntryField
                  label={L('Confirm phone number','Confirme el número de teléfono')}
                  display={ckqFmtPhone(confirm)} empty={confirm.length === 0}
                  active={active === 'confirm'} cursor={active === 'confirm' && confirm.length < 10}
                  onClick={() => setActive('confirm')}
                />
                {!found && (
                  <FieldHint>{L('Re-enter the number to confirm it\'s correct.','Vuelva a ingresar el número para confirmarlo.')} <span className="text-text-3">{L('(Demo: a number ending in 0000 returns “not found”.)','(Demo: un número que termina en 0000 no se encuentra.)')}</span></FieldHint>
                )}

                {mismatch && (
                  <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in"
                    style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-orange flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">{L('Numbers don\'t match','Los números no coinciden')}</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">{L('Phone Number and Confirmed Phone number doesn\'t match.','El número de teléfono y su confirmación no coinciden.')}</p>
                    </div>
                  </div>
                )}

                {notFound && (
                  <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in"
                    style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">{L('Account not found','Cuenta no encontrada')}</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">{L('Account not found, please try again.','Cuenta no encontrada, intente de nuevo.')}</p>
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
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Matched account','Cuenta encontrada')}</div>
                <CKQAccountCard account={account} phone={phone} lang={lang} />
              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!found} onClick={() => setStage('pay')}>{L('Continue to payment','Continuar al pago')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP — Pay: account + amount + summary + disclosure (identical shape to ATT ServicePay) */}
        {step === 3 && account && (
          <div className="anim-in">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Matched account','Cuenta encontrada')}</div>
            <CKQAccountCard account={account} phone={phone} lang={lang} />

            {/* Amount to pay — same 4-box grid as ATT (Full balance / Min / Max / Custom), values driven by the account's plan instead of ATT's fixed presets */}
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5">{L('Amount to pay','Monto a pagar')}</div>
            <div className="grid grid-cols-4 gap-3">
              {[
                { id: 'full', label: L('Balance','Saldo'), amt: account.amountDue, hint: L('Recommended','Recomendado') },
                { id: 'min', label: L('Minimum','Mínimo'), amt: plan.min },
                { id: 'max', label: L('Maximum','Máximo'), amt: plan.max },
              ].map(p => {
                const on = amountTouched && amtNum === p.amt && amountMode === p.id;
                return (
                  <button key={p.id} type="button" onClick={() => { setAmount(p.amt.toFixed(2)); setAmountMode(p.id); }}
                    className={'relative p-4 rounded-xl border text-left transition-all ' +
                      (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')}>
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{p.label}</div>
                    <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">${p.amt.toFixed(2)}</div>
                    {p.hint && <div className="absolute top-2.5 right-2.5 text-[8px] font-bold uppercase tracking-wide text-qp-red bg-qp-red/10 px-1 py-0.5 rounded">{p.hint}</div>}
                  </button>
                );
              })}
              <button type="button" onClick={() => setAmountMode('custom')}
                className={'p-4 rounded-xl border text-left transition-all ' +
                  (amountMode === 'custom' ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong')}>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Other amount','Otro monto')}</div>
                <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                  <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
                  <input inputMode="decimal" placeholder="0.00" value={amountMode === 'custom' ? amount : ''}
                    onFocus={() => setAmountMode('custom')}
                    onChange={e => { setAmount(e.target.value.replace(/[^0-9.]/g,'')); setAmountMode('custom'); }}
                    className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                </div>
              </button>
            </div>
            <FieldHint className="mt-2">{L(`Min $${plan.min.toFixed(2)} · Max $${plan.max.toFixed(2)} · Cap $2000`, `Mín $${plan.min.toFixed(2)} · Máx $${plan.max.toFixed(2)} · Tope $2000`)}</FieldHint>
            {amountError && <div className="text-[11.5px] text-qp-red font-semibold mt-1.5">{amountError}</div>}

            {/* Due today summary */}
            <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={`${carrier.name} Service Payment`} value={'$' + amtNum.toFixed(2)} />
              <SPRow label={L('Fee','Cargo')} value={'$' + fee.toFixed(2)} />
              <div className="pt-2.5 mt-1 border-t border-border-soft">
                <SPRow label={L('Due today','Total hoy')} value={'$' + total.toFixed(2)} big />
              </div>
            </div>

            {/* Read-aloud disclosure (last) */}
            <Disclosure
              className="mt-5"
              body={L('All sales are final. No cancellation or refunds will be accepted after the payment is processed.','Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.')}
              acked={ack}
              onAck={setAck}
              terms
              onTerms={() => setTcOpen(true)}
              label={L('I have read this disclosure to the customer.','He leído este aviso al cliente.')} />

            <FlowFooter>
              <BtnGhost onClick={() => setStage('phone')}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!canAdd} onClick={add}>{L('Add to cart','Agregar al carrito')} · {'$' + total.toFixed(2)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {tcOpen && <CricketTermsDialog lang={lang} onAgree={() => { setAck(true); setTcOpen(false); }} onClose={() => setTcOpen(false)} />}
    </div>
  );
}

// Matched-account card — identical layout/tint to ATT's SPAccountCard.
function CKQAccountCard({ account, phone, lang }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  return (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6">
        <div className="pr-6 border-r border-qp-sage/20">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Amount due','Monto adeudado')}</div>
          <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">${account.amountDue.toFixed(2)}</div>
        </div>
        <LineCol label={L('Name','Nombre')}>{account.firstName} {account.lastName}</LineCol>
        <LineCol label={L('Number','Número')} mono>{ckqFmtPhone(phone)}</LineCol>
        <LineCol label={L('Plan','Plan')}>{account.plan.name}</LineCol>
        <LineCol label={L('Due date','Fecha de vencimiento')}>{account.dueDate}</LineCol>
      </div>
    </div>
  );
}

Object.assign(window, { CricketQuickPay });
