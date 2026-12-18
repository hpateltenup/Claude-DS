// Simple Mobile Number Change confirm drawer (the other shared parts already exist in gm-parts.jsx / ga-flow.jsx).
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

Object.assign(window, { SmNcConfirmDrawer });
