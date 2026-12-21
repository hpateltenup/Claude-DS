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
function InvSideDrawer({ title, sub, onClose, children, footer, aboveFooter, width = 460, danger }) {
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
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 id={titleId} className="text-[16px] font-bold tracking-tight-3 text-text-1 m-0">{title}</h3>
            {sub && <div className="text-[11.5px] text-text-3 mt-1 break-words">{sub}</div>}
          </div>
          <button onClick={onClose} aria-label="Close drawer"
            className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">{children}</div>
        {aboveFooter && <div className="px-6 py-4 border-t border-border-soft flex-shrink-0">{aboveFooter}</div>}
        {footer && <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft bg-surface-2 flex-shrink-0 flex-wrap">{footer}</div>}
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
            <td key={c} className="px-3 py-3.5"><span className="block h-3 rounded po-pulse bg-border-soft" style={{ width: `${45 + ((r + c) % 4) * 14}%`, animationDelay: `${(r * cols + c) * 60}ms` }} /></td>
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
      className={'px-3 py-2.5 font-bold text-[10px] uppercase tracking-wider text-text-3 whitespace-nowrap ' + (align === 'right' ? 'text-right' : 'text-left') + ' ' + className}>
      <button onClick={() => onSort(sortKey)}
        className={'inline-flex items-center gap-1 rounded uppercase tracking-wider focus-visible:ring-2 focus-visible:ring-qp-red hover:text-text-1 transition-colors ' + (on ? 'text-text-1' : '')}>
        {label}
        <span aria-hidden="true" className={'text-[9px] leading-none ' + (on ? 'opacity-100' : 'opacity-30')}>{on && sort.dir === 'desc' ? '▼' : '▲'}</span>
      </button>
    </th>
  );
}

// ── Pagination ────────────────────────────────────────────────────────
function Pager({ total, page, perPage, onPage, onPerPage, noun = 'rows' }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  return (
    <div className="px-4 py-3 border-t border-border-soft flex flex-wrap items-center gap-3 justify-between">
      <div className="text-[11.5px] text-text-2 font-mono tabular-nums">{from}–{to} of {fmtInt(total)} {noun}</div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-[11.5px] text-text-2">
          <span>Per page</span>
          <select value={perPage} onChange={e => { onPerPage(+e.target.value); onPage(1); }}
            className="h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-1">
          <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Previous page"
            className="w-11 h-11 grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-colors">
            <span className="w-4 h-4 inline-flex">{Icon.back}</span>
          </button>
          <span className="text-[11.5px] font-mono tabular-nums text-text-2 px-1 min-w-[56px] text-center">{page} / {pages}</span>
          <button onClick={() => onPage(Math.min(pages, page + 1))} disabled={page >= pages} aria-label="Next page"
            className="w-11 h-11 grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-colors">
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
      <label htmlFor={htmlFor} className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">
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
const invSelectCls = invInputCls + ' pr-8 appearance-none bg-no-repeat';
// Compact toolbar control — same treatment as the Orders / Invoices filter rows.
const invFilterCls = 'h-11 px-3 bg-surface-2 border border-border-soft rounded-lg text-[12.5px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus-visible:ring-2 focus-visible:ring-[rgba(185,35,29,0.25)] disabled:text-text-3 disabled:cursor-not-allowed transition-colors';

function InvSwitch({ id, checked, onChange, label, sub, disabled }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-surface-2 border border-border-soft rounded-xl">
      <button id={id} role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={'mt-0.5 w-11 h-6 rounded-full flex-shrink-0 relative transition-colors focus-visible:ring-2 focus-visible:ring-qp-red disabled:opacity-40 ' + (checked ? 'bg-qp-red' : 'bg-border-strong')}>
        <span className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ' + (checked ? 'left-[22px]' : 'left-0.5')} />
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
    amber:   'bg-qp-yellow/15 text-[#8A6A00] border-qp-yellow/40',
    moss:    'bg-qp-moss/10 text-qp-moss border-qp-moss/25',
  };
  return <span className={'inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap ' + (map[tone] || map.neutral) + ' ' + className}>{children}</span>;
}

// Touch-safe icon action button (44px) with a required accessible label.
function ActionBtn({ label, onClick, children, tone = 'neutral', disabled, busy }) {
  const map = {
    neutral: 'text-text-2 hover:text-text-1 hover:border-border-strong',
    red:     'text-qp-red hover:bg-[rgba(185,35,29,0.07)] hover:border-[rgba(185,35,29,0.35)]',
    sage:    'text-qp-sage hover:bg-qp-sage/10 hover:border-qp-sage/40',
    amber:   'text-[#8A6A00] hover:bg-qp-yellow/15 hover:border-qp-yellow/50',
  };
  const dis = disabled || busy;
  return (
    <button onClick={onClick} aria-label={label} title={label} disabled={dis}
      className={'w-11 h-11 grid place-items-center rounded-lg border border-border-soft transition-colors focus-visible:ring-2 focus-visible:ring-qp-red active:translate-y-px ' + (dis ? 'bg-surface-2 text-text-3 cursor-not-allowed' : 'bg-surface ' + (map[tone] || map.neutral))}>
      <span className={'w-[18px] h-[18px] inline-flex ' + (busy ? 'po-pulse' : '')}>{children}</span>
    </button>
  );
}

Object.assign(window, {
  fmtMoney, fmtDate, fmtInt,
  SpifdToastHost, useToast,
  InvSideDrawer, SkeletonRows, StateBlock,
  useSort, SortTh, Pager,
  InvField, invInputCls, invSelectCls, invFilterCls, InvSwitch, InvTag, ActionBtn,
});
