// Ultra Mobile Quick Pay — sub-blocks: Subscriber Details, Payment History modal, Flows (tweaks) panel.

function uqFmtPhone(n) {
  const p = (n || '').padEnd(10, '•');
  return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`;
}
const uqMoney = (v) => '$' + (Number(v) || 0).toFixed(2);

// R1 — reuses the matched-account card (sage tint + LineCol grid) inside a collapsible panel.
function UQSubscriberDetails({ lookup, T }) {
  const c = lookup.customer;
  const notices = lookup.notices || [];
  const [expanded, setExpanded] = React.useState(false);
  const collapsible = notices.length >= 3;
  const shown = collapsible && !expanded ? notices.slice(0, 3) : notices;
  const fields = [
    { k: 'phoneNumber', label: T('phoneNumber'), v: uqFmtPhone(c.phoneNumber), mono: true, show: true },
    { k: 'plan', label: T('planName'), v: c.currentPlanName, show: c.currentPlanName != null },
    { k: 'state', label: T('subStatus'), v: c.userState, show: c.userState != null },
    { k: 'ren', label: T('renewal'), v: c.subscriptionPlanPaidStatus, show: c.subscriptionPlanPaidStatus != null },
  ].filter(f => f.show);
  return (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }} aria-labelledby="uq-sub-title" role="region">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-6 gap-y-4 m-0">
        {fields.map(f => (
          <div key={f.k} className="min-w-0">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{f.label}</dt>
            <dd className={'m-0 text-[13px] font-semibold text-text-1 break-words ' + (f.mono ? 'font-mono tabular-nums' : '')}>{f.v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 pt-4 border-t border-qp-sage/20">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{T('notices')}</div>
        {notices.length === 0 ? (
          <div className="text-[12.5px] text-text-2">{T('noNotices')}</div>
        ) : (
          <ul className="m-0 pl-4 list-disc space-y-1 text-[12.5px] text-text-1 marker:text-text-3">
            {shown.map((n, i) => <li key={i}>{collapsible && !expanded && i === 2 ? <span className="block truncate" title={n}>{n}</span> : n}</li>)}
          </ul>
        )}
        {collapsible && (
          <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}
            className="mt-3 h-8 px-3 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors inline-flex items-center focus-visible:ring-2 focus-visible:ring-qp-red">
            {expanded ? T('showLess') : T('showMore')}
          </button>
        )}
      </div>
    </div>
  );
}

// Product card — same shell as ATT/Cricket PlanCardDetailed (header band with name + price,
// feature rows, stat footer). Content limited to eligibleProducts fields.
function UQProductCard({ p, T, selected, disabled, onSelect }) {
  const feat = (txt) => (
    <div className="flex items-center gap-2">
      <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}><span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span></span>
      <span className="text-[12px] text-text-2 leading-snug">{txt}</span>
    </div>
  );
  const stat = (label, value) => (
    <div className="min-w-0">
      <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-text-3">{label}</div>
      <div className="text-[12.5px] font-bold text-text-1 font-mono tabular-nums mt-0.5">{value}</div>
    </div>
  );
  const whole = (v) => Number.isInteger(v) ? String(v) : v.toFixed(2);
  return (
    <button type="button" role="radio" aria-checked={selected} aria-disabled={disabled || undefined} onClick={onSelect}
      className={'relative text-left rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col focus-visible:ring-2 focus-visible:ring-qp-red ' + (disabled ? 'cursor-not-allowed ' : 'cursor-pointer ') +
        (selected ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm' + (disabled ? ' opacity-60' : ''))}>
      <div className={'w-full flex items-start justify-between gap-2 px-4 py-3 border-b ' + (selected ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
        <span className="text-[14px] font-bold tracking-tight-2 text-text-1 min-w-0 break-words leading-snug" style={{ textWrap: 'pretty' }}>{p.name}</span>
        <span className="flex items-baseline gap-0.5 flex-shrink-0 whitespace-nowrap">
          <span className="text-[11px] font-bold text-text-2">$</span>
          <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none">{p.isFixedAmount ? whole(p.maxValue) : whole(p.minValue) + '–' + whole(p.maxValue)}</span>
        </span>
      </div>
      <div className="w-full p-4 flex-1 flex flex-col">
        <div className="flex flex-col gap-2 mb-3">
          {feat(p.isFixedAmount ? T('fixedAmount') : T('rangeAmt'))}
          {p.isFeeVariable && feat(T('variableFee'))}
        </div>
        <div className="mt-auto pt-3 border-t border-border-soft grid grid-cols-3 gap-2">
          {stat(T('min'), uqMoney(p.minValue))}
          {stat(T('max'), uqMoney(p.maxValue))}
          {stat(T('fee'), p.isFeeVariable ? '—' : uqMoney(p.fee))}
        </div>
      </div>
    </button>
  );
}

// R3 — Payment History. New pattern note: POS has no centered data-table modal; built from the
// existing centered dialog shell (Cricket "Add another line?") + the uppercase table header pattern.
function UQHistoryModal({ rows, T, onClose, onPrint, receiptPreview, onClosePreview }) {
  const ref = React.useRef(null);
  const [sort, setSort] = React.useState({ key: 'date', dir: 'desc' });
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  const onSort = (key) => setSort(s => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
  const num = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
  const acc = { date: r => Date.parse(r.traxDateString) || 0, brand: r => r.brandName, product: r => r.productName, total: r => num(r.total), conf: r => String(r.transactionId) };
  const sorted = React.useMemo(() => {
    const a = acc[sort.key]; const out = rows.slice().sort((x, y) => { const p = a(x), q = a(y); return typeof p === 'number' ? p - q : String(p ?? '').localeCompare(String(q ?? ''), 'en', { numeric: true }); });
    return sort.dir === 'desc' ? out.reverse() : out;
  }, [rows, sort]);
  const pageRows = sorted.slice((page - 1) * perPage, page * perPage);
  const printBtn = (r) => (
    <button type="button" onClick={() => onPrint(r)} aria-label={T('printFor').replace('{id}', r.transactionId)} title={T('printFor').replace('{id}', r.transactionId)}
      className="w-9 h-9 inline-grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
      <span className="w-4 h-4 inline-flex">{Icon.print}</span>
    </button>
  );
  React.useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = el.querySelector('[data-autofocus]'); f && f.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const nodes = [...el.querySelectorAll('button:not([disabled]),select,[tabindex="0"]')];
      if (!nodes.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    };
    el.addEventListener('keydown', onKey);
    return () => el.removeEventListener('keydown', onKey);
  }, []);
  const stage = document.getElementById('stage');
  if (!stage) return null;
  return ReactDOM.createPortal(
    <div className="absolute inset-0 z-[80] grid place-items-center anim-in">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="uq-hist-title"
        className="relative w-[1040px] max-w-[96%] max-h-[86%] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
        <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft flex-shrink-0">
          <span className="w-8 h-8 rounded-lg grid place-items-center text-text-1 flex-shrink-0 bg-surface-2 border border-border-soft"><span className="w-[18px] h-[18px] inline-flex">{Icon.history}</span></span>
          <h3 id="uq-hist-title" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{T('paymentHistory')}</h3>
          <button data-autofocus onClick={onClose} aria-label={T('close')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors -mr-1.5 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-auto scroll-thin">
          {rows.length === 0 ? (
            <div className="px-6 py-12 text-center text-[13px] text-text-2">{T('noData')}</div>
          ) : (<>
            <div className="hidden md:block overflow-x-auto scroll-thin">
              <table className="w-full text-[12.5px]">
                <caption className="sr-only">{T('paymentHistory')}</caption>
                <thead className="bg-surface">
                  <tr className="border-b border-border-soft">
                    <UQSortTh label={T('colDate')} sortKey="date" sort={sort} onSort={onSort} className="pl-6" />
                    <UQSortTh label={T('colBrand')} sortKey="brand" sort={sort} onSort={onSort} />
                    <UQSortTh label={T('colProduct')} sortKey="product" sort={sort} onSort={onSort} />
                    <UQSortTh label={T('colTotal')} sortKey="total" sort={sort} onSort={onSort} align="right" />
                    <UQSortTh label={T('colConf')} sortKey="conf" sort={sort} onSort={onSort} />
                    <th scope="col" className="px-6 py-2.5 text-right font-bold text-[10px] uppercase tracking-wider text-text-3">{T('colAction')}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(r => (
                    <tr key={r.traxProductActionId} className="border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors">
                      <td className="pl-6 pr-3 py-3 font-mono tabular-nums text-text-1 whitespace-nowrap">{r.traxDateString}</td>
                      <td className="px-3 py-3 text-text-1 whitespace-nowrap">{r.brandName}</td>
                      <td className="px-3 py-3 text-text-1">{r.productName}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-text-1 whitespace-nowrap">{r.total}</td>
                      <td className="px-3 py-3 font-mono tabular-nums text-text-1 whitespace-nowrap">{r.transactionId}</td>
                      <td className="px-6 py-2 text-right">{printBtn(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden" role="list" aria-label={T('paymentHistory')}>
              {pageRows.map(r => (
                <div key={r.traxProductActionId} role="listitem" className="px-4 py-3.5 border-b border-border-soft last:border-b-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-text-1">{r.productName}</div>
                    <div className="text-[11.5px] text-text-2 mt-0.5">{r.brandName} · <span className="font-mono tabular-nums">{r.traxDateString}</span></div>
                    <div className="text-[11.5px] text-text-3 mt-0.5 font-mono tabular-nums">{T('colConf')}: {r.transactionId}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="font-mono tabular-nums text-[13px] font-semibold text-text-1">{r.total}</span>
                    {printBtn(r)}
                  </div>
                </div>
              ))}
            </div>
            <UQPager total={rows.length} page={page} perPage={perPage} onPage={setPage} onPerPage={setPerPage} />
          </>)}
          {receiptPreview && (
            <div className="mx-6 my-5 rounded-xl border border-border-soft bg-surface-2 anim-in" role="region" aria-label={T('receiptTitle')}>
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-soft">
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{T('receiptTitle')}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => window.print()} aria-label={T('printFor').replace('{id}', receiptPreview.id)} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-surface hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.print}</span></button>
                  <button type="button" onClick={onClosePreview} aria-label={T('close')} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-surface hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
                </div>
              </div>
              <pre className="m-0 px-4 py-3 font-mono text-[12px] leading-relaxed text-text-1 whitespace-pre-wrap">{receiptPreview.lines.join('\n')}</pre>
            </div>
          )}
        </div>
      </div>
    </div>, stage);
}

// Same sortable header + pager as Inventory.html tables.
function UQSortTh({ label, sortKey, sort, onSort, align = 'left', className = '' }) {
  const on = sort.key === sortKey;
  return (
    <th scope="col" aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={'px-3 py-2.5 font-bold text-[10px] uppercase tracking-wider text-text-3 whitespace-nowrap ' + (align === 'right' ? 'text-right' : 'text-left') + ' ' + className}>
      <button type="button" onClick={() => onSort(sortKey)}
        className={'inline-flex items-center gap-1 rounded uppercase tracking-wider focus-visible:ring-2 focus-visible:ring-qp-red hover:text-text-1 transition-colors ' + (on ? 'text-text-1' : '')}>
        {label}
        <span aria-hidden="true" className={'text-[9px] leading-none ' + (on ? 'opacity-100' : 'opacity-30')}>{on && sort.dir === 'desc' ? '▼' : '▲'}</span>
      </button>
    </th>
  );
}

function UQPager({ total, page, perPage, onPage, onPerPage, noun = 'rows' }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  const navCls = 'w-11 h-11 grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-colors';
  return (
    <div className="px-4 md:px-6 py-3 border-t border-border-soft flex flex-wrap items-center gap-3 justify-between">
      <div className="text-[11.5px] text-text-2 font-mono tabular-nums">{from}–{to} of {total} {noun}</div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-[11.5px] text-text-2">
          <span>Per page</span>
          <select value={perPage} onChange={e => { onPerPage(+e.target.value); onPage(1); }}
            className="h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Previous page" className={navCls}><span className="w-4 h-4 inline-flex">{Icon.back}</span></button>
          <span className="text-[11.5px] font-mono tabular-nums text-text-2 px-1 min-w-[56px] text-center">{page} / {pages}</span>
          <button type="button" onClick={() => onPage(Math.min(pages, page + 1))} disabled={page >= pages} aria-label="Next page" className={navCls}><span className="w-4 h-4 inline-flex rotate-180">{Icon.back}</span></button>
        </div>
      </div>
    </div>
  );
}

// Compact segmented control (same look as Seg, equal-width options to fit the 340px panel).
function UQSeg({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex bg-surface-2 border border-border-soft rounded-xl p-1 gap-0.5 mt-1.5">
      {options.map(o => {
        const on = value === o.value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={'flex-1 min-w-0 px-1.5 py-1.5 rounded-lg text-[11.5px] font-semibold truncate transition-all focus-visible:ring-2 focus-visible:ring-qp-red ' +
              (on ? 'bg-surface text-text-1 shadow-qp-sm' : 'text-text-2 hover:text-text-1')}>{o.label}</button>
        );
      })}
    </div>
  );
}

function UQToggle({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red ' + (on ? 'bg-qp-red' : 'bg-border-strong')}>
      <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}

// Tweaks panel — exactly the closed set from the spec's "Tweaks Panel" table.
const UQRow = ({ title, note, mono, children, first }) => (
  <div className={first ? '' : 'border-t border-border-soft mt-2 pt-2.5'}>
    <div className={'text-[12.5px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono text-[11.5px]' : '')}>{title}</div>
    {note && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{note}</div>}
    {children}
  </div>
);
const UQFlagRow = ({ on, onChange, title, note, first }) => (
  <div className={'flex items-start justify-between gap-3 ' + (first ? '' : 'border-t border-border-soft mt-2 pt-2.5')}>
    <div className="min-w-0">
      <div className="text-[11.5px] font-semibold font-mono text-text-1 break-all">{title}</div>
      <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{note}</div>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-1">{on ? 'On' : 'Off'} · note only</div>
    </div>
    <UQToggle on={on} onChange={onChange} label={title} />
  </div>
);
const UQGroup = ({ children }) => <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-red mt-4 mb-1.5">{children}</div>;

function UQFlowsPanel({ tw, setTw, onClose, onReset }) {
  const set = (k) => (v) => setTw(k, v);
  const panelRef = React.useRef(null);
  const [off, setOff] = React.useState(() => { try { return JSON.parse(localStorage.getItem('uq-flows-pos') || 'null') || { x: 0, y: 0 }; } catch { return { x: 0, y: 0 }; } });
  React.useEffect(() => { localStorage.setItem('uq-flows-pos', JSON.stringify(off)); }, [off]);
  const startDrag = (e) => {
    if (e.button !== 0) return;
    const el = panelRef.current, parent = el && el.offsetParent; if (!el || !parent) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY, o = { ...off };
    const r = el.getBoundingClientRect(), pr = parent.getBoundingClientRect();
    const minX = o.x - (r.left - pr.left), maxX = o.x + (pr.right - r.right);
    const minY = o.y - (r.top - pr.top), maxY = o.y + (pr.bottom - r.bottom);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const move = (ev) => setOff({ x: clamp(o.x + ev.clientX - sx, minX, maxX), y: clamp(o.y + ev.clientY - sy, minY, maxY) });
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  const nudge = (e) => {
    const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
    if (d) { e.preventDefault(); setOff(o => ({ x: o.x + d[0], y: o.y + d[1] })); }
  };
  return (
    <div ref={panelRef} role="dialog" aria-label="Ultra Mobile Quick Pay flows" style={{ transform: `translate(${off.x}px, ${off.y}px)` }} className="absolute bottom-[70px] right-4 z-[96] w-[340px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div onPointerDown={startDrag} className="flex items-center justify-between gap-2 px-4 pt-4 pb-2 flex-shrink-0 cursor-grab active:cursor-grabbing select-none touch-none">
        <div className="flex items-center gap-1.5 min-w-0">
          <span role="button" tabIndex={0} onKeyDown={nudge} aria-label="Move panel (drag, or use arrow keys)" title="Drag to move"
            className="w-6 h-6 -ml-1.5 grid place-items-center rounded text-text-3 hover:text-text-1 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-qp-red flex-shrink-0">
            <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.4"></circle><circle cx="8" cy="2" r="1.4"></circle><circle cx="2" cy="7" r="1.4"></circle><circle cx="8" cy="7" r="1.4"></circle><circle cx="2" cy="12" r="1.4"></circle><circle cx="8" cy="12" r="1.4"></circle></svg>
          </span>
          <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0 truncate">Ultra Mobile Quick Pay flows</h5>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0" onPointerDown={e => e.stopPropagation()}>
        <button type="button" onClick={onReset} aria-label="Reset all flow options to the normal flow" title="Reset to normal flow"
          className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
        <button onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <UQGroup>Feature flags</UQGroup>
        <UQFlagRow first on={tw.invoiceFlag} onChange={v => setTw('invoiceFlag', v)} title="UseInvoiceFlowForUltramobileActivations" note="Legacy: On = “Submit order” → cart; Off = inline pay form. QPAY POS: stepper always ends in Send to Cart." />
        <UQFlagRow on={tw.clover} onChange={v => setTw('clover', v)} title="CloverTerminalIsEnable" note="Legacy: On = load terminals; Debit Card / Credit need a terminal. QPAY POS: cart-owned." />

        <UQGroup>Entry mode</UQGroup>
        <UQRow first title="Manual / Portal deep-link" note="Deep-link prefills phone + confirm, auto-lookup, locks product + amount, jumps to Review.">
          <UQSeg label="Entry mode" options={[{ value: 'manual', label: 'Manual' }, { value: 'deeplink', label: 'Deep-link' }]} value={tw.entry} onChange={set('entry')} />
        </UQRow>
        <UQRow title="Deep-link PaymentSource" note="Cart paymentSource “SPIFD” vs “TSP Portal Payment”.">
          <UQSeg label="Deep-link PaymentSource" options={[{ value: 'empty', label: 'Empty' }, { value: 'tsp', label: '“TSP”' }]} value={tw.dlSource} onChange={set('dlSource')} />
        </UQRow>

        <UQGroup>Lookup scenario</UQGroup>
        <UQRow first title="Lookup response" note="A range + full details, 4 notices · B fixed product, nulls, 0 notices · C no eligible products · D promo price ($29 plan at $26) · Error (detail).">
          <UQSeg label="Lookup response" options={[{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }, { value: 'C', label: 'C' }, { value: 'D', label: 'D' }, { value: 'Error', label: 'Error' }]} value={tw.lookup} onChange={set('lookup')} />
          <div className="mt-2.5 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft" role="list" aria-label="Test wireless numbers">
            {[['A', 'Range product · full details'], ['B', 'Fixed product · nulls'], ['C', 'No eligible products'], ['D', 'Promo price · $29 plan sold at $26'], ['Error', 'Any number ending 0000']].map(([k, d]) => (
              <div key={k} role="listitem" className={'flex items-center gap-2 px-2.5 py-1.5 text-[11.5px] ' + (tw.lookup === k ? 'text-text-1' : 'text-text-2')}>
                <span className={'w-5 h-5 rounded-md grid place-items-center text-[10px] font-bold flex-shrink-0 ' + (tw.lookup === k ? 'bg-qp-red text-white' : 'bg-surface border border-border-soft text-text-2')}>{k === 'Error' ? '!' : k}</span>
                <span className="font-mono tabular-nums font-semibold flex-shrink-0">{UQ_TEST_NUMBERS[k] ? uqFmtPhone(UQ_TEST_NUMBERS[k]) : '(xxx) xxx-0000'}</span>
                <span className="truncate text-text-3">{d}</span>
              </div>
            ))}
          </div>
          <div className="text-[11px] text-text-3 mt-1.5">Typing a test number on 02 Phone switches to its scenario.</div>
        </UQRow>
        <UQRow title="Notices count" note="Scenario = the lookup scenario's own notices · 0 = No Notices · 3 = 3rd cut off + Show More · 4+ = first 3 + Show More.">
          <UQSeg label="Notices count" options={[{ value: 'own', label: 'Scenario' }, { value: '0', label: '0' }, { value: '3', label: '3' }, { value: '4+', label: '4+' }]} value={tw.notices} onChange={set('notices')} />
        </UQRow>

        <UQGroup>Saved lookup</UQGroup>
        <UQRow first title="Saved lookup" note="Lookup is saved 8 hours. Expired = payment refused; dealer must look up again.">
          <UQSeg label="Saved lookup" options={[{ value: 'valid', label: 'Valid' }, { value: 'expired', label: 'Expired' }]} value={tw.savedLookup} onChange={set('savedLookup')} />
        </UQRow>

        <UQGroup>Product</UQGroup>
        <UQRow first title="Product type" note="Selects the matching product card on 03 Product (B1, B3, B4). Scenario B only has Fixed.">
          <UQSeg label="Product type" options={[{ value: 'range', label: 'Range' }, { value: 'fixed', label: 'Fixed' }, { value: 'variable', label: 'Variable fee' }]} value={tw.productType} onChange={set('productType')} />
        </UQRow>

        <UQGroup>Fee</UQGroup>
        <UQRow first title="Consumer-fee API" note="Variable-fee products only: 2.49, or “Product Fee failed. Error:” toast.">
          <UQSeg label="Consumer-fee API" options={[{ value: 'success', label: 'Success (2.49)' }, { value: 'error', label: 'Error' }]} value={tw.fee} onChange={set('fee')} />
        </UQRow>

        <UQGroup>Add to Cart</UQGroup>
        <UQRow first title="Login check" note={'Check = only ' + UQ_CART_LOGIN.username + ' / ' + UQ_CART_LOGIN.password + ' passes · Pass = any login · Fail = always “incorrect”.'}>
          <UQSeg label="Login check" options={[{ value: 'creds', label: 'Check' }, { value: 'ok', label: 'Pass' }, { value: 'fail', label: 'Fail' }]} value={tw.cartAuth} onChange={set('cartAuth')} />
        </UQRow>

        <UQGroup>History</UQGroup>
        <UQRow first title="Payment history" note="Fetched after every lookup (B8). Rows, “No data available”, or history error toast.">
          <UQSeg label="Payment history" options={[{ value: 'rows', label: 'Rows' }, { value: 'empty', label: 'Empty' }, { value: 'error', label: 'Error' }]} value={tw.history} onChange={set('history')} />
        </UQRow>


      </div>
    </div>
  );
}

Object.assign(window, { UQProductCard, uqFmtPhone, uqMoney, UQSubscriberDetails, UQHistoryModal, UQFlowsPanel });
