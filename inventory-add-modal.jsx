// Add Inventory — shared pieces used by all three presentation options
// (modal / drawer / tablet split panel). Combobox pattern matches SerialField
// (Activation flow): type to search, results drop below the input, pick one
// to fill it. All colors run through DS tokens (--surface/--text/--qp-*) so
// every option is dark-mode safe with no option-specific overrides.

function InvAddMinus() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14" /></svg>;
}

// Sample shape matches the real inventory API response. Swap SAMPLE_INVENTORY_ITEMS
// for a live fetch/prop when wiring this up to the actual endpoint.
const SAMPLE_INVENTORY_ITEMS = [
  { skuCode: 'CHARGER', skuDesc: 'Iphone charger', serialNumber: null, createDate: null, cost: 20, carrierSKUTypeID: 2, carrierSKUID: 72236, availableQuantity: 253, inventoryID: null },
  { skuCode: 'Oppo_Charger', skuDesc: 'Oppo Charger', serialNumber: null, createDate: null, cost: 12, carrierSKUTypeID: 2, carrierSKUID: 72329, availableQuantity: 85, inventoryID: null },
  { skuCode: 'CASE-IP16-CLR', skuDesc: 'iPhone 16 Clear Case', serialNumber: null, createDate: null, cost: 8, carrierSKUTypeID: 2, carrierSKUID: 72401, availableQuantity: 140, inventoryID: null },
  { skuCode: 'CASE-IP16-BLK', skuDesc: 'iPhone 16 Silicone Case Black', serialNumber: null, createDate: null, cost: 9, carrierSKUTypeID: 2, carrierSKUID: 72402, availableQuantity: 0, inventoryID: null },
  { skuCode: 'SCRN-PROT-UNIV', skuDesc: 'Universal Screen Protector', serialNumber: null, createDate: null, cost: 4.5, carrierSKUTypeID: 2, carrierSKUID: 72410, availableQuantity: 320, inventoryID: null },
  { skuCode: 'CABLE-USBC-6FT', skuDesc: 'USB-C Cable 6ft', serialNumber: null, createDate: null, cost: 6, carrierSKUTypeID: 2, carrierSKUID: 72415, availableQuantity: 198, inventoryID: null },
  { skuCode: 'PWRBANK-10K', skuDesc: 'Portable Power Bank 10,000mAh', serialNumber: null, createDate: null, cost: 22, carrierSKUTypeID: 2, carrierSKUID: 72420, availableQuantity: 47, inventoryID: null },
  { skuCode: 'EARBUDS-BT', skuDesc: 'Bluetooth Earbuds', serialNumber: null, createDate: null, cost: 35, carrierSKUTypeID: 2, carrierSKUID: 72430, availableQuantity: 62, inventoryID: null },
  { skuCode: 'CAR-MOUNT-MAG', skuDesc: 'Magnetic Car Mount', serialNumber: null, createDate: null, cost: 11, carrierSKUTypeID: 2, carrierSKUID: 72440, availableQuantity: 90, inventoryID: null },
  { skuCode: 'POPSOCKET', skuDesc: 'PopSocket Grip', serialNumber: null, createDate: null, cost: 5, carrierSKUTypeID: 2, carrierSKUID: 72450, availableQuantity: 210, inventoryID: null },
  { skuCode: 'IP15-128-BLK', skuDesc: 'iPhone 15 128GB Black', serialNumber: '353625104857201', createDate: '2025-08-12', cost: 599, carrierSKUTypeID: 1, carrierSKUID: 72501, availableQuantity: 1, inventoryID: 90142 },
  { skuCode: 'SGS24-256-GRY', skuDesc: 'Samsung Galaxy S24 256GB Gray', serialNumber: '353625104899417', createDate: '2025-08-14', cost: 649, carrierSKUTypeID: 1, carrierSKUID: 72502, availableQuantity: 1, inventoryID: 90143 },
  { skuCode: 'MOTO-G-64-BLU', skuDesc: 'Moto G 64GB Blue', serialNumber: '353625104912635', createDate: '2025-08-15', cost: 149, carrierSKUTypeID: 1, carrierSKUID: 72503, availableQuantity: 1, inventoryID: 90144 },
];

// size: 'sm' (modal/drawer, mouse+touch) | 'lg' (tablet split panel, bigger touch rows)
function InventorySearchField({ items = SAMPLE_INVENTORY_ITEMS, selected, onSelect, onClearSelection, size = 'sm', autoFocus }) {
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const wrapRef = React.useRef(null);
  const timerRef = React.useRef(null);
  const listboxId = 'inv-add-results-' + size;
  const lg = size === 'lg';

  const q = query.trim().toLowerCase();
  const results = q
    ? items.filter(s => s.skuDesc.toLowerCase().includes(q) || s.skuCode.toLowerCase().includes(q))
    : [];

  React.useEffect(() => {
    const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const onType = (v) => {
    setQuery(v);
    if (!v.trim()) {
      setOpen(false); setLoading(false); onClearSelection();
      clearTimeout(timerRef.current);
      return;
    }
    setOpen(true); setLoading(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setLoading(false), 380);
  };

  const pick = (sku) => { onSelect(sku); setQuery(sku.skuDesc); setOpen(false); setLoading(false); };
  const clear = () => { setQuery(''); setOpen(false); onClearSelection(); };

  return (
    <div ref={wrapRef} className="relative">
      <FieldLabel>Search inventory</FieldLabel>
      <div className="relative">
        <span className={`absolute left-3 top-1/2 -translate-y-1/2 inline-flex text-text-3 pointer-events-none ${lg ? 'w-[18px] h-[18px]' : 'w-4 h-4'}`}>{Icon.search}</span>
        <input
          autoFocus={autoFocus}
          role="combobox" aria-expanded={open} aria-controls={listboxId} aria-autocomplete="list"
          aria-label="Search inventory by name, SKU, or UPC"
          value={query}
          onChange={e => onType(e.target.value)}
          onFocus={() => query.trim() && setOpen(true)}
          placeholder="Search by name, SKU, or UPC"
          className={
            'w-full bg-surface-2 border border-border-soft rounded-lg text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors ' +
            (lg ? 'h-14 pl-11 pr-11 text-[15px]' : 'h-11 pl-9 pr-9 text-[13px]')
          }
        />
        {query && (
          <button onClick={clear} aria-label="Clear search"
            className={`absolute right-2.5 top-1/2 -translate-y-1/2 grid place-items-center rounded-md text-text-3 hover:text-qp-red hover:bg-qp-red/10 transition-colors ${lg ? 'w-8 h-8' : 'w-6 h-6'}`}>
            <span className={lg ? 'w-4 h-4 inline-flex' : 'w-3.5 h-3.5 inline-flex'}>{Icon.close}</span>
          </button>
        )}
      </div>

      {open && (
        <div id={listboxId} role="listbox" aria-label="Inventory search results"
          className={'bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in ' + (lg ? 'mt-2' : 'absolute z-30 left-0 right-0 mt-1.5')}>
          {loading ? (
            <div className="p-2">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-2/3 rounded bg-surface-2 animate-pulse" />
                    <div className="h-2.5 w-1/3 rounded bg-surface-2 animate-pulse" />
                  </div>
                  <div className="h-2.5 w-10 rounded bg-surface-2 animate-pulse" />
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="px-3 py-6 text-center">
              <div className="text-[12px] font-semibold text-text-1">No matching inventory items</div>
              <div className="text-[11px] text-text-2 mt-1">Try a different name, SKU, or UPC.</div>
            </div>
          ) : (
            <>
              <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 border-b border-border-soft flex items-center justify-between">
                <span>In stock</span>
                <span className="font-mono tabular-nums">{results.length}</span>
              </div>
              <div className={lg ? 'max-h-[420px] overflow-y-auto scroll-thin' : 'max-h-[240px] overflow-y-auto scroll-thin'}>
                {results.map(s => {
                  const isSel = selected?.carrierSKUID === s.carrierSKUID;
                  const out = s.availableQuantity <= 0;
                  return (
                    <button key={s.carrierSKUID} type="button" role="option" aria-selected={isSel} disabled={out}
                      onClick={() => !out && pick(s)}
                      className={
                        'w-full flex items-center gap-3 text-left border-b border-border-soft last:border-b-0 transition-colors ' +
                        (lg ? 'px-4 py-3.5' : 'px-3 py-2.5') + ' ' +
                        (out ? 'opacity-45 cursor-not-allowed' : isSel ? 'bg-qp-sage/10' : 'hover:bg-surface-2')
                      }>
                      <div className="min-w-0 flex-1">
                        <div className={'font-semibold text-text-1 truncate ' + (lg ? 'text-[15px]' : 'text-[13px]')}>{s.skuDesc}</div>
                        <div className={'text-text-2 font-mono truncate mt-0.5 ' + (lg ? 'text-[12px]' : 'text-[11px]')}>{s.skuCode}</div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className={'font-bold font-mono tabular-nums text-text-1 ' + (lg ? 'text-[14px]' : 'text-[12px]')}>${(s.cost || 0).toFixed(2)}</div>
                        <div className={'font-mono mt-0.5 ' + (lg ? 'text-[12px]' : 'text-[11px]') + ' ' + (out ? 'text-qp-red font-semibold' : 'text-text-3')}>{out ? 'Out of stock' : `${s.availableQuantity} in stock`}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function QtyStepper({ qty, onChange, max, size = 'sm' }) {
  const lg = size === 'lg';
  const dec = () => onChange(q => Math.max(1, q - 1));
  const inc = () => onChange(q => max ? Math.min(max, q + 1) : q + 1);
  const btn = lg ? 'w-14 h-14' : 'w-11 h-11';
  const icon = lg ? 'w-4 h-4' : 'w-3.5 h-3.5';
  return (
    <div>
      <FieldLabel>Quantity</FieldLabel>
      <div className={'inline-flex items-center rounded-lg border border-border-soft bg-surface-2 overflow-hidden ' + (lg ? 'h-14' : 'h-11')}>
        <button type="button" onClick={dec} disabled={qty <= 1} aria-label="Decrease quantity"
          className={btn + ' h-full grid place-items-center text-text-2 hover:text-qp-red hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed transition-colors'}>
          <span className={icon + ' inline-flex'}><InvAddMinus /></span>
        </button>
        <span className={(lg ? 'w-16 text-[17px]' : 'w-14 text-[15px]') + ' text-center font-bold font-mono tabular-nums text-text-1'} aria-live="polite">{qty}</span>
        <button type="button" onClick={inc} disabled={max ? qty >= max : false} aria-label="Increase quantity"
          className={btn + ' h-full grid place-items-center text-text-2 hover:text-qp-red hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed transition-colors'}>
          <span className={icon + ' inline-flex'}>{Icon.plus}</span>
        </button>
      </div>
    </div>
  );
}

// Shared selection state + line-total math + cart payload — options only differ in shell/layout.
function useAddInventory() {
  const [selected, setSelected] = React.useState(null);
  const [qty, setQty] = React.useState(1);
  const select = (sku) => { setSelected(sku); setQty(1); };
  const clearSelection = () => { setSelected(null); setQty(1); };
  const changeQty = (fn) => setQty(q => fn(q));
  const lineTotal = selected ? (selected.cost || 0) * qty : 0;
  const payload = selected ? {
    cat: 'accessory', title: selected.skuDesc, sub: selected.skuCode,
    price: +lineTotal.toFixed(2), qty, icon: Icon.box,
    meta: { carrierSKUID: selected.carrierSKUID, carrierSKUTypeID: selected.carrierSKUTypeID, inventoryID: selected.inventoryID },
  } : null;
  return { selected, qty, select, clearSelection, changeQty, lineTotal, payload };
}

function SelectedItemRow({ selected, onClear, size = 'sm' }) {
  const lg = size === 'lg';
  return (
    <div className={'flex items-center gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-lg ' + (lg ? 'p-4' : 'p-3')}>
      <div className={(lg ? 'w-9 h-9' : 'w-7 h-7') + ' rounded-full bg-qp-sage text-white grid place-items-center flex-shrink-0'}>
        <span className={(lg ? 'w-4 h-4' : 'w-3.5 h-3.5') + ' inline-flex'}>{Icon.check}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className={(lg ? 'text-[15px]' : 'text-[13px]') + ' font-semibold text-text-1 truncate'}>{selected.skuDesc}</div>
        <div className={(lg ? 'text-[12px]' : 'text-[11px]') + ' text-text-2 font-mono truncate mt-0.5'}>{selected.skuCode} · ${(selected.cost || 0).toFixed(2)}{selected.serialNumber ? ` · S/N ${selected.serialNumber}` : ` · ${selected.availableQuantity} in stock`}</div>
      </div>
      <button onClick={onClear} aria-label="Remove selected item" className={(lg ? 'w-8 h-8' : 'w-7 h-7') + ' grid place-items-center rounded-md text-text-3 hover:text-qp-red hover:bg-qp-red/10 transition-colors flex-shrink-0'}>
        <span className={(lg ? 'w-4 h-4' : 'w-3.5 h-3.5') + ' inline-flex'}>{Icon.close}</span>
      </button>
    </div>
  );
}

function EmptyPick({ size = 'sm' }) {
  const lg = size === 'lg';
  return (
    <div className={(lg ? 'h-[220px]' : 'h-[150px]') + ' grid place-items-center text-center px-6'}>
      <div>
        <div className={(lg ? 'w-14 h-14' : 'w-11 h-11') + ' mx-auto mb-3 rounded-full bg-surface-2 text-text-3 grid place-items-center'}>
          <span className={(lg ? 'w-6 h-6' : 'w-5 h-5') + ' inline-flex'}>{Icon.box}</span>
        </div>
        <div className={(lg ? 'text-[13.5px]' : 'text-[12.5px]') + ' text-text-3'}>Search above to pick an item to add.</div>
      </div>
    </div>
  );
}

Object.assign(window, { InventorySearchField, QtyStepper, useAddInventory, SelectedItemRow, EmptyPick, SAMPLE_INVENTORY_ITEMS });
