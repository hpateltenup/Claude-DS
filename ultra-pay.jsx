// Ultra Mobile Quick Pay — same shape as Cricket Quick Pay: 1 CARRIER ·
// 2 PHONE (double-entry + keypad + matched account) · 3 PAY (account + product
// + amount w/ min/max + fee + due-today + read-aloud policy) → Add to cart.
// The existing cart owns checkout, payment capture and the receipt.

// Data mirrors the real lookup response (brief §11). Only (657) 342-9615 / (949) 875-8155 are real;
// the others illustrate optional fields (balance, status, fixed product, many notices, no products).
const UM_NOTICE = 'If the customer chooses to apply the wallet balance to their renewal payment, the payment would need to be processed via the Ultra Retailer Portal';
const UM_PRODUCTS = {
  wal: { id: 'wal', productCode: 'WALLET', name: 'Ultra Wallet $2.50-$100', type: 'range', min: 2.50, max: 100.00, fee: 1.00 },
  u12: { id: 'u12', productCode: 'ULTRA12GB', name: 'Ultra 1 Month 12GB', type: 'fixed', price: 25.00, fee: 1.00 },
  u24: { id: 'u24', productCode: 'ULTRA24GB', name: 'Ultra 1 Month 24GB', type: 'fixed', price: 35.00, fee: 1.00 },
  // Demo: fee recalculated by the backend whenever the amount changes.
  intl: { id: 'intl', productCode: 'ULTRAINTL', name: 'Ultra International Credit $5-$50', type: 'range', min: 5.00, max: 50.00, fee: 1.00, isFeeVariable: true },
};
const UM_SUBS = {
  '1111111111': { plan: 'Ultra 1 Month 12GB', userState: 'Active', paid: 'Paid', notices: [UM_NOTICE], products: ['wal', 'u12', 'u24'] },
  '2222222222': { plan: 'Ultra 1 Month 500MB', userState: 'Active', paid: 'Paid', notices: [UM_NOTICE], products: ['wal'] },
  '3333333333': { plan: '25GB | 1 Month - Promo Plan', balance: 12.50, active: 'true', userState: 'Active', paid: 'Paid', notices: [UM_NOTICE], products: ['wal', 'intl'] },
  '4444444444': { plan: '24GB | 1 Month - Regular Plan', active: 'false', userState: 'Active', paid: 'Unpaid', notices: [], products: ['u24', 'wal'] },
  '5555555555': { plan: 'MultiLine | Primary - Ultra Unlimited | 1 Month', balance: 0, userState: 'Active', paid: 'Unpaid',
    notices: ['This line is part of a multi-line account.', 'Plan renews on 11/01/2026.', 'Auto-pay is not enabled.', 'Customer has a pending port request.'], products: ['wal'] },
  '6666666666': { plan: 'MultiLine | Secondary - Ultra Unlimited | 1 Month - Second Line', userState: 'Active', notices: [UM_NOTICE], products: [] },
  '8888888888': { plan: 'Ultra 1 Month 12GB', userState: 'Active', paid: 'Paid', notices: [UM_NOTICE], products: ['wal', 'u12', 'u24'] },
  '7777777777': { plan: 'Ultra 1 Month 12GB', userState: 'Suspended', paid: 'Unpaid', notices: ['Line is suspended for non-payment.'], products: [] },
};
// Real GET history shape. "total" is shown exactly as sent.
const UM_HISTORY = ['10/16/2026 01:59 AM','10/07/2026 02:15 PM','09/22/2026 11:42 AM','09/07/2026 06:03 PM','08/21/2026 09:30 AM','08/07/2026 04:12 PM','07/22/2026 01:05 PM','07/07/2026 10:48 AM','06/22/2026 03:30 PM','06/07/2026 12:20 PM','05/22/2026 09:05 AM','05/07/2026 05:44 PM']
  .map((traxDateString, i) => ({ traxDateString, brandName: 'Ultra Mobile', productName: 'Ultra Mobile General', total: ['$3.50', '$6.00', '$16.00'][i % 3], transactionId: 'QPAYPC' + (92949 - i * 317), traxHeaderId: 50368 - i * 41 }));
// History arrives in ONE response; "Load older payments" only reveals more of it client-side (no extra API call).
const UM_HISTORY_STEP = 10;

const umFmt = (n) => { const p = n.padEnd(10, '•'); return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`; };
const umMoney = (n) => '$' + Number(n).toFixed(2);
// Demo numbers: same-digit series (111-111-1111 …). Shown as presets in the Tweaks panel.
const UM_DEMO = [
  ['1111111111', 'Active · 3 products (range + fixed)', 'Activo · 3 productos'],
  ['2222222222', 'Active · single product (auto-selected)', 'Activo · un producto'],
  ['3333333333', 'Balance + Account Status · variable-fee product', 'Saldo y estado · producto con cargo variable'],
  ['4444444444', 'Account Inactive · no notices', 'Cuenta inactiva · sin avisos'],
  ['5555555555', 'Multi-line · 4 notices · $0 balance', 'Multilínea · 4 avisos'],
  ['6666666666', 'No eligible products · no history', 'Sin productos · sin historial'],
  ['7777777777', 'No eligible products · suspended', 'Sin productos · suspendido'],
  ['8888888888', 'Payment History fails', 'Falla el historial de pagos'],
  ['9999999999', 'Lookup: account not found', 'Búsqueda: cuenta no encontrada'],
  ['1212121212', 'Lookup: subscriber updating', 'Búsqueda: suscriptor actualizando'],
  ['1313131313', 'Lookup: unknown error', 'Búsqueda: error desconocido'],
];

function UltraPay({ tr, lang, setLang, showTweaksBtn, onCancel, onChangeCarrier, onAdd }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  // Demo-only scenario override (Tweaks): subscriber state, backend message, entry flow.
  const [scn, setScn] = React.useState({ subState: 'normal', backendMsg: 'with', entry: 'walkin' });
  const [pendingPay, setPendingPay] = React.useState(false);
  const [phone, setPhone] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [active, setActive] = React.useState('enter');
  const [stage, setStage] = React.useState('phone');
  const [productId, setProductId] = React.useState(null);
  const [amount, setAmount] = React.useState('');
  const [amountMode, setAmountMode] = React.useState('min');
  const [ack, setAck] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [looked, setLooked] = React.useState(null);
  const [busy, setBusy] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [partner, setPartner] = React.useState(false);
  const [umd, setUmd] = useUmDemo();
  const denied = umd.denied;
  const [feeState, setFeeState] = React.useState({ loading: false, value: null, error: '' });
  const { VToast } = window.QpayDesignSystem_d083ea || {};
  const showToast = (t) => { setToast(t); clearTimeout(window.__umToast); window.__umToast = setTimeout(() => setToast(null), 5000); };

  const bothComplete = phone.length === 10 && confirm.length === 10;
  const match = bothComplete && phone === confirm;
  const mismatch = bothComplete && phone !== confirm;
  const resolved = match && looked === phone;
  // Legacy: lookup failure shows the backend message only (fallback "An unknown error occurred").
  const lookupError = !resolved ? null
    : phone === '9999999999' ? { body: 'No active Ultra Mobile line matches this number.' }
    : phone === '1212121212' ? { body: 'Subscriber state is currently updating. Please wait for the update to complete and try again.' }
    : phone === '1313131313' ? { body: '' }
    : null;
  const baseSub = resolved && !lookupError ? (UM_SUBS[phone] || UM_SUBS['1111111111']) : null;
  const sub = baseSub && scn.subState === 'suspended'
    ? { ...baseSub, userState: 'Suspended', paid: 'Unpaid', products: [] }
    : baseSub;
  // A failed lookup after a successful one clears the previous selection.
  React.useEffect(() => { if (lookupError) { setProductId(null); setAmount(''); setAck(false); setHistoryOpen(false); } }, [!!lookupError, phone]);
  const openHistory = () => {
    if (phone === '8888888888') { showToast({ severity: 'error', summary: L('Failed to fetch payment history. Error: Service unavailable', 'No se pudo obtener el historial de pagos. Error: Service unavailable') }); return; }
    setHistoryOpen(true);
  };
  React.useEffect(() => {
    if (!match || looked === phone) return;
    setBusy({ message: L('Looking up customer...Please wait', 'Buscando cliente...Por favor espere') });
    const t0 = setTimeout(() => { setBusy(null); setLooked(phone); }, 800);
    return () => clearTimeout(t0);
  }, [match, phone]);
  React.useEffect(() => {
    setBusy({ message: L('Getting Brand info...Please wait', 'Obteniendo información de la marca...Por favor espere') });
    const t0 = setTimeout(() => setBusy(null), 700);
    return () => clearTimeout(t0);
  }, []);
  const found = !!sub;
  const step = denied ? 1 : stage === 'review' ? 4 : stage === 'pay' ? 3 : 2;
  const product = productId ? UM_PRODUCTS[productId] : null;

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
      else if (e.key === 'Tab') { setActive(x => x === 'enter' ? 'confirm' : 'enter'); e.preventDefault(); }
      else if (e.key === 'Enter' && found && sub.products.length > 0) { goPay(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, active, phone, confirm, found]);

  const pick = (id) => {
    const p = UM_PRODUCTS[id];
    setProductId(id);
    setAmount((p.type === 'fixed' ? p.price : p.min).toFixed(2)); setAmountMode('min');
  };
  const goPay = () => {
    setStage('pay'); setAck(false);
    if (sub && sub.products.length === 1) pick(sub.products[0]); else { setProductId(null); setAmount(''); }
  };
  const changeNumber = () => { setPhone(''); setConfirm(''); setActive('enter'); setAck(false); setProductId(null); setAmount(''); setStage('phone'); setLooked(null); setPartner(false); setHistoryOpen(false); setToast(null); };
  // Apply a Tweaks scenario: same number, straight to the Pay step so states compare side by side.
  const applyScenario = (next) => {
    setScn(next); changeNumber();
    setTimeout(() => {
      if (next.entry === 'external') { startPartnerWith(next); return; }
      const n = '1111111111'; setPhone(n); setConfirm(n); setLooked(n); setPendingPay(true);
    }, 0);
  };
  // Partner-portal entry (demo): number arrives pre-looked-up, product + amount locked; amount clamped to min/max.
  const startPartnerWith = (next) => {
    const n = '1111111111', p = UM_PRODUCTS.wal, requested = 150;
    const final = Math.min(p.max, Math.max(p.min, requested));
    setPhone(n); setConfirm(n); setLooked(n); setPartner(true); setStage('pay'); setAck(false);
    if (next.subState === 'suspended') { setProductId(null); setAmount(''); setPendingPay('toast'); return; }
    setProductId('wal'); setAmount(final.toFixed(2));
    if (final !== requested) showToast({ severity: 'warning', summary: final > requested ? L(`Amount adjusted to the product's minimum (${umMoney(final)}).`, `Monto ajustado al mínimo del producto (${umMoney(final)}).`) : L(`Amount adjusted to the product's maximum (${umMoney(final)}).`, `Monto ajustado al máximo del producto (${umMoney(final)}).`) });
  };
  React.useEffect(() => {
    if (!pendingPay || !sub) return;
    if (pendingPay === 'toast') { if (sub.products.length === 0) showToast({ severity: 'error', summary: L('Product not found in eligible products', 'Producto no encontrado en los productos elegibles') }); }
    else goPay();
    setPendingPay(false);
  }, [pendingPay, !!sub]);
  // Reprint = GET order/receipt-copy/{traxHeaderId}/en — receipt text comes from the API (umReceiptDemo stands in).
  const printRow = (r) => {
    setBusy({ message: L('Receipt Retrieval.', 'Obteniendo recibo.') });
    setTimeout(() => {
      setBusy(null);
      const rc = umReceiptDemo('en', { phone: umFmt(phone), product: r.productName, total: r.total, qpayConf: r.transactionId, date: r.traxDateString + ' EST' });
      if (!rc.ok) { showToast({ severity: 'error', summary: L('Receipt Retrieval failed. Error: ', 'Falló la obtención del recibo. Error: ') + rc.detail }); return; }
      posPrint('Ultra Mobile Receipt', rc.lines);
    }, 700);
  };
  const lockIcon = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>;

  const amtNum = parseFloat(amount) || 0;
  const amountTouched = amount !== '';
  const amountError = !product || !amountTouched || product.type !== 'range' || partner ? null
    : (amtNum < product.min || amtNum > product.max) ? L(`Value must be between ${product.min} and ${product.max}.`, `El valor debe estar entre ${product.min} y ${product.max}.`) : null;
  const amountOk = product && amountTouched && !amountError;
  // Variable fee: backend recalculates on every amount change (demo: $1 up to $20, then 5%).
  React.useEffect(() => {
    if (!product || !product.isFeeVariable || !amountOk) { setFeeState({ loading: false, value: null, error: '' }); return; }
    setFeeState(f => ({ ...f, loading: true, error: '' }));
    const t0 = setTimeout(() => {
      if (umDemoRead().feeCalc === 'fail') { setFeeState({ loading: false, value: null, error: 'Fee service unavailable' }); showToast({ severity: 'error', summary: L('Product Fee failed. Error: ', 'Falló el cargo del producto. Error: ') + 'Fee service unavailable' }); return; }
      setFeeState({ loading: false, value: amtNum <= 20 ? 1 : +(amtNum * 0.05).toFixed(2), error: '' });
    }, 600);
    return () => clearTimeout(t0);
  }, [productId, amount]);
  const fee = !product ? 0 : product.isFeeVariable ? (feeState.value ?? 0) : product.fee;
  const feeReady = !product || !product.isFeeVariable || (!feeState.loading && feeState.value != null);
  const total = amountOk && feeReady ? +(amtNum + fee).toFixed(2) : 0;
  const canAdd = found && amountOk && feeReady && ack && total > 0;

  const add = () => {
    if (!canAdd) return;
    // Partner (TSP) entry: lookup is GET order/{brandId}/{serviceMethodId}/{countryId}/lookup/{phone}?purchaseType=…&retailerPortalMisc=…&loadAmount=…
    // and the locked product is eligibleProducts[0].
    const body = {
      brandInformation: { brandId: 427, serviceMethodId: 4271 /* MakePayment operation id */, brandName: 'UltraMobile', countryId: 1 },
      phoneNumber: phone, productCode: product.productCode, productName: product.name,
      amountDue: amtNum, convenienceFee: fee,
      paymentSource: partner ? 'TSP Portal Payment' : 'SPIFD',
      ...(partner ? { retailerPortalMisc: 'TSP-REF-20261016', purchaseType: 'Wallet' } : {}),
    };
    onAdd({
      title: product.name,
      sub: umFmt(phone),
      price: total, icon: Icon.refill,
      meta: { carrier: CARRIERS.find(c => c.id === 'ultra'), servicePayment: true, skuCode: 'spifd-transaction', carrierSKUTypeID: 3,
        noTax: true, noCarrierFee: true,
        ultra: { phone, phoneFmt: umFmt(phone), productName: product.name, amount: amtNum, fee, request: body },
        request: body,
        invoiceItemExtension: { InvoiceItemExtensionMasterID: 6, Value: JSON.stringify({ fullUrl: '<ULTRA_API>/order/payment', body }) } },
    });
  };

  const tile = (on) => 'relative p-4 rounded-xl border text-left transition-all ' + (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm');

  return (
    <div>
      <FlowHead onBack={onCancel}
        title={L('Quick Pay', 'Pago Rápido')}
        sub={stage === 'review' ? L('Read the policy, then add to cart', 'Lea la política y agregue al carrito') : stage === 'pay' ? L('Pick a product and amount', 'Elija producto y monto') : L('Pay an existing Ultra Mobile line', 'Pague una línea Ultra Mobile existente')}
        step={step}
        steps={[{ n: 1, label: L('CARRIER', 'OPERADOR') }, { n: 2, label: L('PHONE', 'TELÉFONO') }, { n: 3, label: L('PAY', 'PAGAR') }, { n: 4, label: L('REVIEW', 'REVISAR') }]}
        carrierId="ultra" onChangeCarrier={onChangeCarrier || changeNumber} tr={tr} />

      <FlowCard>
        {denied && (
          <div className="py-12 text-center anim-in">
            <span className="w-16 h-16 mx-auto mb-4 inline-flex text-qp-red">{Icon.warning}</span>
            <div className="text-[22px] font-extrabold tracking-[0.04em] text-qp-red">{L('ACCESS DENIED', 'ACCESO DENEGADO')}</div>
            <p className="text-[14px] text-text-1 font-semibold mt-2 mb-1">{L('You do not have permissions to access this application.', 'No tiene permisos para acceder a esta aplicación.')}</p>
            <p className="text-[13px] text-text-2 m-0">{L('Please contact customer care at 1-866-236-7733 to request permission to the application', 'Comuníquese con atención al cliente al 1-866-236-7733 para solicitar permiso a la aplicación')}</p>
          </div>
        )}
        {!denied && step === 2 && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="flex flex-col gap-3">
                <PhoneEntryField label={L('Enter phone number', 'Ingrese el número de teléfono')}
                  display={umFmt(phone)} empty={phone.length === 0}
                  active={active === 'enter'} cursor={active === 'enter' && phone.length < 10} onClick={() => setActive('enter')} />
                <PhoneEntryField label={L('Confirm phone number', 'Confirme el número de teléfono')}
                  display={umFmt(confirm)} empty={confirm.length === 0}
                  active={active === 'confirm'} cursor={active === 'confirm' && confirm.length < 10} onClick={() => setActive('confirm')} />
                {!found && !mismatch && !lookupError && (
                  <FieldHint>{L('Re-enter the number to confirm it\'s correct.', 'Vuelva a ingresar el número para confirmarlo.')}</FieldHint>
                )}
                {mismatch && (
                  <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-orange flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">{L('Numbers don\'t match', 'Los números no coinciden')}</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">{L('Phone Number and Confirmed Phone number doesn\'t match.', 'El número de teléfono y su confirmación no coinciden.')}</p>
                    </div>
                  </div>
                )}
                {!mismatch && lookupError && (
                  <div role="alert" className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                    <p className="text-[13px] font-semibold text-text-1 m-0">{lookupError.body || L('An unknown error occurred', 'Ocurrió un error desconocido')}</p>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 w-[260px]">
                {['1','2','3','4','5','6','7','8','9','',0,'del'].map((k, i) => {
                  if (k === '') return <div key={i} />;
                  if (k === 'del') return (
                    <button key={i} onClick={() => press('del')} aria-label="Delete"
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all">
                      <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
                    </button>
                  );
                  return <button key={i} onClick={() => press(String(k))} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all">{k}</button>;
                })}
              </div>
            </div>

            {found && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Matched account', 'Cuenta encontrada')}</div>
                <UMMatchedCard sub={sub} phone={phone} L={L} />
                {sub.products.length === 0 && (
                  <div className="mt-3 rounded-xl border border-dashed border-border-strong bg-surface-2 px-5 py-4 text-center text-[13px] font-semibold text-text-2 anim-in">No data available</div>
                )}
              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              {found && sub.products.length === 0 ? <>
                <BtnGhost onClick={openHistory}><span className="w-4 h-4 inline-flex">{Icon.history}</span><span>{L('Payment History', 'Historial de Pagos')}</span></BtnGhost>
                <BtnPrimary onClick={changeNumber}>{L('Start again', 'Empezar de nuevo')}</BtnPrimary>
              </> : <BtnPrimary disabled={!found} onClick={goPay}>{L('Continue to payment', 'Continuar al pago')}</BtnPrimary>}
            </FlowFooter>
          </div>
        )}

        {!denied && step === 3 && sub && (
          <div className="anim-in">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 flex-1">{L('Subscriber Details', 'Datos del suscriptor')}</div>
              {partner && <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-full bg-surface-2 border border-border-soft text-[11px] font-semibold text-text-2"><span className="w-3 h-3 inline-flex">{lockIcon}</span>{L('From partner portal', 'Desde portal socio')}</span>}
            </div>
            <UMSubscriberCard sub={sub} phone={phone} L={L} />

            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5">{L('Plan Selection', 'Selección de Plan')}</div>
            {sub.products.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-strong bg-surface-2 px-5 py-6 text-center text-[13px] font-semibold text-text-2 anim-in">No data available</div>
            ) : (
              <div role="radiogroup" aria-label={L('Plan Selection', 'Selección de Plan')} className="grid grid-cols-3 gap-3 items-stretch">
                {sub.products.map(id => {
                  const p = UM_PRODUCTS[id];
                  const sel = productId === id;
                  const stats = p.type === 'fixed'
                    ? [[L('Price', 'Precio'), umMoney(p.price)], [L('Fee', 'Cargo'), umMoney(p.fee)], [L('Total', 'Total'), umMoney(p.price + p.fee)]]
                    : [[L('Min', 'Mín'), umMoney(p.min)], [L('Max', 'Máx'), umMoney(p.max)], [L('Fee', 'Cargo'), umMoney(p.fee)]];
                  return (
                    <div key={id} role="radio" aria-checked={sel} tabIndex={partner && !sel ? -1 : 0}
                      onClick={() => !partner && pick(id)} onKeyDown={e => { if (!partner && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(id); } }}
                      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-qp-red ' +
                        (partner ? (sel ? 'cursor-not-allowed ' : 'opacity-45 cursor-not-allowed ') : 'cursor-pointer ') +
                        (sel ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
                      <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' + (sel ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
                        <span className="text-[14px] font-bold tracking-tight-2 text-text-1 min-w-0 leading-snug flex items-center gap-1.5">
                          {partner && sel && <span className="w-3.5 h-3.5 inline-flex text-text-3 flex-shrink-0">{lockIcon}</span>}{p.name}
                        </span>
                        {p.type === 'fixed' && (
                          <span className="flex items-baseline gap-0.5 flex-shrink-0">
                            <span className="text-[11px] font-bold text-text-2">$</span>
                            <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none tabular-nums">{p.price.toFixed(2)}</span>
                          </span>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex flex-col gap-2 mb-3">
                          <CPFeat>{p.type === 'fixed' ? L('Fixed price', 'Precio fijo') : L(`Enter any amount from ${umMoney(p.min)} to ${umMoney(p.max)}`, `Ingrese un monto de ${umMoney(p.min)} a ${umMoney(p.max)}`)}</CPFeat>
                          <CPFeat>{L(`${umMoney(p.fee)} fee added at checkout`, `Cargo de ${umMoney(p.fee)} al pagar`)}</CPFeat>
                        </div>
                        <div className="mt-auto pt-3 border-t border-border-soft flex items-center justify-between">
                          {stats.map(([k, v]) => <CPStat key={k} label={k} value={v} />)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {product && (
              <div className="anim-in">
                {/* Fixed price: the selected card already shows the price — no separate amount block. */}
                {!(product.type === 'fixed' && !partner) && <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5">{L('Amount to pay', 'Monto a pagar')}</div>}
                {product.type === 'fixed' && !partner ? null : partner ? (<>
                  <div className="grid grid-cols-4 gap-3">
                    <div className={'relative p-4 rounded-xl border ' + (partner ? 'bg-surface-2 border-border-strong' : 'bg-highlight border-qp-red shadow-qp-md')}>
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{partner ? L('Set by partner', 'Fijado por socio') : L('Plan price', 'Precio del plan')}</div>
                      <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{umMoney(amtNum)}</div>
                      {partner && <span className="absolute top-3 right-3 w-3.5 h-3.5 inline-flex text-text-3">{lockIcon}</span>}
                    </div>
                  </div>
                  {partner && <FieldHint className="mt-2">{L('Product and amount were sent by the partner portal and can\'t be changed here.', 'El producto y el monto vienen del portal socio y no se pueden cambiar aquí.')}</FieldHint>}
                </>) : (
                  <div>
                    {/* AT&T / Cricket amount grid: Minimum (default) · Maximum · Other amount — values from the product's min/max. */}
                    <div className="grid grid-cols-4 gap-3">
                      {[{ id: 'min', label: L('Minimum', 'Mínimo'), amt: product.min }, { id: 'max', label: L('Maximum', 'Máximo'), amt: product.max }].map(p => {
                        const on = amountMode === p.id;
                        return (
                          <button key={p.id} type="button" onClick={() => { setAmount(p.amt.toFixed(2)); setAmountMode(p.id); }} aria-pressed={on} className={tile(on)}>
                            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{p.label}</div>
                            <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{umMoney(p.amt)}</div>
                          </button>
                        );
                      })}
                      <label className={'block p-4 rounded-xl border text-left transition-all cursor-text ' + (amountMode === 'custom' ? (amountError ? 'bg-surface border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'bg-highlight border-qp-red shadow-qp-md') : 'bg-surface border-border-soft hover:border-border-strong')}>
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Other amount', 'Otro monto')}</div>
                        <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                          <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
                          <input inputMode="decimal" placeholder="0.00" value={amountMode === 'custom' ? amount : ''} aria-label={L('Other amount', 'Otro monto')} aria-invalid={!!amountError || undefined}
                            onFocus={() => { if (amountMode !== 'custom') { setAmountMode('custom'); setAmount(''); } }}
                            onBlur={() => { if (amountError) setAmount(''); else if (amount) setAmount(amtNum.toFixed(2)); }}
                            onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); if (/^\d*(\.\d{0,2})?$/.test(v)) { setAmount(v); setAmountMode('custom'); } }}
                            className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                        </div>
                      </label>
                    </div>
                    {amountError ? <div className="text-[11.5px] text-qp-red font-semibold mt-1.5">{amountError}</div>
                      : <FieldHint className="mt-2">{`${L('Min amount', 'Monto mínimo')} ${umMoney(product.min)} · ${L('Max amount', 'Monto máximo')} ${umMoney(product.max)}`}</FieldHint>}
                    {product.isFeeVariable && amountOk && (
                      <div className="mt-3 bg-surface-2 border border-border-soft rounded-xl px-4 py-2.5">
                        <SPRow label={L('Fee', 'Cargo')} value={feeState.loading ? L('Calculating fee…', 'Calculando cargo…') : feeState.error ? '—' : umMoney(fee)} />
                      </div>
                    )}
                  </div>
                )}

              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={() => { if (partner) changeNumber(); else setStage('phone'); }}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnGhost onClick={openHistory}><span className="w-4 h-4 inline-flex">{Icon.history}</span><span>{L('Payment History', 'Historial de Pagos')}</span></BtnGhost>
              {sub.products.length === 0
                ? <BtnPrimary onClick={changeNumber}>{L('Start again', 'Empezar de nuevo')}</BtnPrimary>
                : <BtnPrimary disabled={!amountOk || !feeReady} onClick={() => { setAck(false); setStage('review'); }}>{L('Continue', 'Continuar')}</BtnPrimary>}
            </FlowFooter>
          </div>
        )}

        {/* STEP 4 — Review: read-aloud policy first, Due today last (AT&T confirm pattern) */}
        {!denied && step === 4 && sub && product && (
          <div className="anim-in">
            <Disclosure
              headLabel={L('Must read out loud to the customer', 'Debe leerse en voz alta al cliente')}
              body={L('All sales are final. No cancellation or refunds will be accepted after processing payment.', 'Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.')}
              acked={ack} onAck={setAck}
              label={L('Customer agrees and Accept the cancellation policy', 'El cliente acepta y está de acuerdo con la política de cancelación')} />

            <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={product.name} value={umMoney(amtNum)} />
              <SPRow label={L('Fee', 'Cargo')} value={feeState.loading ? L('Calculating fee…', 'Calculando cargo…') : umMoney(fee)} />
              <div className="pt-2.5 mt-1 border-t border-border-soft">
                <SPRow label={L('Due today', 'Total hoy')} value={umMoney(total)} big />
              </div>
            </div>

            <FlowFooter>
              <BtnGhost onClick={() => setStage('pay')}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!canAdd} onClick={add}>{L('Add to cart', 'Agregar al carrito')} · {umMoney(total)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      <GenTwPanel resetLabel={lang === 'es' ? 'Restablecer ajustes' : 'Reset tweaks'} show={showTweaksBtn} title={L('Ultra Mobile demo numbers', 'Números demo Ultra Mobile')} closeLabel={L('Close', 'Cerrar')}>
        <GenTwRow title={L('Demo scenario', 'Escenario demo')} hint={L('Fills both phone fields and runs the lookup — no need to remember numbers.', 'Llena ambos campos y busca — no necesita recordar números.')}>
          <GenTwSelect value={UM_DEMO.some(([n]) => n === phone && n === confirm) ? phone : ''}
            onChange={n => { setScn({ subState: 'normal', backendMsg: 'with', entry: 'walkin' }); if (!n) { changeNumber(); return; } changeNumber(); setTimeout(() => { setPhone(n); setConfirm(n); setActive('confirm'); }, 0); }}
            options={[['', L('— Choose a scenario —', '— Elija un escenario —')], ...UM_DEMO.map(([n, en, es]) => [n, `${L(en, es)} · ${umFmt(n)}`])]} />
        </GenTwRow>
        <GenTwRow title={L('Subscriber state', 'Estado del suscriptor')}>
          <Seg fullWidth options={[{ value: 'normal', label: L('Normal', 'Normal') }, { value: 'suspended', label: L('Suspended', 'Suspendido') }]} value={scn.subState} onChange={v => applyScenario({ ...scn, subState: v })} />
        </GenTwRow>
        <GenTwRow title={L('Variable fee (isFeeVariable)', 'Cargo variable (isFeeVariable)')} hint={L('Product on 333-333-3333.', 'Producto en 333-333-3333.')}>
          <Seg fullWidth options={[{ value: 'success', label: L('Success', 'Éxito') }, { value: 'fail', label: L('Fail', 'Falla') }]} value={umd.feeCalc} onChange={v => setUmd('feeCalc', v)} />
        </GenTwRow>
        <GenTwRow title={L('Access Denied', 'Acceso denegado')}>
          <Seg fullWidth options={[{ value: 'off', label: L('Off', 'No') }, { value: 'on', label: L('On', 'Sí') }]} value={denied ? 'on' : 'off'} onChange={v => setUmd('denied', v === 'on')} />
        </GenTwRow>
        <GenTwRow title={L('Entry flow', 'Flujo de entrada')}>
          <Seg fullWidth options={[{ value: 'walkin', label: L('Walk-in', 'En tienda') }, { value: 'external', label: L('External (TSP)', 'Externo (TSP)') }]} value={scn.entry} onChange={v => applyScenario({ ...scn, entry: v })} />
        </GenTwRow>
        {setLang && (
          <GenTwRow title={L('Language', 'Idioma')}>
            <Seg fullWidth options={[{ value: 'en', label: 'English' }, { value: 'es', label: 'Español' }]} value={lang} onChange={setLang} />
          </GenTwRow>
        )}
      </GenTwPanel>
      {historyOpen && <UMHistoryDrawer phone={phone} rows={phone === '6666666666' || phone === '7777777777' ? [] : UM_HISTORY} L={L} onPrint={printRow} onClose={() => setHistoryOpen(false)} />}
      {busy && <UMLoading title={busy.title} message={busy.message} />}
      {toast && VToast && ReactDOM.createPortal(
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[60] anim-in"><VToast severity={toast.severity} summary={toast.summary} detail={toast.detail} closable onClose={() => setToast(null)} /></div>,
        document.getElementById('stage') || document.body)}
    </div>
  );
}

function UMStatus({ value }) {
  const good = /^(active|paid)$/i.test(value);
  const warn = /^(unpaid|suspended)$/i.test(value);
  const cls = good ? 'bg-qp-sage/10 text-qp-sage' : warn ? 'bg-qp-orange/10 text-qp-orange' : 'bg-qp-red/10 text-qp-red';
  return <span className={'inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-[12px] font-semibold ' + cls}><span className="w-1.5 h-1.5 rounded-full bg-current" />{value}</span>;
}

function UMStatusText({ value }) {
  const good = /^(active|paid)$/i.test(value);
  const warn = /^(unpaid|suspended)$/i.test(value);
  return <span className={'font-semibold ' + (good ? 'text-qp-sage' : warn ? 'text-qp-orange' : 'text-qp-red')}>● {value}</span>;
}

// Same layout/tint as Cricket's CKQAccountCard (and ATT's SPAccountCard).
// Labels exactly as brief §11.1. Empty fields hidden; balance hidden when empty or 0; one layout for with/without balance.
// Phone-step preview — identical to AT&T SPAccountCard (same LineCol markup). Full details incl. renewal live on the Pay step.
function UMMatchedCard({ sub, phone, L }) {
  const hasBal = sub.balance != null && sub.balance !== '' && Number(sub.balance) !== 0;
  const status = sub.userState || sub.status;
  return (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6">
        {hasBal && (
          <div className="pr-6 border-r border-qp-sage/20">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Account Balance', 'Saldo de la Cuenta')}</div>
            <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{umMoney(sub.balance)}</div>
          </div>
        )}
        <LineCol label={L('Phone Number', 'Número de Teléfono')} mono>{umFmt(phone)}</LineCol>
        {sub.plan && <LineCol label={L('Subscriber Plan Name', 'Nombre del plan suscripción')}>{sub.plan}</LineCol>}
        {status && <LineCol label={L('Subscriber Status', 'Estado de su suscripción')}><span className={/^active$/i.test(status) ? 'text-qp-sage font-semibold' : 'text-qp-orange font-semibold'}>● {status}</span></LineCol>}
      </div>
    </div>
  );
}

function UMSubscriberCard({ sub, phone, L, compact }) {
  const [more, setMore] = React.useState(false);
  const notices = sub.notices || [];
  const shown = more ? notices : notices.slice(0, 3);
  const hasBal = sub.balance != null && sub.balance !== '' && Number(sub.balance) !== 0;
  const hasActive = sub.active != null && sub.active !== '';
  const lab = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 leading-tight min-h-[24px] flex items-end';
  const statuses = [
    hasActive && [L('Account Status', 'Estado de la Cuenta'), sub.active === 'true' ? L('Active', 'Activo') : L('Inactive', 'Inactivo')],
    sub.userState && [L('Subscriber Status', 'Estado de su suscripción'), sub.userState],
    sub.paid && [L('Next Month Renewal Status', 'Estado de la renovación del próximo mes'), sub.paid],
  ].filter(Boolean);
  // One row when it fits (real data: phone, plan, 2 statuses). With balance or a 3rd status, statuses move to a 2nd row.
  const oneRow = !hasBal && statuses.length <= 2;
  return (
    <>
    {!compact && (
      <div className="mb-4 flex items-start gap-3 px-4 py-3.5 rounded-xl border bg-surface border-border-soft">
        <span className="w-7 h-7 rounded-full bg-qp-moss text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.info}</span></span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <div className="text-[13px] font-semibold text-text-1 flex-1">{L('Notices', 'Avisos')}</div>
            {notices.length >= 3 && <button type="button" onClick={() => setMore(x => !x)} className="text-[12px] font-semibold text-qp-red hover:underline">{more ? L('Show Less', 'Mostrar menos') : L('Show More', 'Mostrar más')}</button>}
          </div>
          {notices.length === 0 ? <div className="text-[11px] text-text-2 mt-0.5">{L('No Notices', 'Sin Avisos')}</div> : notices.length === 1 ? (
            <div className="text-[11px] text-text-2 mt-0.5">{notices[0]}</div>
          ) : (
            <ul className="m-0 mt-1 pl-4 list-disc space-y-0.5 text-[11px] text-text-2 leading-snug marker:text-text-3">
              {shown.map((n, i) => <li key={i}><span className={!more && notices.length >= 3 && i === shown.length - 1 ? 'block truncate' : ''}>{n}</span></li>)}
            </ul>
          )}
        </div>
      </div>
    )}
    <div className="rounded-xl border" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-start gap-6 p-5">
        {!compact && hasBal && (
          <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
            <div className={lab}>{L('Account Balance', 'Saldo de la Cuenta')}</div>
            <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{umMoney(sub.balance)}</div>
          </div>
        )}
        <div className="flex-shrink-0"><div className={lab}>{L('Phone Number', 'Número de Teléfono')}</div><div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums whitespace-nowrap">{umFmt(phone)}</div></div>
        {sub.plan && <div className={'min-w-0 flex-[1.4_1_170px] ' + (compact ? '' : 'pl-6 border-l border-qp-sage/20')}><div className={lab}>{L('Subscriber Plan Name', 'Nombre del plan suscripción')}</div><div className="text-[13px] font-semibold text-text-1 truncate" title={sub.plan}>{sub.plan}</div></div>}
        {!compact && oneRow && statuses.map(([k, v]) => (
          <div key={k} className="min-w-[110px] flex-[1_1_120px] pl-6 border-l border-qp-sage/20">
            <div className={lab}>{k}</div>
            <div className="text-[13px] font-semibold text-text-1 break-words">{v}</div>
          </div>
        ))}
      </div>
      {!compact && !oneRow && statuses.length > 0 && (
        <div className="grid border-t border-qp-sage/20" style={{ gridTemplateColumns: `repeat(${statuses.length}, minmax(0,1fr))` }}>
          {statuses.map(([k, v], i) => (
            <div key={k} className={'px-5 py-3 min-w-0 ' + (i > 0 ? 'border-l border-qp-sage/20' : '')}>
              <div className={lab}>{k}</div>
              <div className="text-[13px] font-semibold text-text-1 break-words">{v}</div>
            </div>
          ))}
        </div>
      )}
    </div>
    </>
  );
}

function UMHistoryDrawer({ phone, rows, L, onPrint, onClose }) {
  const { VDialog } = window.QpayDesignSystem_d083ea || {};
  const [PER, setPER] = React.useState(5);
  const [page, setPage] = React.useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const safePage = Math.min(page, pages - 1);
  const list = rows.slice(safePage * PER, safePage * PER + PER);
  React.useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const stage = document.getElementById('stage') || document.body;
  const pgBtn = 'h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors';
  const header = 'Payment History';
  const body = (
    <div className="-mx-6 -my-5">
      {rows.length === 0 ? (
        <div className="py-12 grid place-items-center text-center px-6">
          <div><div className="w-12 h-12 mx-auto mb-3 rounded-full bg-surface-2 grid place-items-center text-text-3"><span className="w-6 h-6 inline-flex">{Icon.history}</span></div><div className="text-[13px] font-semibold text-text-2">No data available</div></div>
        </div>
      ) : (
        <table className="w-full text-[12.5px] border-collapse">
          <thead><tr className="text-text-3 text-[9.5px] uppercase tracking-wider font-bold">
            {[L('Date & Time EST', 'Fecha y hora EST'), L('Brand', 'Marca'), L('Product', 'Producto'), L('Total Amount', 'Monto total'), L('QPay Conf. ID', 'ID de conf. QPay'), L('Action', 'Acción')].map((h, i) => (
              <th key={i} scope="col" className={'px-3 py-2.5 whitespace-nowrap bg-surface-2 border-b border-border-soft ' + (i === 0 ? 'pl-6 text-left ' : '') + (i === 3 ? 'text-right ' : i === 5 ? 'text-right pr-6 ' : 'text-left ')}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {list.map(r => (
              <tr key={r.traxHeaderId} className="border-b border-border-soft last:border-b-0 hover:bg-surface-2/60">
                <td className="px-3 pl-6 h-11 whitespace-nowrap text-text-2 tabular-nums">{r.traxDateString}</td>
                <td className="px-3 text-text-1 whitespace-nowrap">{r.brandName}</td>
                <td className="px-3 text-text-1">{r.productName}</td>
                <td className="px-3 text-right font-mono tabular-nums font-semibold text-text-1">{r.total}</td>
                <td className="px-3 font-mono tabular-nums text-text-2">{r.transactionId}</td>
                <td className="px-3 pr-6 text-right">
                  <button onClick={() => onPrint(r)} title={L('Reprint receipt (English)', 'Reimprimir recibo (inglés)')} aria-label="Print receipt" className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-4 h-4 inline-flex">{Icon.print}</span></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
  const footer = rows.length > 0 && (
    <div className="w-full flex items-center justify-between gap-3 text-[11px] text-text-3">
      <span className="flex items-center gap-2">Items per page
        <select value={PER} onChange={e => { setPER(+e.target.value); setPage(0); }} className="h-8 px-2 rounded-lg border border-border-soft bg-surface text-text-1 text-[12px]">{[5, 10, 25].map(n => <option key={n} value={n}>{n}</option>)}</select>
      </span>
      <div className="flex items-center gap-1.5">
        <span className="tabular-nums mr-2">{`${safePage * PER + 1}–${Math.min((safePage + 1) * PER, rows.length)} of ${rows.length}`}</span>
        <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} aria-label="Previous page" className={pgBtn}>{L('Prev', 'Ant.')}</button>
        <span className="px-1 tabular-nums">{safePage + 1}/{pages}</span>
        <button disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} aria-label="Next page" className={pgBtn}>{L('Next', 'Sig.')}</button>
      </div>
    </div>
  );
  if (!VDialog) return null;
  return ReactDOM.createPortal(
    <div className="um-hist-dlg"><style>{'.um-hist-dlg .vdlg{width:820px;max-width:calc(100% - 48px)}.um-hist-dlg .vdlg__footer{padding:12px 24px}'}</style>
      <VDialog visible modal header={header} footer={footer} onClose={onClose}>{body}</VDialog>
    </div>, stage);
}

// Loading overlay = design-system VLoader.
function UMLoading({ message }) {
  const { VLoader } = window.QpayDesignSystem_d083ea || {};
  return VLoader ? <VLoader visible message={message} /> : null;
}

Object.assign(window, { UltraPay });
