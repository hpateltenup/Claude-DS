// Shared parts used by the Simple Mobile Number Change and Device Upgrade flows, copied as-is from the reference
// design (gm-parts.jsx: gmFmtPhone, GMField, GMSeg, GMRow, GMGroup, useFlowPanelDrag · ga-flow.jsx: GAReviewCard).
const gmFmtPhone = (n) => { const p = (n || '').padEnd(10, '•'); return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`; };

function GMField({ label, children, mono, className }) {
  return (
    <div className={'min-w-0 ' + (className || '')}>
      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap truncate">{label}</dt>
      <dd className={'m-0 text-[13px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</dd>
    </div>
  );
}

function GMSeg({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex bg-surface-2 border border-border-soft rounded-xl p-1 gap-0.5 mt-1.5">
      {options.map(o => {
        const on = value === o.value;
        return (
          <button key={String(o.value)} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)} title={o.label}
            className={'flex-1 min-w-0 px-1.5 py-1.5 rounded-lg text-[11.5px] font-semibold truncate transition-all focus-visible:ring-2 focus-visible:ring-qp-red ' + (on ? 'bg-surface text-text-1 shadow-qp-sm' : 'text-text-2 hover:text-text-1')}>{o.label}</button>
        );
      })}
    </div>
  );
}

const GMRow = ({ title, note, children, first }) => (
  <div className={first ? '' : 'border-t border-border-soft mt-2 pt-2.5'}>
    <div className="text-[12.5px] font-semibold text-text-1 truncate" title={typeof title==='string'?title:undefined}>{title}</div>
    {note && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{note}</div>}
    {children}
  </div>
);

const GMGroup = ({ children }) => <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-red mt-4 mb-1.5">{children}</div>;

function useFlowPanelDrag() {
  const ref = React.useRef(null);
  const [off, setOff] = React.useState({ x: 0, y: 0 });
  const onPointerDown = (e) => {
    const el = ref.current; if (!el) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    const sc = r.width / el.offsetWidth || 1;
    const sx = e.clientX, sy = e.clientY, base = { ...off }, m = 8;
    const move = (ev) => {
      let dx = ev.clientX - sx, dy = ev.clientY - sy;
      dx = Math.min(Math.max(dx, m - r.left), window.innerWidth - m - r.right);
      dy = Math.min(Math.max(dy, m - r.top), window.innerHeight - m - r.bottom);
      setOff({ x: base.x + dx / sc, y: base.y + dy / sc });
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.body.style.cursor = ''; };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    document.body.style.cursor = 'grabbing';
  };
  const style = { translate: off.x + 'px ' + off.y + 'px' };
  const handle = (
    <button type="button" onPointerDown={onPointerDown} aria-label="Drag to move panel" title="Drag to move"
      className="w-7 h-7 grid place-items-center rounded-lg border border-border-soft bg-surface text-text-3 hover:text-text-1 hover:bg-surface-2 hover:border-border-strong cursor-grab active:cursor-grabbing touch-none transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3" r="1.2"/><circle cx="9" cy="3" r="1.2"/><circle cx="5" cy="7" r="1.2"/><circle cx="9" cy="7" r="1.2"/><circle cx="5" cy="11" r="1.2"/><circle cx="9" cy="11" r="1.2"/></svg>
    </button>
  );
  return { ref, style, handle };
}

function GAReviewCard({ label, children, sub, sub2, subMono, mono, onEdit, onOpen, extra }) {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4 h-full">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{label}</div>
        {onEdit && <button type="button" onClick={onEdit} title="Edit" aria-label="Edit" className="w-8 h-8 -mt-2 -mr-2 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red flex-shrink-0 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.edit}</span></button>}
        {onOpen && <button type="button" onClick={onOpen} title="Change" aria-label="Change" className="w-8 h-8 -mt-2 -mr-2 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red flex-shrink-0 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex -rotate-90">{Icon.chevronDown}</span></button>}
      </div>
      {children != null && children !== false && <div className={'text-[15px] font-semibold text-text-1 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>}
      {sub && <div className="text-[11px] text-text-2 mt-1">{sub}</div>}
      {sub2 && <div className="text-[11px] text-text-2 mt-0.5">{sub2}</div>}
      {subMono && <div className="text-[11px] text-text-2 mt-1 font-mono first:mt-0">{subMono}</div>}
      {extra}
    </div>
  );
}

// Number Change confirm drawer — copied from the reference sm-numberchange.jsx (legacy question · Cancel · YES, Change Number).
function SmNcConfirmDrawer({ T, onYes, onCancel }) {
  React.useEffect(() => {
    const prev = document.activeElement;
    const t = setTimeout(() => { const b = document.querySelector('#sm-nc-dlg [data-foot] button:last-of-type'); b && b.focus(); }, 30);
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); onCancel(); } };
    window.addEventListener('keydown', onKey);
    // Drawer sits at z-[1002]/[1003] so it stays above the app Tweaks panel (z-60) and the flows cog (z-1001).
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  }, []);
  const stage = document.getElementById('stage');
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onCancel} className="absolute inset-0 bg-black/40 z-[1002]" />
      <div id="sm-nc-dlg" role="dialog" aria-modal="true" aria-labelledby="sm-nc-dlg-t" aria-describedby="sm-nc-dlg-q" className="absolute right-0 top-0 bottom-0 w-[460px] max-w-full bg-surface border-l border-border-soft z-[1003] flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 id="sm-nc-dlg-t" className="text-base font-bold tracking-tight-2 text-text-1 m-0">{T.title}</h3>
          <button type="button" onClick={onCancel} aria-label={T.cancel} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-6">
          <div className="flex items-start gap-3 rounded-xl border border-border-soft bg-surface-2 p-4">
            <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px" aria-hidden="true">{Icon.phone}</span>
            <p id="sm-nc-dlg-q" className="text-[14px] font-semibold text-text-1 m-0 leading-snug">{T.drawerQ}</p>
          </div>
        </div>
        <div data-foot className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onCancel} className="flex-1 justify-center">{T.cancel}</BtnGhost>
          <BtnPrimary onClick={onYes} className="flex-1 justify-center">{T.yes}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

Object.assign(window, { SmNcConfirmDrawer, gmFmtPhone, GMField, GMSeg, GMRow, GMGroup, useFlowPanelDrag, GAReviewCard });
