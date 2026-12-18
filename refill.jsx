// Refill flow — Carrier → Phone entry → Plan → Confirm (Tailwind)
// Mirrors the Activation wizard's carrier-first pattern: the cashier picks
// the carrier explicitly before entering the phone number. If a carrier
// is pre-selected (e.g. coming from a Carrier Hub link), step 1 is skipped.

function Refill({ tr, carrierId, planId, title, sub, onCancel, onChangeCarrier, onAdd }) {
  const [carrier, setCarrier] = React.useState(carrierId || null);
  const [phone, setPhone] = React.useState('');
  const [plan, setPlan] = React.useState(null);

  // Step model: 1 CARRIER · 2 PHONE · 3 PLAN · 4 CONFIRM
  const step = !carrier ? 1 : (phone.length < 10 ? 2 : (!plan ? 3 : 4));

  React.useEffect(() => {
    if (planId && carrierId) {
      const p = (PLANS[carrierId] || []).find(x => x.id === planId);
      if (p) setPlan(p);
    }
  }, [planId, carrierId]);

  // Clear plan if carrier changes
  React.useEffect(() => { setPlan(null); }, [carrier]);

  const press = (k) => {
    if (k === 'clr') { setPhone(''); return; }
    if (k === 'del') setPhone(p => p.slice(0, -1));
    else if (phone.length < 10) setPhone(p => p + k);
  };

  const fmtPhone = (n) => {
    const p = n.padEnd(10, '•');
    return `(${p.slice(0,3)}) ${p.slice(3,6)}-${p.slice(6,10)}`;
  };

  const carrierObj = CARRIERS.find(c => c.id === carrier);
  const plans = carrier ? PLANS[carrier] || [] : [];

  const add = () => {
    if (!plan || !carrierObj) return;
    onAdd({
      title: `${carrierObj.name} · ${plan.name}`,
      sub: fmtPhone(phone),
      price: plan.price,
      icon: Icon.refill,
      meta: { carrier: carrierObj, plan, phone },
    });
  };

  // If the user picks a different carrier mid-flow from the chip, send them
  // back through the carrier hub (same behavior as Activation). If we're the
  // root entry point (no onChangeCarrier prop), just reset locally.
  const changeCarrier = () => {
    if (onChangeCarrier) onChangeCarrier();
    else { setCarrier(null); setPhone(''); setPlan(null); }
  };

  return (
    <div>
      <FlowHead
        onBack={onCancel}
        title={title || tr.refillTitle}
        sub={sub || tr.refillDesc}
        step={step}
        steps={[
          { n: 1, label: 'CARRIER' },
          { n: 2, label: 'PHONE' },
          { n: 3, label: 'PLAN' },
          { n: 4, label: 'CONFIRM' },
        ]}
        carrierId={carrier}
        onChangeCarrier={changeCarrier}
        tr={tr}
      />

      <FlowCard>
        {/* STEP 1 — Carrier selection (mirrors Activation step 1) */}
        {step === 1 && (
          <div className="anim-in">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">Select Carrier</h3>
            <div className="text-[12px] text-text-2 mb-4">Pick the wireless carrier for this refill.</div>
            <div className="grid grid-cols-3 gap-3">
              {CARRIERS.map(c => {
                const cs = c.comingSoon || c.id === 'spectrum' || c.id === 'tracfone';
                return (
                  <button key={c.id}
                    onClick={() => { if (!cs) setCarrier(c.id); }}
                    aria-disabled={cs || undefined}
                    className={
                      'relative p-5 rounded-xl border bg-surface text-left transition-all flex flex-col items-center justify-center gap-2 min-h-[120px] ' +
                      (cs
                        ? 'border-border-soft opacity-50 cursor-not-allowed grayscale'
                        : 'border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')
                    }>
                    <CarrierLogo id={c.id} size={40} bare />
                    <div className="text-[11px] text-text-2">{(PLANS[c.id] || []).length} prepaid plans</div>
                    {cs && (
                      <div className="absolute top-2 right-2 text-[9px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-1.5 py-0.5 leading-none">{tr.comingSoon}</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEPS 2+ — Phone entry / plan picker / confirm */}
        {step >= 2 && (
          <div className="anim-in">
            {/* Phone entry */}
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div>
                <div className="bg-surface-2 border border-border-soft rounded-2xl p-5">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{tr.enterPhone}</div>
                  <div className="font-mono text-[34px] font-bold tabular-nums tracking-tight-3 text-text-1 flex items-center gap-1">
                    <span className={phone.length === 0 ? 'text-text-3' : ''}>{fmtPhone(phone)}</span>
                    {phone.length < 10 && <span className="inline-block w-0.5 h-7 bg-qp-red animate-pulse ml-1" />}
                  </div>
                </div>

                {phone.length === 10 && carrierObj && (
                  <div className="mt-4 bg-surface border border-border-soft rounded-xl px-4 py-3 anim-in space-y-2">
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-text-2">{tr.carrierLabel}</span>
                      <span className="inline-flex items-center gap-2 px-2.5 py-1 bg-surface-2 border border-border-soft rounded-full text-[12px] font-semibold text-text-1">
                        <span className="w-2 h-2 rounded-full" style={{background: carrierObj.color}} />
                        {carrierObj.name}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-text-2">{tr.lineStatus}</span>
                      <strong className="text-qp-sage font-semibold">● Active</strong>
                    </div>
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-text-2">{tr.customer}</span>
                      <strong className="text-text-1 font-semibold">Jorge M.</strong>
                    </div>
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-text-2">Last refill</span>
                      <strong className="text-text-1 font-semibold">Mar 18, 2026 · $40</strong>
                    </div>
                  </div>
                )}
              </div>

              {/* Keypad */}
              <div className="grid grid-cols-3 gap-2 w-[260px]">
                {['1','2','3','4','5','6','7','8','9','clr',0,'del'].map((k, i) => {
                  if (k === 'clr') return <KeypadClearKey key={i} onClick={() => press('clr')} disabled={!phone} />;
                  if (k === 'del') return (
                    <button key={i}
                      onClick={() => press('del')}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all">
                      <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
                    </button>
                  );
                  return (
                    <button key={i}
                      onClick={() => press(String(k))}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all">
                      {k}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Plans */}
            {phone.length === 10 && (
              <div className="mt-7 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{tr.selectPlan}</div>
                <div className="grid grid-cols-4 gap-3">
                  {plans.map(p => (
                    <button key={p.id}
                      onClick={() => setPlan(p)}
                      className={
                        'relative p-4 rounded-xl border text-left transition-all ' +
                        (plan?.id === p.id
                          ? 'bg-highlight border-qp-red shadow-qp-md'
                          : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')
                      }>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold text-text-1">{p.name}</span>
                        {p.popular && <span className="text-[9px] font-bold uppercase tracking-wider text-qp-red bg-qp-red/10 px-1.5 py-0.5 rounded">Popular</span>}
                      </div>
                      <div className="text-[11px] text-text-2 mt-1">{p.meta}</div>
                      <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 mt-2">${p.price.toFixed(0)}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            {plan && (
              <div className="flex justify-end items-center gap-2.5 mt-6 anim-in">
                <button
                  onClick={onCancel}
                  className="h-11 px-5 rounded-xl text-[13px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">
                  {tr.back}
                </button>
                <button
                  onClick={add}
                  className="h-11 px-6 rounded-xl bg-qp-red text-white text-[13px] font-bold shadow-qp-btn hover:brightness-95 active:translate-y-px transition-all">
                  {tr.continue} · Add ${plan.price.toFixed(2)}
                </button>
              </div>
            )}
          </div>
        )}
      </FlowCard>
    </div>
  );
}

Object.assign(window, { Refill });
