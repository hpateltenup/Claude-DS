// SPIFD Inventory — SKU Management + SkuForm dialog

function SkuManagementView({ skus, upsertSku, demo, preset = 'closed', onCloseForm }) {
  const DS = window.QpayDesignSystem_d083ea || {}; // the status filter uses the design system's VSelect
  const toast = useToast();
  const [status, setStatus] = React.useState(3); // 3 Active | 2 Inactive | 0 All
  const [statusMenuOpen, setStatusMenuOpen] = React.useState(false);
  const [statusSelectOpen, setStatusSelectOpen] = React.useState(false);
  const STATUS_OPTS = [[3, 'Active'], [2, 'Inactive'], [0, 'All']];
  const [q, setQ] = React.useState('');
  const [editing, setEditing] = React.useState(preset === 'add' ? {} : (preset === 'edit' || preset === 'inactive') ? (skus[0] || {}) : null);
  const [state, setState] = React.useState('loading');
  const [reload, setReload] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  const [hiddenHint, setHiddenHint] = React.useState(null);
  const { sort, toggle, apply } = useSort('skuCode', 'asc');

  React.useEffect(() => {
    setState('loading'); setPage(1);
    if (demo === 'error') { const t = setTimeout(() => setState('error'), 420); return () => clearTimeout(t); }
    const t = setTimeout(() => setState('ready'), 460);
    return () => clearTimeout(t);
  }, [status, demo, reload]);

  const source = demo === 'empty' ? [] : skus;
  const filtered = React.useMemo(() => source.filter(s => {
    if (status !== 0 && s.statusID !== status) return false;
    if (q) { const ql = q.trim().toLowerCase(); if (!s.skuCode.toLowerCase().includes(ql) && !s.skuDesc.toLowerCase().includes(ql)) return false; }
    return true;
  }), [source, status, q]);

  const qtyOf = React.useMemo(() => {
    const map = new Map();
    SPIFD_INVENTORY.forEach(r => map.set(r.skuCode, (map.get(r.skuCode) || 0) + (r.serialNumber ? 1 : (r.availableQuantity || 0))));
    return (s) => map.get(s.skuCode) || 0;
  }, []);

  const rows = apply(filtered, {
    skuCode: s => s.skuCode, skuDesc: s => s.skuDesc, category: s => s.category,
    cost: s => s.cost, minPrice: s => s.minPrice, statusID: s => s.statusID, quantity: s => qtyOf(s),
  });
  const pageRows = rows.slice((page - 1) * perPage, page * perPage);

  const save = (sku, isNew) => {
    upsertSku(sku);
    setEditing(null); onCloseForm && onCloseForm();
    toast('success', isNew ? `SKU ${sku.skuCode} created.` : `SKU ${sku.skuCode} updated.`);
    if (isNew && sku.statusID === 2 && status === 3) setHiddenHint(sku.skuCode);
  };

  const QtyCell = ({ s }) => <span className="inline-flex items-center justify-center min-w-[24px] h-[20px] px-1.5 rounded-full bg-surface-2 border border-border-soft text-[11px] font-bold text-text-2 font-mono tabular-nums">{fmtInt(qtyOf(s))}</span>;

  const StatusCell = ({ s }) => s.statusID === 3
    ? <InvTag tone="sage">Active</InvTag>
    : <InvTag tone="red"><span className="w-3 h-3 inline-flex" aria-hidden="true">{Icon.close}</span>Inactive</InvTag>;

  const flagsOf = (s) => (
    <div className="flex flex-wrap gap-1">
      <InvTag tone={s.carrierSKUTypeID === 1 ? 'moss' : 'neutral'}>{SPIFD_SKU_TYPES[s.carrierSKUTypeID]}</InvTag>
      {s.discountFlag && <InvTag tone="amber">Discount</InvTag>}
      {s.nonRevenueFlag && <InvTag tone="neutral">Non-revenue</InvTag>}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {hiddenHint && (
        <div role="status" className="px-4 py-3 rounded-xl border border-qp-yellow/45 bg-qp-yellow/12 flex items-start gap-2.5 flex-wrap">
          <span className="w-4 h-4 inline-flex text-[#8A6A00] mt-0.5 flex-shrink-0">{Icon.warning}</span>
          <p className="text-[12.5px] text-text-1 m-0 flex-1 min-w-[200px] leading-snug"><strong>{hiddenHint}</strong> was created as <strong>Inactive</strong>, so the Active filter is hiding it.</p>
          <div className="flex gap-2">
            <button onClick={() => { setStatus(2); setHiddenHint(null); }} className="h-9 px-3 rounded-lg bg-qp-black text-white text-[12px] font-semibold focus-visible:ring-2 focus-visible:ring-qp-red">Show inactive</button>
            <button onClick={() => setHiddenHint(null)} className="h-9 px-3 rounded-lg text-[12px] font-semibold text-text-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red">Dismiss</button>
          </div>
        </div>
      )}

      <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-border-soft flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none" aria-hidden="true">{Icon.search}</span>
            <input aria-label="Search SKU catalog" value={q} onChange={e => { setQ(e.target.value); setPage(1); }}
              placeholder="Search SKU or description" className={invFilterCls + ' w-full pl-9'} />
          </div>
          <div className="relative inline-flex flex-shrink-0">
            {statusMenuOpen && (<div className="fixed inset-0 z-40" onClick={() => { setStatusMenuOpen(false); setStatusSelectOpen(false); }} />)}
            <button onClick={() => setStatusMenuOpen(o => !o)} aria-expanded={statusMenuOpen} aria-label="Filter by status"
              className={'h-11 w-11 rounded-lg border flex items-center justify-center transition-colors ' + (status !== 3 ? 'border-qp-red text-qp-red bg-qp-red/5' : 'border-border-soft text-text-2 hover:text-text-1 hover:bg-surface-2')}>
              <span className="w-4 h-4 inline-flex">{Icon.filter}</span>
            </button>
            {statusMenuOpen && (
              <div className="absolute z-50 top-full mt-2 right-0 w-64 bg-surface border border-border-soft rounded-xl shadow-qp-lg p-4 anim-in">
                <h6 className="text-[14px] font-bold text-text-1 m-0 mb-3">Filters</h6>
                <div className="text-[11px] font-bold uppercase tracking-wider text-text-3 mb-1.5">Status</div>
                <div className="relative">
                  {DS.VSelect ? React.createElement(DS.VSelect, {
                    options: STATUS_OPTS.map(([v, label]) => ({ label, value: v })),
                    modelValue: status, fluid: true,
                    onChange: v => { setStatus(v); setStatusMenuOpen(false); },
                  }) : (
                  <>
                  <button onClick={() => setStatusSelectOpen(o => !o)} aria-expanded={statusSelectOpen}
                    className={'w-full h-11 px-3 rounded-lg border bg-surface text-[13px] font-semibold text-text-1 flex items-center justify-between transition-colors ' + (statusSelectOpen ? 'border-qp-red' : 'border-border-soft')}>
                    {STATUS_OPTS.find(o => o[0] === status)?.[1]}
                    <span className={'w-3.5 h-3.5 inline-flex text-text-3 transition-transform ' + (statusSelectOpen ? 'rotate-180' : '')}>{Icon.chevronDown || Icon.chevron}</span>
                  </button>
                  {statusSelectOpen && (
                    <div className="absolute z-10 top-full mt-1.5 left-0 right-0 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
                      {STATUS_OPTS.map(([v, label]) => (
                        <button key={v} onClick={() => { setStatus(v); setStatusSelectOpen(false); setStatusMenuOpen(false); }}
                          className={'w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-[13px] font-semibold text-left transition-colors ' + (status === v ? 'text-qp-red bg-qp-red/10' : 'text-text-1 hover:bg-surface-2')}>
                          {label}{status === v && <span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>}
                        </button>
                      ))}
                    </div>
                  )}
                  </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto scroll-thin">
          <table className="w-full text-[12.5px]">
            <caption className="sr-only">SKU catalog</caption>
            <thead className="bg-surface">
              <tr className="border-b border-border-soft">
                <SortTh label="SKU code" sortKey="skuCode" sort={sort} onSort={toggle} className="pl-4" />
                <SortTh label="Description" sortKey="skuDesc" sort={sort} onSort={toggle} />
                <SortTh label="Category" sortKey="category" sort={sort} onSort={toggle} />
                <th scope="col" className="px-3 py-2.5 text-left font-bold text-[10px] uppercase tracking-wider text-text-3">Type &amp; flags</th>
                <SortTh label="Quantity" sortKey="quantity" sort={sort} onSort={toggle} align="right" />
                <SortTh label="Cost" sortKey="cost" sort={sort} onSort={toggle} align="right" />
                <SortTh label="Min price" sortKey="minPrice" sort={sort} onSort={toggle} align="right" />
                <th scope="col" className="px-3 py-2.5 text-left font-bold text-[10px] uppercase tracking-wider text-text-3">UPC</th>
                <SortTh label="Status" sortKey="statusID" sort={sort} onSort={toggle} />
                <th scope="col" className="px-4 py-2.5 text-right font-bold text-[10px] uppercase tracking-wider text-text-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {state === 'loading' && <SkeletonRows cols={10} />}
              {state === 'ready' && pageRows.map(s => (
                <tr key={s.carrierSKUID} className={'border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors ' + (s.statusID === 2 ? 'opacity-75' : '')}>
                  <td className="pl-4 pr-3 py-3 font-mono text-[11.5px] text-text-1 whitespace-nowrap">{s.skuCode}</td>
                  <td className="px-3 py-3 text-text-1">{s.skuDesc}</td>
                  <td className="px-3 py-3 text-text-1 whitespace-nowrap">{(SPIFD_CATEGORIES.find(c => c.id === s.category) || {}).label || s.category}</td>
                  <td className="px-3 py-3">{flagsOf(s)}</td>
                  <td className="px-3 py-3 text-right"><QtyCell s={s} /></td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-text-1 whitespace-nowrap">{fmtMoney(s.cost)}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-text-1 whitespace-nowrap">{fmtMoney(s.minPrice)}</td>
                  <td className="px-3 py-3 font-mono text-text-1 whitespace-nowrap">{s.upc || '—'}</td>
                  <td className="px-3 py-3"><StatusCell s={s} /></td>
                  <td className="px-4 py-2 text-right"><ActionBtn label={`Edit SKU ${s.skuCode}`} onClick={() => setEditing(s)}>{Icon.edit}</ActionBtn></td>
                </tr>
              ))}
            </tbody>
          </table>
          {state === 'ready' && rows.length === 0 && (
            <StateBlock kind="empty" icon={Icon.barcode} title="No SKUs match this filter"
              body={q ? 'Clear the search or switch the status filter to All.' : 'Switch the status filter to All, or add a new SKU to the catalog.'} />
          )}
          {state === 'error' && <StateBlock kind="error" title="We couldn’t load the SKU catalog" body="The catalog service didn’t respond. Try again — your filter is kept." onRetry={() => setReload(n => n + 1)} />}
        </div>

        {/* Mobile cards */}
        <div className="md:hidden">
          {state === 'loading' && <div className="p-4 flex flex-col gap-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[116px] rounded-xl border border-border-soft po-pulse bg-surface-2" style={{ animationDelay: i * 90 + 'ms' }} />)}</div>}
          {state === 'ready' && pageRows.map(s => (
            <div key={s.carrierSKUID} className="px-4 py-3.5 border-b border-border-soft last:border-b-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-text-3">{s.skuCode}</div>
                  <div className="text-[13.5px] font-semibold text-text-1 mt-0.5">{s.skuDesc}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1"><StatusCell s={s} />{flagsOf(s)}</div>
                </div>
                <ActionBtn label={`Edit SKU ${s.skuCode}`} onClick={() => setEditing(s)}>{Icon.edit}</ActionBtn>
              </div>
              <dl className="grid grid-cols-4 gap-2 mt-2.5 mb-0">
                <div><dt className="text-[9.5px] font-bold uppercase tracking-wider text-text-3">Qty</dt><dd className="m-0 mt-0.5"><QtyCell s={s} /></dd></div>
                <div><dt className="text-[9.5px] font-bold uppercase tracking-wider text-text-3">Cost</dt><dd className="m-0 font-mono tabular-nums text-[12px] text-text-1">{fmtMoney(s.cost)}</dd></div>
                <div><dt className="text-[9.5px] font-bold uppercase tracking-wider text-text-3">Min price</dt><dd className="m-0 font-mono tabular-nums text-[12px] text-text-1">{fmtMoney(s.minPrice)}</dd></div>
                <div><dt className="text-[9.5px] font-bold uppercase tracking-wider text-text-3">UPC</dt><dd className="m-0 font-mono text-[11px] text-text-2 break-all">{s.upc || '—'}</dd></div>
              </dl>
            </div>
          ))}
          {state === 'ready' && rows.length === 0 && <StateBlock kind="empty" icon={Icon.barcode} title="No SKUs match this filter" body="Switch the status filter to All, or add a new SKU." />}
          {state === 'error' && <StateBlock kind="error" title="We couldn’t load the SKU catalog" body="The catalog service didn’t respond." onRetry={() => setReload(n => n + 1)} />}
        </div>

        {state === 'ready' && rows.length > 0 && <Pager total={rows.length} page={page} perPage={perPage} onPage={setPage} onPerPage={setPerPage} noun="SKUs" />}
      </div>

      {editing && <SkuFormDialog sku={editing} presetConfirm={preset === 'inactive'} onClose={() => { setEditing(null); onCloseForm && onCloseForm(); }} onSave={save} />}
    </div>
  );
}

// ── Add / Edit SKU ────────────────────────────────────────────────────
function SkuFormDialog({ sku, presetConfirm = false, onClose, onSave }) {
  const toast = useToast();
  const isEditing = (sku.carrierSKUID || 0) > 0;
  const [f, setF] = React.useState({
    skuCode: sku.skuCode || '', skuDesc: sku.skuDesc || '', cost: sku.cost != null ? String(sku.cost) : '',
    category: sku.category || '', statusID: presetConfirm ? 2 : (sku.statusID || 3), minPrice: sku.minPrice != null ? String(sku.minPrice) : '',
    upc: sku.upc || '', discountFlag: !!sku.discountFlag, nonRevenueFlag: !!sku.nonRevenueFlag,
    carrierSKUTypeID: sku.carrierSKUTypeID || 1,
  });
  const [touched, setTouched] = React.useState({});
  const [assign, setAssign] = React.useState(sku.assignments || {});
  const [propState, setPropState] = React.useState('loading'); // loading | empty | ready
  const [saved, setSaved] = React.useState({});
  const [confirmInactive, setConfirmInactive] = React.useState(presetConfirm);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  React.useEffect(() => {
    const t = setTimeout(() => setPropState(SPIFD_PROPERTY_GROUPS.length ? 'ready' : 'empty'), 550);
    return () => clearTimeout(t);
  }, []);

  const costNum = parseFloat(f.cost);
  const err = {
    skuCode: !f.skuCode.trim() ? 'SKU code is required.' : '',
    skuDesc: !f.skuDesc.trim() ? 'Description is required.' : '',
    cost: f.cost === '' ? 'Cost is required.' : !Number.isFinite(costNum) ? 'Cost must be a number.' : costNum < 0 ? 'Cost can’t be negative.' : '',
    category: !isEditing && !f.category ? 'Category is required.' : '',
  };
  const valid = !err.skuCode && !err.skuDesc && !err.cost && !err.category;

  // Edit mode persists each property change immediately (existing behaviour).
  const changeProp = (masterID, valueID) => {
    setAssign(a => { const n = { ...a }; if (valueID) n[masterID] = +valueID; else delete n[masterID]; return n; });
    if (!isEditing) return;
    setSaved(s => ({ ...s, [masterID]: 'saving' }));
    setTimeout(() => setSaved(s => ({ ...s, [masterID]: 'saved' })), 500);
  };

  const commit = () => {
    const payload = {
      carrierSKUID: isEditing ? sku.carrierSKUID : Math.max(0, ...SPIFD_SKUS.map(s => s.carrierSKUID)) + Math.floor(Math.random() * 90 + 10),
      skuCode: f.skuCode.trim().toUpperCase(), skuDesc: f.skuDesc.trim(), cost: parseFloat(f.cost) || 0,
      minPrice: parseFloat(f.minPrice) || 0, upc: f.upc.trim(), category: f.category || sku.category,
      statusID: +f.statusID, carrierSKUTypeID: +f.carrierSKUTypeID,
      discountFlag: f.discountFlag, nonRevenueFlag: f.nonRevenueFlag, assignments: assign,
    };
    onSave(payload, !isEditing);
  };

  const attemptSave = () => {
    if (!valid) { setTouched({ skuCode: 1, skuDesc: 1, cost: 1, category: 1 }); return; }
    if (+f.statusID === 2 && (sku.statusID || 3) === 3 && isEditing) { setConfirmInactive(true); return; }
    commit();
  };

  return (
    <>
      <InvSideDrawer width={620} title={isEditing ? 'Edit SKU' : 'Add SKU'} sub={isEditing ? sku.skuCode : 'New catalog entry'} onClose={onClose}
        footer={<>
          <BtnGhost onClick={onClose}>Cancel</BtnGhost>
          <div className="flex-1" />
          <BtnPrimary onClick={attemptSave} disabled={!valid}>{isEditing ? 'Save changes' : 'Create SKU'}</BtnPrimary>
        </>}>
        <div className="grid grid-cols-1 min-[560px]:grid-cols-2 gap-4">
          <InvField label="SKU code" htmlFor="f-code" required error={touched.skuCode && err.skuCode}>
            <input id="f-code" value={f.skuCode} disabled={isEditing} onBlur={() => setTouched(t => ({ ...t, skuCode: 1 }))}
              onChange={e => set('skuCode', e.target.value.toUpperCase())} placeholder="CRK-NEW-SKU" className={invInputCls + ' font-mono'} />
          </InvField>
          <InvField label="Category" htmlFor="f-type">
            <select id="f-type" value={f.carrierSKUTypeID} disabled={isEditing} onChange={e => set('carrierSKUTypeID', +e.target.value)} className={invSelectCls}>
              {Object.entries(SPIFD_SKU_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </InvField>
          <InvField className="min-[560px]:col-span-2" label="Description" htmlFor="f-desc" required error={touched.skuDesc && err.skuDesc}>
            <input id="f-desc" value={f.skuDesc} onBlur={() => setTouched(t => ({ ...t, skuDesc: 1 }))} onChange={e => set('skuDesc', e.target.value)} placeholder="Motorola Moto G Play 64GB — Black" className={invInputCls} />
          </InvField>
          <InvField label="Cost" htmlFor="f-cost" required error={touched.cost && err.cost}>
            <input id="f-cost" inputMode="decimal" value={f.cost} onBlur={() => setTouched(t => ({ ...t, cost: 1 }))}
              onChange={e => set('cost', e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0.00" className={invInputCls + ' font-mono tabular-nums'} />
          </InvField>
          <InvField label="SALE PRICE" htmlFor="f-min">
            <input id="f-min" inputMode="decimal" value={f.minPrice} onChange={e => set('minPrice', e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0.00" className={invInputCls + ' font-mono tabular-nums'} />
          </InvField>
          <InvField label="UPC" htmlFor="f-upc">
            <input id="f-upc" value={f.upc} onChange={e => set('upc', e.target.value)} placeholder="Scan or type UPC" className={invInputCls + ' font-mono tabular-nums'} />
          </InvField>
          <InvField label="Status" htmlFor="f-status" required>
            <select id="f-status" value={f.statusID} onChange={e => set('statusID', +e.target.value)} className={invSelectCls}>
              {SPIFD_STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </InvField>
        </div>

        <div className="mt-6 pt-5 border-t border-border-soft">
          <div className="flex items-baseline justify-between gap-3 mb-3 flex-wrap">
            <h3 className="text-[13px] font-bold text-text-1 m-0">SKU properties</h3>
            {isEditing && <p className="text-[11.5px] text-text-2 m-0">Each change saves immediately — Cancel won’t undo property edits.</p>}
          </div>
          {propState === 'loading' && (
            <div className="grid grid-cols-1 min-[560px]:grid-cols-2 gap-3" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[68px] rounded-xl border border-border-soft po-pulse bg-surface-2" style={{ animationDelay: i * 90 + 'ms' }} />)}
            </div>
          )}
          {propState === 'empty' && (
            <p className="px-4 py-6 rounded-xl bg-surface-2 border border-border-soft text-center text-[12.5px] text-text-2 m-0">No properties are configured for this carrier.</p>
          )}
          {propState === 'ready' && (
            <div className="grid grid-cols-1 min-[560px]:grid-cols-2 gap-3">
              <InvField label="Category" htmlFor="f-cat" required={!isEditing} error={touched.category && err.category} hint={isEditing ? 'Read-only after creation — category drives carrier reporting.' : null}>
                <select id="f-cat" value={f.category} disabled={isEditing} onChange={e => set('category', e.target.value)} className={invSelectCls}>
                  <option value="">Select a category…</option>
                  {SPIFD_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </InvField>
              {SPIFD_PROPERTY_GROUPS.map(g => (
                <InvField key={g.carrierSKUPropertyMasterID} label={g.carrierSKUPropertyMasterDesc + (g.isDealerSpecific ? ' · dealer' : '')}
                  htmlFor={'prop-' + g.carrierSKUPropertyMasterID}
                  hint={saved[g.carrierSKUPropertyMasterID] === 'saving' ? 'Saving…' : saved[g.carrierSKUPropertyMasterID] === 'saved' ? 'Saved' : null}>
                  <select id={'prop-' + g.carrierSKUPropertyMasterID} value={assign[g.carrierSKUPropertyMasterID] || ''}
                    onChange={e => changeProp(g.carrierSKUPropertyMasterID, e.target.value)} className={invSelectCls}>
                    <option value="">— None —</option>
                    {g.values.map(v => <option key={v.carrierSKUPropertyValueID} value={v.carrierSKUPropertyValueID}>{v.propertyValue}</option>)}
                  </select>
                </InvField>
              ))}
            </div>
          )}
        </div>
      </InvSideDrawer>

      {confirmInactive && (
        <InvSideDrawer danger title="Make this SKU inactive?" sub={f.skuCode} width={460} onClose={() => setConfirmInactive(false)}
          footer={<>
            <BtnGhost onClick={() => setConfirmInactive(false)}>Keep active</BtnGhost>
            <div className="flex-1" />
            <BtnPrimary onClick={() => { setConfirmInactive(false); commit(); }}>Make inactive</BtnPrimary>
          </>}>
          <p className="text-[12.5px] text-text-2 m-0 leading-snug">Inactive SKUs disappear from the register and from the default catalog filter. On-hand stock stays in the branch but can’t be sold or intaken until the SKU is active again.</p>
        </InvSideDrawer>
      )}
    </>
  );
}

Object.assign(window, { SkuManagementView, SkuFormDialog });
