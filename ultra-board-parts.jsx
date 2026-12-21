// Ultra Mobile design board — parts. Behaviour/labels from UltraMobile-Design-Brief §4–§11.1; visual style = QPAY.
const UB_T = {
  en: { lookupTitle: 'Subscriber Lookup', confTitle: 'Purchase Confirmation', enterNum: 'Enter Wireless Number', submit: 'Submit', clear: 'Clear',
    errReq: 'Wireless Number is required', errValid: 'Wireless Number must be valid',
    subDetails: 'Subscriber Details', phone: 'Phone Number', balance: 'Account Balance', acctStatus: 'Account Status', planName: 'Subscriber Plan Name',
    subStatus: 'Subscriber Status', renewal: 'Next Month Renewal Status', notices: 'Notices', noNotices: 'No Notices', more: 'Show More', less: 'Show Less', active: 'Active', inactive: 'Inactive',
    prodSel: 'Product Selection', selProd: 'Select Product', enterAmt: 'Enter Amount', minAmt: 'Min amount', maxAmt: 'Max amount', noData: 'No data available',
    amtErr: (a, b) => `Value must be between ${a} and ${b}.`,
    mustRead: 'Must read out loud to the customer', policy: 'All sales are final. No cancellation or refunds will be accepted after processing payment.', agree: 'Customer agrees and Accept the cancellation policy',
    showHist: 'Show Payment History', hideHist: 'Hide Payment History', cancel: 'Cancel Order',
    hist: 'Payment History', hCols: ['Date & Time EST', 'Brand', 'Product', 'Total Amount', 'RTPay Conf. ID', 'Action'], perPage: 'Items per page',
    pd: 'Purchase Details', noItems: 'No Items in Cart', selected: 'Selected Product', payment: 'Payment', fee: 'Fee', total: 'Total Payment', planCost: 'Plan Cost',
    method: 'Payment Method', methods: ['Cash', 'Debit Card', 'Credit'], terminal: 'Terminal', received: 'Amount Received', change: 'Change due', makePay: 'Make Payment', submitOrder: 'Submit order',
    errRecReq: 'Amount Received is required', errRecMin: (t) => `Amount must be at least ${t}`, errRecMax: 'Amount Received cannot exceed $2000',
    carrierConf: 'Carrier Confirmation', rt2: 'Rt2 Confirmation', payAmt: 'Payment Amount', newPay: 'New Payment', printEs: 'Print Receipt in Spanish', printEn: 'Print Receipt in English' },
  es: { lookupTitle: 'Búsqueda de suscriptores', confTitle: 'Confirmación de Compra', enterNum: 'Ingrese Número Inalámbrico', submit: 'Enviar', clear: 'Borrar',
    errReq: 'El número inalámbrico es obligatorio', errValid: 'El número inalámbrico debe ser válido',
    subDetails: 'Datos del suscriptor', phone: 'Número de Teléfono', balance: 'Saldo de la Cuenta', acctStatus: 'Estado de la Cuenta', planName: 'Nombre del plan suscripción',
    subStatus: 'Estado de su suscripción', renewal: 'Estado de la renovación del próximo mes', notices: 'Avisos', noNotices: 'Sin Avisos', more: 'Mostrar más', less: 'Mostrar menos', active: 'Activo', inactive: 'Inactivo',
    prodSel: 'Selección de Producto', selProd: 'Seleccionar Producto', enterAmt: 'Ingrese el Monto', minAmt: 'Monto mínimo', maxAmt: 'Monto máximo', noData: 'No data available',
    amtErr: (a, b) => `El valor debe estar entre ${a} y ${b}.`,
    mustRead: 'Debe leerse en voz alta al cliente', policy: 'Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.', agree: 'El cliente acepta la política de cancelación',
    showHist: 'Mostrar Historial de Pagos', hideHist: 'Ocultar Historial de Pagos', cancel: 'Cancelar Pedido',
    hist: 'Payment History', hCols: ['Fecha y hora EST', 'Marca', 'Producto', 'Monto Total', 'ID de conf. RTPay', 'Acción'], perPage: 'Items per page',
    pd: 'Detalles de la Compra', noItems: 'No hay artículos en el carrito', selected: 'Producto seleccionado', payment: 'Pago', fee: 'Cargo', total: 'Pago Total', planCost: 'Costo del Plan',
    method: 'Método de Pago', methods: ['Efectivo', 'Tarjeta de Débito', 'Crédito'], terminal: 'Terminal', received: 'Monto Recibido', change: 'Cambio', makePay: 'Realizar Pago', submitOrder: 'Enviar pedido',
    errRecReq: 'El monto recibido es obligatorio', errRecMin: (t) => `El monto debe ser al menos ${t}`, errRecMax: 'El monto recibido no puede exceder $2000',
    carrierConf: 'Confirmación del Operador', rt2: 'Confirmación Rt2', payAmt: 'Monto del Pago', newPay: 'Nuevo Pago', printEs: 'Imprimir Recibo en Español', printEn: 'Imprimir Recibo en Inglés' },
};
const ubM = (n) => '$' + Number(n).toFixed(2);
const ubLbl = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3';
const UB_PRODUCT = { name: 'Ultra Wallet $2.50-$100', fixed: false, min: 2.5, max: 100, fee: 1 };
const UB_SUB_REAL = { phone: '(657) 342-9615', plan: 'Ultra 1 Month 12GB', userState: 'Active', paid: 'Paid',
  notices: ['If the customer chooses to apply the wallet balance to their renewal payment, the payment would need to be processed via the Ultra Retailer Portal'] };
const UB_HIST = [
  ['10/07/2026 2:15 PM', 'Ultra Wallet $2.50-$100', 21.00, '123456789'], ['09/22/2026 11:42 AM', 'Ultra Wallet $2.50-$100', 11.00, '123401877'],
  ['09/07/2026 6:03 PM', 'Ultra Wallet $2.50-$100', 26.00, '122987310'], ['08/21/2026 9:30 AM', 'Ultra Wallet $2.50-$100', 16.00, '122650042'],
  ['08/07/2026 4:51 PM', 'Ultra Wallet $2.50-$100', 3.50, '122311905'],
];
const UbI = ({ i, s = 4 }) => <span className={`w-${s} h-${s} inline-flex flex-shrink-0`}>{Icon[i]}</span>;
const UB_LOCK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>;

function UbCard({ children, className = '', accent }) {
  return <div className={'bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden ' + className} style={accent ? { borderTop: `3px solid ${accent}` } : null}>{children}</div>;
}
function UbHeaderCard({ title }) {
  return (
    <UbCard className="px-5 py-3.5 flex items-center gap-4">
      <img src="assets/ultra-mobile-logo.png" alt="Ultra Mobile" className="h-11 w-auto" />
      <span className="w-px h-8 bg-border-soft" />
      <h1 className="text-[20px] font-bold tracking-tight-2 text-text-1 m-0">{title}</h1>
    </UbCard>
  );
}
function UbField({ label, children, error, locked, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-[12px] font-semibold text-text-2 mb-1.5">{label}</label>
      <div className={'flex items-center h-11 rounded-xl border px-3.5 gap-2 ' + (locked ? 'bg-surface-2 border-border-soft text-text-2' : error ? 'bg-surface border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'bg-surface border-border-strong')}>
        {children}
        {locked && <span className="w-4 h-4 inline-flex text-text-3 ml-auto">{UB_LOCK}</span>}
      </div>
      {error && <div className="text-[11.5px] text-qp-red font-semibold mt-1">{error}</div>}
    </div>
  );
}
function UbLookupCard({ t, value = '', error, canSubmit }) {
  return (
    <UbCard className="p-5">
      <div className="flex items-end gap-3 flex-wrap">
        <UbField label={t.enterNum} error={error} className="flex-1 min-w-[220px]">
          <span className={'text-[16px] font-mono tabular-nums ' + (value ? 'text-text-1 font-semibold' : 'text-text-3')}>{value || '(___) ___-____'}</span>
        </UbField>
        <div className={'flex gap-2 ' + (error ? 'mb-[22px]' : '')}>
          <BtnGhost>{t.clear}</BtnGhost>
          <BtnPrimary disabled={!canSubmit}><UbI i="search" />{t.submit}</BtnPrimary>
        </div>
      </div>
    </UbCard>
  );
}
function UbPanel({ title, children, open = true }) {
  return (
    <UbCard>
      <div className="flex items-center gap-3 px-5 h-12 border-b border-border-soft">
        <h2 className="text-[14px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{title}</h2>
        <span className={'w-4 h-4 inline-flex text-text-3 ' + (open ? 'rotate-180' : '')}>{Icon.chevronDown}</span>
      </div>
      {open && <div className="p-5">{children}</div>}
    </UbCard>
  );
}
function UbKV({ label, children, mono }) {
  return (
    <div className="min-w-0">
      <div className={ubLbl + ' mb-1'}>{label}</div>
      <div className={'text-[13.5px] font-semibold text-text-1 truncate ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}
// One layout for both versions: optional balance tile sits on the left only when present; fields reflow.
function UbSubscriberDetails({ t, sub, notMore }) {
  const [more, setMore] = React.useState(false);
  const hasBal = sub.balance != null && sub.balance !== '' && Number(sub.balance) !== 0;
  const fields = [
    [t.phone, sub.phone, true],
    sub.active != null && sub.active !== '' && [t.acctStatus, sub.active === 'true' ? t.active : t.inactive],
    sub.plan && [t.planName, <span title={sub.plan}>{sub.plan}</span>],
    sub.userState && [t.subStatus, sub.userState],
    sub.paid && [t.renewal, sub.paid],
  ].filter(Boolean);
  const n = sub.notices || [];
  const shown = more ? n : n.slice(0, 3);
  return (
    <UbPanel title={t.subDetails}>
      <div className="flex items-stretch gap-5">
        {hasBal && (
          <div className="rounded-xl bg-surface-2 border border-border-soft px-4 py-3 flex flex-col justify-center flex-shrink-0">
            <div className={ubLbl + ' mb-1'}>{t.balance}</div>
            <div className="text-[26px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{ubM(sub.balance)}</div>
          </div>
        )}
        <div className="flex-1 min-w-0 grid gap-x-6 gap-y-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          {fields.map(([k, v, mono]) => <UbKV key={k} label={k} mono={mono}>{v}</UbKV>)}
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-border-soft">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-3.5 h-3.5 inline-flex text-text-3">{Icon.info}</span>
          <span className={ubLbl + ' flex-1'}>{t.notices}</span>
          {n.length >= 3 && !notMore && <button type="button" onClick={() => setMore(m => !m)} className="text-[12px] font-semibold text-qp-red hover:underline">{more ? t.less : t.more}</button>}
        </div>
        {n.length === 0 ? <div className="text-[13px] text-text-2">{t.noNotices}</div> : (
          <ul className="m-0 pl-4 list-disc space-y-1 text-[13px] text-text-1 leading-snug marker:text-text-3">
            {shown.map((x, i) => <li key={i}><span className={!more && n.length >= 3 && i === shown.length - 1 ? 'block truncate' : ''}>{x}</span></li>)}
          </ul>
        )}
      </div>
    </UbPanel>
  );
}
function UbProductSelection({ t, product, amount, error, locked, openList, empty }) {
  return (
    <UbPanel title={t.prodSel}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 items-start">
        <div className="relative">
          <UbField label={t.selProd} locked={locked}>
            <span className={'text-[13.5px] flex-1 truncate ' + (product ? 'text-text-1 font-semibold' : 'text-text-3')}>{product ? product.name : t.selProd}</span>
            {!locked && <span className="w-4 h-4 inline-flex text-text-3">{Icon.chevronDown}</span>}
          </UbField>
          {openList && (
            <div className="absolute left-0 right-0 top-full mt-1 z-10 bg-surface border border-border-soft rounded-xl shadow-qp-lg py-1.5">
              {empty ? <div className="px-3.5 py-2.5 text-[13px] text-text-3">{t.noData}</div>
                : <div className="px-3.5 py-2.5 text-[13px] text-text-1 bg-highlight">{UB_PRODUCT.name}</div>}
            </div>
          )}
        </div>
        {product && (
          <div>
            <UbField label={t.enterAmt} locked={locked || product.fixed} error={error}>
              <span className="text-[15px] font-bold font-mono text-text-3">$</span>
              <span className={'text-[15px] font-bold font-mono tabular-nums ' + (amount === '' ? 'text-text-3' : 'text-text-1')}>{amount === '' ? '' : amount}</span>
            </UbField>
            {!product.fixed && !error && (
              <div className="flex justify-between text-[11.5px] text-text-3 mt-1.5">
                <span>{t.minAmt} {ubM(product.min)}</span><span>{t.maxAmt} {ubM(product.max)}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </UbPanel>
  );
}
function UbPolicy({ t, acked }) {
  return <Disclosure headLabel={t.mustRead} body={t.policy} acked={!!acked} onAck={() => {}} label={t.agree} />;
}
function UbHistory({ t }) {
  return (
    <UbCard>
      <div className="px-5 h-12 flex items-center border-b border-border-soft"><h2 className="text-[14px] font-bold tracking-tight-2 text-text-1 m-0">{t.hist}</h2></div>
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px] border-collapse">
          <thead><tr className="text-text-3 text-[9.5px] uppercase tracking-wider font-bold bg-surface-2">
            {t.hCols.map((h, i) => <th key={h} className={'px-3 py-2.5 whitespace-nowrap border-b border-border-soft ' + (i === 0 ? 'pl-5 ' : '') + (i === 3 ? 'text-right' : i === 5 ? 'text-right pr-5' : 'text-left')}>{h}</th>)}
          </tr></thead>
          <tbody>
            {UB_HIST.map(r => (
              <tr key={r[3]} className="border-b border-border-soft last:border-b-0">
                <td className="px-3 pl-5 h-11 whitespace-nowrap text-text-2 tabular-nums">{r[0]}</td>
                <td className="px-3 whitespace-nowrap text-text-1">Ultra Mobile</td>
                <td className="px-3 text-text-1">{r[1]}</td>
                <td className="px-3 text-right font-mono tabular-nums font-semibold text-text-1">{ubM(r[2])}</td>
                <td className="px-3 font-mono tabular-nums text-text-2">{r[3]}</td>
                <td className="px-3 pr-5 text-right"><span className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-2"><UbI i="print" /></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-3 border-t border-border-soft flex items-center justify-end gap-4 text-[11.5px] text-text-3">
        <span>{t.perPage}</span>
        <span className="h-8 px-2.5 rounded-lg border border-border-soft bg-surface text-text-1 inline-flex items-center gap-1.5">5<span className="w-3 h-3 inline-flex">{Icon.chevronDown}</span></span>
        <span className="tabular-nums">1–5 of 14</span>
        <span className="flex gap-1"><span className="w-8 h-8 grid place-items-center rounded-lg border border-border-soft opacity-40"><span className="w-3.5 h-3.5 inline-flex">{Icon.back}</span></span><span className="w-8 h-8 grid place-items-center rounded-lg border border-border-soft"><span className="w-3.5 h-3.5 inline-flex rotate-180">{Icon.back}</span></span></span>
      </div>
    </UbCard>
  );
}
function UbBottomActions({ t, found, histOpen }) {
  return (
    <div className="flex justify-end gap-2.5 flex-wrap">
      {found && <BtnGhost><UbI i="history" />{histOpen ? t.hideHist : t.showHist}</BtnGhost>}
      <button type="button" className="h-11 px-5 rounded-xl bg-qp-red text-white text-[13px] font-bold shadow-qp-btn">{t.cancel}</button>
    </div>
  );
}
function UbRow({ k, v, big }) {
  return (
    <div className={'flex justify-between items-baseline gap-3 ' + (big ? 'text-[15px] font-bold text-text-1' : 'text-[12.5px] text-text-2')}>
      <span className={big ? 'uppercase tracking-[0.04em] text-[12px]' : ''}>{k}</span>
      <span className={'font-mono tabular-nums text-right ' + (big ? 'text-[20px] font-extrabold' : 'text-text-1')}>{v}</span>
    </div>
  );
}
function UbSelect({ label, value, placeholder, open, options }) {
  return (
    <div className="relative">
      <UbField label={label}>
        <span className={'text-[13.5px] flex-1 ' + (value ? 'text-text-1 font-semibold' : 'text-text-3')}>{value || placeholder}</span>
        <span className="w-4 h-4 inline-flex text-text-3">{Icon.chevronDown}</span>
      </UbField>
      {open && <div className="absolute left-0 right-0 top-full mt-1 z-10 bg-surface border border-border-soft rounded-xl shadow-qp-lg py-1.5">{options.map(o => <div key={o} className={'px-3.5 py-2 text-[13px] ' + (o === value ? 'bg-highlight text-text-1 font-semibold' : 'text-text-1')}>{o}</div>)}</div>}
    </div>
  );
}
const UB_GREEN = '#529452';
// state: empty | summary | cash | card | none | invoice
function UbPurchaseDetails({ t, state = 'empty', amount = 20, received = 25, method, methodsOpen, cashOnly, recError }) {
  const total = amount + UB_PRODUCT.fee;
  const showCheckout = ['cash', 'card', 'none'].includes(state);
  const enabled = (state === 'cash' && received >= total && !recError) || state === 'card' || state === 'invoice';
  return (
    <UbCard accent={UB_GREEN}>
      <div className="px-5 h-12 flex items-center border-b border-border-soft"><h2 className={ubLbl + ' !text-[11px] !text-text-1'}>{t.pd}</h2></div>
      {state === 'empty' ? (
        <div className="px-5 py-10 text-center"><div className="w-10 h-10 mx-auto mb-2.5 rounded-full bg-surface-2 grid place-items-center text-text-3"><UbI i="cart" s={5} /></div><div className="text-[13px] font-semibold text-text-2">{t.noItems}</div></div>
      ) : (
        <div className="p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex justify-between gap-3 text-[12.5px] text-text-2"><span className="flex-shrink-0">{t.selected}</span><span className="text-text-1 font-semibold text-right">{UB_PRODUCT.name}</span></div>
            <UbRow k={t.payment} v={ubM(amount)} />
            <UbRow k={t.fee} v={ubM(UB_PRODUCT.fee)} />
            <div className="pt-3 mt-1 border-t border-border-soft"><UbRow k={t.total} v={ubM(total)} big /></div>
          </div>
          {showCheckout && (
            <div className="pt-4 border-t border-border-soft flex flex-col gap-3.5">
              <UbSelect label={t.method} value={state === 'none' ? '' : method} placeholder={t.method} open={methodsOpen} options={cashOnly ? [t.methods[0]] : t.methods} />
              {state === 'card' && <UbSelect label={t.terminal} value="Front Counter" />}
              <div className="flex items-end gap-4">
                <UbField label={t.received} locked={state !== 'cash'} error={recError} className="flex-1 min-w-0">
                  <span className="text-[15px] font-bold font-mono text-text-3">$</span>
                  <span className="text-[15px] font-bold font-mono tabular-nums text-text-1">{state === 'none' ? '0' : state === 'card' ? total.toFixed(2) : received === '' ? '' : Number(received).toFixed(2)}</span>
                </UbField>
                {state === 'cash' && !recError && (
                  <div className="text-right pb-0.5">
                    <div className={ubLbl}>{t.change}</div>
                    <div className="text-[24px] font-extrabold tracking-tight-3 font-mono tabular-nums leading-tight" style={{ color: UB_GREEN }}>{ubM(Math.max(0, received - total))}</div>
                  </div>
                )}
              </div>
            </div>
          )}
          {state === 'invoice'
            ? <button type="button" className="h-12 rounded-xl bg-qp-red text-white text-[14px] font-bold shadow-qp-btn">{t.submitOrder}</button>
            : <button type="button" disabled={!enabled} className="h-12 rounded-xl text-[14px] font-bold inline-flex items-center justify-center gap-2 disabled:bg-surface-2 disabled:text-text-3 disabled:border disabled:border-border-soft text-white" style={enabled ? { background: UB_GREEN, boxShadow: '0 6px 14px -6px rgba(82,148,82,.6)' } : null}>
                <span className="text-[16px] font-extrabold">$</span>{t.makePay}</button>}
        </div>
      )}
    </UbCard>
  );
}
function UbPurchaseDetailsRO({ t, cost = 20, fee = 1, received = 25 }) {
  const total = cost + fee;
  return (
    <UbCard accent={UB_GREEN}>
      <div className="px-5 h-12 flex items-center border-b border-border-soft"><h2 className={ubLbl + ' !text-[11px] !text-text-1'}>{t.pd}</h2></div>
      <div className="p-5 flex flex-col gap-2">
        <div className="flex justify-between gap-3 text-[12.5px] text-text-2"><span className="flex-shrink-0">{t.selected}</span><span className="text-text-1 font-semibold text-right">{UB_PRODUCT.name}</span></div>
        <UbRow k={t.planCost} v={ubM(cost)} />
        {fee > 0 && <UbRow k={t.fee} v={ubM(fee)} />}
        <div className="pt-3 mt-1 border-t border-border-soft"><UbRow k={t.total} v={ubM(total)} big /></div>
        <UbRow k={t.received} v={ubM(received)} />
        <div className="mt-2 rounded-xl px-4 py-3 flex items-baseline justify-between" style={{ background: 'rgba(82,148,82,0.10)' }}>
          <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-text-1">{t.change}</span>
          <span className="text-[26px] font-extrabold font-mono tabular-nums" style={{ color: UB_GREEN }}>{ubM(received - total)}</span>
        </div>
      </div>
    </UbCard>
  );
}
function UbBanner() {
  return <div className="rounded-xl border border-dashed border-border-strong bg-surface-2 h-20 grid place-items-center text-[11px] font-semibold text-text-3">SPIFD banner (existing)</div>;
}
function UbToast({ kind, text }) {
  const c = kind === 'success' ? ['#E8F3E8', UB_GREEN, 'check'] : kind === 'warning' ? ['#FEF3DE', '#B7791F', 'warning'] : ['#FBE9E8', '#B9231D', 'warning'];
  return (
    <div className="flex items-start gap-3 rounded-xl border px-4 py-3 shadow-qp-md max-w-[420px] bg-surface" style={{ borderColor: c[1] + '55', background: c[0] }}>
      <span className="w-5 h-5 rounded-full grid place-items-center text-white flex-shrink-0" style={{ background: c[1] }}><span className="w-3 h-3 inline-flex">{Icon[c[2]]}</span></span>
      <div className="text-[13px] font-semibold text-text-1 leading-snug flex-1">{text}</div>
      <span className="w-4 h-4 inline-flex text-text-3">{Icon.close}</span>
    </div>
  );
}
function UbLoading({ title = 'Loading', msg }) {
  return (
    <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-lg px-7 py-6 flex items-center gap-4">
      <span className="w-8 h-8 rounded-full border-[3px] border-qp-red/20 border-t-qp-red flex-shrink-0" />
      <div><div className="text-[14px] font-bold text-text-1">{title}</div><div className="text-[12.5px] text-text-2 mt-0.5">{msg}</div></div>
    </div>
  );
}
function UbPortalHeader() {
  return <div className="h-12 bg-[#17245B] text-white/70 text-[11px] font-semibold flex items-center px-5">Existing portal header — not redesigned</div>;
}
// Page layout: w ≥ 1200 → 70/30; 700–1199 → 2/3 + 1/3; narrow → stacked (Purchase Details placed right after Policy).
function UbPage({ w, main, side, tail, overlay }) {
  const narrow = w < 700;
  return (
    <div className="relative bg-bg" style={{ width: w }}>
      <UbPortalHeader />
      <div className={narrow ? 'p-3 flex flex-col gap-3' : 'p-6 grid gap-5 items-start'} style={narrow ? null : { gridTemplateColumns: w >= 1200 ? '7fr 3fr' : '2fr 1fr' }}>
        {narrow ? <>{main}{side}{tail}</> : <>
          <div className="flex flex-col gap-4 min-w-0">{main}{tail}</div>
          <div className="flex flex-col gap-4 min-w-0 sticky top-6">{side}</div>
        </>}
      </div>
      {overlay}
    </div>
  );
}
Object.assign(window, { UB_T, ubM, ubLbl, UB_PRODUCT, UB_SUB_REAL, UB_LOCK, UbI, UbCard, UbHeaderCard, UbField, UbLookupCard, UbPanel, UbKV, UbSubscriberDetails, UbProductSelection, UbPolicy, UbHistory, UbBottomActions, UbRow, UbSelect, UbPurchaseDetails, UbPurchaseDetailsRO, UbBanner, UbToast, UbLoading, UbPage, UB_GREEN });
