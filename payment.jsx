// Payment drawer + Receipt/success (Tailwind)

// Clover terminals: merchant ID + friendly name (same shape as the Invoices terminal picker)
const POS_TERMINALS = [
  { mid: 'MID-8842137', name: 'Counter 1', device: 'T-4821' },
  { mid: 'MID-8842138', name: 'Counter 2', device: 'T-4822' },
  { mid: 'MID-8842145', name: 'Back office', device: 'T-4830' },
  { mid: 'MID-8842190', name: 'Curbside', device: 'T-4907' },
];

function PayDrawer({ tr, total, onClose, onComplete, items, showTweaksBtn, onNewActivation, onOpenOrders, onNewCharter, onVerizonFunds }) {
  const lang = tr === t.es ? 'es' : 'en';
  const L = (en, es) => (lang === 'es' ? es : en);
  const genLines = items.map((it, idx) => ({ it, idx })).filter(({ it }) => genIsLine(it));
  const hasGen = genLines.length > 0;
  const chrLines = items.map((it, idx) => ({ it, idx })).filter(({ it }) => chrIsLine(it));
  const hasChr = chrLines.length > 0;
  const [chr, setChr] = React.useState({});
  // Ultra Mobile: Cash always; card only via Clover when CloverTerminalIsEnable + terminals (demo tweak).
  const umLines = items.map((it, idx) => ({ it, idx })).filter(({ it }) => umIsLine(it));
  const hasUm = umLines.length > 0;
  const vzLines = items.map((it, idx) => ({ it, idx })).filter(({ it }) => vzIsLine(it));
  const hasVz = vzLines.length > 0;
  const vzOnly = hasVz && !hasGen && !hasChr && !hasUm;
  const goVzFunds = () => { onComplete(); onVerizonFunds && onVerizonFunds(vzLines.map(({ it }) => it), { total, method: methodLabel, ref }); };
  const [umDemo] = useUmDemo();
  const umClover = umDemo.clover && POS_TERMINALS.length > 0;
  const [um, setUm] = React.useState({});
  const [umBusy, setUmBusy] = React.useState('');
  const [method, setMethod] = React.useState('card');
  const [cardType, setCardType] = React.useState(String(GEN_CARD_TYPES[0].code));
  // One reference + refill PIN per sale.
  const [ref] = React.useState(() => 'QP-' + Math.random().toString(36).slice(2, 8).toUpperCase() + '-' + Date.now().toString().slice(-4));
  const [pin] = React.useState(() => Array.from({ length: 4 }, () => Math.floor(1000 + Math.random() * 9000)).join(' '));
  const [gen, setGen] = React.useState({});
  const [tendered, setTendered] = React.useState('');
  const [phase, setPhase] = React.useState('select');
  const [terminal, setTerminal] = React.useState(POS_TERMINALS[0].mid);
  const term = POS_TERMINALS.find(t => t.mid === terminal);

  React.useEffect(() => {
    if (phase === 'processing') {
      const tmr = setTimeout(() => setPhase('success'), 1800);
      return () => clearTimeout(tmr);
    }
  }, [phase]);

  const fmt = (n) => '$' + (n || 0).toFixed(2);
  const tenderedNum = parseFloat(tendered) || 0;
  const change = Math.max(0, tenderedNum - total);
  const umCashErr = hasUm && tenderedNum > 2000 ? L('Amount received cannot exceed $2000', 'El monto recibido no puede exceder $2000') : '';
  const canFinishCash = tenderedNum >= total && !umCashErr;
  const quickBills = [5, 10, 20, 50, 100];
  const startProcess = () => setPhase('processing');
  const paymentType = method === 'cash' ? GEN_PAY_CASH : Number(cardType);
  const methodLabel = method === 'cash' ? tr.cash : method === 'card' ? tr.card : method === 'qr' ? tr.qr : method === 'clover' ? `Clover · ${term.name} (${term.mid})` : tr.tap;
  const submitLine = (it, idx) => {
    setGen(g => ({ ...g, [idx]: { status: 'submitting' } }));
    const body = { ...it.meta.genmobile.request, paymentType, amountReceived: it.price, changeDue: 0 };
    setTimeout(() => {
      const r = genSubmitDemo(it, body);
      if (r.ok && it.meta.genmobile.type === 'activation' && !r.data.phoneNumber && window.poAddGenOrder) {
        const q = it.meta.genmobile.request || {};
        window.poAddGenOrder({ id: r.data.orderId, customer: q.portInfo ? `${q.portInfo.firstName} ${q.portInfo.lastName}`.trim() : (lang === 'es' ? 'Nueva activación' : 'New activation'),
          phone: q.portInfo ? q.portInfo.phoneNumber : (lang === 'es' ? 'Número pendiente' : 'Number pending'), isPort: !!q.isPort, esim: !!q.isEsim, lang });
      }
      setGen(g => ({ ...g, [idx]: r.ok ? { status: 'done', data: r.data } : { status: 'error', detail: r.detail } }));
    }, 1400);
  };
  // Spectrum (Charter): post meta.charter.request to order/payment with the mapped payment fields.
  const submitCharter = (it, idx) => {
    setChr(g => ({ ...g, [idx]: { status: 'submitting' } }));
    const body = { ...it.meta.charter.request, ...chrPaymentFields(method, cardType, method === 'clover' ? term : null) };
    setTimeout(() => {
      const r = chrSubmitDemo(body);
      const cash = method === 'cash';
      setChr(g => ({ ...g, [idx]: r.ok ? { status: 'done', data: r.data, body, received: cash ? tenderedNum : it.price, change: cash ? +change.toFixed(2) : 0 } : r.unknown ? { status: 'unknown' } : { status: 'error', detail: r.detail } }));
    }, 1400);
  };
  const printCharter = (lg, it, idx) => {
    setUmBusy(L('Receipt Retrieval.', 'Obteniendo recibo.'));
    setTimeout(() => {
      setUmBusy(null);
      const s = chr[idx] || {};
      const r = chrReceiptDemo(lg, it, s, s.received != null ? s.received : it.price, s.change || 0);
      if (!r.ok) { setChrToast({ severity: 'error', msg: L('Receipt Retrieval failed. Error: ', 'Falló la obtención del recibo. Error: ') + r.detail }); return; }
      posPrint(lg === 'es' ? 'Recibo de Spectrum' : 'Spectrum Receipt', r.text.split('\r\n'));
    }, 700);
  };
  const submitUltra = (it, idx) => {
    setUm(g => ({ ...g, [idx]: { status: 'submitting' } }));
    const cash = method === 'cash';
    const body = { ...it.meta.ultra.request, ...umPaymentFields(method, cardType, method === 'clover' ? term : null),
      amountReceived: cash ? tenderedNum : it.price, changeDue: cash ? +change.toFixed(2) : 0 };
    setTimeout(() => {
      const r = umSubmitDemo(body);
      setUm(g => ({ ...g, [idx]: r.ok ? { status: 'done', data: r.data, body } : { status: 'error', detail: r.detail } }));
    }, 1400);
  };
  // Receipt text comes from the API (POST order/receipt, languageCode en|es); umReceiptDemo stands in for it.
  const printUltra = (lg, it, idx) => {
    setUmBusy(L('Receipt Retrieval.', 'Obteniendo recibo.'));
    setTimeout(() => {
      setUmBusy('');
      const u = it.meta.ultra, d = (um[idx] || {}).data || {};
      const r = umReceiptDemo(lg, { phone: u.phoneFmt, product: u.productName, payment: u.amount, fee: u.fee, total: it.price, carrierConf: d.remoteTransactionId, qpayConf: d.confirmationId, date: new Date().toLocaleString(lg === 'es' ? 'es-US' : 'en-US') });
      if (!r.ok) { setChrToast({ severity: 'error', msg: L('Receipt Retrieval failed. Error: ', 'Falló la obtención del recibo. Error: ') + r.detail }); return; }
      posPrint(lg === 'es' ? 'Recibo de Ultra Mobile' : 'Ultra Mobile Receipt', r.lines);
    }, 700);
  };
  const [chrToast, setChrToast] = React.useState(null);
  React.useEffect(() => { if (!chrToast) return; const t0 = setTimeout(() => setChrToast(null), 5000); return () => clearTimeout(t0); }, [chrToast]);
  React.useEffect(() => {
    if (phase !== 'success') return;
    if (hasGen) genLines.forEach(({ it, idx }) => submitLine(it, idx));
    if (hasChr) chrLines.forEach(({ it, idx }) => submitCharter(it, idx));
    if (hasUm) umLines.forEach(({ it, idx }) => submitUltra(it, idx));
    if (vzOnly) { const t = setTimeout(goVzFunds, 1200); return () => clearTimeout(t); }
  }, [phase]);
  const submitting = genLines.some(({ idx }) => !gen[idx] || gen[idx].status === 'submitting')
    || chrLines.some(({ idx }) => !chr[idx] || chr[idx].status === 'submitting')
    || umLines.some(({ idx }) => !um[idx] || um[idx].status === 'submitting');
  React.useEffect(() => {
    if (!hasUm) return;
    if (method !== 'cash' && !(method === 'clover' && umClover)) setMethod('cash');
    if (!hasGen && !UM_CARD_TYPES.some(c => String(c.code) === cardType)) setCardType(String(UM_CARD_TYPES[0].code));
  }, [hasUm, umClover]);
  const leave = (fn) => { if (submitting) return; onComplete(); fn(); };
  const totals = cartTotals(items);
  const receiptRows = () => {
    const rows = [tr.store, new Date().toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }), '-'];
    totals.billable.forEach(i => rows.push([i.title, fmt(i.price)]));
    rows.push('-', [tr.subtotal, fmt(totals.subtotal)]);
    if (totals.fees > 0) rows.push([tr.fees, fmt(totals.fees)]);
    if (totals.tax > 0) rows.push([tr.tax, fmt(totals.tax)]);
    rows.push('-', [tr.total, fmt(total)], [methodLabel, fmt(method === 'cash' ? tenderedNum : total)]);
    if (method === 'cash' && change > 0) rows.push([tr.change, fmt(change)]);
    rows.push('-', [tr.reference, ref]);
    return rows;
  };
  const emailHref = () => 'mailto:?subject=' + encodeURIComponent(`${tr.reference} ${ref}`) + '&body=' + encodeURIComponent(receiptRows().map(r => r === '-' ? '----' : Array.isArray(r) ? `${r[0]}: ${r[1]}` : r).join('\n'));

  if (phase === 'success') {
    const { billable, subtotal, fees, tax } = totals;

    return (
      <>
        <div className="absolute inset-0 bg-black/40 z-40" />
        <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
          <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1">{tr.paymentSuccess}</h3>
            <button onClick={() => leave(() => {})} disabled={submitting} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
              <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
            {/* Hero */}
            <div className="text-center mb-5">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-qp-sage text-white grid place-items-center shadow-[0_0_0_8px_rgba(22,139,106,0.12)]">
                <span className="w-9 h-9 inline-flex">{Icon.check}</span>
              </div>
              <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0">{tr.paymentSuccess}</h2>
              <p className="text-[13px] text-text-2 mt-1.5 mb-0">{tr.paymentSuccessSub}</p>
            </div>

            {hasVz && (
              <div className="mb-5 flex items-center gap-3 px-4 py-3 rounded-xl border border-border-soft bg-surface-2">
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-text-1">{L('Verizon line needs funds', 'La línea Verizon necesita fondos')}</div>
                  <div className="text-[11px] text-text-2 mt-0.5">{vzOnly ? L('Opening Submit Funds…', 'Abriendo Enviar fondos…') : L('Submit funds to complete the new line.', 'Envíe fondos para completar la nueva línea.')}</div>
                </div>
                {!vzOnly && <BtnPrimary disabled={submitting} onClick={goVzFunds}>{L('Submit funds', 'Enviar fondos')}</BtnPrimary>}
              </div>
            )}

            {hasGen && (
              <div className="mb-5">
                <SectionLabel className="mb-2.5">GenMobile</SectionLabel>
                <div className="flex flex-col gap-2.5">
                  {genLines.map(({ it, idx }) => (
                    <GenCheckoutLine key={idx} lang={lang} it={it} st={gen[idx] || { status: 'submitting' }}
                      onRetry={() => submitLine(it, idx)}
                      onPrint={(lg) => posPrint(lg === 'es' ? 'Recibo GenMobile' : 'GenMobile Receipt', genReceiptRows(lg, it, gen[idx], ref, methodLabel))}
                      onNewActivation={() => leave(onNewActivation)}
                      onOpenOrders={(id) => leave(() => onOpenOrders(id))}
                      />
                  ))}
                </div>
              </div>
            )}

            {hasUm && (
              <div className="mb-5">
                <SectionLabel className="mb-2.5">Ultra Mobile</SectionLabel>
                <div className="flex flex-col gap-2.5">
                  {umLines.map(({ it, idx }) => (
                    <UltraCheckoutLine key={idx} lang={lang} it={it} st={um[idx] || { status: 'submitting' }}
                      onRetry={() => submitUltra(it, idx)} onPrint={(lg) => printUltra(lg, it, idx)} />
                  ))}
                </div>
              </div>
            )}

            {hasChr && (
              <div className="mb-5">
                <SectionLabel className="mb-2.5">Spectrum</SectionLabel>
                <div className="flex flex-col gap-2.5">
                  {chrLines.map(({ it, idx }) => (
                    <CharterCheckoutLine key={idx} lang={lang} it={it} st={chr[idx] || { status: 'submitting' }}
                      onRetry={() => submitCharter(it, idx)}
                      onCheckStatus={() => setChrToast({ severity: 'info', msg: L('Status check sent. Look in Transactions before retrying.', 'Consulta enviada. Revise Transacciones antes de reintentar.') })}
                      onPrint={(lg) => printCharter(lg, it, idx)}
                      onNewPayment={() => leave(onNewCharter)} />
                  ))}
                </div>
              </div>
            )}

            {/* Receipt */}
            <div className="bg-surface-2 border border-dashed border-border-strong rounded-lg p-5 font-mono text-[12px] text-text-1">
              <div className="text-center pb-3 mb-3 border-b border-dashed border-border-strong">
                <img src="brand/qpay-black.png" alt="Qpay" className="h-7 mx-auto object-contain" />
                <div className="text-[11px] text-text-3 mt-2">{tr.store}<br/>Reg #024 · Shift 4821 · Cashier M.A.</div>
                <div className="text-[11px] text-text-3 mt-1.5">{new Date().toLocaleString('en-US', {dateStyle:'medium', timeStyle:'short'})}</div>
              </div>

              {billable.map((it, i) => (
                <div key={i} className="flex justify-between gap-3 py-1">
                  <span className="min-w-0 break-words">{it.meta && it.meta.genmobile ? `${it.meta.genmobile.saleType} · ${genProductName(it)}` : it.meta && it.meta.charter ? `Spectrum · ${it.title} · ••${it.meta.charter.account.slice(-4)}` : it.title}</span>
                  <span className="tabular-nums whitespace-nowrap">{fmt(it.price)}</span>
                </div>
              ))}

              <div className="border-t border-dashed border-border-strong my-3" />
              <ReceiptRow l={tr.subtotal} r={fmt(subtotal)} />
              {fees > 0 && <ReceiptRow l={tr.fees} r={fmt(fees)} />}
              {tax > 0 && <ReceiptRow l={tr.tax} r={fmt(tax)} />}
              <div className="border-t border-dashed border-border-strong my-3" />
              <ReceiptRow l={tr.total} r={fmt(total)} bold />
              <ReceiptRow l={methodLabel} r={fmt(method === 'cash' ? tenderedNum : total)} />
              {method === 'cash' && change > 0 && <ReceiptRow l={tr.change} r={fmt(change)} />}

              {items.some(i => i.meta?.plan && !i.meta?.genmobile) && (
                <div className="mt-4 p-3.5 bg-qp-yellow/15 border border-dashed border-qp-yellow rounded text-center">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-[0.08em] text-text-2 mb-2">{tr.pinHeader}</div>
                  <div className="text-[18px] tracking-[0.15em] font-bold text-text-1">{pin}</div>
                </div>
              )}

              <div className="border-t border-dashed border-border-strong my-3" />
              <ReceiptRow l={tr.reference} r={ref} />
              <div className="text-center text-text-3 text-[10px] mt-3 font-sans">
                Thank you · Gracias<br/>qpaynet.com
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-3 gap-2 mt-5">
              <BtnGhost onClick={() => posPrint('Qpay', receiptRows())} className="!h-11 !px-3 justify-center"><span className="w-4 h-4 inline-flex">{Icon.print}</span><span>{tr.printReceipt}</span></BtnGhost>
              <a href={emailHref()} className="h-11 px-3 rounded-xl text-[13px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors inline-flex items-center justify-center gap-2"><span className="w-4 h-4 inline-flex">{Icon.mail}</span><span>{tr.emailReceipt}</span></a>
              <BtnPrimary onClick={() => leave(() => {})} disabled={submitting} className="!px-3">{tr.newSale}</BtnPrimary>
            </div>
            {submitting && <p className="text-[11.5px] text-text-3 text-center mt-2 mb-0">{L('New sale is available once every GenMobile line has finished.', 'Nueva venta estará disponible cuando terminen todas las líneas GenMobile.')}</p>}
          </div>
        </div>
        <GenCheckoutTweaks show={hasGen} lang={lang} />
        {chrToast && window.QpayDesignSystem_d083ea && window.QpayDesignSystem_d083ea.VToast && ReactDOM.createPortal(
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[80] anim-in">{React.createElement(window.QpayDesignSystem_d083ea.VToast, { severity: chrToast.severity, summary: chrToast.msg, closable: true, onClose: () => setChrToast(null) })}</div>,
          document.getElementById('stage') || document.body)}
        <UltraCheckoutTweaks show={hasUm} lang={lang} />
        <GenBusy msg={umBusy} />
      </>
    );
  }

  return (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 className="text-base font-bold tracking-tight-2 text-text-1">{tr.payment}</h3>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          {/* Methods */}
          {(() => { const methods = [
              { id: 'cash', label: tr.cash, icon: Icon.cash },
              { id: 'card', label: tr.card, icon: Icon.card },
              { id: 'tap',  label: tr.tap,  icon: Icon.tap },
              { id: 'qr',   label: tr.qr,   icon: Icon.qr },
              { id: 'clover', label: 'Clover', icon: Icon.terminal },
            ].filter(m => !(hasGen && m.id === 'qr') && !(hasUm && (m.id === 'card' || m.id === 'tap' || m.id === 'qr' || (m.id === 'clover' && !umClover))));
            return (
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${methods.length}, minmax(0,1fr))` }}>
            {methods.map(m => {
              const on = method === m.id;
              return (
                <button key={m.id}
                  onClick={() => setMethod(m.id)}
                  className={
                    'flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl border transition-all ' +
                    (on
                      ? 'bg-highlight border-qp-red text-text-1 shadow-qp-sm'
                      : 'bg-surface-2 border-border-soft text-text-2 hover:border-border-strong hover:text-text-1')
                  }>
                  <span className="w-[22px] h-[22px] inline-flex">{m.icon}</span>
                  <span className="text-[10.5px] font-semibold leading-none">{m.label}</span>
                </button>
              );
            })}
          </div>
            ); })()}

          {(hasGen || hasChr || hasUm) && method !== 'cash' && phase !== 'processing' && (
            <div className="mt-4">
              <SectionLabel className="mb-2">{L('Card type', 'Tipo de tarjeta')}</SectionLabel>
              <div className="relative">
                <select value={cardType} onChange={e => setCardType(e.target.value)} aria-label={L('Card type', 'Tipo de tarjeta')}
                  className="w-full h-11 pl-3.5 pr-10 appearance-none bg-surface-2 border border-border-soft rounded-xl text-[13px] font-semibold text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] hover:border-border-strong transition-all">
                  {(hasUm && !hasGen ? UM_CARD_TYPES : GEN_CARD_TYPES).map(c => <option key={c.code} value={c.code}>{lang === 'es' ? c.es : c.en}</option>)}
                </select>
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg></span>
              </div>
            </div>
          )}

          {hasUm && phase !== 'processing' && <UltraChargeSummary lang={lang} lines={umLines} />}

          {/* Amount */}
          <div className="mt-5 mb-5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{tr.amountDue}</div>
            <div className="text-[44px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{fmt(total)}</div>
          </div>

          {phase === 'processing' ? (
            <div className="bg-surface-2 border border-border-soft rounded-2xl py-10 px-5 text-center">
              <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-qp-red/10 text-qp-red grid place-items-center animate-pulse">
                <span className="w-7 h-7 inline-flex">{method === 'tap' ? Icon.tap : method === 'qr' ? Icon.qr : method === 'clover' ? Icon.terminal : Icon.card}</span>
              </div>
              <h4 className="text-[15px] font-bold text-text-1 m-0">Processing…</h4>
              <p className="text-[12px] text-text-2 mt-1 mb-0">{method === 'clover' ? `Waiting on ${term.name} · ${term.device}` : 'Authorizing with issuer'}</p>
            </div>
          ) : method === 'clover' ? (
            <>
              <SectionLabel className="mb-2.5">Terminal</SectionLabel>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] inline-flex text-text-3 pointer-events-none">{Icon.terminal}</span>
                <select value={terminal} onChange={e => setTerminal(e.target.value)}
                  className="w-full h-14 pl-11 pr-10 appearance-none bg-surface-2 border border-border-soft rounded-xl text-[13px] font-semibold text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] hover:border-border-strong transition-all">
                  {POS_TERMINALS.map(t => <option key={t.mid} value={t.mid}>{t.mid} — {t.name} · {t.device}</option>)}
                </select>
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg></span>
              </div>
              <div className="mt-2 flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-surface border border-border-soft">
                <span className="text-[11px] text-text-3 uppercase tracking-wider font-semibold">Merchant ID</span>
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums">{term.mid}</span>
              </div>
              <BtnPrimary onClick={startProcess} className="w-full !h-[52px] mt-5">Send to terminal</BtnPrimary>
            </>
          ) : method === 'cash' ? (
            <>
              <SectionLabel className="mb-2.5">{tr.quickAmts}</SectionLabel>
              <div className="grid grid-cols-5 gap-2">
                {quickBills.map(b => (
                  <button key={b}
                    onClick={() => setTendered(String(b))}
                    className="h-12 rounded-lg bg-surface-2 border border-border-soft text-[14px] font-bold text-text-1 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all">
                    ${b}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 mt-2">
                <input
                  placeholder="Custom amount"
                  value={tendered}
                  onChange={e => setTendered(e.target.value.replace(/[^0-9.]/g,''))}
                  className="flex-1 h-12 rounded-lg bg-surface border border-border-soft text-center text-[18px] font-semibold font-mono tabular-nums text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all"
                />
                <button
                  onClick={() => setTendered(total.toFixed(2))}
                  className="h-12 px-5 rounded-lg bg-surface-2 border border-border-soft text-[13px] font-bold text-text-1 hover:bg-surface hover:border-border-strong transition-all">
                  Exact
                </button>
              </div>
              {umCashErr && <div className="mt-2 text-[11.5px] font-semibold text-qp-red">{umCashErr}</div>}
              {canFinishCash && (
                <div className="mt-3.5 flex items-center justify-between px-4 py-3 rounded-xl bg-qp-sage/10 border border-qp-sage/30 anim-in">
                  <span className="text-[12px] font-semibold text-qp-sage uppercase tracking-wider">{tr.change}</span>
                  <span className="text-[20px] font-extrabold text-qp-sage font-mono tabular-nums">{fmt(change)}</span>
                </div>
              )}
              <BtnPrimary
                disabled={!canFinishCash}
                onClick={startProcess}
                className="w-full !h-[52px] mt-5">
                {tr.completeSale}
              </BtnPrimary>
            </>
          ) : (
            <>
              <div className="bg-surface-2 border border-border-soft rounded-2xl py-10 px-5 text-center">
                <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-qp-red/10 text-qp-red grid place-items-center">
                  <span className="w-7 h-7 inline-flex">{method === 'tap' ? Icon.tap : method === 'qr' ? Icon.qr : Icon.card}</span>
                </div>
                <h4 className="text-[15px] font-bold text-text-1 m-0">{tr.presentCard}</h4>
                <p className="text-[12px] text-text-2 mt-1 mb-0">{tr.presentCardSub}</p>
              </div>
              <BtnPrimary onClick={startProcess} className="w-full !h-[52px] mt-5">
                {method === 'qr' ? 'Show QR code' : tr.completeSale}
              </BtnPrimary>
            </>
          )}
        </div>
      </div>
      <GenCheckoutTweaks show={hasGen} lang={lang} />
    </>
  );
}

function ReceiptRow({ l, r, bold }) {
  return (
    <div className={'flex justify-between gap-3 py-0.5 ' + (bold ? 'font-bold text-[14px]' : '')}>
      <span className="min-w-0 break-words">{l}</span>
      <span className="tabular-nums whitespace-nowrap">{r}</span>
    </div>
  );
}

Object.assign(window, { PayDrawer });
