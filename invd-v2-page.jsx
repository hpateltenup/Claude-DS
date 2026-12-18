// Invoice Detail V2 — the left block reads as an invoice document (option A1·2, one-band header),
// the right panel keeps the money block (totals, Due today, block reason, primary action) at its foot.
// Rules, data, drawers and the lease drawer are shared with Invoice Detail (invd-data / invd-drawers / invd-lease).
// Copy comes only from the spec (§13–§25). QPAY design-system components throughout.
const {
  VBadge: V2Badge, VMessage: V2Message, VProgressBar: V2Progress, VSkeleton: V2Skel,
  VFlowHead: V2FlowHead, VInputText: V2Input, VTextarea: V2Textarea, VCustomTooltip: V2Tooltip,
} = window.QpayDesignSystem_d083ea;

const V2Label = ({ children, className = '', as: Tag = 'div', strong, ...rest }) => <Tag className={'text-[10.5px] uppercase tracking-[0.08em] ' + (strong ? 'font-bold text-text-1 ' : 'font-semibold text-text-3 ') + className} {...rest}>{children}</Tag>;
// Icon-only outlined button with a design-system tooltip (label doubles as the accessible name).
const V2IconAction = ({ label, icon, onClick, disabled }) => (
  <V2Tooltip content={label} position="top">
    <DsBtn severity="secondary" outlined size="small" aria-label={label} icon={icon} disabled={disabled} onClick={onClick} />
  </V2Tooltip>
);
const V2EditBtn = ({ onClick, disabled, label = 'Edit' }) => <V2IconAction label={label} icon={<i className="pi pi-pencil" aria-hidden="true"></i>} disabled={disabled} onClick={onClick} />;

// ── Invoice name (§14.1): single line, required, Enter = save, Esc = cancel, emits only when changed ──
function V2Name({ value, onSave, disabled }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const trimmed = draft.trim();
  const save = () => { if (!trimmed) return; if (trimmed !== (value || '').trim()) onSave(trimmed); setEditing(false); };
  if (editing) return (
    <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
      <div className="w-full sm:w-[320px]">
        <V2Input autoFocus fluid value={draft} placeholder="Add a customer name" aria-label="Invoice name"
          onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }} />
      </div>
      <DsBtn label="Cancel" severity="secondary" size="small" onClick={() => setEditing(false)} />
      <DsBtn label="Save" size="small" disabled={!trimmed} onClick={save} />
    </div>
  );
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <h2 className={'m-0 text-[22px] font-bold tracking-tight-3 leading-tight truncate ' + (value ? 'text-text-1' : 'text-text-3')}>{value || 'Add a customer name'}</h2>
      <V2EditBtn label="Edit invoice name" disabled={disabled} onClick={() => { setDraft(value || ''); setEditing(true); }} />
    </div>
  );
}

// ── Notes (§14.2): textarea, 3 rows, max 280, no key shortcuts, emits only when changed ──
function V2Notes({ value, onSave, disabled }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const [more, setMore] = React.useState(false);
  const [clamped, setClamped] = React.useState(false);
  const pRef = React.useRef(null);
  React.useLayoutEffect(() => { const el = pRef.current; if (el) setClamped(el.scrollHeight > el.clientHeight + 1); }, [value, more, editing]);
  const save = () => { const v = draft.trim(); if (v !== (value || '').trim()) onSave(v); setEditing(false); };
  if (editing) return (
    <div className="rounded-xl bg-surface-2 border border-border-soft px-3.5 py-3 flex flex-col gap-2">
      <V2Label as="label">Notes</V2Label>
      <V2Textarea rows={3} fluid value={draft} placeholder="Add a note for staff" onChange={v => setDraft(String(v).slice(0, 280))} />
      <div className="flex items-center gap-2">
        <DsBtn label="Cancel" severity="secondary" size="small" onClick={() => setEditing(false)} />
        <DsBtn label="Save" size="small" onClick={save} />
        <span className="ml-auto text-[11.5px] text-text-3 tabular-nums">{draft.length}/280</span>
      </div>
    </div>
  );
  const start = () => { setDraft(value || ''); setEditing(true); };
  if (!value) return (
    <button type="button" onClick={start} disabled={disabled} className="w-full min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl border border-dashed border-border-strong text-[13px] font-semibold text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red">
      <i className="pi pi-plus text-[11px]" aria-hidden="true"></i>Add a note for staff
    </button>
  );
  return (
    <div className="rounded-xl bg-surface-2 border border-border-soft pl-3.5 pr-1.5 py-1 flex items-center gap-3 min-h-[44px]">
      <V2Label className="flex-shrink-0">Notes</V2Label>
      <div className="flex-1 min-w-0 py-2">
        <p ref={pRef} className={'m-0 text-[13px] leading-relaxed text-text-1 whitespace-pre-wrap ' + (more ? '' : 'line-clamp-2')}>{value}</p>
        {(clamped || more) && <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="mt-0.5 text-[12px] font-semibold text-text-2 hover:text-text-1 hover:underline">{more ? 'Show less' : 'Show more'}</button>}
      </div>
      <div className="flex-shrink-0"><V2EditBtn label="Edit notes" disabled={disabled} onClick={start} /></div>
    </div>
  );
}

// "{storeName} · Last updated by {name} on {date}" (inv-updated-by / -name-only / store only) — §5.1
const v2UpdatedLine = (inv) => inv.modifiedBy
  ? inv.storeName + ' · Last updated by ' + inv.modifiedBy + (inv.modifiedDate ? ' on ' + inv.modifiedDate : '')
  : inv.storeName;

// ── Invoice head: one band — name + status + print actions; meta row; notes strip ──
function V2InvoiceHead({ inv, canPrint, reloading, docBusy, pdfLink, onSaveName, onSaveNotes, onPrintReceipt, onPrintInvoice }) {
  const st = Object.values(INVD_STATUS).find(s => s.id === inv.invoiceStatusID);
  const Meta = ({ l, children, mono }) => (
    <div className="flex items-baseline gap-2 min-w-0"><V2Label as="dt">{l}</V2Label><dd className={'m-0 text-[13px] font-semibold text-text-1 tabular-nums whitespace-nowrap ' + (mono ? 'font-mono' : '')}>{children}</dd></div>
  );
  return (
    <header className="px-5 md:px-7 pt-5 pb-4 flex flex-col gap-3">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1 flex-wrap">
          <span className="w-9 h-9 flex-shrink-0 rounded-lg grid place-items-center bg-[rgba(185,35,29,0.08)] text-qp-red" aria-hidden="true"><i className="pi pi-receipt text-[15px]"></i></span>
          <V2Name value={inv.title} onSave={onSaveName} disabled={reloading} />
          {st && st.label && <V2Badge severity={st.sev}>{st.label}</V2Badge>}
        </div>
        {canPrint && (
          <div className="flex flex-col gap-1.5 md:items-end flex-shrink-0">
            <div className="grid grid-cols-2 md:flex gap-2">
              <DsBtn label="Print receipt" severity="secondary" icon={<i className="pi pi-receipt"></i>} disabled={reloading} loading={docBusy === 'receipt'} onClick={onPrintReceipt} />
              <DsBtn label="Print invoice" severity="secondary" icon={<i className="pi pi-print"></i>} disabled={reloading} loading={docBusy === 'invoice'} onClick={onPrintInvoice} />
            </div>
            {pdfLink && <a href="#" onClick={e => e.preventDefault()} className="text-[12.5px] font-semibold inline-flex items-center gap-1.5 md:self-end">Open invoice PDF<i className="pi pi-external-link text-[10px]" aria-hidden="true"></i></a>}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5">
        <dl className="m-0 contents">
          <Meta l="Invoice" mono>#{inv.invoiceID}</Meta>
          <Meta l="Date & time">{invdFmtDateTime(inv.createDate)}</Meta>
          <Meta l="Branch" mono>{inv.branchCode}</Meta>
        </dl>
        <p className="m-0 text-[12.5px] text-text-2 basis-full">{v2UpdatedLine(inv)}</p>
      </div>
      <V2Notes value={inv.notes} onSave={onSaveNotes} disabled={reloading} />
    </header>
  );
}

// ── Items: same structure and line behaviour as Invoice Detail (status row, detail groups, eSIM, order groups),
//    laid out as invoice lines. Status rows and the eSIM block reuse Invoice Detail's own parts (invd-linecards.jsx). ──
const V2_MONO = /ESN|SIM$|ICCID|IMEI|ID$|number$|code$|Serial|Account/i;

// Detail groups in one tinted box; "Activation receipt" reads "Activation", and its Phone / Confirmation ID
// move to the status row once the line is active (same as Invoice Detail).
function V2Groups({ groups, hideReceiptHeadline }) {
  const gs = groups.filter(Boolean)
    .map(g => g.title === 'Activation receipt' && hideReceiptHeadline ? { ...g, rows: g.rows.filter(r => !['Phone', 'Confirmation ID'].includes(r[0])) } : g)
    .filter(g => g.rows.length).map(g => ({ ...g, title: g.title === 'Activation receipt' ? 'Activation' : g.title }));
  if (!gs.length) return null;
  return (
    <div className="rounded-xl bg-surface-2 border border-border-soft px-4 py-3 grid gap-x-8 gap-y-3 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
      {gs.map(g => (
        <div key={g.title} className="min-w-0">
          <V2Label strong className="mb-1.5 flex items-center gap-1.5"><i className={'pi ' + (LC_GROUP_ICON[g.title] || 'pi-list') + ' text-[10px] text-text-2'} aria-hidden="true"></i>{g.title}</V2Label>
          <dl className="m-0 flex flex-col gap-1">
            {g.rows.map(([l, v]) => (
              <div key={l} className="flex items-baseline gap-2 text-[12.5px] min-w-0">
                <dt className="text-text-3 whitespace-nowrap">{l}</dt>
                <dd className={'m-0 min-w-0 text-text-1 [overflow-wrap:anywhere] ' + (V2_MONO.test(l) ? 'font-mono text-[12px]' : 'font-medium')}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

function V2LineBody({ item, line, paid, onCorrect }) {
  const st = lcLineStatus(item, line, paid);
  return (
    <div className="flex flex-col gap-2.5">
      {st && <LcStatus s={st} onAction={onCorrect} />}
      <V2Groups groups={line.groups} hideReceiptHeadline={!!st && st.tone === 'ok'} />
      {line.qr && <LcEsim email={line.esimEmail} />}
    </div>
  );
}

// One invoice line per item. Multi-line items list each carrier line as "Line n of m" under the item.
function V2Item({ item, isDraft, smartPayOn, financed, paid, reloading, inGroup, linkedName, onRemove, onPortCorrect }) {
  const multi = item.lines.length > 1;
  const breakdown = [`${item.quantity} × ${invdFmt(item.unitPrice)}`, item.discount ? `− ${invdFmt(item.discount)} discount` : null, item.tax ? `+ ${invdFmt(item.tax)} tax` : null].filter(Boolean).join(' ');
  const badges = [...new Set(item.lines.flatMap(l => l.badges))];
  const hasBody = item.lines.some(l => (l.groups || []).length || l.port || l.qr) || item.kind === 'activation';
  const meta = [item.carrier && INVD_CARRIER_LABEL[item.carrier], INVD_CATEGORY[item.kind], <span className="font-mono">{item.skuCode}</span>,
    multi && <span className="text-text-2 font-semibold">{item.lines.length} lines</span>,
    linkedName && <span className="inline-flex items-center gap-1.5 text-text-2"><i className="pi pi-link text-[11px] text-text-3" aria-hidden="true"></i>Paired with {linkedName}</span>];
  return (
    <li className={'list-none py-4 ' + (inGroup ? 'border-t border-border-soft first:border-t-0 first:pt-3' : 'border-t border-border-soft first:border-t-0')}>
      <div className="flex flex-wrap sm:flex-nowrap items-start gap-x-3 gap-y-1.5">
        <span className="w-9 h-9 flex-shrink-0 rounded-lg grid place-items-center bg-surface-2 border border-border-soft text-text-2" aria-hidden="true"><i className={'pi ' + (LC_KIND_ICON[item.kind] || 'pi-tag') + ' text-[14px]'}></i></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="m-0 text-[14.5px] font-semibold text-text-1">{item.skuDesc}</h3>
            {badges.map(b => <V2Badge key={b} severity={INVD_BADGE[b].sev}>{INVD_BADGE[b].label}</V2Badge>)}
            {smartPayOn && financed && <V2Badge severity="info">SmartPay</V2Badge>}
          </div>
          <InvdMeta parts={meta} />
        </div>
        {isDraft && !inGroup && <div className="sm:order-last"><PgIconBtn icon="pi pi-trash" danger label={'Remove ' + item.skuDesc} disabled={reloading} onClick={() => onRemove(item)} /></div>}
        <div className="order-last sm:order-none basis-full sm:basis-auto pl-12 sm:pl-0 sm:text-right flex-shrink-0 flex sm:block items-baseline gap-2 flex-wrap">
          <div className="text-[15px] font-bold tabular-nums text-text-1">{invdFmt(invdLineTotal(item))}</div>
          <div className="text-[11.5px] text-text-3 tabular-nums sm:mt-0.5 sm:whitespace-nowrap">{breakdown}</div>
        </div>
      </div>
      {hasBody && (
        <div className="mt-3 sm:pl-12 flex flex-col gap-4">
          {multi ? item.lines.map((l, i) => (
            <section key={i} className={'flex flex-col gap-2.5 ' + (i ? 'border-t border-dashed border-border-strong pt-4' : '')}>
              <V2Label>Line {i + 1} of {item.lines.length}</V2Label>
              <V2LineBody item={item} line={l} paid={paid} onCorrect={() => onPortCorrect(l)} />
            </section>
          )) : <V2LineBody item={item} line={item.lines[0]} paid={paid} onCorrect={() => onPortCorrect(item.lines[0])} />}
        </div>
      )}
    </li>
  );
}

function V2Items({ inv, isDraft, smartPayOn, paid, reloading, onAdd, onRemove, onPortCorrect }) {
  const units = inv.items.reduce((s, i) => s + i.quantity, 0);
  const fk = smartPayOn && inv.smartPayData ? inv.smartPayData.financedKeys : [];
  const byId = Object.fromEntries(inv.items.map(i => [i.invoiceItemID, i]));
  // Items sharing a carrier order are grouped (removal acts on the whole order); everything else stands alone.
  const blocks = []; const seen = new Set();
  inv.items.forEach(it => {
    if (it.orderId) { if (seen.has(it.orderId)) return; seen.add(it.orderId); blocks.push({ order: it.orderId, items: inv.items.filter(x => x.orderId === it.orderId) }); }
    else blocks.push({ item: it });
  });
  const row = (it, inGroup) => <V2Item key={it.invoiceItemID} item={it} inGroup={inGroup} isDraft={isDraft} smartPayOn={smartPayOn} paid={paid} reloading={reloading}
    financed={fk.includes(String(it.invoiceItemID))} linkedName={it.linkedTo && byId[it.linkedTo] ? byId[it.linkedTo].skuDesc : null} onRemove={onRemove} onPortCorrect={onPortCorrect} />;
  return (
    <section className="px-5 md:px-7 pt-4 pb-3" aria-labelledby="v2-items-title">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 pb-2">
        <V2Label as="h2" id="v2-items-title" className="m-0 whitespace-nowrap">Items purchased</V2Label>
        <span className="text-[12px] text-text-3 tabular-nums whitespace-nowrap">{inv.items.length} {inv.items.length === 1 ? 'product' : 'products'}</span>
        <span className="w-px h-3.5 bg-border-strong" aria-hidden="true"></span>
        <span className="h-6 px-2 rounded-md bg-surface-2 border border-border-soft text-[12px] font-semibold text-text-2 inline-flex items-center tabular-nums whitespace-nowrap">{units} {units === 1 ? 'unit' : 'units'}</span>
        <div className="flex-1"></div>
        {isDraft && <V2IconAction label="Add Inventory" icon={<span className="w-4 h-4 inline-flex">{Icon.inventory}</span>} disabled={reloading} onClick={onAdd} />}
      </div>
      {inv.items.length === 0
        ? <div className="rounded-xl border border-dashed border-border-strong px-4 py-10 text-center text-[13px] text-text-2 my-2">No items on this invoice yet.</div>
        : <ul className="m-0 p-0">
            {blocks.map(b => b.item ? row(b.item, false) : (
              <li key={b.order} className="list-none py-4 border-t border-border-soft first:border-t-0">
                <section aria-label={'Carrier order ' + b.order} className="rounded-xl border border-border-soft overflow-hidden">
                  <div className="px-4 py-3 bg-surface-2 border-b border-border-soft flex flex-wrap sm:flex-nowrap items-start gap-x-3 gap-y-1.5">
                    <span className="w-9 h-9 flex-shrink-0 rounded-lg grid place-items-center bg-surface border border-border-soft text-text-2" aria-hidden="true"><i className="pi pi-objects-column text-[14px]"></i></span>
                    <div className="min-w-0 flex-1">
                      <h3 className="m-0 text-[14px] font-semibold text-text-1">{(b.items[0].carrier ? INVD_CARRIER_LABEL[b.items[0].carrier] + ' ' : '') + 'carrier order'}</h3>
                      <InvdMeta parts={[<span className="font-mono">{b.order}</span>, b.items.length + ' items', isDraft && 'Removed together']} />
                    </div>
                    {isDraft && <div className="sm:order-last"><PgIconBtn icon="pi pi-trash" danger label={'Remove order ' + b.order} disabled={reloading} onClick={() => onRemove(b.items[0])} /></div>}
                    <div className="order-last sm:order-none basis-full sm:basis-auto pl-12 sm:pl-0 sm:text-right flex-shrink-0 flex sm:block items-baseline gap-2">
                      <div className="text-[15px] font-bold tabular-nums text-text-1">{invdFmt(b.items.reduce((sum, it) => sum + invdLineTotal(it), 0))}</div>
                      <div className="text-[11.5px] text-text-3 sm:mt-0.5">Order total</div>
                    </div>
                  </div>
                  <ul className="m-0 px-4">{b.items.map(it => row(it, true))}</ul>
                </section>
              </li>
            ))}
          </ul>}
    </section>
  );
}

// ── Right panel (white): Sale type · Purchase details · SmartPay (callouts) ┊ totals · Due · tenders · action (pinned to the foot) ──
function V2Panel({ inv, totals, smartPayOn, reloading, finalizing, loadingReceipt, onManageLease, onTakePayment, onFinalize, onViewReceipt }) {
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
  const Row = ({ l, r, cls = '' }) => <div className={'flex items-center justify-between gap-3 text-[13px] ' + cls}><span>{l}</span><span className="tabular-nums">{r}</span></div>;
  const reason = blockReason && <div id="v2-block-reason"><V2Message severity="warn" size="small">{blockReason}</V2Message></div>;

  let action;
  if (st === 4) action = (
    <div className="flex flex-col gap-3">
      <V2Message severity="success" size="small" subtitle={invdFmt(totals.amountPaid) + ' received at the counter. Nothing further is owed.'}>Paid in full</V2Message>
      <DsBtn label="View receipt" severity="secondary" fluid size="large" icon={<i className="pi pi-receipt"></i>} loading={loadingReceipt} disabled={reloading} onClick={onViewReceipt} />
    </div>
  );
  else if (st === 6) action = <V2Message severity="info" size="small" subtitle={invdFmt(totals.amountPaid) + ' returned to the original payment method. Nothing is owed and no further payment can be taken.'}>Refunded</V2Message>;
  else if (st === 5) action = <V2Message severity="error" size="small" subtitle="Voided invoices can’t take payment and can’t be printed.">Invoice voided</V2Message>;
  else if (inv.items.length > 0 && totals.dueToday <= 0) action = (
    <div className="flex flex-col gap-3">{reason}
      <DsBtn label="Finalize $0.00 invoice" fluid size="large" loading={finalizing} disabled={!payReady} describedBy={blockReason ? 'v2-block-reason' : null} onClick={onFinalize} />
    </div>
  );
  else if (!([1, 2, 3].includes(st) && totals.dueToday > 0)) action = <p className="text-[13px] text-text-2 text-center m-0 py-2">{inv.items.length === 0 ? 'Add items to this invoice before taking payment.' : 'Nothing due on this invoice.'}</p>;
  else action = (
    <div className="flex flex-col gap-3">
      {activationCount > 0 && <p className="text-[12px] text-text-2 m-0 flex items-start gap-2"><i className="pi pi-bolt text-[12px] mt-0.5 text-text-3" aria-hidden="true"></i>{activationCount === 1 ? '1 carrier line will be activated before the payment is taken.' : activationCount + ' carrier lines will be activated before the payment is taken.'}</p>}
      {reason}
      <DsBtn label={'Take payment · ' + invdFmt(amountToTake)} fluid size="large" loading={finalizing} disabled={!payReady} describedBy={blockReason ? 'v2-block-reason' : null} onClick={onTakePayment} />
    </div>
  );

  return (
    <aside aria-label="Payment summary" className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm flex flex-col divide-y divide-border-soft lg:max-h-[calc(100vh-152px)] overflow-hidden">
      <div className="px-5 py-3.5 flex items-center justify-between gap-3">
        <V2Label>Sale type</V2Label>
        <span className="text-[13.5px] font-semibold text-text-1 text-right">{saleType}</span>
      </div>
      {inv.items.length > 0 && (
        <div className="px-5 py-4 min-h-[96px] flex-shrink lg:overflow-y-auto scroll-thin">
          <V2Label className="mb-2.5">Purchase details</V2Label>
          <ul className="m-0 p-0 flex flex-col gap-2">
            {inv.items.map(i => (
              <li key={i.invoiceItemID} className="list-none flex items-center justify-between gap-3 text-[13px]">
                <span className="min-w-0 text-text-1">{i.skuDesc} <span className="text-text-3 tabular-nums">×{i.quantity}</span></span>
                <span className="tabular-nums text-text-1 flex-shrink-0">{invdFmt(invdLineSubtotal(i))}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(smartPayOn && (!inv.smartPayData || d)) && (
        <div className="px-5 py-4 flex flex-col gap-2.5 flex-shrink-0">
          {!inv.smartPayData && <V2Message severity="warn" size="small" subtitle="This invoice is flagged as SmartPay but its lease data couldn't be read. Take payment for the full order total, or refresh the invoice.">SmartPay details unavailable</V2Message>}
          {d && d.inconsistent && <V2Message severity="warn" size="small" subtitle="This lease records two different prices for the same item, so the financed amount shown may be wrong. Payment can still be taken for the amount due; agreement actions are unavailable until the lease data is corrected.">SmartPay figures cannot be trusted</V2Message>}
          {d && actionBlock === 'noApplication' && <V2Message severity="info" size="small" subtitle="This lease has no SmartPay application number, so the agreement cannot be sent from here. Continue in the activation flow, or take payment for the amount due.">Lease cannot be actioned</V2Message>}
          {d && <SmartPayControl inv={inv} actionBlock={actionBlock} leaseFinanced={totals.leaseFinanced} onManage={onManageLease} disabled={reloading} />}
        </div>
      )}
      <div className="px-5 pt-4 pb-5 flex-shrink-0 flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5 text-text-1">
          <Row l={<span className="text-text-2">Tax &amp; fees</span>} r={invdFmt(totals.tax)} />
          <Row l={<span className="font-semibold">Order total</span>} r={<span className="font-semibold">{invdFmt(totals.orderTotal)}</span>} />
          {d && !d.inconsistent && <Row cls="text-qp-sage font-semibold" l="SmartPay lease" r={'−' + invdFmt(totals.leaseFinanced)} />}
          {d && !d.inconsistent && totals.planFinanced > 0 && <Row cls="text-qp-sage font-semibold" l="Plan paid through SmartPay" r={'−' + invdFmt(totals.planFinanced)} />}
        </div>
        <div className={'flex items-center justify-between gap-3 pt-3 border-t border-border-soft ' + (grey ? 'text-text-3' : 'text-text-1')}>
          <span className="text-[14px] font-bold">{dueLabel}</span>
          <span className="text-[22px] font-extrabold tracking-tight-2 tabular-nums leading-none">{st === 6 ? '−' : ''}{invdFmt(totals.dueToday)}</span>
        </div>
        {totals.payments.some(p => p.amount > 0) && (
          <div className="flex flex-col gap-1.5 -mt-1">
            {totals.payments.filter(p => p.amount > 0).map((p, k) => <Row key={k} cls="text-text-2" l={p.method} r={invdFmt(p.amount)} />)}
          </div>
        )}
        {![4, 5, 6].includes(st) && totals.payments.length > 0 && (
          <div className="flex flex-col gap-1.5 -mt-1 pt-2 border-t border-dashed border-border-soft">
            <Row cls="text-text-2" l="Amount paid" r={invdFmt(totals.amountPaid)} />
            <Row cls="text-text-1 font-bold" l="Balance due" r={invdFmt(totals.balanceDue)} />
          </div>
        )}
        {action}
      </div>
    </aside>
  );
}

// ── Page states ──
function V2Skeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading invoice…">
      <div className="flex items-center gap-4"><V2Skel width="44px" height="44px" borderRadius="12px" /><V2Skel width="200px" height="26px" /></div>
      <div className="grid gap-5 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_378px] items-stretch">
        <div className="bg-surface border border-border-soft rounded-2xl p-7 flex flex-col gap-4">
          <div className="flex items-center gap-3"><V2Skel width="36px" height="36px" borderRadius="8px" /><V2Skel width="220px" height="24px" /><div className="flex-1"></div><V2Skel width="260px" height="44px" borderRadius="12px" /></div>
          <V2Skel width="60%" height="14px" /><V2Skel height="44px" borderRadius="12px" />
          <V2Skel height="2px" />
          {[0, 1, 2].map(i => <div key={i} className="flex flex-col gap-2"><div className="flex justify-between"><V2Skel width="260px" height="16px" /><V2Skel width="80px" height="16px" /></div><V2Skel height="84px" borderRadius="12px" /></div>)}
        </div>
        <div className="bg-surface border border-border-soft rounded-2xl p-5 flex flex-col gap-3"><V2Skel height="18px" width="160px" /><V2Skel height="96px" borderRadius="12px" /><div className="flex-1"></div><V2Skel height="90px" /><V2Skel height="52px" borderRadius="12px" /></div>
      </div>
    </div>
  );
}

Object.assign(window, { V2InvoiceHead, V2Items, V2Panel, V2Skeleton, V2Label, V2FlowHead, V2Progress });
