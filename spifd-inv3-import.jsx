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

function ManualImportView({ tabHeader, staged, setStaged, onIntake, intakeError, clearIntakeError, preset = {}, onCloseUpload, onCloseConfirm, onCancel }) {
  const toast = useToast();
  const presetSku = (preset.stage && preset.stage !== 'lookup')
    ? SPIFD_SKUS.find(x => x.carrierSKUTypeID === (preset.stage === 'serial' ? 1 : preset.stage === 'nonserial' ? 2 : 3)) || null
    : null;
  const [step, setStep] = React.useState(presetSku ? 2 : 1);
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

  const serRowsV = staged.serialized.map((r, i) => ({
    key: r.serialNumber,
    cells: [r.serialNumber, r.skuCode, r.skuDesc, fmtMoney(r.cost)],
    onRemove: () => setStaged(s => ({ ...s, serialized: s.serialized.filter((_, j) => j !== i) })),
    removeLabel: `Remove serial ${r.serialNumber} from the batch`,
  }));
  const nonRowsV = staged.nonSerialized.map((r, i) => ({
    key: r.skuCode,
    cells: [r.skuCode, r.skuDesc, '×' + fmtInt(r.qty)],
    onRemove: () => setStaged(s => ({ ...s, nonSerialized: s.nonSerialized.filter((_, j) => j !== i) })),
    removeLabel: `Remove ${r.skuCode} from the batch`,
  }));

  return (
    <>
      <div className="flex flex-col gap-5">
        {(preset.intakeLayout || 'separate') !== 'separate' && tabHeader && <div className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden [&>div]:border-b-0">{tabHeader(null)}</div>}
        {(preset.intakeLayout || 'separate') !== 'separate' && <div className="bg-surface border border-border-soft rounded-xl shadow-qp-sm p-3.5 flex items-center gap-3.5">
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-bold text-text-1">Add stock to this branch</div>
            <div className="text-[11.5px] text-text-2">Look up units one at a time, or upload a CSV.</div>
          </div>
          <BtnGhost onClick={() => setUploader(true)} className="border border-border-soft bg-surface !h-9 !px-4 whitespace-nowrap flex-shrink-0">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.upload}</span>Batch import
          </BtnGhost>
          <BtnPrimary onClick={() => setManualOpen(true)} className="!h-9 !px-4 inline-flex items-center whitespace-nowrap flex-shrink-0">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.plus}</span>Add manually
          </BtnPrimary>
        </div>}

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

        {(preset.intakeLayout || 'separate') === 'separate' ? (
          <GroupedIntake staged={staged} setStaged={setStaged} serCount={serCount} nonSerCount={nonSerCount} totalCount={totalCount}
            onIntake={() => { clearIntakeError(); setConfirming(true); }}
            onClear={() => setStaged({ serialized: [], nonSerialized: [] })}
            onImport={() => setUploader(true)} onManual={() => setManualOpen(true)} onCancel={onCancel} tabHeader={tabHeader} />
        ) : (
          <IntakeBatch layout={preset.intakeLayout} staged={staged} setStaged={setStaged} serCount={serCount} nonSerCount={nonSerCount} totalCount={totalCount}
            serRows={serRowsV} nonRows={nonRowsV}
            onIntake={() => { clearIntakeError(); setConfirming(true); }}
            onClear={() => setStaged({ serialized: [], nonSerialized: [] })} />
        )}
      </div>

      {manualOpen && (
        <InvSideDrawer title="Add stock manually" sub={step === 2 && lookup ? (lookup.carrierSKUTypeID === 1 ? 'Scan or type each serial, then add them to the batch.' : 'Enter how many units you received.') : 'Look up a SKU, then scan serials or enter a quantity.'}
          width={460} fill={step === 2 && !!lookup && lookup.carrierSKUTypeID === 1}
          onClose={() => { setPendingSerials([]); setManualOpen(false); }}
          footer={(() => {
            // One stable footer for the whole drawer: Cancel + the drawer's primary. Only the count in the label changes.
            const ser = step === 2 && lookup && lookup.carrierSKUTypeID === 1;
            const non = step === 2 && lookup && lookup.carrierSKUTypeID === 2;
            const qn = parseInt(qty, 10) || 0;
            const n = ser ? pendingSerials.length : non ? qn : 0;
            const can = ser ? n > 0 : non ? qn > 0 : false;
            const skuInFooter = preset.changeSkuPos !== 'card' && step === 2 && lookup;
            return <>
              <div className="flex-1" />
              <button type="button" onClick={() => { setPendingSerials([]); setManualOpen(false); }} className="inv-btn-text !h-10 !px-4">Cancel</button>
              {skuInFooter && <button type="button" onClick={restart} className="inv-btn-sec !h-10">Change SKU</button>}
              <BtnPrimary disabled={!can} onClick={() => { if (ser) commitPending(); else if (non) addQty(); }} className="!h-10 !px-4 inline-flex items-center whitespace-nowrap">
                <span className="w-4 h-4 inline-flex mr-1.5">{Icon.plus}</span>{n > 0 ? `Add ${fmtInt(n)} to intake` : 'Add to intake'}
              </BtnPrimary>
            </>;
          })()}>
          {step === 1 ? (
            <SkuLookupField inputRef={codeRef} query={skuQuery} setQuery={setSkuQuery} open={skuOpen} setOpen={setSkuOpen} onPick={pickSku} />
          ) : (
            <>
              <div className="rounded-xl border border-border-soft bg-surface overflow-hidden mb-4 flex-shrink-0">
                <div className="flex items-start gap-3 p-4">
                  <span className="w-10 h-10 rounded-lg bg-surface-2 border border-border-soft grid place-items-center text-text-2 flex-shrink-0" aria-hidden="true"><span className="w-[18px] h-[18px] inline-flex">{Icon.box}</span></span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold text-text-1 leading-snug truncate" title={lookup.skuDesc}>{lookup.skuDesc}</div>
                    <div className="mt-1 flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[12px] text-text-2">{lookup.skuCode}</span>
                      <InvTag tone={lookup.carrierSKUTypeID === 1 ? 'sage' : lookup.carrierSKUTypeID === 2 ? 'moss' : 'amber'}>{SPIFD_SKU_TYPES[lookup.carrierSKUTypeID]}</InvTag>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <span className="text-[12px] text-text-2">Cost <span className="tabular-nums text-text-1 font-semibold">{fmtMoney(lookup.cost)}</span></span>
                      {preset.changeSkuPos === 'card' && <button type="button" onClick={restart} className="ml-auto flex-shrink-0 text-[12.5px] font-semibold text-qp-red hover:underline focus-visible:underline focus-visible:outline-none">Change SKU</button>}
                    </div>
                  </div>
                </div>
              </div>

              {lookup.carrierSKUTypeID === 3 && (
                <div role="alert" className="px-4 py-3 rounded-xl border border-qp-yellow/45 bg-qp-yellow/12 flex items-start gap-2.5">
                  <span className="w-4 h-4 inline-flex text-[color:var(--p-yellow-700)] mt-0.5 flex-shrink-0">{Icon.warning}</span>
                  <p className="text-[12.5px] text-text-1 m-0 leading-snug"><strong>Service SKUs can’t be taken into stock.</strong> {lookup.skuCode} is a service item — it is billed at the point of sale and has no physical inventory. Look up a different SKU.</p>
                </div>
              )}

              {lookup.carrierSKUTypeID === 1 && (
                <>
                  <form onSubmit={addSerial} className="flex flex-col gap-3 flex-shrink-0">
                    <InvField label="Serial number (IMEI / ICCID)" htmlFor="imp-serial" required error={serialErr}
                      hint={serialErr ? null : 'Add as many serials as you like, then send the whole stack to intake.'}>
                      <div className="flex gap-2">
                        <input id="imp-serial" ref={serialRef} autoFocus value={serial} onChange={e => { setSerial(e.target.value); setSerialErr(''); }}
                          placeholder="Scan serial" className={invInputCls + ' font-mono tabular-nums flex-1 min-w-0'} />
                        <button type="submit" className="h-11 px-3.5 rounded-lg border border-border-soft bg-surface text-text-1 text-[13px] font-semibold flex items-center gap-1.5 hover:bg-surface-2 hover:border-border-strong active:translate-y-px focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">
                          <span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add
                        </button>
                      </div>
                    </InvField>
                  </form>

                  {pendingSerials.length > 0 && (
                    <div className="mt-4 flex-1 min-h-0 flex flex-col bg-surface-2 border border-border-soft rounded-xl overflow-hidden">
                      <div className="px-3.5 py-2.5 border-b border-border-soft flex items-center gap-2 flex-shrink-0">
                        <span className="text-[11.5px] font-bold text-text-1">Stacked for {lookup.skuCode}</span>
                        <span className="ml-auto inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold font-mono tabular-nums bg-text-1 text-bg">{pendingSerials.length}</span>
                      </div>
                      <div className="flex-1 min-h-0 overflow-y-auto scroll-thin">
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
                    </div>
                  )}
                </>
              )}

              {lookup.carrierSKUTypeID === 2 && (
                <form onSubmit={addQty} className="flex flex-col gap-3">
                  <InvField label="Quantity" htmlFor="imp-qty" required error={serialErr} hint={serialErr ? null : 'Must be greater than 0. Press Enter or use the button below.'}>
                    <div className="flex gap-2">
                      <div className="inline-flex items-center h-10 rounded-lg border border-border-soft bg-surface overflow-hidden flex-shrink-0">
                        <button type="button" onClick={() => setQty(q => String(Math.max(1, (parseInt(q, 10) || 1) - 1)))} disabled={(parseInt(qty, 10) || 1) <= 1} aria-label="Decrease quantity"
                          className="w-9 h-full grid place-items-center text-text-2 hover:text-text-1 hover:bg-surface-2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                          <span className="w-3.5 h-3.5 inline-flex"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14"/></svg></span>
                        </button>
                        <input id="imp-qty" ref={serialRef} autoFocus inputMode="numeric" value={qty} onChange={e => { setQty(e.target.value.replace(/[^0-9]/g, '')); setSerialErr(''); }}
                          className="w-10 h-full text-center font-semibold tabular-nums text-[14px] text-text-1 bg-transparent border-x border-border-soft focus:outline-none" />
                        <button type="button" onClick={() => setQty(q => String((parseInt(q, 10) || 0) + 1))} aria-label="Increase quantity"
                          className="w-9 h-full grid place-items-center text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors">
                          <span className="w-3.5 h-3.5 inline-flex">{Icon.plus}</span>
                        </button>
                      </div>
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
            <div className="flex-1" />
            <button type="button" onClick={() => { setConfirming(false); onCloseConfirm && onCloseConfirm(); }} disabled={submitting} className="inv-btn-text !h-10 !px-4 disabled:opacity-40 disabled:pointer-events-none">Back</button>
            <BtnPrimary onClick={submit} disabled={submitting} className="!h-10 !px-5">{submitting ? 'Submitting…' : (submitErr ? 'Retry submit' : 'Submit intake')}</BtnPrimary>
          </>}>
          <p className="text-[13px] text-text-2 mt-0 mb-4 leading-snug">Review the counts before they’re written to branch stock. Batched items stay put if the submission fails.</p>
          {submitErr && (
            <div role="alert" className="mb-4 px-4 py-3 rounded-xl border border-[rgba(185,35,29,0.38)] bg-[rgba(185,35,29,0.08)] flex items-start gap-2.5">
              <span className="w-4 h-4 inline-flex flex-shrink-0 mt-0.5 text-qp-red" aria-hidden="true">{Icon.warning}</span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-qp-red">Intake failed — nothing was submitted</div>
                <p className="text-[11.5px] text-text-2 m-0 mt-0.5 leading-snug">{submitErr}</p>
              </div>
            </div>
          )}
          <dl className="m-0 rounded-xl border border-border-soft overflow-hidden">
            {[['Serialized units', fmtInt(serCount)], ['Non-serialized quantity', fmtInt(nonSerCount)], ['Distinct SKUs', fmtInt(new Set([...staged.serialized.map(r => r.skuCode), ...staged.nonSerialized.map(r => r.skuCode)]).size)]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-4 py-2.5 border-b border-border-soft last:border-b-0">
                <dt className="text-[12.5px] text-text-2">{k}</dt>
                <dd className="m-0 text-[14px] font-semibold tabular-nums text-text-1">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between px-4 py-2.5 mt-3 rounded-xl bg-qp-sage/10 border border-qp-sage/30">
            <span className="text-[12.5px] font-semibold text-text-1">Total units</span>
            <span className="text-[18px] font-bold tabular-nums text-qp-sage">{fmtInt(totalCount)}</span>
          </div>
        </InvSideDrawer>
      )}
    </>
  );
}

// ── v2: Intake batch — one card, collapsible (or tabbed) sections ────
// Same toggle icon as the design-system VAccordionHeader: 14px, right when collapsed, down when open.
const InvAccChevron = ({ open }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d={open ? 'M4 6l4 4 4-4' : 'M6 4l4 4-4 4'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
function StagedTable({ rows, columns }) {
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  React.useEffect(() => { setPage(1); }, [rows.length]);
  const pageRows = rows.slice((page - 1) * perPage, page * perPage);
  return (
    <>
      <ScrollFade>
        <table className="w-full text-[13px]">
          <thead className="bg-surface-2">
            <tr className="border-b border-border-soft">
              {columns.map(([label, , align], i) => (
                <th key={label} scope="col" className={'px-4 py-2.5 font-semibold text-[12px] text-text-2 whitespace-nowrap ' + (align === 'right' ? 'text-right' : 'text-left') + (i === 0 ? ' pl-5' : '')}>{label}</th>
              ))}
              <th scope="col" className="px-4 py-2.5 pr-5 text-right font-semibold text-[12px] text-text-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map(r => (
              <tr key={r.key} className="border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors">
                {r.cells.map((c, i) => (
                  <td key={i} className={'px-4 py-2.5 text-text-1 truncate max-w-[240px] ' + (columns[i][1] ? 'font-mono text-[12px]' : '') + (columns[i][2] === 'right' ? ' text-right tabular-nums' : '') + (i === 0 ? ' pl-5' : '')}>{c}</td>
                ))}
                <td className="px-4 py-2 pr-5">
                  <div className="flex items-center justify-end"><ActionBtn label={r.removeLabel} tone="red" onClick={r.onRemove}>{Icon.trash}</ActionBtn></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollFade>
      {rows.length > 10 && <Pager total={rows.length} page={page} perPage={perPage} onPage={setPage} onPerPage={setPerPage} noun="rows" />}
    </>
  );
}

function IntakeBatch({ layout = 'collapsed', staged, setStaged, serRows, nonRows, serCount, nonSerCount, totalCount, onIntake, onClear }) {
  const [open, setOpen] = React.useState({ ser: serCount > 0, non: nonSerCount > 0 });
  const [tab, setTab] = React.useState(serCount || !nonSerCount ? 'ser' : 'non');
  const prev = React.useRef({ ser: serCount, non: nonSerCount });
  React.useEffect(() => {
    if (serCount > prev.current.ser) { setOpen(o => ({ ...o, ser: true })); setTab('ser'); }
    if (nonSerCount > prev.current.non) { setOpen(o => ({ ...o, non: true })); setTab('non'); }
    prev.current = { ser: serCount, non: nonSerCount };
  }, [serCount, nonSerCount]);
  const sections = [
    { id: 'ser', title: 'Serialized', sub: 'Devices & SIMs tracked by IMEI / ICCID', count: serCount, rows: serRows,
      cols: [['Serial number', true], ['SKU', true], ['Description', false], ['Cost', false, 'right']], empty: 'No serialized units yet — use Add manually or Batch import.' },
    { id: 'non', title: 'Non-serialized', sub: 'Accessories tracked by quantity', count: nonSerCount, rows: nonRows,
      cols: [['SKU', true], ['Description', false], ['Qty', false, 'right']], empty: 'No quantities yet — use Add manually or Batch import.' },
  ];
  const Empty = ({ text, indent }) => (
    <div className={'py-4 pr-5 text-[13px] text-text-2 flex items-center gap-2.5 ' + (indent ? 'pl-12' : 'pl-5')}>
      <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0" aria-hidden="true">{Icon.box}</span>{text}
    </div>
  );
  const Count = ({ n }) => n > 0 ? <InvTag tone="sage">{fmtInt(n)} added</InvTag> : <InvTag>Empty</InvTag>;
  return (
    <section aria-label="Intake batch" className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border-soft flex items-center gap-3 flex-wrap">
        <div className="min-w-0 mr-auto">
          <h3 className="text-[14px] font-semibold text-text-1 m-0">Intake batch</h3>
          <p className="text-[12px] text-text-2 m-0 mt-0.5">Review items before they’re written to branch stock.</p>
        </div>
        {layout === 'tabs' && (
          <div role="tablist" aria-label="Batch sections" className="flex gap-1 p-1 bg-surface-2 border border-border-soft rounded-xl">
            {sections.map(s => {
              const on = tab === s.id;
              return (
                <button key={s.id} role="tab" aria-selected={on} onClick={() => setTab(s.id)}
                  className={'h-9 px-3 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-all focus-visible:ring-2 focus-visible:ring-qp-red ' + (on ? 'bg-surface text-text-1 shadow-qp-sm' : 'text-text-2 hover:text-text-1')}>
                  {s.title}
                  <span className={'min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold tabular-nums grid place-items-center ' + (s.count ? 'bg-text-1 text-bg' : 'bg-border-soft text-text-3')}>{fmtInt(s.count)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {layout === 'tabs' ? (() => {
        const s = sections.find(x => x.id === tab);
        return <div role="tabpanel" className="anim-in" key={s.id}>{s.rows.length ? <StagedTable rows={s.rows} columns={s.cols} /> : <Empty text={s.empty} />}</div>;
      })() : sections.map(s => (
        <div key={s.id} className="border-b border-border-soft last:border-b-0">
          <button onClick={() => setOpen(o => ({ ...o, [s.id]: !o[s.id] }))} aria-expanded={!!open[s.id]} aria-controls={'batch-' + s.id}
            className="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-surface-2 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-qp-red">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-text-1">{s.title}</span>
              <span className="block text-[12px] text-text-2 mt-0.5">{s.sub}</span>
            </span>
            <Count n={s.count} />
            <span className="w-[14px] h-[14px] inline-flex flex-shrink-0 text-text-3" aria-hidden="true"><InvAccChevron open={!!open[s.id]} /></span>
          </button>
          <div id={'batch-' + s.id} className="acc" data-open={!!open[s.id]}>
            <div className="acc-clip">
              <div className="border-t border-border-soft">{s.rows.length ? <StagedTable rows={s.rows} columns={s.cols} /> : <Empty text={s.empty} />}</div>
            </div>
          </div>
        </div>
      ))}

      <div className="px-5 py-3.5 border-t border-border-soft bg-surface-2 flex items-center gap-x-5 gap-y-3 flex-wrap">
        <dl className="m-0 flex items-center gap-x-5 gap-y-1 flex-wrap text-[13px]">
          {[['Serialized', serCount], ['Non-serialized', nonSerCount], ['Total units', totalCount], ...(staged ? [['Batch cost', fmtMoney(staged.serialized.reduce((a, r) => a + (r.cost || 0), 0) + staged.nonSerialized.reduce((a, r) => a + (r.cost || 0) * r.qty, 0))]] : [])].map(([k, v]) => (
            <div key={k} className="flex items-baseline gap-1.5"><dt className="text-text-2">{k}</dt><dd className="m-0 font-semibold tabular-nums text-text-1">{typeof v === 'number' ? fmtInt(v) : v}</dd></div>
          ))}
        </dl>
        <div className="ml-auto flex items-center gap-2">
          {totalCount > 0 && <BtnGhost onClick={onClear} className="!px-4">Clear</BtnGhost>}
          <BtnPrimary onClick={onIntake} disabled={!totalCount} className="!px-5">Intake {fmtInt(totalCount)} {totalCount === 1 ? 'unit' : 'units'}</BtnPrimary>
        </div>
      </div>
    </section>
  );
}

// ── v2: empty batch — one standard empty state instead of three empty cards ──
function IntakeEmpty({ onImport, onManual }) {
  const steps = [
    [Icon.search, 'Find the SKU', 'Search by SKU code or product name.'],
    [Icon.scan, 'Scan or set a quantity', 'Serials for devices, a count for accessories.'],
    [Icon.check, 'Review & intake', 'Check the batch, then add it to branch stock.'],
  ];
  return (
    <section aria-label="Intake batch is empty" className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden anim-in">
      <div className="px-6 pt-12 pb-10 flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-xl bg-surface-2 border border-border-soft grid place-items-center text-text-1 mb-4" aria-hidden="true">
          <span className="w-6 h-6 inline-flex">{Icon.truck}</span>
        </div>
        <h3 className="text-[18px] font-semibold tracking-tight-2 text-text-1 m-0">Start a new intake batch</h3>
        <p className="text-[13px] text-text-2 m-0 mt-1.5 max-w-[46ch] leading-snug" style={{ textWrap: 'pretty' }}>Add stock to this branch one unit at a time, or upload a CSV for larger deliveries.</p>
        <div className="flex items-center gap-2 mt-5 flex-wrap justify-center">
          <BtnGhost onClick={onImport} className="border border-border-soft bg-surface !px-4 whitespace-nowrap hover:border-border-strong">
            <span className="w-4 h-4 inline-flex">{Icon.upload}</span>Batch import
          </BtnGhost>
          <BtnPrimary onClick={onManual} className="!px-4 inline-flex items-center whitespace-nowrap">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.plus}</span>Add manually
          </BtnPrimary>
        </div>
      </div>
      <ol className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-3 border-t border-border-soft bg-surface-2">
        {steps.map(([ic, t, d], i) => (
          <li key={t} className={'px-5 py-4 flex items-start gap-3 ' + (i ? 'border-t sm:border-t-0 sm:border-l border-border-soft' : '')}>
            <span className="w-8 h-8 rounded-lg bg-surface border border-border-soft grid place-items-center text-text-2 flex-shrink-0" aria-hidden="true"><span className="w-4 h-4 inline-flex">{ic}</span></span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-text-1"><span className="text-text-3 tabular-nums mr-1.5">{i + 1}</span>{t}</span>
              <span className="block text-[12px] text-text-2 mt-0.5 leading-snug">{d}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── v2: Intake batch — one card, two clearly labelled sections ─────
// Keeps the fields of the current build:
//   Serialized     → SKU · Serial number · Description · Cost · Action (one row per unit)
//   Non-serialized → SKU · Description · Qty · Total · Action (one row per SKU)
// One shared footer with totals + the single Intake action.
function GroupedIntake({ tabHeader, staged, setStaged, serCount, nonSerCount, totalCount, onIntake, onClear, onImport, onManual, onCancel }) {
  const [flash, setFlash] = React.useState(null);
  const prev = React.useRef(null);
  React.useEffect(() => {
    const now = { ser: new Set(staged.serialized.map(r => r.serialNumber)), non: Object.fromEntries(staged.nonSerialized.map(r => [r.skuCode, r.qty])) };
    const p = prev.current; prev.current = now;
    if (!p) return;
    const newSer = staged.serialized.find(r => !p.ser.has(r.serialNumber));
    const grewNon = staged.nonSerialized.find(r => (p.non[r.skuCode] || 0) < r.qty);
    const key = newSer ? 's:' + newSer.serialNumber : grewNon ? 'n:' + grewNon.skuCode : null;
    if (!key) return;
    setFlash(key);
    const t = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(t);
  }, [staged]);

  // Most recently changed quantity row first.
  const order = React.useRef({});
  if (flash && flash.startsWith('n:')) order.current[flash] = Date.now();
  const nonRows = [...staged.nonSerialized].sort((x, y) => (order.current['n:' + y.skuCode] || 0) - (order.current['n:' + x.skuCode] || 0));
  const serRows = staged.serialized;
  const batchCost = serRows.reduce((s, r) => s + (r.cost || 0), 0) + nonRows.reduce((s, r) => s + (r.cost || 0) * r.qty, 0);

  const [pages, setPages] = React.useState({ ser: 1, non: 1 });
  const [per, setPer] = React.useState({ ser: 10, non: 10 });
  const slice = (k, rows) => rows.slice((pages[k] - 1) * per[k], pages[k] * per[k]);
  // Same table vocabulary as the main inventory list: white header, 12px semibold labels, px-4 py-2.5 cells.
  // Design-system table: 10px uppercase bold muted headers, px-3 (px-4 at edges) · py-2.5, row top borders.
  // DS VDataTable: white header, 12px semibold labels, 12px/16px cell padding, surface-200 row rules.
  const th = 'px-4 py-3 font-semibold text-[12px] text-text-2 whitespace-nowrap border-b border-border-soft ';
  const td = 'px-4 py-3 align-middle ';
  const rmBtn = (label, onClick) => <button type="button" aria-label={label} title="Remove" onClick={onClick} className="w-8 h-8 inline-grid place-items-center rounded-lg text-text-3 hover:text-qp-red hover:bg-[rgba(185,35,29,0.08)] focus-visible:ring-2 focus-visible:ring-qp-red transition-colors"><span className="w-4 h-4 inline-flex">{Icon.trash}</span></button>;

  // Sections only appear once they hold something.
  // Separate card per type: tinted header (stepper-style label · units · subtotal) → table → pager.
  // (was) One batch card: each section = stepper-style label row (units · subtotal on the right) → table → pager.
  const Section = ({ id, title, sub, icon, tone, count, subtotal, children, rows, empty }) => !rows.length ? null : (
    <div className="anim-in flex flex-col gap-2">
    {/* O1 — stepper-style title sits outside, above its own card; count follows the title */}
    <div className="px-1 flex items-baseline gap-2">
      <h4 className={'m-0 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ' + (id === 'ser' ? 'text-qp-sage' : 'text-qp-red font-bold')}>{title}</h4>
      <span className="text-[11px] text-text-3" aria-hidden="true">·</span>
      <span className="text-[11.5px] text-text-2 tabular-nums"><b className="text-text-1 font-semibold">{fmtInt(count)}</b> {count === 1 ? 'unit' : 'units'}</span>
    </div>
    <section aria-label={title} className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden">
      <ScrollFade>{children}</ScrollFade>
      <Pager total={rows.length} page={pages[id]} perPage={per[id]} onPage={n => setPages(p => ({ ...p, [id]: n }))} onPerPage={n => setPer(p => ({ ...p, [id]: n }))} noun="rows" compact />
    </section>
    </div>
  );

  return (
    <>
    {/* Option B page header — no panel: back + main Inventory title left, secondary actions right */}
    <header className="flex items-center gap-2 flex-wrap">
      <button type="button" onClick={onCancel} aria-label="Back to My inventory" title="Back to My inventory"
        className="w-10 h-10 -ml-2 grid place-items-center rounded-lg text-text-2 hover:text-text-1 hover:bg-surface focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">
        <span className="w-5 h-5 inline-flex">{Icon.back}</span>
      </button>
      <div className="min-w-0">
        <h1 className="m-0 text-[22px] sm:text-[26px] font-bold tracking-tight-3 text-text-1 leading-tight">Inventory</h1>
        <p className="m-0 mt-0.5 text-[12.5px] text-text-2">Stage devices, then intake them in one batch</p>
      </div>
      {totalCount > 0 && (
        <div className="ml-auto flex items-center gap-2 flex-shrink-0">
          <button type="button" onClick={onImport} className="inv-btn-sec !h-10"><span className="w-4 h-4 inline-flex">{Icon.upload}</span>Batch import</button>
          <button type="button" onClick={onManual} className="inv-btn-sec !h-10"><span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add manually</button>
        </div>
      )}
    </header>
    {totalCount === 0 && (
      <section aria-label="Add stock" className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden flex flex-col justify-center min-h-[max(360px,calc(100vh-200px))]">
        <IntakeChoice onManual={onManual} onImport={onImport} />
      </section>
    )}
      {totalCount > 0 && <div className="flex flex-col gap-4">
      <Section id="ser" title="Serialized" sub="Tracked individually by serial number" icon={Icon.scan} tone="bg-[rgba(185,35,29,0.08)] text-qp-red" subtotal={serRows.reduce((a, r) => a + (r.cost || 0), 0)} count={serCount} rows={serRows} empty="No serialized units in this batch.">
        <table className="w-full text-[12px] min-w-[720px]">
          <caption className="sr-only">Serialized units in this batch</caption>
          <thead className="bg-surface"><tr>
            <th scope="col" className={th + 'text-left pl-4'}>SKU</th>
            <th scope="col" className={th + 'text-left'}>Product description</th>
            <th scope="col" className={th + 'text-left'}>Serial #</th>
            <th scope="col" className={th + 'text-right'}>Qty</th>
            <th scope="col" className={th + 'text-right'}>Product cost</th>
            <th scope="col" className={th + 'text-right pr-4'}>Action</th>
          </tr></thead>
          <tbody>
            {slice('ser', serRows).map(r => (
              <tr key={r.serialNumber} className={'border-t border-border-soft transition-colors duration-700 ' + (flash === 's:' + r.serialNumber ? 'inv-flash' : 'hover:bg-surface-2')}>
                <td className={td + 'pl-4 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.skuCode}</td>
                <td className={td + 'text-[13px] font-semibold text-text-1'}>{r.skuDesc}</td>
                <td className={td + 'font-mono tabular-nums text-text-1 whitespace-nowrap'}>{r.serialNumber}</td>
                <td className={td + 'text-right tabular-nums font-bold text-text-1'}>1</td>
                <td className={td + 'text-right tabular-nums text-text-2 whitespace-nowrap'}>{fmtMoney(r.cost)}</td>
                <td className="px-4 py-1.5 text-right">{rmBtn(`Remove serial ${r.serialNumber} from the batch`, () => setStaged(s => ({ ...s, serialized: s.serialized.filter(x => x.serialNumber !== r.serialNumber) })))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section id="non" title="Non-serialized" sub="Counted by quantity per SKU" icon={Icon.box} tone="bg-qp-sage/10 text-qp-sage" subtotal={nonRows.reduce((a, r) => a + (r.cost || 0) * r.qty, 0)} count={nonSerCount} rows={nonRows} empty="No quantities in this batch.">
        <table className="w-full text-[12px] min-w-[640px]">
          <caption className="sr-only">Non-serialized quantities in this batch</caption>
          <thead className="bg-surface"><tr>
            <th scope="col" className={th + 'text-left pl-4'}>SKU</th>
            <th scope="col" className={th + 'text-left'}>Product description</th>
            <th scope="col" className={th + 'text-right'}>Qty</th>
            <th scope="col" className={th + 'text-right'}>Product cost</th>
            <th scope="col" className={th + 'text-right pr-4'}>Action</th>
          </tr></thead>
          <tbody>
            {slice('non', nonRows).map(r => (
              <tr key={r.skuCode} className={'border-t border-border-soft transition-colors duration-700 ' + (flash === 'n:' + r.skuCode ? 'inv-flash' : 'hover:bg-surface-2')}>
                <td className={td + 'pl-4 font-mono text-[11px] text-text-2 whitespace-nowrap'}>{r.skuCode}</td>
                <td className={td + 'text-[13px] font-semibold text-text-1'}>{r.skuDesc}</td>
                <td className={td + 'text-right tabular-nums font-bold text-text-1'}>{fmtInt(r.qty)}</td>
                <td className={td + 'text-right tabular-nums text-text-2 whitespace-nowrap'}>{fmtMoney(r.cost)}</td>
                <td className="px-4 py-1.5 text-right">{rmBtn(`Remove ${r.skuCode} from the batch`, () => setStaged(s => ({ ...s, nonSerialized: s.nonSerialized.filter(x => x.skuCode !== r.skuCode) })))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {/* Ready to intake — docked as the batch card's footer */}
      {/* O5 — slim Ready to intake bar: label left, grand total + the single primary action right */}
      {totalCount > 0 && (
      <div aria-label="Ready to intake" className="sticky bottom-0 z-10 bg-surface border border-border-soft rounded-xl shadow-qp-md px-4 py-3 flex items-center gap-x-6 gap-y-2 flex-wrap">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-text-3 whitespace-nowrap">Total units</div>
          <div className="text-[18px] font-bold tabular-nums text-text-1 leading-tight mt-0.5">{fmtInt(totalCount)}</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-text-3 whitespace-nowrap">Batch cost</div>
          <div className="text-[18px] font-extrabold tracking-tight-2 tabular-nums text-text-1 leading-tight mt-0.5">{fmtMoney(batchCost)}</div>
        </div>
        <span className="flex-1" />
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onClear} className="inv-btn-text !h-10 !px-4">Clear</button>
          <BtnPrimary onClick={onIntake} className="!h-10 !px-4 inline-flex items-center whitespace-nowrap flex-shrink-0">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.check}</span>
            Intake devices ({fmtInt(totalCount)})
          </BtnPrimary>
        </div>
      </div>
      )}
      </div>}
    </>
  );
}

// ── v3: empty batch — two clear starting points, nothing else ──
function IntakeChoice({ onManual, onImport }) {
  const opts = [
    { k: 'manual', icon: Icon.edit, title: 'Add manually', body: 'Find a SKU, then scan serials or enter a quantity.', onClick: onManual, primary: true },
    { k: 'import', icon: Icon.upload, title: 'Batch import', body: 'Upload a CSV for a larger delivery.', onClick: onImport },
  ];
  return (
    <div className="px-6 py-12 flex flex-col items-center text-center anim-in">
      <div className="w-12 h-12 rounded-full bg-surface-2 grid place-items-center text-text-3 mb-3" aria-hidden="true"><span className="w-6 h-6 inline-flex opacity-70">{Icon.box}</span></div>
      <h3 className="text-[15px] font-semibold tracking-tight-2 text-text-1 m-0">No items in this batch</h3>
      <p className="text-[12.5px] text-text-2 m-0 mt-1 max-w-[46ch]" style={{ textWrap: 'pretty' }}>Use Add manually or Batch import — serialized and non-serialized items will appear here.</p>
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[560px]">
        {opts.map(o => (
          <button key={o.k} type="button" onClick={o.onClick}
            className={'group text-left rounded-xl border p-4 flex items-start gap-3.5 transition-all focus-visible:ring-2 focus-visible:ring-qp-red ' + (o.primary ? 'border-qp-red/35 bg-highlight hover:border-qp-red hover:shadow-qp-md' : 'border-border-soft bg-surface hover:border-border-strong hover:shadow-qp-sm')}>
            <span className={'w-10 h-10 rounded-xl grid place-items-center flex-shrink-0 ' + (o.primary ? 'bg-qp-red text-white' : 'bg-surface-2 border border-border-soft text-text-1')}><span className="w-5 h-5 inline-flex">{o.icon}</span></span>
            <span className="min-w-0">
              <span className="block text-[14px] font-bold text-text-1">{o.title}</span>
              <span className="block text-[12px] text-text-2 mt-0.5 leading-snug">{o.body}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── v2: empty list — headers stay visible, box empty state, idle pager ──
function EmptyIntakeTable({ title, columns, emptyTitle, emptyBody }) {
  return (
    <section className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden">
      <div className="px-5 py-3 border-b border-border-soft flex items-center gap-2">
        <h3 className="text-[14px] font-semibold text-text-1 m-0">{title}</h3>
        <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold font-mono tabular-nums bg-text-1 text-bg" aria-label="0 staged">0</span>
      </div>
      <ScrollFade>
        <table className="w-full text-[13px]">
          <thead className="bg-surface-2">
            <tr className="border-b border-border-soft">
              {columns.map(([label, align], i) => (
                <th key={label} scope="col" className={'px-4 py-2.5 font-semibold text-[12px] text-text-2 whitespace-nowrap ' + (align === 'right' ? 'text-right' : 'text-left') + (i === 0 ? ' pl-5' : '') + (i === columns.length - 1 ? ' pr-5' : '')}>{label}</th>
              ))}
            </tr>
          </thead>
        </table>
      </ScrollFade>
      <StateBlock kind="empty" icon={Icon.box} title={emptyTitle} body={emptyBody} />
      <Pager total={0} page={1} perPage={10} onPage={() => {}} onPerPage={() => {}} noun="rows" />
    </section>
  );
}

// ── Staged list card (restored to the original design) ──────────────────────────────────────────────────
function StagedList({ title, count, rows, columns, emptyTitle, emptyBody }) {
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  React.useEffect(() => { setPage(1); }, [rows.length]);
  const pageRows = rows.slice((page - 1) * perPage, page * perPage);
  return (
    <section className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden">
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

// Ready to intake — original card, restored.
function ReadyToIntake({ totalCount, onIntake, onClear }) {
  return (
    <div className="bg-surface border border-border-soft rounded-xl shadow-qp-sm overflow-hidden w-full">
      <div className="px-5 py-3.5 border-b border-border-soft flex items-center gap-2">
        <h3 className="text-[13px] font-bold text-text-1 m-0">Ready to intake</h3>
        <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold font-mono tabular-nums bg-text-1 text-bg">{fmtInt(totalCount)}</span>
      </div>
      <div className="p-5">
      <button onClick={onIntake} disabled={!totalCount}
        className="w-full h-[52px] rounded-xl bg-qp-red text-white text-[14px] font-bold shadow-qp-btn hover:brightness-95 active:translate-y-px disabled:bg-border-strong disabled:text-text-3 disabled:shadow-none disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-all">
        Intake devices ({fmtInt(totalCount)})
      </button>
      {totalCount > 0 && (
          <button onClick={onClear}
            className="w-full mt-2 h-11 rounded-xl text-[12.5px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red transition-colors">Clear</button>
        )}
        </div>
      </div>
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
        <div className="flex-1" />
        <button type="button" onClick={onClose} className="inv-btn-text !h-10 !px-4 disabled:opacity-40 disabled:pointer-events-none">Cancel</button>
        <BtnPrimary onClick={() => onStage(result.serialized, result.nonSerialized)} disabled={!okCount} className="!h-10 !px-5">Add {fmtInt(okCount)} item(s) to the batch</BtnPrimary>
      </> : <>
        <div className="flex-1" />
        <button type="button" onClick={onClose} className="inv-btn-text !h-10 !px-4 disabled:opacity-40 disabled:pointer-events-none">Cancel</button>
        <BtnPrimary onClick={() => parse()} disabled={!text.trim() || phase === 'parsing'} className="!h-10 !px-5">{phase === 'parsing' ? 'Parsing…' : 'Parse file'}</BtnPrimary>
      </>}>
      {phase === 'pick' && (
        <div className="flex flex-col gap-4">
          {/* Sample chip — same treatment as the POS bulk-activation template row */}
          <div className="bg-surface-2 border border-border-soft rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-qp-yellow/15 text-[color:var(--p-yellow-700)] grid place-items-center flex-shrink-0" aria-hidden="true">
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
                className={'cursor-pointer rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center px-6 py-14 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red ' +
                  (dragOver ? 'border-qp-red bg-[rgba(185,35,29,0.05)]' : 'border-border-strong hover:border-qp-red hover:bg-surface-2')}>
                <div className="w-16 h-16 rounded-xl bg-[rgba(185,35,29,0.08)] text-qp-red grid place-items-center mb-4">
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
              <div className="rounded-xl border border-qp-sage/30 bg-qp-sage/[0.05] flex flex-col items-center justify-center text-center px-6 py-10">
                <div className="w-16 h-16 rounded-xl bg-qp-sage/12 text-qp-sage grid place-items-center mb-4">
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
                <div className="text-[12px] font-semibold text-text-2 mb-1.5">Preview</div>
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
                <div className="text-[12px] font-semibold text-text-2">{l}</div>
                <div className={'text-[22px] font-extrabold font-mono tabular-nums mt-1 ' + c}>{fmtInt(v)}</div>
              </div>
            ))}
          </div>
          {(result.errors.length > 0 || result.skipped.length > 0) && (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="text-[12px] font-semibold text-text-2 mb-1.5">Rows needing attention</div>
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

Object.assign(window, { ManualImportView, StagedList, StagedTable, IntakeBatch, ReadyToIntake, GroupedIntake, EmptyIntakeTable, IntakeEmpty, BatchUploadDialog });
