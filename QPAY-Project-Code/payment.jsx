// Payment drawer + Receipt/success (Tailwind)

// Clover terminals: merchant ID + friendly name (same shape as the Invoices terminal picker)
const POS_TERMINALS = [
  { mid: 'MID-8842137', name: 'Counter 1', device: 'T-4821' },
  { mid: 'MID-8842138', name: 'Counter 2', device: 'T-4822' },
  { mid: 'MID-8842145', name: 'Back office', device: 'T-4830' },
  { mid: 'MID-8842190', name: 'Curbside', device: 'T-4907' },
];

function PayDrawer({ tr, total, onClose, onComplete, items }) {
  const [method, setMethod] = React.useState('card');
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
  const canFinishCash = tenderedNum >= total;
  const quickBills = [5, 10, 20, 50, 100];
  const startProcess = () => setPhase('processing');

  if (phase === 'success') {
    const ref = 'QP-' + Math.random().toString(36).slice(2, 8).toUpperCase() + '-' + Date.now().toString().slice(-4);
    const pin = Array.from({length: 4}, () => Math.floor(1000 + Math.random() * 9000)).join(' ');
    const billable = items.filter(i => !i.info && typeof i.price === 'number');
    const subtotal = billable.reduce((s,i)=>s+i.price,0);

    return (
      <>
        <div className="absolute inset-0 bg-black/40 z-40" />
        <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
          <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1">{tr.paymentSuccess}</h3>
            <button onClick={onComplete} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">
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

            {/* Receipt */}
            <div className="bg-surface-2 border border-dashed border-border-strong rounded-lg p-5 font-mono text-[12px] text-text-1">
              <div className="text-center pb-3 mb-3 border-b border-dashed border-border-strong">
                <img src="brand/qpay-black.png" alt="Qpay" className="h-7 mx-auto object-contain" />
                <div className="text-[11px] text-text-3 mt-2">{tr.store}<br/>Reg #024 · Shift 4821 · Cashier M.A.</div>
                <div className="text-[11px] text-text-3 mt-1.5">{new Date().toLocaleString('en-US', {dateStyle:'medium', timeStyle:'short'})}</div>
              </div>

              {billable.map((it, i) => (
                <div key={i} className="flex justify-between gap-3 py-1">
                  <span className="truncate">{it.title}</span>
                  <span className="tabular-nums whitespace-nowrap">{fmt(it.price)}</span>
                </div>
              ))}

              <div className="border-t border-dashed border-border-strong my-3" />
              <ReceiptRow l={tr.subtotal} r={fmt(subtotal)} />
              <ReceiptRow l={tr.fees} r={fmt(billable.length * 0.99)} />
              <ReceiptRow l={tr.tax} r={fmt(subtotal * 0.07)} />
              <div className="border-t border-dashed border-border-strong my-3" />
              <ReceiptRow l={tr.total} r={fmt(total)} bold />
              <ReceiptRow l={method === 'cash' ? tr.cash : method === 'card' ? tr.card : method === 'qr' ? tr.qr : method === 'clover' ? `Clover · ${term.name} (${term.mid})` : tr.tap} r={fmt(method === 'cash' ? tenderedNum : total)} />
              {method === 'cash' && change > 0 && <ReceiptRow l={tr.change} r={fmt(change)} />}

              {items.some(i => i.meta?.plan) && (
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
              <BtnGhost className="!h-11 !px-3 justify-center"><span className="w-4 h-4 inline-flex">{Icon.print}</span><span>{tr.printReceipt}</span></BtnGhost>
              <BtnGhost className="!h-11 !px-3 justify-center"><span className="w-4 h-4 inline-flex">{Icon.mail}</span><span>{tr.emailReceipt}</span></BtnGhost>
              <BtnPrimary onClick={onComplete} className="!px-3">{tr.newSale}</BtnPrimary>
            </div>
          </div>
        </div>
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
          <div className="grid grid-cols-5 gap-2">
            {[
              { id: 'cash', label: tr.cash, icon: Icon.cash },
              { id: 'card', label: tr.card, icon: Icon.card },
              { id: 'tap',  label: tr.tap,  icon: Icon.tap },
              { id: 'qr',   label: tr.qr,   icon: Icon.qr },
              { id: 'clover', label: 'Clover', icon: Icon.terminal },
            ].map(m => {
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
    </>
  );
}

function ReceiptRow({ l, r, bold }) {
  return (
    <div className={'flex justify-between gap-3 py-0.5 ' + (bold ? 'font-bold text-[14px]' : '')}>
      <span className="truncate">{l}</span>
      <span className="tabular-nums whitespace-nowrap">{r}</span>
    </div>
  );
}

Object.assign(window, { PayDrawer });
