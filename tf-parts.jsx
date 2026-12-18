// Tracfone Activation — shared bits: inline status message, plan skeleton, Tweaks panel (spec table only).

function TFMsg({ severity = 'info', title, children, icon }) {
  const tone = {
    success: { box: 'bg-qp-sage/10 border-qp-sage/30', dot: 'bg-qp-sage text-white', ic: Icon.check },
    error: { box: 'bg-qp-red/[0.07] border-qp-red/30', dot: 'bg-qp-red text-white', ic: Icon.warning },
    warn: { box: 'bg-qp-yellow/[0.12] border-qp-yellow/40', dot: 'bg-qp-yellow text-white', ic: Icon.warning },
    info: { box: 'bg-surface border-border-soft', dot: 'bg-surface-2 text-text-2 border border-border-soft', ic: Icon.info },
  }[severity];
  return (
    <div role={severity === 'error' ? 'alert' : 'status'} className={'flex items-start gap-2.5 border rounded-lg p-3 anim-in ' + tone.box}>
      <span className={'w-7 h-7 rounded-full grid place-items-center flex-shrink-0 ' + tone.dot}><span className="w-4 h-4 inline-flex">{icon || tone.ic}</span></span>
      <div className="min-w-0 pt-0.5">
        {title && <div className="text-[13px] font-semibold text-text-1">{title}</div>}
        {children && <div className={'text-[11.5px] text-text-2 leading-snug' + (title ? ' mt-0.5' : '')}>{children}</div>}
      </div>
    </div>
  );
}

function TFPlanSkeleton() {
  return (
    <div className="rounded-2xl border border-border-soft bg-surface overflow-hidden h-[232px] animate-pulse" aria-hidden="true">
      <div className="h-[52px] bg-surface-2 border-b border-border-soft"></div>
      <div className="p-4 flex flex-col gap-2.5"><div className="h-3 rounded bg-surface-2 w-4/5"></div><div className="h-3 rounded bg-surface-2 w-3/5"></div><div className="h-3 rounded bg-surface-2 w-2/5"></div></div>
    </div>
  );
}

const TFGroup = ({ children }) => <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-red mt-4 mb-1.5">{children}</div>;
const TFRow = ({ title, note, children, first }) => (
  <div className={first ? '' : 'border-t border-border-soft mt-2 pt-2.5'}>
    <div className="text-[12px] font-semibold text-text-1">{title}</div>
    {note && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{note}</div>}
    {children}
  </div>
);

function TFFlowsPanel({ tw, onPath, onIdType, onEsnNet, onSim, onNumber, onEstimate, onFailure, onClose, onReset, onAnnot }) {
  const o = (...pairs) => pairs.map(([value, label]) => ({ value, label }));
  const Seg = window.GMSeg;
  const drag = window.useFlowPanelDrag();
  return (
    <div ref={drag.ref} style={drag.style} role="dialog" aria-label="Tracfone Activation flows" className="absolute bottom-[70px] right-4 z-[1001] w-[350px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">Tracfone Activation flows</h5>
        <div className="flex items-center gap-1.5">
          {drag.handle}
          <button type="button" onClick={onReset} title="Reset to normal flow" className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
          <button type="button" onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <div className="rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Mock values">
          {[['IMEI · branded', TF_MOCK.imeiBranded], ['IMEI · BYOP', TF_MOCK.imeiByop], ['ESN', TF_MOCK.esn], ['ZIP', TF_MOCK.zip], ['SIM', TF_MOCK.sim], ['Email', TF_MOCK.email], ['PIN', TF_MOCK.pin], ['Port phone', tfFmtPhone(TF_MOCK.portPhone)]].map(([k, v]) => (
            <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
          ))}
        </div>

        <TFGroup>Review</TFGroup>
        <window.GMFlagRow first on={!!tw.showAnnot} onChange={onAnnot} title="Show flag labels" note="Dashed state tags beside conditional elements. Design-review only." />

        <TFGroup>Device path</TFGroup>
        <TFRow first title="Device path" note="Picked unit vs typed IMEI · E3 New + Smartphone (branded) or NotFound (BYOP). BYOP removes DEVICE SETUP.">
          <Seg label="Device path" options={o(['inventory', 'Inventory pick'], ['branded', 'Manual branded'], ['byop', 'Manual BYOP'])} value={tw.path} onChange={onPath} />
        </TFRow>

        <TFRow title="Entry tab" note="IMEI (from inventory) search vs ESN plain 15–18 digit box. ESN hides SIM until ZIP is valid.">
          <Seg label="Entry tab" options={o(['imei', 'IMEI'], ['esn', 'ESN'])} value={tw.idType} onChange={onIdType} />
        </TFRow>
        {tw.idType === 'esn' && (
          <TFRow title="ESN network" note="Network named in the 'Device verified' message on Device Setup.">
            <Seg label="ESN network" options={o(['Verizon', 'Verizon'], ['AT&T', 'AT&T'], ['T-Mobile', 'T-Mobile'])} value={tw.esnNetwork} onChange={onEsnNet} />
          </TFRow>
        )}

        <TFGroup>SIM type</TFGroup>
        <TFRow first title="SIM type" note="SIM fields shown or hidden · eSIM pill · review SIM value · eligibility result line.">
          <Seg label="SIM type" options={o(['psim', 'pSIM'], ['esim', 'eSIM'])} value={tw.simType} onChange={onSim} />
        </TFRow>

        <TFGroup>Number type</TFGroup>
        <TFRow first title="Number type" note="Port-In → Device Setup cards ③④⑤, 48-hour banner from Plan onward, E10 Action = Port.">
          <Seg label="Number type" options={o(['new', 'New Number'], ['port', 'Port-In'])} value={tw.numberType} onChange={onNumber} />
        </TFRow>

        <TFGroup>Estimate response</TFGroup>
        <TFRow first title="Estimate" note="productOrderItems[0] on plan select · Due today = base + tax − discount + Σ fees.">
          <Seg label="Estimate" options={o(['tax', 'Tax only'], ['discount', 'Discount'], ['fees', 'Fees'])} value={tw.estimate} onChange={onEstimate} />
        </TFRow>

        <TFGroup>Failure scenarios</TFGroup>
        <TFRow first title="Failure" note="Fires at the step where it occurs (ER1–ER13).">
          <select value={tw.failure} onChange={e => onFailure(e.target.value)} aria-label="Failure scenario"
            className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {TF_FAILURES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </TFRow>
      </div>
    </div>
  );
}

Object.assign(window, { TFMsg, TFPlanSkeleton, TFFlowsPanel });
