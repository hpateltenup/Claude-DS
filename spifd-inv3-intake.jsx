// Inventory v3 — Receiving workspace for "Add inventory".
// Entry panel (left) stays open while the live batch (right) fills up — no drawer
// per SKU, scanner always captured, one list grouped by SKU, one sticky action.
// Overrides window.ManualImportView; every v2 feature (CSV import, duplicate
// checks, service-SKU block, confirm + retry on failure) is kept.

const RW_MINUS = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14" /></svg>;
const RW_CHEV = ({ open }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d={open ? 'M4 6l4 4 4-4' : 'M6 4l4 4-4 4'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const rwTone = (t) => t === 1 ? 'moss' : t === 2 ? 'neutral' : 'amber';
const rwTypeLabel = (t) => t === 1 ? 'Serial' : t === 2 ? 'Qty' : 'Service';

function ReceivingWorkspace({ staged, setStaged, onIntake, intakeError, clearIntakeError, preset = {}, onCloseUpload, onCloseConfirm }) {
  const toast = useToast();
  const presetSku = (preset.stage && preset.stage !== 'lookup')
    ? SPIFD_SKUS.find(x => x.carrierSKUTypeID === (preset.stage === 'serial' ? 1 : preset.stage === 'nonserial' ? 2 : 3)) || null : null;
  const [sku, setSku] = React.useState(presetSku);
  const [query, setQuery] = React.useState('');
  const [hi, setHi] = React.useState(0);
  const [serial, setSerial] = React.useState('');
  const [qty, setQty] = React.useState('1');
  const [feedback, setFeedback] = React.useState(null); // { ok, text }
  const [touched, setTouched] = React.useState({});    // group key → last-changed time
  const [flash, setFlash] = React.useState(null);
  const [expanded, setExpanded] = React.useState(() => new Set());
  const [uploader, setUploader] = React.useState(!!preset.upload && preset.upload !== 'closed');
  const [confirming, setConfirming] = React.useState(!!preset.confirm);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitErr, setSubmitErr] = React.useState('');
  const searchRef = React.useRef(null);
  const fieldRef = React.useRef(null);

  const serCount = staged.serialized.length;
  const nonSerCount = staged.nonSerialized.reduce((a, r) => a + r.qty, 0);
  const totalCount = serCount + nonSerCount;
  const batchCost = staged.serialized.reduce((a, r) => a + (r.cost || 0), 0) + staged.nonSerialized.reduce((a, r) => a + (r.cost || 0) * r.qty, 0);

  const focusActive = () => setTimeout(() => (sku && sku.carrierSKUTypeID !== 3 ? fieldRef.current : searchRef.current)?.focus(), 20);

  // Scanner gun: stray keystrokes land in whichever field the current step expects.
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || uploader || confirming) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      (sku && sku.carrierSKUTypeID !== 3 ? fieldRef.current : searchRef.current)?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sku, uploader, confirming]);

  const q = query.trim().toLowerCase();
  const results = q ? SPIFD_SKUS.filter(s => s.skuCode.toLowerCase().includes(q) || s.skuDesc.toLowerCase().includes(q)).slice(0, 6) : [];
  React.useEffect(() => setHi(0), [query]);

  const bump = (key) => {
    setTouched(t => ({ ...t, [key]: Date.now() }));
    setFlash(key); setTimeout(() => setFlash(f => f === key ? null : f), 1500);
  };
  const pick = (s) => {
    setSku(s); setQuery(''); setSerial(''); setQty('1'); setFeedback(null);
    if (s.carrierSKUTypeID === 1) setExpanded(x => new Set(x).add('s:' + s.skuCode));
    setTimeout(() => fieldRef.current?.focus(), 30);
  };
  const reset = () => { setSku(null); setSerial(''); setQty('1'); setFeedback(null); setTimeout(() => searchRef.current?.focus(), 30); };

  const addSerial = (e) => {
    e?.preventDefault();
    const v = serial.trim();
    if (!v) { setFeedback({ ok: false, text: 'Scan or type a serial number.' }); return; }
    const lower = v.toLowerCase();
    if (staged.serialized.some(r => r.serialNumber.toLowerCase() === lower)) { setFeedback({ ok: false, text: `${v} is already in this batch.` }); toast('error', `Duplicate serial — ${v} is already in this batch.`); return; }
    if (SPIFD_INVENTORY.some(r => r.serialNumber && r.serialNumber.toLowerCase() === lower)) { setFeedback({ ok: false, text: `${v} is already in branch stock.` }); toast('error', `Duplicate serial — ${v} is already in inventory.`); return; }
    setStaged(s => ({ ...s, serialized: [{ skuCode: sku.skuCode, skuDesc: sku.skuDesc, cost: sku.cost, serialNumber: v }, ...s.serialized] }));
    bump('s:' + sku.skuCode);
    setFeedback({ ok: true, text: `Added ${v}` });
    setSerial(''); setTimeout(() => fieldRef.current?.focus(), 20);
  };

  const addQty = (e) => {
    e?.preventDefault();
    const n = parseInt(qty, 10);
    if (!(n > 0)) { setFeedback({ ok: false, text: 'Quantity must be greater than 0.' }); return; }
    setStaged(s => {
      const i = s.nonSerialized.findIndex(r => r.skuCode === sku.skuCode);
      const list = s.nonSerialized.slice();
      if (i >= 0) list[i] = { ...list[i], qty: list[i].qty + n };
      else list.unshift({ skuCode: sku.skuCode, skuDesc: sku.skuDesc, cost: sku.cost, qty: n });
      return { ...s, nonSerialized: list };
    });
    bump('n:' + sku.skuCode);
    toast('success', `${n} × ${sku.skuCode} added to the batch.`);
    reset();
  };

  // One row per SKU; serialized rows expand to their serials.
  const groups = React.useMemo(() => {
    const map = new Map(); let idx = 0;
    staged.serialized.forEach(r => {
      const k = 's:' + r.skuCode;
      const g = map.get(k) || { key: k, type: 1, skuCode: r.skuCode, skuDesc: r.skuDesc, cost: r.cost, serials: [], idx: idx++ };
      g.serials.push(r.serialNumber); map.set(k, g);
    });
    staged.nonSerialized.forEach(r => map.set('n:' + r.skuCode, { key: 'n:' + r.skuCode, type: 2, skuCode: r.skuCode, skuDesc: r.skuDesc, cost: r.cost, qty: r.qty, idx: idx++ }));
    return [...map.values()].map(g => ({ ...g, qty: g.type === 1 ? g.serials.length : g.qty }))
      .sort((a, b) => (touched[b.key] || 0) - (touched[a.key] || 0) || a.idx - b.idx);
  }, [staged, touched]);

  const removeGroup = (g) => setStaged(s => g.type === 1
    ? { ...s, serialized: s.serialized.filter(r => r.skuCode !== g.skuCode) }
    : { ...s, nonSerialized: s.nonSerialized.filter(r => r.skuCode !== g.skuCode) });
  const removeSerial = (sn) => setStaged(s => ({ ...s, serialized: s.serialized.filter(r => r.serialNumber !== sn) }));
  const toggle = (k) => setExpanded(x => { const n = new Set(x); n.has(k) ? n.delete(k) : n.add(k); return n; });

  const scannedForSku = sku && sku.carrierSKUTypeID === 1 ? staged.serialized.filter(r => r.skuCode === sku.skuCode).length : 0;

  const submit = async () => {
    setSubmitting(true); setSubmitErr('');
    const ok = await onIntake({ serialized: staged.serialized, nonSerialized: staged.nonSerialized });
    setSubmitting(false);
    if (!ok) { setSubmitErr('The inventory service returned 503 Service Unavailable. Nothing was submitted — your batch is untouched.'); return; }
    setConfirming(false); onCloseConfirm && onCloseConfirm();
    setTouched({}); setExpanded(new Set()); reset();
  };

  const onSearchKey = (e) => {
    if (!results.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(results.length - 1, h + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)); }
    if (e.key === 'Enter') { e.preventDefault(); pick(results[hi]); }
  };

  // ── Entry panel ────────────────────────────────────────────────────
  const entry = (
    <section aria-label="Add items" className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden lg:sticky lg:top-0">
      <div className="px-5 py-3 border-b border-border-soft flex items-center gap-2">
        <h3 className="text-[14px] font-semibold text-text-1 m-0 mr-auto">Add items</h3>
        <button onClick={() => setUploader(true)} className="h-9 px-3 rounded-lg text-[13px] font-semibold text-text-2 hover:text-text-1 hover:bg-surface-2 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
          <span className="w-4 h-4 inline-flex">{Icon.upload}</span>Import CSV
        </button>
      </div>

      <div className="p-5 flex flex-col gap-4">
        {!sku ? (
          <div className="flex flex-col gap-2">
            <label htmlFor="rw-search" className="text-[12px] font-semibold text-text-2">Product</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
              <input id="rw-search" ref={searchRef} autoFocus value={query} onChange={e => setQuery(e.target.value)} onKeyDown={onSearchKey}
                role="combobox" aria-expanded={!!q} aria-controls="rw-results" autoComplete="off"
                placeholder="Scan a barcode or search SKU / name" className={invInputCls + ' pl-9'} />
            </div>
            {q ? (
              <div id="rw-results" role="listbox" className="rounded-xl border border-border-soft overflow-hidden">
                {results.length === 0 ? (
                  <div className="px-3 py-5 text-center text-[13px] text-text-2">No matching SKUs — try a different code or name.</div>
                ) : results.map((s, i) => (
                  <button key={s.carrierSKUID} role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)} onClick={() => pick(s)}
                    className={'w-full flex items-center gap-3 px-3 py-2.5 text-left border-b border-border-soft last:border-b-0 transition-colors ' + (i === hi ? 'bg-surface-2' : 'bg-surface')}>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-text-1 truncate">{s.skuDesc}</span>
                      <span className="flex items-center gap-2 mt-0.5"><span className="font-mono text-[12px] text-text-2">{s.skuCode}</span><InvTag tone={rwTone(s.carrierSKUTypeID)}>{rwTypeLabel(s.carrierSKUTypeID)}</InvTag></span>
                    </span>
                    <span className="text-[13px] tabular-nums text-text-1 flex-shrink-0">{fmtMoney(s.cost)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="m-0 text-[12px] text-text-2 leading-snug">Pick a product, then scan its serials or enter a quantity. Items appear in the batch as you go.</p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3 p-3 rounded-xl bg-surface-2 border border-border-soft">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-text-1">{sku.skuDesc}</div>
                <div className="flex items-center gap-2 mt-1 flex-wrap"><span className="font-mono text-[12px] text-text-2">{sku.skuCode}</span><InvTag tone={rwTone(sku.carrierSKUTypeID)}>{rwTypeLabel(sku.carrierSKUTypeID)}</InvTag><span className="text-[12px] text-text-2 tabular-nums">{fmtMoney(sku.cost)} each</span></div>
              </div>
              <button onClick={reset} className="h-9 px-3 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-2 hover:text-text-1 hover:border-border-strong whitespace-nowrap flex-shrink-0 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Change</button>
            </div>

            {sku.carrierSKUTypeID === 3 && (
              <div role="alert" className="px-4 py-3 rounded-xl border border-[color:var(--p-yellow-200)] bg-[color:var(--p-yellow-50)] flex items-start gap-2.5">
                <span className="w-4 h-4 inline-flex text-[color:var(--p-yellow-700)] mt-0.5 flex-shrink-0">{Icon.warning}</span>
                <p className="text-[13px] text-text-1 m-0 leading-snug"><strong>Service SKUs can’t be taken into stock.</strong> They’re billed at the point of sale. Pick a different product.</p>
              </div>
            )}

            {sku.carrierSKUTypeID === 1 && (
              <form onSubmit={addSerial} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="rw-serial" className="text-[12px] font-semibold text-text-2">Serial number (IMEI / ICCID)</label>
                  <span className="text-[12px] text-text-2 tabular-nums">{scannedForSku} scanned</span>
                </div>
                <div className="flex gap-2">
                  <input id="rw-serial" ref={fieldRef} autoFocus value={serial} onChange={e => { setSerial(e.target.value); setFeedback(null); }}
                    placeholder="Scan serial" autoComplete="off" className={invInputCls + ' font-mono tabular-nums flex-1 min-w-0' + (feedback && !feedback.ok ? ' !border-qp-red' : '')} />
                  <button type="submit" className="h-11 px-4 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong active:translate-y-px inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
                    <span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add
                  </button>
                </div>
                <div aria-live="polite" className={'min-h-[18px] text-[12px] flex items-center gap-1.5 ' + (feedback ? (feedback.ok ? 'text-qp-sage' : 'text-qp-red font-semibold') : 'text-text-3')}>
                  {feedback ? <><span className="w-3.5 h-3.5 inline-flex">{feedback.ok ? Icon.check : Icon.warning}</span>{feedback.text}</> : 'Each scan is added to the batch straight away.'}
                </div>
                <button type="button" onClick={reset} className="self-start h-9 px-3 -ml-3 rounded-lg text-[13px] font-semibold text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Done — next product</button>
              </form>
            )}

            {sku.carrierSKUTypeID === 2 && (
              <form onSubmit={addQty} className="flex flex-col gap-2">
                <label htmlFor="rw-qty" className="text-[12px] font-semibold text-text-2">Quantity</label>
                <div className="flex gap-2 items-center">
                  <div className="inline-flex items-center h-11 rounded-lg border border-border-soft bg-surface overflow-hidden flex-shrink-0">
                    <button type="button" aria-label="Decrease quantity" disabled={(parseInt(qty, 10) || 1) <= 1} onClick={() => setQty(v => String(Math.max(1, (parseInt(v, 10) || 1) - 1)))}
                      className="w-9 h-full grid place-items-center text-text-2 hover:text-text-1 hover:bg-surface-2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"><span className="w-3.5 h-3.5 inline-flex">{RW_MINUS}</span></button>
                    <input id="rw-qty" ref={fieldRef} autoFocus inputMode="numeric" value={qty} onChange={e => { setQty(e.target.value.replace(/[^0-9]/g, '')); setFeedback(null); }}
                      className="w-12 h-full text-center font-semibold tabular-nums text-[14px] text-text-1 bg-transparent border-x border-border-soft focus:outline-none" />
                    <button type="button" aria-label="Increase quantity" onClick={() => setQty(v => String((parseInt(v, 10) || 0) + 1))}
                      className="w-9 h-full grid place-items-center text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors"><span className="w-3.5 h-3.5 inline-flex">{Icon.plus}</span></button>
                  </div>
                  <BtnPrimary type="submit" className="!px-4 inline-flex items-center flex-1 justify-center">Add to batch</BtnPrimary>
                </div>
                {feedback && !feedback.ok && <div className="text-[12px] font-semibold text-qp-red">{feedback.text}</div>}
              </form>
            )}
          </>
        )}
      </div>
    </section>
  );

  // ── Batch panel ────────────────────────────────────────────────────
  const batch = (
    <section aria-label="Intake batch" className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden flex flex-col min-w-0">
      <div className="px-5 py-3 border-b border-border-soft flex items-center gap-2 flex-wrap">
        <h3 className="text-[14px] font-semibold text-text-1 m-0">Intake batch</h3>
        <span className="text-[13px] text-text-2 tabular-nums">· {groups.length} {groups.length === 1 ? 'product' : 'products'} · {fmtInt(totalCount)} {totalCount === 1 ? 'unit' : 'units'}</span>
        {totalCount > 0 && <button onClick={() => { setStaged({ serialized: [], nonSerialized: [] }); setTouched({}); }} className="ml-auto h-9 px-3 rounded-lg text-[13px] font-semibold text-text-2 hover:text-qp-red hover:bg-surface-2 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Clear all</button>}
      </div>

      {groups.length === 0 ? (
        <div className="px-6 py-14 flex flex-col items-center text-center">
          <span className="w-10 h-10 inline-flex text-text-3 opacity-60 mb-3" aria-hidden="true">{Icon.box}</span>
          <div className="text-[13px] font-semibold text-text-1">Nothing in this batch yet</div>
          <div className="text-[12px] text-text-2 mt-1 max-w-[38ch]">Pick a product on the left and start scanning — or import a CSV for a large delivery.</div>
        </div>
      ) : (
        <ScrollFade>
          <table className="w-full text-[13px]">
            <caption className="sr-only">Items in this intake batch</caption>
            <thead className="bg-surface-2">
              <tr className="border-b border-border-soft">
                <th scope="col" className="w-10 pl-3"><span className="sr-only">Expand</span></th>
                <th scope="col" className="pl-1 pr-4 py-2.5 text-left font-semibold text-[12px] text-text-2">Product</th>
                <th scope="col" className="px-4 py-2.5 text-left font-semibold text-[12px] text-text-2">Type</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold text-[12px] text-text-2">Qty</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold text-[12px] text-text-2 whitespace-nowrap">Line total</th>
                <th scope="col" className="px-4 py-2.5 pr-5 text-right font-semibold text-[12px] text-text-2"><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {groups.map(g => {
                const open = g.type === 1 && expanded.has(g.key);
                return (
                  <React.Fragment key={g.key}>
                    <tr className={'border-b border-border-soft transition-colors duration-700 ' + (flash === g.key ? 'inv-flash' : 'hover:bg-surface-2')}>
                      <td className="pl-3 py-2 w-10">
                        {g.type === 1 && (
                          <button onClick={() => toggle(g.key)} aria-expanded={open} aria-label={(open ? 'Hide' : 'Show') + ' serials for ' + g.skuCode}
                            className="w-7 h-7 grid place-items-center rounded-full text-text-3 hover:text-text-1 hover:bg-surface-2 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red"><RW_CHEV open={open} /></button>
                        )}
                      </td>
                      <td className="pl-1 pr-4 py-2.5 min-w-[200px]">
                        <div className="text-[13px] font-semibold text-text-1">{g.skuDesc}</div>
                        <div className="font-mono text-[12px] text-text-2 mt-0.5">{g.skuCode} <span className="font-sans tabular-nums text-text-3">· {fmtMoney(g.cost)} each</span></div>
                      </td>
                      <td className="px-4 py-2.5"><InvTag tone={rwTone(g.type)}>{rwTypeLabel(g.type)}</InvTag></td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-text-1">{fmtInt(g.qty)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-text-1 whitespace-nowrap">{fmtMoney((g.cost || 0) * g.qty)}</td>
                      <td className="px-4 py-2 pr-5"><div className="flex justify-end">
                        <ActionBtn size="sm" tone="red" onClick={() => removeGroup(g)} label={g.type === 1 ? `Remove all ${g.qty} ${g.skuCode} serials` : `Remove ${g.skuCode} from the batch`}>{Icon.trash}</ActionBtn>
                      </div></td>
                    </tr>
                    {open && g.serials.map((sn, i) => (
                      <tr key={sn} className="bg-surface-2 border-b border-border-soft">
                        <td></td>
                        <td colSpan={4} className="pl-1 pr-4 py-1.5">
                          <span className="inline-flex items-center gap-3"><span className="text-[11px] tabular-nums text-text-3 w-5 text-right">{g.serials.length - i}</span><span className="font-mono text-[12px] text-text-1">{sn}</span></span>
                        </td>
                        <td className="px-4 py-1 pr-5"><div className="flex justify-end">
                          <button onClick={() => removeSerial(sn)} aria-label={`Remove serial ${sn}`} title="Remove serial"
                            className="w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-qp-red hover:bg-surface transition-colors focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-3.5 h-3.5 inline-flex">{Icon.close}</span></button>
                        </div></td>
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </ScrollFade>
      )}

      <div className="mt-auto px-5 py-3.5 border-t border-border-soft bg-surface-2 flex items-center gap-x-5 gap-y-3 flex-wrap">
        <dl className="m-0 flex items-center gap-x-5 gap-y-1 flex-wrap text-[13px]">
          {[['Serialized', fmtInt(serCount)], ['Non-serialized', fmtInt(nonSerCount)], ['Batch cost', fmtMoney(batchCost)]].map(([k, v]) => (
            <div key={k} className="flex items-baseline gap-1.5"><dt className="text-text-2">{k}</dt><dd className="m-0 font-semibold tabular-nums text-text-1">{v}</dd></div>
          ))}
        </dl>
        <BtnPrimary onClick={() => { clearIntakeError(); setConfirming(true); }} disabled={!totalCount} className="!px-5 ml-auto">
          Intake {fmtInt(totalCount)} {totalCount === 1 ? 'unit' : 'units'}
        </BtnPrimary>
      </div>
    </section>
  );

  return (
    <>
      <div className="flex flex-col gap-4">
        {intakeError && (
          <div role="alert" className="px-4 py-3 rounded-xl border border-[rgba(185,35,29,0.38)] bg-[rgba(185,35,29,0.06)] flex items-start gap-2.5 flex-wrap">
            <span className="w-4 h-4 inline-flex text-qp-red mt-0.5 flex-shrink-0">{Icon.warning}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-qp-red">Intake failed — nothing was submitted</div>
              <p className="text-[12px] text-text-2 m-0 mt-0.5 leading-snug">{intakeError} Your batch is untouched.</p>
            </div>
            <div className="flex gap-2">
              <BtnPrimary onClick={() => setConfirming(true)} className="!h-9 !px-4">Retry intake</BtnPrimary>
              <BtnGhost onClick={clearIntakeError} className="!h-9 !px-3">Dismiss</BtnGhost>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] gap-4 items-start">
          {entry}
          {batch}
        </div>
      </div>

      {uploader && <BatchUploadDialog staged={staged} initial={preset.upload === 'closed' ? 'pick' : (preset.upload || 'pick')}
        onClose={() => { setUploader(false); onCloseUpload && onCloseUpload(); }}
        onStage={(ser, non) => {
          setStaged(s => {
            const nonList = s.nonSerialized.slice();
            non.forEach(r => { const i = nonList.findIndex(x => x.skuCode === r.skuCode); if (i >= 0) nonList[i] = { ...nonList[i], qty: nonList[i].qty + r.qty }; else nonList.push(r); });
            return { serialized: [...ser, ...s.serialized], nonSerialized: nonList };
          });
          setUploader(false); onCloseUpload && onCloseUpload();
          toast('success', `${ser.length + non.reduce((a, b) => a + b.qty, 0)} item(s) added to the batch.`);
        }} />}

      {confirming && (
        <InvSideDrawer title="Confirm intake" sub={`${fmtInt(totalCount)} unit(s) · branch #74002222`} width={460}
          onClose={() => { if (!submitting) { setConfirming(false); onCloseConfirm && onCloseConfirm(); } }}
          footer={<>
            <BtnGhost onClick={() => { setConfirming(false); onCloseConfirm && onCloseConfirm(); }} disabled={submitting}>Back</BtnGhost>
            <div className="flex-1" />
            <BtnPrimary onClick={submit} disabled={submitting}>{submitting ? 'Submitting…' : (submitErr ? 'Retry submit' : 'Submit intake')}</BtnPrimary>
          </>}>
          <p className="text-[13px] text-text-2 mt-0 mb-4 leading-snug">Review the counts before they’re written to branch stock. The batch stays put if the submission fails.</p>
          {submitErr && (
            <div role="alert" className="mb-4 px-3.5 py-3 rounded-xl border border-[rgba(185,35,29,0.38)] bg-[rgba(185,35,29,0.06)] flex items-start gap-2.5">
              <span className="w-4 h-4 inline-flex flex-shrink-0 mt-0.5 text-qp-red">{Icon.warning}</span>
              <div className="min-w-0"><div className="text-[13px] font-semibold text-qp-red">Intake failed — nothing was submitted</div><p className="text-[12px] text-text-2 m-0 mt-0.5 leading-snug">{submitErr}</p></div>
            </div>
          )}
          <dl className="m-0 rounded-xl border border-border-soft overflow-hidden">
            {[['Serialized units', fmtInt(serCount)], ['Non-serialized quantity', fmtInt(nonSerCount)], ['Products', fmtInt(groups.length)], ['Batch cost', fmtMoney(batchCost)]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-4 py-3 border-b border-border-soft last:border-b-0 bg-surface-2">
                <dt className="text-[13px] text-text-2">{k}</dt><dd className="m-0 text-[14px] font-semibold tabular-nums text-text-1">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between px-4 py-3 mt-3 rounded-xl bg-qp-sage/10 border border-qp-sage/30">
            <span className="text-[13px] font-semibold text-text-1">Total units</span>
            <span className="text-[20px] font-bold tabular-nums text-qp-sage">{fmtInt(totalCount)}</span>
          </div>
        </InvSideDrawer>
      )}
    </>
  );
}

window.ManualImportView = ReceivingWorkspace;
Object.assign(window, { ReceivingWorkspace });
