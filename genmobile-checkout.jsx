// GenMobile checkout — runs inside the shared PayDrawer after payment is approved.
// Legacy invoice mode: each GenMobile line posts meta.genmobile.request to its
// endpoint with paymentType + amountReceived (= line amount) + changeDue (0).
// Demo outcomes come from GEN_RES.paymentActivation / paymentRtr (tweaks).

// Legacy payment type enum sent to GenMobile.
const GEN_CARD_TYPES = [
  { code: 13, en: 'Visa', es: 'Visa' },
  { code: 8, en: 'MasterCard', es: 'MasterCard' },
  { code: 4, en: 'American Express', es: 'American Express' },
  { code: 6, en: 'Discover', es: 'Discover' },
  { code: 5, en: 'Debit Card', es: 'Tarjeta de débito' },
];
const GEN_PAY_CASH = 0;
const genIsLine = (it) => !!(it.meta && it.meta.genmobile) && !it.info && typeof it.price === 'number';
const genProductName = (it) => it.title.replace(/^GenMobile · /, '');
const genRand = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');

const GEN_ESIM_STEPS = {
  android: {
    en: ['Open Settings › Network & internet › SIMs.', 'Tap “Add eSIM” or “Download a SIM instead”.', 'Scan the QR code above and follow the prompts.', 'Turn the new eSIM on and restart the phone.'],
    es: ['Abra Ajustes › Redes e Internet › SIM.', 'Toque “Agregar eSIM” o “Descargar una SIM”.', 'Escanee el código QR de arriba y siga las indicaciones.', 'Active la nueva eSIM y reinicie el teléfono.'],
  },
  ios: {
    en: ['Open Settings › Cellular (or Mobile Data).', 'Tap “Add eSIM” › “Use QR Code”.', 'Scan the QR code above and follow the prompts.', 'Label the line and set it as the primary line.'],
    es: ['Abra Configuración › Celular (o Datos móviles).', 'Toque “Agregar eSIM” › “Usar código QR”.', 'Escanee el código QR de arriba y siga las indicaciones.', 'Nombre la línea y configúrela como principal.'],
  },
};

// Demo POST — result shaped like the legacy response.
function genSubmitDemo(it, body) {
  const g = it.meta.genmobile;
  const res = genReadRes();
  const req = g.request;
  if (g.endpoint === '/payment/activation') {
    const mode = res.paymentActivation || 'phone';
    if (mode === 'errDetail') return { ok: false, detail: 'Activation rejected: the SIM is already in use.' };
    if (mode === 'errNone') return { ok: false, detail: '' };
    if (mode === 'pending') return { ok: true, data: { phoneNumber: '', orderId: 'ORD-' + genRand(6) } };
    return { ok: true, data: {
      phoneNumber: '786555' + genRand(4), rtPayConfirmationId: genRand(9), carrierConfirmationId: 'GM-' + genRand(8),
      planName: genProductName(it), planCode: req.planCode, sim: mode === 'esim' ? '' : req.sim, imei: req.imei,
      isEsim: mode === 'esim' || req.isEsim, qrCode: mode === 'esim' || req.isEsim ? 'LPA:1$genmobile.sm-dp.example$' + genRand(12) : '',
      dueAmount: body.amountReceived,
    } };
  }
  const mode = res.paymentRtr || 'ok';
  if (mode === 'errDetail') return { ok: false, detail: 'The customer plan could not be refilled at this time.' };
  if (mode === 'errNone') return { ok: false, detail: '' };
  return { ok: true, data: {
    rtPayConfirmationId: genRand(9), carrierConfirmationId: mode === 'noCarrier' ? '' : 'GM-' + genRand(8),
    productName: genProductName(it), planCode: req.carrierProductCode, phoneNumber: req.phoneNumber, dueAmount: req.amount != null ? req.amount : it.price,
  } };
}

// Hidden-iframe print (browser print dialog).
function posPrint(title, rows) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(f);
  const esc = (v) => String(v).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  f.contentDocument.open();
  f.contentDocument.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:12px/1.5 ui-monospace,Menlo,monospace;margin:24px;max-width:320px;color:#181812}h1{font-size:14px;margin:0 0 8px}.r{display:flex;justify-content:space-between;gap:12px}.hr{border-top:1px dashed #999;margin:8px 0}.qr{border:1px dashed #999;padding:10px;text-align:center;margin:8px 0;word-break:break-all}</style></head><body><h1>${esc(title)}</h1>${rows.map(r => r === '-' ? '<div class="hr"></div>' : Array.isArray(r) ? `<div class="r"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>` : r && r.qr ? `<div class="qr">${esc(r.qr)}</div>` : `<div>${esc(r || '')}</div>`).join('')}</body></html>`);
  f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(() => f.remove(), 1500); }, 150);
}

function genReceiptRows(lang, it, st, ref, paymentLabel) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const d = st.data || {};
  const m = (n) => '$' + Number(n || 0).toFixed(2);
  const total = d.dueAmount != null ? d.dueAmount : it.price;
  const rows = [new Date().toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }), it.meta.genmobile.saleType, '-'];
  if (d.phoneNumber) rows.push([L('Phone Number', 'Número de teléfono'), ckqFmtPhone(d.phoneNumber)]);
  rows.push([L('RtPay Confirmation ID', 'ID de confirmación RtPay'), d.rtPayConfirmationId || '—']);
  if (d.carrierConfirmationId) rows.push([L('Carrier Confirmation ID', 'ID de confirmación del operador'), d.carrierConfirmationId]);
  rows.push([L('Product', 'Producto'), d.planName || d.productName || genProductName(it)]);
  rows.push([L('Plan Code', 'Código del plan'), d.planCode || '—']);
  if (it.meta.genmobile.endpoint === '/payment/activation') {
    rows.push(['SIM', d.isEsim ? 'eSIM' : (d.sim ? formatSim(d.sim) : '—')]);
    if (d.imei) rows.push(['IMEI', d.imei]);
  }
  rows.push('-', [L('Total', 'Total'), m(total)], [L('Amount received', 'Monto recibido') + ` (${paymentLabel})`, m(total)], [L('Change', 'Cambio'), m(0)]);
  if (d.qrCode) rows.push('-', L('eSIM INFORMATION', 'INFORMACIÓN DE eSIM'), { qr: d.qrCode });
  rows.push('-', [L('Reference', 'Referencia'), ref], L('Thank you!', '¡Gracias!'));
  return rows;
}

function GenKVRow({ k, v, mono }) {
  return (
    <div className="flex justify-between gap-3 text-[12px] py-0.5">
      <span className="text-text-2">{k}</span>
      <span className={'text-text-1 font-semibold text-right break-all ' + (mono ? 'font-mono tabular-nums' : '')}>{v}</span>
    </div>
  );
}

// One card per GenMobile line: submitting → result.
function GenCheckoutLine({ lang, it, st, onRetry, onPrint, onNewActivation, onOpenOrders, hideNext }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const isAct = it.meta.genmobile.endpoint === '/payment/activation';
  const d = st.data || {};
  const [os, setOs] = React.useState('android');
  const head = (chip) => (
    <div className="flex items-start gap-3 px-4 py-3 border-b border-border-soft">
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{it.meta.genmobile.saleType}</div>
        <div className="text-[13px] font-semibold text-text-1 truncate">{genProductName(it)}</div>
      </div>
      {chip}
    </div>
  );
  const chip = (tone, text) => (
    <span className={'inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-[11px] font-semibold flex-shrink-0 ' + (tone === 'ok' ? 'bg-qp-sage/10 text-qp-sage' : tone === 'wait' ? 'bg-qp-orange/10 text-qp-orange' : tone === 'bad' ? 'bg-qp-red/10 text-qp-red' : 'bg-surface-2 text-text-2 border border-border-soft')}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />{text}
    </span>
  );
  const prints = (
    <>
      <BtnGhost onClick={() => onPrint('en')} className="!h-9 !px-3 !text-[12px]"><span className="w-4 h-4 inline-flex">{Icon.print}</span>{L('Print English receipt', 'Imprimir recibo en inglés')}</BtnGhost>
      <BtnGhost onClick={() => onPrint('es')} className="!h-9 !px-3 !text-[12px]"><span className="w-4 h-4 inline-flex">{Icon.print}</span>{L('Print Spanish receipt', 'Imprimir recibo en español')}</BtnGhost>
    </>
  );

  if (st.status === 'submitting') {
    return (
      <div className="rounded-xl border border-border-soft bg-surface overflow-hidden">
        {head(chip('wait', L('Submitting', 'Enviando')))}
        <div className="px-4 py-3.5 flex items-center gap-3 text-[12.5px] text-text-2" role="status">
          <span className="w-4 h-4 rounded-full border-2 border-qp-red/20 border-t-qp-red animate-spin flex-shrink-0" />
          {L('Submitting to GenMobile…', 'Enviando a GenMobile…')}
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
              <div className="font-semibold">{L('We are having a problem', 'Tenemos un problema')}{st.detail ? ': ' + st.detail : ''}</div>
              <div className="text-text-2 mt-0.5">{L('Not completed — retry or refund.', 'No completado — reintente o reembolse.')}</div>
            </div>
          </div>
          <div className="mt-3 flex justify-end"><BtnPrimary onClick={onRetry} className="!h-9 !px-4">{L('Retry', 'Reintentar')}</BtnPrimary></div>
        </div>
      </div>
    );
  }
  if (isAct && !d.phoneNumber) {
    return (
      <div className="rounded-xl border border-border-soft bg-surface overflow-hidden">
        {head(chip('wait', L('Pending', 'Pendiente')))}
        <div className="px-4 py-3.5">
          <p className="text-[12.5px] text-text-1 m-0">{L('Activation submitted — it will complete shortly (usually within 3 minutes).', 'Activación enviada — se completará en breve (normalmente en 3 minutos).')}</p>
          <button type="button" onClick={() => onOpenOrders(d.orderId)} className="mt-2 text-[12px] font-semibold text-qp-red hover:underline">{L('View in Orders ›', 'Ver en Pedidos ›')}</button>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-qp-sage/30 bg-surface overflow-hidden">
      {head(chip('ok', isAct ? L('Activation complete', 'Activación completa') : L('Completed', 'Completado')))}
      <div className="px-4 py-3">
        {isAct && <GenKVRow k={L('New Phone Number', 'Nuevo número de teléfono')} v={ckqFmtPhone(d.phoneNumber)} mono />}
        <GenKVRow k={L('RtPay Confirmation ID', 'ID de confirmación RtPay')} v={d.rtPayConfirmationId} mono />
        {(isAct || d.carrierConfirmationId) && <GenKVRow k={L('Carrier Confirmation ID', 'ID de confirmación del operador')} v={d.carrierConfirmationId || '—'} mono />}
        <GenKVRow k={isAct ? L('Plan', 'Plan') : L('Product', 'Producto')} v={d.planName || d.productName} />
        <GenKVRow k={L('Plan Code', 'Código del plan')} v={d.planCode || '—'} mono />
        {isAct && <GenKVRow k="SIM" v={d.isEsim ? 'eSIM' : (d.sim ? formatSim(d.sim) : '—')} mono={!d.isEsim} />}
        {isAct && <GenKVRow k="IMEI" v={d.imei || '—'} mono />}
        {!isAct && <div className="mt-1.5 pt-1.5 border-t border-border-soft"><GenKVRow k={L('Total', 'Total')} v={'$' + Number(d.dueAmount || 0).toFixed(2)} mono /></div>}

        {isAct && d.isEsim && d.qrCode && (
          <div className="mt-3 rounded-lg border border-border-soft bg-surface-2 p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{L('eSIM INFORMATION', 'INFORMACIÓN DE eSIM')}</div>
            <div className="flex gap-3 items-start">
              <div className="w-[96px] h-[96px] flex-shrink-0 rounded-lg border border-dashed border-border-strong bg-surface grid place-items-center text-center px-2">
                <span className="text-[10px] font-semibold text-text-3 leading-tight">{L('eSIM QR from response', 'QR de eSIM de la respuesta')}</span>
              </div>
              <div className="min-w-0 flex-1">
                <Seg options={[{ value: 'android', label: 'Android' }, { value: 'ios', label: 'iOS' }]} value={os} onChange={setOs} />
                <ol className="m-0 mt-2 pl-4 list-decimal space-y-0.5 text-[11.5px] text-text-1 leading-snug">
                  {GEN_ESIM_STEPS[os][lang === 'es' ? 'es' : 'en'].map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>
            </div>
            <div className="mt-2 text-[10.5px] font-mono text-text-3 break-all">{d.qrCode}</div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2 justify-end">
          {prints}
          {!hideNext && isAct && <BtnPrimary onClick={onNewActivation} className="!h-9 !px-4 !text-[12px]">{L('New Activation', 'Nueva activación')}</BtnPrimary>}
        </div>
      </div>
    </div>
  );
}

// Demo tweaks for the two GenMobile payment endpoints.
function GenCheckoutTweaks({ show, lang }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [res, setRes] = useGenRes();
  return (
    <GenTwPanel resetLabel={L('Reset tweaks', 'Restablecer ajustes')} show={show} title={L('GenMobile checkout (demo)', 'Pago GenMobile (demo)')} closeLabel={L('Close', 'Cerrar')}>
      <GenTwRow title="/payment/activation" hint={L('Applies the next time a line is submitted.', 'Se aplica la próxima vez que se envíe una línea.')}>
        <GenTwSelect value={res.paymentActivation || 'phone'} onChange={v => setRes('paymentActivation', v)}
          options={[['phone', L('Success with phone', 'Éxito con teléfono')], ['esim', L('Success eSIM with QR', 'Éxito eSIM con QR')], ['pending', L('Pending (no phone)', 'Pendiente (sin teléfono)')], ['errDetail', L('Error with detail', 'Error con detalle')], ['errNone', L('Error without detail', 'Error sin detalle')]]} />
      </GenTwRow>
      <GenTwRow title="/payment/rtr">
        <GenTwSelect value={res.paymentRtr || 'ok'} onChange={v => setRes('paymentRtr', v)}
          options={[['ok', L('Success', 'Éxito')], ['noCarrier', L('Success without carrier ID', 'Éxito sin ID del operador')], ['errDetail', L('Error with detail', 'Error con detalle')], ['errNone', L('Error without detail', 'Error sin detalle')]]} />
      </GenTwRow>
    </GenTwPanel>
  );
}

Object.assign(window, { GEN_CARD_TYPES, GEN_PAY_CASH, genIsLine, genProductName, genSubmitDemo, posPrint, genReceiptRows, GenCheckoutLine, GenCheckoutTweaks });
