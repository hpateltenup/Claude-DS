// Carrier Hub — entry point for all services scoped to a single carrier (Tailwind)

function CarrierHub({ tr, carrierId, dealer, onBack, onPickService }) {
  const carrier = CARRIERS.find(c => c.id === carrierId);
  if (!carrier) return null;

  // Carrier-applicable services — same order & design as Home screen.
  // Bulk Activation is dealer-gated (only some dealers can do batch SIM
  // activations). Bill Pay is carrier-agnostic and lives on home only.
  const services = [
    { id: 'activation',    title: tr.activationTitle,     desc: tr.activationDesc,     icon: Icon.activate, accent: 'yellow', hint: '⏎ F2' },
    { id: 'quickpay',      title: tr.refillTitle,        desc: tr.quickPaymentDesc,  icon: Icon.refill,   accent: 'red',    hint: 'F3' },
    { id: 'accountLookup', title: tr.accountLookupTitle, desc: tr.accountLookupDesc, icon: Icon.lookup,   accent: 'black',  hint: 'F4' },
    { id: 'simSwap',       title: tr.simSwapTitle,       desc: tr.simSwapDesc,       icon: Icon.sim,      accent: 'moss',   hint: 'F5', comingSoon: true },
    { id: 'plan',          title: tr.planChangeTitle,    desc: tr.planChangeDesc,    icon: Icon.plan,     accent: 'orange', hint: 'F6' },
    ...(dealer?.bulkActivation ? [
    { id: 'bulkActivation',title: tr.bulkActivationTitle, desc: tr.bulkActivationDesc, icon: Icon.bulk,     accent: 'sage',   hint: 'F7', comingSoon: carrierId === 'cricket' },
    ] : []),
  ];

  return (
    <div>
      {/* Simple header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="w-10 h-10 grid place-items-center rounded-xl bg-surface border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong transition-colors flex-shrink-0">
          <span className="w-[18px] h-[18px] inline-flex">{Icon.back}</span>
        </button>

        <div className="flex-1 min-w-0">
          <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0">{carrier.name}</h2>
          <div className="text-[13px] text-text-2 mt-1">{tr.hubHelper}</div>
        </div>

        <div className="h-9 flex-shrink-0 flex items-center">
          <CarrierLogo id={carrier.id} size={36} bare />
        </div>
      </div>

      {/* Services — same pattern as "Select carrier" screen in Activation */}
      <FlowCard>
        <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">{tr.hubSelectService}</h3>
        <div className="text-[12px] text-text-2 mb-4">{tr.hubHelper}</div>
        <div className="grid grid-cols-3 gap-3">
          {services.map(s => {
            const a = TILE_ACCENTS[s.accent];
            const cs = s.comingSoon;
            return (
              <button key={s.id}
                onClick={() => { if (!cs) onPickService(s.id, carrier.id); }}
                aria-disabled={cs || undefined}
                className={`group relative bg-surface border border-border-soft rounded-2xl p-5 text-left transition-all ${cs ? 'opacity-60 cursor-not-allowed' : 'hover:-translate-y-0.5 hover:shadow-qp-md hover:border-border-strong'}`}>
                <div className={`w-11 h-11 rounded-xl grid place-items-center mb-3.5 ${a.bg} ${a.fg} ring-2 ring-transparent transition-all ${cs ? '' : a.ring}`}>
                  <span className="w-[22px] h-[22px] inline-flex">{s.icon}</span>
                </div>
                <h4 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{s.title}</h4>
                <p className="text-[12px] text-text-2 mt-1 mb-0 leading-snug">{s.desc}</p>
                {cs ? (
                  <div className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-2 py-0.5">{tr.comingSoon}</div>
                ) : (
                  <div className="absolute top-4 right-4 text-[10px] font-mono font-semibold text-text-3 bg-surface-2 border border-border-soft rounded px-1.5 py-0.5">{s.hint}</div>
                )}
              </button>
            );
          })}
        </div>
      </FlowCard>
    </div>
  );
}

Object.assign(window, { CarrierHub });
