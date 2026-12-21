// Invoice detail + payment — POS model: drawers for flows, modals for confirmations only.
// Preserves business rules: payment methods only for status 1/2/3 with non-zero total;
// SmartPay readiness gate (agreement + funding); underpayment hard-blocked; overpayment
// allowed (change due shown); carrier items activate FIRST, pay + commit LAST.

const { useState: useInvD, useMemo: useMemoInvD } = React;

const INV_TERMINALS = ['Counter 1 · T-4821', 'Counter 2 · T-4822', 'Back office · T-4830'];
const INV_TYPE_LABEL = { device: 'Device', accessory: 'Accessory', service_plan: 'Service plan', carrier_service: 'Carrier service' };

// ── Editable inline field (Name / Notes) ─────────────────────────────
function InvInlineEdit({ label, value, placeholder, multiline, onSave, hint }) {
  const [editing, setEditing] = useInvD(false);
  const [draft, setDraft] = useInvD(value || '');
  const start = () => { setDraft(value || ''); setEditing(true); };
  const commit = () => {
    const v = (draft || '').trim();
    if (!multiline && !v) { setEditing(false); return; }   // non-empty hint; never blocks save of notes
    if (v !== (value || '')) onSave(v);
    setEditing(false);
  };
  if (!editing) {
    return (
      <div className="group flex items-start justify-between gap-3 py-2.5 border-b border-border-soft last:border-0">
        <div className="min-w-0">
          <div className="text-[11px] text-text-3 mb-0.5">{label}</div>
          <div className={`text-[12.5px] ${value ? 'text-text-1 font-semibold' : 'text-text-3 italic font-normal'} whitespace-pre-wrap break-words`}>{value || placeholder}</div>
        </div>
        <button onClick={start} className="flex-shrink-0 h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-transparent text-text-3 text-[11px] font-bold hover:border-border-soft hover:bg-surface-2 hover:text-qp-red transition-colors">
          <span className="w-3.5 h-3.5 inline-flex">{Icon.edit}</span>Edit
        </button>
      </div>
    );
  }
  return (
    <div className="py-2.5 border-b border-border-soft last:border-0">
      <FieldLabel>{label}</FieldLabel>
      {multiline ? (
        <textarea value={draft} maxLength={280} onChange={e => setDraft(e.target.value)} rows={3}
          className="w-full px-3 py-2.5 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors resize-none" placeholder={placeholder} />
      ) : (
        <FieldInput value={draft} placeholder={placeholder} onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false); }} />
      )}
      <div className="flex items-center gap-2 mt-2">
        <span className="text-[11px] text-text-3 flex-1">{multiline ? '' : (hint || 'Press Enter to save')}</span>
        <BtnGhost onClick={() => setEditing(false)} className="!h-9 !px-3">Cancel</BtnGhost>
        <BtnPrimary onClick={commit} className="!h-9 !px-3.5" disabled={!multiline && !draft.trim()}>Save</BtnPrimary>
      </div>
    </div>
  );
}

// ── Item card ────────────────────────────────────────────────────────
function InvItemCard({ it, paid, smartPayOn, financedOn, onDelete }) {
  const on = financedOn[it.invoiceItemID] !== false;
  const [, setVzTick] = React.useState(0);
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl px-4 py-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-[13px] font-bold text-text-1">{it.invoiceItemDesc}</span>
            {it.vz && <span className={'text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ' + (it.vz.awaiting ? 'bg-qp-yellow/15 text-[#8A6A00]' : it.vz.voided ? 'tint-red text-qp-red' : 'bg-qp-sage/10 text-qp-sage')}>{it.vz.awaiting ? 'Awaiting funds' : it.vz.voided ? 'Voided' : 'Funded'}</span>}
            {smartPayOn && on && it.item_type !== 'service_plan' && (
              <span className="inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-qp-moss/12 text-qp-moss">
                <span className="w-3 h-3 inline-flex">{Icon.shield}</span>SmartPay
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 mt-1 text-[11px] text-text-3">
            <span className="font-mono">{it.skuCode}</span>
            <span className="text-border-strong">|</span>
            <span>{INV_TYPE_LABEL[it.item_type] || 'Item'}</span>
            {it.carrier && <><span className="text-border-strong">|</span><span>{INV_CARRIERS[it.carrier]}</span></>}
          </div>
          {it.serialNumber && <div className="text-[11px] text-text-2 mt-1.5">ESN / IMEI <span className="font-mono tabular-nums font-semibold text-text-1">{it.serialNumber}</span></div>}
        </div>
        <div className="flex items-start gap-2.5 flex-shrink-0">
          <div className="text-right">
            <div className="text-[14px] font-bold text-text-1 font-mono tabular-nums">{INV_FMT(it.lineTotal)}</div>
            <div className="text-[10.5px] text-text-3 tabular-nums mt-0.5">{it.quantity} × {INV_FMT(it.unitPrice)}{it.discount ? ` − ${INV_FMT(it.discount)}` : ''}{it.tax ? ` + ${INV_FMT(it.tax)} tax` : ''}</div>
          </div>
          {onDelete && (
            <button onClick={onDelete} title={`Remove ${it.invoiceItemDesc}`} aria-label={`Remove ${it.invoiceItemDesc}`}
              className="w-8 h-8 grid place-items-center rounded-lg border border-border-soft text-text-3 hover:text-qp-red hover:tint-red hover:border-[rgba(185,35,29,0.28)] transition-colors">
              <span className="w-4 h-4 inline-flex">{Icon.trash}</span>
            </button>
          )}
        </div>
      </div>

      {it.vz && <VZFundingPanel vz={it.vz} onChange={() => setVzTick(n => n + 1)} />}
      {paid && it.carrier && !it.vz && (
        <div className="mt-3 pt-3 border-t border-dashed border-border-strong grid grid-cols-2 gap-y-1.5 text-[11px]">
          <span className="text-text-3">Confirmation</span><span className="text-right font-mono font-semibold text-text-1 tabular-nums">QP{it.invoiceItemID}8420</span>
          <span className="text-text-3">Phone</span><span className="text-right font-mono font-semibold text-text-1 tabular-nums">(602) 555-0142</span>
          <span className="text-text-3">Service through</span><span className="text-right font-semibold text-text-1">Aug 29, 2026</span>
        </div>
      )}
    </div>
  );
}

// ── SmartPay: house POS cart control pill + shared SPDLeaseDrawer ─────
// Reuses the same lease drawer the QPAY POS cart uses (smartpay-cart-drawer.jsx)
// so invoice financing and cart financing behave and read identically.
function InvSmartPayControl({ sp, stepIndex, financedTotal, financedCount, onOpen, onResign, settled }) {
  const active = stepIndex >= 2, sent = stepIndex === 1;
  if (settled) {
    return (
      <div className="flex items-center gap-2.5 px-3.5 h-11 rounded-full border border-border-soft bg-surface-2">
        <span className="inline-flex text-text-3 flex-shrink-0" style={{ width: 16, height: 16 }}>{Icon.shield}</span>
        <span className="text-[12.5px] font-semibold text-text-2">SmartPay lease · {active ? 'active' : sent ? 'agreement pending' : 'not started'}</span>
        <div className="flex-1" />
        <span className="text-[12.5px] font-bold text-text-1 font-mono tabular-nums">{INV_FMT(financedTotal)}</span>
      </div>
    );
  }
  return (
    <div className="grid gap-2.5">
      {sp.uiState.requiresResign && (
        <div className="flex items-start gap-3 px-3.5 py-3 rounded-xl bg-qp-yellow/15 border border-qp-yellow/45">
          <span className="inline-flex text-[#8A6A00] flex-shrink-0 mt-0.5" style={{ width: 18, height: 18 }}>{Icon.warning}</span>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-bold text-text-1">Re-signature required</div>
            <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">The cart changed after the agreement was sent. Resend it to the customer to continue.</p>
          </div>
          <BtnPrimary onClick={onResign} className="!h-9 !px-3 flex-shrink-0">Resend</BtnPrimary>
        </div>
      )}
      <button onClick={onOpen}
        className={'w-full flex items-center justify-center gap-2 h-11 rounded-full border text-[13px] font-semibold transition-colors ' + (sent ? 'border-qp-yellow/60 text-[#8A6A00] bg-qp-yellow/[0.06] hover:bg-qp-yellow/20' : 'border-qp-sage/60 text-qp-sage bg-surface hover:bg-qp-sage/[0.06]')}>
        <span className={'w-2 h-2 rounded-full ' + (sent ? 'bg-qp-yellow' : 'bg-qp-sage')} />
        {active
          ? `SmartPay lease · ${financedCount} item${financedCount > 1 ? 's' : ''} · ${INV_FMT(financedTotal)}`
          : sent
            ? 'SmartPay · waiting for customer signature'
            : `Lease with SmartPay · Available ${INV_FMT(Math.max(0, sp.approvedAmount - financedTotal))}`}
      </button>
    </div>
  );
}

// ── Payment drawer (splits, live balance, change due) ─────────────────
function InvPayDrawer({ inv, total, cloverEnabled, hasCarrier, onClose, onCharge }) {
  const [splits, setSplits] = useInvD([{ id: 1, type: 'cash', amount: total.toFixed(2), terminal: INV_TERMINALS[0] }]);
  const [confirm, setConfirm] = useInvD(false);
  const set = (id, patch) => setSplits(a => a.map(s => s.id === id ? { ...s, ...patch } : s));
  const addSplit = () => setSplits(a => {
    const paid = a.reduce((s, x) => s + (parseFloat(x.amount) || 0), 0);
    return [...a, { id: Date.now(), type: cloverEnabled ? 'creditClover' : 'cash', amount: Math.max(0, +(total - paid).toFixed(2)).toFixed(2), terminal: INV_TERMINALS[0] }];
  });
  const removeSplit = (id) => setSplits(a => a.length > 1 ? a.filter(s => s.id !== id) : a);

  const amtOk = (s) => /^\d+(\.\d{1,2})?$/.test(s.amount || '') && parseFloat(s.amount) > 0;
  const splitValid = (s) => amtOk(s) && (s.type !== 'creditClover' || (s.terminal && INV_TERMINALS.includes(s.terminal)));
  const paid = +splits.reduce((s, x) => s + (parseFloat(x.amount) || 0), 0).toFixed(2);
  const balanceDue = +(total - paid).toFixed(2);
  const changeDue = Math.max(0, +(paid - total).toFixed(2));
  const covered = balanceDue <= 0.001;
  const allValid = splits.every(splitValid);
  const canCharge = total === 0 || (covered && allValid);
  const methodLabel = splits.length > 1 ? 'split payment' : splits[0].type === 'cash' ? 'Cash' : 'Clover terminal';

  const amtField = (s) => (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-text-3">$</span>
      <input value={s.amount} inputMode="decimal" aria-label="Amount"
        onChange={e => { let v = e.target.value.replace(/[^0-9.]/g, ''); const p = v.split('.'); if (p.length > 2) v = p[0] + '.' + p.slice(1).join(''); if (p[1]) v = p[0] + '.' + p[1].slice(0, 2); set(s.id, { amount: v }); }}
        className={'w-full h-11 pl-7 pr-3 bg-surface border rounded-lg text-[15px] font-semibold font-mono tabular-nums text-text-1 outline-none focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors ' + (s.amount && !amtOk(s) ? 'border-qp-red' : 'border-border-soft focus:border-qp-red')} />
    </div>
  );

  return (
    <>
      <InvDrawer title="Take payment" sub={`Invoice #${inv.invoiceID} · ${inv.title}`} onClose={onClose} width={500}
        footer={<>
          <BtnGhost onClick={onClose}>Cancel</BtnGhost>
          <div className="flex-1" />
          <BtnPrimary disabled={!canCharge} onClick={() => setConfirm(true)} className="inline-flex items-center">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.card}</span>Charge {INV_FMT(paid || total)}
          </BtnPrimary>
        </>}>
        <div className="text-center bg-surface-2 border border-border-soft rounded-xl py-5 px-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Due today</div>
          <div className="text-[36px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{INV_FMT(total)}</div>
        </div>

        <SectionLabel className="mt-5 mb-2.5">Payment method{splits.length > 1 ? 's' : ''}</SectionLabel>
        <div className="grid gap-2.5">
          {splits.map((s, i) => (
            <div key={s.id} className="bg-surface-2 border border-border-soft rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-3">Payment {i + 1}</span>
                {splits.length > 1 && (
                  <button onClick={() => removeSplit(s.id)} className="h-7 px-2 inline-flex items-center gap-1 rounded-md text-[11px] font-bold text-text-3 hover:text-qp-red hover:tint-red transition-colors">
                    <span className="w-3.5 h-3.5 inline-flex">{Icon.delete}</span>Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[{ id: 'cash', label: 'Cash', icon: Icon.cash }, ...(cloverEnabled ? [{ id: 'creditClover', label: 'Clover', icon: Icon.card }] : [])].map(m => {
                  const on = s.type === m.id;
                  return (
                    <button key={m.id} onClick={() => set(s.id, { type: m.id })}
                      className={'flex items-center gap-2 px-3 h-11 rounded-lg border transition-all ' + (on ? 'bg-highlight border-qp-red text-text-1 shadow-qp-sm' : 'bg-surface border-border-soft text-text-2 hover:border-border-strong hover:text-text-1')}>
                      <span className="w-4.5 h-4.5 inline-flex" style={{ width: 18, height: 18 }}>{m.icon}</span>
                      <span className="text-[12px] font-bold">{m.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className={'grid gap-2.5 mt-2.5 ' + (s.type === 'creditClover' ? 'grid-cols-2' : 'grid-cols-1')}>
                <div>
                  <FieldLabel>Amount</FieldLabel>
                  {amtField(s)}
                  {s.amount && !amtOk(s) && <div className="text-[11px] font-semibold text-qp-red mt-1.5">Enter an amount greater than $0.00 with up to 2 decimals.</div>}
                </div>
                {s.type === 'creditClover' && (
                  <div>
                    <FieldLabel>Terminal</FieldLabel>
                    <select value={s.terminal} onChange={e => set(s.id, { terminal: e.target.value })}
                      className="w-full h-11 px-3 bg-surface border border-border-soft rounded-lg text-[12.5px] text-text-1 outline-none focus:border-qp-red transition-colors">
                      {INV_TERMINALS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 mt-2.5">
          <button onClick={addSplit} className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border-strong text-text-2 text-[11.5px] font-bold hover:border-qp-red hover:text-qp-red transition-colors">
            <span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add another payment
          </button>
          <div className="flex-1" />
          <button onClick={() => setSplits(a => a.map((s, i) => i === 0 ? { ...s, amount: Math.max(0, total).toFixed(2) } : s).slice(0, 1))}
            className="h-9 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[11.5px] font-bold hover:text-text-1 hover:border-border-strong transition-colors">Exact amount</button>
        </div>

        <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4">
          <div className="flex items-center justify-between text-[12.5px] py-1"><span className="text-text-2">Amount paid</span><span className="font-semibold text-text-1 font-mono tabular-nums">{INV_FMT(paid)}</span></div>
          <div className="flex items-center justify-between text-[12.5px] py-1 pt-2 mt-1 border-t border-border-soft">
            <span className="font-bold text-text-1">{covered ? 'Balance due' : 'Balance remaining'}</span>
            <span className={'text-[16px] font-extrabold font-mono tabular-nums ' + (covered ? 'text-qp-green' : 'text-qp-red')}>{INV_FMT(Math.max(0, balanceDue))}</span>
          </div>
          {changeDue > 0 && (
            <div className="flex items-center justify-between px-3 py-2.5 mt-2.5 rounded-lg bg-qp-sage/10 border border-qp-sage/30">
              <span className="text-[11.5px] font-bold uppercase tracking-wider text-qp-sage">Change due</span>
              <span className="text-[18px] font-extrabold text-qp-sage font-mono tabular-nums">{INV_FMT(changeDue)}</span>
            </div>
          )}
          {!covered && (
            <div className="flex items-start gap-2.5 px-3 py-2.5 mt-2.5 rounded-lg tint-red-soft border brd-red">
              <span className="w-4 h-4 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
              <p className="text-[11.5px] text-text-1 m-0 leading-snug"><strong>Balance remaining — full payment required.</strong> Partial payment isn't supported on this invoice; collect the full {INV_FMT(total)} to continue.</p>
            </div>
          )}
        </div>
      </InvDrawer>

      {confirm && (
        <InvModal title={`Charge ${INV_FMT(paid)}?`} sub={`Invoice #${inv.invoiceID} · ${inv.title}`} onClose={() => setConfirm(false)}
          footer={<>
            <BtnGhost onClick={() => setConfirm(false)}>Go back</BtnGhost>
            <div className="flex-1" />
            <BtnPrimary onClick={() => { setConfirm(false); onCharge(splits, { paid, changeDue }); }}>Confirm charge</BtnPrimary>
          </>}>
          <p className="text-[13px] text-text-1 m-0 leading-relaxed">This commits <strong>{INV_FMT(paid)}</strong> to <strong>{methodLabel}</strong>{changeDue > 0 ? <> and records <strong>{INV_FMT(changeDue)}</strong> change due to the customer</> : null}.</p>
          <div className="mt-4 bg-surface-2 border border-border-soft rounded-xl p-4 grid gap-1.5">
            {splits.map((s, i) => (
              <div key={s.id} className="flex items-center justify-between text-[12.5px]">
                <span className="text-text-2">{s.type === 'cash' ? 'Cash' : `Clover · ${s.terminal}`}</span>
                <span className="font-semibold text-text-1 font-mono tabular-nums">{INV_FMT(parseFloat(s.amount) || 0)}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2.5 mt-1 border-t border-border-soft">
              <span className="text-[12.5px] font-bold text-text-1">Total charged</span>
              <span className="text-[15px] font-extrabold text-text-1 font-mono tabular-nums">{INV_FMT(paid)}</span>
            </div>
          </div>
          {inv.items.some(i => i.carrier || i.paymentRequest) && (
            <p className="text-[11.5px] text-text-3 mt-3 mb-0 leading-snug">{hasCarrier ? 'Carrier lines activate first' : 'The payment request is submitted first'} — payment finalizes only after every step succeeds.</p>
          )}
        </InvModal>
      )}
    </>
  );
}

// ── Post-payment activation drawer ───────────────────────────────────
function InvActivationDrawer({ inv, amount, onClose, onFinalized, onReceipt }) {
  const targets = inv.items.filter(i => i.carrier || i.paymentRequest);
  const [states, setStates] = useInvD(targets.map(() => 'queued'));
  const [phase, setPhase] = useInvD('running');   // running | failed | paying | done
  const [attempt, setAttempt] = useInvD(0);

  const run = (indexes, attemptNo) => {
    setPhase('running');
    setStates(prev => prev.map((s, i) => indexes.includes(i) ? 'working' : s));
    indexes.forEach((idx, k) => {
      setTimeout(() => {
        // Deterministic demo failure: SmartPay invoices fail their last carrier line on the first pass.
        const willFail = attemptNo === 0 && inv.smartPay && idx === targets.length - 1;
        setStates(prev => {
          const next = prev.map((s, i) => i === idx ? (willFail ? 'error' : 'ok') : s);
          if (next.every(s => s === 'ok' || s === 'error')) {
            setTimeout(() => {
              if (next.some(s => s === 'error')) setPhase('failed');
              else { setPhase('paying'); setTimeout(() => { setPhase('done'); onFinalized(); }, 1300); }
            }, 250);
          }
          return next;
        });
      }, 700 + k * 650);
    });
  };
  React.useEffect(() => { run(targets.map((_, i) => i), 0); }, []);

  const retry = () => { const next = attempt + 1; setAttempt(next); run(states.map((s, i) => s === 'error' ? i : -1).filter(i => i >= 0), next); };
  const failedCount = states.filter(s => s === 'error').length;

  const dot = (s) => s === 'ok' ? <span className="w-6 h-6 rounded-full bg-qp-sage text-white grid place-items-center flex-shrink-0"><span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span></span>
    : s === 'error' ? <span className="w-6 h-6 rounded-full bg-qp-red text-white grid place-items-center flex-shrink-0"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span></span>
      : s === 'working' ? <span className="w-6 h-6 rounded-full border-2 border-border-soft border-t-qp-red animate-spin flex-shrink-0" />
        : <span className="w-6 h-6 rounded-full bg-surface-2 border border-border-soft flex-shrink-0" />;

  return (
    <InvDrawer title={targets.some(t => t.carrier) ? 'Activating lines' : 'Submitting payment request'} sub={`Invoice #${inv.invoiceID} · payment finalizes after all steps succeed`} onClose={phase === 'done' ? onClose : undefined} width={500}
      footer={phase === 'done' ? (
        <>
          <BtnGhost onClick={() => onReceipt()}>View receipt</BtnGhost>
          <div className="flex-1" />
          <BtnPrimary onClick={onClose}>Done</BtnPrimary>
        </>
      ) : phase === 'failed' ? (
        <>
          <BtnGhost onClick={onClose}>Close</BtnGhost>
          <div className="flex-1" />
          <BtnPrimary onClick={retry} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.refill}</span>Retry {failedCount} failed</BtnPrimary>
        </>
      ) : (
        <span className="text-[11.5px] text-text-3 mx-auto">Keep this open until {targets.some(t => t.carrier) ? 'activation' : 'the request'} finishes.</span>
      )}>
      {phase === 'done' && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-qp-sage/[0.08] border border-qp-sage/30 mb-4">
          <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span>
          <div>
            <div className="text-[13px] font-bold text-text-1">{targets.some(t => t.carrier) ? 'All lines active' : 'Request accepted'} · {INV_FMT(amount)} charged</div>
            <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">Payment committed and the invoice is marked paid. A fresh invoice is ready at the counter.</p>
          </div>
        </div>
      )}
      {phase === 'failed' && (
        <div className="flex items-start gap-3 p-4 rounded-xl tint-red-soft border brd-red mb-4">
          <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-0.5">{Icon.warning}</span>
          <div>
            <div className="text-[13px] font-bold text-text-1">{failedCount} of {targets.length} failed</div>
            <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">Payment is withheld until every line succeeds. Retry the failed lines, or close and try again later — nothing has been charged.</p>
          </div>
        </div>
      )}
      {phase === 'paying' && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-surface-2 border border-border-soft mb-4">
          <span className="w-6 h-6 rounded-full border-2 border-border-soft border-t-qp-red animate-spin flex-shrink-0" />
          <div className="text-[12.5px] font-semibold text-text-1">{targets.some(t => t.carrier) ? 'All lines active' : 'Request accepted'} — committing {INV_FMT(amount)}…</div>
        </div>
      )}

      <SectionLabel className="mb-2.5">{targets.some(t => t.carrier) ? 'Lines' : 'Requests'}</SectionLabel>
      <div className="grid gap-2" aria-live="polite">
        {targets.map((it, i) => (
          <div key={it.invoiceItemID} className="flex items-start gap-3 bg-surface-2 border border-border-soft rounded-xl px-3.5 py-3">
            {dot(states[i])}
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-bold text-text-1">{it.invoiceItemDesc}</div>
              <div className="text-[11px] text-text-3 mt-0.5">{it.carrier ? INV_CARRIERS[it.carrier] : 'Payment request'} · {INV_TYPE_LABEL[it.item_type]}</div>
              {states[i] === 'error' && <div className="text-[11px] font-semibold text-qp-red mt-1.5">{it.carrier ? 'Carrier rejected the request (port status not clear).' : 'The provider rejected this payment request.'} Retry to try again.</div>}
              {states[i] === 'ok' && <div className="text-[11px] font-semibold text-qp-sage mt-1.5">{it.carrier ? 'Activated' : 'Submitted'} · confirmation QP{it.invoiceItemID}8420</div>}
            </div>
          </div>
        ))}
      </div>
    </InvDrawer>
  );
}

// ── Receipt drawer (replaces the raw popup + native alert) ───────────
function InvReceiptDrawer({ inv, totals, amount, onClose, notify }) {
  return (
    <InvDrawer title="Receipt" sub={`Invoice #${inv.invoiceID} · ${inv.title}`} onClose={onClose} width={460}
      footer={<><BtnGhost onClick={() => notify('Receipt emailed to the customer.')} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.mail}</span>Email</BtnGhost><div className="flex-1" /><BtnPrimary onClick={() => notify('Sending receipt to the counter printer…')} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.print}</span>Print receipt</BtnPrimary></>}>
      <div className="bg-surface-2 border border-dashed border-border-strong rounded-lg p-5 font-mono text-[12px] text-text-1">
        <div className="text-center pb-3 mb-3 border-b border-dashed border-border-strong">
          <img src="brand/qpay-black.png" alt="QPAY" className="h-7 mx-auto object-contain dark:hidden" onError={e => { e.target.style.display = 'none'; }} />
          <img src="brand/qpay-white.png" alt="QPAY" className="h-7 mx-auto object-contain hidden dark:block" onError={e => { e.target.style.display = 'none'; }} />
          <div className="text-[11px] text-text-3 mt-2">{inv.storeName}<br />Branch {inv.branchCode} · Cashier {inv.userName}</div>
          <div className="text-[11px] text-text-3 mt-1.5">{INV_DATETIME(inv.createDate)}</div>
        </div>
        {totals.lines.map(it => (
          <div key={it.invoiceItemID} className="flex justify-between gap-3 py-1">
            <span className="truncate">{it.quantity}× {it.invoiceItemDesc}</span>
            <span className="tabular-nums whitespace-nowrap">{INV_FMT(it.lineTotal)}</span>
          </div>
        ))}
        <div className="border-t border-dashed border-border-strong my-3" />
        <div className="flex justify-between py-0.5"><span>Order total</span><span className="tabular-nums">{INV_FMT(totals.orderTotal)}</span></div>
        {totals.financed > 0 && <div className="flex justify-between py-0.5"><span>SmartPay financed</span><span className="tabular-nums">−{INV_FMT(totals.financed)}</span></div>}
        <div className="flex justify-between py-0.5 font-bold text-[14px]"><span>Paid</span><span className="tabular-nums">{INV_FMT(amount)}</span></div>
        <div className="border-t border-dashed border-border-strong my-3" />
        <div className="flex justify-between py-0.5"><span>Reference</span><span className="tabular-nums">QP-{inv.invoiceID}-8420</span></div>
        <div className="text-center text-text-3 text-[10px] mt-3 font-sans">Thank you · Gracias<br />qpaynet.com</div>
      </div>
    </InvDrawer>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Detail screen
// ═════════════════════════════════════════════════════════════════════
function InvoiceDetail({ inv, onBack, notify, patch, cloverEnabled, smartPayEnabled }) {
  const [financedOn, setFinancedOn] = useInvD({});
  const [pay, setPay] = useInvD(false);
  const [lease, setLease] = useInvD(false);
  const [activation, setActivation] = useInvD(null);
  const [receipt, setReceipt] = useInvD(false);
  const [charged, setCharged] = useInvD(null);
  const [agreeConfirm, setAgreeConfirm] = useInvD(null);
  const [delItem, setDelItem] = useInvD(null);
  const [processing, setProcessing] = useInvD(false);
  const [payMethod, setPayMethod] = useInvD('Cash');

  const totals = useMemoInvD(() => invTotals(inv, financedOn), [inv, financedOn]);
  const smartPayOn = smartPayEnabled && inv.smartPay;
  const sp = smartPayOn ? inv.smartPayData : null;
  const spReady = !sp || (sp.uiState.agreementSent && !sp.uiState.requiresResign && sp.funded);
  const paid = inv.invoiceStatusID === 4;
  const voided = inv.invoiceStatusID === 5;
  const refunded = inv.invoiceStatusID === 6;
  const settled = voided || refunded;   // no money can move on these
  const canPay = INV_READY.includes(inv.invoiceStatusID) && totals.orderTotal !== 0;
  const showPrint = !voided && inv.invoiceStatusID !== 1 && inv.carrier !== 'AttPostPaid';
  const carrierItems = inv.items.filter(i => i.carrier || i.paymentRequest);
  const hasCarrier = inv.items.some(i => i.carrier);
  const activationNoun = hasCarrier ? 'carrier line' : 'payment request';
  const activationCopy = `${carrierItems.length} ${activationNoun}${carrierItems.length === 1 ? '' : 's'} ${carrierItems.length === 1 ? 'is processed' : 'are processed'} before payment is finalized.`;

  // Rows for the shared lease drawer: device/accessory consume approval, service plans don't.
  const leaseRows = useMemoInvD(() => {
    const eligible = [], nonEligible = [], idToIdx = {}, selected = {};
    totals.lines.forEach((it, idx) => {
      const row = { idx, it: { title: it.invoiceItemDesc, sub: it.skuCode + (it.serialNumber ? ' · ' + it.serialNumber : ''), price: it.lineTotal, qty: 1 } };
      idToIdx[idx] = it.invoiceItemID;
      if (it.item_type === 'service_plan') nonEligible.push(row);
      else { eligible.push(row); selected[idx] = financedOn[it.invoiceItemID] !== false; }
    });
    return { eligible, nonEligible, idToIdx, selected };
  }, [totals.lines, financedOn]);
  const spStep = !sp ? 0 : sp.funded ? 2 : (sp.uiState.agreementSent && !sp.uiState.requiresResign) ? 1 : 0;

  const blockReason = !spReady
    ? (sp.uiState.requiresResign ? 'SmartPay agreement needs re-signing before payment.' : !sp.uiState.agreementSent ? 'Send the SmartPay agreement before taking payment.' : 'Waiting on SmartPay funding confirmation.')
    : null;

  const finalize = (amount) => {
    patch(inv.invoiceID, { invoiceStatusID: 4 });
    setCharged(amount);
    notify(`Payment of ${INV_FMT(amount)} committed. Invoice paid.`);
    // Verizon activation invoice: once paid, continue to Submit Funds (Datascape) for its lines.
    const vzLines = inv.items.filter(i => i.vzLine && !i.vz).map(i => i.vzLine);
    if (vzLines.length && window.qpOpenVzFunds) setTimeout(() => window.qpOpenVzFunds(vzLines, { total: amount, method: payMethod }, inv.invoiceID), 1200);
  };

  const isDraft = inv.invoiceStatusID === 1;

  const removeItem = (it) => {
    const items = inv.items.filter(x => x.invoiceItemID !== it.invoiceItemID);
    patch(inv.invoiceID, { items, quantity: items.reduce((n, x) => n + (x.quantity || 0), 0) });
    setFinancedOn(f => { const n = { ...f }; delete n[it.invoiceItemID]; return n; });
    setDelItem(null);
    notify(`${it.invoiceItemDesc} removed from the invoice.`);
  };

  const onCharge = (splits, { paid: amount }) => {
    setPay(false);
    setPayMethod(splits.length > 1 ? 'Split payment' : splits[0].type === 'cash' ? 'Cash' : 'Clover terminal');
    if (carrierItems.length) { setActivation({ amount }); return; }
    setProcessing(true);
    setTimeout(() => { setProcessing(false); finalize(amount); setReceipt(true); }, 1400);
  };

  return (
    <div className="max-w-[1180px] mx-auto">
      <FlowHead onBack={onBack} title={`Invoice #${inv.invoiceID}`} sub={inv.title} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_378px] gap-5 items-start">
        {/* ── Info panel ── */}
        <div className="grid gap-5">
          <FlowCard padding={false}>
            <div className="px-5 py-4 flex items-start gap-3.5 border-b border-border-soft">
              <InvIconTile icon={Icon.receipt} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{inv.title}</h3>
                  <InvStatusFlag statusId={inv.invoiceStatusID} lg />
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-[11px] text-text-3">
                  <span className="font-mono tabular-nums">#{inv.invoiceID}</span><span className="text-border-strong">|</span>
                  <span>{INV_DATETIME(inv.createDate)}</span><span className="text-border-strong">|</span>
                  <span>{inv.storeName}</span><span className="text-border-strong">|</span>
                  <span>Branch {inv.branchCode}</span><span className="text-border-strong">|</span>
                  <span>Modified by {inv.modifiedBy}</span>
                </div>
              </div>
            </div>
            <div className="px-5 py-3">
              <InvInlineEdit label="Invoice name" value={inv.title} placeholder="Add a customer name"
                onSave={v => { patch(inv.invoiceID, { title: v }); notify('Invoice name updated.'); }} />
              <InvInlineEdit label="Notes" multiline value={inv.notes} placeholder="No notes on this invoice"
                onSave={v => { patch(inv.invoiceID, { notes: v }); notify('Notes saved.'); }} />
            </div>
          </FlowCard>

          <FlowCard padding={false}>
            <div className="px-5 py-3.5 border-b border-border-soft flex items-center justify-between gap-3">
              <SectionLabel>Items purchased</SectionLabel>
              <span className="text-[11px] text-text-3 tabular-nums">{inv.items.length} line{inv.items.length === 1 ? '' : 's'} · {inv.quantity} unit{inv.quantity === 1 ? '' : 's'}{isDraft && inv.items.length ? ' · editable' : ''}</span>
            </div>
            <div className="px-5 py-4 grid gap-2.5">
              {totals.lines.length === 0 ? (
                <div className="text-center py-10 text-[12.5px] text-text-3">No items on this invoice yet.</div>
              ) : totals.lines.map(it => (
                <InvItemCard key={it.invoiceItemID} it={it} paid={paid} smartPayOn={smartPayOn} financedOn={financedOn} onDelete={isDraft ? () => setDelItem(it) : null} />
              ))}
            </div>
            <div className="px-5 py-3.5 border-t border-border-soft flex flex-wrap items-center gap-2">
              {showPrint && <>
                <BtnGhost onClick={() => setReceipt(true)} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.receipt}</span>Print receipt</BtnGhost>
                <BtnGhost onClick={() => notify('Preparing invoice PDF…')} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.print}</span>Print invoice</BtnGhost>
              </>}
              <div className="flex-1" />
              <BtnGhost onClick={onBack}>Back to invoices</BtnGhost>
            </div>
          </FlowCard>
        </div>

        {/* ── Payment panel ── */}
        <div className="lg:sticky lg:top-4 grid gap-5">
          <FlowCard padding={false}>
            <div className="px-5 py-3.5 border-b border-border-soft flex items-center justify-between gap-2">
              <SectionLabel>Sale type</SectionLabel>
              <span className="text-[11.5px] font-bold text-text-1">{inv.carrier ? INV_CARRIERS[inv.carrier] : 'Retail'}{smartPayOn ? ' · SmartPay' : ''}</span>
            </div>

            {smartPayOn && !sp && (
              <div className="px-5 pt-4">
                <div className="flex items-start gap-3 px-3.5 py-3 rounded-xl bg-surface-2 border border-border-soft">
                  <span className="inline-flex text-[#8A6A00] flex-shrink-0 mt-0.5" style={{ width: 18, height: 18 }}>{Icon.warning}</span>
                  <div>
                    <div className="text-[12px] font-bold text-text-1">SmartPay details unavailable</div>
                    <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">This invoice is flagged as SmartPay but its lease data couldn't be read. Take payment for the full order total, or refresh the invoice.</p>
                  </div>
                </div>
              </div>
            )}
            {smartPayOn && sp && (
              <div className="px-5 pt-4">
                <InvSmartPayControl sp={sp} stepIndex={spStep} financedTotal={totals.financed} financedCount={leaseRows.eligible.length}
                  settled={settled} onOpen={() => setLease(true)} onResign={() => setAgreeConfirm('resend')} />
              </div>
            )}

            <div className="px-5 py-4">
              <SectionLabel className="mb-2">Totals</SectionLabel>
              <InvRecord label="Order total" value={INV_FMT(totals.orderTotal)} mono />
              {smartPayOn && <InvRecord label="SmartPay financed" value={'−' + INV_FMT(totals.financed)} mono />}
              <div className="flex items-baseline justify-between gap-4 pt-3">
                <span className="text-[12.5px] font-bold text-text-1">{refunded ? 'Refunded' : voided ? 'Voided total' : paid ? 'Paid' : 'Due today'}</span>
                <span className={'text-[22px] font-extrabold tracking-tight-3 font-mono tabular-nums ' + (settled ? 'text-text-3' : 'text-text-1')}>{refunded ? '−' + INV_FMT(totals.dueToday) : INV_FMT(totals.dueToday)}</span>
              </div>
            </div>

            <div className="px-5 pb-5">
              {paid ? (
                <div className="grid gap-2.5">
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-qp-sage/[0.08] border border-qp-sage/30">
                    <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span>
                    <div><div className="text-[12.5px] font-bold text-text-1">Paid in full</div>
                      <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">{INV_FMT(charged || totals.dueToday)} received{charged ? '' : ' at the counter'}. Nothing further is owed.</p></div>
                  </div>
                  <BtnGhost onClick={() => setReceipt(true)} className="w-full justify-center">View receipt</BtnGhost>
                </div>
              ) : refunded ? (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-qp-moss/10 border border-qp-moss/25">
                  <span className="w-5 h-5 inline-flex text-qp-moss flex-shrink-0 mt-0.5">{Icon.refill}</span>
                  <div><div className="text-[12.5px] font-bold text-text-1">Refunded</div>
                    <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">{INV_FMT(totals.dueToday)} returned to the original payment method. Nothing is owed and no further payment can be taken.</p></div>
                </div>
              ) : voided ? (
                <div className="flex items-start gap-3 p-4 rounded-xl tint-red-soft border brd-red">
                  <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-0.5">{Icon.warning}</span>
                  <div><div className="text-[12.5px] font-bold text-text-1">Invoice voided</div>
                    <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">Voided invoices can't take payment and can't be printed.</p></div>
                </div>
              ) : totals.orderTotal === 0 && totals.lines.length > 0 ? (
                <>
                  <BtnPrimary disabled={processing} onClick={() => { setProcessing(true); setTimeout(() => { setProcessing(false); finalize(0); }, 900); }} className="w-full !h-[52px] justify-center inline-flex items-center">
                    <span className="inline-flex mr-2" style={{ width: 18, height: 18 }}>{Icon.check}</span>{processing ? 'Finalizing…' : 'Finalize $0.00 invoice'}
                  </BtnPrimary>
                  <p className="text-[11px] text-text-3 mt-2.5 mb-0 leading-snug">Nothing is owed, so no payment method is needed — finalizing records a $0.00 cash line and closes the invoice.</p>
                </>
              ) : !canPay ? (
                <div className="text-center py-3 text-[11.5px] text-text-3">{totals.lines.length === 0 ? 'Add items to this invoice before taking payment.' : 'Nothing due on this invoice.'}</div>
              ) : (
                <>
                  <BtnPrimary disabled={!spReady || processing} onClick={() => setPay(true)} className="w-full !h-[52px] justify-center inline-flex items-center">
                    <span className="w-4.5 h-4.5 inline-flex mr-2" style={{ width: 18, height: 18 }}>{Icon.card}</span>
                    {processing ? 'Processing…' : `Take payment · ${INV_FMT(totals.dueToday)}`}
                  </BtnPrimary>
                  {blockReason && <div className="flex items-start gap-2 mt-2.5 text-[11.5px] text-[#8A6A00] font-semibold"><span className="w-4 h-4 inline-flex flex-shrink-0 mt-px">{Icon.warning}</span>{blockReason}</div>}
                  {carrierItems.length > 0 && spReady && (
                    <p className="text-[11px] text-text-3 mt-2.5 mb-0 leading-snug">{activationCopy}</p>
                  )}
                </>
              )}
            </div>
          </FlowCard>
        </div>
      </div>

      {smartPayOn && sp && lease && !settled && (
        <div className="fixed inset-0 z-[60]">
          <SPDLeaseDrawer open approval={sp.approvedAmount}
            eligible={leaseRows.eligible} nonEligible={leaseRows.nonEligible} selected={leaseRows.selected}
            onToggle={(idx) => {
              const id = leaseRows.idToIdx[idx];
              setFinancedOn(m => ({ ...m, [id]: m[id] === false }));
              if (sp.uiState.agreementSent) { patch(inv.invoiceID, { smartPayData: { ...sp, uiState: { ...sp.uiState, requiresResign: true, pendingAgreementAction: 'resend' } } }); notify('Cart changed — SmartPay agreement needs re-signing.', 'warn'); }
            }}
            financedTotal={totals.financed} stepIndex={spStep} loading={false}
            onClose={() => setLease(false)}
            onSend={() => { setLease(false); setAgreeConfirm(sp.uiState.requiresResign ? 'resend' : 'send'); }}
            onRefresh={() => { patch(inv.invoiceID, { smartPayData: { ...sp, funded: true } }); notify('Funding confirmed by SmartPay.'); }} />
        </div>
      )}
      {pay && <InvPayDrawer inv={inv} total={totals.dueToday} cloverEnabled={cloverEnabled} hasCarrier={hasCarrier} onClose={() => setPay(false)} onCharge={onCharge} />}
      {activation && (
        <InvActivationDrawer inv={inv} amount={activation.amount}
          onFinalized={() => finalize(activation.amount)}
          onReceipt={() => { setActivation(null); setReceipt(true); }}
          onClose={() => setActivation(null)} />
      )}
      {receipt && <InvReceiptDrawer inv={inv} totals={totals} amount={charged || totals.dueToday} onClose={() => setReceipt(false)} notify={notify} />}
      {delItem && (
        <InvDrawer title="Remove this item?" sub={`Invoice #${inv.invoiceID} · draft`} onClose={() => setDelItem(null)} width={460}
          footer={<><BtnGhost onClick={() => setDelItem(null)}>Cancel</BtnGhost><div className="flex-1" />
            <BtnPrimary onClick={() => removeItem(delItem)} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.trash}</span>Remove item</BtnPrimary></>}>
          <div className="bg-surface-2 border border-border-soft rounded-xl px-4 py-3.5">
            <div className="text-[13px] font-bold text-text-1">{delItem.invoiceItemDesc}</div>
            <div className="text-[11px] text-text-3 mt-1"><span className="font-mono">{delItem.skuCode}</span> · {delItem.quantity} × {INV_FMT(delItem.unitPrice)} · {INV_FMT(delItem.lineTotal)}</div>
          </div>
          <p className="text-[12.5px] text-text-2 mt-3 mb-0 leading-snug">Totals and tax recalculate right away. Items can only be removed while the invoice is a draft.</p>
        </InvDrawer>
      )}
      {agreeConfirm && (
        <InvModal title={agreeConfirm === 'resend' ? 'Resend the SmartPay agreement?' : 'Send the SmartPay agreement?'} sub={sp.email} onClose={() => setAgreeConfirm(null)}
          footer={<><BtnGhost onClick={() => setAgreeConfirm(null)}>Cancel</BtnGhost><div className="flex-1" />
            <BtnPrimary onClick={() => {
              patch(inv.invoiceID, { smartPayData: { ...sp, uiState: { ...sp.uiState, agreementSent: true, requiresResign: false, pendingAgreementAction: 'send' } } });
              setAgreeConfirm(null); notify(agreeConfirm === 'resend' ? 'Agreement resent for signature.' : 'Agreement sent for signature.');
            }}>{agreeConfirm === 'resend' ? 'Resend' : 'Send'}</BtnPrimary></>}>
          <p className="text-[13px] text-text-1 m-0 leading-relaxed">
            {agreeConfirm === 'resend'
              ? <>The cart changed after the last signature, so a new agreement is required. We'll email a fresh lease agreement to <strong>{sp.email}</strong> for <strong>{INV_FMT(totals.financed)}</strong>.</>
              : <>We'll email a lease agreement for <strong>{INV_FMT(totals.financed)}</strong> to <strong>{sp.email}</strong>. Payment unlocks once it's signed and funding confirms.</>}
          </p>
          <div className="mt-4 bg-surface-2 border border-border-soft rounded-xl p-4">
            <InvRecord label="First installment" value={INV_FMT(sp.firstInstallment)} mono />
            <InvRecord label="Due today after financing" value={INV_FMT(totals.dueToday)} mono />
          </div>
        </InvModal>
      )}
    </div>
  );
}

Object.assign(window, { InvoiceDetail, InvPayDrawer, InvActivationDrawer, InvReceiptDrawer, InvSmartPayControl, InvItemCard, InvInlineEdit });
