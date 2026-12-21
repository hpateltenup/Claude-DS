// Verizon post-payment: Submit Funds (Datascape) after the activation is paid, then a
// confirmation; the funded activation is recorded as an invoice whose item can be voided
// for 10 minutes (invoice-detail.jsx → VZFundingPanel).
const VZ_VOID_WINDOW_MS = 10 * 60 * 1000;
const vzIsLine = (it) => !!(it.meta && it.meta.carrier && it.meta.carrier.id === 'verizon' && it.sub === 'Plan');
const vzRand = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const vzFmtMdn = (d) => (d && d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d || '');
const vzIcc = (s) => (s || '').replace(/\D/g, '').slice(0, 20).replace(/(.{4})/g, '$1 ').trim();
const vzMoney = (n) => '$' + (Number(n) || 0).toFixed(2);

function vzRecordInvoice(it, mdn, conf, amount, newBalance, awaiting) {
  if (!window.INV_DATA) return null;
  const day = window.INV_TODAY ? new Date(window.INV_TODAY) : new Date();
  const clock = new Date(); day.setHours(clock.getHours(), clock.getMinutes(), clock.getSeconds(), 0);
  const now = day.toISOString();
  const id = 20000 + Math.floor(Math.random() * 9000);
  const p = it.meta.plan || {};
  const tax = +(it.price * 0.07).toFixed(2);
  const c = it.meta.cust || {};
  window.INV_DATA.unshift({
    invoiceID: id, createDate: now, title: `${c.first || ''} ${c.last || ''}`.trim() || 'Verizon customer', invoiceStatusID: 4,
    quantity: 1, userName: 'J. Park', storeName: 'QPAY Retail · Scottsdale', branchCode: 'BR-2041',
    modifiedDate: now, modifiedBy: 'J. Park', notes: '', carrier: 'Verizon', smartPay: false, smartPayData: null,
    items: [{ invoiceItemID: id * 10 + 1, skuCode: 'spifd-transaction', invoiceItemDesc: `Verizon Activation ${vzFmtMdn(mdn)}`, serialNumber: null,
      quantity: 1, unitPrice: it.price, discount: 0, tax, item_type: 'carrier_service', carrier: 'Verizon',
      vz: { planCode: p.planId, planName: p.description || '', autoPay: !!it.meta.autoPay, phone: mdn, confirmationId: conf, amountAdded: amount, newBalance, control: awaiting ? '—' : vzRand(10), fundedAt: Date.now(), voided: !!awaiting, awaiting: !!awaiting } }],
  });
  return id;
}

// Cart → Charge for a Verizon activation: the sale is saved as a Pending invoice (same split as the
// cart: each billable row at 7% tax, the $0.99/line carrier fee as its own row) and payment is taken
// from the invoice. Each plan row keeps its cart line (vzLine) so Submit Funds can run after payment.
function vzCreateInvoice(items) {
  if (!window.INV_DATA) return null;
  const day = window.INV_TODAY ? new Date(window.INV_TODAY) : new Date();
  const clock = new Date(); day.setHours(clock.getHours(), clock.getMinutes(), clock.getSeconds(), 0);
  const now = day.toISOString();
  const id = 20000 + Math.floor(Math.random() * 9000);
  const tot = cartTotals(items);
  const plan = items.find(vzIsLine);
  const c = (plan && plan.meta.cust) || {};
  const rows = tot.billable.map((it, k) => {
    const isPlan = vzIsLine(it), taxed = !(it.meta && it.meta.noTax);
    return { invoiceItemID: id * 10 + k + 1, skuCode: isPlan ? 'VZ-' + it.meta.plan.planId : 'VZ-ADDON', invoiceItemDesc: isPlan ? `Verizon Activation · ${it.meta.plan.description}` : it.title,
      serialNumber: isPlan ? (it.meta.deviceId || null) : null, quantity: 1, unitPrice: it.price, discount: 0, tax: taxed ? +(it.price * 0.07).toFixed(2) : 0,
      item_type: isPlan ? 'carrier_service' : 'service_plan', ...(isPlan ? { carrier: 'Verizon', vzLine: it } : {}) };
  });
  // Keep the invoice total equal to the cart total (per-row rounding can drift by a cent).
  const drift = +(tot.tax - rows.reduce((s, r) => s + r.tax, 0)).toFixed(2);
  if (drift && rows.length) rows[0].tax = +(rows[0].tax + drift).toFixed(2);
  if (tot.fees) rows.push({ invoiceItemID: id * 10 + 9, skuCode: 'FEE-CARRIER', invoiceItemDesc: 'Carrier fee', serialNumber: null, quantity: 1, unitPrice: tot.fees, discount: 0, tax: 0, item_type: 'service_plan' });
  window.INV_DATA.unshift({
    invoiceID: id, createDate: now, title: `${c.first || ''} ${c.last || ''}`.trim() || 'Verizon customer', invoiceStatusID: 2,
    quantity: rows.length, userName: 'J. Park', storeName: 'QPAY Retail · Scottsdale', branchCode: 'BR-2041',
    modifiedDate: now, modifiedBy: 'J. Park', notes: '', carrier: 'Verizon', smartPay: false, smartPayData: null, items: rows,
  });
  return id;
}

// After payment on the invoice: funding results land on that invoice's plan rows (no new invoice).
function vzFundInvoiceItem(invoiceId, it, mdn, conf, amount, newBalance, awaiting) {
  const inv = (window.INV_DATA || []).find(i => i.invoiceID === invoiceId);
  const row = inv && inv.items.find(r => r.vzLine === it);
  if (!row) return vzRecordInvoice(it, mdn, conf, amount, newBalance, awaiting);
  const p = it.meta.plan || {};
  row.vz = { planCode: p.planId, planName: p.description || '', autoPay: !!it.meta.autoPay, phone: mdn, confirmationId: conf, amountAdded: amount, newBalance,
    control: awaiting ? '—' : vzRand(10), fundedAt: Date.now(), voided: !!awaiting, awaiting: !!awaiting };
  return invoiceId;
}

// Invoice item extras: Rate plan / Activation receipt / Datascape funding / Void funds (10 min).
function VZFundingPanel({ vz, onChange }) {
  const [, setTick] = React.useState(0);
  const force = () => { setTick(n => n + 1); if (onChange) onChange(); };
  const [now, setNow] = React.useState(Date.now());
  const [busy, setBusy] = React.useState(null);
  const [resub, setResub] = React.useState(false);
  const [amt, setAmt] = React.useState(String(vz.amountAdded || ''));
  const voided = !!vz.voided;
  const left = Math.max(0, VZ_VOID_WINDOW_MS - (now - vz.fundedAt));
  React.useEffect(() => { if (voided || left === 0) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [voided, left === 0, vz.fundedAt]);
  const mm = Math.floor(left / 60000), ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
  const val = parseFloat(amt);
  const amtOk = val > 0 && val <= 500;
  const doVoid = () => { setBusy('void'); setTimeout(() => { vz.voided = true; vz.newBalance = +(vz.newBalance - vz.amountAdded).toFixed(2); setBusy(null); force(); }, 900); };
  const doResubmit = () => { setBusy('resub'); setTimeout(() => {
    vz.voided = false; vz.awaiting = false; vz.amountAdded = val; vz.newBalance = +(vz.newBalance + val).toFixed(2); vz.control = vzRand(10); vz.fundedAt = Date.now();
    setNow(Date.now()); setResub(false); setBusy(null); force();
  }, 1100); };
  const Sec = ({ title, rows }) => (
    <div className="pt-3 mt-3 border-t border-dashed border-border-strong">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{title}</div>
      {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-0.5 text-[11.5px]"><span className="text-text-2">{k}</span><span className="font-mono font-semibold text-text-1 tabular-nums">{v}</span></div>)}
    </div>
  );
  return (
    <>
      <Sec title="Rate plan" rows={[...(vz.planName ? [['Plan', vz.planName]] : []), ['Plan code', vz.planCode], ...(vz.autoPay !== undefined ? [['AutoPay', vz.autoPay ? 'Enrolled' : 'Not enrolled']] : [])]} />
      <Sec title="Activation receipt" rows={[['Phone', vzFmtMdn(vz.phone)], ['Confirmation ID', vz.confirmationId]]} />
      <Sec title="Datascape funding" rows={voided ? [['Amount added', vzMoney(0)], ['Balance', vzMoney(vz.newBalance)]] : [['Amount added', vzMoney(vz.amountAdded)], ['New balance', vzMoney(vz.newBalance)], ['Control #', vz.control]]} />
      {!voided ? (
        <div className="pt-3 mt-3 border-t border-dashed border-border-strong flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-bold text-text-1">Void funds</div>
            <div className="text-[11px] font-mono text-text-3 whitespace-nowrap">{left > 0 ? `Void available for ${mm}:${ss}` : 'Void window closed'}</div>
          </div>
          <BtnGhost disabled={left === 0 || !!busy} onClick={doVoid} className="inline-flex items-center">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.refill}</span>{busy === 'void' ? 'Voiding…' : 'Void'}
          </BtnGhost>
        </div>
      ) : (
        <div className="pt-3 mt-3 border-t border-dashed border-border-strong">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-bold text-text-1">{vz.awaiting ? 'Awaiting funds' : 'Funds voided'}</div>
              <div className="text-[11px] text-text-3">Submit funds again to complete the new line.</div>
            </div>
            {!resub && <BtnPrimary onClick={() => setResub(true)} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.refill}</span>Submit funds</BtnPrimary>}
          </div>
          {resub && (
            <div className="mt-3 flex items-end gap-2.5 anim-in">
              <div className="flex-1 min-w-0">
                <FieldLabel>Amount to add</FieldLabel>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-text-2 pointer-events-none">$</span>
                  <FieldInput mono inputMode="decimal" style={{ paddingLeft: 24 }} value={amt} disabled={busy === 'resub'}
                    onChange={e => setAmt(e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').replace(/(\.\d{2}).+/, '$1'))} />
                </div>
              </div>
              <BtnGhost disabled={busy === 'resub'} onClick={() => setResub(false)}>Cancel</BtnGhost>
              <BtnPrimary disabled={!amtOk || busy === 'resub'} onClick={doResubmit}>{busy === 'resub' ? 'Submitting…' : `Submit · ${vzMoney(amtOk ? val : 0)}`}</BtnPrimary>
            </div>
          )}
        </div>
      )}
    </>
  );
}

// Submit Funds receipt — opens once the funds go through (same receipt drawer as the cart's Payment success).
// Closing it continues: next line, or the invoice details (where the funds can be voided for 10 minutes).
function VZFundsReceiptDrawer({ lang, amount, method, confirmation, when, mdn, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  const stamp = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()} ${d.toTimeString().slice(0, 8)}`;
  const rows = (lg) => {
    const T = (en, es) => (lg === 'es' ? es : en);
    return [stamp(when), '-', [T('Submit Funds', 'Enviar fondos'), vzMoney(amount)], '-',
      ['Subtotal', vzMoney(amount)], [T('Fees', 'Cargos'), vzMoney(0)], [T('Tax', 'Impuesto'), vzMoney(0)], '-',
      ['Total', vzMoney(amount)], [method, vzMoney(amount)], '-', [T('Confirmation', 'Confirmación'), String(confirmation)], 'Thank you · Gracias', 'qpaynet.com'];
  };
  const R = ({ l, r, bold }) => <div className={'flex justify-between gap-3 py-0.5 ' + (bold ? 'font-bold text-[14px]' : '')}><span className="min-w-0 break-words">{l}</span><span className="tabular-nums whitespace-nowrap">{r}</span></div>;
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label={L('Payment Approved', 'Pago aprobado')} className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0">{L('Payment Approved', 'Pago aprobado')}</h3>
          <button type="button" onClick={onClose} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="text-center mb-5">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-qp-sage text-white grid place-items-center shadow-[0_0_0_8px_rgba(22,139,106,0.12)]"><span className="w-9 h-9 inline-flex">{Icon.check}</span></div>
            <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0">{L('Payment Complete', 'Pago completado')}</h2>
            <p className="text-[13px] text-text-2 mt-1.5 mb-0">{L('Transaction processed successfully', 'Transacción procesada con éxito')}</p>
          </div>
          <div className="bg-surface-2 border border-dashed border-border-strong rounded-lg p-5 font-mono text-[12px] text-text-1">
            <div className="text-center pb-3 mb-3 border-b border-dashed border-border-strong">
              <img src="brand/qpay-black.png" alt="Qpay" className="h-7 mx-auto object-contain" />
              <div className="text-[11px] text-text-3 mt-1.5">{stamp(when)}</div>
            </div>
            <R l={L('Submit Funds', 'Enviar fondos')} r={vzMoney(amount)} />
            <div className="border-t border-dashed border-border-strong my-3" />
            <R l="Subtotal" r={vzMoney(amount)} />
            <R l={L('Fees', 'Cargos')} r={vzMoney(0)} />
            <R l={L('Tax', 'Impuesto')} r={vzMoney(0)} />
            <div className="border-t border-dashed border-border-strong my-3" />
            <R l="Total" r={vzMoney(amount)} bold />
            <R l={method} r={vzMoney(amount)} />
            <div className="border-t border-dashed border-border-strong my-3" />
            <R l={L('Confirmation', 'Confirmación')} r={confirmation} />
            <div className="text-center text-text-3 text-[10px] mt-3 font-sans">Thank you · Gracias<br />qpaynet.com</div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-5">
            <BtnGhost onClick={() => window.posPrint && window.posPrint('Qpay', rows('en'))} className="!h-11 !px-3 justify-center border border-border-strong"><span className="w-4 h-4 inline-flex">{Icon.print}</span><span>Print (EN)</span></BtnGhost>
            <BtnGhost onClick={() => window.posPrint && window.posPrint('Qpay', rows('es'))} className="!h-11 !px-3 justify-center border border-border-strong"><span className="w-4 h-4 inline-flex">{Icon.print}</span><span>Print (ES)</span></BtnGhost>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft">
          <BtnPrimary onClick={onClose} className="w-full justify-center">{L('Done', 'Listo')}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

// FUNDS — last step of the Verizon activation, shown in the main area right after payment.
function VerizonFundsScreen({ tr, lines, pay, invoiceId, onOpenInvoice, onClose }) {
  const lang = tr === t.es ? 'es' : 'en';
  const L = (en, es) => (lang === 'es' ? es : en);
  const { VMessage } = window.QpayDesignSystem_d083ea;
  const [st, setSt] = React.useState(() => lines.map(it => {
    const mdnRaw = '919' + vzRand(7), balance = 9;
    return { status: 'form', mdnRaw, balance, suggested: Math.max(1, Math.round((it.meta.plan?.accessFee || it.price) - balance)), conf: 'RT' + vzRand(6) };
  }));
  const [idx, setIdx] = React.useState(0);
  const [amt, setAmt] = React.useState(() => String(st[0].suggested));
  const [askLater, setAskLater] = React.useState(false);
  const [mode, setMode] = React.useState('sug');
  const [receipt, setReceipt] = React.useState(null);
  const vzLbl = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3';
  const vzTile = (on) => 'relative p-4 rounded-xl border text-left transition-all ' + (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5');
  const it = lines[idx], s = st[idx], m = it.meta || {};
  const val = parseFloat(amt);
  const err = amt === '' ? '' : !(val > 0) ? L('Enter an amount above $0.00.', 'Ingrese un monto mayor a $0.00.') : val > 500 ? L('Maximum is $500.00.', 'El máximo es $500.00.') : '';
  const ok = val > 0 && !err;
  const busy = s.status === 'submitting', done = s.status === 'done', last = idx === lines.length - 1;
  const steps = [{ n: 1, label: L('DEVICE', 'EQUIPO') }, { n: 2, label: L('NUMBER', 'NÚMERO') }, { n: 3, label: L('CUSTOMER', 'CLIENTE') }, { n: 4, label: 'PLAN' }, { n: 5, label: L('REVIEW', 'REVISAR') }, { n: 6, label: L('FUNDS', 'FONDOS') }];
  const record = (line, mdn, conf, amount, newBalance, awaiting) => (invoiceId ? vzFundInvoiceItem(invoiceId, line, mdn, conf, amount, newBalance, awaiting) : vzRecordInvoice(line, mdn, conf, amount, newBalance, awaiting));
  const submit = () => {
    setSt(a => a.map((x, k) => k === idx ? { ...x, status: 'submitting' } : x));
    setTimeout(() => setSt(a => a.map((x, k) => {
      if (k !== idx) return x;
      const newBalance = +(x.balance + val).toFixed(2);
      return { ...x, status: 'done', amount: val, newBalance, control: vzRand(10), invoiceId: record(it, x.mdnRaw, x.conf, val, newBalance) };
    })), 1100);
    setTimeout(() => setReceipt({ amount: val, mdn: s.mdnRaw, when: new Date() }), 1150);
  };
  const next = () => { setIdx(idx + 1); setAmt(String(st[idx + 1].suggested)); setMode('sug'); };
  const finishLater = () => {
    st.forEach((x, k) => { if (x.status !== 'done') record(lines[k], x.mdnRaw, x.conf, 0, x.balance, true); });
    onClose();
  };
  const sageCol = (label, value, mono) => (
    <div className="pr-6 border-r border-qp-sage/20 last:border-0 last:pr-0 flex-shrink-0">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 whitespace-nowrap ' + (mono ? 'font-mono tabular-nums' : '')}>{value}</div>
    </div>
  );
  const matched = (isDone) => (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6 flex-wrap">
        <div className="pr-6 border-r border-qp-sage/20">
          <div className={vzLbl + ' mb-1'}>{L('Phone number', 'Número de teléfono')}</div>
          <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{vzFmtMdn(s.mdnRaw)}</div>
        </div>
        {isDone ? <>
          {sageCol(L('Amount added', 'Monto agregado'), vzMoney(s.amount), true)}
          {sageCol(L('New balance', 'Nuevo saldo'), vzMoney(s.newBalance), true)}
          {sageCol(L('Confirmation', 'Confirmación'), '#' + s.control, true)}
        </> : <>
          {sageCol(L('Current balance', 'Saldo actual'), vzMoney(s.balance), true)}
          {sageCol(L('Payment received', 'Pago recibido'), vzMoney(pay?.total), true)}
        </>}
      </div>
    </div>
  );
  const row = (k, v, mono) => <div className="flex justify-between gap-3 text-[12px]"><span className="text-text-2">{k}</span><span className={'text-text-1 font-semibold text-right truncate ' + (mono ? 'font-mono tabular-nums' : '')}>{v}</span></div>;
  return (
    <div>
      <FlowHead title={tr.activationTitle} sub={L('Payment received. Fund the new line to finish the activation.', 'Pago recibido. Agregue fondos a la nueva línea para terminar la activación.')} step={6} steps={steps} carrierId="verizon" tr={tr} />
      <FlowCard>
        <div className="anim-in">
          {!done && <><div className={vzLbl + ' mb-2.5'}>{L('New line', 'Nueva línea')}{lines.length > 1 && <span className="ml-2 normal-case tracking-normal font-semibold">· {L(`Line ${idx + 1} of ${lines.length}`, `Línea ${idx + 1} de ${lines.length}`)}</span>}</div>
          {matched(false)}</>}
          {done ? (
            <div className="anim-in">
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-qp-sage text-white grid place-items-center shadow-[0_0_0_8px_rgba(22,139,106,0.12)]"><span className="w-9 h-9 inline-flex">{Icon.check}</span></div>
                <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0">{L('Funds submitted successfully!', '¡Fondos enviados con éxito!')}</h2>
                <p className="text-[13px] text-text-2 mt-1.5 mb-0 mx-auto max-w-[460px]" style={{ textWrap: 'pretty' }}>{L('The new line is funded and ready to use. Funds can be voided from the invoice within 10 minutes.', 'La nueva línea tiene fondos y está lista. Los fondos se pueden anular desde la factura dentro de 10 minutos.')}</p>
              </div>
              {matched(true)}
            </div>
          ) : (
            <div className="mt-6">
              <div className={vzLbl + ' mb-2.5'}>{L('Amount to add', 'Monto a agregar')}</div>
              <div className="grid grid-cols-4 gap-3 max-[720px]:grid-cols-2">
                <button type="button" aria-pressed={mode === 'sug'} onClick={() => { setMode('sug'); setAmt(String(s.suggested)); }} className={vzTile(mode === 'sug')}>
                  <div className={vzLbl + ' mb-1'}>{L('Suggested', 'Sugerido')}</div>
                  <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{vzMoney(s.suggested)}</div>
                </button>
                <label className={'block p-4 rounded-xl border text-left transition-all cursor-text ' + (mode === 'custom' ? (err ? 'bg-surface border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'bg-highlight border-qp-red shadow-qp-md') : 'bg-surface border-border-soft hover:border-border-strong')}>
                  <div className={vzLbl + ' mb-1'}>{L('Other amount', 'Otro monto')}</div>
                  <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                    <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
                    <input inputMode="decimal" placeholder="0.00" disabled={busy} value={mode === 'custom' ? amt : ''} aria-label={L('Other amount', 'Otro monto')} aria-invalid={!!err || undefined}
                      onFocus={() => { if (mode !== 'custom') { setMode('custom'); setAmt(''); } }}
                      onKeyDown={e => { if (e.key === 'Enter' && ok && !busy) submit(); }}
                      onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); if (/^\d*(\.\d{0,2})?$/.test(v)) setAmt(v); }}
                      className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                  </div>
                </label>
              </div>
              {err ? <GenErr>{err}</GenErr> : <FieldHint>{L('Max amount', 'Monto máximo')} $500.00{ok ? ` · ${L('New balance', 'Nuevo saldo')} ${vzMoney(s.balance + val)}` : ''}</FieldHint>}
            </div>
          )}
          {askLater && !done && (
            <div className="mt-4 anim-in">
              {React.createElement(VMessage, { severity: 'warn' }, L('This line is not funded yet. It is saved to Invoices as "Awaiting funds" so you can submit funds later.', 'Esta línea aún no tiene fondos. Se guarda en Facturas como "Esperando fondos" para enviar fondos después.'))}
            </div>
          )}
          <FlowFooter>
            {!done && !askLater && <BtnGhost disabled={busy} onClick={() => setAskLater(true)} className="whitespace-nowrap">{L('Finish later', 'Terminar después')}</BtnGhost>}
            {!done && askLater && <>
              <BtnGhost onClick={() => setAskLater(false)} className="whitespace-nowrap">{L('Stay', 'Quedarse')}</BtnGhost>
              <BtnGhost onClick={finishLater} className="whitespace-nowrap">{L('Save & finish later', 'Guardar y terminar después')}</BtnGhost>
            </>}
            <div className="flex-1" />
            {done
              ? (last ? <BtnPrimary onClick={() => onOpenInvoice(s.invoiceId)}>{L('View invoice', 'Ver factura')}</BtnPrimary>
                      : <BtnPrimary onClick={next}>{L('Next line', 'Siguiente línea')}</BtnPrimary>)
              : <BtnPrimary disabled={!ok || busy} onClick={submit}>{busy ? L('Submitting…', 'Enviando…') : `${L('Submit Funds', 'Enviar fondos')} · ${vzMoney(ok ? val : 0)}`}</BtnPrimary>}
          </FlowFooter>
        </div>
      </FlowCard>
      {receipt && (
        <VZFundsReceiptDrawer lang={lang} amount={receipt.amount} mdn={receipt.mdn} when={receipt.when} method={(pay && pay.method) || 'Cash'}
          confirmation={invoiceId || s.invoiceId || s.conf}
          onClose={() => { setReceipt(null); if (last) onOpenInvoice(s.invoiceId); else next(); }} />
      )}
    </div>
  );
}

Object.assign(window, { VerizonFundsScreen, vzIsLine, vzRand, vzRecordInvoice, vzCreateInvoice, vzFundInvoiceItem, VZFundingPanel, VZ_VOID_WINDOW_MS });
