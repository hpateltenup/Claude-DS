// Ultra Mobile checkout — runs inside the shared PayDrawer (same pattern as GenMobile).
// After the cart payment is approved, each Ultra line posts meta.ultra.request to
// POST order/payment with paymentType / amountReceived / changeDue (+ card terminal fields).
// Receipts come from the API: POST order/receipt { languageCode: 'en'|'es' } returns the text;
// the demo below stands in for that response — no Ultra receipt layout is designed here.

const UM_DEMO_KEY = 'ultra-demo';
const UM_DEMO_DEFAULTS = { clover: true, submit: 'success', receipt: 'success', feeCalc: 'success', denied: false };
const umDemoRead = () => { try { return { ...UM_DEMO_DEFAULTS, ...JSON.parse(localStorage.getItem(UM_DEMO_KEY) || '{}') }; } catch { return { ...UM_DEMO_DEFAULTS }; } };
function useUmDemo() {
  const [d, setD] = React.useState(umDemoRead);
  React.useEffect(() => { const f = () => setD(umDemoRead()); window.addEventListener('um-demo', f); return () => window.removeEventListener('um-demo', f); }, []);
  const set = (k, v) => { localStorage.setItem(UM_DEMO_KEY, JSON.stringify({ ...umDemoRead(), [k]: v })); window.dispatchEvent(new Event('um-demo')); };
  return [d, set];
}
// Legacy Ultra payment-type codes.
const UM_PAY_CASH = 0;
const UM_CARD_TYPES = [{ code: 5, en: 'Debit Card', es: 'Tarjeta de Débito' }, { code: 15, en: 'Credit', es: 'Crédito' }];
const umIsLine = (it) => !!(it.meta && it.meta.ultra) && !it.info && typeof it.price === 'number';
const umRand = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const umGuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
// Card payments add the terminal fields; cash sends none.
function umPaymentFields(method, cardType, term) {
  if (method === 'cash') return { paymentType: UM_PAY_CASH };
  return { paymentType: Number(cardType), terminalId: term ? term.device : '', merchantId: term ? term.mid : '', provider: 'CloverRestPay', message: 'SPIF`D PAYMENT' };
}
// Demo of POST order/payment.
function umSubmitDemo() {
  if (umDemoRead().submit === 'fail') return { ok: false, detail: 'Subscriber state is currently updating. Please wait for the update to complete and try again.' };
  return { ok: true, data: { remoteTransactionId: umGuid(), confirmationId: 'QPAYPC' + umRand(5) } };
}
// Demo stand-in for POST order/receipt (en|es) and GET order/receipt-copy/{traxHeaderId}/en — text comes from the API.
function umReceiptDemo(lang, { phone, product, payment, fee, total, carrierConf, qpayConf, date }) {
  if (umDemoRead().receipt === 'fail') return { ok: false, detail: 'Receipt service unavailable' };
  const es = lang === 'es', T = (en, sp) => (es ? sp : en), m = (n) => '$' + Number(n).toFixed(2);
  return { ok: true, lines: [
    T('Ultra Mobile Receipt', 'Recibo de Ultra Mobile'), date, '-',
    `${T('Phone', 'Teléfono')}: ${phone}`, product,
    carrierConf ? `${T('Carrier Confirmation', 'Confirmación del operador')}: ${carrierConf}` : '',
    `${T('QPay Confirmation', 'Confirmación QPay')}: ${qpayConf}`, '-',
    payment != null ? `${T('Payment', 'Pago')}: ${m(payment)}` : '', fee != null ? `${T('Regulatory Fee', 'Cargo regulatorio')}: ${m(fee)}` : '',
    `${T('Total', 'Total')}: ${typeof total === 'number' ? m(total) : total}`,
  ].filter(Boolean) };
}

function UltraCheckoutLine({ lang, it, st, onRetry, onPrint }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const u = it.meta.ultra, d = st.data || {};
  const chip = (tone, text) => (
    <span className={'inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-[11px] font-semibold flex-shrink-0 ' + (tone === 'ok' ? 'bg-qp-sage/10 text-qp-sage' : tone === 'wait' ? 'bg-qp-orange/10 text-qp-orange' : 'bg-qp-red/10 text-qp-red')}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />{text}
    </span>
  );
  const head = (c) => (
    <div className="flex items-start gap-3 px-4 py-3 border-b border-border-soft">
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Ultra Mobile · <span className="font-mono">{u.phoneFmt}</span></div>
        <div className="text-[13px] font-semibold text-text-1 break-words">{u.productName}</div>
      </div>
      {c}
    </div>
  );
  if (st.status === 'submitting') {
    return (
      <div className="rounded-xl border border-border-soft bg-surface overflow-hidden">
        {head(chip('wait', L('Submitting', 'Enviando')))}
        <div className="px-4 py-3.5 flex items-center gap-3 text-[12.5px] text-text-2" role="status">
          <span className="w-4 h-4 rounded-full border-2 border-qp-red/20 border-t-qp-red animate-spin flex-shrink-0" />
          {L('Performing Order Payment.', 'Realizando el pago del pedido.')}
        </div>
      </div>
    );
  }
  if (st.status === 'error') {
    return (
      <div className="rounded-xl border border-qp-red/30 bg-surface overflow-hidden">
        {head(chip('bad', L('Not completed', 'No completado')))}
        <div className="px-4 py-3.5">
          <div className="flex items-start gap-2.5 rounded-lg border p-3" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
            <span className="w-4 h-4 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
            <div className="min-w-0 text-[12px] text-text-1">
              <div className="font-semibold break-words">{st.detail || L('An unknown error occurred', 'Ocurrió un error desconocido')}</div>
              <div className="text-text-2 mt-0.5">{L('The cart payment was already taken. Retry the Ultra submit, or refund the customer.', 'El pago del carrito ya se cobró. Reintente el envío a Ultra o reembolse al cliente.')}</div>
            </div>
          </div>
          <div className="mt-3 flex justify-end"><BtnPrimary onClick={onRetry} className="!h-9 !px-4">{L('Retry', 'Reintentar')}</BtnPrimary></div>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-qp-sage/30 bg-surface overflow-hidden">
      {head(chip('ok', L('Completed', 'Completado')))}
      <div className="px-4 py-3">
        <div className="text-[12.5px] font-semibold text-qp-sage mb-2.5">{L('SUCCESS!! You have successfully made a payment.', '¡¡ÉXITO!! Ha realizado el pago correctamente.')}</div>
        <div className="mb-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{L('Carrier Confirmation', 'Confirmación del operador')}</div>
          <div className="text-[12.5px] font-mono tabular-nums text-text-1 break-all">{d.remoteTransactionId}</div>
        </div>
        <GenKVRow k={L('QPay Confirmation', 'Confirmación QPay')} v={d.confirmationId} mono />
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <BtnGhost onClick={() => onPrint('en')} className="!h-9 !px-3 !text-[12px]"><span className="w-4 h-4 inline-flex">{Icon.print}</span>{L('Print Receipt in English', 'Imprimir recibo en inglés')}</BtnGhost>
          <BtnGhost onClick={() => onPrint('es')} className="!h-9 !px-3 !text-[12px]"><span className="w-4 h-4 inline-flex">{Icon.print}</span>{L('Print Receipt in Spanish', 'Imprimir recibo en español')}</BtnGhost>
        </div>
      </div>
    </div>
  );
}

// Charge-step summary for Ultra lines (B4).
function UltraChargeSummary({ lang, lines }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const m = (n) => '$' + Number(n).toFixed(2);
  return (
    <div className="mt-4 flex flex-col gap-2">
      {lines.map(({ it, idx }) => {
        const u = it.meta.ultra;
        return (
          <div key={idx} className="rounded-xl border border-border-soft bg-surface-2 px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Ultra Mobile</span>
              <span className="text-[12px] font-mono tabular-nums text-text-2">{u.phoneFmt}</span>
            </div>
            <div className="text-[13px] font-semibold text-text-1 mt-0.5 break-words">{u.productName}</div>
            <div className="mt-2 space-y-1">
              <SPRow label={L('Payment', 'Pago')} value={m(u.amount)} />
              <SPRow label={L('Regulatory Fee', 'Cargo regulatorio')} value={m(u.fee)} />
              <div className="pt-1.5 border-t border-border-soft"><SPRow label={L('Total', 'Total')} value={m(it.price)} /></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UltraCheckoutTweaks({ show, lang }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [d, set] = useUmDemo();
  return (
    <GenTwPanel resetLabel={L('Reset tweaks', 'Restablecer ajustes')} show={show} title={L('Ultra Mobile checkout demo', 'Demo de cobro Ultra Mobile')} closeLabel={L('Close', 'Cerrar')}>
      <GenTwRow title={L('Clover terminals', 'Terminales Clover')} hint={L('CloverTerminalIsEnable + store has terminals. Off = Cash only.', 'CloverTerminalIsEnable + la tienda tiene terminales. Apagado = solo efectivo.')}>
        <Seg fullWidth options={[{ value: 'on', label: L('On', 'Sí') }, { value: 'off', label: L('Off', 'No') }]} value={d.clover ? 'on' : 'off'} onChange={v => set('clover', v === 'on')} />
      </GenTwRow>
      <GenTwRow title={L('Ultra carrier submit', 'Envío a Ultra')}>
        <Seg fullWidth options={[{ value: 'success', label: L('Success', 'Éxito') }, { value: 'fail', label: L('Fail', 'Falla') }]} value={d.submit} onChange={v => set('submit', v)} />
      </GenTwRow>
      <GenTwRow title={L('Receipt retrieval', 'Obtención del recibo')}>
        <Seg fullWidth options={[{ value: 'success', label: L('Success', 'Éxito') }, { value: 'fail', label: L('Fail', 'Falla') }]} value={d.receipt} onChange={v => set('receipt', v)} />
      </GenTwRow>
    </GenTwPanel>
  );
}

Object.assign(window, { useUmDemo, umDemoRead, UM_CARD_TYPES, umIsLine, umPaymentFields, umSubmitDemo, umReceiptDemo, UltraCheckoutLine, UltraChargeSummary, UltraCheckoutTweaks });
