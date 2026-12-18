// Invoice Detail — header (common UI). Back + invoice # on the page; card: icon + customer name + print actions,
// staff note callout, then a 5-block detail strip (status, date & time, branch, store, last updated).
const { VBadge: HdBadge, VProgressBar: HdProgress } = window.QpayDesignSystem_d083ea;

// Staff note: yellow callout, 2-line clamp + Show more, inline edit (280 max), dashed "Add a note" empty state.
function InvdNoteCallout({ notes, onSave, disabled }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const [more, setMore] = React.useState(false);
  const [clamped, setClamped] = React.useState(false);
  const pRef = React.useRef(null);
  React.useLayoutEffect(() => { const el = pRef.current; if (el) setClamped(el.scrollHeight > el.clientHeight + 1); }, [notes, more, editing]);
  const start = () => { setDraft(notes || ''); setEditing(true); };
  const save = () => { const v = draft.trim(); if (v !== (notes || '').trim()) onSave(v); setEditing(false); };
  if (editing) return (
    <div className="flex flex-col gap-2">
      <label className="sr-only" htmlFor="invd-note">Notes</label>
      <textarea id="invd-note" autoFocus rows={3} maxLength={280} value={draft} placeholder="Add a note for staff" onChange={e => setDraft(e.target.value)}
        className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-border-soft text-[13px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] resize-y" />
      <div className="flex items-center gap-2">
        <DsBtn label="Cancel" severity="secondary" size="small" onClick={() => setEditing(false)} />
        <DsBtn label="Save" size="small" onClick={save} />
        <span className="ml-auto text-[11.5px] text-text-3 tabular-nums">{draft.length}/280</span>
      </div>
    </div>
  );
  if (!notes) return (
    <button type="button" onClick={start} disabled={disabled} className="w-full min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl border border-dashed border-border-strong text-[13px] font-semibold text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red">
      <i className="pi pi-plus text-[11px]"></i>Add a note for staff
    </button>
  );
  return (
    <div className="flex gap-2.5 rounded-xl bg-highlight border border-[rgba(250,174,66,0.35)] px-3.5 py-2.5">
      <i className="pi pi-bookmark text-[12px] text-[#8A6A00] mt-[5px] flex-shrink-0" aria-hidden="true"></i>
      <div className="flex-1 min-w-0">
        <p ref={pRef} className={'m-0 text-[13px] leading-relaxed text-text-1 whitespace-pre-wrap ' + (more ? '' : 'line-clamp-2')}>{notes}</p>
        {(clamped || more) && <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="mt-0.5 text-[12px] font-semibold text-[#8A6A00] hover:underline">{more ? 'Show less' : 'Show more'}</button>}
      </div>
      <button type="button" onClick={start} disabled={disabled} aria-label="Edit notes" className="flex-shrink-0 h-7 px-2 -my-0.5 rounded-md text-text-2 hover:text-text-1 hover:bg-[rgba(250,174,66,0.22)] inline-flex items-center gap-1.5 text-[12px] font-semibold disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-qp-red">
        <i className="pi pi-pencil text-[11px]"></i>Edit
      </button>
    </div>
  );
}

const InvdDetailBlock = ({ label, children, mono }) => (
  <div className="min-w-0">
    <PgLabel className="mb-1">{label}</PgLabel>
    <div className={'text-[13px] font-semibold text-text-1 tabular-nums ' + (mono ? 'font-mono' : '')}>{children}</div>
  </div>
);

function InvdHeader({ part, inv, canPrint, reloading, onBack, onSaveName, onSaveNotes, onPrintReceipt, onPrintInvoice, pdfLink, docBusy }) {
  const st = Object.values(INVD_STATUS).find(s => s.id === inv.invoiceStatusID);
  const updated = inv.modifiedBy ? (inv.modifiedDate ? `${inv.modifiedBy} · ${inv.modifiedDate}` : inv.modifiedBy) : '—';
  const details = [
    ['Status', st && st.label ? <HdBadge severity={st.sev}>{st.label}</HdBadge> : '—'],
    ['Date & time', invdFmtDateTime(inv.createDate)],
    ['Branch', inv.branchCode, true],
    ['Store', inv.storeName],
    ['Last updated', updated],
  ];
  if (part === 'title') return (
      <div className="flex items-center gap-3.5">
        <button type="button" onClick={onBack} aria-label="Back" className="w-10 h-10 flex-shrink-0 grid place-items-center rounded-xl border border-border-soft bg-surface text-text-1 hover:bg-surface-2 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
          <i className="pi pi-arrow-left text-[14px]"></i>
        </button>
        <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight-3 text-text-1 m-0 leading-tight">Invoice #{inv.invoiceID}</h1>
      </div>
  );
  return (
      <div className="relative bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
        <div className="px-5 md:px-6 py-4 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-4 md:items-center">
            <div className="min-w-0 flex-1 flex gap-3.5 items-center">
              <span className="w-12 h-12 flex-shrink-0 rounded-xl grid place-items-center bg-[rgba(185,35,29,0.08)] text-qp-red" aria-hidden="true"><i className="pi pi-receipt text-[18px]"></i></span>
              <div className="min-w-0 flex-1">
                <PgLabel className="mb-1">Customer</PgLabel>
                <InlineEdit value={inv.title} placeholder="Add a customer name" onSave={onSaveName} disabled={reloading}
                  display={v => <span className={'text-[15px] font-semibold truncate ' + (v ? 'text-text-1' : 'text-text-3')}>{v || 'Add a customer name'}</span>} />
              </div>
            </div>
            {canPrint && (
              <div className="flex flex-col gap-1.5 w-full md:w-auto md:items-end">
                <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:flex">
                  <DsBtn label="Print receipt" severity="secondary" icon={<i className="pi pi-receipt"></i>} disabled={reloading} loading={docBusy === 'receipt'} onClick={onPrintReceipt} />
                  <DsBtn label="Print invoice" severity="secondary" icon={<i className="pi pi-print"></i>} disabled={reloading} loading={docBusy === 'invoice'} onClick={onPrintInvoice} />
                </div>
                {pdfLink && <a href="#" onClick={e => e.preventDefault()} className="text-[12.5px] font-semibold inline-flex items-center gap-1.5 self-start md:self-end">Open invoice PDF<i className="pi pi-external-link text-[10px]"></i></a>}
              </div>
            )}
          </div>
          <InvdNoteCallout notes={inv.notes} onSave={onSaveNotes} disabled={reloading} />
        </div>
        <dl className="m-0 border-t border-border-soft grid grid-cols-2 xl:grid-cols-5">
          {details.map(([l, v, m], i) => (
            <div key={l} className={'px-5 md:px-6 py-3 min-w-0 border-border-soft ' + (i % 2 ? 'max-xl:border-l ' : '') + (i > 0 ? 'xl:border-l ' : '') + (i > 1 ? 'max-xl:border-t ' : '') + (i === 4 ? 'max-xl:col-span-2 max-xl:border-l-0' : '')}>
              <InvdDetailBlock label={l} mono={m}>{v}</InvdDetailBlock>
            </div>
          ))}
        </dl>
        {reloading && <div className="absolute left-0 right-0 bottom-0"><HdProgress mode="indeterminate" customClass="invd-thin-bar" /></div>}
      </div>
  );
}

Object.assign(window, { InvdHeader, InvdNoteCallout, InvdDetailBlock });
