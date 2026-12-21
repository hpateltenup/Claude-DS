// Account Lookup — ID Verification + CPNI gate (live, interactive).
// Replaces the legacy "ID Verification and Customer CPNI Attestation" flow
// and the old refill-alias. Direction A (approved): horizontal QPAY stepper,
// one step per screen, Disclosure read-aloud band + Yes/No in the footer.
// Gate ALWAYS fires before any account detail · hard-stop on any "No" ·
// single line · lookup by phone · EN/ES via tr.
//
//   CARRIER → LOOKUP → ID → IDENTITY → CPNI → ACCOUNT   (any No → FAIL hard-stop)
//   IDENTITY "Does not match" → NAME → (Send PIN) → PIN → CPNI · (Name mismatch → FAIL)

// Demo account the lookup resolves to (any 10-digit number not ending 0000).
const ACCT = {
  name: 'Marcus Delgado',
  plan: 'Unlimited Plus',
  planCode: 'GP82',
  rate: 65.0,
  balance: 103.75,
  due: 'Apr 3, 2026',
  renews: 'Jun 21, 2026',
  device: 'Samsung Galaxy A15',
  os: 'Android 14',
  sim: '8934 0388 2444 9128 037',
};

// No-entry glyph (simple circle + slash).
const ALStop = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
    <circle cx="12" cy="12" r="9" />
    <path d="M5.6 5.6l12.8 12.8" strokeLinecap="round" />
  </svg>
);

// Paper-plane / send glyph (Send / Resend PIN).
const ALSend = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2 11 13" />
    <path d="M22 2l-7 20-4-9-9-4z" />
  </svg>
);

// Neutral outline action button (non-destructive secondary, e.g. Resend PIN).
function ALOutline({ children, onClick }) {
  return (
    <button onClick={onClick}
      className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-text-1 hover:border-text-3 transition-colors flex items-center gap-2 whitespace-nowrap">
      {children}
    </button>
  );
}

// Blocking / "No" action button — outline that turns red on hover.
function ALNeg({ children, onClick }) {
  return (
    <button onClick={onClick}
      className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-qp-red hover:border-qp-red/50 transition-colors flex items-center gap-2 whitespace-nowrap">
      {children}
    </button>
  );
}

// Column matching the matched-account card (SPAccountCard / Quick Pay).
function ALCol({ label, children, mono }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 truncate ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}

function ALDetailRow({ label, children, mono }) {
  return (
    <div className="py-2 border-b border-border-soft last:border-0">
      <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-text-3 mb-0.5">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}

// ── Change Plan: plan card + full-details drawer ─────────────────────
function CPStat({ label, value }) {
  return (
    <div className="min-w-0">
      <div className="text-[9px] font-bold uppercase tracking-[0.07em] text-text-3">{label}</div>
      <div className="text-[12px] font-semibold text-text-1 truncate">{value}</div>
    </div>
  );
}
function CPFeat({ children }) {
  return (
    <div className="flex items-start gap-2">
      <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 mt-px text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}>
        <span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span>
      </span>
      <span className="text-[12px] text-text-2 leading-snug">{children}</span>
    </div>
  );
}
function PlanCardDetailed({ plan, selected, current, onDetails, onSelect, badge, notes }) {
  const tr = t[window.LANG || 'en'];
  return (
    <div onClick={onSelect}
      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col ' + (onSelect ? 'cursor-pointer ' : '') +
        (selected ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
      <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' +
        (selected ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
        {/* Optional badge = design-system VBadge (variant "tag") in the header, with the title — as VPlanCard. badge: { value, severity } */}
        {/* Title: always one line with "…" (full name on hover) — same as the reference GenMobile card, at every width. */}
        <span className="min-w-0 flex-1 flex flex-col items-start gap-1">
          {badge && window.QpayDesignSystem_d083ea && window.QpayDesignSystem_d083ea.VBadge && React.createElement(window.QpayDesignSystem_d083ea.VBadge, { variant: 'tag', severity: badge.severity, value: badge.value })}
          <span title={plan.name} className="block max-w-full text-[14px] font-bold tracking-tight-2 text-text-1 truncate">{plan.name}</span>
        </span>
        <span className="flex items-baseline gap-0.5 flex-shrink-0">
          <span className="text-[11px] font-bold text-text-2">$</span>
          <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none">{plan.price.toFixed(0)}</span>
          <span className="text-[10px] font-semibold text-text-3 ml-0.5 whitespace-nowrap">{plan.perLabel || '/mo'}</span>
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        {current && (
          <div className="flex items-center gap-1.5 mb-3 text-qp-sage text-[11px] font-semibold">
            <span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>
            {tr.cpCurrentLine}
          </div>
        )}
        {/* Extra plan notes (e.g. "Annual plan") — same line as "This line's current plan", in place of badges. */}
        {(notes || []).filter(Boolean).map((n, i) => (
          <div key={i} className="flex items-center gap-1.5 mb-3 text-qp-sage text-[11px] font-semibold">
            <span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>{n}
          </div>
        ))}
        <div className="flex flex-col gap-2 mb-3">
          {(plan.perks || []).slice(0, 3).map((p, i) => <CPFeat key={i}>{p}</CPFeat>)}
          {onDetails && (
            <button onClick={(e) => { e.stopPropagation(); onDetails(plan); }} className="flex items-center gap-2 text-left group">
              <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}>
                <svg viewBox="0 0 24 24" className="w-2.5 h-2.5" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
              </span>
              <span className="text-[12px] text-text-2 leading-snug group-hover:text-text-1">{plan.moreLabel || tr.cpMore}</span>
            </button>
          )}
        </div>
        {(plan.stats ? plan.stats.length > 0 : true) && <div className="mt-auto pt-3 border-t border-border-soft flex items-center justify-between gap-3">
          {(plan.stats || [[tr.cpTalk, plan.talk], [tr.cpText, plan.text], [tr.cpData, plan.data]]).map(([l, v], n, all) => plan.stats
            ? <div key={n} className="min-w-0" style={{ flex: n === all.length - 1 ? '1 1 auto' : '0 0 auto' }}><CPStat label={l} value={v} /></div>
            : <CPStat key={n} label={l} value={v} />)}
        </div>}
      </div>
    </div>
  );
}
// Change Plan plan-details uses the shared Activation PlanDetailsDrawer
// (window.PlanDetailsDrawer) so both flows present an identical drawer.

// In-card step heading — carries the per-step label now that the flow header
// stays constant for the whole flow.
function StepHeading({ title, sub }) {
  return (
    <div className="mb-4">
      <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{title}</h3>
      {sub && <div className="text-[12px] text-text-2 mt-1">{sub}</div>}
    </div>
  );
}

function AccountLookup({ tr, carrierId, mode = 'lookup', onCancel, onChangeCarrier, onAdd, onCricket, onGen, onVerizon, onSimple, onTracfone }) {
  const carrierLocked = !!carrierId;
  const [carrier, setCarrier] = React.useState(carrierId || null);
  const [phone, setPhone] = React.useState('');
  const [stage, setStage] = React.useState(carrierId ? 'lookup' : 'carrier'); // carrier|lookup|id|identity|name|pin|cpni|account|fail
  const [idAck, setIdAck] = React.useState(false);
  const [cpniAck, setCpniAck] = React.useState(false);
  const [planAck, setPlanAck] = React.useState(false);
  const [pin, setPin] = React.useState('');
  const [pinResent, setPinResent] = React.useState(false);
  const resendTimer = React.useRef(null);
  const [selectedPlan, setSelectedPlan] = React.useState(null);
  const [detailsPlan, setDetailsPlan] = React.useState(null);
  const [fail, setFail] = React.useState(null); // { reason, step }
  const [consentDenied, setConsentDenied] = React.useState(false); // CPNI consent-denied notice before continuing

  const carrierObj = CARRIERS.find((c) => c.id === carrier);
  const planList = (carrier && PLANS[carrier]) || [];
  const currentPlan = planList.find((p) => p.name === ACCT.plan) || planList[0];
  const found = phone.length === 10 && !phone.endsWith('0000');
  const notFound = phone.length === 10 && phone.endsWith('0000');

  const fmtPhone = (n) => {
    const p = n.padEnd(10, '•');
    return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`;
  };

  const press = (k) => {
    if (k === 'del') setPhone((p) => p.slice(0, -1));
    else if (phone.length < 10) setPhone((p) => p + k);
  };

  // Physical keyboard on the lookup step.
  React.useEffect(() => {
    if (stage !== 'lookup') return;
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter' && found) { setStage('id'); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, phone, found]);

  const reset = () => { setPhone(''); setStage('lookup'); setIdAck(false); setCpniAck(false); setPlanAck(false); setSelectedPlan(null); setFail(null); setPin(''); setPinResent(false); };
  const hardStop = (reason, step) => { setFail({ reason, step }); setStage('fail'); };

  // Alternate identity path when the ID name does not match: send a one-time
  // PIN to the line and verify it before continuing the CPNI gate.
  const sendPin = () => { setPin(''); setPinResent(false); setStage('pin'); };
  const resendPin = () => {
    setPin('');
    setPinResent(true);
    if (resendTimer.current) clearTimeout(resendTimer.current);
    resendTimer.current = setTimeout(() => setPinResent(false), 2800);
  };

  // Change carrier mid-flow: defer to the hub if provided, else re-pick locally.
  const changeCarrier = () => {
    if (onChangeCarrier) onChangeCarrier();
    else { setCarrier(null); setPhone(''); setStage('carrier'); }
  };

  // "Refill / add plan" — add a service payment to the cart, exactly like
  // Quick Pay's add-to-cart (the cart applies carrier fees + tax).
  const addPayment = () => {
    if (!carrierObj || !onAdd) return;
    onAdd({
      title: `${carrierObj.name} ${tr.alServicePayment}`,
      sub: `${fmtPhone(phone)} · $${ACCT.balance.toFixed(2)}`,
      price: ACCT.balance,
      icon: Icon.refill,
      meta: { carrier: carrierObj, phone, amount: ACCT.balance, fee: 0, servicePayment: true },
    });
  };

  // "Change plan" — add the plan change to the cart (cart applies fees + tax).
  const addChangePlan = () => {
    if (!carrierObj || !selectedPlan || !onAdd) return;
    onAdd({
      title: `${carrierObj.name} ${tr.cpServicePayment}`,
      sub: `${fmtPhone(phone)} · ${selectedPlan.name}`,
      price: selectedPlan.price,
      icon: Icon.plan,
      meta: { carrier: carrierObj, phone, plan: selectedPlan, changePlan: true },
    });
  };

  const planStages = ['selectplan', 'confirm', 'disclaimer'];
  const inPlanFlow = mode === 'changePlan' || planStages.includes(stage);

  const stepMap = inPlanFlow
    ? { carrier: 1, lookup: 2, id: 3, identity: 3, name: 3, pin: 3, cpni: 3, selectplan: 4, confirm: 5, disclaimer: 6 }
    : { carrier: 1, lookup: 2, id: 3, identity: 3, name: 3, pin: 3, cpni: 3, account: 4 };
  const stepNum = stepMap[stage] ?? (fail ? 3 : 1);
  const steps = inPlanFlow
    ? [
        { n: 1, label: tr.alStepCarrier },
        { n: 2, label: tr.alStepLookup },
        { n: 3, label: tr.cpStepVerify },
        { n: 4, label: tr.cpStepChange },
        { n: 5, label: tr.cpStepConfirm },
        { n: 6, label: tr.cpStepPay },
      ]
    : [
        { n: 1, label: tr.alStepCarrier },
        { n: 2, label: tr.alStepLookup },
        { n: 3, label: tr.cpStepVerify },
        { n: 4, label: tr.alStepAccount },
      ];

  // Carrier chip shows once a carrier is chosen (every step after CARRIER).
  const chip = stage === 'carrier' ? null : carrier;

  // Header stays constant for the whole flow; per-step labels live in-card.
  const flowTitle = mode === 'changePlan' ? tr.planChangeTitle : tr.accountLookupTitle;
  const flowSub = mode === 'changePlan' ? tr.planChangeDesc : tr.accountLookupDesc;

  const backBtn = (to) => (
    <BtnGhost onClick={to}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
  );

  return (
    <div>
      <FlowHead onBack={onCancel} title={flowTitle} sub={flowSub}
        step={stepNum} steps={steps} carrierId={chip} onChangeCarrier={changeCarrier} tr={tr} />

      <FlowCard>
        {/* STEP 1 — Carrier selection (skipped when a carrier is preset) */}
        {stage === 'carrier' && (
          <div className="anim-in">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">{tr.alSelectCarrier}</h3>
            <div className="text-[12px] text-text-2 mb-4">{tr.alCarrierPick}</div>
            <div className="grid grid-cols-3 gap-3">
              {CARRIERS.filter(c => !c.paymentOnly).map((c) => {
                const cs = c.comingSoon;
                return (
                  <button key={c.id}
                    onClick={() => { if (cs) return; if (c.id === 'cricket' && onCricket) { onCricket(); return; } if (c.id === 'genmobile' && onGen) { onGen(); return; } if (c.id === 'verizon' && onVerizon) { onVerizon(); return; } if (c.id === 'simple' && onSimple) { onSimple(); return; } if (c.id === 'tracfone' && onTracfone) { onTracfone(); return; } setCarrier(c.id); setStage('lookup'); }}
                    aria-disabled={cs || undefined}
                    className={
                      'relative p-5 rounded-xl border bg-surface text-left transition-all flex flex-col items-center justify-center gap-2 min-h-[120px] ' +
                      (cs ? 'border-border-soft opacity-50 cursor-not-allowed grayscale'
                          : 'border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')
                    }>
                    <CarrierLogo id={c.id} size={40} bare />
                    <div className="text-[11px] text-text-2">{tr.alPrepaidService}</div>
                    {cs && <div className="absolute top-2 right-2 text-[9px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-1.5 py-0.5 leading-none">{tr.comingSoon}</div>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2 — Lookup by phone */}
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div>
                <div className="bg-surface-2 border border-border-soft rounded-2xl p-5">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{tr.alPhoneLabel}</div>
                  <div className="font-mono text-[34px] font-bold tabular-nums tracking-tight-3 text-text-1 flex items-center whitespace-nowrap">
                    <span className={phone.length === 0 ? 'text-text-3' : ''}>{fmtPhone(phone)}</span>
                    {phone.length < 10 && <span className="inline-block w-0.5 h-7 bg-qp-red animate-pulse ml-1" />}
                  </div>
                </div>

                {notFound && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border p-3.5 anim-in"
                    style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">{tr.alNotFound}</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">{tr.alNotFoundSub}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Keypad */}
              <div className="grid grid-cols-3 gap-2 w-[260px]">
                {['1','2','3','4','5','6','7','8','9','',0,'del'].map((k, i) => {
                  if (k === '') return <div key={i} />;
                  if (k === 'del') return (
                    <button key={i} onClick={() => press('del')}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all">
                      <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
                    </button>
                  );
                  return (
                    <button key={i} onClick={() => press(String(k))}
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all">
                      {k}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Matched line — full width below, details gated */}
            {found && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{tr.alMatchedLine}</div>
                <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                  <div className="flex items-center gap-6">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{tr.alNumber}</div>
                      <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{fmtPhone(phone)}</div>
                    </div>
                    <ALCol label={tr.alStatus}><span className="text-qp-sage font-semibold">● {tr.alActive}</span></ALCol>
                    <ALCol label={tr.alAcctDetails}>
                      <span className="inline-flex items-center gap-1.5 text-text-3">
                        <span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>{tr.alHiddenDetail}
                      </span>
                    </ALCol>
                  </div>
                </div>
              </div>
            )}

            <FlowFooter>
              {backBtn(carrierLocked ? onCancel : () => setStage('carrier'))}
              <div className="flex-1" />
              <BtnPrimary disabled={!found} onClick={() => setStage('id')}>{tr.alBeginVerify}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 2 — Present government ID */}
        {stage === 'id' && (
          <div className="anim-in">
            <StepHeading title={tr.alIdTitle} sub={tr.alIdSub} />
            <Disclosure body={tr.alCopyId} acked={idAck} onAck={setIdAck} label={tr.alAck} />
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <ALNeg onClick={() => hardStop(tr.alReasonNoId, 3)}><span className="w-4 h-4 inline-flex">{ALStop}</span>{tr.alIdNo}</ALNeg>
              <BtnPrimary disabled={!idAck} onClick={() => setStage('identity')}>{tr.alIdYes}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 3 — Validate customer identity */}
        {stage === 'identity' && (
          <div className="anim-in">
            <StepHeading title={tr.alIdentityTitle} sub={tr.alIdentitySub} />
            <p className="text-[13px] text-text-2 m-0 mb-4 leading-relaxed" style={{ textWrap: 'pretty' }}>{tr.alValidate}</p>
            <div className="rounded-xl border border-border-soft bg-surface-2 p-5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{tr.alOwner}</div>
              <div className="text-[34px] font-extrabold tracking-tight-3 text-text-1 leading-none">{ACCT.name}</div>
              <div className="text-[12px] text-text-2 mt-2 font-mono tabular-nums">{fmtPhone(phone)}</div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('id'))}
              <div className="flex-1" />
              <ALNeg onClick={() => setStage('name')}><span className="w-4 h-4 inline-flex">{ALStop}</span>{tr.alIdentityNo}</ALNeg>
              <BtnPrimary onClick={() => setStage('cpni')}>{tr.alIdentityYes}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 3a — Validate customer name (alternate path after ID mismatch) */}
        {stage === 'name' && (
          <div className="anim-in">
            <StepHeading title={tr.alNameTitle} sub={tr.alNameSub} />
            <p className="text-[13px] text-text-2 m-0 mb-4 leading-relaxed" style={{ textWrap: 'pretty' }}>{tr.alNameInstruction}</p>
            {/* Account owner name — single-surface card, matches Validate Identity */}
            <div className="rounded-xl border border-border-soft bg-surface-2 p-5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{tr.alOwner}</div>
              <div className="text-[34px] font-extrabold tracking-tight-3 text-text-1 leading-none">{ACCT.name}</div>
              <div className="text-[12px] text-text-2 mt-2 font-mono tabular-nums">{fmtPhone(phone)}</div>
            </div>
            {/* Decision guidance — neutral note card; semantic icon chips only */}
            <div className="mt-4 rounded-xl border border-border-soft bg-surface overflow-hidden">
              {/* Legal-name rule → "Name does not match" */}
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="w-7 h-7 rounded-lg grid place-items-center flex-shrink-0 bg-[rgba(185,35,29,0.10)] text-qp-red">
                  <span className="w-4 h-4 inline-flex">{ALStop}</span>
                </span>
                <p className="text-[12.5px] text-text-2 leading-snug m-0" style={{ textWrap: 'pretty' }}>{tr.alNameLegalNote}</p>
              </div>
              {/* Fictitious / abbreviated rule → "Send 1-time PIN" */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-t border-border-soft">
                <span className="w-7 h-7 rounded-lg grid place-items-center flex-shrink-0 bg-qp-sage/10 text-qp-sage">
                  <span className="w-4 h-4 inline-flex">{ALSend}</span>
                </span>
                <p className="text-[12.5px] text-text-2 leading-snug m-0" style={{ textWrap: 'pretty' }}>{tr.alNameFictitiousNote}</p>
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('identity'))}
              <div className="flex-1" />
              <ALNeg onClick={() => hardStop(tr.alReasonNoName, 4)}><span className="w-4 h-4 inline-flex">{ALStop}</span>{tr.alNameNo}</ALNeg>
              <BtnPrimary onClick={sendPin}>
                <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{ALSend}</span>{tr.alSendPin}</span>
              </BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 3b — PIN verification (after Send 1-time PIN) */}
        {stage === 'pin' && (
          <div className="anim-in">
            <StepHeading title={tr.alPinTitle} sub={tr.alPinSub} />
            <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
              <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.mail}</span>
              <div>
                <div className="text-[13px] font-bold text-text-1">{tr.alPinSent} <span className="font-mono tabular-nums">{fmtPhone(phone)}</span></div>
                <p className="text-[12px] text-text-2 m-0 mt-0.5">{tr.alPinAsk}</p>
              </div>
            </div>
            {pinResent && (
              <div className="mt-3 flex items-center gap-2 text-qp-sage text-[12px] font-semibold anim-in">
                <span className="w-4 h-4 inline-flex">{Icon.check}</span>{tr.alPinResent}
              </div>
            )}
            <div className="mt-4 rounded-xl border border-border-soft bg-surface-2 p-5">
              <FieldLabel>{tr.alPinLabel}</FieldLabel>
              <FieldInput
                big mono autoFocus
                inputMode="numeric"
                placeholder="••••••"
                value={pin}
                maxLength={6}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => { if (e.key === 'Enter' && pin.length === 6) setStage('cpni'); }}
              />
            </div>
            <FlowFooter>
              {backBtn(() => setStage('name'))}
              <div className="flex-1" />
              <ALOutline onClick={resendPin}><span className="w-4 h-4 inline-flex">{ALSend}</span>{tr.alPinResend}</ALOutline>
              <BtnPrimary disabled={pin.length !== 6} onClick={() => setStage('cpni')}>{tr.alPinSubmit}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 4 — CPNI attestation */}
        {stage === 'cpni' && (
          <div className="anim-in">
            <StepHeading title={tr.alCpniTitle} sub={tr.alCpniSub} />
            <Disclosure body={tr.alCopyCpni} acked={cpniAck} onAck={setCpniAck} label={tr.alAck} />
            <FlowFooter>
              {backBtn(() => setStage('identity'))}
              <div className="flex-1" />
              <ALNeg onClick={() => setConsentDenied(true)}><span className="w-4 h-4 inline-flex">{ALStop}</span>{tr.alCpniNo}</ALNeg>
              <BtnPrimary disabled={!cpniAck} onClick={() => setStage(mode === 'changePlan' ? 'selectplan' : 'account')}>{tr.alCpniYes}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 5 — Account dashboard */}
        {stage === 'account' && (
          <div className="anim-in">
            <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold">
              <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
              {tr.alVerified}
            </div>

            <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
              <div className="flex items-center gap-5">
                <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{tr.alOwner}</div>
                  <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap">{ACCT.name}</div>
                </div>
                <ALCol label={tr.alNumber} mono>{fmtPhone(phone)}</ALCol>
                <ALCol label={tr.alStatus}><span className="text-qp-sage font-semibold">● {tr.alActive}</span></ALCol>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{tr.alBalanceDue}</div>
                  <div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums">${ACCT.balance.toFixed(2)}</div>
                  <div className="text-[11px] text-text-2 mt-0.5 whitespace-nowrap">{tr.alDue} {ACCT.due}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-5">
              <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.phone}</span>
                  <span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{tr.alDeviceLine}</span>
                </div>
                <ALDetailRow label={tr.alDevice}>{ACCT.device}</ALDetailRow>
                <ALDetailRow label={tr.alOs}>{ACCT.os}</ALDetailRow>
                <ALDetailRow label={tr.alSim} mono>{ACCT.sim}</ALDetailRow>
              </div>
              <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.plan}</span>
                  <span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{tr.alPlan}</span>
                </div>
                <ALDetailRow label={tr.alPlanName}>{ACCT.plan}</ALDetailRow>
                <ALDetailRow label={tr.alPlanCode} mono>{ACCT.planCode}</ALDetailRow>
                <ALDetailRow label={tr.alMonthlyRate} mono>${ACCT.rate.toFixed(2)}</ALDetailRow>
                <ALDetailRow label={tr.alRenews}>{ACCT.renews}</ALDetailRow>
              </div>
            </div>

            <FlowFooter>
              {backBtn(() => setStage('cpni'))}
              <div className="flex-1" />
              <ALNeg onClick={() => setStage('selectplan')}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>{tr.alChangePlan}</ALNeg>
              <BtnPrimary onClick={addPayment}>
                <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{tr.alRefill}</span>
              </BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 6 — Select new plan (change-plan flow) */}
        {stage === 'selectplan' && (
          <div className="anim-in">
            <StepHeading title={tr.cpSelectTitle} sub={tr.cpSelectSub} />
            <div className="grid grid-cols-3 gap-3 items-stretch">
              {planList.map((p) => (
                <PlanCardDetailed key={p.id} plan={p} selected={selectedPlan?.id === p.id} current={currentPlan?.id === p.id}
                  onSelect={() => setSelectedPlan(p)} onDetails={setDetailsPlan} />
              ))}
            </div>
            <FlowFooter>
              {backBtn(() => setStage(mode === 'changePlan' ? 'cpni' : 'account'))}
              <div className="flex-1" />
              <ALNeg onClick={onCancel}><span className="w-4 h-4 inline-flex">{ALStop}</span>{tr.cpKeep}</ALNeg>
              <BtnPrimary disabled={!selectedPlan} onClick={() => setStage('confirm')}>{tr.cpContinue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 7 — Change plan confirmation */}
        {stage === 'confirm' && selectedPlan && (
          <div className="anim-in">
            <StepHeading title={tr.cpConfirmTitle} sub={tr.cpConfirmSub} />
            {(() => { const _rn = new Date(); _rn.setDate(_rn.getDate() + 30); window.__cpRenew = _rn.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); return null; })()}
            <div className="grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
              <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">{tr.cpCurrentPlan}</div>
              <div></div>
              <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red">{tr.cpNewPlan}</div>
              <div className="text-center text-[11px] font-semibold text-text-2 mb-2">Expires <b className="text-text-1 font-bold">Jul 28, 2026</b></div>
              <div></div>
              <div className="text-center text-[11px] font-semibold text-text-2 mb-2">Renews <b className="text-text-1 font-bold">{window.__cpRenew}</b></div>
              <PlanCardDetailed plan={currentPlan} current onDetails={setDetailsPlan} />
              <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <PlanCardDetailed plan={selectedPlan} selected onDetails={setDetailsPlan} />
            </div>
            <FlowFooter>
              {backBtn(() => setStage('selectplan'))}
              <div className="flex-1" />
              <ALNeg onClick={onCancel}><span className="w-4 h-4 inline-flex">{ALStop}</span>{tr.cpKeep}</ALNeg>
              <BtnPrimary onClick={() => setStage('disclaimer')}>{tr.cpContinue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 8 — Change plan disclaimer */}
        {stage === 'disclaimer' && selectedPlan && (
          <div className="anim-in">
            <StepHeading title={tr.cpDiscTitle} sub={tr.cpDiscSub} />
            <Disclosure body={tr.cpDisclaimer} acked={planAck} onAck={setPlanAck} label={tr.cpDiscAck} />
            <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <div className="flex justify-between items-center text-[12px] text-text-2">
                <span>{selectedPlan.name} — {tr.cpChangeLine}</span>
                <span className="font-mono tabular-nums">${selectedPlan.price.toFixed(2)}</span>
              </div>
              <div className="pt-2.5 mt-1 border-t border-border-soft flex justify-between items-center text-[16px] font-bold text-text-1">
                <span>{tr.cpDueToday}</span><span className="font-mono tabular-nums">${selectedPlan.price.toFixed(2)}</span>
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('confirm'))}
              <div className="flex-1" />
              <ALNeg onClick={onCancel}><span className="w-4 h-4 inline-flex">{ALStop}</span>{tr.cpKeep}</ALNeg>
              <BtnPrimary disabled={!planAck} onClick={addChangePlan}>{tr.cpAddToCart} · ${selectedPlan.price.toFixed(2)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* HARD STOP — verification failed */}
        {stage === 'fail' && fail && (
          <div className="anim-in">
            <div className="py-4 flex flex-col items-center text-center">
              <span className="w-16 h-16 rounded-2xl grid place-items-center text-qp-red mb-4" style={{ background: 'rgba(185,35,29,0.08)' }}>
                <span className="w-8 h-8 inline-flex">{ALStop}</span>
              </span>
              <h3 className="text-[20px] font-bold tracking-tight-3 text-text-1 m-0">{tr.alFailTitle}</h3>
              <p className="text-[13px] text-text-2 max-w-[420px] mt-2 mb-0 leading-relaxed" style={{ textWrap: 'pretty' }}>{tr.alFailBody}</p>
              <div className="mt-5 w-full max-w-[480px] rounded-xl border p-4 flex items-start gap-3 text-left"
                style={{ background: 'rgba(185,35,29,0.05)', borderColor: 'rgba(185,35,29,0.25)' }}>
                <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                <div>
                  <div className="text-[13px] font-bold text-text-1">{tr.alReasonLabel}: {fail.reason}</div>
                  <p className="text-[12px] text-text-2 m-0 mt-0.5">{tr.alFailHint}</p>
                </div>
              </div>
            </div>
            <FlowFooter>
              <div className="flex-1" />
              <ALNeg onClick={reset}><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{tr.alStartOver}</ALNeg>
              <BtnPrimary onClick={onCancel}>{tr.alClose}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>
      {detailsPlan && window.PlanDetailsDrawer && (
        <window.PlanDetailsDrawer
          plan={detailsPlan}
          carrier={carrierObj}
          isSelected={selectedPlan?.id === detailsPlan.id}
          onClose={() => setDetailsPlan(null)}
          onSelect={() => { setSelectedPlan(detailsPlan); setDetailsPlan(null); }}
        />
      )}

      {/* CPNI consent-denied notice — shown before advancing to the account */}
      {consentDenied && (
        <div className="absolute inset-0 z-50 grid place-items-center anim-in">
          <div className="absolute inset-0 bg-black/40" />
          <div role="dialog" aria-modal="true"
            className="relative w-[460px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
            <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
              <span className="w-8 h-8 rounded-lg grid place-items-center text-qp-orange flex-shrink-0" style={{ background: 'rgba(216,122,38,0.10)' }}>
                <span className="w-[18px] h-[18px] inline-flex">{ALStop}</span>
              </span>
              <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{tr.alConsentDeniedTitle}</h3>
            </div>
            <div className="px-6 py-5">
              <p className="text-[13px] text-text-2 leading-relaxed m-0" style={{ textWrap: 'pretty' }}>{tr.alConsentDeniedBody}</p>
            </div>
            <div className="px-6 pb-5 flex justify-end">
              <BtnPrimary onClick={() => { setConsentDenied(false); setStage(mode === 'changePlan' ? 'selectplan' : 'account'); }}>{tr.alOk}</BtnPrimary>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

window.AccountLookup = AccountLookup;
window.PlanCardDetailed = PlanCardDetailed;
