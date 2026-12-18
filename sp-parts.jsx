// Spectrum Service Payment — sub-blocks: Purchase Details summary, promo slot, Access Denied,
// legacy /confirmation reference, Flows (tweaks) panel (same control as GenMobile Account Lookup).

function SPDevNote({ children }) {
  return <div className="rounded-lg border border-dashed border-border-strong bg-surface px-3 py-2 text-[11px] text-text-2 leading-snug"><span className="font-mono font-semibold text-text-3 mr-1.5">DEV NOTE</span>{children}</div>;
}

// Summary — same box + SPRow rhythm as the Ultra / Quick Pay review summary.
function SPPurchaseDetails({ T, plan, payment, fee, total }) {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4" aria-live="polite">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">{T('purchase')}</div>
      {!plan ? (
        <div className="text-[13px] text-text-2 py-4 text-center">{T('noItems')}</div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex justify-between items-start gap-4 text-[12px] text-text-2"><span>{T('saleType')}</span><span className="font-semibold text-text-1 text-right">{T('svcPayment')}</span></div>
          <div className="flex justify-between items-start gap-4 text-[12px] text-text-2"><span>{T('planName')}</span><span className="font-semibold text-text-1 text-right">{plan.name}</span></div>
          <SPRow label={T('payment')} value={<span className="font-mono tabular-nums">{spMoney(payment)}</span>} />
          <SPRow label={T('fee')} value={<span className="font-mono tabular-nums">{spMoney(fee)}</span>} />
          <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={T('total')} value={<span className="font-mono tabular-nums">{spMoney(total)}</span>} big /></div>
        </div>
      )}
    </div>
  );
}

// NEW PATTERN (spec-flagged): promo banner placeholder slot — legacy SpifdSmallBanner lives in an
// external library, so only an empty labelled slot is shown under the summary on 04 Review.
function SPPromoSlot({ T }) {
  return (
    <div className="rounded-xl border border-dashed border-border-strong bg-surface-2 min-h-[88px] grid place-items-center px-4 text-center" role="img" aria-label={T('promo')}>
      <span className="text-[11.5px] font-semibold text-text-3">{T('promo')}</span>
    </div>
  );
}

function SPAccessDenied({ T }) {
  return (
    <div className="py-12 flex flex-col items-center text-center anim-in" role="alert">
      <span className="w-14 h-14 rounded-2xl grid place-items-center mb-4 text-qp-red" style={{ background: 'rgba(185,35,29,0.08)' }}><span className="w-7 h-7 inline-flex">{Icon.shield}</span></span>
      <h3 className="text-[20px] font-extrabold tracking-[0.04em] text-text-1 m-0">{T('adTitle')}</h3>
      <p className="text-[13px] text-text-1 mt-2 mb-0 max-w-[46ch]">{T('ad1')}</p>
      <p className="text-[13px] text-text-2 mt-1 mb-0 max-w-[46ch]">{T('ad2')}</p>
    </div>
  );
}

// Legacy path A /confirmation — reference only, opened from Tweaks. Uses the GenMobile drawer shell.
function SPLegacyConfirmation({ T, plan, total, fee, onClose }) {
  const btn = 'h-10 px-4 rounded-xl border border-border-soft bg-surface text-[12.5px] font-semibold text-text-2 opacity-60 cursor-not-allowed';
  return (
    <GMDialog title="Legacy reference · /confirmation" icon={Icon.receipt} onClose={onClose} width={480} labelId="sp-legacy-title">
      <div className="flex flex-col gap-4">
        <SPDevNote>Legacy path A only. Not part of the shipped flow — the shared cart owns confirmation and receipt.</SPDevNote>
        <div className="rounded-xl border border-border-soft p-4">
          <div className="text-[15px] font-bold tracking-tight-2 text-text-1 mb-3">Payment Confirmation</div>
          <div className="space-y-1.5">
            <SPRow label="Rt2 Confirmation" value={<span className="font-mono">confirmationId</span>} />
            <SPRow label="Payment Amount" value={<span className="font-mono tabular-nums">{spMoney(total)}</span>} />
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button type="button" disabled className={btn}>New Payment</button>
            <button type="button" disabled className={btn}>Print Receipt in English</button>
            <button type="button" disabled className={btn}>Print Receipt in Spanish</button>
          </div>
        </div>
        <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
          <SPRow label="Sale Type" value="Service Payment" />
          <SPRow label="Plan Name" value={plan ? plan.name : '—'} />
          <SPRow label="Plan Cost" value={<span className="font-mono tabular-nums">{spMoney(Math.max(0, total - fee))}</span>} />
          {fee > 0 && <SPRow label="Product Fee" value={<span className="font-mono tabular-nums">{spMoney(fee)}</span>} />}
          <SPRow label="Total Payment" value={<span className="font-mono tabular-nums">{spMoney(total)}</span>} />
          <SPRow label="Amount Received" value="—" />
          <SPRow label="Change Due" value="—" />
        </div>
      </div>
    </GMDialog>
  );
}

function SPFlowsPanel({ tw, setTw, onClose, onReset }) {
  const s = (k) => (v) => setTw(k, v);
  const o = (...pairs) => pairs.map(([value, label]) => ({ value, label }));
  return (
    <div role="dialog" aria-label="Spectrum Service Payment flows" className="absolute bottom-[70px] right-4 z-[1001] w-[350px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">Spectrum flows</h5>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onReset} aria-label="Reset all flow options to the normal flow" title="Reset to normal flow"
            className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
          <button onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <div className="rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test values">
          {[['Account Number', SP_MOCK_FORM.acct], ['ZIP Code', SP_MOCK_FORM.zip], ['First / Last', SP_MOCK_FORM.first + ' ' + SP_MOCK_FORM.last]].map(([k, v]) => (
            <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
          ))}
        </div>

        <GMGroup>Review</GMGroup>
        <GMFlagRow first on={tw.showAnnot !== false} onChange={s('showAnnot')} title="Show flag labels" note="Dashed Flag Register tags next to conditional elements. Design-review only." />

        <GMGroup>Flags + env</GMGroup>
        <GMFlagRow first on={tw.invoiceFlag} onChange={s('invoiceFlag')} title="UseInvoiceFlowForSpectrumActivations" note="Legacy: On = Submit Order → cart; Off = inline pay (path A). QPAY POS: stepper always ends in Send to Cart." />

        <GMGroup>Lookup</GMGroup>
        <GMRow first title="Search gate" note="V15 — Enabled fills the mock account so Search unlocks.">
          <GMSeg label="Search gate" options={o(['disabled', 'Disabled'], ['enabled', 'Enabled'])} value={tw.searchGate} onChange={s('searchGate')} />
        </GMRow>
        <GMRow title="Lookup result (E2)" note="Products → 03 Plan · 0 after country filter → stay on 02 · Error with / without detail (ER2).">
          <GMSeg label="Lookup result" options={o(['products', 'Products'], ['zero', '0 prod.'], ['errDetail', 'Err+detail'], ['errNone', 'Err'])} value={tw.lookup} onChange={s('lookup')} />
        </GMRow>

        <GMGroup>Plan + Review</GMGroup>
        <GMRow first title="Plan denomination" note="BR3 — Fixed hides Enter Amount (Mock Plan A); Open-amount shows it (Mock Plan B / C).">
          <GMSeg label="Plan denomination" options={o(['fixed', 'Fixed'], ['open', 'Open-amount'])} value={tw.planType} onChange={s('planType')} />
          {tw.planType === 'fixed' && <div className="mt-2"><SPDevNote>Legacy payload sends Amount = 0 for fixed plans, while cart unitPrice = maxValue + fee. Confirm with backend before build.</SPDevNote></div>}
        </GMRow>
        <GMRow title="Amount" note="Open-amount only — drives Total and the V16 message.">
          <GMSeg label="Amount" options={o(['empty', 'Empty'], ['valid', 'Valid'], ['out', 'Out of range'])} value={tw.amount} onChange={s('amount')} />
        </GMRow>
        <GMRow title="Fee" note="Fee row and Total (BR4).">
          <GMSeg label="Fee" options={o(['gt0', '> 0'], ['zero', '0'])} value={tw.fee} onChange={s('fee')} />
        </GMRow>
        <GMRow title="Promo banner slot" note="Placeholder slot under the summary on 04 Review.">
          <GMSeg label="Promo banner slot" options={o(['shown', 'Shown'], ['hidden', 'Hidden'])} value={tw.promo} onChange={s('promo')} />
        </GMRow>
      </div>
    </div>
  );
}

Object.assign(window, { SPDevNote, SPPurchaseDetails, SPPromoSlot, SPAccessDenied, SPLegacyConfirmation, SPFlowsPanel });
