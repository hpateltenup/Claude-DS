// Add Store — 4-step full-page flow launched from User Preferences › My Stores.
// Field rules and messages mirror the legacy Control Center form (see add-store-data.jsx).

function ASStepper({ step }) {
  return (
    <div className="flex items-start px-6 py-5 border-b border-border-soft bg-surface-2">
      {AS_STEPS.map((s, i) => {
        const done = step > s.n, cur = step === s.n, last = i === AS_STEPS.length - 1;
        return (
          <React.Fragment key={s.n}>
            <div className="flex flex-col items-center gap-2 flex-shrink-0 w-[120px]">
              <span className={'w-9 h-9 rounded-full grid place-items-center text-[13px] font-bold tabular-nums transition-all ' +
                (done ? 'bg-qp-sage text-white' : cur ? 'bg-qp-red text-white shadow-[0_0_0_4px_rgba(185,35,29,0.14)]' : 'bg-surface border border-border-strong text-text-3')}>
                {done ? <span className="w-4 h-4 inline-flex">{Icon.check}</span> : s.n}
              </span>
              <span className={'text-[11.5px] font-bold text-center leading-tight ' + (cur ? 'text-text-1' : done ? 'text-text-2' : 'text-text-3')}>{s.label}</span>
            </div>
            {!last && <div className={'flex-1 h-0.5 rounded-full mt-[17px] min-w-[16px] ' + (done ? 'bg-qp-sage' : 'bg-border-soft')} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// Keeps the drawing as a data URL so it survives leaving and returning to step 1.
function SignaturePad({ value, onChange, padKey, invalid }) {
  const ref = React.useRef(null);
  const drawing = React.useRef(false);
  const dirty = React.useRef(false);
  // Size from layout (offsetWidth) — not getBoundingClientRect, which is 0/skewed while the stage is scaled or animating in.
  const setup = () => {
    const c = ref.current, w = c.offsetWidth, h = c.offsetHeight, dpr = window.devicePixelRatio || 1;
    if (!w || !h) return null;
    c.width = w * dpr; c.height = h * dpr; c.dataset.w = w; c.dataset.h = h;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-1').trim() || '#181812';
    return ctx;
  };
  const ensure = () => {
    const c = ref.current;
    if (+c.dataset.w === c.offsetWidth && +c.dataset.h === c.offsetHeight && c.width) return c.getContext('2d');
    const ctx = setup();
    if (ctx && value) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, c.offsetWidth, c.offsetHeight); img.src = value; }
    return ctx;
  };
  React.useEffect(() => {
    ref.current.dataset.w = '';
    ensure();
  }, [padKey]);
  const pt = (e) => { const c = ref.current, r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (c.offsetWidth / r.width), (e.clientY - r.top) * (c.offsetHeight / r.height)]; };
  const down = (e) => { const ctx = ensure(); if (!ctx) return; drawing.current = true; ref.current.setPointerCapture(e.pointerId); const [x, y] = pt(e); ctx.beginPath(); ctx.moveTo(x, y); };
  const move = (e) => { if (!drawing.current) return; const ctx = ref.current.getContext('2d'); const [x, y] = pt(e); ctx.lineTo(x, y); ctx.stroke(); dirty.current = true; };
  const up = () => { if (drawing.current && dirty.current) onChange(ref.current.toDataURL()); drawing.current = false; dirty.current = false; };
  return (
    <div className={'relative h-[180px] bg-surface border rounded-xl overflow-hidden ' + (invalid ? 'border-2 border-qp-red' : 'border-dashed border-border-strong')}>
      {!value && <span className="absolute inset-0 grid place-items-center text-[12px] text-text-3 pointer-events-none">Sign here</span>}
      <div className="absolute left-6 right-6 bottom-8 h-px bg-border-strong pointer-events-none" />
      <span className="absolute left-6 bottom-3 text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 pointer-events-none">Signature</span>
      <canvas ref={ref} className="absolute inset-0 w-full h-full touch-none cursor-crosshair" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} />
    </div>
  );
}

function ASValidateOwnership({ f, set, e, sig, onSig, padKey, onClearSig }) {
  const inp = (k, fmt, extra = {}) => <FieldInput value={f[k]} onChange={(ev) => set(k, fmt ? fmt(ev.target.value) : ev.target.value)} className={asBad(e[k])} {...extra} />;
  const field = (k, label, input, span) => <div className={span || ''}><ASLabel req>{label}</ASLabel>{input}<ASErr show={!!e[k]}>{e[k]}</ASErr></div>;
  return (
    <div className="anim-in">
      <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">Please verify</h3>
      <div className="text-[12px] text-text-2 mb-4">Confirm you're authorized to add a store under this company.</div>
      <FlowGrid>
        <FlowSection num={1} title="Owner" sub="The owner or authorized signer for this company">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 items-start">
            <div><ASLabel info="Federal Employer Identification Number">FEIN</ASLabel><FieldInput value={f.fein} onChange={(ev) => set('fein', asFein(ev.target.value))} mono placeholder="12-3456789" inputMode="numeric" /></div>
            {field('title', 'Job title', inp('title', null, { maxLength: 100 }))}
            {field('first', 'First name', inp('first', null, { maxLength: 100 }))}
            {field('last', 'Last name', inp('last', null, { maxLength: 100 }))}
          </div>
        </FlowSection>
        <FlowSection num={2} title="Contact & identity" sub="Used to verify the signer · SSN stays masked">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 items-start">
            {field('email', 'Email address', inp('email', null, { type: 'text', maxLength: 255 }))}
            {field('phone', 'Phone number', inp('phone', asPhone, { mono: true, inputMode: 'tel', maxLength: 14, placeholder: '(555) 123-4567' }))}
            {field('dob', 'Date of birth', <ASDatePicker value={f.dob} onChange={(v) => set('dob', v)} invalid={e.dob} />)}
            {field('ssn', 'Last 4 digits of SSN', inp('ssn', null, { mono: true, inputMode: 'numeric', maxLength: 4, type: 'password', autoComplete: 'off' }))}
          </div>
        </FlowSection>
        <FlowSection num={3} title="Disclaimer & signature" sub="Read the disclaimer, then sign to confirm" className="col-span-2">
          <div className="grid grid-cols-2 gap-5 items-stretch">
            <div className="flex flex-col">
              <div className="flex items-end justify-between h-7 mb-1.5"><ASLabel>Disclaimer</ASLabel></div>
              <div className="flex-1 bg-surface border border-border-soft rounded-xl px-4 py-3.5 text-[12.5px] text-text-2 leading-relaxed">
              <div className="font-semibold text-text-1 mb-1.5">I/We:</div>
              <ul className="m-0 pl-5 space-y-1 list-disc">
                <li>Represent and warrant that the information given in this application is true and accurate.</li>
                <li>Confirm that the signer(s) of this document is/are authorized to sign on behalf of the store/company detailed above.</li>
                <li>No other information has changed since the original application for company FEIN.</li>
              </ul>
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-end justify-between h-7 mb-1.5">
                <ASLabel req>Click and drag to draw your signature</ASLabel>
                <button onClick={onClearSig} className="text-[12px] font-bold text-qp-red hover:underline mb-1.5">Clear signature</button>
              </div>
              <div className="flex-1 flex flex-col [&>div]:flex-1 [&>div]:min-h-[180px]"><SignaturePad value={sig} onChange={onSig} padKey={padKey} invalid={e.sig} /></div>
            </div>
          </div>
        </FlowSection>
      </FlowGrid>
    </div>
  );
}

function ASAcctInput({ value, onChange, invalid }) {
  const [focus, setFocus] = React.useState(false);
  const masked = !focus && !!value;
  return <FieldInput value={masked ? '**** **** ****' : value} readOnly={masked} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
    onChange={(ev) => onChange(asDigits(ev.target.value, 17))} mono inputMode="numeric" maxLength={17} className={asBad(invalid)} />;
}

function ASNewStore({ s, set, e, onOpenNb, onCloseNb, onPick }) {
  const inp = (k, fmt, extra = {}) => <FieldInput value={s[k]} onChange={(ev) => set(k, fmt ? fmt(ev.target.value) : ev.target.value)} className={asBad(e[k])} {...extra} />;
  const field = (k, label, input, span, req = true) => <div className={span || ''}><ASLabel req={req}>{label}</ASLabel>{input}<ASErr show={!!e[k]}>{e[k]}</ASErr></div>;
  const states = (AS_STATES[s.country] || []).map(([value, label]) => ({ value, label }));
  return (
    <div className="anim-in">
      <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">New store information</h3>
      <div className="text-[12px] text-text-2 mb-4">Where the store is located and how it gets paid.</div>
      <FlowGrid>
        <FlowSection num={1} title="Store details" sub="Name, street address and contact number">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 items-start">
            {field('branch', 'Branch name', inp('branch', null, { maxLength: 200 }), 'col-span-2')}
            {field('address', 'Address', inp('address', null, { maxLength: 200, placeholder: 'Street address' }))}
            {field('phone', 'Phone number', inp('phone', asPhone, { mono: true, inputMode: 'tel', maxLength: 14, placeholder: '(555) 123-4567' }))}
          </div>
        </FlowSection>
        <FlowSection num={2} title="Store location" sub="Country and state drive the documents required">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 items-start">
            {field('country', 'Country', <ASSelect value={s.country} placeholder="- Select Country -" options={Object.entries(AS_COUNTRIES).map(([value, label]) => ({ value, label }))} onChange={(v) => set('country', v)} invalid={e.country} />)}
            {field('state', 'State', <ASSelect value={s.state} placeholder="- Select State -" options={states} onChange={(v) => set('state', v)} invalid={e.state} />)}
            {field('city', 'City', inp('city', null, { maxLength: 100 }))}
            {field('zip', 'Zip code', inp('zip', null, { mono: true, maxLength: 7 }))}
          </div>
        </FlowSection>
        <FlowSection num={3} title="Bank account" sub="Pick an existing account or add a new one"
          action={s.newBank
            ? <button onClick={onCloseNb} className="text-[12px] font-bold text-text-2 hover:text-text-1 hover:underline">Cancel</button>
            : <button onClick={onOpenNb} className="inline-flex items-center gap-1 text-[12px] font-bold text-qp-red hover:underline flex-shrink-0"><span className="w-3.5 h-3.5 inline-flex">{Icon.plus}</span>New Bank Account</button>}>
          {!s.newBank ? (
            <div>
              <ASLabel req>Bank account</ASLabel>
              <ASSelect value={s.bank} placeholder="- Select Bank Account -" options={AS_BANKS.map((b) => ({ value: b.id, label: asBankLabel(b) }))} onChange={(v) => set('bank', v)} invalid={e.bank} />
              <ASErr show={!!e.bank}>{e.bank}</ASErr>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 items-start anim-in">
              <div className="col-span-2"><ASLabel>Bank account</ASLabel><ASSelect value="" placeholder="Using new bank account" options={[]} onChange={() => {}} disabled /></div>
              {field('nbName', 'Bank name', inp('nbName', null, { maxLength: 200 }))}
              {field('nbType', 'Account type', <ASSelect value={s.nbType} placeholder="- Select Type -" options={AS_ACCOUNT_TYPES} onChange={(v) => set('nbType', v)} invalid={e.nbType} />)}
              {field('nbAcct', 'Account number', <ASAcctInput value={s.nbAcct} onChange={(v) => set('nbAcct', v)} invalid={e.nbAcct} />)}
              {field('nbRouting', 'Routing number', inp('nbRouting', (v) => asDigits(v, 8), { mono: true, inputMode: 'numeric', maxLength: 8 }))}
            </div>
          )}
        </FlowSection>
        <FlowSection num={4} title="Carrier association" sub="Optional · link this store to a carrier">
          {field('carrier', 'Carrier', <ASSelect value={s.carrier} placeholder="- Select Carrier -" options={AS_CARRIERS} onChange={(v) => set('carrier', v)} />, '', false)}
        </FlowSection>
        {(asNeedsDocs(s) || s.newBank) && (
          <FlowSection num={5} title="Documents" sub={asNeedsDocs(s) ? 'Resale Certificate for this state' + (s.newBank ? ' and a voided check for the new bank account' : '') : 'Voided check for the new bank account'} className="col-span-2 anim-in">
            <ASDocuments st={s} errs={e} onPick={onPick} />
          </FlowSection>
        )}
      </FlowGrid>
    </div>
  );
}

const AS_NEEDED = ['New Branch Name', 'Country', 'Address', 'State', 'City', 'Zip Code', 'Phone Number', 'Bank Account Information (You can select from existing accounts)', 'Resale Certificate', 'Voided Check (If associating a new bank account)'];

// Same pattern as Activation's PlanDetailsDrawer: portal'd into #stage, right-side panel.
function ASNeededDrawer({ onClose }) {
  const stage = document.getElementById('stage');
  React.useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label="What's needed" className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">What's needed</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">Have these ready to add a new store</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="bg-surface border border-border-soft rounded-xl divide-y divide-border-soft">
            {AS_NEEDED.map((n, i) => (
              <div key={n} className="flex items-start gap-3 px-4 py-3">
                <span className="font-mono text-[11px] font-semibold text-text-3 tabular-nums mt-0.5 w-5 flex-shrink-0">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[13px] text-text-1 leading-snug">{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft"><BtnPrimary onClick={onClose} className="w-full justify-center">Got it</BtnPrimary></div>
      </div>
    </>,
    stage
  );
}

function AddStoreFlow({ preset = {}, onBack }) {
  const [step, setStep] = React.useState(preset.step || 1);
  const [f, setF] = React.useState({ ...AS_F_EMPTY, ...preset.f });
  const [sig, setSig] = React.useState(preset.sig || null);
  const [padKey, setPadKey] = React.useState(0);
  const [st, setSt] = React.useState({ ...AS_ST_EMPTY, ...preset.st });
  const [e1, setE1] = React.useState(() => preset.validate === 1 ? asValidate1({ ...AS_F_EMPTY, ...preset.f }, preset.sig) : {});
  const [e2, setE2] = React.useState(() => preset.validate === 2 ? asValidate2({ ...AS_ST_EMPTY, ...preset.st }) : {});
  const [addNew, setAddNew] = React.useState(!!preset.addNew);
  const [appId, setAppId] = React.useState(preset.appId || '');
  const [needed, setNeeded] = React.useState(false);
  const top = React.useRef(null);
  const goStep = (n) => { setStep(n); const sc = top.current && top.current.closest('.overflow-y-auto, .overflow-auto'); if (sc) sc.scrollTop = 0; };

  // Re-check a field only while it is showing an error, so errors clear as soon as it's corrected.
  const recheck = (errs, setErrs, rules, obj, keys) => {
    const next = { ...errs }; let changed = false;
    keys.forEach((k) => { if (errs[k] && rules[k]) { const m = rules[k](obj[k], obj); if (m !== errs[k]) { changed = true; if (m) next[k] = m; else delete next[k]; } } });
    if (changed) setErrs(next);
  };
  const set1 = (k, v) => { const nf = { ...f, [k]: v }; setF(nf); recheck(e1, setE1, AS_RULES1, nf, [k]); };
  const onSig = (v) => { setSig(v); if (v && e1.sig) { const n = { ...e1 }; delete n.sig; setE1(n); } };
  const set2 = (k, v) => {
    const ns = { ...st, [k]: v };
    if (k === 'country') ns.state = '';
    setSt(ns);
    recheck(e2, setE2, AS_RULES2, ns, k === 'country' ? ['country', 'state'] : [k]);
  };
  const dropErrs = (keys) => { const n = { ...e2 }; keys.forEach((k) => delete n[k]); setE2(n); };
  const openNb = () => { setSt({ ...st, newBank: true, bank: '' }); dropErrs(['bank']); };
  const closeNb = () => {
    if (st.docs.check && st.docs.check.url) URL.revokeObjectURL(st.docs.check.url);
    setSt({ ...st, newBank: false, nbName: '', nbType: '', nbAcct: '', nbRouting: '', docs: { ...st.docs, check: null } });
    dropErrs(['nbName', 'nbType', 'nbAcct', 'nbRouting', 'check']);
  };
  const onPick = (k, file) => {
    const prev = st.docs[k]; if (prev && prev.url) URL.revokeObjectURL(prev.url);
    const isImg = file && /^image\//.test(file.type);
    setSt({ ...st, docs: { ...st.docs, [k]: file ? { name: file.name, size: file.size, type: file.type, url: isImg ? URL.createObjectURL(file) : null } : null } });
    dropErrs([k]);
  };

  const next = () => {
    if (step === 1) { const e = asValidate1(f, sig); setE1(e); if (!Object.keys(e).length) goStep(2); }
    else if (step === 2) { const e = asValidate2(st); setE2(e); if (!Object.keys(e).length) goStep(3); }
  };
  const submit = () => { setAppId(String(Math.floor(1000000 + Math.random() * 9000000))); goStep(4); };
  const startAddNew = () => {
    Object.values(st.docs).forEach((d) => d && d.url && URL.revokeObjectURL(d.url));
    setSt({ ...AS_ST_EMPTY }); setE2({}); setAddNew(true); goStep(2);
  };

  return (
    <div className="anim-in" ref={top}>
      <FlowHead onBack={onBack} title="Add Store" sub="Validate ownership, enter the new store's details, review, and confirm." step={step === 4 ? 5 : step} steps={AS_STEPS} />
      <FlowCard padding={false}>
        <div className="p-6">
          <div>
            {step === 1 ? <ASValidateOwnership f={f} set={set1} e={e1} sig={sig} onSig={onSig} padKey={padKey} onClearSig={() => { setSig(null); setPadKey((n) => n + 1); }} />
              : step === 2 ? <ASNewStore s={st} set={set2} e={e2} onOpenNb={openNb} onCloseNb={closeNb} onPick={onPick} />
              : step === 3 ? <ASReview f={f} st={st} addNew={addNew} />
              : <ASSubmitted appId={appId} onAddNew={startAddNew} />}
            {needed && step === 1 && <ASNeededDrawer onClose={() => setNeeded(false)} />}
          </div>
          {step < 4 && <FlowFooter>
            {step === 3 && <BtnGhost onClick={() => goStep(addNew ? 2 : 1)} className="border border-border-soft inline-flex items-center gap-1.5"><span className="w-4 h-4 inline-flex">{Icon.edit}</span>Edit</BtnGhost>}
            <div className="flex-1" />
            {step === 1 && <button onClick={() => setNeeded(true)} className="text-[12.5px] font-bold text-text-2 hover:text-text-1 px-2">What's needed?</button>}
            {step === 3 ? <BtnPrimary onClick={submit}>Submit</BtnPrimary> : <BtnPrimary onClick={next}>Next</BtnPrimary>}
          </FlowFooter>}
        </div>
      </FlowCard>
    </div>
  );
}

Object.assign(window, { AddStoreFlow });
