// Three presentation options for "Add Inventory" — same search/select/qty
// core (inventory-add-modal.jsx), different shells. All tokens-only (no
// hardcoded colors) so every option follows the DS light/dark theme as-is.

// ── Option A — Centered modal ──────────────────────────────────────
// Best for desktop / mouse-first counters; on tablet it still reads fine
// since it's not full-bleed, but touch targets are the "sm" (44px) size.
function AddInventoryModal({ items, onClose, onAdd }) {
  const { selected, qty, select, clearSelection, changeQty, lineTotal, payload } = useAddInventory();

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const add = () => { if (payload) { onAdd(payload); onClose(); } };

  return (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label="Add Inventory"
        className="absolute z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-border-soft rounded-2xl shadow-qp-lg flex flex-col anim-in w-[92%] sm:w-[560px] max-h-[88%]">
        <div className="flex items-center justify-between px-6 h-14 border-b border-border-soft flex-shrink-0">
          <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">Add Inventory</h3>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5 min-h-[380px]">
          <InventorySearchField items={items} selected={selected} onSelect={select} onClearSelection={clearSelection} autoFocus />
          {selected ? (
            <div className="mt-4 anim-in">
              <SelectedItemRow selected={selected} onClear={clearSelection} />
              <div className="flex items-end justify-between gap-4 mt-4">
                <QtyStepper qty={qty} onChange={changeQty} max={selected.availableQuantity || undefined} />
                <div className="text-right pb-0.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Line total</div>
                  <div className="text-[20px] font-extrabold font-mono tabular-nums text-text-1">${lineTotal.toFixed(2)}</div>
                </div>
              </div>
            </div>
          ) : <EmptyPick />}
        </div>

        <div className="flex items-center gap-2 px-6 py-3.5 border-t border-border-soft flex-shrink-0">
          <div className="flex-1" />
          <button type="button" onClick={onClose} className="inv-btn-text !h-10 !px-4">Cancel</button>
          {selected && <BtnPrimary onClick={add}>Add · ${lineTotal.toFixed(2)}</BtnPrimary>}
        </div>
      </div>
    </>
  );
}

// ── Option B — Right-side drawer ───────────────────────────────────
// Matches the app's 460px confirmation-drawer convention. Doesn't block the
// rest of the screen — good when a cashier wants to glance at the register
// or cart while picking an item. Works well on tablet portrait too.
function AddInventoryDrawer({ items, onClose, onAdd }) {
  const { selected, qty, select, clearSelection, changeQty, lineTotal, payload } = useAddInventory();

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const add = () => { if (payload) { onAdd(payload); onClose(); } };

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label="Add Inventory"
        className="fixed z-50 top-0 right-0 h-full w-[92%] sm:w-[460px] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-6 h-16 border-b border-border-soft flex-shrink-0">
          <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">Add Inventory</h3>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">
          <InventorySearchField items={items} selected={selected} onSelect={select} onClearSelection={clearSelection} />
          {selected ? (
            <div className="mt-4 anim-in">
              <SelectedItemRow selected={selected} onClear={clearSelection} />
              <div className="mt-5">
                {selected.carrierSKUTypeID !== 1 && <QtyStepper qty={qty} onChange={changeQty} max={selected.availableQuantity || undefined} />}
              </div>
              <div className="mt-5 px-4 py-3.5 rounded-xl bg-surface-2 border border-border-soft flex items-center justify-between">
                <span className="text-[12px] font-semibold text-text-2">Line total</span>
                <span className="text-[22px] font-extrabold font-mono tabular-nums text-text-1">${lineTotal.toFixed(2)}</span>
              </div>
            </div>
          ) : <EmptyPick />}
        </div>

        <div className="flex items-center gap-2 px-6 py-3.5 border-t border-border-soft flex-shrink-0">
          <div className="flex-1" />
          <button type="button" onClick={onClose} className="inv-btn-text !h-10 !px-4">Cancel</button>
          {selected && <BtnPrimary onClick={add}>Add · ${lineTotal.toFixed(2)}</BtnPrimary>}
        </div>
      </div>
    </>
  );
}

// ── Option C — Tablet split panel ──────────────────────────────────
// Wide, low, two-pane layout with bigger touch targets throughout (56px qty
// buttons, taller rows). Purpose-built for a counter tablet in landscape,
// still comfortable on desktop; not recommended for tablet portrait (use B there).
function AddInventoryTablet({ items, onClose, onAdd }) {
  const { selected, qty, select, clearSelection, changeQty, lineTotal, payload } = useAddInventory();

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const add = () => { if (payload) { onAdd(payload); onClose(); } };

  return (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label="Add Inventory"
        className="absolute z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-border-soft rounded-2xl shadow-qp-lg flex flex-col anim-in w-[94%] max-w-[920px] max-h-[88%]">
        <div className="flex items-center justify-between px-7 h-16 border-b border-border-soft flex-shrink-0">
          <h3 className="text-[17px] font-bold tracking-tight-2 text-text-1 m-0">Add Inventory</h3>
          <button onClick={onClose} aria-label="Close" className="w-10 h-10 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-5 h-5 inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 min-h-[480px] grid grid-cols-[1fr_360px] overflow-hidden">
          <div className="p-7 overflow-y-auto scroll-thin border-r border-border-soft">
            <InventorySearchField items={items} selected={selected} onSelect={select} onClearSelection={clearSelection} size="lg" autoFocus />
          </div>
          <div className="p-7 flex flex-col overflow-y-auto scroll-thin bg-surface-2/40">
            {selected ? (
              <div className="flex-1 flex flex-col anim-in">
                <SelectedItemRow selected={selected} onClear={clearSelection} size="lg" />
                <div className="mt-6">
                  <QtyStepper qty={qty} onChange={changeQty} max={selected.availableQuantity || undefined} size="lg" />
                </div>
                <div className="flex-1" />
                <div className="pt-5 border-t border-border-soft">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[13px] font-semibold text-text-2">Line total</span>
                    <span className="text-[26px] font-extrabold font-mono tabular-nums text-text-1">${lineTotal.toFixed(2)}</span>
                  </div>
                  <BtnPrimary onClick={add} className="!w-full !h-14 !text-[14px]">Add to cart</BtnPrimary>
                  <BtnGhost onClick={onClose} className="!w-full !h-12 mt-2 justify-center">Cancel</BtnGhost>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col">
                <div className="flex-1"><EmptyPick size="lg" /></div>
                <BtnGhost onClick={onClose} className="!w-full !h-12 justify-center">Cancel</BtnGhost>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

Object.assign(window, { AddInventoryModal, AddInventoryDrawer, AddInventoryTablet });

// ── Option D — Bottom sheet ─────────────────────────────────────────
// Slides up from the bottom edge. One-handed reach on a tablet held in
// portrait at the counter; keeps the cart/register visible above it.
function AddInventoryBottomSheet({ items, onClose, onAdd }) {
  const { selected, qty, select, clearSelection, changeQty, lineTotal, payload } = useAddInventory();

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const add = () => { if (payload) { onAdd(payload); onClose(); } };

  return (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label="Add Inventory"
        className="absolute z-50 left-0 right-0 bottom-0 max-h-[78%] bg-surface border-t border-border-soft rounded-t-3xl shadow-qp-lg flex flex-col anim-sheet">
        <div className="flex justify-center pt-2.5 pb-1 flex-shrink-0"><div className="w-10 h-1.5 rounded-full bg-border-strong" /></div>
        <div className="flex items-center justify-between px-6 pb-3 border-b border-border-soft flex-shrink-0">
          <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">Add Inventory</h3>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">
          <InventorySearchField items={items} selected={selected} onSelect={select} onClearSelection={clearSelection} autoFocus />
          {selected ? (
            <div className="mt-4 anim-in">
              <SelectedItemRow selected={selected} onClear={clearSelection} />
              <div className="flex items-end justify-between gap-4 mt-4">
                <QtyStepper qty={qty} onChange={changeQty} max={selected.availableQuantity || undefined} />
                <div className="text-right pb-0.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Line total</div>
                  <div className="text-[20px] font-extrabold font-mono tabular-nums text-text-1">${lineTotal.toFixed(2)}</div>
                </div>
              </div>
            </div>
          ) : <EmptyPick />}
        </div>

        <div className="flex items-center gap-2 px-6 py-3.5 border-t border-border-soft flex-shrink-0">
          <div className="flex-1" />
          <button type="button" onClick={onClose} className="inv-btn-text !h-10 !px-4">Cancel</button>
          {selected && <BtnPrimary onClick={add}>Add · ${lineTotal.toFixed(2)}</BtnPrimary>}
        </div>
      </div>
    </>
  );
}

// ── Option E — Full-screen grid picker ─────────────────────────────
// Browsing over typing: item tiles instead of a list, big tap targets, no
// dropdown to manage. Best on a touch-first tablet catalog with fewer, more
// visual SKUs; search narrows the grid instead of opening a popover.
function AddInventoryGrid({ items = SAMPLE_INVENTORY_ITEMS, onClose, onAdd }) {
  const { selected, qty, select, clearSelection, changeQty, lineTotal, payload } = useAddInventory();
  const [query, setQuery] = React.useState('');
  const q = query.trim().toLowerCase();
  const shown = q ? items.filter(s => s.skuDesc.toLowerCase().includes(q) || s.skuCode.toLowerCase().includes(q)) : items;

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const add = () => { if (payload) { onAdd(payload); onClose(); } };

  return (
    <div role="dialog" aria-modal="true" aria-label="Add Inventory" className="absolute inset-0 z-50 bg-surface flex flex-col anim-in">
      <div className="flex items-center gap-4 px-7 h-16 border-b border-border-soft flex-shrink-0">
        <h3 className="text-[17px] font-bold tracking-tight-2 text-text-1 m-0 flex-shrink-0">Add Inventory</h3>
        <div className="relative flex-1 max-w-[420px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name, SKU, or UPC"
            aria-label="Search inventory"
            className="w-full h-11 pl-9 pr-3 bg-surface-2 border border-border-soft rounded-lg text-[13px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors" />
        </div>
        <div className="flex-1" />
        <button onClick={onClose} aria-label="Close" className="w-10 h-10 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
          <span className="w-5 h-5 inline-flex">{Icon.close}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-7">
        {shown.length === 0 ? (
          <div className="h-full grid place-items-center text-center">
            <div>
              <div className="text-[13px] font-semibold text-text-1">No matching inventory items</div>
              <div className="text-[12px] text-text-2 mt-1">Try a different name, SKU, or UPC.</div>
            </div>
          </div>
        ) : (
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
            {shown.map(s => {
              const isSel = selected?.carrierSKUID === s.carrierSKUID;
              const out = s.availableQuantity <= 0;
              return (
                <button key={s.carrierSKUID} type="button" disabled={out} onClick={() => !out && select(s)}
                  aria-pressed={isSel}
                  className={
                    'text-left rounded-2xl border p-4 transition-all flex flex-col gap-3 ' +
                    (out ? 'opacity-45 cursor-not-allowed border-border-soft' : isSel ? 'border-qp-red ring-2 ring-[rgba(185,35,29,0.15)] bg-qp-red/[0.04]' : 'border-border-soft hover:border-border-strong hover:bg-surface-2')
                  }>
                  <div className="w-11 h-11 rounded-xl bg-surface-2 text-text-3 grid place-items-center"><span className="w-5 h-5 inline-flex">{Icon.box}</span></div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-text-1 leading-snug">{s.skuDesc}</div>
                    <div className="text-[11px] text-text-3 font-mono mt-0.5 truncate">{s.skuCode}</div>
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-[13px] font-bold font-mono tabular-nums text-text-1">${(s.cost || 0).toFixed(2)}</span>
                    <span className={'text-[10px] font-mono ' + (out ? 'text-qp-red font-semibold' : 'text-text-3')}>{out ? 'Out of stock' : `${s.availableQuantity} left`}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div className="flex items-center gap-5 px-7 py-4 border-t border-border-soft flex-shrink-0 bg-surface anim-in">
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-text-1 truncate">{selected.skuDesc}</div>
            <div className="text-[11px] text-text-2 font-mono truncate mt-0.5">{selected.skuCode} · ${(selected.cost || 0).toFixed(2)}</div>
          </div>
          <QtyStepper qty={qty} onChange={changeQty} max={selected.availableQuantity || undefined} />
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Total</div>
            <div className="text-[18px] font-extrabold font-mono tabular-nums text-text-1">${lineTotal.toFixed(2)}</div>
          </div>
          <BtnPrimary onClick={add}>Add to cart</BtnPrimary>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { AddInventoryBottomSheet, AddInventoryGrid });
