// Simple Mobile — service steps rendered inside SmService (M4–M9) + the services Tweaks cog.
// Each step owns its footer. Chargeable services end in "Add to cart · <amount>" (common cart → POS home);
// SIM Swap and Number Change call the carrier directly and return to the account.
const smBack = (fn, label = 'Back') => <BtnGhost onClick={fn}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{smT(label)}</span></BtnGhost>;
const smCartMeta = (kind, extra) => ({ noTax: true, noCarrierFee: true, sm: { kind, ...extra } });

// M5 — Change Plan (CHANGE · CONFIRM) — SIMPLE-MOBILE-CHANGE-PLAN-FINAL-SPEC.
// Design = reference GenMobile Change Plan (B-03 / B-04): StepHeading · PlanCardDetailed grid · effective-date bar with
// DS VSelectButton · Current → New comparison. Logic = Simple Mobile legacy (spec §6–§8).
// Service-plan catalog (serviceMethodId 120) — every plan, no hotspot filter (Q70). Spec §12 mock plans + the hotspot plans.
const SM_CP_CATALOG = [
  { id: 'cp25', productCode: '205102', carrierProductCode: 'SMNAPP30025', name: 'Simple Mobile $25 Plan', amount: 25, planLenght: '30 Days', data: '15GB', talk: 'Unlimited', text: 'Unlimited', autoPay: '',
    abbr: ['15GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'], full: ['15GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'] },
  { id: 'cp30', productCode: '205130', carrierProductCode: 'SMNAPP30030', name: 'Simple Mobile $30 Plan', amount: 30, planLenght: '30 Days', data: '20GB', talk: 'Unlimited', text: 'Unlimited', autoPay: '',
    abbr: ['20GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'], full: ['20GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'] },
  { id: 'cp40', productCode: '205140', carrierProductCode: 'SMNAPP30040', name: 'Simple Mobile $40 Plan', amount: 40, planLenght: '30 Days', data: '30GB', talk: 'Unlimited', text: 'Unlimited', autoPay: '',
    abbr: ['30GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'], full: ['30GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'] },
  { id: 'cp50', productCode: '205150', carrierProductCode: 'SMNAPP30050', name: 'Simple Mobile $50 Unlimited', amount: 50, planLenght: '30 Days', data: 'Unlimited', talk: 'Unlimited', text: 'Unlimited', autoPay: '',
    abbr: ['Nationwide 5G', '10GB mobile hotspot'], full: ['Unlimited high-speed data', 'Unlimited talk and text', 'Nationwide 5G coverage', '10GB mobile hotspot'] },
  { id: 'cp60', productCode: '205160', carrierProductCode: 'SMNAPP30060', name: 'Simple Mobile $60 Unlimited', amount: 60, planLenght: '30 Days', data: 'Unlimited', talk: 'Unlimited', text: 'Unlimited', autoPay: '',
    abbr: ['Nationwide 5G', '15GB mobile hotspot', 'Unlimited international calling'], full: ['Unlimited high-speed data', 'Unlimited talk and text', 'Nationwide 5G coverage', '15GB mobile hotspot', 'Unlimited international calling'] },
  { id: 'cp35h', productCode: '205235', carrierProductCode: 'SMHSPT0035', name: 'Simple Mobile Hotspot $35 Plan', amount: 35, planLenght: '30 Days', data: '30GB', talk: '—', text: '—', autoPay: '',
    abbr: ['30GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'], full: ['30GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'] },
  { id: 'cp55h', productCode: '205255', carrierProductCode: 'SMHSPT0055', name: 'Simple Mobile Hotspot $55 Plan', amount: 55, planLenght: '30 Days', data: '100GB', talk: '—', text: '—', autoPay: '',
    abbr: ['100GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'], full: ['100GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'] },
];
const SM_CP_WARN = '*Be aware — All remaining balance and/or remaining days in your current plan will be lost.';

// Account Information (spec §4.1) — from the customer lookup; same green summary card as the account page.
function SmCpAccountCard({ s }) {
  const { acct } = s;
  // Main Phone Number = the customer's saved phone: the typed one, or the one an ESN lookup's answer returned (8 Dec legacy
  // fix #91175 — it used to be the ESN cut to 10 digits, Q17). Blank after an ESN lookup with no phone ("PIN only").
  const main = acct.phone ? smFmtPhone(acct.phone) : 'N/A';
  const F = ({ label, mono, children }) => (
    <div className="min-w-0 flex-1"><div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{label}</div><div className={'text-[13px] font-semibold text-text-1 truncate ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div></div>
  );
  return (
    <div className="rounded-xl border p-5 mb-5" role="group" aria-label="Account Information" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-5">
        <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{smT('Main Phone Number')}</div>
          <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap font-mono tabular-nums">{main || '—'}</div>
        </div>
        <F label={smT('Account Status')}>{String(acct.status || '—').replace(/_/g, ' ')}</F>
        <F label={smT('Account ID')} mono>{acct.accountId || '—'}</F>
        <F label={smT('Total Active Lines')} mono>{acct.activeLines}</F>
      </div>
    </div>
  );
}

function SmChangePlanStep({ s }) {
  const { tw, line } = s;
  const { VSelectButton } = window.QpayDesignSystem_d083ea || {};
  const [plans, setPlans] = React.useState(null); // null = loading
  const [sel, setSel] = React.useState(null);     // nothing pre-selected (§6.2)
  const [eff, setEff] = React.useState('next');   // Next Billing Cycle by default, every time CONFIRM opens (§7.4)
  const [details, setDetails] = React.useState(null);
  // C1 brand + C2 catalog on entering CHANGE (§6.1).
  const loadCatalog = () => s.wait('Loading...', 700, () => {
    if (tw.cpCatalog === 'error') { s.bad('Fetching Brand Products. Error: Request failed with status code 500'); return setPlans([]); }
    const list = tw.cpCatalog === 'empty' ? [] : SM_CP_CATALOG;
    setPlans(list); setSel(id => (list.some(p => p.id === id) ? id : null));
  });
  React.useEffect(() => { loadCatalog(); }, [tw.cpCatalog]);
  React.useEffect(() => { if (s.stage === 'svc2') setEff('next'); }, [s.stage]);
  const list = plans || [];
  const plan = list.find(p => p.id === sel) || null;

  // Line 1 plan as the Current-plan tweak shapes it (§7.1 cases).
  const l1 = tw.cpCurrent === 'carrier' ? { ...line, productCode: '205199', carrierProductCode: 'SMNAPP30050', productName: 'Simple Mobile $50 Unlimited' }
    : tw.cpCurrent === 'outdated' ? { ...line, productCode: 'SMOLD00025', carrierProductCode: 'SMOLD00025', productName: 'Simple Mobile $25 Legacy' }
    : tw.cpCurrent === 'noCode' ? { ...line, productCode: '', carrierProductCode: '' } : line;
  const current = !l1.productCode ? null
    : list.find(p => p.productCode === l1.productCode)
    || list.find(p => p.carrierProductCode === l1.carrierProductCode)
    || { id: 'cur', productCode: l1.productCode, carrierProductCode: l1.carrierProductCode, name: l1.productName || l1.productCode, amount: 0, planLenght: '30 Days', data: '', talk: 'Unlimited', text: 'Unlimited', autoPay: '', abbr: [], full: [] };
  const isChange = !!current && !!plan && current.carrierProductCode !== plan.carrierProductCode; // carrier-code rule (§7.2)

  const cancel = () => { setSel(null); s.leave(); }; // clears the plan → the previous screen (account page, or VERIFY from the tile)
  const pay = () => s.wait('Loading...', 900, () => {
    if (tw.cpPricing === 'error') { s.bad('Request failed with status code 500'); s.bad('Validation failed'); return; }
    if (tw.cpPricing === 'noTotal') return s.bad('Validation failed');
    if (tw.cpCart === 'fail') return s.bad('Failed to create invoice');
    // C3 plan-change pricing answer (spec §10.3). The cart charges totalAmountWithDiscount — the carrier total after
    // discounts, for every line the answer returns (Q82) — not the catalog price on the plan card (Q14).
    const last4 = String(s.acct.phone || '').slice(-4);
    const orderItems = [{ planInformation: { productCode: plan.productCode, planWithDiscount: tw.cpPricing === 'carrierDiff' ? 25 : plan.amount }, deviceInformation: { phoneNumber: last4 } }];
    // Multi-line: the answer also returns the account's other active lines at their current plan price (Q82).
    if (tw.cpPricing === 'multi') s.acct.lines.slice(1).filter(l => !SM_INACTIVE.includes(l.status)).forEach(l => orderItems.push({ planInformation: { productCode: l.productCode, planWithDiscount: l.planAmount || 0 }, deviceInformation: { phoneNumber: String(l.phone).slice(-4) } }));
    const answer = { totalAmountWithDiscount: orderItems.reduce((a, o) => a + o.planInformation.planWithDiscount, 0), orderItems };
    // Order lines built as legacy: changed line = new plan, full phone; other lines = their current plan, phone XXXXXX{last4}.
    const lines = answer.orderItems.map(o => o.deviceInformation.phoneNumber === last4
      ? { phone: s.acct.phone, productName: plan.name, productCode: plan.productCode, carrierProductCode: plan.carrierProductCode, planAmount: o.planInformation.planWithDiscount }
      : { phone: 'XXXXXX' + o.deviceInformation.phoneNumber, productCode: o.planInformation.productCode, planAmount: o.planInformation.planWithDiscount });
    s.finish([{ title: 'Simple Mobile Plan Change', sub: `${smShortName(plan.name)} · ${eff === 'now' ? 'Immediately' : 'Next Billing Cycle'}${lines.length > 1 ? ` · ${lines.length} lines` : ''}`,
      price: answer.totalAmountWithDiscount, icon: Icon.plan,
      meta: smCartMeta('changePlan', { isRedeemedNow: eff === 'now', totalAmountWithDiscount: answer.totalAmountWithDiscount, lines, paymentEndpoint: 'order/redemption-payment' }) }]);
  });
  const card = (p, props) => <window.PlanCardDetailed plan={smToCardPlan(p)} {...props} />;
  const label = (t, red) => <div className={'self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] mb-2 ' + (red ? 'text-qp-red' : 'text-text-3')}>{smT(t)}</div>;

  return (
    <div className="anim-in">
      {s.stage === 'svc1' && (
        <>
          {/* Same heading and empty state as the reference GenMobile / Cricket change plan. */}
          <StepHeading title={smT('Select new plan')} sub={smT('Tap \u201cMore\u201d on a plan for the full breakdown.')} />
          {plans && list.length === 0 ? (
            <GenEmpty icon={Icon.plan} title="No Products found" />
          ) : (
            <div className="grid gap-3 items-stretch" style={TF_GRID3} role="radiogroup" aria-label="Service plans">
              {list.map(p => (
                <div key={p.id} role="radio" aria-checked={sel === p.id} tabIndex={0} className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qp-red"
                  onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSel(p.id); } }}>
                  {/* Current plan card: "This line's current plan" line, same as the reference GenMobile Change Plan. */}
                  {card(p, { selected: sel === p.id, current: !!current && current.carrierProductCode === p.carrierProductCode, onSelect: () => setSel(p.id), onDetails: () => setDetails(p) })}
                </div>
              ))}
            </div>
          )}
          <FlowFooter>
            {smBack(cancel)}
            <div className="flex-1" />
            <BtnPrimary disabled={!plan} onClick={() => (plan ? s.setStage('svc2') : s.bad('Please select a plan'))}>{smT('Continue')}</BtnPrimary>
          </FlowFooter>
        </>
      )}
      {s.stage === 'svc2' && plan && (
        <>
          {/* Same confirmation as the reference GenMobile change plan (and this design's other carriers): Current plan →
              New plan with the arrow between; same plan = yellow "No plan change" notice + the selected plan centred. */}
          <StepHeading title={smT('Change plan confirmation')} sub={smT('Confirm the switch before adding it to the cart')} />
          {isChange ? (
            <div className="grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
              {label('Current plan')}<div />{label('New plan', true)}
              {card(current, { current: true, onDetails: () => setDetails(current) })}
              <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2" aria-hidden="true"><svg viewBox="0 0 24 24" className="w-4 h-4" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
              {card(plan, { selected: true, onDetails: () => setDetails(plan) })}
            </div>
          ) : (<>
            <div className="flex items-center gap-3 rounded-xl border px-4 py-3.5 mb-5" role="status" style={{ background: 'rgba(250,174,66,0.12)', borderColor: 'rgba(250,174,66,0.4)' }}>
              <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
              <div><div className="text-[13px] font-bold uppercase text-text-1">{smT('No plan change')}</div><p className="text-[11.5px] text-text-2 m-0 mt-0.5">{smT('You have chosen not to change your plan.')}</p></div>
            </div>
            <div className="w-[240px] mx-auto">
              <div className="text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red mb-2">{smT('Selected Plan')}</div>
              {/* Same card as in the plan list: current-plan line + "More…" for the full details. */}
              {card(plan, { selected: true, current: true, onDetails: () => setDetails(plan) })}
            </div>
          </>)}
          {/* Change Effective — same bar as the reference GenMobile change plan (yellow icon · label + note · DS VSelectButton). */}
          <div className="mt-5 rounded-xl border border-border-soft bg-surface-2 p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-qp-yellow text-white grid place-items-center flex-shrink-0 mt-0.5"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
                <div className="min-w-0">
                  <div id="sm-cp-eff" className="text-[13px] font-bold text-text-1">Change Effective:</div>
                  <div id="sm-cp-warn" className="text-[11px] text-text-2 mt-0.5 leading-snug" style={{ textWrap: 'pretty' }}>{smT(SM_CP_WARN)}</div>
                </div>
              </div>
              <div aria-labelledby="sm-cp-eff" aria-describedby="sm-cp-warn" className="flex-shrink-0 self-start mt-0.5">
                {VSelectButton
                  ? React.createElement(VSelectButton, { key: 'smeff' + eff, options: [{ value: 'next', label: smT('Next Billing Cycle') }, { value: 'now', label: smT('Immediately') }], modelValue: eff, onChange: v => v && setEff(v) })
                  : <Seg options={[{ value: 'next', label: smT('Next Billing Cycle') }, { value: 'now', label: smT('Immediately') }]} value={eff} onChange={setEff} />}
              </div>
            </div>
            {/* No amount on the confirm step (no Due today / Starting next bill rows). */}
          </div>
          <FlowFooter>
            {smBack(() => s.setStage('svc1'))}
            <div className="flex-1" />
            <BtnPrimary onClick={pay}>{smT('Add to cart')}</BtnPrimary>
          </FlowFooter>
        </>
      )}
      {/* Full Plan Details drawer: CHANGE → Select selects; CONFIRM → both buttons only close (Q87). */}
      {details && <SmPlanDrawer plan={details} isSelected={sel === details.id} onClose={() => setDetails(null)}
        onSelect={() => { if (s.stage === 'svc1' && details.id !== 'cur') setSel(details.id); setDetails(null); }} />}
    </div>
  );
}

// M6 — SIM Swap (NEW SIM) — direct carrier call, no cart.
function SmSimSwapStep({ s }) {
  // Same shape as the reference GenMobile SIM Swap (C-04 NEW SIM → C-05 REVIEW → direct call). Legacy Simple Mobile:
  // "Processing SIM Swap..." · success toast → Simple Mobile service tiles · "SIM Swap failed. Error:". No cart and no payment.
  const [sim, setSim] = React.useState('');
  const [touched, setTouched] = React.useState(false);
  const locked = s.line.lock;
  // H1 — Current SIM only when the device check returns it (resources.sim); hidden when empty.
  const curSim = s.tw.swapSim === 'empty' ? '' : (s.line.sim || '');
  const err = !sim ? 'SIM is required' : sim.length < 19 ? 'SIM must be greater than 19 digits' : '';
  const submit = () => s.wait('Processing SIM Swap...', 1000, () => {
    if (s.tw.swapResult === 'fail') return s.bad('SIM Swap failed. Error: The SIM entered is not valid for this device.');
    if (s.tw.swapResult === 'server') return s.bad('SIM Swap failed. Error: An unknown error occurred');
    s.home('SUCCESS!! You have successfully Changed your SIM Number'); // D1 — green toast, then the Simple Mobile service tiles
  });
  if (s.stage === 'svc2') return (
    <div className="anim-in">
      <StepHeading title={smT('Review')} sub="Confirm the SIM change, then tap Confirm." />
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><window.ReviewCard label={smT('Phone Number')}><span className="font-mono tabular-nums">{smLinePhone(s.line.phone)}</span></window.ReviewCard></div>
        {curSim && <window.ReviewCard label={smT('Current SIM')}><span className="font-mono tabular-nums">{curSim}</span></window.ReviewCard>}
        <div className={curSim ? '' : 'col-span-2'}><window.ReviewCard label={smT('New SIM')}><span className="font-mono tabular-nums">{sim}</span></window.ReviewCard></div>
      </div>
      <FlowFooter>
        {smBack(() => s.setStage('svc1'))}
        <div className="flex-1" />
        <BtnPrimary onClick={submit}>{smT('Confirm')}</BtnPrimary>
      </FlowFooter>
    </div>
  );
  return (
    <div className="anim-in">
      {locked && <SmMsg severity="error" className="mb-4">{SM_LOCK_TIP}</SmMsg>}
      <StepHeading title={smT('New SIM')} />
      <FlowGrid>
        <FlowSection num={1} title={smT('Line')} sub="The number moving to the new SIM.">
          <GenReadOnly label={smT('Phone Number')} value={smLinePhone(s.line.phone)} mono />
          {curSim && <div className="mt-3"><GenReadOnly label={smT('Current SIM')} value={curSim} mono /></div>}
        </FlowSection>
        <FlowSection num={2} title={smLbl('New SIM Number*')} sub="Scan or type the replacement SIM — numbers only.">
          <label htmlFor="sm-s-sim" className="sr-only">{smT('New SIM Number')}</label>
          <FieldInput id="sm-s-sim" mono inputMode="numeric" autoComplete="off" maxLength={20} value={sim} disabled={locked} aria-invalid={!!(touched && err)}
            onBlur={() => setTouched(true)} onChange={e => setSim(smDigits(e.target.value, 20))} />
          {touched && err && <GenErr>{smT(err)}</GenErr>}
        </FlowSection>
      </FlowGrid>
      <FlowFooter>
        {smBack(s.leave)}
        <div className="flex-1" />
        <BtnPrimary disabled={locked || !!err} onClick={() => s.setStage('svc2')}>{smT('Continue')}</BtnPrimary>
      </FlowFooter>
    </div>
  );
}

// M7 — Number Change (CONFIRM) — reference sm-numberchange.jsx 04 layout. Direct carrier call, no cart, no price.
// The confirm question (drawer) was already answered before VERIFY (tile) or before this step (account page).
// Success → green toast, then the Simple Mobile service tiles. Failure → error toast, stay here.
const SM_NC_IMEI = '356789104523871';
function SmNumberChangeStep({ s }) {
  const linePhone = s.acct.phone || ''; // ESN lookup with no phone → empty phone number is sent (legacy Q17)
  const zip = s.line.zip || '';
  // Success stays on 04 CONFIRM (reference sm-numberchange.jsx): success message + Change record, then Done → Simple Mobile tiles.
  const [done, setDone] = React.useState(false);
  const go = () => s.wait('Changing Phone Number...', 1000, () => {
    try { console.info('[API] POST /order/phone-change', { phoneNumber: linePhone, zipCode: zip, esn: SM_NC_IMEI }); } catch (e) {}
    const r = smReadTw().ncResult;
    if (r === 'fail') return s.bad('Failed to change phone number. Error: No numbers available in this area.');
    if (r === 'failNoMsg') return s.bad('Failed to change phone number. Error: An unknown error occurred');
    setDone(true);
  });
  const shown = linePhone ? smFmtPhone(linePhone) : 'N/A';
  return (
    <div className="anim-in">
      <StepHeading title={smT('Confirm the below details')} sub={smT(done ? 'The carrier has given this line a new phone number.' : 'Check the line below, then tap Change Number to give it a new phone number.')} />
      {done && <div className="mb-4 anim-in" role="status"><SmMsg severity="success" title="Phone number changed successfully!">The line keeps the same device and ZIP code. Tap Done to go back to Simple Mobile.</SmMsg></div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          {done ? (
            <div className="rounded-xl border border-border-soft bg-surface-2 p-4 anim-in">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">{smT('Change record')}</div>
              <ol className="m-0 p-0 list-none">
                <li className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="w-6 h-6 rounded-full grid place-items-center bg-surface border border-border-strong text-text-3 flex-shrink-0"><i className="pi pi-minus text-[10px]" aria-hidden="true"></i></span>
                    <span className="w-px flex-1 bg-border-strong my-1" />
                  </div>
                  <div className="pb-4">
                    <div className="text-[12px] font-semibold text-text-2">{smT('Previous number removed')}</div>
                    <div className="text-[15px] font-semibold font-mono tabular-nums text-text-3 line-through mt-0.5" aria-label={smT('Main Phone Number') + ' ' + shown + ', ' + smT('Replaced')}>{shown}</div>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 rounded-full grid place-items-center bg-qp-sage text-white flex-shrink-0"><i className="pi pi-check text-[10px]" aria-hidden="true"></i></span>
                  <div>
                    <div className="text-[12px] font-semibold text-text-1">{smT('New number assigned by the carrier')}</div>
                    <div className="text-[11.5px] text-text-2 mt-0.5">{smT('The customer receives it from Simple Mobile.')}</div>
                  </div>
                </li>
              </ol>
            </div>
          ) : <GAReviewCard label={smT('Main Phone Number')} mono>{shown}</GAReviewCard>}
        </div>
        <GAReviewCard label={smT('Current IMEI')} mono>{SM_NC_IMEI}</GAReviewCard>
        <GAReviewCard label={smT('Zip Code')} mono>{zip}</GAReviewCard>
      </div>
      <FlowFooter>
        {!done && smBack(s.leave)}
        <div className="flex-1" />
        {done ? <BtnPrimary onClick={() => s.finishHub([])}>{smT('Done')}</BtnPrimary> : <BtnPrimary onClick={go}>{smT('Change Number')}</BtnPrimary>}
      </FlowFooter>
    </div>
  );
}

// M8 — Device Upgrade (NEW DEVICE · REVIEW) — reference sm-deviceupgrade.jsx 04 / 05 layout.
// NEW DEVICE: the device check runs when a valid IMEI is typed or picked; Continue only opens REVIEW.
// REVIEW · Add to cart: BYOD eligibility check → registration → cart, all in one click (legacy). Both networks → Verizon.
const SM_UP_MOCK = { manualImei: '356938035643809', autoSim: '8901260882291348706', billingAccountId: '7700112233', fallbackInv: { name: 'Samsung Galaxy A15 5G', serial: '351234567890123' } };
const SM_UP_ESN_RE = /^[0-9]{15,18}$/;
function SmUpgradeStep({ s }) {
  const { tw } = s;
  const DS = window.QpayDesignSystem_d083ea || {};
  const inv = typeof useInventory === 'function' ? useInventory() : null;
  const [imei, setImei] = React.useState('');
  const [unit, setUnit] = React.useState(null);
  const [devState, setDevState] = React.useState(null); // null | eligSim | eligNoSim | ineligible | byod | error
  const [sim, setSim] = React.useState('');
  const [zip, setZip] = React.useState('');
  const linePhone = s.acct.phone || ''; // ESN lookup with no phone → empty phone number (legacy Q17)
  const inCart = (v) => JSON.stringify(s.cartItems || []).includes('"serialNumber":"' + v + '"');
  const imeiValid = SM_UP_ESN_RE.test(imei);
  const dup = imeiValid && inCart(imei);
  const eligible = devState === 'eligSim' || devState === 'eligNoSim' || devState === 'byod';
  const simLocked = devState === 'eligSim';
  const setupOn = eligible; // API error / ineligible / not checked → SIM and ZIP stay disabled
  const simErr = sim.length < 19 ? 'SIM must be greater than 19 digits' : '';
  const zipErr = !/^[0-9]{5}$/.test(zip) ? 'Zip Code must be 5 digits long' : '';
  const canContinue = imeiValid && !dup && eligible && !simErr && !zipErr;
  // Device check (order/device-type). API error → no message (legacy); re-type or re-pick the IMEI to check again.
  const checkDevice = (v, mode) => {
    setDevState(null); setSim(''); setZip('');
    if (!SM_UP_ESN_RE.test(v) || inCart(v)) return;
    s.wait('Validating', 600, () => {
      const m = mode || smReadTw().upDevResult || 'eligSim';
      setDevState(m);
      if (m === 'eligSim') setSim(SM_UP_MOCK.autoSim); // read-only autofill
    });
  };
  const setImeiValue = (v, u) => { setImei(v); setUnit(u || null); checkDevice(v); };
  const prefill = (mode) => {
    if (mode === 'inventory') {
      let u = null;
      if (inv && inv.skus) inv.skus.filter(x => x.serialized && x.onHand > 0 && (x.cat === 'phones' || x.cat === 'devices')).some(x => { const a = inv.availableUnits(x.id)[0]; if (a) u = { name: x.name, serial: a.serial, skuId: x.id }; return !!u; });
      u = u || SM_UP_MOCK.fallbackInv;
      setImeiValue(u.serial, u);
    } else setImeiValue(SM_UP_MOCK.manualImei, null);
  };
  React.useEffect(() => { if (!imei) prefill(tw.upEntry || 'manual'); }, []);
  const first = React.useRef(true);
  React.useEffect(() => { if (first.current) return; if (s.stage === 'svc1' && imei) checkDevice(imei); }, [tw.upDevResult]);
  React.useEffect(() => { if (first.current) return; if (s.stage === 'svc1') prefill(tw.upEntry); }, [tw.upEntry]);
  React.useEffect(() => { first.current = false; }, []);

  const addToCart = () => {
    const t = smReadTw();
    const cart = (carrier) => {
      if (t.upCart === 'fail') return s.bad('Failed to create invoice');
      const body = { BillingAccountId: SM_UP_MOCK.billingAccountId, ZipCode: zip, PhoneNumber: linePhone, ESN: imei, SIM: sim };
      const invoiceItem = { skuCode: 'spifd-transaction', invoiceItemDesc: 'Simple Mobile Device Upgrade', quantity: 1, serialNumber: imei, unitPrice: 0,
        extensions: [{ InvoiceItemExtensionMasterID: 6, Value: JSON.stringify({ fullUrl: '{VITE_SIMPLEMOBILE_API_URL}order/phone-upgrade', body }) }] };
      s.finishHub([{ title: 'Simple Mobile Device Upgrade', sub: `${linePhone ? smFmtPhone(linePhone) : 'N/A'} · ${smMoney(0)}`, price: 0,
        icon: <i className="pi pi-mobile text-[16px] leading-none" aria-hidden="true"></i>,
        meta: { noTax: true, noCarrierFee: true, servicePayment: true, sm: { kind: 'upgrade', imei, sim, zip, byod: devState === 'byod', network: carrier || '' }, cartPayload: { items: [invoiceItem], suppressOpenCart: true } } }]);
    };
    if (devState !== 'byod') return cart();
    // BYOD: eligibility check → registration → cart (one click). Failure toasts in legacy order.
    s.wait("Looks like you're bringing your own device! Cool, let's get it registered.", 900, () => {
      const r = t.upByod || 'vzw';
      if (r === 'none') { s.bad('Device not eligible'); s.bad('Device is not eligible for upgrade.'); return; }
      if (r === 'timeout') { s.bad('Verification timed out. Please try again.'); s.bad('Device is not eligible for upgrade.'); return; }
      const carrier = r === 'tmo' ? 'TMO' : 'VZW'; // both eligible → Verizon (legacy)
      s.wait('Registering Device...', 800, () => {
        try { console.info('[API] POST order/byop-registration', { IMEI: imei, SIM: sim, ZipCode: zip, Brand: 'SIMPLE_MOBILE', CarrierName: carrier }); } catch (e) {}
        if (t.upReg === 'fail') { s.bad('Registration Failed'); s.bad('Device is not eligible for upgrade.'); return; }
        cart(carrier);
      });
    });
  };

  const badge = (sev, txt) => DS.VBadge ? React.createElement(DS.VBadge, { severity: sev }, txt) : <span>{txt}</span>;
  const Lbl = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{children}</label>;

  if (s.stage === 'svc2') return (
    <div className="anim-in">
      <StepHeading title={smT('1 · Upgrade details')} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2"><GAReviewCard label={smT('Phone Number')} mono>{linePhone ? smFmtPhone(linePhone) : 'N/A'}</GAReviewCard></div>
        <GAReviewCard label={smT('New IMEI')} mono>{imei}</GAReviewCard>
        <GAReviewCard label="SIM" mono>{sim}</GAReviewCard>
        <GAReviewCard label={smT('Zip Code')} mono>{zip}</GAReviewCard>
        <GAReviewCard label={smT('Device source')} sub={unit ? unit.name : null}>{smT(unit ? 'From inventory' : 'Manual entry')}</GAReviewCard>
      </div>
      <FlowFooter>
        {smBack(() => s.setStage('svc1'))}
        <div className="flex-1" />
        <BtnPrimary onClick={addToCart}>{smT('Add to cart')} {smMoney(0)}</BtnPrimary>
      </FlowFooter>
    </div>
  );
  return (
    <div className="anim-in">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        <FlowSection num={1} title={<span className="inline-flex items-center gap-2">{smT('New Device')}{devState === 'ineligible' && badge('danger', smT('Ineligible'))}{devState === 'byod' && badge('info', 'BYOD')}</span>}>
          <window.SerialField key={'imei-' + (unit ? unit.serial : 'm')} kind="device" carrierId="simple" value={imei} unit={unit} maxLength={18} label={smT('Device IMEI / ESN')} placeholder={smT('15–18 digits')}
            onChange={(v, u) => setImeiValue(u ? u.serial : smDigits(v, 18), u ? { name: u.name, serial: u.serial, skuId: u.skuId } : null)} />
          {imei.length > 0 && (!imeiValid || dup) && <GenErr>{smT(!imeiValid ? 'ESN must be at least 15 digits long' : 'This ESN / IMEI has already been added to the order.')}</GenErr>}
          {!unit && <FieldHint>{smT('Matches show SKU + serial number.')} {smT("We'll check if the device is branded or needs BYOP registration.")}</FieldHint>}
          {unit && <div className="mt-2 flex items-center gap-2 text-[12px] text-text-2"><span className="w-3.5 h-3.5 inline-flex text-qp-sage">{Icon.box}</span><span className="font-semibold text-text-1">{smT('From inventory')}</span><span className="truncate">· {unit.name}</span></div>}
          {devState === 'ineligible' && <GenErr>{smT('Device is not eligible for upgrade. Device must not have an existing account.')}</GenErr>}
        </FlowSection>
        <FlowSection num={2} title={smT('Device Setup')}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Lbl htmlFor="sm-du-sim">SIM</Lbl>
              <FieldInput id="sm-du-sim" mono autoComplete="off" value={sim} disabled={!setupOn} readOnly={simLocked} aria-invalid={!!(sim && simErr)}
                onChange={e => { if (!simLocked) setSim(e.target.value.trim()); }}
                className={(!setupOn ? 'opacity-50 cursor-not-allowed ' : '') + (simLocked ? 'bg-surface-2 text-text-2' : '')} />
              {setupOn && sim && simErr && <GenErr>{smT(simErr)}</GenErr>}
            </div>
            <div>
              <Lbl htmlFor="sm-du-zip">{smT('Zip Code')}</Lbl>
              <FieldInput id="sm-du-zip" mono inputMode="numeric" maxLength={5} autoComplete="off" value={zip} disabled={!setupOn} aria-invalid={!!(zip && zipErr)}
                onChange={e => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))} className={!setupOn ? 'opacity-50 cursor-not-allowed' : ''} />
              {setupOn && zip && zipErr && <GenErr>{smT(zipErr)}</GenErr>}
            </div>
          </div>
        </FlowSection>
      </div>
      <FlowFooter>
        {smBack(s.leave)}
        <div className="flex-1" />
        <BtnPrimary disabled={!canContinue} onClick={() => s.setStage('svc2')}>{smT('Continue')}</BtnPrimary>
      </FlowFooter>
    </div>
  );
}

// M9 — Reactivation
function SmReactivationStep({ s }) {
  const { tw, line } = s;
  const { VBadge } = window.QpayDesignSystem_d083ea || {};
  const plans = !tw.rePlans ? [] : SM_SVC_PLANS.filter(p => p.cat === (tw.reDevice === 'hotspot' ? 'HOTSPOT' : 'HANDSET'));
  const [sel, setSel] = React.useState(null);
  const [est, setEst] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [details, setDetails] = React.useState(null);
  const pick = (id) => {
    setSel(id); setEst(null); setErr('');
    s.wait('Getting plan pricing...', 900, () => {
      if (tw.rePricing === 'fail') return setErr('Could not calculate estimate. Please try again.');
      setEst(SM_SVC_PLANS.find(p => p.id === id).amount);
    });
  };
  return (
    <div className="anim-in">
      <StepHeading title="Reactivate Service" />
      <div className="rounded-xl border border-border-soft bg-surface-2 px-4 py-3 grid grid-cols-3 gap-x-6">
        <div className="min-w-0"><div className={genLbl + ' mb-0.5'}>Line to Reactivate</div><div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums">{smLinePhone(line.phone)}</div></div>
        <div className="min-w-0"><div className={genLbl + ' mb-0.5'}>{smT('Status')}</div>{VBadge ? <VBadge variant="tag" severity="warn" value={line.status} /> : line.status}</div>
        <div className="min-w-0"><div className={genLbl + ' mb-0.5'}>{smT('ZIP Code')}</div><div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums">{line.zip || '—'}</div></div>
      </div>
      <div className="mt-5"><StepHeading title={smT('Select a Plan')} /></div>
      {plans.length === 0 ? <SmMsg severity="warn">No eligible plans found for this line. Please contact support.</SmMsg> : <SmPlanGrid plans={plans} sel={sel} onPick={pick} onDetails={setDetails} />}
      {err && <SmMsg severity="error" className="mt-4">{err}</SmMsg>}
      {est != null && <div className="mt-4"><SmPriceBox rows={[]} total={est} totalLabel="Estimated Total" /></div>}
      <FlowFooter>
        {smBack(s.leave)}
        <div className="flex-1" />
        <BtnGhost onClick={s.leave}>{smT('Cancel')}</BtnGhost>
        <BtnPrimary disabled={est == null} onClick={() => s.finish([{ title: `Simple Mobile Reactivation - ${smLinePhone(line.phone)}`, sub: SM_SVC_PLANS.find(p => p.id === sel).name, price: est, icon: Icon.refill, meta: smCartMeta('reactivation', { phone: line.phone, hotspot: tw.reDevice === 'hotspot' }) }])}>
          Reactivate & Pay · Add to cart · {smMoney(est || 0)}
        </BtnPrimary>
      </FlowFooter>
      {details && <SmPlanDrawer plan={details} isSelected={sel === details.id} onClose={() => setDetails(null)} onSelect={() => { pick(details.id); setDetails(null); }} />}
    </div>
  );
}

// Dropdown tweak row (label left, select right). Top-level so it keeps its identity between renders.
function SmTwSelectRow({ tw, setTw, title, hint, k, options }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border-soft mt-2 pt-2.5">
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-text-1">{title}</div>
        {hint && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{hint}</div>}
      </div>
      <select value={String(tw[k])} aria-label={title} onChange={e => { const o = options.find(x => String(x[0]) === e.target.value); setTw(k, o ? o[0] : e.target.value); }}
        className="w-[150px] flex-shrink-0 h-9 px-2.5 rounded-lg border border-border-soft bg-surface text-[12.5px] font-semibold text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
        {options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
      </select>
    </div>
  );
}

// ── Tweaks · Add Line (Add Line spec §7) — the same rows on the hub, the lookup flow and the activation ──────────
// Account active lines = customerAccount.totalActiveLines of the looked-up account, counted from the line controls
// (Lines on account · Line n status). Picking a number rewrites those controls so the account has exactly that many
// active lines. Line 1 keeps its status (0 needs line 1 not active, so it becomes INACTIVE; setting line 1 Active at 0
// makes it 1). Active lines past what lines 2–4 hold are added as extra active lines.
const smAcctActive = (tw) => smLookupAccount(tw, 'phone', '3055551001').activeLines;
function smSetActiveLines(n, line1) {
  const t = smReadTw();
  const on = (id) => !SM_INACTIVE.includes(smTwStatus(id));
  let l1 = line1 || t.line1;
  if (!line1 && n === 0 && on(l1)) l1 = 'inactive';
  if (line1 && n === 0 && on(l1)) n = 1;
  const others = n - (on(l1) ? 1 : 0); // active lines besides line 1
  const count = Math.min(4, 1 + others);
  const patch = { line1: l1, lineCount: count, activeCount: 1 + others > 4 ? n : 'few' };
  for (let k = 2; k <= count; k++) patch['l' + k] = 'active';
  smWriteTw({ ...t, ...patch });
}
function SmAddLineTw({ entry, onEntry, sub, onSub, hotspot }) {
  const [tw, setTw] = useSmTw();
  const n = smAcctActive(tw);
  const entries = [['tile', 'Add Line tile'], ['footer', 'Account page footer'], ['new', 'New Line Activation'], ...(hotspot ? [['hotspot', 'Hotspot Activation']] : [])];
  return (<>
    <SmTwHead>Add Line</SmTwHead>
    <div className="text-[11px] text-text-2 leading-snug">Rows that also appear further down are the same setting — they stay in step.</div>
    {onEntry && <SmTwSelectRow tw={{ e: entry || '' }} setTw={(k, v) => { if (v) onEntry(v); }} title="Entry point" k="e" options={[...(entry ? [] : [['', '—']]), ...entries]}
      hint="Opens the start of that path. Add Line tile → LOOKUP → VERIFY → Add Line. Account page footer → the account page (lookup + VERIFY done) with Add Line in the footer. New Line Activation → for comparison, with Account Setup." />}
    <SmTwSeg title="Account active lines" k="n" tw={{ n }} setTw={(k, v) => smSetActiveLines(v)} options={[0, 1, 2, 3, 4, 5].map(x => [x, String(x)])}
      hint="customerAccount.totalActiveLines. The Add Line chip starts after them (2 → Line 3 / 5); Review's Add Line is disabled when these + the order's lines = 5. At 5 the footer Add Line is disabled and the Add Line tile opens the account page. No message at 5 (legacy)." />
    <SmTwSeg title="Line 1 status" k="l1" tw={{ l1: ['active', 'inactive', 'pastDue'].includes(tw.line1) ? tw.line1 : null }} setTw={(k, v) => smSetActiveLines(n, v)}
      options={[['active', 'Active'], ['inactive', 'Inactive'], ['pastDue', 'PASTDUE']]}
      hint="The footer Add Line stays enabled in all three: only the 5-line rule disables it. PASTDUE skips VERIFY. Active lines stay as set above." />
    {onSub && <SmTwSeg title="Reactivation / Device Upgrade open" k="s" tw={{ s: sub ? 'on' : 'off' }} setTw={(k, v) => onSub(v === 'on')} options={[['off', 'Off'], ['on', 'On']]}
      hint="Account page. On opens Reactivation on the first inactive line, or Device Upgrade when every line is active. Back to Lookup and Add Line leave the footer while it's open." />}
    <SmTwSeg title="Pending Simple Mobile item in cart" k="pendingCart" tw={tw} setTw={setTw} options={[[false, 'No'], [true, 'Yes']]}
      hint="Yes blocks every Simple Mobile tile on the hub with the pending-transaction message, and disables Begin verification on LOOKUP (B11)." />
  </>);
}

function SmServiceTweaks({ show, kind, tw, setTw, at, onJump, addLine }) {
  // Same structure and wording as the reference Simple Mobile Number Change / Device Upgrade flows panel:
  // Test values · Jump to · 02 · Lookup · 03 · Verify PIN · Line …
  const after = SM_SVC[kind].tail[0] || 'ACCOUNT';
  return (
    <SmTwPanel show={show} title={'Simple Mobile · ' + (kind === 'upgrade' ? 'Device Upgrade' : SM_SVC[kind].title)}>
      <div className="text-[11px] text-text-2 leading-snug">Changes apply at once to the number already looked up.</div>
      <div className="mt-2 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test values">
        {[['Phone / ESN (found)', 'Any valid value'], ['ESN (real test)', SM_V_MOCK.esn], ['Ending 0000', 'Account not Found'], ['Ending 2222', 'No devices found'], ['Code (OTP)', SM_V_MOCK.code], ['Code → PIN (12416)', SM_V_MOCK.codeFb1], ['Code → PIN (12503)', SM_V_MOCK.codeFb2], ['Code → Locked (12432)', SM_V_MOCK.codeLock], ['Account PIN', SM_V_MOCK.pin], ['PIN → Locked', SM_V_MOCK.pinLock]].map(([k, v]) => (
          <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
        ))}
      </div>

      {addLine && <SmAddLineTw {...addLine} />}
      {(addLine || ['simSwap', 'changePlan', 'upgrade', 'numberChange'].includes(kind)) && <>
        <SmTwHead>Hotspot service payments</SmTwHead>
        <SmTwSeg tw={tw} setTw={setTw} title="Hotspot service payments flag" k="hsPayFlag" options={[[true, 'On'], [false, 'Off']]}
          hint="SimpleMobileHotSpotServicePaymentsIsEnabled. Off + a hotspot line: the account page doesn't open (Add Line / SIM Swap / Change Plan / Device Upgrade / Number Change: the service doesn't open) — back to the Simple Mobile home after VERIFY, no message. VERIFY shows as normal." />
        <SmTwSeg tw={tw} setTw={setTw} title="Looked-up line is a hotspot device" k="reDevice" options={[['phone', 'No'], ['hotspot', 'Yes']]}
          hint="Same setting as Reactivation · Hotspot line (hotspot plans only)." />
      </>}

      <SmTwHead>Dev notes</SmTwHead>
      <div className="text-[11px] text-text-2 leading-snug mt-1.5">No Phone/ESN selector. Type is detected by length: 10 digits = LINE, 15–18 digits = HANDSET; the lengths never overlap in legacy (phone exactly 10, ESN /^[0-9]{15,18}$/), so the API calls and verification are the same as legacy.</div>

      <SmTwHead>Jump to</SmTwHead>
      <SmTwSeg tw={{ at }} setTw={(k, v) => onJump(v)} title="Screen" hint="Opens a step with the test number filled in, using the options below." k="at" options={[['lookup', '02'], ['verify', '03'], ['after', '04 ' + after]]} />

      <SmTwHead>02 · Lookup</SmTwHead>
      {/* One control, as spec §13.2 (8 Dec): the ESN options mock customerAccount.identifier in the lookup answer. */}
      <SmTwSelectRow tw={{ lb: tw.lookupBy !== 'esn' ? 'phone' : tw.esnId === 'none' ? 'esnNone' : 'esnPhone' }}
        setTw={(k, v) => smWriteTw({ ...smReadTw(), lookupBy: v === 'phone' ? 'phone' : 'esn', esnId: v === 'esnNone' ? 'none' : 'phone' })}
        title="Lookup by" k="lb" options={[['phone', 'Phone'], ['esnPhone', 'ESN – phone found'], ['esnNone', 'ESN – no phone (PIN only)']]}
        hint={'ESN – phone found: the answer returns the line’s phone ' + smFmtPhone(SM_V_MOCK.esnPhone) + ' → 03 works like a phone lookup and 04 shows it as Main Phone Number. ESN – no phone: 03 opens on the PIN (no code, no number) and Main Phone Number is blank. On 02 it prefills the field with the mock phone or ESN (there are no tabs); on later steps it applies at once.'} />
      <SmTwSelectRow tw={tw} setTw={setTw} title="Account lookup result" hint="Not found → Account not Found on 02 for any number. Found → Matched Line card; numbers ending 0000 are still not found." k="lookupResult" options={[['found', 'Found'], ['notFound', 'Not found'], ['noLines', 'No devices'], ['deviceErr', 'Device check failed']]} />
      <GenTwToggle title="Cart (B11)" hint="SPIFD item in cart → Begin verification is disabled, with the reason shown." on={!!tw.pendingCart} onClick={() => setTw('pendingCart', !tw.pendingCart)} />

      <SmTwHead>03 · Verify PIN</SmTwHead>
      <SmTwSeg tw={tw} setTw={setTw} title="PIN status" hint="Not verified → 03 asks for the PIN. Verified → 03 is skipped (on 03 it jumps to 04). Expired → back to 03 with the 15-min notice above the PIN boxes." k="pinState" options={[['notVerified', 'Not verified'], ['verified', 'Verified'], ['expired', 'Expired']]} />
      <SmTwSeg tw={tw} setTw={setTw} title="Verify mode" hint="Forces the 03 screen: PIN (default) · PIN fallback (carrier 12416 / 12503 — text code unavailable notice above the PIN) · Locked (12432 — no inputs, Back only). In PIN mode the test PINs 1241 / 1250 / 0000 trigger the same states through the normal flow. Lookup by ESN – no phone always opens on the PIN (no code to fall back from); Locked still applies." k="verify" options={[['pin', 'PIN'], ['fallback', 'PIN fallback'], ['locked', 'Locked']]} />

      <SmTwHead>04 · Line</SmTwHead>
      <GenTwRow title="Quick set" hint="Fills the line controls below.">
        <div className="flex flex-wrap gap-1.5">
          {[['All active', { lineCount: 2, line1: 'active', l2: 'active' }],
            ['Spec mixed', { lineCount: 4, line1: 'active', l2: 'inactive', l3: 'pastDue', l4: 'expired' }],
            ['L1 past due + L2 active', { lineCount: 2, line1: 'pastDue', l2: 'active' }],
            ['L1 active + L2 deactivated', { lineCount: 2, line1: 'active', l2: 'deactivated' }]].map(([label, v]) => (
            <button key={label} type="button" onClick={() => smWriteTw({ ...smReadTw(), activeCount: 'few', ...v })}
              className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:border-border-strong hover:bg-surface-2">{label}</button>
          ))}
        </div>
      </GenTwRow>
      <SmTwSeg tw={tw} setTw={setTw} title="Lines on account" k="lineCount" options={[[1, '1'], [2, '2'], [3, '3'], [4, '4']]} />
      <SmTwSelectRow tw={tw} setTw={setTw} title="Line 1 status" hint="Mocks devices[0].status. PASTDUE also skips 03 VERIFY." k="line1" options={SM_TW_STATUS} />
      {[2, 3, 4].filter(n => n <= (Number(tw.lineCount) || 2)).map(n => <SmTwSelectRow tw={tw} setTw={setTw} key={n} title={'Line ' + n + ' status'} k={'l' + n} options={SM_TW_STATUS} />)}
      <SmTwSelectRow tw={tw} setTw={setTw} title="Line 1 plan" k="line1Plan" options={[['current', 'Current'], ['discontinued', 'Outdated (Discontinued)'], ['notSpecified', 'No name (Not Specified)']]} />
      <SmTwSeg tw={tw} setTw={setTw} title="Amount-due pricing" hint="Failed = no Amount Due, no Refill." k="amountDue" options={[[true, 'OK'], [false, 'Failed']]} />
      <GenTwToggle title="Line lock" hint="Mocks devices[0].lineLockIndicator. Legacy: lock blocks Upgrade / SIM Swap only." on={tw.lineLock} onClick={() => setTw('lineLock', !tw.lineLock)} />
      {/* Active lines (Under 5 / 5) is now Add Line · Account active lines 0–5 at the top. */}

      {kind === 'accountLookup' && <>
        <SmTwHead>Reactivation</SmTwHead>
        <SmTwSelectRow tw={tw} setTw={setTw} title="Open on" hint="Only an inactive line opens." k="reOpen" options={[['off', 'Off'], ['line1', 'Line 1'], ['line2', 'Line 2'], ['line3', 'Line 3'], ['line4', 'Line 4']]} />
        <SmTwSelectRow tw={tw} setTw={setTw} title="Plans" k="rePlans" options={[[true, 'Some'], ['plain', 'Some + plain card'], ['none', 'None']]} />
        <SmTwSeg tw={tw} setTw={setTw} title="Hotspot line" k="reDevice" options={[['phone', 'No'], ['hotspot', 'Yes']]} />
        <SmTwSelectRow tw={tw} setTw={setTw} title="Price" hint="Applies on the next plan click." k="rePricing" options={[['pricing', 'Pricing…'], ['ok', 'Priced'], ['noTotal', 'No total'], ['fail', 'Call failed']]} />
        <SmTwSeg tw={tw} setTw={setTw} title="Cart add" k="reCart" options={[['ok', 'OK'], ['fail', 'Failed']]} />
        <SmTwHead>Refill</SmTwHead>
        <SmTwSelectRow tw={tw} setTw={setTw} title="Refill · cart add fails" hint="Refill (footer, or on Reactivate Service) can't add to the cart → error toast with the message, or “An unknown error occurred” when there is none." k="refillCart" options={[['ok', 'OK'], ['msg', 'Fails · with error message'], ['nomsg', 'Fails · no message']]} />
      </>}
      {kind === 'changePlan' && <>
        <SmTwHead>Change Plan</SmTwHead>
        <SmTwSelectRow tw={tw} setTw={setTw} title="Current plan" hint="How line 1's plan is found in the catalog (spec §7.1). No plan code = always NO PLAN CHANGE." k="cpCurrent" options={[['catalog', 'In catalog'], ['carrier', 'Carrier-code match'], ['outdated', 'Outdated ($0.00 card)'], ['noCode', 'No plan code']]} />
        <SmTwSeg tw={tw} setTw={setTw} title="Catalog" hint="Error = toast + No Products found." k="cpCatalog" options={[['plans', 'Plans'], ['empty', 'Empty'], ['error', 'Error']]} />
        <SmTwSelectRow tw={tw} setTw={setTw} title="Pricing (Agree & Pay)" hint="The cart price = totalAmountWithDiscount from the answer, not the plan card price. Multi-line = one total for every returned line (the other active lines at their current plan price). Carrier total differs = the spec's real test (plan card $50, charged $25)." k="cpPricing" options={[['ok', 'Success · 1 line'], ['multi', 'Success · multi-line'], ['carrierDiff', 'Success · carrier total differs ($25)'], ['noTotal', 'No total → Validation failed'], ['error', 'Server error → 2 toasts']]} />
        <SmTwSeg tw={tw} setTw={setTw} title="Cart add" k="cpCart" options={[['ok', 'OK'], ['fail', 'Failed']]} />
      </>}
      {kind === 'simSwap' && <><SmTwHead>04 · New SIM</SmTwHead><SmTwSeg tw={tw} setTw={setTw} title="Current SIM (device check)" hint="resources.sim from the device check. Empty → the Current SIM field and card are hidden." k="swapSim" options={[['returned', 'Returned'], ['empty', 'Empty']]} />
        <SmTwHead>05 · Review</SmTwHead><SmTwSeg tw={tw} setTw={setTw} title="Result" hint="Confirm calls the carrier directly. Success → green toast, then the Simple Mobile service tiles. Fail / Server error → error toast, stay on Review." k="swapResult" options={[['ok', 'Success'], ['fail', 'Fail'], ['server', 'Server error']]} /></>}
      {kind === 'numberChange' && <><SmTwHead>04 · Confirm</SmTwHead>
        <SmTwSelectRow tw={tw} setTw={setTw} title="Result" hint="Change Number calls the carrier directly. Success → success message + Change record on Confirm, Done → the Simple Mobile service tiles. Fail → error toast, stay on Confirm." k="ncResult" options={[['ok', 'Success'], ['fail', 'Fail · with error message'], ['failNoMsg', 'Fail · no message']]} /></>}
      {kind === 'upgrade' && <><SmTwHead>04 · New Device</SmTwHead>
        <SmTwSelectRow tw={tw} setTw={setTw} title="Device-type result" hint="order/device-type for the new IMEI. API error → no message, SIM and Zip stay disabled; re-type or re-pick the IMEI to check again." k="upDevResult" options={[['eligSim', 'Eligible + SIM'], ['eligNoSim', 'Eligible, no SIM'], ['ineligible', 'Ineligible (has account)'], ['byod', 'BYOD'], ['error', 'API error']]} />
        <SmTwSeg tw={tw} setTw={setTw} title="Entry mode" hint="Opens 04 with an inventory device picked or a manually typed IMEI." k="upEntry" options={[['inventory', 'Inventory'], ['manual', 'Manual IMEI']]} />
        <SmTwHead>05 · Review · Add to cart</SmTwHead>
        <SmTwSelectRow tw={tw} setTw={setTw} title="BYOD eligibility" hint="BYOD only. Runs on Add to cart, then registration, then the cart. Both → registers on Verizon (no picker)." k="upByod" options={[['vzw', 'VZW only'], ['tmo', 'TMO only'], ['both', 'Both'], ['none', 'None'], ['timeout', 'Timed out']]} />
        <SmTwSeg tw={tw} setTw={setTw} title="Registration" hint="BYOD only." k="upReg" options={[['ok', 'OK'], ['fail', 'Fails']]} />
        <SmTwSeg tw={tw} setTw={setTw} title="Cart add" hint="Fails → “Failed to create invoice”." k="upCart" options={[['ok', 'OK'], ['fail', 'Fails']]} /></>}
      {kind === 'reactivation' && <><SmTwSeg tw={tw} setTw={setTw} title="Device" k="reDevice" options={[['phone', 'Phone'], ['hotspot', 'Hotspot']]} /><SmTwSeg tw={tw} setTw={setTw} title="Plans" k="rePlans" options={[[true, 'Available'], [false, 'None']]} /><SmTwSeg tw={tw} setTw={setTw} title="Pricing" k="rePricing" options={[['ok', 'OK'], ['fail', 'Fail']]} /></>}
    </SmTwPanel>
  );
}

Object.assign(window, { SM_CP_CATALOG, SmCpAccountCard, SmChangePlanStep, SmSimSwapStep, SmNumberChangeStep, SmUpgradeStep, SmReactivationStep, SmServiceTweaks,
  smAcctActive, smSetActiveLines, SmAddLineTw });
