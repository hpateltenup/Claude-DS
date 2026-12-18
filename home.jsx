// Home — service tiles + carrier strip (Tailwind)

const TILE_ACCENTS = {
  red:    { bg: 'bg-[rgba(185,35,29,0.10)]', fg: 'text-qp-red',    ring: 'group-hover:ring-[rgba(185,35,29,0.30)]' },
  yellow: { bg: 'bg-qp-yellow/15',  fg: 'text-[#8A6A00]', ring: 'group-hover:ring-qp-yellow/40' },
  sage:   { bg: 'bg-qp-sage/10',    fg: 'text-qp-sage',   ring: 'group-hover:ring-qp-sage/30' },
  moss:   { bg: 'bg-qp-moss/10',    fg: 'text-qp-moss',   ring: 'group-hover:ring-qp-moss/30' },
  orange: { bg: 'bg-qp-orange/10',  fg: 'text-qp-orange', ring: 'group-hover:ring-qp-orange/30' },
  black:  { bg: 'bg-qp-black/10',   fg: 'text-qp-black',  ring: 'group-hover:ring-qp-black/20' },
};

function Home({ tr, onPickService }) {
  const services = [
    { id: 'activation',    title: tr.activationTitle,    desc: tr.activationDesc,    icon: Icon.activate, accent: 'yellow', hint: '⏎ F2' },
    { id: 'quickpay',      title: tr.refillTitle,        desc: tr.quickPaymentDesc,  icon: Icon.refill,   accent: 'red',    hint: 'F3' },
    { id: 'accountLookup', title: tr.accountLookupTitle, desc: tr.accountLookupDesc, icon: Icon.lookup,   accent: 'black',  hint: 'F4' },
    { id: 'plan',          title: tr.planChangeTitle,    desc: tr.planChangeDesc,    icon: Icon.plan,     accent: 'orange', hint: 'F6' },
    { id: 'billpay',       title: tr.billPayTitle,       desc: tr.billPayDesc,       icon: Icon.bill,     accent: 'sage',   hint: '',   comingSoon: true },
    { id: 'orders',        title: tr.ordersTitle,        desc: tr.ordersDesc,        icon: Icon.receipt,  accent: 'moss',   hint: 'F5' },
    { id: 'topups',        title: 'Top Ups', desc: 'International mobile top-ups', icon: <i className="pi pi-arrow-circle-up" style={{ fontSize: 22, lineHeight: '22px' }} aria-hidden="true" />, accent: 'sage', hint: '' },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 px-3.5 h-10 bg-surface border border-border-soft rounded-xl w-full mb-5 focus-within:border-qp-red focus-within:ring-2 focus-within:ring-[rgba(185,35,29,0.12)] transition-all">
        <span className="w-4 h-4 inline-flex text-text-3">{Icon.search}</span>
        <input className="flex-1 bg-transparent border-none outline-none text-[13px] text-text-1 placeholder:text-text-3" placeholder={tr.searchPh} />
        <kbd className="text-[10px] font-mono font-semibold text-text-3 bg-surface-2 border border-border-soft rounded px-1.5 py-0.5">⌘K</kbd>
      </div>

      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{tr.servicesTitle}</div>
      <div className="grid grid-cols-3 gap-3 mb-7">
        {services.map(s => {
          const a = TILE_ACCENTS[s.accent];
          const cs = s.comingSoon;
          return (
            <button key={s.id}
              onClick={() => { if (!cs) onPickService(s.id); }}
              aria-disabled={cs || undefined}
              className={`group relative bg-surface border border-border-soft rounded-2xl p-5 text-left transition-all ${cs ? 'opacity-60 cursor-not-allowed' : 'hover:-translate-y-0.5 hover:shadow-qp-md hover:border-border-strong'}`}>
              <div className={`w-11 h-11 rounded-xl grid place-items-center mb-3.5 ${a.bg} ${a.fg} ring-2 ring-transparent transition-all ${cs ? '' : a.ring}`}>
                <span className="w-[22px] h-[22px] inline-flex">{s.icon}</span>
              </div>
              <h4 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{s.title}</h4>
              <p className="text-[12px] text-text-2 mt-1 mb-0 leading-snug">{s.desc}</p>
              {cs ? (
                <div className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-2 py-0.5">{tr.comingSoon}</div>
              ) : s.hint ? (
                <div className="absolute top-4 right-4 text-[10px] font-mono font-semibold text-text-3 bg-surface-2 border border-border-soft rounded px-1.5 py-0.5">{s.hint}</div>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{tr.carriersLabel}</div>
      <div className="grid grid-cols-3 gap-2.5">
        {CARRIERS.map(c => {
          const cs = c.comingSoon;
          return (
            <button key={c.id}
              onClick={() => { if (!cs) onPickService('hub:' + c.id); }}
              aria-disabled={cs || undefined}
              title={cs ? `${c.name} — ${tr.comingSoon}` : c.name}
              className={`relative bg-surface border border-border-soft rounded-xl py-[18px] px-3 flex items-center justify-center min-h-[72px] transition-all ${cs ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm'}`}>
              <CarrierLogo id={c.id} size={40} bare />
              {cs && (
                <div className="absolute top-1.5 right-1.5 text-[9px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-1.5 py-0.5 leading-none">{tr.comingSoon}</div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

Object.assign(window, { Home });
