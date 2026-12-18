// Inventory module — My Inventory · Receive · SKUs (Tailwind)

const InvCtx = React.createContext(null);

function Inventory({ tr, onCancel }) {
  const [tab, setTab] = React.useState('stock'); // stock | receive | skus
  const [editing, setEditing] = React.useState(null); // sku obj or {} for new
  const [adjusting, setAdjusting] = React.useState(null);
  const [receiving, setReceiving] = React.useState(null);

  // Shared store — same SKUs/units/moves the activation flow reads & decrements.
  const { skus, moves, upsertSku, adjustQty, receive } = useInventory();

  const ctx = { skus, moves, upsertSku, adjustQty, receive, setEditing, setAdjusting, setReceiving, tr };

  return (
    <InvCtx.Provider value={ctx}>
      <FlowHead onBack={onCancel} title={tr.invTitle} sub={tr.invDesc} />

      <div className="flex items-center gap-2 mb-5">
        <Seg
          options={[
            { value: 'stock',   label: tr.invTabStock },
            { value: 'receive', label: tr.invTabReceive },
            { value: 'skus',    label: tr.invTabSkus },
          ]}
          value={tab}
          onChange={setTab}
        />
        <div className="flex-1" />
        {tab === 'skus' && (
          <BtnPrimary onClick={() => setEditing({})} className="!h-10 !px-4">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.plus}</span>{tr.invAddSku}
          </BtnPrimary>
        )}
        {tab === 'stock' && (
          <BtnPrimary onClick={() => setReceiving({})} className="!h-10 !px-4">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.truck}</span>{tr.invReceive}
          </BtnPrimary>
        )}
      </div>

      {tab === 'stock'   && <MyInventory />}
      {tab === 'receive' && <ReceiveTab />}
      {tab === 'skus'    && <SkuTab />}

      {editing    && <SkuEditor sku={editing} onClose={() => setEditing(null)} />}
      {adjusting  && <AdjustModal sku={adjusting} onClose={() => setAdjusting(null)} />}
      {receiving  && <ReceiveModal initialSku={receiving.id ? receiving : null} onClose={() => setReceiving(null)} />}
    </InvCtx.Provider>
  );
}

// ─── My Inventory ──────────────────────────────────────────

function MyInventory() {
  const { skus, moves, tr, setAdjusting, setReceiving } = React.useContext(InvCtx);
  const [q, setQ] = React.useState('');
  const [cat, setCat] = React.useState('all');
  const [view, setView] = React.useState('all'); // all | low | serialized

  const fmt = (n) => '$' + (n || 0).toFixed(2);

  const filtered = skus.filter(s => {
    if (s.status !== 'active') return false;
    if (cat !== 'all' && s.cat !== cat) return false;
    if (view === 'low' && s.onHand > 5) return false;
    if (view === 'serialized' && !s.serialized) return false;
    if (q) {
      const ql = q.toLowerCase();
      if (!s.id.toLowerCase().includes(ql) && !s.name.toLowerCase().includes(ql) && !(s.upc || '').includes(q)) return false;
    }
    return true;
  });

  const kpiActive = skus.filter(s => s.status === 'active').length;
  const kpiOnHand = skus.reduce((sum, s) => sum + (s.onHand || 0), 0);
  const kpiValue  = skus.reduce((sum, s) => sum + (s.cost || 0) * (s.onHand || 0), 0);
  const kpiLow    = skus.filter(s => s.status === 'active' && s.onHand > 0 && s.onHand <= 5).length;
  const kpiSer    = skus.filter(s => s.status === 'active' && s.serialized).length;

  return (
    <>
      <div className="grid grid-cols-5 gap-3 mb-5">
        <Kpi label={tr.invKpiSkus}     value={kpiActive} icon={Icon.barcode} tone="text-1" />
        <Kpi label={tr.invKpiOnHand}   value={kpiOnHand.toLocaleString()} icon={Icon.box} tone="text-1" />
        <Kpi label={tr.invKpiValue}    value={fmt(kpiValue)} icon={Icon.trend} tone="qp-sage" />
        <Kpi label={tr.invKpiLow}      value={kpiLow}    icon={Icon.warning} tone="qp-red" highlight={kpiLow > 0} />
        <Kpi label={tr.invKpiSerialized} value={kpiSer}  icon={Icon.sim} tone="text-1" />
      </div>

      <FlowCard padding={false}>
          <div className="px-4 py-3 border-b border-border-soft flex items-center gap-3">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
              <input
                value={q} onChange={e => setQ(e.target.value)}
                placeholder={tr.invSearchPh}
                className="w-full h-10 pl-9 pr-3 bg-surface-2 border border-border-soft rounded-lg text-[13px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors"
              />
            </div>
            <select value={cat} onChange={e => setCat(e.target.value)}
              className="h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red transition-colors">
              <option value="all">{tr.invFilterAll}</option>
              {INVENTORY_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <Seg
              options={[
                { value: 'all',        label: 'All' },
                { value: 'low',        label: tr.invStockLow },
                { value: 'serialized', label: tr.invSerialized },
              ]}
              value={view} onChange={setView}
            />
          </div>

          <div className="max-h-[440px] overflow-y-auto scroll-thin">
            <table className="w-full text-[12px]">
              <thead className="sticky top-0 bg-surface z-10">
                <tr className="text-text-3 text-[10px] uppercase tracking-wider font-bold">
                  <th className="text-left px-4 py-2.5">{tr.invColName}</th>
                  <th className="text-left px-3 py-2.5">{tr.invColCat}</th>
                  <th className="text-right px-3 py-2.5">{tr.invColCost}</th>
                  <th className="text-right px-3 py-2.5">{tr.invColQty}</th>
                  <th className="text-right px-3 py-2.5">{tr.invColValue}</th>
                  <th className="text-right px-4 py-2.5">{tr.invColAction}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => {
                  const c = INVENTORY_CATEGORIES.find(x => x.id === s.cat);
                  const stockLevel = s.onHand === 0 ? 'out' : s.onHand <= 5 ? 'low' : 'ok';
                  return (
                    <tr key={s.id} className="border-t border-border-soft hover:bg-surface-2 transition-colors">
                      <td className="px-4 py-2.5">
                        <div className="font-mono text-[11px] text-text-3 mb-0.5">{s.id}</div>
                        <div className="text-[13px] font-semibold text-text-1 flex items-center gap-2">
                          <span className="truncate max-w-[280px]">{s.name}</span>
                          {s.serialized && <span className="text-[9px] font-bold uppercase tracking-wider text-qp-sage bg-qp-sage/10 px-1.5 py-0.5 rounded whitespace-nowrap">SN</span>}
                          {s.color && s.color !== '—' && <span className="text-[10px] text-text-3">· {s.color}</span>}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ color: c?.color, background: (c?.color || '#000') + '14' }}>{c?.label}</span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-2 whitespace-nowrap">${(s.cost || 0).toFixed(2)}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <span className={
                          'inline-flex items-center gap-1.5 font-mono tabular-nums font-bold ' +
                          (stockLevel === 'out' ? 'text-qp-red' : stockLevel === 'low' ? 'text-qp-yellow' : 'text-text-1')
                        }>
                          {stockLevel !== 'ok' && <span className={'w-1.5 h-1.5 rounded-full ' + (stockLevel === 'out' ? 'bg-qp-red' : 'bg-qp-yellow')} />}
                          {s.onHand}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-2 whitespace-nowrap">${((s.cost || 0) * (s.onHand || 0)).toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <RowBtn onClick={() => setAdjusting(s)} title={tr.invAdjust}>{Icon.edit}</RowBtn>
                          <RowBtn onClick={() => setReceiving(s)} title={tr.invReceive}>{Icon.truck}</RowBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-12 text-text-3 text-[13px]">No matching SKUs</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </FlowCard>
    </>
  );
}

function Kpi({ label, value, icon, tone = 'text-1', highlight }) {
  return (
    <div className={'bg-surface border rounded-2xl p-4 ' + (highlight ? 'border-qp-red shadow-qp-sm' : 'border-border-soft')}>
      <div className="flex items-center justify-between mb-3">
        <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">{label}</div>
        <span className={'w-4 h-4 inline-flex text-' + tone}>{icon}</span>
      </div>
      <div className={'text-[24px] font-extrabold tracking-tight-3 font-mono tabular-nums text-' + tone}>{value}</div>
    </div>
  );
}

function RowBtn({ children, onClick, title }) {
  return (
    <button onClick={onClick} title={title}
      className="w-11 h-11 grid place-items-center rounded-lg text-text-2 hover:bg-surface hover:text-qp-red transition-colors border border-border-soft hover:border-qp-red active:translate-y-px">
      <span className="w-[18px] h-[18px] inline-flex">{children}</span>
    </button>
  );
}

// ─── Receive tab ───────────────────────────────────────────

function ReceiveTab() {
  const { tr, setReceiving, skus, moves } = React.useContext(InvCtx);
  const recentReceives = moves.filter(m => m.kind === 'receive');
  const totalUnitsRecv = recentReceives.reduce((s, m) => s + m.delta, 0);
  return (
    <div className="grid grid-cols-[1fr_420px] gap-5">
      <FlowCard>
        <div className="text-center py-10">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-qp-sage/10 text-qp-sage grid place-items-center">
            <span className="w-7 h-7 inline-flex">{Icon.truck}</span>
          </div>
          <h3 className="text-[18px] font-bold text-text-1 m-0">{tr.invReceive}</h3>
          <p className="text-[13px] text-text-2 mt-2 mb-5 max-w-md mx-auto">Log a shipment from a supplier. Pick a SKU, enter quantity & unit cost, then capture serials for serialized items.</p>
          <BtnPrimary onClick={() => setReceiving({})} className="mx-auto">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.plus}</span>Start receiving
          </BtnPrimary>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-2 pt-5 border-t border-border-soft">
          <Kpi label="Shipments (30d)" value={recentReceives.length} icon={Icon.truck} tone="text-1" />
          <Kpi label="Units received" value={totalUnitsRecv.toLocaleString()} icon={Icon.box} tone="qp-sage" />
          <Kpi label="Last receive" value={recentReceives[0]?.ts.slice(5,10) || '—'} icon={Icon.history} tone="text-1" />
        </div>
      </FlowCard>

      <FlowCard padding={false}>
        <div className="px-5 py-3.5 border-b border-border-soft flex items-center gap-2">
          <span className="w-4 h-4 inline-flex text-text-2">{Icon.history}</span>
          <span className="text-[13px] font-bold text-text-1">Recent activity</span>
          <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-text-3 font-mono tabular-nums">{moves.length}</span>
        </div>
        <div className="max-h-[520px] overflow-y-auto scroll-thin">
          {moves.map(m => {
            const sku = skus.find(s => s.id === m.sku);
            const sign = m.delta > 0 ? '+' : '';
            const tone = m.kind === 'receive' ? 'text-qp-sage' : m.kind === 'sale' ? 'text-text-2' : 'text-qp-yellow';
            return (
              <div key={m.id} className="px-5 py-3 border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono text-[10px] text-text-3 truncate">{m.sku}</div>
                  <div className={'font-mono tabular-nums font-bold text-[13px] ' + tone}>{sign}{m.delta}</div>
                </div>
                <div className="text-[12px] text-text-1 mt-0.5 truncate">{sku?.name || '—'}</div>
                <div className="flex items-center gap-2 text-[10px] text-text-3 mt-1">
                  <span className="uppercase font-bold tracking-wider">{m.kind}</span>
                  <span>·</span>
                  <span className="font-mono">{m.ref}</span>
                  <span>·</span>
                  <span>{m.ts}</span>
                </div>
              </div>
            );
          })}
        </div>
      </FlowCard>
    </div>
  );
}

// ─── SKUs tab ──────────────────────────────────────────────

function SkuTab() {
  const { skus, tr, setEditing } = React.useContext(InvCtx);
  const [q, setQ] = React.useState('');
  const [cat, setCat] = React.useState('all');
  const [status, setStatus] = React.useState('active');

  const filtered = skus.filter(s => {
    if (status !== 'all' && s.status !== status) return false;
    if (cat !== 'all' && s.cat !== cat) return false;
    if (q) {
      const ql = q.toLowerCase();
      if (!s.id.toLowerCase().includes(ql) && !s.name.toLowerCase().includes(ql) && !(s.upc || '').includes(q)) return false;
    }
    return true;
  });

  return (
    <FlowCard padding={false}>
      <div className="px-4 py-3 border-b border-border-soft flex items-center gap-3">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
          <input
            value={q} onChange={e => setQ(e.target.value)}
            placeholder={tr.invSearchPh}
            className="w-full h-10 pl-9 pr-3 bg-surface-2 border border-border-soft rounded-lg text-[13px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors"
          />
        </div>
        <select value={cat} onChange={e => setCat(e.target.value)}
          className="h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red transition-colors">
          <option value="all">{tr.invFilterAll}</option>
          {INVENTORY_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <Seg
          options={[
            { value: 'active',   label: tr.invFilterActive },
            { value: 'inactive', label: tr.invFilterInactive },
            { value: 'all',      label: 'All' },
          ]}
          value={status} onChange={setStatus}
        />
      </div>

      <div className="max-h-[520px] overflow-y-auto scroll-thin">
        <table className="w-full text-[12px]">
          <thead className="sticky top-0 bg-surface z-10">
            <tr className="text-text-3 text-[10px] uppercase tracking-wider font-bold">
              <th className="text-left px-4 py-2.5">{tr.invColCode}</th>
              <th className="text-left px-3 py-2.5">{tr.invColName}</th>
              <th className="text-left px-3 py-2.5">{tr.invColCat}</th>
              <th className="text-right px-3 py-2.5">{tr.invColCost}</th>
              <th className="text-right px-3 py-2.5">{tr.invColMinPrice}</th>
              <th className="text-left px-3 py-2.5">{tr.invColUpc}</th>
              <th className="text-left px-3 py-2.5">Flags</th>
              <th className="text-right px-3 py-2.5">{tr.invColQty}</th>
              <th className="text-right px-4 py-2.5">{tr.invColAction}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => {
              const c = INVENTORY_CATEGORIES.find(x => x.id === s.cat);
              return (
                <tr key={s.id} className="border-t border-border-soft hover:bg-surface-2 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-[11px] text-text-1 whitespace-nowrap">{s.id}</td>
                  <td className="px-3 py-2.5">
                    <div className="text-[13px] font-semibold text-text-1 truncate max-w-[260px]">{s.name}</div>
                    {s.color && s.color !== '—' && <div className="text-[10px] text-text-3 mt-0.5">{s.color}{s.carrier ? ' · ' + s.carrier : ''}</div>}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ color: c?.color, background: (c?.color || '#000') + '14' }}>{c?.label}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-2 whitespace-nowrap">${(s.cost || 0).toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-2 whitespace-nowrap">${(s.minPrice || 0).toFixed(2)}</td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-text-3 whitespace-nowrap">{s.upc || '—'}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {s.serialized && <Flag color="qp-sage">SN</Flag>}
                      {s.discount  && <Flag color="qp-yellow">DISC</Flag>}
                      {s.nonRev    && <Flag color="text-3">NR</Flag>}
                      {s.status === 'inactive' && <Flag color="qp-red">OFF</Flag>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold whitespace-nowrap text-text-1">{s.onHand}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <RowBtn onClick={() => setEditing(s)} title="Edit">{Icon.edit}</RowBtn>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={9} className="text-center py-12 text-text-3 text-[13px]">No matching SKUs</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-3 border-t border-border-soft flex items-center justify-between text-[11px] text-text-3">
        <span>Showing {filtered.length} of {skus.length} SKUs</span>
        <div className="flex items-center gap-3">
          <span>Items per page:</span>
          <select className="bg-surface-2 border border-border-soft rounded-lg px-2 py-1 text-[11px]"><option>25</option><option>50</option><option>100</option></select>
        </div>
      </div>
    </FlowCard>
  );
}

function Flag({ children, color }) {
  return (
    <span className={'text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded whitespace-nowrap bg-' + color + '/10 text-' + color}>{children}</span>
  );
}

// ─── SKU Editor (Add / Edit) ──────────────────────────────

function SkuEditor({ sku, onClose }) {
  const { upsertSku, tr } = React.useContext(InvCtx);
  const isNew = !sku.id;
  const [f, setF] = React.useState({
    id: sku.id || '', name: sku.name || '', cat: sku.cat || 'phones',
    cost: sku.cost ?? '', minPrice: sku.minPrice ?? '', upc: sku.upc || '',
    carrier: sku.carrier || '', color: sku.color || '',
    serialized: !!sku.serialized, discount: !!sku.discount, nonRev: !!sku.nonRev,
    status: sku.status || 'active', onHand: sku.onHand ?? 0,
  });
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const save = () => {
    if (!f.id || !f.name) return;
    upsertSku({ ...f, cost: parseFloat(f.cost) || 0, minPrice: parseFloat(f.minPrice) || 0, onHand: parseInt(f.onHand) || 0 });
    onClose();
  };

  return (
    <Modal onClose={onClose} title={isNew ? tr.invNewSku : tr.invEditSku} wide>
      <div className="grid grid-cols-2 gap-4">
        <Field label={tr.invColCode} required>
          <FieldInput mono value={f.id} onChange={e => set('id', e.target.value.toUpperCase())} placeholder="IPH16-128-BLK" disabled={!isNew} />
        </Field>
        <Field label={tr.invColCat}>
          <select value={f.cat} onChange={e => set('cat', e.target.value)}
            className="w-full h-[46px] px-3 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors">
            {INVENTORY_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Field>
        <Field label={tr.invColName} span={2} required>
          <FieldInput value={f.name} onChange={e => set('name', e.target.value)} placeholder="iPhone 16 128GB" />
        </Field>
        <Field label={tr.invColCost}>
          <FieldInput mono value={f.cost} onChange={e => set('cost', e.target.value.replace(/[^0-9.]/g,''))} placeholder="0.00" />
        </Field>
        <Field label={tr.invColMinPrice}>
          <FieldInput mono value={f.minPrice} onChange={e => set('minPrice', e.target.value.replace(/[^0-9.]/g,''))} placeholder="0.00" />
        </Field>
        <Field label={tr.invColUpc}>
          <FieldWithScan mono value={f.upc} onChange={e => set('upc', e.target.value.replace(/[^0-9]/g,''))} placeholder="Scan or enter UPC" />
        </Field>
        <Field label={tr.invColCarrier}>
          <select value={f.carrier} onChange={e => set('carrier', e.target.value)}
            className="w-full h-[46px] px-3 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors">
            <option value="">— None —</option>
            {CARRIERS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label={tr.invColColor}>
          <FieldInput value={f.color} onChange={e => set('color', e.target.value)} placeholder="Black" />
        </Field>
        <Field label={tr.invColQty}>
          <FieldInput mono value={f.onHand} onChange={e => set('onHand', e.target.value.replace(/[^0-9]/g,''))} placeholder="0" disabled={!isNew} />
          {!isNew && <div className="text-[10px] text-text-3 mt-1">Use Adjust or Receive to change quantity</div>}
        </Field>

        <div className="col-span-2 grid grid-cols-2 gap-3 mt-1">
          <CheckRow checked={f.serialized} onChange={v => set('serialized', v)} label={tr.invSerialized} sub="Track each unit by IMEI/serial" />
          <CheckRow checked={f.discount}   onChange={v => set('discount', v)}   label={tr.invDiscount}   sub="Discounts allowed at checkout" />
          <CheckRow checked={f.nonRev}     onChange={v => set('nonRev', v)}     label={tr.invNonRev}     sub="Non-revenue (promo, free)" />
          <CheckRow checked={f.status === 'active'} onChange={v => set('status', v ? 'active' : 'inactive')} label={tr.invStatusActive} sub={f.status === 'active' ? 'Visible to cashiers' : 'Hidden from cashiers'} />
        </div>
      </div>

      <div className="flex items-center gap-2 mt-6 pt-5 border-t border-border-soft">
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <div className="flex-1" />
        <BtnPrimary onClick={save} disabled={!f.id || !f.name}>{tr.invSaveSku}</BtnPrimary>
      </div>
    </Modal>
  );
}

function Field({ label, children, span = 1, required }) {
  return (
    <div className={span === 2 ? 'col-span-2' : ''}>
      <FieldLabel>{label}{required && <span className="text-qp-red ml-0.5">*</span>}</FieldLabel>
      {children}
    </div>
  );
}

function CheckRow({ checked, onChange, label, sub }) {
  return (
    <label className="flex items-start gap-3 p-3 bg-surface border border-border-soft rounded-xl cursor-pointer hover:border-border-strong transition-colors">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 rounded border-border-strong text-qp-red focus:ring-[rgba(185,35,29,0.18)]" />
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-text-1">{label}</div>
        <div className="text-[11px] text-text-2 mt-0.5">{sub}</div>
      </div>
    </label>
  );
}

// ─── Adjust modal ─────────────────────────────────────────

function AdjustModal({ sku, onClose }) {
  const { adjustQty, tr } = React.useContext(InvCtx);
  const [delta, setDelta] = React.useState('1');
  const [sign, setSign] = React.useState('+');
  const [reason, setReason] = React.useState('count');

  const reasons = [
    { v: 'count',     l: 'Cycle count' },
    { v: 'damaged',   l: 'Damaged / defective' },
    { v: 'lost',      l: 'Lost / stolen' },
    { v: 'returned',  l: 'Returned to supplier' },
    { v: 'manual',    l: 'Manual correction' },
  ];

  const save = () => {
    const n = parseInt(delta) || 0;
    if (n <= 0) return;
    adjustQty(sku.id, sign === '+' ? +n : -n, reason);
    onClose();
  };

  return (
    <Modal onClose={onClose} title={tr.invAdjustQty} sub={sku.name}>
      <div className="bg-surface-2 border border-border-soft rounded-xl p-4 mb-4 flex items-center justify-between">
        <div>
          <div className="font-mono text-[11px] text-text-3">{sku.id}</div>
          <div className="text-[14px] font-semibold text-text-1 mt-0.5">{sku.name}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">Current</div>
          <div className="text-[24px] font-extrabold font-mono tabular-nums text-text-1">{sku.onHand}</div>
        </div>
      </div>

      <FieldLabel>Direction</FieldLabel>
      <Seg
        fullWidth
        options={[
          { value: '+', label: '+ Add to stock' },
          { value: '-', label: '− Remove from stock' },
        ]}
        value={sign} onChange={setSign}
      />

      <div className="mt-4">
        <FieldLabel>Quantity</FieldLabel>
        <FieldInput mono value={delta} onChange={e => setDelta(e.target.value.replace(/[^0-9]/g,''))} placeholder="1" />
      </div>

      <div className="mt-4">
        <FieldLabel>{tr.invAdjustReason}</FieldLabel>
        <select value={reason} onChange={e => setReason(e.target.value)}
          className="w-full h-[46px] px-3 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors">
          {reasons.map(r => <option key={r.v} value={r.v}>{r.l}</option>)}
        </select>
      </div>

      <div className="mt-4 px-4 py-3 rounded-xl bg-qp-yellow/10 border border-qp-yellow/30 flex items-center justify-between">
        <span className="text-[12px] font-semibold text-text-1">After adjustment</span>
        <span className="text-[20px] font-extrabold font-mono tabular-nums text-text-1">
          {Math.max(0, sku.onHand + (sign === '+' ? +(parseInt(delta)||0) : -(parseInt(delta)||0)))}
        </span>
      </div>

      <div className="flex items-center gap-2 mt-6 pt-5 border-t border-border-soft">
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <div className="flex-1" />
        <BtnPrimary onClick={save} disabled={!parseInt(delta)}>{tr.invConfirmAdjust}</BtnPrimary>
      </div>
    </Modal>
  );
}

// ─── Receive modal ────────────────────────────────────────

function ReceiveModal({ initialSku, onClose }) {
  const { skus, receive, tr } = React.useContext(InvCtx);
  const [skuId, setSkuId] = React.useState(initialSku?.id || '');
  const [qty, setQty] = React.useState('');
  const [unitCost, setUnitCost] = React.useState(initialSku?.cost ? String(initialSku.cost) : '');
  const [poRef, setPoRef] = React.useState('PO-' + (7820 + Math.floor(Math.random() * 30)));
  const [supplier, setSupplier] = React.useState('Brightstar Distribution');
  const [serials, setSerials] = React.useState('');

  const sku = skus.find(s => s.id === skuId);
  const qtyN = parseInt(qty) || 0;
  const serialsList = serials.split('\n').map(x => x.trim()).filter(Boolean);
  const needSerials = sku?.serialized;
  const canSave = sku && qtyN > 0 && (!needSerials || serialsList.length === qtyN);

  const save = () => {
    if (!canSave) return;
    receive(sku.id, qtyN, poRef, supplier, parseFloat(unitCost) || 0, needSerials ? serialsList : null);
    onClose();
  };

  return (
    <Modal onClose={onClose} title={tr.invReceive} sub={poRef} wide>
      <div className="grid grid-cols-2 gap-4">
        <Field label={tr.invShipmentRef}>
          <FieldInput mono value={poRef} onChange={e => setPoRef(e.target.value)} placeholder="PO-7821" />
        </Field>
        <Field label={tr.invSupplier}>
          <FieldInput value={supplier} onChange={e => setSupplier(e.target.value)} placeholder="Brightstar Distribution" />
        </Field>
        <Field label={tr.invColCode} span={2}>
          <select value={skuId} onChange={e => { setSkuId(e.target.value); const s = skus.find(x => x.id === e.target.value); if (s) setUnitCost(String(s.cost)); }}
            className="w-full h-[46px] px-3 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors">
            <option value="">— Select SKU —</option>
            {skus.filter(s => s.status === 'active').map(s => <option key={s.id} value={s.id}>{s.id} — {s.name}</option>)}
          </select>
        </Field>
        <Field label={tr.invQtyReceived}>
          <FieldInput mono value={qty} onChange={e => setQty(e.target.value.replace(/[^0-9]/g,''))} placeholder="10" />
        </Field>
        <Field label={tr.invUnitCost}>
          <FieldInput mono value={unitCost} onChange={e => setUnitCost(e.target.value.replace(/[^0-9.]/g,''))} placeholder="0.00" />
        </Field>
      </div>

      {sku && needSerials && (
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel className="!mb-0">
              {sku.cat === 'sim' ? tr.invIccid : sku.cat === 'phones' || sku.cat === 'devices' ? tr.invImei : tr.invSerial}s
            </FieldLabel>
            <div className="text-[11px] font-semibold text-text-3 font-mono tabular-nums">
              {serialsList.length} / {qtyN || 0}
            </div>
          </div>
          <textarea
            value={serials} onChange={e => setSerials(e.target.value)}
            placeholder={tr.invEmptySerials}
            rows={Math.min(8, Math.max(4, qtyN))}
            className="w-full px-3 py-3 bg-surface border border-border-soft rounded-lg text-[12px] font-mono text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors resize-y"
          />
          <FieldHint>{qtyN > 0 && serialsList.length !== qtyN ? `Capture ${qtyN} serial${qtyN === 1 ? '' : 's'} to match the quantity.` : 'Use a barcode scanner — each scan adds a new line.'}</FieldHint>
        </div>
      )}

      {sku && (
        <div className="mt-5 px-4 py-3 rounded-xl bg-qp-sage/10 border border-qp-sage/30 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-qp-sage">Total cost</div>
            <div className="text-[10px] text-text-3 mt-0.5">{qtyN} × ${(parseFloat(unitCost) || 0).toFixed(2)}</div>
          </div>
          <div className="text-[24px] font-extrabold font-mono tabular-nums text-qp-sage">
            ${(qtyN * (parseFloat(unitCost) || 0)).toFixed(2)}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mt-6 pt-5 border-t border-border-soft">
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <div className="flex-1" />
        <BtnPrimary onClick={save} disabled={!canSave}>{tr.invConfirmReceive}</BtnPrimary>
      </div>
    </Modal>
  );
}

// ─── Modal shell ──────────────────────────────────────────

function Modal({ children, onClose, title, sub, wide }) {
  return (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className={'absolute z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-border-soft rounded-2xl shadow-qp-lg flex flex-col anim-in ' + (wide ? 'w-[720px]' : 'w-[480px]') + ' max-h-[88vh]'}>
        <div className="flex items-center justify-between px-6 h-14 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 truncate">{title}</h3>
            {sub && <div className="text-[11px] text-text-3 mt-0.5 truncate">{sub}</div>}
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">
          {children}
        </div>
      </div>
    </>
  );
}

Object.assign(window, { Inventory });
