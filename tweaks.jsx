// Tweaks panel — light/dark, accent (Tailwind)

function Tweaks({ theme, setTheme, accent, setAccent, dealer, setDealer, fluidStage, setFluidStage, onClose }) {
  const accents = [
    { id: 'red',    color: '#B9231D', label: 'Red' },
    { id: 'yellow', color: '#FAAE42', label: 'Yellow' },
    { id: 'sage',   color: '#168B6A', label: 'Sage' },
    { id: 'moss',   color: '#0F3D35', label: 'Moss' },
    { id: 'orange', color: '#E45526', label: 'Orange' },
  ];
  // Screen sections (TwSection) portal into this slot.
  const slotRef = React.useRef(null);
  React.useEffect(() => {
    window.__qpTwSlot = slotRef.current; window.dispatchEvent(new Event('qp-tweaks-slot'));
    return () => { window.__qpTwSlot = null; window.dispatchEvent(new Event('qp-tweaks-slot')); };
  }, []);
  return (
    <aside aria-label="Tweaks" className="absolute top-3 right-3 bottom-3 z-[90] w-[360px] bg-surface border border-border-soft rounded-2xl shadow-qp-lg flex flex-col anim-in">
      <h5 className="flex items-center justify-between text-[12px] font-bold uppercase tracking-wider text-text-3 m-0 px-4 h-12 border-b border-border-soft flex-shrink-0">
        <span>Tweaks</span>
        <button type="button" onClick={onClose} aria-label="Close Tweaks" className="w-7 h-7 grid place-items-center text-text-3 hover:text-text-1 rounded">
          <span className="w-4 h-4 inline-flex">{Icon.close}</span>
        </button>
      </h5>
      <div className="flex-1 overflow-y-auto overflow-x-hidden scroll-thin p-4">
      <div ref={slotRef} className="peer" />
      <div className="hidden peer-empty:block text-[11.5px] text-text-3 leading-snug pb-4 mb-4 border-b-2 border-border-soft">This screen has no demo controls. Open a carrier flow to see its controls here.</div>
      <h6 className="m-0 mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red">App</h6>

      <div className="flex items-center justify-between py-2">
        <span className="text-[13px] font-semibold text-text-1">Dark mode</span>
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className={
            'relative w-11 h-6 rounded-full transition-colors ' +
            (theme === 'dark' ? 'bg-qp-red' : 'bg-border-strong')
          }>
          <div
            className={
              'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' +
              (theme === 'dark' ? 'translate-x-[22px]' : 'translate-x-0.5')
            }
          />
        </button>
      </div>

      <div className="flex items-center justify-between py-2 border-t border-border-soft mt-1">
        <span className="text-[13px] font-semibold text-text-1">Accent</span>
        <div className="flex gap-1.5">
          {accents.map(a => (
            <button key={a.id}
              onClick={() => setAccent(a.id)}
              title={a.label}
              className={
                'w-7 h-7 rounded-full transition-all ' +
                (accent === a.id
                  ? 'ring-2 ring-offset-2 ring-text-1 ring-offset-surface scale-110'
                  : 'hover:scale-110')
              }
              style={{ background: a.color }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between py-2 border-t border-border-soft mt-1">
        <span className="text-[13px] font-semibold text-text-1">Fluid stage</span>
        <button
          type="button"
          aria-label="Fluid stage"
          aria-pressed={fluidStage}
          onClick={() => setFluidStage(!fluidStage)}
          className={
            'relative w-11 h-6 rounded-full transition-colors ' +
            (fluidStage ? 'bg-qp-red' : 'bg-border-strong')
          }>
          <div
            className={
              'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' +
              (fluidStage ? 'translate-x-[22px]' : 'translate-x-0.5')
            }
          />
        </button>
      </div>

      <div className="pt-3 mt-2 border-t border-border-soft">
        <div className="text-[10px] font-bold uppercase tracking-wider text-text-3 mb-2">Dealer features</div>
        <div className="flex items-start justify-between py-1.5 gap-3">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-text-1">Bulk Activation</div>
            <div className="text-[11px] text-text-2 mt-0.5 leading-snug">Shows the Bulk Activation tile in the carrier service menu.</div>
          </div>
          <button
            onClick={() => setDealer({ ...dealer, bulkActivation: !dealer?.bulkActivation })}
            className={
              'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 ' +
              (dealer?.bulkActivation ? 'bg-qp-red' : 'bg-border-strong')
            }>
            <div
              className={
                'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' +
                (dealer?.bulkActivation ? 'translate-x-[22px]' : 'translate-x-0.5')
              }
            />
          </button>
        </div>
        <div className="flex items-start justify-between py-1.5 gap-3 border-t border-border-soft mt-2 pt-2.5">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-text-1">GenMobile activation</div>
            <div className="text-[11px] text-text-2 mt-0.5 leading-snug">Shows the New Activation tile in the GenMobile service menu.</div>
          </div>
          <button
            onClick={() => setDealer({ ...dealer, genmobileActivation: dealer?.genmobileActivation === false })}
            className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 ' + (dealer?.genmobileActivation !== false ? 'bg-qp-red' : 'bg-border-strong')}>
            <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (dealer?.genmobileActivation !== false ? 'translate-x-[22px]' : 'translate-x-0.5')} />
          </button>
        </div>
      </div>
    </div>
    </aside>
  );
}

Object.assign(window, { Tweaks });
