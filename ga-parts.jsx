// GenMobile Activation — shared parts: plan card (F4), Full Plan Details drawer, persistent alert dialogs
// (Blacklisted / Carrier Locked), Flows panel.

const gaMoney = (v) => '$' + (Number(v) || 0).toFixed(2);
const gaFmtPhone = (n) => { const d = (n || '').replace(/\D/g, ''); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)} - ${d.slice(6)}` : (d || '-'); };
const gaSuffix = (carrier) => (carrier || '').toLowerCase() === 'telgooatt' ? ' BLU' : ''; // BR11
// Data hero rule (PlanCard.vue:181-194)
function gaDataHero(data) {
  const s = (data == null ? '' : String(data)).trim();
  if (!s) return { big: '-', unit: '' };
  if (s.toLowerCase() === 'unlimited') return { big: 'UNL.', unit: '' };
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (m) return { big: m[1], unit: m[2] };
  return { big: s, unit: '', word: true };
}
const GAIco = {
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>,
  ext: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6"/><path d="M10 14 20 4"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>,
  ban: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>,
};

// F4 plan card — PlanCardDetailed visual vocabulary; content closed to PlanCard.vue fields.
function GAPlanCard({ plan, price, suffix, selected, onSelect, onDetails }) {
  const hero = gaDataHero(plan.data);
  const feats = plan.abbreviatedDescription || [];
  return (
    <div role="button" tabIndex={0} aria-pressed={!!selected} onClick={onSelect}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } }}
      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-qp-red ' +
        (selected ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
      <div className={'flex items-end justify-between gap-2 px-4 py-3 border-b ' + (selected ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
        <span className="flex items-baseline gap-1 min-w-0">
          <span className={(hero.word ? 'text-[15px]' : 'text-[26px]') + ' font-extrabold tracking-tight-3 text-text-1 leading-none truncate'}>{hero.big}</span>
          {hero.unit && <span className="text-[11px] font-bold text-text-2">{hero.unit}</span>}
        </span>
        <span className="flex items-baseline gap-0.5 flex-shrink-0">
          <span className="text-[18px] font-extrabold tracking-tight-3 text-text-1 leading-none">${price}{suffix}</span>
          <span className="text-[10px] font-semibold text-text-3 ml-0.5">{GA_T.perDays}</span>
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        {feats.length > 0 && (
          <ul className="flex flex-col gap-2 mb-3 m-0 p-0 list-none">
            {feats.map((f, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 mt-px text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}><span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span></span>
                <span className="text-[12px] text-text-2 leading-snug">{f}</span>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={e => { e.stopPropagation(); onDetails(); }} onKeyDown={e => e.stopPropagation()}
          className="self-start mb-3 text-[10.5px] font-bold tracking-[0.04em] text-qp-red hover:underline whitespace-nowrap focus-visible:ring-2 focus-visible:ring-qp-red rounded">{GA_T.fullDetails}</button>
        <div className="mt-auto pt-3 border-t border-border-soft">
          <div className="flex gap-5">
            <div className="min-w-0"><div className="text-[9px] font-bold uppercase tracking-[0.07em] text-text-3">{GA_T.talk}</div><div className="text-[12px] font-semibold text-text-1 truncate">{plan.talk}</div></div>
            <div className="min-w-0"><div className="text-[9px] font-bold uppercase tracking-[0.07em] text-text-3">{GA_T.text}</div><div className="text-[12px] font-semibold text-text-1 truncate">{plan.text}</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Full Plan Details (PlanCard.vue:60-162) — right drawer shell (GMDialog), closed content.
function GAPlanDetails({ plan, price, suffix, selected, onSelect, onUnselect, onClose }) {
  const full = Array.isArray(plan.fullDescription) ? plan.fullDescription : (plan.fullDescription ? [plan.fullDescription] : []);
  const Stat = ({ label, value, mono }) => (
    <div><div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{label}</div><div className={'text-[14px] font-bold text-text-1 mt-1 ' + (mono ? 'font-mono' : '')}>{value}</div></div>
  );
  return (
    <GMDialog title={`data ${plan.data || '-'}`} icon={Icon.plan} labelId="ga-pd" onClose={onClose}
      footer={<>
        <BtnGhost onClick={onClose} className="flex-1 justify-center">{GA_T.close}</BtnGhost>
        <BtnPrimary onClick={selected ? onUnselect : onSelect} className="flex-1 justify-center">{selected ? GA_T.pickElse : GA_T.selectThis}</BtnPrimary>
      </>}>
      <div className="bg-surface border border-border-soft rounded-xl p-4 grid grid-cols-2 gap-x-4 gap-y-4">
        <Stat label={GA_T.planRate} value={`$${price}${suffix}`} />
        <Stat label={GA_T.planCode} value={plan.productCode} mono />
        <Stat label={GA_T.talk} value={plan.talk} />
        <Stat label={GA_T.text} value={plan.text} />
      </div>
      <div className="mt-5">
        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{GA_T.planInfo}</div>
        {full.length ? (
          <div className="bg-surface border border-border-soft rounded-xl divide-y divide-border-soft">
            {full.map((p, i) => <div key={i} className="flex items-start gap-3 px-4 py-3"><span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span><span className="text-[12px] text-text-1 leading-snug">{p}</span></div>)}
          </div>
        ) : <div className="text-[12.5px] text-text-2 bg-surface-2 border border-border-soft rounded-xl px-4 py-3">{GA_T.noPlanInfo}</div>}
      </div>
    </GMDialog>
  );
}

// Persistent alert dialog (no backdrop close, no Escape) — Blacklisted / Carrier Locked.
// Same centered alertdialog shell as Cricket Activation's "Add another line?".
function GAAlert({ tone, title, message, actions, flag }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const el = ref.current; if (!el) return;
    const btns = () => [...el.querySelectorAll('button')];
    (btns()[btns().length - 1] || el).focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return; }
      if (e.key !== 'Tab') return;
      const b = btns(); if (!b.length) return;
      if (e.shiftKey && document.activeElement === b[0]) { b[b.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === b[b.length - 1]) { b[0].focus(); e.preventDefault(); }
    };
    el.addEventListener('keydown', onKey); return () => el.removeEventListener('keydown', onKey);
  }, []);
  const red = tone === 'danger';
  const stage = document.getElementById('stage');
  return ReactDOM.createPortal(
    <div className="absolute inset-0 z-[85] grid place-items-center anim-in">
      <div className="absolute inset-0 bg-black/40" />
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="ga-al-t" aria-describedby="ga-al-m" className="relative w-[440px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
        <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
          <span className={'w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 ' + (red ? 'text-qp-red bg-qp-red/10' : 'text-[#8A6A00] bg-qp-yellow/20')}><span className="w-[18px] h-[18px] inline-flex">{red ? GAIco.ban : Icon.warning}</span></span>
          <h3 id="ga-al-t" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{title}</h3>
          {flag}
        </div>
        <div className="px-6 py-5"><p id="ga-al-m" className="text-[13px] text-text-2 m-0" style={{ textWrap: 'pretty' }}>{message}</p></div>
        <div className="px-6 pb-5 flex justify-end gap-2.5">{actions}</div>
      </div>
    </div>, stage);
}

// ── Flows panel — exactly the spec's Tweaks Panel table (+ Show flag labels / Reset, kept from GenMobile cog) ──
const GAGroup = ({ children }) => <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-red mt-4 mb-1.5">{children}</div>;
const GARow = ({ title, note, children, first, mono }) => (
  <div className={first ? '' : 'border-t border-border-soft mt-2 pt-2.5'}>
    <div className={'text-[12px] font-semibold text-text-1 break-all ' + (mono ? 'font-mono text-[11.5px]' : '')}>{title}</div>
    {note && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{note}</div>}
    {children}
  </div>
);
function GAFlowsPanel({ tw, setTw, ui, setUi, onClose, onReset }) {
  const s = (k) => (v) => setTw(k, v);
  const o = (...pairs) => pairs.map(([value, label]) => ({ value, label }));
  const Seg = window.GMSeg;
  const drag = window.useFlowPanelDrag();
  return (
    <div ref={drag.ref} style={drag.style} role="dialog" aria-label="GenMobile Activation flows" className="absolute bottom-[70px] right-4 z-[1001] w-[350px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">GenMobile Activation flows</h5>
        <div className="flex items-center gap-1.5">
          {drag.handle}
          <button type="button" onClick={onReset} title="Reset to normal flow" className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
          <button onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <div className="rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Mock values">
          {[['City / State', 'Miami / Florida'], ['Account PIN', GA_MOCK.pin], ['IMEI', GA_MOCK.imei], ['Zip', GA_MOCK.zip], ['SIM', GA_MOCK.sim], ['Port phone', GA_MOCK.port.phoneNumber]].map(([k, v]) => (
            <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
          ))}
        </div>

        <GAGroup>Review</GAGroup>
        <GARow first title="Show flag labels" note="Dashed Flag Register tags beside conditional elements. Design-review only.">
          <Seg label="Show flag labels" options={o([true, 'On'], [false, 'Off'])} value={tw.showAnnot} onChange={s('showAnnot')} />
        </GARow>

        <GAGroup>Feature flags</GAGroup>
        <GARow first mono title="GenMobileEsimForPortIsEnabled" note="Off + eSIM flow → number type toggle hidden (UI default On).">
          <Seg label="eSIM for port" options={o([true, 'On'], [false, 'Off'])} value={tw.esimPortFlag} onChange={s('esimPortFlag')} />
        </GARow>
        <GARow mono title="DynamicSmallBannerIsEnabled" note="Promo banner slot under the step card.">
          <Seg label="Small banner" options={o([true, 'On'], [false, 'Off'])} value={tw.bannerFlag} onChange={s('bannerFlag')} />
        </GARow>

        <GAGroup>Device check</GAGroup>
        <GARow first title="Device-info result" note="Applies on the next device check (re-runs if already checked).">
          <Seg label="Device-info result" options={o(['esim', 'eSIM'], ['psim', 'Physical'], ['both', 'Both'], ['neither', 'Neither'], ['error', 'Error'])} value={tw.device} onChange={s('device')} />
        </GARow>
        <GARow mono title="IMEI status · blocked" note="blocked → IMEI Blacklisted dialog (hard stop).">
          <Seg label="Blocked" options={o(['clean', 'Clean'], ['blocked', 'blocked'])} value={tw.blocked} onChange={s('blocked')} />
        </GARow>
        <GARow mono title="carrierLocked" note="locked / unknown → Carrier Locked dialog.">
          <Seg label="Carrier locked" options={o(['clean', 'Clean'], ['locked', 'locked'], ['unknown', 'unknown'])} value={tw.locked} onChange={s('locked')} />
        </GARow>
        <GARow mono title="networkCodes" note="Network options. TMB is always dropped.">
          <select value={tw.net} onChange={e => setTw('net', e.target.value)} aria-label="networkCodes"
            className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {[['all', 'All three'], ['tmo', 'TMO_MVNO only'], ['att', 'ATT_MVNO only'], ['dish', 'DISH_5G only'], ['tmb', 'includes TMB'], ['none', 'none']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </GARow>

        <GAGroup>SIM + port</GAGroup>
        <GARow first title="Validate-SIM result" note="Physical SIM on Next: proceed · SIM is Invalid · Use an alternate SIM (cleared) · error detail.">
          <Seg label="Validate-SIM" options={o(['valid', 'Valid'], ['invalid', 'Invalid'], ['tmb', 'Carrier TMB'], ['error', 'Error'])} value={tw.simResult} onChange={s('simResult')} />
        </GARow>
        <GARow title="Number type" note="Porting Number → Port-In form + PORT INFO on review.">
          <Seg label="Number type" options={o([false, 'New Number'], [true, 'Porting Number'])} value={ui.isPort} onChange={v => setUi('isPort', v)} />
        </GARow>
        <GARow title="Port form" note="Valid fills the mock port details; Empty clears them (isValidPort).">
          <Seg label="Port form" options={o(['empty', 'Empty'], ['valid', 'Valid'])} value={ui.portState} onChange={v => setUi('portState', v)} />
        </GARow>

        <GAGroup>Plan + result</GAGroup>
        <GARow first title="Products" note="Cards · products error toast · empty state.">
          <Seg label="Products" options={o(['success', 'Success'], ['error', 'Error'], ['empty', 'Empty'])} value={tw.products} onChange={s('products')} />
        </GARow>
        <GMPricingTweaks plans={ui.plans} selCode={ui.selCode} onPick={v => setUi('selCode', v)} months={ui.months} onMonths={v => setUi('months', v)} discountsState={tw.discounts} onDiscounts={s('discounts')} />
      </div>
    </div>
  );
}

Object.assign(window, { gaMoney, gaFmtPhone, gaSuffix, gaDataHero, GAIco, GAPlanCard, GAPlanDetails, GAAlert, GAFlowsPanel });
