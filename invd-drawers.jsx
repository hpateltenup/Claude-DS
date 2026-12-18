// Invoice Detail — drawers: Remove item, Add Inventory, Receipt, Payment, Port correction, eSIM email.
const { VDrawer: IvDrawer, VMessage: IvMessage, VCheckbox: IvCheckbox, VSkeleton: IvSkeleton } = window.QpayDesignSystem_d083ea;

const ivInputCls = (bad) => 'w-full h-11 px-3.5 rounded-xl bg-surface-2 border text-[13px] text-text-1 placeholder:text-text-3 outline-none transition-colors focus:ring-2 ' +
  (bad ? 'border-qp-red focus:ring-[rgba(185,35,29,0.15)]' : 'border-border-soft focus:border-qp-red focus:ring-[rgba(185,35,29,0.12)]');
const IvLabel = ({ children, htmlFor }) => <label htmlFor={htmlFor} className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{children}</label>;
const IvErr = ({ children, id }) => children ? <div id={id} className="text-[11.5px] font-semibold text-qp-red mt-1.5">{children}</div> : null;
const IvRow = ({ l, r, strong, cls = '' }) => (
  <div className={'flex items-baseline justify-between gap-3 py-0.5 ' + cls}>
    <span className={strong ? 'font-bold' : ''}>{l}</span><span className={'tabular-nums whitespace-nowrap ' + (strong ? 'font-bold' : '')}>{r}</span>
  </div>
);

// ── Remove item confirm (PNL:423-466) ──
function RemoveItemDrawer({ item, group, onCancel, onConfirm }) {
  const [cancelAtCricket, setCancel] = React.useState(false);
  const deleteOrderLines = group.length > 1 && item.carrier === 'Cricket' ? group.length : 0;
  const footer = (
    <div className="grid grid-cols-2 gap-2.5">
      <DsBtn label="Cancel" severity="secondary" fluid onClick={onCancel} />
      <DsBtn label="Remove item" severity="danger" fluid onClick={() => onConfirm(cancelAtCricket && deleteOrderLines > 0)} />
    </div>
  );
  return (
    <IvDrawer visible position="right" modal header="Remove this item?" footer={footer} onClose={onCancel} customClass="invd-drawer">
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-border-soft bg-surface-2 px-4 py-3.5">
          <div className="text-[14px] font-semibold text-text-1">{item.skuDesc}</div>
          <div className="text-[12px] text-text-2 mt-1 font-mono tabular-nums">{item.skuCode} · {item.quantity} × {invdFmt(item.unitPrice)} · {invdFmt(invdLineTotal(item))}</div>
        </div>
        {deleteOrderLines > 0 && (
          <>
            <p className="text-[13px] text-text-1 m-0 leading-relaxed">This removes all {deleteOrderLines} lines of this Cricket order, with its eSIM fees and stock devices. The order stays in Pending Orders.</p>
            <label className="flex items-center gap-3 cursor-pointer">
              <IvCheckbox checked={cancelAtCricket} onChange={setCancel} />
              <span className="text-[13px] font-semibold text-text-1">Also cancel this order at Cricket</span>
            </label>
          </>
        )}
        <p className="text-[12.5px] text-text-2 m-0 leading-relaxed">Totals and tax recalculate right away. Items can only be removed while the invoice is a draft.</p>
      </div>
    </IvDrawer>
  );
}

// ── Add Inventory (IAC) ──
function AddInventoryDrawerInv({ onClose, onAdd }) {
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [picked, setPicked] = React.useState(null);
  const [qty, setQty] = React.useState(1);
  const results = q.trim() ? INVD_INVENTORY.filter(i => (i.skuDesc + ' ' + i.skuCode).toLowerCase().includes(q.trim().toLowerCase())) : [];
  const out = picked && picked.available <= 0;
  const qtyErr = !picked || picked.serialized ? null : qty < 1 ? 'Quantity must be at least 1.' : qty > picked.available ? 'Only ' + picked.available + ' in stock.' : null;
  const total = picked ? picked.cost * (picked.serialized ? 1 : qty) : 0;
  const canAdd = picked && !out && !qtyErr;
  const footer = (
    <div className="grid grid-cols-2 gap-2.5">
      <DsBtn label="Cancel" severity="secondary" fluid onClick={onClose} />
      <DsBtn label={'Add · ' + invdFmt(total)} fluid disabled={!canAdd} onClick={() => onAdd(picked, picked.serialized ? 1 : qty)} />
    </div>
  );
  return (
    <IvDrawer visible position="right" modal header="Add Inventory" footer={footer} onClose={onClose} customClass="invd-drawer">
      <div className="relative">
        <IvLabel htmlFor="inv-search">Search inventory</IvLabel>
        <div className="relative">
          <i className="pi pi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-text-3 text-[13px]"></i>
          <input id="inv-search" value={q} onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Search by name or SKU" autoComplete="off"
            className={ivInputCls(false) + ' pl-9'} />
        </div>
        {open && q.trim() && (
          <div className="absolute z-10 left-0 right-0 mt-1.5 rounded-xl border border-border-soft bg-surface shadow-qp-lg overflow-hidden">
            {results.length ? results.map(r => (
              <button key={r.skuCode} onClick={() => { setPicked(r); setQty(1); setOpen(false); setQ(''); }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-surface-2 border-b border-border-soft last:border-b-0">
                <span className="flex-1 min-w-0"><span className="block text-[13px] font-semibold text-text-1 truncate">{r.skuDesc}</span><span className="block text-[11.5px] text-text-3 font-mono">{r.skuCode}</span></span>
                <span className="text-[12.5px] font-mono tabular-nums text-text-1">{invdFmt(r.cost)}</span>
              </button>
            )) : (
              <div className="px-4 py-5 text-center">
                <div className="text-[13px] font-semibold text-text-1">No matching inventory items</div>
                <div className="text-[12px] text-text-2 mt-0.5">Try a different name or SKU.</div>
              </div>
            )}
          </div>
        )}
      </div>
      {picked ? (
        <div className="mt-5 flex flex-col gap-4">
          <div className="rounded-xl border border-border-soft bg-surface-2 px-4 py-3.5 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-semibold text-text-1">{picked.skuDesc}</div>
              <div className="text-[12px] text-text-3 font-mono mt-0.5">{picked.skuCode}</div>
              <div className={'text-[12px] font-semibold mt-1.5 ' + (out ? 'text-qp-red' : 'text-qp-sage')}>{out ? 'Out of stock' : picked.available + ' in stock'}</div>
            </div>
            <span className="text-[14px] font-mono font-bold tabular-nums text-text-1">{invdFmt(picked.cost)}</span>
          </div>
          <div>
            <IvLabel>Quantity</IvLabel>
            <div className="flex items-center gap-2">
              <button disabled={picked.serialized || qty <= 1} onClick={() => setQty(v => v - 1)} aria-label="−" className="w-11 h-11 rounded-xl border border-border-soft bg-surface-2 grid place-items-center text-text-1 disabled:opacity-40"><i className="pi pi-minus text-[12px]"></i></button>
              <input type="number" value={picked.serialized ? 1 : qty} disabled={picked.serialized} onChange={e => setQty(parseInt(e.target.value || '0', 10))}
                className={ivInputCls(!!qtyErr) + ' !w-20 text-center font-mono tabular-nums disabled:opacity-60'} />
              <button disabled={picked.serialized} onClick={() => setQty(v => v + 1)} aria-label="+" className="w-11 h-11 rounded-xl border border-border-soft bg-surface-2 grid place-items-center text-text-1 disabled:opacity-40"><i className="pi pi-plus text-[12px]"></i></button>
            </div>
            <IvErr>{qtyErr}</IvErr>
          </div>
          <div className="px-4 py-3.5 rounded-xl bg-surface-2 border border-border-soft flex items-center justify-between">
            <span className="text-[12px] font-semibold text-text-2">Total</span>
            <span className="text-[20px] font-extrabold font-mono tabular-nums text-text-1">{invdFmt(total)}</span>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-border-strong px-4 py-8 text-center text-[12.5px] text-text-2">Search above to pick an item to add.</div>
      )}
    </IvDrawer>
  );
}

// ── Receipt (RCP) ──
function ReceiptDrawer({ inv, totals, smartPayOn, onClose, onPrint }) {
  const st = inv.invoiceStatusID;
  const sub = inv.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const disc = inv.items.reduce((s, i) => s + (i.discount || 0), 0);
  const change = +(totals.amountPaid - totals.dueToday).toFixed(2); // REC:122-128 — shown only when positive
  const header = <div><div className="text-[16px] font-bold text-text-1 leading-tight">Receipt</div><div className="text-[11.5px] text-text-3 font-mono">#{inv.invoiceID}</div></div>;
  const footer = (
    <div className="grid grid-cols-2 gap-2.5">
      <DsBtn label="Close" severity="secondary" fluid onClick={onClose} />
      <DsBtn label="Print" fluid icon={<i className="pi pi-print"></i>} onClick={onPrint} />
    </div>
  );
  return (
    <IvDrawer visible position="right" modal header={header} footer={footer} onClose={onClose} customClass="invd-drawer">
      <div className="flex flex-col gap-4">
        {(st === 2 || st === 3) && <IvMessage severity="warn" size="small">{invdFmt(totals.balanceDue)} is still owed on this invoice.</IvMessage>}
        {st === 4 && <IvMessage severity="success" size="small" subtitle="Transaction processed successfully">Payment Complete</IvMessage>}
        {st === 6 && <IvMessage severity="info" size="small" subtitle={invdFmt(totals.amountPaid) + ' returned to the original payment method. Nothing is owed and no further payment can be taken.'}>Refunded</IvMessage>}
        <div className="bg-surface-2 border border-dashed border-border-strong rounded-lg p-5 font-mono text-[12px] text-text-1">
          <div className="text-center pb-3 mb-3 border-b border-dashed border-border-strong">
            <div className="text-[13px] font-bold font-sans">{inv.storeName}</div>
            <div className="text-[11px] text-text-3 mt-1">{invdFmtDateTime(inv.createDate)}</div>
          </div>
          {inv.items.map(i => <IvRow key={i.invoiceItemID} l={<span className="truncate">{i.skuDesc}{i.quantity > 1 ? ' ×' + i.quantity : ''}</span>} r={invdFmt(invdLineSubtotal(i))} />)}
          <div className="border-t border-dashed border-border-strong my-3"></div>
          <IvRow l="Subtotal" r={invdFmt(sub)} />
          {disc > 0 && <IvRow l="Discount" r={'−' + invdFmt(disc)} />}
          <IvRow l="Tax" r={invdFmt(totals.tax)} />
          <IvRow l="Total" r={invdFmt(totals.orderTotal)} strong />
          {smartPayOn && totals.leaseFinanced > 0 && <IvRow l="SmartPay lease" r={'−' + invdFmt(totals.leaseFinanced)} cls="text-qp-sage" />}
          {smartPayOn && totals.planFinanced > 0 && <IvRow l="Plan paid through SmartPay" r={'−' + invdFmt(totals.planFinanced)} cls="text-qp-sage" />}
          <IvRow l="Due today" r={invdFmt(totals.dueToday)} strong />
          {totals.payments.length > 0 && <div className="border-t border-dashed border-border-strong my-3"></div>}
          {totals.payments.map((p, k) => <IvRow key={k} l={p.method} r={invdFmt(p.amount)} />)}
          {totals.payments.length > 0 && change > 0 && <IvRow l="Change due" r={invdFmt(change)} />}
          {totals.payments.length > 0 && (
            <>
              <div className="border-t border-dashed border-border-strong my-3"></div>
              <IvRow l="Confirmation" r="QP-7H2K9D" />
              <IvRow l="Reference" r="TXN-55120934" />
            </>
          )}
        </div>
      </div>
    </IvDrawer>
  );
}

// ── Payment (VP / VTL / VPS) ──
const INVD_TERMINALS = [{ id: 'T-4821', friendlyName: 'Counter 1', deviceType: 'Clover Flex' }, { id: 'T-4822', friendlyName: 'Counter 2', deviceType: 'Clover Mini' }];
const INVD_MERCHANT_ID = 'MID-8842137';

function PaymentDrawer({ total, phase, setPhase, items, onClose, onNewSale, onSettled }) {
  const [loadingOpts, setLoadingOpts] = React.useState(phase === 'select');
  const [rows, setRows] = React.useState([{ method: 'cash', amount: '', terminal: '' }]);
  React.useEffect(() => { if (!loadingOpts) return; const t = setTimeout(() => setLoadingOpts(false), 650); return () => clearTimeout(t); }, []);
  React.useEffect(() => {
    if (phase !== 'processing') return;
    const t = setTimeout(() => { setPhase('success'); onSettled(rows); }, 1800);
    return () => clearTimeout(t);
  }, [phase]);

  const amt = (r) => parseFloat(r.amount) || 0;
  const sum = rows.reduce((s, r) => s + amt(r), 0);
  const cardIdx = rows.findIndex(r => r.method === 'card');
  const errs = rows.map((r, i) => {
    const e = {};
    if (r.amount !== '' && !(amt(r) > 0)) e.amount = 'Enter an amount greater than $0.';
    if (r.method === 'card') {
      const others = rows.reduce((s, x, j) => j === i ? s : s + amt(x), 0);
      if (amt(r) > Math.max(total - others, 0) + 0.001) e.amount = 'A card payment can\u2019t be more than the balance due.';
      if (!r.terminal && r.amount !== '') e.terminal = 'Choose the card reader for this payment.';
    }
    return e;
  });
  const anyErr = errs.some(e => e.amount || e.terminal) || rows.some(r => !(amt(r) > 0));
  const short = sum < total - 0.001;
  const cashOver = Math.max(sum - total, 0);
  const canSettle = phase === 'select' && !anyErr && !short;
  const set = (i, patch) => setRows(rs => rs.map((r, j) => j === i ? { ...r, ...patch } : r));
  const remainingFor = (i) => Math.max(total - rows.reduce((s, x, j) => j === i ? s : s + amt(x), 0), 0);
  const termOf = (id) => INVD_TERMINALS.find(t => t.id === id);
  const cardTerm = cardIdx >= 0 ? termOf(rows[cardIdx].terminal) : null;
  const termName = cardTerm ? cardTerm.friendlyName : INVD_TERMINALS[0].friendlyName;
  const busy = phase === 'processing';

  const tiles = [
    { id: 'cash', label: 'Cash', icon: 'pi pi-wallet', on: true },
    { id: 'card', label: 'Credit Card', icon: 'pi pi-credit-card', on: true },
    { id: 'x-card', label: 'Card', icon: 'pi pi-id-card', on: false },
    { id: 'x-tap', label: 'Tap', icon: 'pi pi-wifi', on: false },
    { id: 'x-qr', label: 'QR', icon: 'pi pi-qrcode', on: false },
  ];
  const last = rows.length - 1;

  let body;
  if (phase === 'success') {
    body = (
      <div className="flex flex-col gap-5">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-qp-sage text-white grid place-items-center shadow-[0_0_0_8px_rgba(22,139,106,0.12)]"><i className="pi pi-check text-[26px]"></i></div>
          <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0">Payment Complete</h2>
          <p className="text-[13px] text-text-2 mt-1.5 mb-0">Transaction processed successfully</p>
        </div>
        <div className="bg-surface-2 border border-dashed border-border-strong rounded-lg p-5 font-mono text-[12px] text-text-1">
          {items.map(i => <IvRow key={i.invoiceItemID} l={<span className="truncate">{i.skuDesc}</span>} r={invdFmt(invdLineTotal(i))} />)}
          <div className="border-t border-dashed border-border-strong my-3"></div>
          {rows.filter(r => amt(r) > 0).map((r, k) => <IvRow key={k} l={r.method === 'card' ? 'Credit Card' : 'Cash'} r={invdFmt(amt(r))} />)}
          <IvRow l="Change" r={invdFmt(cashOver)} />
          <div className="border-t border-dashed border-border-strong my-3"></div>
          <IvRow l="Confirmation" r="QP-7H2K9D" />
        </div>
      </div>
    );
  } else if (phase === 'unknown' || phase === 'finalization-pending') {
    const unknown = phase === 'unknown';
    body = (
      <div className="flex flex-col gap-5">
        <div className="text-center pt-4">
          <div className={'w-14 h-14 mx-auto mb-3 rounded-full grid place-items-center ' + (unknown ? 'bg-qp-yellow/20 text-[#8A6A00]' : 'bg-qp-red/10 text-qp-red')}><i className="pi pi-exclamation-triangle text-[22px]"></i></div>
          <h4 className="text-[17px] font-bold text-text-1 m-0">{unknown ? 'We couldn\u2019t confirm this payment' : 'Payment taken, sale not finalized'}</h4>
          <p className="text-[13px] text-text-2 mt-2 mb-0 leading-relaxed max-w-[36ch] mx-auto">{unknown
            ? 'The payment may have gone through. Check ' + termName + ' before collecting payment again.'
            : 'The payment was received but the sale could not be completed. Do not collect payment again. Report reference TXN-55120934 so it can be finished.'}</p>
        </div>
      </div>
    );
  } else if (busy) {
    body = (
      <div className="bg-surface-2 border border-border-soft rounded-2xl py-10 px-5 text-center">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-qp-red/10 text-qp-red grid place-items-center animate-pulse"><i className={(cardIdx >= 0 ? 'pi pi-credit-card' : 'pi pi-wallet') + ' text-[22px]'}></i></div>
        <h4 className="text-[15px] font-bold text-text-1 m-0">Processing…</h4>
        <p className="text-[12px] text-text-2 mt-1 mb-0">{cardIdx >= 0 ? 'Waiting on ' + termName + ' — follow the prompts on the reader' : 'Authorizing with issuer'}</p>
      </div>
    );
  } else if (loadingOpts) {
    body = (
      <div aria-label="Loading payment options" role="status" className="flex flex-col gap-3">
        <div className="grid grid-cols-5 gap-2">{[0, 1, 2, 3, 4].map(i => <IvSkeleton key={i} height="64px" borderRadius="12px" />)}</div>
        <IvSkeleton height="56px" borderRadius="12px" /><IvSkeleton height="120px" borderRadius="12px" />
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-5 gap-2">
          {tiles.map(m => {
            const active = m.on && rows[last].method === m.id;
            return (
              <button key={m.id} disabled={!m.on} title={m.on ? undefined : 'Not available for this sale'}
                onClick={() => m.on && !(m.id === 'card' && cardIdx >= 0 && cardIdx !== last) && set(last, { method: m.id })}
                className={'flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl border transition-all disabled:opacity-40 disabled:cursor-not-allowed ' +
                  (active ? 'bg-highlight border-qp-red text-text-1 shadow-qp-sm' : 'bg-surface-2 border-border-soft text-text-2 hover:border-border-strong hover:text-text-1')}>
                <i className={m.icon + ' text-[18px]'}></i><span className="text-[10.5px] font-semibold leading-none text-center">{m.label}</span>
              </button>
            );
          })}
        </div>
        <div className="text-center">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Amount Due</div>
          <div className="text-[40px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{invdFmt(total)}</div>
        </div>
        <div className="flex flex-col gap-3">
          {rows.map((r, i) => {
            const e = errs[i];
            const cardTaken = cardIdx >= 0 && cardIdx !== i;
            return (
              <div key={i} className="rounded-xl border border-border-soft bg-surface-2 p-3.5 flex flex-col gap-3">
                <div className="flex bg-surface border border-border-soft rounded-lg p-1 gap-0.5 w-full">
                  {[['cash', 'Cash'], ['card', 'Credit Card']].map(([id, label]) => {
                    const dis = id === 'card' && cardTaken;
                    return (
                      <button key={id} disabled={dis} title={dis ? 'Only one card payment per sale.' : undefined} onClick={() => set(i, { method: id })}
                        className={'flex-1 h-9 rounded-md text-[12.5px] font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed ' + (r.method === id ? 'bg-text-1 text-bg' : 'text-text-2 hover:text-text-1')}>{label}</button>
                    );
                  })}
                </div>
                <div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-3 font-mono text-[14px]">$</span>
                      <input inputMode="decimal" value={r.amount} placeholder="0.00" aria-invalid={!!e.amount} aria-describedby={e.amount ? 'tender-err-' + i : undefined}
                        onChange={ev => { const v = ev.target.value.replace(/[^0-9.]/g, ''); const m = v.match(/^(\d{0,10})(\.\d{0,2})?/); set(i, { amount: m ? m[1] + (m[2] || '') : '' }); }}
                        className={ivInputCls(!!e.amount) + ' pl-7 font-mono tabular-nums text-[15px] font-semibold bg-surface'} />
                    </div>
                    <DsBtn label="Exact amount" severity="secondary" onClick={() => set(i, { amount: remainingFor(i).toFixed(2) })} />
                  </div>
                  <IvErr id={'tender-err-' + i}>{e.amount}</IvErr>
                </div>
                {r.method === 'card' && (
                  <div>
                    <select aria-label={'Card reader for payment ' + (i + 1)} value={r.terminal} onChange={ev => set(i, { terminal: ev.target.value })}
                      className={ivInputCls(!!e.terminal) + ' bg-surface font-semibold'}>
                      <option value="">Select a terminal…</option>
                      {INVD_TERMINALS.map(t => <option key={t.id} value={t.id}>{t.friendlyName} · {t.deviceType}</option>)}
                    </select>
                    <IvErr>{e.terminal}</IvErr>
                  </div>
                )}
                {rows.length > 1 && <div className="flex justify-end"><DsBtn label="Remove" severity="secondary" variant="text" size="small" onClick={() => setRows(rs => rs.filter((_, j) => j !== i))} /></div>}
              </div>
            );
          })}
          {cardIdx >= 0 && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-surface border border-border-soft">
              <span className="text-[11px] text-text-3 uppercase tracking-wider font-semibold">Merchant ID</span>
              <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums">{INVD_MERCHANT_ID}</span>
            </div>
          )}
          <DsBtn label="Add another payment" severity="secondary" icon={<i className="pi pi-plus"></i>} onClick={() => setRows(rs => [...rs, { method: 'cash', amount: '', terminal: '' }])} />
        </div>
        {short && sum > 0 && (
          <IvMessage severity="warn" size="small" subtitle={'Partial payment isn\u2019t supported on this invoice; collect the full ' + invdFmt(total) + ' to continue.'}>Balance remaining — full payment required.</IvMessage>
        )}
        <div className="rounded-xl border border-border-soft bg-surface px-4 py-3 text-[13px] text-text-1 flex flex-col gap-1">
          <IvRow l="Amount paid" r={invdFmt(sum)} />
          <IvRow l={short ? 'Balance remaining' : 'Balance due'} r={invdFmt(Math.max(total - sum, 0))} strong />
          {cashOver > 0 && <IvRow l="Change due" r={invdFmt(cashOver)} cls="text-qp-sage" strong />}
        </div>
      </div>
    );
  }
  const footer = phase === 'success' ? <DsBtn label="New Sale" fluid size="large" onClick={onNewSale} />
    : phase === 'unknown' || phase === 'finalization-pending' ? <DsBtn label="Close" severity="secondary" fluid onClick={onClose} />
    : !busy && !loadingOpts ? <DsBtn label={'Charge ' + invdFmt(total)} fluid size="large" disabled={!canSettle} onClick={() => setPhase('processing')} /> : null;
  return (
    <IvDrawer visible position="right" modal header={phase === 'success' ? 'Payment Approved' : 'Payment'} footer={footer ? <div className="flex flex-col">{footer}</div> : undefined} onClose={() => { if (!busy) onClose(); }} customClass={'invd-drawer' + (busy ? ' invd-no-close' : '')}>
      {body}
    </IvDrawer>
  );
}

// ── Port correction (PORT) ──
const INVD_PORT_FIELDS = {
  '2010': ['currentAccountNumber', 'Account number with current carrier'], '2011': ['currentMin', 'Current mobile number'],
  '2012': ['currentAccountSecret', 'Account PIN or password'], '2013': ['currentServiceProvider', 'Current carrier'], '2014': ['city', 'City'],
  '2015': ['zipcode', 'ZIP code'], '2016': ['stateOrProvince', 'State'], '2017': ['street1', 'Street address'], '2018': ['FIRSTNAME', 'First name'],
  '2019': ['LASTNAME', 'Last name'], '2020': ['numberTransferPin', 'Number transfer PIN'],
};
const INVD_STATES = [['Alabama','AL'],['Alaska','AK'],['Arizona','AZ'],['Arkansas','AR'],['California','CA'],['Colorado','CO'],['Connecticut','CT'],['Delaware','DE'],['District of Columbia','DC'],['Florida','FL'],['Georgia','GA'],['Hawaii','HI'],['Idaho','ID'],['Illinois','IL'],['Indiana','IN'],['Iowa','IA'],['Kansas','KS'],['Kentucky','KY'],['Louisiana','LA'],['Maine','ME'],['Maryland','MD'],['Massachusetts','MA'],['Michigan','MI'],['Minnesota','MN'],['Mississippi','MS'],['Missouri','MO'],['Montana','MT'],['Nebraska','NE'],['Nevada','NV'],['New Hampshire','NH'],['New Jersey','NJ'],['New Mexico','NM'],['New York','NY'],['North Carolina','NC'],['North Dakota','ND'],['Ohio','OH'],['Oklahoma','OK'],['Oregon','OR'],['Pennsylvania','PA'],['Rhode Island','RI'],['South Carolina','SC'],['South Dakota','SD'],['Tennessee','TN'],['Texas','TX'],['Utah','UT'],['Vermont','VT'],['Virginia','VA'],['Washington','WA'],['West Virginia','WV'],['Wisconsin','WI'],['Wyoming','WY']];

function PortCorrectionDrawer({ errors, onCancel, onSubmitted }) {
  const codes = [...new Set(errors.map(e => e.code))].filter(c => INVD_PORT_FIELDS[c]);
  const [vals, setVals] = React.useState({});
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState(null);
  const complete = codes.every(c => (vals[c] || '').trim());
  const submit = () => { setSubmitting(true); setError(null); setTimeout(() => { setSubmitting(false); onSubmitted(); }, 1100); };
  const footer = (
    <div className="grid grid-cols-2 gap-2.5">
      <DsBtn label="Cancel" severity="secondary" fluid onClick={onCancel} />
      <DsBtn label="Resubmit port order" fluid disabled={!complete} loading={submitting} onClick={submit} />
    </div>
  );
  return (
    <IvDrawer visible position="right" modal header="Correct port information" footer={footer} onClose={onCancel} customClass="invd-drawer">
        <p className="text-[13px] text-text-2 m-0 mb-4 leading-relaxed">The current carrier rejected these details. Correct them and resubmit the port order.</p>
        <div className="flex flex-col gap-4">
          {codes.map(c => {
            const [name, label] = INVD_PORT_FIELDS[c];
            return (
              <div key={c}>
                <IvLabel htmlFor={'port-' + name}>{label}</IvLabel>
                {c === '2016' ? (
                  <select id={'port-' + name} value={vals[c] || ''} onChange={e => setVals(v => ({ ...v, [c]: e.target.value }))} className={ivInputCls(false)}>
                    <option value="">Select a state</option>
                    {INVD_STATES.map(([n, code]) => <option key={code} value={code}>{n}</option>)}
                  </select>
                ) : (
                  <input id={'port-' + name} value={vals[c] || ''} onChange={e => setVals(v => ({ ...v, [c]: e.target.value }))} className={ivInputCls(false)} />
                )}
              </div>
            );
          })}
        </div>
        {error && <div className="mt-4"><IvMessage severity="error" size="small">{error}</IvMessage></div>}
    </IvDrawer>
  );
}

// ── Cricket eSIM QR email (QR) ──
function EsimEmailDrawer({ onCancel, onSent, defaultEmail = '' }) {
  const [email, setEmail] = React.useState(defaultEmail);
  const [sending, setSending] = React.useState(false);
  const invalid = email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const send = () => { setSending(true); setTimeout(() => { setSending(false); onSent(email); }, 900); };
  const footer = (
    <div className="grid grid-cols-2 gap-2.5">
      <DsBtn label="Cancel" severity="secondary" fluid onClick={onCancel} />
      <DsBtn label="Send" fluid disabled={!email || invalid} loading={sending} onClick={send} />
    </div>
  );
  return (
    <IvDrawer visible position="right" modal header="Email the eSIM QR code" footer={footer} onClose={onCancel} customClass="invd-drawer">
      <IvLabel htmlFor="esim-email">Customer email</IvLabel>
      <input id="esim-email" type="email" autoFocus value={email} aria-invalid={invalid} aria-describedby="esim-email-hint" onChange={e => setEmail(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && email && !invalid && !sending) send(); }} placeholder="name@example.com" className={ivInputCls(invalid)} />
      {invalid ? <IvErr id="esim-email-hint">Enter a valid email address.</IvErr> : <p id="esim-email-hint" className="text-[12px] text-text-3 mt-1.5 mb-0 leading-relaxed">The customer gets the QR code and install steps. It works once per device.</p>}
    </IvDrawer>
  );
}

Object.assign(window, { RemoveItemDrawer, AddInventoryDrawerInv, ReceiptDrawer, PaymentDrawer, PortCorrectionDrawer, EsimEmailDrawer });
