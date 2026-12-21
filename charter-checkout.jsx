// Spectrum (Charter) checkout — runs inside the shared PayDrawer after payment is approved.
// Each Charter line posts meta.charter.request to order/payment with the payment
// type mapped from the PayDrawer method (legacy: Cash 0 · Debit 5 · Credit 15).

const chrIsLine = (it) => !!(it.meta && it.meta.charter) && !it.info && typeof it.price === 'number';
const chrRand = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
// PayDrawer method → legacy PaymentType / Provider / ManualPayment.
function chrPaymentFields(method, cardType, term) {
  if (method === 'cash') return { PaymentType: 0, Provider: 0, ManualPayment: true };
  const debit = Number(cardType) === 5;
  return { PaymentType: debit ? 5 : 15, Provider: method === 'clover' ? 2 : 1, ManualPayment: false,
    TerminalId: term ? term.device : '', MerchantId: term ? term.mid : '', Message: 'SPIF`D PAYMENT' };
}
// Demo of POST order/payment.
function chrSubmitDemo() {
  const mode = chrRead().payment;
  if (mode === 'errDetail') return { ok: false, detail: 'Payment declined by Spectrum' };
  if (mode === 'errNone') return { ok: false, detail: '' };
  if (mode === 'timeout') return { ok: false, unknown: true };
  return { ok: true, data: { confirmationId: 'QPAYPC' + chrRand(8), remoteTransactionId: mode === 'noCarrier' ? '' : 'SPX-' + chrRand(9), traxHeaderId: chrRand(7), traxProductAction: chrRand(7) } };
}
// Demo of POST order/receipt (plain text, \r\n lines).
function chrReceiptDemo(lang, it, st, received, change) {
  if (chrRead().receipt === 'error') return { ok: false, detail: 'Receipt service unavailable' };
  const c = it.meta.charter, d = st.data || {};
  const es = lang === 'es', T = (en, sp) => (es ? sp : en), m = chrMoney;
  const text = [
    T('Spectrum Receipt', 'Recibo de Spectrum'), new Date().toLocaleString(es ? 'es-US' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }), '-',
    `${T('Account', 'Cuenta')}: ************${c.account.slice(-4)}`,
    `${T('Product', 'Producto')}: ${c.product.name}`,
    `${T('Rt2 Confirmation', 'Confirmación Rt2')}: ${d.confirmationId}`,
    d.remoteTransactionId ? `${T('Carrier Confirmation', 'Confirmación del operador')}: ${d.remoteTransactionId}` : '',
    '-', `${T('Payment', 'Pago')}: ${m(c.amount)}`, c.fee ? `${T('Fee', 'Cargo')}: ${m(c.fee)}` : '',
    `${T('Total', 'Total')}: ${m(it.price)}`, `${T('Amount received', 'Monto recibido')}: ${m(received)}`, `${T('Change', 'Cambio')}: ${m(change)}`,
    '-', T('Payment is final – it cannot be cancelled or reversed.', 'El pago es definitivo: no se puede cancelar ni revertir.'),
  ].filter(Boolean).join('\r\n');
  return { ok: true, text };
}

function CharterCheckoutLine({ lang, it, st, onRetry, onPrint, onNewPayment, onCheckStatus }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const c = it.meta.charter, d = st.data || {};
  const head = (chip) => (
    <div className="flex items-start gap-3 px-4 py-3 border-b border-border-soft">
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Spectrum · {L('Service Payment', 'Pago de servicio')}</div>
        <div className="text-[13px] font-semibold text-text-1 break-words">{c.product.name}</div>
      </div>
      {chip}
    </div>
  );
  const chip = (tone, text) => (
    <span className={'inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-[11px] font-semibold flex-shrink-0 ' + (tone === 'ok' ? 'bg-qp-sage/10 text-qp-sage' : tone === 'wait' ? 'bg-qp-orange/10 text-qp-orange' : 'bg-qp-red/10 text-qp-red')}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />{text}
    </span>
  );
  const redBox = (title, body) => (
    <div className="flex items-start gap-2.5 rounded-lg border p-3" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
      <span className="w-4 h-4 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
      <div className="min-w-0 text-[12px] text-text-1"><div className="font-semibold">{title}</div><div className="text-text-2 mt-0.5">{body}</div></div>
    </div>
  );

  if (st.status === 'submitting') {
    return (
      <div className="rounded-xl border border-border-soft bg-surface overflow-hidden">
        {head(chip('wait', L('Submitting', 'Enviando')))}
        <div className="px-4 py-3.5 flex items-center gap-3 text-[12.5px] text-text-2" role="status">
          <span className="w-4 h-4 rounded-full border-2 border-qp-red/20 border-t-qp-red animate-spin flex-shrink-0" />
          {L('Submitting to Spectrum…', 'Enviando a Spectrum…')}
        </div>
      </div>
    );
  }
  if (st.status === 'unknown') {
    return (
      <div className="rounded-xl border border-qp-orange/30 bg-surface overflow-hidden">
        {head(chip('wait', L('Unknown', 'Desconocido')))}
        <div className="px-4 py-3.5">
          <div className="flex items-start gap-2.5 rounded-lg border p-3" style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
            <span className="w-4 h-4 inline-flex text-qp-orange flex-shrink-0 mt-px">{Icon.warning}</span>
            <div className="text-[12px] text-text-1 font-semibold">{L('We could not confirm this payment. Check Transactions before retrying.', 'No pudimos confirmar este pago. Revise Transacciones antes de reintentar.')}</div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <BtnGhost onClick={onCheckStatus} className="!h-9 !px-4 !border !border-border-soft">{L('Check status', 'Ver estado')}</BtnGhost>
            <BtnGhost onClick={onRetry} className="!h-9 !px-4 !border !border-border-soft">{L('Retry', 'Reintentar')}</BtnGhost>
          </div>
        </div>
      </div>
    );
  }
  if (st.status === 'error') {
    return (
      <div className="rounded-xl border border-qp-red/30 bg-surface overflow-hidden">
        {head(chip('bad', L('Not completed', 'No completado')))}
        <div className="px-4 py-3.5">
          {redBox(L('We are having a problem', 'Tenemos un problema') + (st.detail ? ': ' + st.detail : '.'), L('Not completed — retry or refund.', 'No completado — reintente o reembolse.'))}
          <div className="mt-3 flex justify-end"><BtnPrimary onClick={onRetry} className="!h-9 !px-4">{L('Retry', 'Reintentar')}</BtnPrimary></div>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-qp-sage/30 bg-surface overflow-hidden">
      {head(chip('ok', L('Completed', 'Completado')))}
      <div className="px-4 py-3">
        <GenKVRow k={L('Rt2 Confirmation', 'Confirmación Rt2')} v={d.confirmationId} mono />
        {d.remoteTransactionId && <GenKVRow k={L('Carrier Confirmation', 'Confirmación del operador')} v={d.remoteTransactionId} mono />}
        <GenKVRow k={L('Product', 'Producto')} v={c.product.name} />
        <GenKVRow k={L('Account', 'Cuenta')} v={'••••' + c.account.slice(-4)} mono />
        <GenKVRow k={L('Payment', 'Pago')} v={chrMoney(c.amount)} mono />
        {c.fee > 0 && <GenKVRow k={L('Fee', 'Cargo')} v={chrMoney(c.fee)} mono />}
        <div className="mt-1.5 pt-1.5 border-t border-border-soft"><GenKVRow k={L('Total', 'Total')} v={chrMoney(it.price)} mono /></div>
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <BtnGhost onClick={() => onPrint('en')} className="!h-9 !px-3 !text-[12px]"><span className="w-4 h-4 inline-flex">{Icon.print}</span>{L('Print English receipt', 'Imprimir recibo en inglés')}</BtnGhost>
          <BtnGhost onClick={() => onPrint('es')} className="!h-9 !px-3 !text-[12px]"><span className="w-4 h-4 inline-flex">{Icon.print}</span>{L('Print Spanish receipt', 'Imprimir recibo en español')}</BtnGhost>
          <div className="flex-1" />
          <BtnPrimary onClick={onNewPayment} className="!h-9 !px-4">{L('New payment', 'Nuevo pago')}</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { chrIsLine, chrPaymentFields, chrSubmitDemo, chrReceiptDemo, CharterCheckoutLine });
