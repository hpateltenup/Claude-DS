// SPIFD Inventory — shared primitives (formatters, feedback layer, dialog,
// table states, pager, sortable headers). Built on the QPAY design tokens.

// ── Formatting: one currency + one date helper used by every view ──────
const spifdMoneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
function fmtMoney(v) { const n = Number(v); return Number.isFinite(n) ? spifdMoneyFmt.format(n) : '—'; }
function fmtDate(v) { if (!v) return '—'; const d = new Date(v); return isNaN(d) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }); }
function fmtInt(v) { return Number(v || 0).toLocaleString('en-US'); }

// ── Feedback layer ────────────────────────────────────────────────────
// Guaranteed-rendered toast host — design-system pattern: top-right, 4s.
const SpifdToastCtx = React.createContext(() => {});
function useToast() { return React.useContext(SpifdToastCtx); }

function SpifdToastHost({ children }) {
  const [items, setItems] = React.useState([]);
  const push = React.useCallback((kind, message) => {
    const id = 't' + Date.now() + Math.random().toString(36).slice(2, 6);
    setItems(a => [...a, { id, kind, message }]);
    setTimeout(() => setItems(a => a.filter(x => x.id !== id)), 4000);
  }, []);
  const dismiss = (id) => setItems(a => a.filter(x => x.id !== id));
  const tone = {
    success: { shell: 'bg-text-1 text-bg', dot: 'bg-qp-sage text-white', text: 'text-bg', close: 'text-bg/60 hover:text-bg', icon: Icon.check, label: 'Success' },
    error:   { shell: 'bg-surface border border-qp-red/30', dot: 'bg-qp-red text-white', text: 'text-text-1', close: 'text-text-3 hover:text-text-1', icon: Icon.warning, label: 'Error' },
    alert:   { shell: 'bg-surface border border-border-soft', dot: 'bg-qp-yellow text-[#3A2C00]', text: 'text-text-1', close: 'text-text-3 hover:text-text-1', icon: Icon.warning, label: 'Notice' },
  };
  return (
    <SpifdToastCtx.Provider value={push}>
      {children}
      <div className="fixed top-5 right-5 z-[100] flex flex-col gap-2 items-end pointer-events-none max-w-[calc(100vw-2.5rem)]" aria-live="polite" aria-atomic="false">
        {items.map(it => {
          const c = tone[it.kind] || tone.alert;
          return (
            <div key={it.id} role="status" className={'anim-toast pointer-events-auto rounded-xl shadow-qp-lg px-4 py-3 flex items-center gap-3 max-w-[360px] ' + c.shell}>
              <span className={'w-6 h-6 rounded-full grid place-items-center flex-shrink-0 ' + c.dot}><span className="w-3.5 h-3.5 inline-flex">{c.icon}</span></span>
              <span className="sr-only">{c.label}: </span>
              <span className={'text-[13px] font-semibold leading-snug ' + c.text}>{it.message}</span>
              <button type="button" onClick={() => dismiss(it.id)} aria-label="Dismiss notification"
                className={'ml-2 flex-shrink-0 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red rounded ' + c.close}>
                <span className="w-4 h-4 inline-flex">{Icon.close}</span>
              </button>
            </div>
          );
        })}
      </div>
    </SpifdToastCtx.Provider>
  );
}

// ── Confirmation drawer ───────────────────────────────────────────────
// Right slide-in surface, same chrome as the Orders / Invoices drawers.
function InvSideDrawer({ title, sub, onClose, children, footer, aboveFooter, width = 460, danger, fill }) {
  const panel = React.useRef(null);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = React.useMemo(() => 'drw' + Math.random().toString(36).slice(2, 8), []);
  React.useEffect(() => {
    const prev = document.activeElement;
    const node = panel.current;
    const first = node && node.querySelector('input,select,textarea,button,[href],[tabindex]:not([tabindex="-1"])');
    (first || node)?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onCloseRef.current(); return; }
      if (e.key !== 'Tab' || !node) return;
      const f = [...node.querySelectorAll('input,select,textarea,button,[href],[tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled && el.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('keydown', onKey, true); if (prev && prev.focus) prev.focus(); };
  }, []); // mount once — onClose is read via ref so re-renders (typing, etc.) don't re-steal focus
  return (
    <div className="fixed inset-0 z-[95] anim-backdrop" style={{ background: 'rgba(24,24,18,0.45)' }} onClick={onClose}>
      <div ref={panel} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className="absolute top-0 right-0 h-full w-full bg-surface border-l border-border-soft shadow-qp-lg flex flex-col anim-drawer" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 id={titleId} className="text-[16px] font-bold tracking-tight-3 text-text-1 m-0">{title}</h3>
            {sub && <div className="text-[12px] text-text-2 mt-1 break-words leading-snug">{sub}</div>}
          </div>
          <button onClick={onClose} aria-label="Close drawer"
            className="-mr-2 w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className={'flex-1 min-h-0 px-6 pt-4 pb-5 ' + (fill ? 'flex flex-col overflow-hidden' : 'overflow-y-auto scroll-thin')}>{children}</div>
        {aboveFooter && <div className="px-6 py-4 border-t border-border-soft flex-shrink-0">{aboveFooter}</div>}
        {footer && <div className="flex items-center gap-2 px-6 py-3.5 border-t border-border-soft bg-surface flex-shrink-0 flex-wrap">{footer}</div>}
      </div>
    </div>
  );
}

// ── Table state: loading / empty / error are visually distinct ─────────
function SkeletonRows({ cols, rows = 6 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-t border-border-soft">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3.5"><span className="block h-3 rounded po-pulse bg-border-soft" style={{ width: `${45 + ((r + c) % 4) * 14}%`, animationDelay: `${(r * cols + c) * 60}ms` }} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

// Empty state follows the design-system pattern: faded outline icon, one
// semibold line, one quiet subtitle. Errors keep the alert-tone red disc.
function StateBlock({ kind, title, body, icon, onRetry, retryLabel = 'Retry' }) {
  const isErr = kind === 'error';
  return (
    <div className="py-14 px-6 text-center">
      {isErr ? (
        <div className="w-12 h-12 mx-auto mb-3.5 rounded-full grid place-items-center bg-[rgba(185,35,29,0.10)] text-qp-red">
          <span className="w-[22px] h-[22px] inline-flex">{Icon.warning}</span>
        </div>
      ) : (
        <div className="w-12 h-12 mx-auto mb-3 text-text-3 opacity-50" aria-hidden="true">
          <span className="w-12 h-12 inline-flex">{icon || Icon.box}</span>
        </div>
      )}
      <div className={isErr ? 'text-[14px] font-bold text-qp-red' : 'text-[13px] font-semibold text-text-2 mb-1'}>{title}</div>
      {body && <p className={'mt-0 mb-0 max-w-[46ch] mx-auto leading-snug ' + (isErr ? 'text-[12.5px] text-text-2 mt-1.5' : 'text-[12px] text-text-3')}>{body}</p>}
      {onRetry && (
        <button onClick={onRetry}
          className="mt-4 h-11 px-5 inline-flex items-center gap-2 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-1 hover:border-border-strong focus-visible:ring-2 focus-visible:ring-qp-red transition-colors">
          <span className="w-4 h-4 inline-flex">{Icon.refill}</span>{retryLabel}
        </button>
      )}
    </div>
  );
}

// ── Sortable header cell ──────────────────────────────────────────────
function useSort(initialKey, initialDir = 'asc') {
  const [sort, setSort] = React.useState({ key: initialKey, dir: initialDir });
  const toggle = (key) => setSort(s => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
  const apply = (rows, accessors) => {
    const acc = accessors[sort.key];
    if (!acc) return rows;
    const out = rows.slice().sort((a, b) => {
      const x = acc(a), y = acc(b);
      if (typeof x === 'number' && typeof y === 'number') return x - y;
      return String(x ?? '').localeCompare(String(y ?? ''), 'en', { numeric: true });
    });
    return sort.dir === 'desc' ? out.reverse() : out;
  };
  return { sort, toggle, apply };
}

function SortTh({ label, sortKey, sort, onSort, align = 'left', className = '' }) {
  const on = sort.key === sortKey;
  return (
    <th scope="col" aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={'px-4 py-3 font-semibold text-[12px] text-text-2 whitespace-nowrap ' + (align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left') + ' ' + className}>
      <button onClick={() => onSort(sortKey)}
        className={'inline-flex items-center gap-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red hover:text-text-1 transition-colors ' + (on ? 'text-text-1' : '')}>
        {label}
        <span aria-hidden="true" className={'text-[10px] leading-none ' + (on ? 'opacity-100' : 'opacity-30')}>{on && sort.dir === 'desc' ? '▼' : '▲'}</span>
      </button>
    </th>
  );
}

// ── Pagination ────────────────────────────────────────────────────────
function Pager({ total, page, perPage, onPage, onPerPage, noun = 'rows', compact }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  return (
    <div className={(compact ? 'px-5 py-1.5' : 'px-4 py-3') + ' border-t border-border-soft flex flex-wrap items-center gap-3 justify-between'}>
      <div className="text-[12px] text-text-2 tabular-nums">{from}–{to} of {fmtInt(total)} {noun}</div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-[11.5px] text-text-2 whitespace-nowrap">
          <span>Per page</span>
          <select value={perPage} onChange={e => { onPerPage(+e.target.value); onPage(1); }}
            className={(compact ? 'h-8' : 'h-9') + " inv-select pl-2.5 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red"}>
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-1">
          <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Previous page"
            className={(compact ? 'w-8 h-8' : 'w-11 h-11') + ' grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-colors'}>
            <span className="w-4 h-4 inline-flex">{Icon.back}</span>
          </button>
          <span className="text-[12px] tabular-nums text-text-2 px-1 min-w-[56px] text-center">{page} / {pages}</span>
          <button onClick={() => onPage(Math.min(pages, page + 1))} disabled={page >= pages} aria-label="Next page"
            className={(compact ? 'w-8 h-8' : 'w-11 h-11') + ' grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-colors'}>
            <span className="w-4 h-4 inline-flex rotate-180">{Icon.back}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Small form controls ───────────────────────────────────────────────
function InvField({ label, htmlFor, required, hint, error, children, className = '', hintClass = '' }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-[12px] font-semibold text-text-2 mb-1.5">
        {label}{required && <span className="text-qp-red ml-0.5" aria-hidden="true">*</span>}
        {required && <span className="sr-only"> (required)</span>}
      </label>
      {children}
      {error ? <div className={'text-[11px] font-semibold text-qp-red mt-1.5 ' + hintClass}>{error}</div>
             : hint ? <div className={'text-[11px] text-text-3 mt-1.5 ' + hintClass}>{hint}</div>
             : hintClass ? <div className={'mt-1.5 ' + hintClass} aria-hidden="true" /> : null}
    </div>
  );
}

const invInputCls = 'w-full h-11 px-3 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus-visible:ring-2 focus-visible:ring-[rgba(185,35,29,0.25)] disabled:bg-surface-2 disabled:text-text-2 disabled:cursor-not-allowed transition-colors';
const invSelectCls = invInputCls + ' inv-select';
// Compact toolbar control — same treatment as the Orders / Invoices filter rows.
const invFilterCls = 'h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[12.5px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus-visible:ring-2 focus-visible:ring-[rgba(185,35,29,0.25)] disabled:text-text-3 disabled:cursor-not-allowed transition-colors';

function InvSwitch({ id, checked, onChange, label, sub, disabled }) {
  return (
    <div className="flex items-start gap-3 py-1">
      <button id={id} role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={'mt-0.5 w-11 h-6 rounded-full flex-shrink-0 relative transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--p-primary-color)] disabled:cursor-default ' + (disabled ? 'bg-[color:var(--p-surface-200)]' : checked ? 'bg-[color:var(--p-primary-500)]' : 'bg-[color:var(--p-surface-300)]')}>
        <span className="absolute top-1/2 -mt-[10px] w-5 h-5 rounded-full bg-white transition-all" style={{ left: checked ? 22 : 2, boxShadow: '0 1px 3px rgba(0,0,0,.2)' }} />
      </button>
      <label htmlFor={id} className="min-w-0 cursor-pointer" onClick={() => !disabled && onChange(!checked)}>
        <span className="block text-[13px] font-semibold text-text-1">{label}</span>
        {sub && <span className="block text-[11px] text-text-2 mt-0.5">{sub}</span>}
        <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      </label>
    </div>
  );
}

function InvTag({ children, tone = 'neutral', className = '' }) {
  const map = {
    neutral: 'bg-surface-2 text-text-2 border-border-soft',
    sage:    'bg-qp-sage/12 text-qp-sage border-qp-sage/30',
    red:     'bg-[rgba(185,35,29,0.10)] text-qp-red border-[rgba(185,35,29,0.28)]',
    amber:   'bg-[color:var(--p-yellow-50)] text-[color:var(--p-yellow-700)] border-[color:var(--p-yellow-200)]',
    moss:    'bg-qp-moss/10 text-qp-moss border-qp-moss/25',
    info:    'bg-[color:var(--p-blue-50)] text-[color:var(--p-blue-700)] border-[color:var(--p-blue-200)]',
  };
  return <span className={'inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap ' + (map[tone] || map.neutral) + ' ' + className}>{children}</span>;
}

// Touch-safe icon action button (44px) with a required accessible label.
function ActionBtn({ label, onClick, children, tone = 'neutral', disabled, busy, size }) {
  const map = {
    neutral: 'text-text-2 hover:text-text-1 hover:border-border-strong',
    red:     'text-qp-red hover:bg-[rgba(185,35,29,0.07)] hover:border-[rgba(185,35,29,0.35)]',
    sage:    'text-qp-sage hover:bg-qp-sage/10 hover:border-qp-sage/40',
    amber:   'text-[color:var(--p-yellow-700)] hover:bg-[color:var(--p-yellow-50)] hover:border-[color:var(--p-yellow-200)]',
  };
  const dis = disabled || busy;
  return (
    <button onClick={onClick} aria-label={label} title={label} disabled={dis}
      className={(size === 'sm' ? 'w-9 h-9' : 'w-11 h-11') + ' grid place-items-center rounded-lg border border-border-soft transition-colors focus-visible:ring-2 focus-visible:ring-qp-red active:translate-y-px ' + (dis ? 'bg-surface-2 text-text-3 cursor-not-allowed' : 'bg-surface ' + (map[tone] || map.neutral))}>
      <span className={(size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]') + ' inline-flex ' + (busy ? 'po-pulse' : '')}>{children}</span>
    </button>
  );
}

// ── v2: right-edge fade on horizontally scrollable tables ─────────────
function ScrollFade({ className = '', children }) {
  const ref = React.useRef(null);
  const [fade, setFade] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current; if (!el) return;
    const upd = () => setFade(el.scrollWidth - el.clientWidth - el.scrollLeft > 2);
    upd();
    el.addEventListener('scroll', upd, { passive: true });
    const ro = new ResizeObserver(upd); ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener('scroll', upd); ro.disconnect(); };
  }, []);
  return (
    <div className={'relative ' + className}>
      <div ref={ref} className="overflow-x-auto scroll-thin">{children}</div>
      <div aria-hidden="true" className={'pointer-events-none absolute top-0 right-0 bottom-0 w-14 transition-opacity duration-200 ' + (fade ? 'opacity-100' : 'opacity-0')}
        style={{ background: 'linear-gradient(to right, transparent, var(--surface) 85%)' }} />
    </div>
  );
}

// ── v2: quantity — plain right-aligned number, colour only when it matters ──
function QtyValue({ total, inCart = 0, left, serialized, lowAt = 5, align = 'end' }) {
  const avail = left != null ? left : total;
  const out = avail <= 0;
  const low = !out && !serialized && avail <= lowAt;
  const color = out ? 'text-qp-red' : low ? 'text-[color:var(--p-yellow-700)]' : 'text-text-1';
  return (
    <span className={'inline-flex flex-col gap-1 ' + (align === 'start' ? 'items-start' : align === 'center' ? 'items-center' : 'items-end')}>
      <span className={'text-[13px] font-semibold tabular-nums leading-tight ' + color}>
        {fmtInt(avail)}{inCart > 0 && <span className="text-text-3 font-medium">/{fmtInt(total)}</span>}
      </span>
      {inCart > 0
        ? <span className="inline-flex items-center h-5 px-1.5 rounded-full bg-qp-sage text-white text-[11px] font-semibold tabular-nums whitespace-nowrap">{fmtInt(inCart)} in cart</span>
        : out ? <InvTag tone="red">Out of stock</InvTag> : low ? <InvTag tone="amber">Low stock</InvTag> : null}
      <span className="sr-only">{avail} available{inCart ? ', ' + inCart + ' in cart' : ''}</span>
    </span>
  );
}

// ── v2: "more actions" overflow menu ──────────────────────────────────
const INV_DOTS = <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>;
function RowMenu({ label, items }) {
  const [pos, setPos] = React.useState(null);
  const btn = React.useRef(null);
  const menu = React.useRef(null);
  React.useEffect(() => {
    if (!pos) return;
    const onDown = (e) => { if (menu.current?.contains(e.target) || btn.current?.contains(e.target)) return; setPos(null); };
    const onKey = (e) => { if (e.key === 'Escape') { setPos(null); btn.current?.focus(); } };
    const off = (e) => { if (menu.current?.contains(e.target)) return; setPos(null); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', off, true); window.addEventListener('resize', off);
    setTimeout(() => menu.current?.querySelector('button:not(:disabled)')?.focus(), 0);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); window.removeEventListener('scroll', off, true); window.removeEventListener('resize', off); };
  }, [pos]);
  const toggle = () => {
    if (pos) { setPos(null); return; }
    const r = btn.current.getBoundingClientRect();
    const h = items.length * 40 + 14;
    const up = r.bottom + h > window.innerHeight - 8;
    setPos({ right: Math.max(8, window.innerWidth - r.right), top: up ? r.top - h - 6 : r.bottom + 6 });
  };
  return (
    <>
      <button ref={btn} onClick={toggle} aria-haspopup="menu" aria-expanded={!!pos} aria-label={label} title="More actions"
        className={'w-9 h-9 grid place-items-center rounded-lg border bg-surface transition-colors focus-visible:ring-2 focus-visible:ring-qp-red ' + (pos ? 'border-border-strong text-text-1 bg-surface-2' : 'border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong')}>
        <span className="w-4 h-4 inline-flex">{INV_DOTS}</span>
      </button>
      {pos && ReactDOM.createPortal(
        <div ref={menu} role="menu" aria-label={label} style={{ position: 'fixed', top: pos.top, right: pos.right }}
          className="z-[110] min-w-[184px] bg-surface border border-border-soft rounded-xl shadow-qp-lg p-1.5 anim-in">
          {items.map(it => (
            <button key={it.label} role="menuitem" disabled={it.disabled} onClick={() => { setPos(null); it.onClick && it.onClick(); }}
              className={'w-full h-10 px-2.5 rounded-lg flex items-center gap-2.5 text-[13px] font-medium text-left transition-colors focus-visible:ring-2 focus-visible:ring-qp-red disabled:opacity-40 disabled:cursor-not-allowed ' + (it.danger ? 'text-qp-red inv-menu-danger' : 'text-text-1 hover:bg-surface-2')}>
              <span className="w-4 h-4 inline-flex flex-shrink-0">{it.icon}</span>{it.label}
            </button>
          ))}
        </div>, document.body)}
    </>
  );
}


// Filter icon button + popover (sits right of the search field). groups: [{ id, label, options:[{value,label}], value, def, onChange }]
function InvFilterBtn({ groups, label = 'Filters' }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  const active = groups.filter(g => g.value !== g.def).length;
  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button type="button" onClick={() => setOpen(o => !o)} aria-haspopup="dialog" aria-expanded={open} aria-label={label + (active ? ` (${active} active)` : '')} title={label}
        className={'relative h-10 w-10 grid place-items-center rounded-lg border transition-colors focus-visible:ring-2 focus-visible:ring-qp-red outline-none ' + (open || active ? 'bg-highlight border-qp-red text-qp-red' : 'bg-surface-2 border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong')}>
        <span className="w-4 h-4 inline-flex" aria-hidden="true">{Icon.filter}</span>
        {active > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-qp-red text-white text-[10px] font-bold grid place-items-center tabular-nums">{active}</span>}
      </button>
      {/* DS VMenu popup (qp-menu): surface-0, surface-200 border, radius-md, shadow-qp-md, 4px list padding,
          13px semibold surface-500 group label, 8px 12px items, surface-100 hover. */}
      {open && (
        <div role="menu" aria-label={label} className="absolute right-0 top-[calc(100%+6px)] z-30 min-w-[208px] font-sans"
          style={{ background: 'var(--p-surface-0)', color: 'var(--app-qp-color-black)', border: '1px solid var(--p-surface-200)', borderRadius: 'var(--app-radius-md)', boxShadow: 'var(--app-shadow-qp-md)' }}>
          <ul className="m-0 p-1 list-none flex flex-col gap-0.5">
            {groups.map((g, gi) => (
              <React.Fragment key={g.id}>
                {gi > 0 && <li role="separator" className="my-0.5" style={{ borderTop: '1px solid var(--p-surface-200)' }} />}
                <li className="px-3 py-2 text-[13px] font-semibold tracking-tight-4 flex items-center" style={{ color: 'var(--p-surface-500)' }}>
                  <span className="flex-1">{g.label}</span>
                  {gi === 0 && active > 0 && <button type="button" onClick={() => groups.forEach(x => x.onChange(x.def))} className="text-[12px] font-semibold text-qp-red hover:underline">Reset</button>}
                </li>
                {g.options.map(o => {
                  const on = g.value === o.value;
                  return (
                    <li key={o.value}>
                      <button type="button" role="menuitemradio" aria-checked={on} onClick={() => { g.onChange(o.value); setOpen(false); }}
                        className={'w-full flex items-center gap-2 px-3 py-2 rounded-[2px] text-[13px] tracking-tight-4 text-left outline-none transition-colors hover:bg-[color:var(--p-surface-100)] focus-visible:bg-[color:var(--p-surface-100)] ' + (on ? 'font-semibold' : '')}>
                        <span className="flex-1">{o.label}</span>
                        <span className={'w-4 h-4 inline-flex ' + (on ? 'text-qp-red' : 'invisible')} aria-hidden="true">{Icon.check}</span>
                      </button>
                    </li>
                  );
                })}
              </React.Fragment>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { InvFilterBtn,
  fmtMoney, fmtDate, fmtInt,
  SpifdToastHost, useToast,
  InvSideDrawer, SkeletonRows, StateBlock,
  useSort, SortTh, Pager,
  InvField, invInputCls, invSelectCls, invFilterCls, InvSwitch, InvTag, ActionBtn, ScrollFade, QtyValue, RowMenu,
});
