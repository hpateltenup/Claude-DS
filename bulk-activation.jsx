// Bulk Activation — dealer-only batch SIM activation (stub)
//
// Cashiers paste/scan a list of ICCIDs (one per line), pick a plan, optionally
// pre-fill SIM type and number-source defaults, then add the batch to the cart
// as a single line item priced × count. Per-line customer detail collection is
// deferred to post-checkout (carrier portal) for prepaid SIM packs.

function BulkActivation({ tr, carrierId, onCancel, onChangeCarrier, onAdd }) {
  const [carrier, setCarrier] = React.useState(carrierId || null);
  const [iccidText, setIccidText] = React.useState('');
  const [plan, setPlan] = React.useState(null);
  const [simType, setSimType] = React.useState('physical');

  const carrierObj = CARRIERS.find(c => c.id === carrier);
  const plans = carrier ? PLANS[carrier] || [] : [];

  const iccids = iccidText
    .split(/[\n,;\s]+/)
    .map(s => s.replace(/\D/g, ''))
    .filter(s => s.length >= 19 && s.length <= 22);
  const count = iccids.length;
  const valid = !!carrier && !!plan && count > 0;

  const simFee = simType === 'esim' ? 0 : 4.99;
  const actFee = 10.00; // bulk-discounted activation fee
  const planPrice = plan?.price || 0;
  const perLine = planPrice + simFee + actFee;
  const total = perLine * count;

  const step = !carrier ? 1 : (count === 0 ? 2 : (!plan ? 3 : 4));

  const steps = [
    { n: 1, label: 'CARRIER' },
    { n: 2, label: 'SIMS' },
    { n: 3, label: 'PLAN' },
    { n: 4, label: 'REVIEW' },
  ];

  const changeCarrier = () => {
    if (onChangeCarrier) onChangeCarrier();
    else { setCarrier(null); setPlan(null); }
  };

  const commit = () => {
    if (!valid || !carrierObj) return;
    onAdd({
      title: `${carrierObj.name} · Bulk Activation`,
      sub: `${count} × ${plan.name} · ${simType === 'esim' ? 'eSIM' : 'Physical SIM'}`,
      price: total,
      icon: Icon.bulk,
      meta: { carrier: carrierObj, plan, iccids, simType, count, bulk: true },
    });
  };

  return (
    <div>
      <FlowHead
        onBack={onCancel}
        title={tr.bulkActivationTitle}
        sub={tr.bulkActivationDesc}
        step={step}
        steps={steps}
        carrierId={carrier}
        onChangeCarrier={changeCarrier}
        tr={tr}
      />

      <FlowCard>
        {/* STEP 1 — Carrier */}
        {step === 1 && (
          <div className="anim-in">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">Select Carrier</h3>
            <div className="text-[12px] text-text-2 mb-4">Pick the wireless carrier for this batch.</div>
            <div className="grid grid-cols-3 gap-3">
              {CARRIERS.filter(c => !c.paymentOnly).map(c => {
                const cs = c.comingSoon;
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

        {/* STEPS 2+ */}
        {step >= 2 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title="SIM batch" sub="Paste or scan ICCIDs — one per line.">
                <Seg
                  options={[{value:'physical', label:'Physical SIM'}, {value:'esim', label:'eSIM QR'}]}
                  value={simType}
                  onChange={setSimType}
                />
                <FieldLabel className="mt-3.5">ICCIDs ({count} valid)</FieldLabel>
                <textarea
                  value={iccidText}
                  onChange={e => setIccidText(e.target.value)}
                  placeholder={"8901 4104 0000 0000 01\n8901 4104 0000 0000 02\n8901 4104 0000 0000 03"}
                  rows={8}
                  className="w-full px-3.5 py-3 rounded-lg border border-border-soft bg-surface text-[13px] font-mono text-text-1 placeholder:text-text-3 focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all resize-none scroll-thin leading-snug"
                />
                <FieldHint>One ICCID per line. 19–20 digits. Spaces ignored.</FieldHint>
                <div className="mt-3 flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                  <div className="w-9 h-9 rounded-lg bg-qp-sage/15 text-qp-sage grid place-items-center flex-shrink-0">
                    <span className="w-5 h-5 inline-flex">{Icon.scan}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-text-1">Scan a stack</div>
                    <div className="text-[11px] text-text-2">Hold the scanner over each SIM pack — codes append automatically.</div>
                  </div>
                </div>
              </FlowSection>

              <FlowSection num={2} title="Plan & defaults" sub="Applied to every SIM in the batch.">
                {plans.length === 0 ? (
                  <div className="text-[12px] text-text-2">No plans available for this carrier.</div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {plans.slice(0, 6).map(p => (
                      <button key={p.id}
                        onClick={() => setPlan(p)}
                        className={
                          'relative w-full px-3.5 py-2.5 rounded-lg border text-left transition-all flex items-center gap-3 ' +
                          (plan?.id === p.id
                            ? 'bg-highlight border-qp-red shadow-qp-sm'
                            : 'bg-surface border-border-soft hover:border-border-strong')
                        }>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-bold text-text-1 truncate">{p.name}</span>
                            {p.popular && <span className="text-[9px] font-bold uppercase tracking-wider text-qp-red bg-qp-red/10 px-1.5 py-0.5 rounded leading-none">Popular</span>}
                          </div>
                          <div className="text-[11px] text-text-2 truncate mt-0.5">{p.meta}</div>
                        </div>
                        <div className="text-[15px] font-extrabold tracking-tight-3 text-text-1 flex-shrink-0">${p.price.toFixed(0)}</div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Live total */}
                {valid && (
                  <div className="mt-4 bg-surface-2 border border-border-soft rounded-xl p-4 anim-in">
                    <div className="flex justify-between items-baseline text-[11px] text-text-2">
                      <span>{count} × {plan.name}</span>
                      <span className="font-mono tabular-nums">${(planPrice * count).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-baseline text-[11px] text-text-2 mt-1">
                      <span>{count} × activation fee</span>
                      <span className="font-mono tabular-nums">${(actFee * count).toFixed(2)}</span>
                    </div>
                    {simType === 'physical' && (
                      <div className="flex justify-between items-baseline text-[11px] text-text-2 mt-1">
                        <span>{count} × SIM card</span>
                        <span className="font-mono tabular-nums">${(simFee * count).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="border-t border-border-soft mt-2.5 pt-2.5 flex justify-between items-baseline">
                      <span className="text-[13px] font-bold text-text-1">Batch total</span>
                      <span className="text-[18px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">${total.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </FlowSection>
            </FlowGrid>

            <div className="mt-5 flex items-start gap-3 p-3.5 bg-qp-yellow/10 border border-qp-yellow/30 rounded-xl">
              <div className="w-6 h-6 grid place-items-center text-[#8A6A00] flex-shrink-0 mt-0.5">
                <span className="w-5 h-5 inline-flex">{Icon.warning}</span>
              </div>
              <div className="text-[12px] text-text-1 leading-snug">
                <strong className="font-bold">Per-line customer details</strong> aren't captured here. The dealer uploads them to the {carrierObj?.name || 'carrier'} portal after checkout, or the customer self-registers during SIM activation.
              </div>
            </div>
          </div>
        )}

        {step >= 2 && (
          <FlowFooter>
            <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
            <div className="flex-1" />
            <BtnPrimary disabled={!valid} onClick={() => { commit(); onCancel(); }}>
              {valid ? `Add ${count} lines · $${total.toFixed(2)}` : 'Add to cart'}
            </BtnPrimary>
          </FlowFooter>
        )}
      </FlowCard>
    </div>
  );
}

Object.assign(window, { BulkActivation });
