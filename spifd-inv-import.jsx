// SPIFD Inventory — Manual Import (stepper + batch upload + staging + intake)

const IMP_DL_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" /><path d="M7 11l5 5 5-5" /><path d="M4 19h16" />
  </svg>
);
const IMP_FILE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" /><path d="M14 3v5h5" />
  </svg>
);
const IMP_HOW_STEPS = [
  { t: 'Download the sample', d: 'Grab the QPAY .csv sheet with the required columns.' },
  { t: 'Fill in your stock', d: 'One row per unit — SKU code, then a serial or a quantity.' },
  { t: 'Upload & review', d: 'Drop the file here, then check accepted/errors before adding to stock.' },
];

// SKU catalog combobox — same search-as-you-type pattern as InventorySearchField,
// adapted for catalog lookup (type + cost) since intake predates on-hand stock.
function SkuLookupField({ inputRef, query, setQuery, open, setOpen, onPick }) {
  const wrapRef = React.useRef(null);
  const q = query.trim().toLowerCase();
  const results = q ? SPIFD_SKUS.filter(s => s.skuDesc.toLowerCase().includes(q) || s.skuCode.toLowerCase().includes(q)).slice(0, 8) : [];

  React.useEffect(() => {
    const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={wrapRef} className="relative w-full">
      <InvField label="SKU" htmlFor="imp-sku" required hint="Search by SKU code or description, then pick a match.">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
          <input id="imp-sku" ref={inputRef} autoFocus role="combobox" aria-expanded={open} aria-autocomplete="list"
            value={query} onChange={e => { setQuery(e.target.value); setOpen(true); }} onFocus={() => query.trim() && setOpen(true)}
            placeholder="Search by SKU code or name" className={invInputCls + ' pl-9'} />
        </div>
      </InvField>
      {open && (
        <div role="listbox" aria-label="SKU search results"
          className="absolute z-30 left-0 right-0 mt-1.5 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
          {results.length === 0 ? (
            <div className="px-3 py-6 text-center">
              <div className="text-[12px] font-semibold text-text-1">{q ? 'No matching SKUs' : 'Start typing to search'}</div>
              <div className="text-[11px] text-text-2 mt-1">{q ? 'Try a different code or name.' : 'By SKU code or description.'}</div>
            </div>
          ) : (
            <div className="max-h-[280px] overflow-y-auto scroll-thin">
              {results.map(s => (
                <button key={s.carrierSKUID} type="button" role="option" onClick={() => onPick(s)}
                  className="w-full flex items-center gap-3 text-left border-b border-border-soft last:border-b-0 px-3 py-2.5 hover:bg-surface-2 transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-semibold text-text-1">{s.skuCode}</span>
                      <InvTag tone={s.carrierSKUTypeID === 1 ? 'sage' : s.carrierSKUTypeID === 2 ? 'moss' : 'amber'}>{SPIFD_SKU_TYPES[s.carrierSKUTypeID]}</InvTag>
                    </div>
                    <div className="text-[12.5px] text-text-1 truncate mt-0.5">{s.skuDesc}</div>
                  </div>
                  <div className="text-[12px] font-bold font-mono tabular-nums text-text-1 flex-shrink-0">{fmtMoney(s.cost)}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ManualImportView({ staged, setStaged, onIntake, intakeError, clearIntakeError, preset = {}, onCloseUpload, onCloseConfirm, onBack }) {
  const toast = useToast();
  const DS = window.QpayDesignSystem_d083ea || {};
  const presetSku = (preset.stage && preset.stage !== 'lookup')
    ? SPIFD_SKUS.find(x => x.carrierSKUTypeID === (preset.stage === 'serial' ? 1 : preset.stage === 'nonserial' ? 2 : 3)) || null
    : null;
  const [step, setStep] = React.useState(presetSku ? 2 : 1);
  const [tab, setTab] = React.useState('serial'); // serial | nonserial
  const [lookup, setLookup] = React.useState(presetSku); // resolved SKU
  const [skuQuery, setSkuQuery] = React.useState('');
  const [skuOpen, setSkuOpen] = React.useState(false);
  const [serial, setSerial] = React.useState('');
  const [serialErr, setSerialErr] = React.useState('');
  const [pendingSerials, setPendingSerials] = React.useState([]);
  const [qty, setQty] = React.useState('1');
  const [manualOpen, setManualOpen] = React.useState(!!presetSku);
  const [uploader, setUploader] = React.useState(!!preset.upload && preset.upload !== 'closed');
  const [confirming, setConfirming] = React.useState(!!preset.confirm);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitErr, setSubmitErr] = React.useState('');
  const codeRef = React.useRef(null);
  const serialRef = React.useRef(null);

  const serCount = staged.serialized.length;
  const nonSerCount = staged.nonSerialized.reduce((s, r) => s + r.qty, 0);
  const totalCount = serCount + nonSerCount;

  // Scanner-gun keyboard flow: stray keystrokes land in the field the step
  // expects, so a gun scan works without the rep touching the screen.
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      if (uploader || confirming) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const target = step === 1 ? codeRef.current : serialRef.current;
      target?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, uploader, confirming]);

  const pickSku = (sku) => {
    setLookup(sku); setStep(2); setSerial(''); setSerialErr(''); setQty('1'); setSkuQuery(''); setSkuOpen(false);
    setTimeout(() => serialRef.current?.focus(), 30);
  };

  const restart = () => { setStep(1); setLookup(null); setSkuQuery(''); setSkuOpen(false); setSerial(''); setSerialErr(''); setPendingSerials([]); setTimeout(() => codeRef.current?.focus(), 30); };

  // Scans build a local stack for this SKU; nothing joins staging until "Add to Intake".
  const addSerial = (e) => {
    e?.preventDefault();
    const v = serial.trim();
    if (!v) { setSerialErr('Scan or type a serial number.'); return; }
    const dupPending = pendingSerials.some(s => s.toLowerCase() === v.toLowerCase());
    if (dupPending) { setSerialErr(`Serial ${v} is already in this stack.`); toast('error', `Duplicate serial — ${v} is already in this stack.`); return; }
    const dupStaged = staged.serialized.some(r => r.serialNumber.toLowerCase() === v.toLowerCase());
    if (dupStaged) { setSerialErr(`Serial ${v} is already in this list.`); toast('error', `Duplicate serial — ${v} is already in this list.`); return; }
    const onHand = SPIFD_INVENTORY.some(r => r.serialNumber && r.serialNumber.toLowerCase() === v.toLowerCase());
    if (onHand) { setSerialErr(`Serial ${v} is already in branch stock.`); toast('error', `Duplicate serial — ${v} is already in inventory.`); return; }
    setSerialErr('');
    setPendingSerials(p => [v, ...p]);
    setSerial('');
    setTimeout(() => serialRef.current?.focus(), 30);
  };

  const removePending = (v) => setPendingSerials(p => p.filter(x => x !== v));

  const commitPending = () => {
    if (!pendingSerials.length) return;
    const rows = pendingSerials.map(v => ({ skuCode: lookup.skuCode, skuDesc: lookup.skuDesc, cost: lookup.cost, serialNumber: v }));
    setStaged(s => ({ ...s, serialized: [...rows, ...s.serialized] }));
    toast('success', `${rows.length} × ${lookup.skuCode} added to intake.`);
    setPendingSerials([]);
    restart();
  };

  const addQty = (e) => {
    e?.preventDefault();
    const n = parseInt(qty, 10);
    if (!(n > 0)) { setSerialErr('Quantity must be greater than 0.'); return; }
    setSerialErr('');
    setStaged(s => {
      const i = s.nonSerialized.findIndex(r => r.skuCode === lookup.skuCode);
      const list = s.nonSerialized.slice();
      if (i >= 0) list[i] = { ...list[i], qty: list[i].qty + n };
      else list.unshift({ skuCode: lookup.skuCode, skuDesc: lookup.skuDesc, cost: lookup.cost, qty: n });
      return { ...s, nonSerialized: list };
    });
    toast('success', `${n} × ${lookup.skuCode} added to intake.`);
    setQty('1');
    restart(); // back to 01 SKU lookup, ready for the next item
  };

  const submit = async () => {
    setSubmitting(true); setSubmitErr('');
    const ok = await onIntake({ serialized: staged.serialized, nonSerialized: staged.nonSerialized });
    setSubmitting(false);
    if (!ok) { setSubmitErr('The inventory service returned 503 Service Unavailable. Nothing was submitted — your batched items are untouched.'); return; }
    setSubmitErr('');
    setConfirming(false); onCloseConfirm && onCloseConfirm();
    // Fresh slate for the next intake: back to 01 SKU lookup with the code field focused.
    restart(); setQty('1'); setUploader(false);
  };

  return (
    <>
      <div className="flex flex-col gap-5">
        {DS.VFlowHead ? (
          <div className="relative">
            {React.createElement(DS.VFlowHead, { title: 'Add stock to this branch', sub: 'Look up units one at a time, or upload a CSV.', showBack: true, onBack })}
            <button onClick={onBack} aria-label="Back to inventory list" className="absolute left-0 top-0 w-11 h-11 z-10" style={{ background: 'transparent' }} />
          </div>
        ) : (
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Back" className="w-11 h-11 rounded-full bg-surface border border-border-soft flex items-center justify-center text-text-1 hover:bg-surface-2 transition-colors flex-shrink-0">
            <span className="w-4 h-4 inline-flex">{Icon.back}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-[18px] sm:text-[20px] font-bold tracking-tight-2 text-text-1 m-0 leading-tight">Add stock to this branch</h2>
            <p className="text-[12.5px] text-text-2 m-0 mt-0.5">Look up units one at a time, or upload a CSV.</p>
          </div>
        </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex gap-1 p-1 bg-surface-2 border border-border-soft rounded-xl w-fit">
            {[['serial', 'Serialized'], ['nonserial', 'Non-Serialized']].map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)}
                className={'h-11 px-4 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-colors ' + (totalCount > 0 && tab === id ? 'bg-surface text-text-1 shadow-qp-sm' : 'text-text-2 hover:text-text-1')}>{label}</button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <BtnGhost onClick={() => setUploader(true)} className="border border-border-soft bg-surface !h-11 !px-4 flex-shrink-0">
              <span className="w-4 h-4 inline-flex mr-1.5">{Icon.upload}</span>Batch import
            </BtnGhost>
            <BtnPrimary onClick={() => setManualOpen(true)} className="!h-11 !px-4 flex-shrink-0">
              <span className="w-4 h-4 inline-flex mr-1.5">{Icon.plus}</span>Add manually
            </BtnPrimary>
          </div>
        </div>

        {intakeError && (
          <div role="alert" className="px-4 py-3.5 rounded-xl border border-[rgba(185,35,29,0.38)] bg-[rgba(185,35,29,0.08)]">
            <div className="flex items-start gap-2.5">
              <span className="w-4 h-4 inline-flex text-qp-red mt-0.5 flex-shrink-0">{Icon.warning}</span>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-qp-red">Intake failed — nothing was submitted</div>
                <p className="text-[12px] text-text-2 m-0 mt-1 leading-snug">{intakeError} Your batched items are untouched. Retry when you’re ready.</p>
                <div className="flex gap-2 mt-2.5">
                  <button onClick={() => setConfirming(true)} className="h-11 px-4 rounded-lg bg-qp-red text-white text-[12.5px] font-bold shadow-qp-btn hover:brightness-95 focus-visible:ring-2 focus-visible:ring-qp-red transition-all">Retry intake</button>
                  <button onClick={clearIntakeError} className="h-11 px-3.5 rounded-lg text-[12.5px] font-semibold text-text-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red transition-colors">Dismiss</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {totalCount === 0 ? (
          <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm flex-1 flex flex-col justify-center min-h-[520px]">
            <StateBlock kind="empty" icon={Icon.box} title="Nothing queued for intake" body="Add stock manually or upload a CSV to start a batch." />
          </section>
        ) : tab === 'serial' ? (
          <StagedList title="Serialized Intake" count={serCount} emptyTitle="No serialized units in this batch" emptyBody="Add manually or batch import to add units."
            columns={[['SKU', true], ['Serial number', true], ['Description', false], ['Cost', true, 'right']]}
            rows={staged.serialized.map((r, i) => ({
              key: r.serialNumber,
              cells: [r.skuCode, <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-surface-2 border border-border-soft text-[11px] font-mono"><span className="text-text-3 font-bold">S/N</span>{r.serialNumber}</span>, r.skuDesc, fmtMoney(r.cost)],
              onRemove: () => setStaged(s => ({ ...s, serialized: s.serialized.filter((_, j) => j !== i) })),
              removeLabel: `Remove serial ${r.serialNumber} from the batch`,
            }))} />
        ) : (
          <StagedList title="Non-Serialized Intake" count={nonSerCount} emptyTitle="No quantities in this batch" emptyBody="Add manually or batch import to add a quantity."
            columns={[['SKU', true], ['Description', false], ['Qty', true, 'right']]}
            rows={staged.nonSerialized.map((r, i) => ({
              key: r.skuCode,
              cells: [r.skuCode, r.skuDesc, '×' + fmtInt(r.qty)],
              onRemove: () => setStaged(s => ({ ...s, nonSerialized: s.nonSerialized.filter((_, j) => j !== i) })),
              removeLabel: `Remove ${r.skuCode} from the batch`,
            }))} />
        )}

        {totalCount > 0 && (
        <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm px-5 py-4 flex items-center gap-8 flex-wrap">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-3 mb-0.5">Total units</div>
            <div className="text-[20px] font-extrabold text-text-1 font-mono tabular-nums">{fmtInt(totalCount)}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-3 mb-0.5">Batch cost</div>
            <div className="text-[20px] font-extrabold text-text-1 font-mono tabular-nums">{fmtMoney(staged.serialized.reduce((s, r) => s + (r.cost || 0), 0))}</div>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {totalCount > 0 && (
              <button onClick={() => setStaged({ serialized: [], nonSerialized: [] })}
                className="h-11 px-2 text-[12.5px] font-semibold text-text-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red rounded-lg transition-colors">Clear</button>
            )}
            <button onClick={() => { clearIntakeError(); setConfirming(true); }} disabled={!totalCount}
              className="h-11 px-5 rounded-xl bg-qp-red text-white text-[13.5px] font-bold shadow-qp-btn hover:brightness-95 active:translate-y-px disabled:bg-border-strong disabled:text-text-3 disabled:shadow-none disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-all inline-flex items-center gap-2 whitespace-nowrap">
              <span className="w-4 h-4 inline-flex">{Icon.check}</span>Intake devices ({fmtInt(totalCount)})
            </button>
          </div>
        </div>
        )}
      </div>

      {manualOpen && (
        <InvSideDrawer title="Add stock manually" sub={step === 2 && lookup ? lookup.skuCode : 'Look up a SKU, then scan serials or enter a quantity.'}
          width={460} onClose={() => { setPendingSerials([]); setManualOpen(false); }}
          footer={<BtnGhost onClick={() => { setPendingSerials([]); setManualOpen(false); }} className="ml-auto">Cancel</BtnGhost>}>
          {step === 1 ? (
            <SkuLookupField inputRef={codeRef} query={skuQuery} setQuery={setSkuQuery} open={skuOpen} setOpen={setSkuOpen} onPick={pickSku} />
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-surface-2 border border-border-soft mb-4 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[12px] font-semibold text-text-1">{lookup.skuCode}</span>
                    <InvTag tone={lookup.carrierSKUTypeID === 1 ? 'sage' : lookup.carrierSKUTypeID === 2 ? 'moss' : 'amber'}>{SPIFD_SKU_TYPES[lookup.carrierSKUTypeID]}</InvTag>
                  </div>
                  <div className="text-[13px] text-text-1 mt-1">{lookup.skuDesc}</div>
                  <div className="text-[11.5px] text-text-2 mt-0.5 font-mono tabular-nums">Cost {fmtMoney(lookup.cost)}</div>
                </div>
                <button onClick={restart}
                  className="h-11 px-3.5 rounded-lg border border-border-soft text-[12px] font-semibold text-text-2 hover:text-text-1 hover:border-border-strong focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">Change SKU</button>
              </div>

              {lookup.carrierSKUTypeID === 3 && (
                <div role="alert" className="px-4 py-3.5 rounded-xl border border-qp-yellow/45 bg-qp-yellow/12 flex items-start gap-2.5">
                  <span className="w-4 h-4 inline-flex text-[#8A6A00] mt-0.5 flex-shrink-0">{Icon.warning}</span>
                  <p className="text-[12.5px] text-text-1 m-0 leading-snug"><strong>Service SKUs can’t be taken into stock.</strong> {lookup.skuCode} is a service item — it is billed at the point of sale and has no physical inventory. Look up a different SKU.</p>
                </div>
              )}

              {lookup.carrierSKUTypeID === 1 && (
                <>
                  <form onSubmit={addSerial} className="flex flex-col gap-3">
                    <InvField label="Serial number (IMEI / ICCID)" htmlFor="imp-serial" required error={serialErr}
                      hint={serialErr ? null : 'Add as many serials as you like, then send the whole stack to intake.'}>
                      <div className="flex gap-2">
                        <input id="imp-serial" ref={serialRef} autoFocus value={serial} onChange={e => { setSerial(e.target.value); setSerialErr(''); }}
                          placeholder="Scan serial" className={invInputCls + ' font-mono tabular-nums max-w-[220px]'} />
                        <button type="submit" className="h-11 px-4 rounded-lg border border-border-soft bg-surface text-text-1 text-[12px] font-bold uppercase tracking-wider flex items-center gap-1.5 hover:border-border-strong focus-visible:ring-2 focus-visible:ring-qp-red focus-visible:ring-offset-2 transition-all flex-shrink-0">
                          <span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add
                        </button>
                      </div>
                    </InvField>
                  </form>

                  {pendingSerials.length > 0 && (
                    <div className="mt-4 bg-surface-2 border border-border-soft rounded-xl overflow-hidden">
                      <div className="px-3.5 py-2.5 border-b border-border-soft flex items-center gap-2">
                        <span className="text-[11.5px] font-bold text-text-1">Stacked for {lookup.skuCode}</span>
                        <span className="ml-auto inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold font-mono tabular-nums bg-text-1 text-bg">{pendingSerials.length}</span>
                      </div>
                      <div className="max-h-[220px] overflow-y-auto scroll-thin">
                        {pendingSerials.map(v => (
                          <div key={v} className="flex items-center gap-2 px-3.5 py-2 border-b border-border-soft last:border-b-0">
                            <span className="font-mono text-[12px] text-text-1 truncate">{v}</span>
                            <button type="button" onClick={() => removePending(v)} aria-label={`Remove ${v} from the stack`}
                              className="ml-auto w-7 h-7 grid place-items-center rounded-md text-text-3 hover:text-qp-red hover:bg-surface focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">
                              <span className="w-3.5 h-3.5 inline-flex">{Icon.close}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="p-3">
                        <button type="button" onClick={commitPending}
                          className="w-full h-11 rounded-lg bg-qp-red text-white shadow-qp-btn text-[12px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-110 active:translate-y-px focus-visible:ring-2 focus-visible:ring-qp-red focus-visible:ring-offset-2 transition-all">
                          Add {pendingSerials.length} to Intake
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {lookup.carrierSKUTypeID === 2 && (
                <form onSubmit={addQty} className="flex flex-col gap-3">
                  <InvField label="Quantity" htmlFor="imp-qty" required error={serialErr} hint={serialErr ? null : 'Must be greater than 0.'}>
                    <div className="flex gap-2">
                      <div className="inline-flex items-center h-11 rounded-lg border border-border-soft bg-surface-2 overflow-hidden flex-shrink-0">
                        <button type="button" onClick={() => setQty(q => String(Math.max(1, (parseInt(q, 10) || 1) - 1)))} disabled={(parseInt(qty, 10) || 1) <= 1} aria-label="Decrease quantity"
                          className="w-11 h-full grid place-items-center text-text-2 hover:text-qp-red hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                          <span className="w-3.5 h-3.5 inline-flex"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14"/></svg></span>
                        </button>
                        <input id="imp-qty" ref={serialRef} autoFocus inputMode="numeric" value={qty} onChange={e => { setQty(e.target.value.replace(/[^0-9]/g, '')); setSerialErr(''); }}
                          className="w-14 h-full text-center font-bold font-mono tabular-nums text-[15px] text-text-1 bg-transparent border-0 focus:outline-none" />
                        <button type="button" onClick={() => setQty(q => String((parseInt(q, 10) || 0) + 1))} aria-label="Increase quantity"
                          className="w-11 h-full grid place-items-center text-text-2 hover:text-qp-red hover:bg-surface transition-colors">
                          <span className="w-3.5 h-3.5 inline-flex">{Icon.plus}</span>
                        </button>
                      </div>
                      <button type="submit" className="h-11 px-4 rounded-lg bg-qp-red text-white shadow-qp-btn text-[12px] font-bold uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:translate-y-px focus-visible:ring-2 focus-visible:ring-qp-red focus-visible:ring-offset-2 transition-all flex-shrink-0">
                        <span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add to Intake
                      </button>
                    </div>
                  </InvField>
                </form>
              )}
            </>
          )}
        </InvSideDrawer>
      )}

      {uploader && <BatchUploadDialog staged={staged} initial={preset.upload === 'closed' ? 'pick' : (preset.upload || 'pick')}
        onClose={() => { setUploader(false); onCloseUpload && onCloseUpload(); }}
        onStage={(ser, non) => {
          setStaged(s => {
            const nonList = s.nonSerialized.slice();
            non.forEach(r => {
              const i = nonList.findIndex(x => x.skuCode === r.skuCode);
              if (i >= 0) nonList[i] = { ...nonList[i], qty: nonList[i].qty + r.qty }; else nonList.push(r);
            });
            return { serialized: [...ser, ...s.serialized], nonSerialized: nonList };
          });
          setUploader(false); onCloseUpload && onCloseUpload();
          toast('success', `${ser.length + non.reduce((a, b) => a + b.qty, 0)} item(s) added to the batch.`);
        }} />}

      {confirming && (
        <InvSideDrawer title="Confirm intake" sub={`${fmtInt(totalCount)} unit(s) · branch #74002222`} width={460} onClose={() => { if (!submitting) { setConfirming(false); onCloseConfirm && onCloseConfirm(); } }}
          footer={<>
            <BtnGhost onClick={() => { setConfirming(false); onCloseConfirm && onCloseConfirm(); }} disabled={submitting}>Back</BtnGhost>
            <div className="flex-1" />
            <BtnPrimary onClick={submit} disabled={submitting}>{submitting ? 'Submitting…' : (submitErr ? 'Retry submit' : 'Submit intake')}</BtnPrimary>
          </>}>
          <p className="text-[12.5px] text-text-2 mt-0 mb-4 leading-snug">Review the counts before they’re written to branch stock. Batched items stay put if the submission fails.</p>
          {submitErr && (
            <div role="alert" className="mb-4 px-3.5 py-3 rounded-xl border border-[rgba(185,35,29,0.38)] bg-[rgba(185,35,29,0.08)] flex items-start gap-2.5">
              <span className="w-4 h-4 inline-flex flex-shrink-0 mt-0.5 text-qp-red" aria-hidden="true">{Icon.warning}</span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-qp-red">Intake failed — nothing was submitted</div>
                <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">{submitErr}</p>
              </div>
            </div>
          )}
          <dl className="m-0 rounded-xl border border-border-soft overflow-hidden">
            {[['Serialized units', fmtInt(serCount)], ['Non-serialized quantity', fmtInt(nonSerCount)], ['Distinct SKUs', fmtInt(new Set([...staged.serialized.map(r => r.skuCode), ...staged.nonSerialized.map(r => r.skuCode)]).size)]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-4 py-3 border-b border-border-soft last:border-b-0 bg-surface-2">
                <dt className="text-[12.5px] text-text-2">{k}</dt>
                <dd className="m-0 text-[14px] font-bold font-mono tabular-nums text-text-1">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between px-4 py-3 mt-3 rounded-xl bg-qp-sage/10 border border-qp-sage/30">
            <span className="text-[12.5px] font-semibold text-text-1">Total units</span>
            <span className="text-[20px] font-extrabold font-mono tabular-nums text-qp-sage">{fmtInt(totalCount)}</span>
          </div>
        </InvSideDrawer>
      )}
    </>
  );
}

// ── Staged list card ──────────────────────────────────────────────────
function StagedList({ title, count, rows, columns, emptyTitle, emptyBody }) {
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  React.useEffect(() => { setPage(1); }, [rows.length]);
  const pageRows = rows.slice((page - 1) * perPage, page * perPage);
  return (
    <section className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border-soft flex items-center gap-2">
        <h3 className="text-[13px] font-bold text-text-1 m-0">{title}</h3>
        <span className={'ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold font-mono tabular-nums ' + (count > 0 ? 'bg-text-1 text-bg' : 'bg-surface-2 border border-border-soft text-text-3')} aria-label={fmtInt(count) + ' staged'}>{fmtInt(count)}</span>
      </div>
      {rows.length === 0 ? (
        <StateBlock kind="empty" icon={Icon.box} title={emptyTitle} body={emptyBody} />
      ) : (
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-[12.5px]">
            <thead className="bg-surface-2">
              <tr className="border-b border-border-soft">
                {columns.map(([label, mono, align]) => (
                  <th key={label} scope="col" className={'px-3 py-2 font-bold text-[10px] uppercase tracking-wider text-text-3 ' + (align === 'right' ? 'text-right' : 'text-left') + (label === columns[0][0] ? ' pl-4' : '')}>{label}</th>
                ))}
                <th scope="col" className="px-3 py-2 text-right font-bold text-[10px] uppercase tracking-wider text-text-3 pr-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map(r => (
                <tr key={r.key} className="border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors">
                  {r.cells.map((c, i) => (
                    <td key={i} className={'px-3 py-2.5 text-text-2 truncate max-w-[220px] ' + (columns[i][1] ? 'font-mono tabular-nums' : '') + (columns[i][2] === 'right' ? ' text-right' : '') + (i === 0 ? ' pl-4' : '')}>{c}</td>
                  ))}
                  <td className="px-3 py-2.5 pr-4">
                    <div className="flex items-center justify-end">
                      <ActionBtn label={r.removeLabel} tone="red" onClick={r.onRemove}>{Icon.trash}</ActionBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 0 && (
        <Pager total={rows.length} page={page} perPage={perPage} onPage={setPage} onPerPage={setPerPage} noun="rows" />
      )}
    </section>
  );
}

// ── Batch upload dialog ───────────────────────────────────────────────
function BatchUploadDialog({ staged, onClose, onStage, initial = 'pick' }) {
  const preFilled = initial === 'filled' || initial === 'done';
  const [name, setName] = React.useState(preFilled ? 'sample-intake.csv' : '');
  const [text, setText] = React.useState(preFilled ? SPIFD_SAMPLE_CSV : '');
  const [phase, setPhase] = React.useState('pick'); // pick | parsing | done
  const [done, setDone] = React.useState(0);
  const [total, setTotal] = React.useState(0);
  const [result, setResult] = React.useState({ serialized: [], nonSerialized: [], errors: [], skipped: [] });
  const [dragOver, setDragOver] = React.useState(false);
  const fileRef = React.useRef(null);

  const read = (file) => {
    const r = new FileReader();
    r.onload = () => { setName(file.name); setText(String(r.result || '')); };
    r.readAsText(file);
  };

  const parse = (src) => {
    const lines = (src || text).split(/\r?\n/).filter(l => l.trim().length);
    const body = lines.slice(1); // header row skipped
    setTotal(body.length); setDone(0); setPhase('parsing');
    const acc = { serialized: [], nonSerialized: [], errors: [], skipped: [] };
    const seen = new Set(staged.serialized.map(r => r.serialNumber.toLowerCase()));
    let i = 0;
    const tick = () => {
      if (i >= body.length) { setResult(acc); setPhase('done'); return; }
      const raw = body[i];
      const cols = raw.split(',').map(c => c.trim());
      const line = i + 2;
      const filled = cols.filter(Boolean);
      if (filled.length < 2) acc.errors.push({ line, raw, msg: 'Row needs at least two non-empty columns.' });
      else {
        const [codeCol, valCol] = cols;
        const sku = SPIFD_SKUS.find(s => s.skuCode.toLowerCase() === codeCol.toLowerCase());
        if (!sku) acc.errors.push({ line, raw, msg: `Unknown SKU “${codeCol}”.` });
        else if (sku.carrierSKUTypeID === 3) acc.skipped.push({ line, raw, msg: `Service SKU ${sku.skuCode} skipped.` });
        else if (sku.carrierSKUTypeID === 1) {
          if (/^\d+$/.test(valCol) && valCol.length < 14) acc.errors.push({ line, raw, msg: `${sku.skuCode} is serialized — column 2 must be a serial, not a quantity.` });
          else if (seen.has(valCol.toLowerCase())) acc.errors.push({ line, raw, msg: `Duplicate serial ${valCol}.` });
          else { seen.add(valCol.toLowerCase()); acc.serialized.push({ skuCode: sku.skuCode, skuDesc: sku.skuDesc, cost: sku.cost, serialNumber: valCol }); }
        } else {
          if (!/^\d+$/.test(valCol) || +valCol <= 0) acc.errors.push({ line, raw, msg: `${sku.skuCode} is non-serialized — column 2 must be a quantity greater than 0.` });
          else {
            const ex = acc.nonSerialized.find(r => r.skuCode === sku.skuCode);
            if (ex) ex.qty += +valCol; else acc.nonSerialized.push({ skuCode: sku.skuCode, skuDesc: sku.skuDesc, cost: sku.cost, qty: +valCol });
          }
        }
      }
      i++; setDone(i);
      setTimeout(tick, 45);
    };
    setTimeout(tick, 60);
  };

  // Tweak-driven jump straight to the parsed-results state.
  React.useEffect(() => { if (initial === 'done') parse(SPIFD_SAMPLE_CSV); }, []);

  const okCount = result.serialized.length + result.nonSerialized.reduce((a, b) => a + b.qty, 0);
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <InvSideDrawer title="Batch import" sub={name || 'CSV — SKU code, serial or quantity'} onClose={onClose} width={460}
      footer={phase === 'done' ? <>
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <div className="flex-1" />
        <BtnPrimary onClick={() => onStage(result.serialized, result.nonSerialized)} disabled={!okCount}>Add {fmtInt(okCount)} item(s) to the batch</BtnPrimary>
      </> : <>
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <div className="flex-1" />
        <BtnPrimary onClick={() => parse()} disabled={!text.trim() || phase === 'parsing'}>{phase === 'parsing' ? 'Parsing…' : 'Parse file'}</BtnPrimary>
      </>}>
      {phase === 'pick' && (
        <div className="flex flex-col gap-5">
          {/* Sample chip — same treatment as the POS bulk-activation template row */}
          <div className="bg-surface-2 border border-border-soft rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-qp-yellow/15 text-[#8A6A00] grid place-items-center flex-shrink-0" aria-hidden="true">
              <span className="w-[18px] h-[18px] inline-flex">{IMP_FILE_ICON}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold text-text-1">Stock intake template</div>
              <div className="text-[11px] text-text-2 leading-snug mt-0.5">.csv — SKU code, then serial or quantity</div>
            </div>
            <BtnGhost onClick={() => { setName('sample-intake.csv'); setText(SPIFD_SAMPLE_CSV); }} aria-label="Download sample intake csv" className="border border-border-soft bg-surface flex-shrink-0 !px-3">
              <span className="w-4 h-4 inline-flex">{IMP_DL_ICON}</span><span className="hidden sm:inline">Sample</span>
            </BtnGhost>
          </div>

          {!text ? (
            <>
              <div role="button" tabIndex={0} aria-label="Choose a CSV file or drop one here"
                onClick={() => fileRef.current && fileRef.current.click()}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) read(f); }}
                className={'cursor-pointer rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center px-6 py-14 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red ' +
                  (dragOver ? 'border-qp-red bg-[rgba(185,35,29,0.05)]' : 'border-border-strong hover:border-qp-red hover:bg-surface-2')}>
                <div className="w-16 h-16 rounded-2xl bg-[rgba(185,35,29,0.08)] text-qp-red grid place-items-center mb-4">
                  <span className="w-8 h-8 inline-flex">{Icon.upload}</span>
                </div>
                <div className="text-[16px] font-bold tracking-tight-2 text-text-1">Drop your intake sheet here</div>
                <div className="text-[12.5px] text-text-2 mt-1.5 max-w-[340px]">or click to browse — accepts .csv, parsed in the browser and never uploaded</div>
                <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden"
                  onChange={e => e.target.files[0] && read(e.target.files[0])} />
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-qp-sage/30 bg-qp-sage/[0.05] flex flex-col items-center justify-center text-center px-6 py-10">
                <div className="w-16 h-16 rounded-2xl bg-qp-sage/12 text-qp-sage grid place-items-center mb-4">
                  <span className="w-8 h-8 inline-flex">{IMP_FILE_ICON}</span>
                </div>
                <div className="text-[15px] font-bold tracking-tight-2 text-text-1 break-all">{name || 'pasted.csv'}</div>
                <div className="text-[12px] text-text-2 mt-1 font-mono tabular-nums">{text.split(/\r?\n/).filter(l => l.trim()).length - 1} data row(s) · ready to parse</div>
                <button onClick={() => { setName(''); setText(''); }}
                  className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-2 hover:text-qp-red focus-visible:ring-2 focus-visible:ring-qp-red rounded-lg px-2 py-1 transition-colors">
                  <span className="w-4 h-4 inline-flex">{Icon.trash}</span>Remove file
                </button>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">Preview</div>
                <pre className="m-0 p-3 rounded-lg bg-surface-2 border border-border-soft text-[11.5px] font-mono text-text-2 overflow-x-auto scroll-thin max-h-[180px]">{text}</pre>
              </div>
            </>
          )}
          <p className="text-[11.5px] text-text-3 m-0">The header row is skipped. Rows with commas inside a field aren’t supported by this parser — quote-free values only.</p>
        </div>
      )}

      {phase === 'parsing' && (
        <div className="py-8">
          <div className="flex items-center justify-between text-[12.5px] font-semibold text-text-1 mb-2">
            <span>Validating rows</span>
            <span className="font-mono tabular-nums">{done} / {total}</span>
          </div>
          <div className="h-2 rounded-full bg-surface-2 border border-border-soft overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Batch parse progress">
            <div className="h-full bg-qp-sage transition-all" style={{ width: pct + '%' }} />
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="flex flex-col gap-4 h-full min-h-0">
          <div className="grid grid-cols-3 gap-3 flex-shrink-0">
            {[['Accepted', okCount, 'text-qp-sage'], ['Errors', result.errors.length, 'text-qp-red'], ['Skipped', result.skipped.length, 'text-text-2']].map(([l, v, c]) => (
              <div key={l} className="p-3.5 rounded-xl bg-surface-2 border border-border-soft">
                <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">{l}</div>
                <div className={'text-[22px] font-extrabold font-mono tabular-nums mt-1 ' + c}>{fmtInt(v)}</div>
              </div>
            ))}
          </div>
          {(result.errors.length > 0 || result.skipped.length > 0) && (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">Rows needing attention</div>
              <ul className="m-0 p-0 list-none rounded-xl border border-border-soft overflow-y-auto scroll-thin flex-1 min-h-0">
                {[...result.errors.map(e => ({ ...e, bad: true })), ...result.skipped].map((e, i) => (
                  <li key={i} className="px-4 py-2.5 border-b border-border-soft last:border-b-0 flex items-start gap-2.5">
                    <span className={'w-4 h-4 inline-flex flex-shrink-0 mt-0.5 ' + (e.bad ? 'text-qp-red' : 'text-text-3')}>{Icon.warning}</span>
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-text-1">Line {e.line} — {e.msg}</div>
                      <div className="text-[11px] font-mono text-text-3 truncate">{e.raw}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {okCount === 0 && <p className="text-[12.5px] text-text-2 m-0">Nothing in this file can be added. Fix the rows above and re-upload.</p>}
        </div>
      )}
    </InvSideDrawer>
  );
}

Object.assign(window, { ManualImportView, StagedList, BatchUploadDialog });
