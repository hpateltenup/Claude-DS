// SmartPay lease — cart drawer flow (Option 2), wired into the live POS cart.
// Two right-side drawers: an eligibility soft-check (email + DOB) that returns
// an approval amount, then the lease drawer (item selection → send agreement →
// signature → active). All DS tokens; self-contained apart from `Icon`.

const SPD_SHIELD = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/><path d="M8.5 12l2.5 2.5L16 9"/></svg>;
const SPD_CARD = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19"/><path d="M6 15h4"/></svg>;
const SPD_MAIL = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6 8.5-6"/></svg>;
const SPD_CAL = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9h18M8 2.5v4M16 2.5v4"/></svg>;
const SPD_DOC = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>;
const SPD_REFRESH = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0115.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 01-15.5 6.3L3 16"/><path d="M3 21v-5h5"/></svg>;
const SPD_CLOCK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>;

const spdMoney = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const spdLine = (it) => +(it.price * (it.qty || 1)).toFixed(2);
const spdEmailErr = (v) => (!v ? 'Required' : !/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(v) ? 'Invalid email' : '');
const spdDobErr = (v) => {
  if (!v) return 'Required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Format: YYYY-MM-DD';
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return 'Not a valid date';
  if (dt >= new Date(new Date().setHours(0, 0, 0, 0))) return 'Date must be in the past';
  return '';
};

function SPDField({ label, icon, value, onChange, placeholder, err, touched, onBlur }) {
  const show = touched && err;
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-[0.08em] mb-1.5 text-text-3">{label}</label>
      <div className="relative">
        <span className={'absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] inline-flex pointer-events-none ' + (show ? 'text-qp-red' : 'text-qp-sage')}>{icon}</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder}
          className={'w-full h-[46px] pl-10 pr-3 rounded-lg text-[13px] bg-surface-2 text-text-1 placeholder:text-text-3 border-[1.5px] transition-colors ' + (show ? 'border-qp-red' : 'border-border-strong focus:border-qp-sage')} />
      </div>
      {show && <div className="text-[11px] font-semibold mt-1.5 text-qp-red">{err}</div>}
    </div>
  );
}

function SPDCheckDrawer({ open, limit, onClose, onApproved, onToast }) {
  const [email, setEmail] = React.useState('');
  const [dob, setDob] = React.useState('');
  const [touched, setTouched] = React.useState({ email: false, dob: false });
  const [sim, setSim] = React.useState('approved');
  const [loading, setLoading] = React.useState(false);
  const eErr = spdEmailErr(email), dErr = spdDobErr(dob);
  const submit = () => {
    setTouched({ email: true, dob: true });
    if (eErr || dErr) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (sim === 'incomplete') { onToast('Application in progress — not yet approved'); onClose(); }
      else onApproved(limit);
    }, 1000);
  };
  return (
    <>
      <div onClick={onClose} className={'absolute inset-0 z-[80] transition-opacity duration-200 ' + (open ? 'opacity-100' : 'opacity-0 pointer-events-none')} style={{ background: 'rgba(0,0,0,0.4)' }} />
      <div role="dialog" aria-modal="true" aria-label="SmartPay eligibility" aria-hidden={!open} className={(open ? '' : 'invisible ') + 'absolute z-[81] top-0 right-0 h-full w-[440px] max-w-[94%] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col transition-transform duration-200 ease-out ' + (open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center gap-3 px-5 h-14 border-b border-border-soft flex-shrink-0">
          <span className="w-8 h-8 rounded-lg grid place-items-center bg-qp-sage/[0.12] text-qp-sage flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{SPD_SHIELD}</span></span>
          <span className="text-[15px] font-bold tracking-tight-2 text-text-1 flex-1">SmartPay check</span>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 transition-colors"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <h3 className="text-[17px] font-extrabold m-0 text-text-1 tracking-tight-2">Check eligibility</h3>
          <p className="text-[12.5px] mt-1.5 mb-5 text-text-2 leading-snug">Enter the customer's details to see their approval amount. Soft check — no impact to credit.</p>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <SPDField label="Email address" icon={SPD_MAIL} value={email} onChange={setEmail} placeholder="you@example.com" err={eErr} touched={touched.email} onBlur={() => setTouched((t) => ({ ...t, email: true }))} />
            <SPDField label="Date of birth" icon={SPD_CAL} value={dob} onChange={setDob} placeholder="YYYY-MM-DD" err={dErr} touched={touched.dob} onBlur={() => setTouched((t) => ({ ...t, dob: true }))} />
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-3">Demo:</span>
              <div className="flex rounded-lg p-0.5 gap-0.5 border border-border-soft bg-surface-2">
                {[{ v: 'approved', l: 'Approved' }, { v: 'incomplete', l: 'In progress' }].map((o) => (
                  <button type="button" key={o.v} onClick={() => setSim(o.v)} className={'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ' + (sim === o.v ? 'bg-qp-sage text-white' : 'text-text-2')}>{o.l}</button>
                ))}
              </div>
            </div>
          </form>
        </div>
        <div className="flex items-center gap-2.5 px-5 py-4 border-t border-border-soft flex-shrink-0">
          <button onClick={onClose} className="h-11 px-5 rounded-xl border border-border-soft bg-surface text-text-1 text-[13px] font-semibold hover:bg-surface-2 transition-colors">Cancel</button>
          <div className="flex-1" />
          <button onClick={submit} disabled={loading} className="h-11 px-5 rounded-xl bg-qp-sage text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-qp-sm hover:brightness-[1.05] active:translate-y-px transition-all disabled:opacity-60">
            {loading && <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin opacity-80" />}Check status
          </button>
        </div>
      </div>
    </>
  );
}

function SPDStatusPill({ stepIndex, done }) {
  const cfg = done
    ? { c: 'text-qp-sage', bg: 'bg-qp-sage/10', label: 'Lease active' }
    : stepIndex >= 1
    ? { c: 'text-[#8A6A00]', bg: 'bg-qp-yellow/20', label: 'Pending signature' }
    : { c: 'text-qp-sage', bg: 'bg-qp-sage/10', label: 'Approved' };
  return <span className={`text-[10.5px] font-bold uppercase tracking-[0.05em] px-2.5 py-1 rounded-full whitespace-nowrap ${cfg.c} ${cfg.bg}`}>{cfg.label}</span>;
}

function SPDLeaseDrawer({ open, approval, eligible, nonEligible, selected, onToggle, financedTotal, stepIndex, loading, onClose, onSend, onRefresh }) {
  const sent = stepIndex >= 1;
  const active = stepIndex >= 2;
  const editable = stepIndex === 0;
  const count = eligible.filter((e) => selected[e.idx]).length;
  const available = Math.max(approval - financedTotal, 0);
  const pct = approval ? Math.min(100, Math.round((financedTotal / approval) * 100)) : 0;
  const exceeds = financedTotal > approval;
  const weekly = financedTotal > 0 ? Math.ceil((financedTotal * 1.6) / 52) : 0;
  const canSend = financedTotal > 0 && !exceeds;
  const stat = (l, v, accent) => (
    <div className="flex-1 bg-surface-2 border border-border-soft rounded-xl px-3 py-2.5">
      <div className="text-[11px] text-text-2 leading-tight">{l}</div>
      <div className={'font-mono font-bold text-[15px] tabular-nums mt-0.5 ' + (accent ? 'text-qp-sage' : 'text-text-1')}>{v}</div>
    </div>
  );
  return (
    <>
      <div onClick={onClose} className={'absolute inset-0 z-[80] transition-opacity duration-200 ' + (open ? 'opacity-100' : 'opacity-0 pointer-events-none')} style={{ background: 'rgba(0,0,0,0.4)' }} />
      <div role="dialog" aria-modal="true" aria-label="SmartPay lease" aria-hidden={!open} className={(open ? '' : 'invisible ') + 'absolute z-[81] top-0 right-0 h-full w-[440px] max-w-[94%] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col transition-transform duration-200 ease-out ' + (open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center gap-3 px-5 h-14 border-b border-border-soft flex-shrink-0">
          <span className="w-8 h-8 rounded-lg grid place-items-center bg-qp-sage/[0.12] text-qp-sage flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{SPD_CARD}</span></span>
          <span className="text-[15px] font-bold tracking-tight-2 text-text-1 flex-1">SmartPay lease</span>
          <SPDStatusPill stepIndex={stepIndex} done={active} />
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 transition-colors"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">Customer standing</div>
          <div className="flex gap-2.5">
            {stat('Approved limit', spdMoney(approval))}
            {stat('Used this sale', spdMoney(financedTotal))}
            {stat('Available', spdMoney(available), true)}
          </div>
          <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden mt-3"><div className="h-full bg-qp-sage rounded-full transition-all" style={{ width: pct + '%' }} /></div>

          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 mt-5 mb-1">Select items to lease</div>
          {eligible.length + nonEligible.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong px-4 py-6 text-center">
              <span className="w-8 h-8 mx-auto mb-2 grid place-items-center rounded-lg bg-qp-sage/[0.12] text-qp-sage"><span className="w-[18px] h-[18px] inline-flex">{SPD_CARD}</span></span>
              <div className="text-[13px] font-semibold text-text-1">Nothing to lease yet</div>
              <div className="text-[12px] text-text-2 mt-1 leading-snug">Add a device, activation or protection plan to the cart and it will show up here to finance.</div>
            </div>
          ) : (
          <div>
            {eligible.map(({ it, idx }) => {
              const on = !!selected[idx];
              const inner = (
                <>
                  <span className={'w-[18px] h-[18px] rounded-md border grid place-items-center flex-shrink-0 transition-colors ' + (on ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}><span className="w-3 h-3 inline-flex">{Icon.check}</span></span>
                  <div className="flex-1 min-w-0 text-left">
                    <div className={'text-[13.5px] font-semibold leading-tight ' + (on ? 'text-text-1' : 'text-text-2')}>{it.title}</div>
                    {it.sub && <div className="text-[12px] text-text-3 truncate">{it.sub}</div>}
                  </div>
                  <span className="text-[13px] font-mono tabular-nums text-text-1">{spdMoney(spdLine(it))}</span>
                </>
              );
              return editable
                ? <button key={idx} onClick={() => onToggle(idx)} className="w-full flex items-center gap-3 py-2.5 border-b border-border-soft">{inner}</button>
                : <div key={idx} className={'flex items-center gap-3 py-2.5 border-b border-border-soft ' + (on ? '' : 'opacity-55')}>{inner}</div>;
            })}
            {nonEligible.map(({ it, idx }) => (
              <div key={'n' + idx} className="flex items-center gap-3 py-2.5 border-b border-border-soft opacity-55">
                <span className="w-[18px] h-[18px] rounded-md border border-border-strong flex-shrink-0" />
                <div className="flex-1 min-w-0"><div className="text-[13.5px] font-semibold text-text-1 leading-tight">{it.title}</div><div className="text-[12px] text-text-3">Not lease-eligible</div></div>
                <span className="text-[13px] font-mono tabular-nums text-text-1">{spdMoney(spdLine(it))}</span>
              </div>
            ))}
          </div>
          )}

          {exceeds && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-qp-yellow/15 border border-qp-yellow/40 text-[12px] font-semibold text-[#8A6A00] flex items-center gap-2">
              <span className="w-4 h-4 inline-flex flex-shrink-0">{SPD_CLOCK}</span>Selection exceeds available SmartPay balance
            </div>
          )}

          {financedTotal > 0 && (
            <div className="mt-4 rounded-xl bg-qp-sage/[0.08] border border-qp-sage/25 px-3.5 py-3">
              <div className="flex items-center justify-between text-[13px] font-bold text-qp-moss">
                <span>{count} item{count > 1 ? 's' : ''} selected</span><span className="font-mono tabular-nums">{spdMoney(financedTotal)}</span>
              </div>
              <div className="text-[12px] text-qp-sage mt-0.5">12-month lease · ~{spdMoney(weekly)}/week · early purchase available</div>
            </div>
          )}

          {sent && (
            <div className="mt-3.5 rounded-xl border border-dashed border-border-strong px-3.5 py-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-text-1">
                <span className="w-4 h-4 inline-flex text-qp-sage">{active ? SPD_SHIELD : SPD_DOC}</span>{active ? 'Agreement signed' : 'Agreement sent to customer email / SMS'}
              </div>
              <div className="text-[12px] text-text-2 mt-1">{active ? 'Lease is active — items are locked to the lease.' : 'Waiting for the customer to sign. Use “Check for updates” to refresh status.'}</div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 px-5 py-4 border-t border-border-soft flex-shrink-0">
          <button onClick={onClose} className="h-11 px-5 rounded-xl border border-border-soft bg-surface text-text-1 text-[13px] font-semibold hover:bg-surface-2 transition-colors">Close</button>
          <div className="flex-1" />
          {editable && (
            <button onClick={onSend} disabled={loading || !canSend} className="h-11 px-5 rounded-xl bg-qp-red text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-qp-btn hover:brightness-[1.05] active:translate-y-px transition-all disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none">
              {loading && <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin opacity-80" />}Send lease agreement
            </button>
          )}
          {sent && !active && (
            <button onClick={onRefresh} disabled={loading} className="h-11 px-5 rounded-xl bg-qp-sage text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-qp-sm hover:brightness-[1.05] active:translate-y-px transition-all disabled:opacity-60">
              <span className={'w-4 h-4 inline-flex ' + (loading ? 'q-spin' : '')}>{SPD_REFRESH}</span>{loading ? 'Checking…' : 'Check for updates'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// Hook owning the whole lease lifecycle for a cart. `eligibleOf(item)` decides
// which lines can be leased. Returns render helpers the cart drops in place.
function useSmartPayLease({ items, eligibleOf, limit = 1300, initialApproval = null, onApprove }) {
  const [approved, setApproved] = React.useState(initialApproval != null);
  const [amount, setAmount] = React.useState(initialApproval || 0);
  const [checkOpen, setCheckOpen] = React.useState(false);
  const [leaseOpen, setLeaseOpen] = React.useState(false);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [selected, setSelected] = React.useState({});

  // An approval granted elsewhere (e.g. the activation flow's own eligibility
  // check) carries into the cart — the clerk never repeats the soft check.
  React.useEffect(() => {
    if (initialApproval != null) { setApproved(true); setAmount(initialApproval); }
  }, [initialApproval]);

  const showToast = (msg) => { setToast(msg); clearTimeout(window.__qpdToast); window.__qpdToast = setTimeout(() => setToast(null), 3000); };
  const rows = items.map((it, idx) => ({ it, idx }));
  const eligible = rows.filter((r) => eligibleOf(r.it));
  const nonEligible = rows.filter((r) => !eligibleOf(r.it) && !r.it.info && typeof r.it.price === 'number');
  const started = stepIndex > 0;
  const active = stepIndex >= 2;

  // Newly added eligible lines default to selected while the lease is editable.
  React.useEffect(() => {
    if (started) return;
    setSelected((s) => {
      const next = { ...s };
      let changed = false;
      eligible.forEach(({ idx }) => { if (next[idx] === undefined) { next[idx] = true; changed = true; } });
      return changed ? next : s;
    });
  }, [items.length, started]);

  const financed = eligible.filter((e) => selected[e.idx]);
  const financedTotal = +financed.reduce((s, e) => s + spdLine(e.it), 0).toFixed(2);
  const leasedIdx = active ? new Set(financed.map((e) => e.idx)) : new Set();

  const reset = () => { setApproved(false); setAmount(0); setStepIndex(0); setSelected({}); setCheckOpen(false); setLeaseOpen(false); };

  const control = !approved ? (
    <div className="mb-3 rounded-xl border border-border-soft bg-surface-2 px-3 py-2.5 flex items-center gap-2.5">
      <span className="text-[12.5px] font-bold text-text-1 flex-1 min-w-0">SmartPay financing</span>
      <button onClick={() => setCheckOpen(true)} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-[12.5px] font-bold border border-qp-sage/40 bg-surface text-qp-sage hover:bg-qp-sage/[0.06] active:translate-y-px transition-colors flex-shrink-0">
        <span className="w-[16px] h-[16px] inline-flex">{SPD_SHIELD}</span>SmartPay Check
      </button>
    </div>
  ) : (
    <button onClick={() => setLeaseOpen(true)} className={'w-full mb-2.5 flex items-center justify-center gap-2 h-11 rounded-full border text-[13px] font-semibold transition-colors ' + (started && !active ? 'border-qp-yellow/60 text-[#8A6A00] bg-qp-yellow/[0.06] hover:bg-qp-yellow/20' : 'border-qp-sage/60 text-qp-sage bg-surface hover:bg-qp-sage/[0.06]')}>
      <span className={'w-2 h-2 rounded-full ' + (started && !active ? 'bg-qp-yellow' : 'bg-qp-sage')} />
      {active
        ? `SmartPay lease · ${financed.length} item${financed.length > 1 ? 's' : ''} · ${spdMoney(financedTotal)}`
        : started
        ? 'SmartPay · waiting for customer signature'
        : `Lease with SmartPay · Available ${spdMoney(amount)}`}
    </button>
  );

  const drawers = (
    <>
      <SPDLeaseDrawer open={leaseOpen} approval={amount} eligible={eligible} nonEligible={nonEligible} selected={selected}
        onToggle={(idx) => setSelected((s) => ({ ...s, [idx]: !s[idx] }))}
        financedTotal={financedTotal} stepIndex={stepIndex} loading={loading}
        onClose={() => setLeaseOpen(false)}
        onSend={() => { setLoading(true); setTimeout(() => { setLoading(false); setStepIndex(1); showToast('Agreement sent to customer email/SMS'); }, 950); }}
        onRefresh={() => { setLoading(true); setTimeout(() => { setLoading(false); if (stepIndex === 1) { setStepIndex(2); showToast('Customer complete — lease funded'); } else showToast('Status refreshed — no change'); }, 900); }} />
      <SPDCheckDrawer open={checkOpen} limit={limit} onClose={() => setCheckOpen(false)}
        onApproved={(amt) => { setAmount(amt); setApproved(true); setCheckOpen(false); if (onApprove) onApprove(amt); showToast(`Approved · ${spdMoney(amt)} available`); }}
        onToast={showToast} />
      {toast && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-5 z-[90] anim-in">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg text-[12.5px] font-semibold text-white whitespace-nowrap" style={{ background: '#181812' }}>
            <span className="w-4 h-4 inline-flex text-qp-sage">{Icon.check}</span>{toast}
          </div>
        </div>
      )}
    </>
  );

  return { approved, amount, started, active, financedTotal, financedCount: financed.length, leasedIdx, control, drawers, reset };
}

Object.assign(window, { useSmartPayLease, SPD_SHIELD, SPDLeaseDrawer, SPDStatusPill, spdMoney, spdLine });
