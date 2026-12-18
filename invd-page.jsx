// Invoice Detail — page: header identity block, notes, items, payment summary, page states.
const { VBadge: PgBadge, VMessage: PgMessage, VSkeleton: PgSkeleton, VProgressBar: PgProgress } = window.QpayDesignSystem_d083ea;

const PgLabel = ({ children, className = '' }) => <div className={'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 ' + className}>{children}</div>;
const PgIconBtn = ({ icon, label, onClick, disabled, danger, spin }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
    className={'w-9 h-9 grid place-items-center rounded-lg border border-border-soft bg-surface transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red ' +
      (danger ? 'text-text-2 hover:text-qp-red hover:border-qp-red/40' : 'text-text-2 hover:text-text-1 hover:bg-surface-2')}>
    <i className={icon + ' text-[14px]' + (spin ? ' pi-spin' : '')}></i>
  </button>
);

// Inline edit (IE). `multiline` = notes (textarea, 280, no key shortcuts); otherwise name (Enter save / Esc cancel, required).
function InlineEdit({ value, placeholder, multiline, onSave, disabled, display }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value || '');
  const start = () => { setDraft(value || ''); setEditing(true); };
  const trimmed = draft.trim();
  const save = () => { if (!multiline && !trimmed) return; if (trimmed !== (value || '').trim()) onSave(trimmed); setEditing(false); };
  if (!editing) return (
    <div className="flex items-start gap-2 min-w-0">
      {display(value)}
      <button type="button" onClick={start} disabled={disabled} aria-label="Edit" title="Edit"
        className="flex-shrink-0 h-7 px-2 rounded-md text-text-3 hover:text-text-1 hover:bg-surface-2 inline-flex items-center gap-1.5 text-[12px] font-semibold disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-qp-red">
        <i className="pi pi-pencil text-[11px]"></i>Edit
      </button>
    </div>
  );
  const field = multiline
    ? <textarea autoFocus rows={3} maxLength={280} value={draft} placeholder={placeholder} onChange={e => setDraft(e.target.value)}
        className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-border-soft text-[13px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] resize-y" />
    : <input autoFocus value={draft} placeholder={placeholder} onChange={e => setDraft(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
        className="w-full max-w-[420px] h-10 px-3.5 rounded-xl bg-surface-2 border border-border-soft text-[15px] font-semibold text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)]" />;
  return (
    <div className={'flex gap-2 ' + (multiline ? 'flex-col' : 'flex-wrap items-center')}>
      {field}
      <div className="flex items-center gap-2">
        <DsBtn label="Cancel" severity="secondary" size="small" onClick={() => setEditing(false)} />
        <DsBtn label="Save" size="small" disabled={!multiline && !trimmed} onClick={save} />
      </div>
    </div>
  );
}

function ItemsCard({ inv, isDraft, smartPayOn, paid, reloading, onAdd, onRemove, onPortCorrect }) {
  const units = inv.items.reduce((s, i) => s + i.quantity, 0);
  const fk = smartPayOn && inv.smartPayData ? inv.smartPayData.financedKeys : [];
  return (
    <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm">
      <div className="px-5 md:px-6 py-3 flex items-center gap-3 border-b border-border-soft">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">Items purchased</h2>
          <div className="mt-1 flex items-center gap-2.5 text-[12px] text-text-3 tabular-nums">
            <span>{inv.items.length} {inv.items.length === 1 ? 'product' : 'products'}</span>
            <span className="w-px h-3.5 bg-border-strong" aria-hidden="true"></span>
            <span className="h-6 px-2 rounded-md bg-surface-2 border border-border-soft font-semibold text-text-2 inline-flex items-center">{units} {units === 1 ? 'unit' : 'units'}</span>
          </div>
        </div>
        {isDraft && (
          <button type="button" onClick={onAdd} disabled={reloading} aria-label="Add inventory" title="Add inventory" className="w-9 h-9 grid place-items-center rounded-lg border border-border-soft bg-surface text-text-1 hover:bg-surface-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.inventory}</span>
          </button>
        )}
      </div>
      <div className="p-4 md:p-5">
        {inv.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong px-4 py-10 text-center text-[13px] text-text-2">No items on this invoice yet.</div>
        ) : <LineList items={inv.items} isDraft={isDraft} paid={paid} smartPayOn={smartPayOn} financedKeys={fk} reloading={reloading} onRemove={onRemove} onPortCorrect={onPortCorrect} />}
      </div>
    </section>
  );
}

// ── SmartPay control (CTL) ──
function SmartPayControl({ inv, actionBlock, leaseFinanced, onManage, disabled }) {
  const d = inv.smartPayData;
  // Status pill suffix (CTL:48-60) — first match wins; always from the invoice's own record.
  const suffix = actionBlock === 'closed' ? null : d.reversed ? ['lease reversed', 'text-red-700'] : d.originated ? ['lease active', 'text-sage-500']
    : !d.agreementSent ? ['not started', 'text-text-2'] : d.requiresResign ? ['re-sign required', 'text-orange-700']
    : d.workflow === 'ready' ? ['ready to finalize', 'text-sage-500'] : ['pending signature', 'text-yellow-700'];
  return (
    <div className="rounded-xl border border-sage-500/25 bg-sage-500/8 px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        {SMART_PAY_ICON}
        <span className="text-[13px] text-text-1 min-w-0"><span className="font-bold">SmartPay lease</span>{suffix && <span className={'font-semibold ' + suffix[1]}> · {suffix[0]}</span>}</span>
        <div className="flex-1"></div>
        <span className="text-[13px] font-semibold font-mono tabular-nums text-qp-sage">{invdFmt(leaseFinanced)}</span>
      </div>
      {actionBlock === null && <DsBtn label="Manage lease" severity="secondary" size="small" fluid icon={<i className="pi pi-credit-card"></i>} disabled={disabled} onClick={onManage} />}
      {actionBlock === 'closed' && <DsBtn label="View lease" severity="secondary" size="small" fluid icon={<i className="pi pi-credit-card"></i>} disabled={disabled} onClick={onManage} />}
    </div>
  );
}

// ── Payment summary (SUM) ──
function PaymentSummary({ inv, totals, smartPayOn, reloading, finalizing, loadingReceipt, onManageLease, onTakePayment, onFinalize, onViewReceipt }) {
  const st = inv.invoiceStatusID;
  const d = smartPayOn ? inv.smartPayData : null;
  const actionBlock = invdLeaseActionBlock(inv);
  const blockReason = invdBlockReason(inv, smartPayOn);
  const saleType = (inv.carriers.length ? inv.carriers.map(c => INVD_CARRIER_LABEL[c]).join(' + ') : 'Retail') + (smartPayOn ? ' · SmartPay' : '');
  const dueLabel = st === 6 ? 'Refunded' : st === 5 ? 'Voided total' : st === 4 ? 'Paid' : 'Due today';
  const grey = st === 5 || st === 6;
  const activationCount = inv.items.filter(i => i.paymentRequest && ['Att', 'Cricket'].includes(i.carrier)).reduce((s, i) => s + (i.activationLines || 1), 0);
  const payReady = !blockReason && !reloading;
  const amountToTake = totals.payments.length ? totals.balanceDue : totals.dueToday;
  const Row = ({ l, r, cls = '' }) => <div className={'flex items-baseline justify-between gap-3 text-[13px] ' + cls}><span>{l}</span><span className="font-mono tabular-nums">{r}</span></div>;

  let action;
  if (st === 4) action = (
    <div className="flex flex-col gap-3">
      <PgMessage severity="success" subtitle={invdFmt(totals.amountPaid) + ' received at the counter. Nothing further is owed.'}>Paid in full</PgMessage>
      <DsBtn label="View receipt" severity="secondary" fluid icon={<i className="pi pi-receipt"></i>} loading={loadingReceipt} disabled={reloading} onClick={onViewReceipt} />
    </div>
  );
  else if (st === 6) action = <PgMessage severity="info" subtitle={invdFmt(totals.amountPaid) + ' returned to the original payment method. Nothing is owed and no further payment can be taken.'}>Refunded</PgMessage>;
  else if (st === 5) action = <PgMessage severity="error" subtitle="Voided invoices can’t take payment and can’t be printed.">Invoice voided</PgMessage>;
  else if (inv.items.length > 0 && totals.dueToday <= 0) action = (
    <div className="flex flex-col gap-3">
      {blockReason && <div id="invd-block-reason"><PgMessage severity="warn" size="small">{blockReason}</PgMessage></div>}
      <DsBtn label="Finalize $0.00 invoice" fluid size="large" loading={finalizing} disabled={!payReady} describedBy={blockReason ? 'invd-block-reason' : null} onClick={onFinalize} />
    </div>
  );
  else if (!([1, 2, 3].includes(st) && totals.dueToday > 0)) action = <p className="text-[13px] text-text-2 text-center m-0 py-2">{inv.items.length === 0 ? 'Add items to this invoice before taking payment.' : 'Nothing due on this invoice.'}</p>;
  else action = (
    <div className="flex flex-col gap-3">
      {activationCount > 0 && <p className="text-[12px] text-text-2 m-0 flex items-start gap-2"><i className="pi pi-bolt text-[12px] mt-0.5 text-text-3"></i>{activationCount === 1 ? '1 carrier line will be activated before the payment is taken.' : activationCount + ' carrier lines will be activated before the payment is taken.'}</p>}
      {blockReason && <div id="invd-block-reason"><PgMessage severity="warn" size="small">{blockReason}</PgMessage></div>}
      <DsBtn label={'Take payment · ' + invdFmt(amountToTake)} fluid size="large" loading={finalizing} disabled={!payReady} describedBy={blockReason ? 'invd-block-reason' : null} onClick={onTakePayment} />
    </div>
  );

  return (
    <aside className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-border-soft">
        <PgLabel className="mb-1">Sale type</PgLabel>
        <div className="text-[14px] font-semibold text-text-1">{saleType}</div>
      </div>
      <div className="px-5 py-4 flex flex-col gap-4">
        {inv.items.length > 0 && (
          <div>
            <PgLabel className="mb-2">Purchase details</PgLabel>
            <div className="flex flex-col gap-1.5">
              {inv.items.map(i => (
                <div key={i.invoiceItemID} className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="text-text-1 min-w-0 truncate">{i.skuDesc} <span className="text-text-3">×{i.quantity}</span></span>
                  <span className="font-mono tabular-nums text-text-1">{invdFmt(invdLineSubtotal(i))}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {smartPayOn && !inv.smartPayData && <PgMessage severity="warn" size="small" subtitle="This invoice is flagged as SmartPay but its lease data couldn't be read. Take payment for the full order total, or refresh the invoice.">SmartPay details unavailable</PgMessage>}
        {d && (
          <div className="flex flex-col gap-2.5">
            {d.inconsistent && <PgMessage severity="warn" size="small" subtitle="This lease records two different prices for the same item, so the financed amount shown may be wrong. Payment can still be taken for the amount due; agreement actions are unavailable until the lease data is corrected.">SmartPay figures cannot be trusted</PgMessage>}
            {actionBlock === 'noApplication' && <PgMessage severity="info" size="small" subtitle="This lease has no SmartPay application number, so the agreement cannot be sent from here. Continue in the activation flow, or take payment for the amount due.">Lease cannot be actioned</PgMessage>}
            <SmartPayControl inv={inv} actionBlock={actionBlock} leaseFinanced={totals.leaseFinanced} onManage={onManageLease} disabled={reloading} />
          </div>
        )}
        <div className="flex flex-col gap-1.5 text-text-1 pt-3 border-t border-border-soft">
          <Row l={<span className="text-text-2">Tax &amp; fees</span>} r={invdFmt(totals.tax)} />
          <Row l={<span className="font-semibold">Order total</span>} r={<span className="font-semibold">{invdFmt(totals.orderTotal)}</span>} />
          {d && !d.inconsistent && <Row cls="text-qp-sage font-semibold" l="SmartPay lease" r={'−' + invdFmt(totals.leaseFinanced)} />}
          {d && !d.inconsistent && totals.planFinanced > 0 && <Row cls="text-qp-sage font-semibold" l="Plan paid through SmartPay" r={'−' + invdFmt(totals.planFinanced)} />}
        </div>
        <div className={'flex items-baseline justify-between gap-3 pt-3 border-t border-border-soft ' + (grey ? 'text-text-3' : 'text-text-1')}>
          <span className="text-[14px] font-bold">{dueLabel}</span>
          <span className="text-[26px] font-extrabold tracking-tight-3 font-mono tabular-nums leading-none">{st === 6 ? '−' : ''}{invdFmt(totals.dueToday)}</span>
        </div>
        {![4, 5, 6].includes(st) && totals.payments.length > 0 && (
          <div className="flex flex-col gap-1.5 -mt-1">
            <Row cls="text-text-2" l="Amount paid" r={invdFmt(totals.amountPaid)} />
            <Row cls="text-text-1 font-bold" l="Balance due" r={invdFmt(totals.balanceDue)} />
          </div>
        )}
        <div className="pt-1">{action}</div>
      </div>
    </aside>
  );
}

// ── Page states ──
function InvdSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <div className="bg-surface border border-border-soft rounded-2xl p-6 flex flex-col gap-3"><PgSkeleton width="240px" height="26px" /><PgSkeleton width="160px" height="16px" /><PgSkeleton width="360px" height="34px" /><PgSkeleton width="280px" height="14px" /></div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_378px] items-start">
        <div className="flex flex-col gap-5">
          <div className="bg-surface border border-border-soft rounded-2xl p-5"><PgSkeleton height="44px" /></div>
          <div className="bg-surface border border-border-soft rounded-2xl p-5 flex flex-col gap-3"><PgSkeleton width="180px" height="18px" /><PgSkeleton height="120px" borderRadius="12px" /><PgSkeleton height="120px" borderRadius="12px" /></div>
        </div>
        <div className="bg-surface border border-border-soft rounded-2xl p-5 flex flex-col gap-3"><PgSkeleton height="18px" width="120px" /><PgSkeleton height="80px" /><PgSkeleton height="60px" /><PgSkeleton height="52px" borderRadius="12px" /></div>
      </div>
    </div>
  );
}
function InvdStateCard({ icon, title, body, btn, onBtn, tone }) {
  const { VEmptyState } = window.QpayDesignSystem_d083ea;
  return (
    <VEmptyState customClass="invd-empty w-full min-h-[360px]" title={title} description={body}
      icon={<i className={icon + ' text-[36px]' + (tone === 'error' ? ' text-qp-red' : '')}></i>}
      action={<DsBtn label={btn} severity={tone === 'error' ? 'primary' : 'secondary'} onClick={onBtn} />} />
  );
}

Object.assign(window, { PgIconBtn, InlineEdit, ItemsCard, PaymentSummary, InvdSkeleton, InvdStateCard, PgLabel });
