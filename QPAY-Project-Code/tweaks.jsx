// Tweaks panel — light/dark, accent (Tailwind)

function Tweaks({ theme, setTheme, accent, setAccent, dealer, setDealer, onClose }) {
  const accents = [
    { id: 'red',    color: '#B9231D', label: 'Red' },
    { id: 'yellow', color: '#FAAE42', label: 'Yellow' },
    { id: 'sage',   color: '#168B6A', label: 'Sage' },
    { id: 'moss',   color: '#0F3D35', label: 'Moss' },
    { id: 'orange', color: '#E45526', label: 'Orange' },
  ];
  return (
    <div className="absolute bottom-4 right-4 z-[60] w-[300px] bg-surface border border-border-soft rounded-2xl shadow-qp-lg p-4 anim-in">
      <h5 className="flex items-center justify-between text-[12px] font-bold uppercase tracking-wider text-text-3 m-0 mb-3">
        <span>Tweaks</span>
        <button onClick={onClose} className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded">
          <span className="w-4 h-4 inline-flex">{Icon.close}</span>
        </button>
      </h5>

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
      </div>
    </div>
  );
}

Object.assign(window, { Tweaks });
