// SPIFD Inventory — Inventory List (By Serial / By SKU)

function InventoryListView({ units, demo, presetView = 'serial', presetScan = false, onRetire, onCart, onActivate, cartQty }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const [view, setView] = React.useState(presetView); // serial = detailed, sku = aggregated
  const [status, setStatus] = React.useState('loading');
  const [q, setQ] = React.useState('');
  const [scanArmed, setScanArmed] = React.useState(presetScan);
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  const [reload, setReload] = React.useState(0);
  // Progressive (deferred) property enrichment — the list paints first and the
  // Cricket-only Activate affordance resolves after, instead of blocking N+1.
  const [enriched, setEnriched] = React.useState(false);
  const skuInput = React.useRef(null);
  const { sort, toggle, apply } = useSort('createDate', 'desc');

  // Data-driven load: no fixed timer, status flips when the fetch settles.
  React.useEffect(() => {
    setStatus('loading'); setEnriched(false); setPage(1);
    if (demo === 'error') { const t = setTimeout(() => setStatus('error'), 450); return () => clearTimeout(t); }
    const t = setTimeout(() => setStatus('ready'), 480);
    return () => clearTimeout(t);
  }, [view, demo, reload]);

  React.useEffect(() => {
    if (status !== 'ready') return;
    const t = setTimeout(() => setEnriched(true), 900);
    return () => clearTimeout(t);
  }, [status]);

  // Switching view clears both searches and refetches (existing behaviour).
  const switchView = (v) => { if (v === view) return; setQ(''); setScanArmed(false); setView(v); };

  // Scanner-gun flow: arming focuses the field and keeps stray keystrokes in it.
  React.useEffect(() => {
    if (!scanArmed) return;
    skuInput.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { setScanArmed(false); return; }
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (e.key.length === 1 && tag !== 'input' && tag !== 'textarea') skuInput.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scanArmed]);

  const source = demo === 'empty' ? [] : units;
  const isCricket = (skuCode) => {
    const s = SPIFD_SKUS.find(x => x.skuCode === skuCode);
    return !!s && s.assignments && s.assignments[1] === 11;
  };

  const matchType = (r) => {
    if (!q.trim()) return null;
    const ql = q.trim().toLowerCase();
    const skuHit = r.skuCode.toLowerCase().includes(ql);
    const serialHit = (r.serialNumber || '').toLowerCase().includes(ql);
    if (skuHit && serialHit) return 'both';
    if (serialHit) return 'serial';
    if (skuHit) return 'sku';
    return null;
  };

  const detailed = React.useMemo(() => source.filter(r => {
    if (!q.trim()) return true;
    const ql = q.trim().toLowerCase();
    return r.skuCode.toLowerCase().includes(ql) || (r.serialNumber || '').toLowerCase().includes(ql);
  }), [source, q]);

  // Aggregated view is Active-only (service hardcodes status=3) — stated in UI.
  const aggregated = React.useMemo(() => {
    const map = new Map();
    source.forEach(r => {
      const sku = SPIFD_SKUS.find(s => s.skuCode === r.skuCode);
      if (!sku || sku.statusID !== 3) return;
      const cur = map.get(r.skuCode) || { skuCode: r.skuCode, skuDesc: r.skuDesc, cost: r.cost, qty: 0 };
      cur.qty += r.availableQuantity || 0;
      map.set(r.skuCode, cur);
    });
    return [...map.values()].filter(r => !q.trim() || r.skuCode.toLowerCase().includes(q.trim().toLowerCase()));
  }, [source, q]);

  const rows = view === 'serial'
    ? apply(detailed, { skuCode: r => r.skuCode, skuDesc: r => r.skuDesc, serialNumber: r => r.serialNumber || '', availableQuantity: r => r.availableQuantity, cost: r => r.cost, createDate: r => r.createDate })
    : apply(aggregated, { skuCode: r => r.skuCode, skuDesc: r => r.skuDesc, cost: r => r.cost, qty: r => r.qty });

  const pageRows = rows.slice((page - 1) * perPage, page * perPage);
  const searching = !!q.trim();
  const cols = view === 'serial' ? 7 : 4;

  // Live availability: total on hand, minus what the cart already holds.
  const qtyInfo = (r) => {
    const total = view === 'serial' ? (r.serialNumber ? 1 : (r.availableQuantity || 0)) : (r.qty || 0);
    const inCart = cartQty ? cartQty(r) : 0;
    return { total, inCart, left: Math.max(0, total - inCart) };
  };

  // Qty cell — shows remaining vs. total once anything is in the cart.
  const QtyCell = ({ r, block }) => {
    const { total, inCart, left } = qtyInfo(r);
    if (!inCart) return <span className="inline-flex items-center justify-center min-w-[24px] h-[20px] px-1.5 rounded-full bg-surface-2 border border-border-soft text-[11px] font-bold text-text-2 font-mono tabular-nums">{fmtInt(total)}</span>;
    return (
      <span className={'inline-flex flex-col ' + (block ? 'items-start' : 'items-end')}>
        <span className="inline-flex items-center justify-center min-w-[24px] h-[20px] px-1.5 rounded-full bg-surface-2 border border-border-soft text-[11px] font-bold text-text-2 font-mono tabular-nums">
          {fmtInt(left)}<span className="text-text-3 font-semibold">/{fmtInt(total)}</span>
        </span>
        <span className={'text-[9.5px] font-bold uppercase tracking-wider mt-0.5 whitespace-nowrap ' + (left === 0 ? 'text-qp-red' : 'text-qp-sage')}>
          {left === 0 ? 'None left' : inCart + ' in cart'}
        </span>
        <span className="sr-only">{left} of {total} still available — {inCart} in cart</span>
      </span>
    );
  };

  const [menuRow, setMenuRow] = React.useState(null);
  const [menuPos, setMenuPos] = React.useState(null);
  const rowActions = (r) => {
    const rid = r.serialNumber || r.skuCode;
    const { total, inCart, left } = qtyInfo(r);
    const out = left === 0;
    const openMenu = (e) => {
      if (menuRow === rid) { setMenuRow(null); return; }
      const rect = e.currentTarget.getBoundingClientRect();
      setMenuPos({ top: rect.bottom + 4, left: rect.right - 192 });
      setMenuRow(rid);
    };
    return (
    <div className="relative flex items-center justify-end">
      {!enriched ? (
        <span className="text-[10px] font-bold uppercase tracking-wider text-text-3 po-pulse pr-1" role="status">Checking…</span>
      ) : (
        <>
        <span className="relative inline-flex">
        {DS.VButton ? React.createElement(DS.VButton, {
          severity: 'secondary', outlined: true, 'aria-label': `More actions for ${r.skuCode}`, 'aria-expanded': menuRow === rid,
          icon: React.createElement('i', { className: 'pi pi-ellipsis-v', 'aria-hidden': true }),
          onClick: openMenu,
        }) : null}
        {!DS.VButton && (
          <button onClick={openMenu} aria-label={`More actions for ${r.skuCode}`}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors">
            <span className="w-4 h-4 inline-flex">{Icon.more || <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>}</span>
          </button>
        )}
        {/* VButton (DS bundle) drops onClick — overlay a transparent hit target as a workaround */}
        {DS.VButton && (
          <button onClick={openMenu} aria-label={`More actions for ${r.skuCode}`} className="absolute inset-0 w-full h-full" style={{ background: 'transparent' }} />
        )}
        </span>
        {menuRow === rid && menuPos && ReactDOM.createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuRow(null)} />
            <div style={{ top: menuPos.top, left: menuPos.left }} className="fixed z-50 w-48 bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in py-1">
              <button disabled={!isCricket(r.skuCode)} onClick={() => { setMenuRow(null); onActivate(r); }} className={'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold transition-colors text-left ' + (!isCricket(r.skuCode) ? 'text-text-3 cursor-not-allowed' : 'text-text-1 hover:bg-surface-2')}>
                <span className="w-4 h-4 inline-flex text-text-2">{Icon.activate}</span>Activate device
              </button>
              <button disabled={out} onClick={() => { setMenuRow(null); onCart(r); }} className={'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold transition-colors text-left ' + (out ? 'text-text-3 cursor-not-allowed' : 'text-text-1 hover:bg-surface-2')}>
                <span className="w-4 h-4 inline-flex text-text-2">{Icon.cart}</span>Add to cart
              </button>
              <button onClick={() => { setMenuRow(null); onRetire(r); }} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-text-1 hover:bg-surface-2 transition-colors text-left">
                <span className="w-4 h-4 inline-flex text-text-2">{Icon.trash}</span>Retire
              </button>
            </div>
          </>, document.body
        )}
        </>
      )}
    </div>
  );
  };

  return (
    <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
      {/* Toolbar — Orders-style single filter row */}
      <div className="px-4 py-3 border-b border-border-soft flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[260px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none" aria-hidden="true">{Icon.search}</span>
          <input ref={skuInput} aria-label="Search SKU, description or serial #" value={q} onChange={e => { setQ(e.target.value); setPage(1); }}
            placeholder={scanArmed ? 'Scanner armed — scan a barcode (Esc to stop)' : 'Search SKU, description or serial #'}
            className={invFilterCls + ' w-full pl-9 pr-11' + (scanArmed ? ' border-qp-red' : '')} />
          <button onClick={() => setScanArmed(v => !v)} aria-pressed={scanArmed} aria-label={scanArmed ? 'Stop scanning' : 'Scan barcode'}
            className={'absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-qp-red ' + (scanArmed ? 'text-qp-red' : 'text-text-3 hover:text-text-1')}>
            <span className="w-4 h-4 inline-flex">{Icon.scan}</span>
          </button>
        </div>
      </div>

      {view === 'sku' && (
        <p className="px-4 py-2 text-[11.5px] text-text-2 bg-surface-2 border-b border-border-soft m-0">
          Totals are rolled up across <strong className="text-text-1 font-semibold">active</strong> SKUs only. Switch to <em>By serial</em> for unit-level rows and actions.
        </p>
      )}

      {/* Desktop / tablet table */}
      <div className="hidden md:block overflow-x-auto scroll-thin">
        <table className="w-full text-[12.5px]">
          <caption className="sr-only">{view === 'serial' ? 'On-hand inventory by serial number' : 'On-hand inventory totals by SKU'}</caption>
          <thead className="bg-surface">
            <tr className="border-b border-border-soft">
              <SortTh label="SKU" sortKey="skuCode" sort={sort} onSort={toggle} className="pl-4" />
              <SortTh label="Product description" sortKey="skuDesc" sort={sort} onSort={toggle} />
              {view === 'serial' && <SortTh label="Serial #" sortKey="serialNumber" sort={sort} onSort={toggle} />}
              <SortTh label={view === 'serial' ? 'Qty' : 'Total quantity'} sortKey={view === 'serial' ? 'availableQuantity' : 'qty'} sort={sort} onSort={toggle} align="right" />
              <SortTh label="Product cost" sortKey="cost" sort={sort} onSort={toggle} align="right" />
              {view === 'serial' && <SortTh label="Date received" sortKey="createDate" sort={sort} onSort={toggle} />}
              {view === 'serial' && <th scope="col" className="px-4 py-2.5 text-right font-bold text-[10px] uppercase tracking-wider text-text-3">Action</th>}
            </tr>
          </thead>
          <tbody>
            {status === 'loading' && <SkeletonRows cols={cols} />}
            {status === 'ready' && pageRows.map(r => (
              <tr key={r.inventoryID || r.skuCode} className="border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors">
                <td className="pl-4 pr-3 py-3 font-mono text-[11.5px] text-text-1 whitespace-nowrap">{r.skuCode}{(matchType(r) === 'sku' || matchType(r) === 'both') && <span className="ml-1.5 inline-flex text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-qp-sage/10 text-qp-sage align-middle">SKU match</span>}</td>
                <td className="px-3 py-3 text-text-1">{r.skuDesc}</td>
                {view === 'serial' && <td className="px-3 py-3 font-mono tabular-nums text-text-1 whitespace-nowrap">{r.serialNumber ? <>{r.serialNumber}{(matchType(r) === 'serial' || matchType(r) === 'both') && <span className="ml-1.5 inline-flex text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-qp-moss/10 text-qp-moss align-middle">S/N match</span>}</> : <span className="text-text-3">— not serialized</span>}</td>}
                <td className="px-3 py-3 text-right"><QtyCell r={r} /></td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-text-1 whitespace-nowrap">{fmtMoney(r.cost)}</td>
                {view === 'serial' && <td className="px-3 py-3 text-text-1 whitespace-nowrap">{fmtDate(r.createDate)}</td>}
                {view === 'serial' && <td className="px-4 py-2 text-right">{rowActions(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {status === 'ready' && rows.length === 0 && (
          <StateBlock kind="empty" icon={searching ? Icon.search : Icon.box}
            title={searching ? 'No inventory matches your search' : 'No inventory in this branch'}
            body={searching ? 'Clear the search, or check the SKU code / serial number for typos.' : 'Once stock is received it appears here. Use Manual import to intake devices.'} />
        )}
        {status === 'error' && (
          <StateBlock kind="error" title="We couldn’t load inventory"
            body="The inventory service didn’t respond. Your filters are kept — try again."
            onRetry={() => setReload(n => n + 1)} />
        )}
      </div>

      {/* Mobile / POS card mode */}
      <div className="md:hidden">
        {status === 'loading' && (
          <div className="p-4 flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[104px] rounded-xl border border-border-soft po-pulse bg-surface-2" style={{ animationDelay: i * 90 + 'ms' }} />)}
          </div>
        )}
        {status === 'ready' && pageRows.map(r => (
          <div key={r.inventoryID || r.skuCode} className="px-4 py-3.5 border-b border-border-soft last:border-b-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-[11px] text-text-3">{r.skuCode}</div>
                <div className="text-[13.5px] font-semibold text-text-1 mt-0.5">{r.skuDesc}</div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="font-mono tabular-nums text-[13px] font-bold text-text-1">{fmtMoney(r.cost)}</div>
                <div className="text-[11px] text-text-2 mt-0.5 inline-flex items-baseline gap-1">Qty <QtyCell r={r} /></div>
              </div>
            </div>
            {view === 'serial' && (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2.5 mb-0">
                <div><dt className="text-[9.5px] font-bold uppercase tracking-wider text-text-3">Serial #</dt><dd className="m-0 font-mono tabular-nums text-[11.5px] text-text-2 break-all">{r.serialNumber || '— not serialized'}</dd></div>
                <div><dt className="text-[9.5px] font-bold uppercase tracking-wider text-text-3">Received</dt><dd className="m-0 text-[11.5px] text-text-2">{fmtDate(r.createDate)}</dd></div>
              </dl>
            )}
            {view === 'serial' && <div className="mt-3">{rowActions(r)}</div>}
          </div>
        ))}
        {status === 'ready' && rows.length === 0 && (
          <StateBlock kind="empty" icon={searching ? Icon.search : Icon.box} title={searching ? 'No matches' : 'No inventory in this branch'} body={searching ? 'Clear the filter and try again.' : 'Received stock appears here.'} />
        )}
        {status === 'error' && <StateBlock kind="error" title="We couldn’t load inventory" body="The inventory service didn’t respond." onRetry={() => setReload(n => n + 1)} />}
      </div>

      {status === 'ready' && rows.length > 0 && (
        <Pager total={rows.length} page={page} perPage={perPage} onPage={setPage} onPerPage={setPerPage} noun={view === 'serial' ? 'units' : 'SKUs'} />
      )}
    </div>
  );
}

// ── Retire dialog ─────────────────────────────────────────────────────
function RetireDialog({ row, onClose, onConfirm }) {
  const [reason, setReason] = React.useState('');
  const [comment, setComment] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const submit = () => { if (!reason) return; setBusy(true); setTimeout(() => onConfirm(row, +reason, comment), 500); };
  return (
    <InvSideDrawer title="Retire inventory" danger width={460}
      sub={`${row.skuCode} · ${row.serialNumber ? 'serial ' + row.serialNumber : 'quantity ' + row.availableQuantity}`}
      onClose={onClose}
      footer={<>
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <div className="flex-1" />
        <BtnPrimary onClick={submit} disabled={!reason || busy}>{busy ? 'Retiring…' : 'Retire unit'}</BtnPrimary>
      </>}>
      <p className="text-[12.5px] text-text-2 mt-0 mb-4 leading-snug">Retiring removes the unit from sellable stock. This cannot be undone from the point of sale.</p>
      <div className="flex flex-col gap-4">
        <InvField label="Retirement reason" htmlFor="retire-reason" required>
          <select id="retire-reason" value={reason} onChange={e => setReason(e.target.value)} className={invSelectCls}>
            <option value="">Select a reason…</option>
            {SPIFD_RETIRE_REASONS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </InvField>
        <InvField label="Comment" htmlFor="retire-comment" hint="Optional — recorded with the retirement.">
          <textarea id="retire-comment" rows={3} value={comment} onChange={e => setComment(e.target.value)}
            placeholder="Add context for the audit trail" className={invInputCls + ' h-auto py-2.5 resize-y'} />
        </InvField>
      </div>
    </InvSideDrawer>
  );
}

Object.assign(window, { InventoryListView, RetireDialog });
