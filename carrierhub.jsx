// Carrier Hub — entry point for all services scoped to a single carrier (Tailwind)

function CarrierHub({ tr, carrierId, dealer, items = [], onBack, onPickService, onSmEntry }) {
  const carrier = CARRIERS.find(c => c.id === carrierId);
  // Simple Mobile tweaks store (flag SimpleMobileHotsPotIsEnabled lives there).
  const [smTw, setSmTw] = (window.useSmTw || (() => [{}, () => {}]))();
  // Tracfone feature flags store (tf-lookup.jsx): a tile is hidden when its flag is off (a flag error = off).
  const [tfFl, setTfFl] = (window.useTfFlags || (() => [{}, () => {}]))();
  if (!carrier) return null;

  // Carrier-applicable services — same order & design as Home screen.
  // Bulk Activation is dealer-gated (only some dealers can do batch SIM
  // activations). Bill Pay is carrier-agnostic and lives on home only.
  // GenMobile — 7 services. Activation is dealer-gated; Add-ons only when the
  // service products response contains add-ons.
  const es = tr === t.es;
  // A Simple Mobile item already in the cart blocks every Simple Mobile tile (Tweaks · Pending item in cart mocks one).
  const smPending = carrierId === 'simple' && (items.some(i => i.meta && i.meta.sm) || !!smTw.pendingCart);
  // Hotspot Activation tile — legacy flag SimpleMobileHotsPotIsEnabled (spec §4): on = tile with the "NEW" chip; off = hidden.
  const smHotspot = carrierId === 'simple' && smTw.hotspotFlag !== false;
  const services = carrierId === 'genmobile' ? [
    ...(dealer?.genmobileActivation !== false ? [{ id: 'activation', title: tr.activationTitle, desc: tr.activationDesc, icon: Icon.activate, accent: 'yellow', hint: 'F2' }] : []),
    { id: 'quickpay',      title: tr.refillTitle,        desc: tr.quickPaymentDesc,  icon: Icon.refill, accent: 'red',    hint: 'F3' },
    { id: 'accountLookup', title: tr.accountLookupTitle, desc: tr.accountLookupDesc, icon: Icon.lookup, accent: 'black',  hint: 'F4' },
    { id: 'simSwap',       title: tr.simSwapTitle,       desc: tr.simSwapDesc,       icon: Icon.sim,    accent: 'moss',   hint: 'F5' },
    { id: 'plan',          title: tr.planChangeTitle,    desc: tr.planChangeDesc,    icon: Icon.plan,   accent: 'orange', hint: 'F6' },
    { id: 'addons', title: tr.addonsTitle, desc: tr.addonsDesc, icon: Icon.puzzle, accent: 'sage', hint: 'F7' },
    { id: 'numberChange',  title: tr.numberChangeTitle, desc: tr.numberChangeDesc, icon: Icon.phone, accent: 'black', hint: 'F8' },
  ] : carrierId === 'simple' ? [
    { id: 'activation', title: tr.activationTitle, desc: tr.activationDesc, icon: Icon.activate, accent: 'yellow', hint: 'F2', blocked: smPending },
    { id: 'quickpay', title: tr.refillTitle, desc: tr.quickPaymentDesc, icon: Icon.refill, accent: 'red', hint: 'F3', blocked: smPending },
    { id: 'accountLookup', title: tr.accountLookupTitle, desc: tr.accountLookupDesc, icon: Icon.lookup, accent: 'black', hint: 'F4', blocked: smPending },
    // Add Line — its own tile, same as the reference Cricket hub. Opens the same LOOKUP + VERIFY as Account Lookup, then the
    // Add Line flow for that account (legacy adds a line only after lookup + VERIFY). A new account = New Line Activation.
    { id: 'addLine', title: tr.addLineTitle, desc: tr.addLineDesc, icon: Icon.plus, accent: 'moss', hint: 'F5', blocked: smPending },
    { id: 'simSwap', title: tr.simSwapTitle, desc: smT('Move the line to a new SIM'), icon: Icon.sim, accent: 'moss', hint: 'F6', blocked: smPending },
    { id: 'plan', title: tr.planChangeTitle, desc: tr.planChangeDesc, icon: Icon.plan, accent: 'orange', hint: 'F7', blocked: smPending },
    ...(smHotspot ? [{ id: 'hotspot', title: es ? 'Activación de Hotspot' : 'Hotspot Activation', desc: es ? 'Active un dispositivo de hotspot móvil compatible. Solo IMEIs elegibles — planes de solo datos con cobertura 5G nacional.' : 'Activate a compatible mobile hotspot device. Eligible IMEIs only — data-only plans with Nationwide 5G coverage.', icon: Icon.wifi, accent: 'sage', hint: 'F8', badge: es ? 'Nuevo' : 'New', blocked: smPending }] : []),
    // Same tiles as the reference design's Simple Mobile hub.
    { id: 'numberChange', title: tr.numberChangeTitle, desc: tr.numberChangeDesc, icon: Icon.phone, accent: 'red', hint: 'F9', blocked: smPending },
    { id: 'upgrade', title: es ? 'Actualizar dispositivo' : 'Upgrade Device', desc: 'Move the line to a new device', icon: <i className="pi pi-mobile text-[20px] leading-none" aria-hidden="true"></i>, accent: 'sage', hint: 'F10', blocked: smPending },
  ] : carrierId === 'charter' ? [
    { id: 'quickpay', title: tr.refillTitle, desc: tr === t.es ? 'Pague una factura de Spectrum' : 'Pay a Spectrum bill', icon: Icon.refill, accent: 'red', hint: 'F3' },
  ] : carrierId === 'verizon' ? [
    { id: 'activation',    title: tr.activationTitle,    desc: tr.activationDesc,    icon: Icon.activate, accent: 'yellow', hint: '⏎ F2' },
    { id: 'accountLookup', title: tr.accountLookupTitle, desc: tr.accountLookupDesc, icon: Icon.lookup,   accent: 'black',  hint: 'F4' },
    { id: 'quickpay',      title: tr.refillTitle,        desc: tr.quickPaymentDesc,  icon: Icon.refill,   accent: 'red',    hint: 'F3', comingSoon: true },
    { id: 'simSwap',       title: tr.simSwapTitle,       desc: tr.simSwapDesc,       icon: Icon.sim,      accent: 'moss',   hint: 'F5', comingSoon: true },
    { id: 'plan',          title: tr.planChangeTitle,    desc: tr.planChangeDesc,    icon: Icon.plan,     accent: 'orange', hint: 'F6', comingSoon: true },
  ] : carrierId === 'tracfone' ? [
    // Tracfone — same tiles and order pattern as Simple Mobile. No Quick Pay (no payment without verification); Make
    // Payment and Reactivate live in Account Lookup. Add a Device, Change SIM, Change Plan, Upgrade Phone start with the
    // same LOOKUP + VERIFY as Account Lookup. Change SIM / Change Plan / Upgrade Phone hide when their flag is off.
    { id: 'activation',    title: tr.activationTitle,    desc: tr.activationDesc,    icon: Icon.activate, accent: 'yellow', hint: 'F2' },
    { id: 'accountLookup', title: tr.accountLookupTitle, desc: tr.accountLookupDesc, icon: Icon.lookup,   accent: 'black',  hint: 'F4' },
    { id: 'addDevice',     title: 'Add a Device',        desc: 'Add a smartphone or internet line to the account', icon: Icon.plus, accent: 'moss', hint: 'F5' },
    ...(tfFl.fSim !== false ? [{ id: 'simChange', title: 'Change SIM', desc: 'Move the line to a new SIM', icon: Icon.sim, accent: 'moss', hint: 'F6' }] : []),
    ...(tfFl.fChangePlan !== false ? [{ id: 'plan', title: tr.planChangeTitle, desc: tr.planChangeDesc, icon: Icon.plan, accent: 'orange', hint: 'F7' }] : []),
    ...(tfFl.fUpgrade !== false ? [{ id: 'upgrade', title: 'Upgrade Phone', desc: 'Move the line to a new device', icon: <i className="pi pi-mobile text-[20px] leading-none" aria-hidden="true"></i>, accent: 'sage', hint: 'F8' }] : []),
    // Broadband (home internet activation) — legacy landing card, flag TracfoneByVzInternetIsEnabled (hidden when off).
    ...(tfFl.fInternet !== false ? [{ id: 'broadband', title: 'Broadband', desc: 'Set up a TracFone home broadband line', icon: Icon.wifi, accent: 'sage', hint: 'F9' }] : []),
  ] : carrierId === 'ultra' ? [
    { id: 'quickpay', title: tr.refillTitle, desc: tr.quickPaymentDesc, icon: Icon.refill, accent: 'red', hint: 'F3' },
  ] : [
    { id: 'activation',    title: tr.activationTitle,     desc: tr.activationDesc,     icon: Icon.activate, accent: 'yellow', hint: '⏎ F2' },
    { id: 'quickpay',      title: tr.refillTitle,        desc: tr.quickPaymentDesc,  icon: Icon.refill,   accent: 'red',    hint: 'F3' },
    { id: 'accountLookup', title: tr.accountLookupTitle, desc: tr.accountLookupDesc, icon: Icon.lookup,   accent: 'black',  hint: 'F4' },
    ...(carrierId === 'cricket'
      ? [{ id: 'addLine', title: tr.addLineTitle, desc: tr.addLineDesc, icon: Icon.plus, accent: 'moss', hint: 'F5' }]
      : [{ id: 'simSwap', title: tr.simSwapTitle, desc: tr.simSwapDesc, icon: Icon.sim, accent: 'moss', hint: 'F5', comingSoon: true }]),
    { id: 'plan',          title: tr.planChangeTitle,    desc: tr.planChangeDesc,    icon: Icon.plan,     accent: 'orange', hint: 'F6' },
    ...(carrierId === 'cricket'
      ? [{ id: 'addons', title: tr.addonsTitle, desc: tr.addonsDesc, icon: Icon.puzzle, accent: 'sage', hint: 'F7' }]
      : (dealer?.bulkActivation ? [{ id: 'bulkActivation', title: tr.bulkActivationTitle, desc: tr.bulkActivationDesc, icon: Icon.bulk, accent: 'sage', hint: 'F7' }] : [])),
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
        {smPending && <div className="mb-4">{React.createElement(window.QpayDesignSystem_d083ea.VMessage, { severity: 'warn' }, es ? 'Complete o borre la transacción pendiente en su carrito antes de iniciar una nueva.' : 'Please complete or clear the pending transaction in your cart before starting a new one.')}</div>}
        <div className={'grid gap-3 ' + (services.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
          {services.map(s => {
            const a = TILE_ACCENTS[s.accent];
            const cs = s.comingSoon || s.blocked;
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
                {s.comingSoon ? (
                  <div className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-2 py-0.5">{tr.comingSoon}</div>
                ) : s.blocked ? null : s.badge ? (
                  <div className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-2 py-0.5">{s.badge}</div>
                ) : (
                  <div className="absolute top-4 right-4 text-[10px] font-mono font-semibold text-text-3 bg-surface-2 border border-border-soft rounded px-1.5 py-0.5">{s.hint}</div>
                )}
              </button>
            );
          })}
        </div>
      </FlowCard>
      {carrierId === 'tracfone' && window.TF_FLAG_ROWS && (
        <TwSection title="Tracfone">
          {TF_FLAG_ROWS.map(([title, k, hint]) => <GenTwToggle key={k} title={title} hint={hint} on={tfFl[k] !== false} onClick={() => setTfFl(k, tfFl[k] === false)} />)}
        </TwSection>
      )}
      {carrierId === 'simple' && window.SmTwPanel && (
        <SmTwPanel title="Simple Mobile">
          <SmTwHead>Feature flags</SmTwHead>
          <GenTwToggle title="SimpleMobileHotsPotIsEnabled" hint="On shows the Hotspot Activation tile (with the NEW chip). Off hides it and the other tiles fill the grid."
            on={smTw.hotspotFlag !== false} onClick={() => setSmTw('hotspotFlag', smTw.hotspotFlag === false)} />
          {window.SmAddLineTw && <SmAddLineTw onEntry={onSmEntry} />}
        </SmTwPanel>
      )}
    </div>
  );
}

Object.assign(window, { CarrierHub });
