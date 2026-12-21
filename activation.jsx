// Activation wizard — Carrier → SIM/Device → Number → Plan → Customer → Review (Tailwind)

function Activation({ tr, carrierPre, dealer, onCancel, onChangeCarrier, onAdd, onCricket, onGen, onVerizon, onSimple, onTracfone, spApproval: spApprovalProp, setSpApproval: setSpApprovalProp }) {
  const [step, setStep] = React.useState(carrierPre ? 2 : 1);
  const [carrierId, setCarrierId] = React.useState(carrierPre || null);
  const [sim, setSim] = React.useState('');
  const [imei, setImei] = React.useState('');
  const [numberMode, setNumberMode] = React.useState('new');
  const [zip, setZip] = React.useState('');
  const [portNum, setPortNum] = React.useState('');
  const [portCarrier, setPortCarrier] = React.useState('');
  const [portAccount, setPortAccount] = React.useState('');
  const [portPin, setPortPin] = React.useState('');
  const [portZip, setPortZip] = React.useState('');
  const [plan, setPlan] = React.useState(null);
  const [detailsPlan, setDetailsPlan] = React.useState(null);
  const [cust, setCust] = React.useState({ first: '', last: '', email: '', phone: '', address: '', city: '', state: '', custZip: '' });
  const [simType, setSimType] = React.useState('physical');
  const [planAck, setPlanAck] = React.useState(false);
  const [reviewAck, setReviewAck] = React.useState(false);
  // SmartPay financing approval (amount available), persisted across all steps.
  // Controlled by App when provided so the cart can share the approval; falls
  // back to local state when Activation is used standalone.
  const [spApprovalLocal, setSpApprovalLocal] = React.useState(null);
  const spApproval = spApprovalProp !== undefined ? spApprovalProp : spApprovalLocal;
  const setSpApproval = setSpApprovalProp || setSpApprovalLocal;

  // ── Inventory lookup (inventory-preferred) ──
  // The ICCID / IMEI field doubles as a stock lookup: scanning or typing
  // surfaces matching in-stock units as suggestions, and a matched serial is
  // pulled from inventory on commit. Anything unmatched is saved as manual.
  const inv = useInventory();
  const [deviceUnit, setDeviceUnit] = React.useState(null); // matched stock device, or null

  const carrier = CARRIERS.find(c => c.id === carrierId);
  const carrierPlans = carrierId ? (PLANS[carrierId] || []) : [];

  React.useEffect(() => { setPlan(null); }, [carrierId]);

  // Pre-fill customer address ZIP from service ZIP once entered
  React.useEffect(() => {
    if (zip.length === 5 && !cust.custZip) setCust(c => ({ ...c, custZip: zip }));
  }, [zip]);

  const carrierOk = !!carrierId;
  const simOk = simType === 'esim' || sim.replace(/\D/g,'').length >= 19;
  const imeiOk = imei.replace(/\D/g,'').length === 15;
  const numberOk = numberMode === 'new'
    ? (zip.length === 5)
    : (zip.length === 5 && portNum.replace(/\D/g,'').length === 10 && portAccount && portPin && portCarrier && portZip.length === 5);
  const planOk = !!plan;
  const custOk = cust.first && cust.last && cust.email && cust.phone.replace(/\D/g,'').length === 10 && cust.address && cust.city && cust.state && cust.custZip.length === 5;
  const canNext = {1: carrierOk, 2: simOk && imeiOk, 3: numberOk, 4: planOk && planAck, 5: custOk}[step];

  // Reset the read-aloud acknowledgement whenever the chosen plan changes.
  React.useEffect(() => { setPlanAck(false); }, [plan?.id]);

  // A device picked from stock drives the SIM type: eSIM-capable handsets get
  // an eSIM (no physical SIM); otherwise the cashier enters a physical ICCID.
  React.useEffect(() => {
    if (!deviceUnit) return;
    if (deviceUnit.esim) { setSimType('esim'); setSim(''); }
    else setSimType('physical');
  }, [deviceUnit]);

  const steps = [
    { n: 1, label: 'CARRIER' },
    { n: 2, label: 'SIM' },
    { n: 3, label: 'NUMBER' },
    { n: 4, label: 'PLAN' },
    { n: 5, label: 'CUSTOMER' },
    { n: 6, label: 'REVIEW' },
  ];

  const simFee = simType === 'esim' ? 0 : 4.99;
  const actFee = 15.00;
  const planPrice = plan?.price || 0;
  const total = planPrice + simFee + actFee;

  const commit = () => {
    if (!carrier || !plan) return;
    // ── Account group — customer details (informational, no charge) ──
    const addr = [cust.address, cust.city, cust.state, cust.custZip].filter(Boolean).join(', ');
    const account = [
      ['First name', cust.first],
      ['Last name', cust.last],
      ['Email', cust.email],
      ['Phone', formatPhone(cust.phone)],
      ['Address', addr],
    ];
    account.forEach(([label, value]) =>
      onAdd({ cat: 'account', title: value || '—', sub: label, info: true, icon: Icon.users }));

    // ── Activation group — Plan is the billed line; SIM/IMEI/ZIP are info ──
    onAdd({
      cat: 'activation',
      title: `${carrier.name} · ${plan.name}`,
      sub: 'Plan',
      price: planPrice,
      asField: true,
      icon: Icon.plan,
      meta: { carrier, plan, numberMode, sim, imei, cust },
    });
    onAdd({ cat: 'activation', title: simType === 'esim' ? 'eSIM' : formatSim(sim), sub: simType === 'esim' ? 'SIM · eSIM' : 'SIM', info: true, icon: Icon.sim });
    onAdd({ cat: 'activation', title: formatImei(imei), sub: deviceUnit ? `IMEI · from stock (${deviceUnit.skuId})` : 'IMEI', info: true });
    onAdd({ cat: 'activation', title: zip || '—', sub: 'Service ZIP', info: true });

    // Decrement inventory when the device was pulled from stock.
    const ref = `ACT ${cust.last || ''}`.trim();
    if (inv && deviceUnit) inv.assignUnit(deviceUnit.skuId, deviceUnit.serial, ref);
  };

  const formatSim = (s) => s.replace(/\D/g,'').slice(0, 20).replace(/(.{4})/g, '$1 ').trim();
  const formatImei = (s) => s.replace(/\D/g,'').slice(0, 15);
  const formatPhone = (s) => {
    const d = s.replace(/\D/g,'').slice(0, 10);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `(${d.slice(0,3)}) ${d.slice(3)}`;
    return `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`;
  };

  return (
    <div>
      <FlowHead onBack={onCancel} title={tr.activationTitle} sub={tr.activationDesc} step={step} steps={steps}
        carrierId={carrierId} onChangeCarrier={onChangeCarrier} tr={tr} />

      <window.SmartPayActivation approval={spApproval} setApproval={setSpApproval} />

      <FlowCard>
        {/* STEP 1 — Carrier */}
        {step === 1 && (
          <div className="anim-in">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">Select Carrier</h3>
            <div className="text-[12px] text-text-2 mb-4">Pick the wireless carrier you're activating service on.</div>
            <div className="grid grid-cols-3 gap-3">
              {CARRIERS.filter(c => !c.paymentOnly).map(c => {
                const genOff = c.id === 'genmobile' && !!dealer && dealer.genmobileActivation === false;
                const cs = c.comingSoon || genOff;
                return (
                  <button key={c.id}
                    onClick={() => { if (cs) return; if (c.id === 'cricket' && onCricket) { onCricket(); return; } if (c.id === 'genmobile' && onGen) { onGen(); return; } if (c.id === 'simple' && onSimple) { onSimple(); return; } if (c.id === 'verizon' && onVerizon) { onVerizon(); return; } if (c.id === 'tracfone' && onTracfone) { onTracfone(); return; } setCarrierId(c.id); setStep(2); }}
                    aria-disabled={cs || undefined}
                    className={
                      'relative p-5 rounded-xl border bg-surface text-left transition-all flex flex-col items-center justify-center gap-2 min-h-[120px] ' +
                      (cs
                        ? 'border-border-soft opacity-50 cursor-not-allowed grayscale'
                        : 'border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')
                    }>
                    <CarrierLogo id={c.id} size={40} bare />
                    <div className="text-[11px] text-text-2">{c.id === 'tracfone' && window.TF_PRODUCTS ? TF_PRODUCTS.length : (PLANS[c.id] || []).length} prepaid plans</div>
                    {cs && (
                      <div className="absolute top-2 right-2 text-[9px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-1.5 py-0.5 leading-none">{genOff ? (window.LANG === 'es' ? 'No disponible' : 'Not available') : tr.comingSoon}</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2 — Device IMEI drives SIM */}
        {step === 2 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title="Device IMEI" sub="Scan, type, or pick from stock · dial *#06#">
                <SerialField kind="device" carrierId={carrierId} value={imei} unit={deviceUnit} maxLength={15}
                  label="IMEI" placeholder="Search by IMEI, SKU, or device name"
                  onChange={(d, u) => { setImei(d); setDeviceUnit(u); }} />
                {imeiOk && (
                  <div className="mt-3 flex items-center gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-lg p-3 anim-in">
                    <div className="w-7 h-7 rounded-full bg-qp-sage text-white grid place-items-center flex-shrink-0">
                      <span className="w-4 h-4 inline-flex">{Icon.check}</span>
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-1">Compatible with {carrier?.name}</div>
                      <div className="text-[11px] text-text-2 mt-0.5">{deviceUnit ? `${deviceUnit.name}${deviceUnit.color && deviceUnit.color !== '—' ? ' · ' + deviceUnit.color : ''} · Unlocked · 5G Ready` : 'Unlocked · 5G Ready'}</div>
                    </div>
                  </div>
                )}
              </FlowSection>

              <FlowSection num={2} title="SIM" sub="Detected from the device, or chosen manually">
                {deviceUnit ? (
                  deviceUnit.esim ? (
                    <div className="flex items-start gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-xl p-3.5 anim-in">
                      <div className="w-10 h-10 rounded-lg bg-qp-sage text-white grid place-items-center flex-shrink-0">
                        <span className="w-5 h-5 inline-flex">{Icon.check}</span>
                      </div>
                      <div>
                        <div className="text-[13px] font-semibold text-text-1">eSIM detected on {deviceUnit.name}</div>
                        <div className="text-[11px] text-text-2 mt-0.5">No physical SIM needed — the eSIM QR is printed at checkout and provisioned to this device.</div>
                      </div>
                    </div>
                  ) : (
                    <div className="anim-in">
                      <FieldLabel>ICCID (19–20 digits)</FieldLabel>
                      <FieldWithScan
                        value={formatSim(sim)}
                        onChange={e => setSim(e.target.value.replace(/\D/g,'').slice(0,20))}
                        placeholder="8901 4104 •••• •••• ••"
                        mono
                        scan={false}
                      />
                      <div className="mt-3 flex items-start gap-2.5 bg-surface-2 border border-border-soft rounded-xl p-3">
                        <div className="w-7 h-7 rounded-lg bg-surface text-text-2 border border-border-soft grid place-items-center flex-shrink-0 mt-0.5">
                          <span className="w-[15px] h-[15px] inline-flex">{Icon.sim}</span>
                        </div>
                        <div>
                          <div className="text-[13px] font-semibold text-text-1">{deviceUnit.name} uses a physical SIM</div>
                          <div className="text-[11px] text-text-2 mt-0.5">This device has no eSIM — enter the SIM's ICCID above.</div>
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="anim-in">
                    <Seg
                      options={[{value:'physical', label:'Physical SIM'}, {value:'esim', label:'eSIM'}]}
                      value={simType} onChange={setSimType} />
                    <FieldHint>Pick the device from stock above to auto-detect eSIM, or choose the SIM type here.</FieldHint>
                    {simType === 'physical' ? (
                      <div className="mt-3">
                        <FieldLabel>ICCID (19–20 digits)</FieldLabel>
                        <FieldWithScan
                          value={formatSim(sim)}
                          onChange={e => setSim(e.target.value.replace(/\D/g,'').slice(0,20))}
                          placeholder="8901 4104 •••• •••• ••"
                          mono
                          scan={false}
                        />
                        <FieldHint>Scan the barcode on the SIM pack or enter manually.</FieldHint>
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                        <div className="w-11 h-11 bg-qp-black rounded-lg grid place-items-center text-qp-yellow flex-shrink-0">
                          <span className="w-5 h-5 inline-flex">{Icon.qr}</span>
                        </div>
                        <div>
                          <div className="text-[13px] font-semibold text-text-1">eSIM QR will be printed at checkout</div>
                          <div className="text-[11px] text-text-2">Customer scans with device during setup.</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </FlowSection>
            </FlowGrid>
          </div>
        )}

        {/* STEP 3 — Number */}
        {step === 3 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title="Number Source" sub="New line or porting an existing number.">
                <Seg
                  options={[{value:'new', label:'New number'}, {value:'port', label:'Port-in'}]}
                  value={numberMode}
                  onChange={(v) => {
                    setNumberMode(v);
                    if (v === 'port' && !portZip && zip.length === 5) setPortZip(zip);
                  }}
                />
              </FlowSection>
              <FlowSection num={2} title="Service ZIP" sub="Sets E911, taxes, and market.">
                <FieldInput mono placeholder="33135" value={zip} onChange={e => {
                  const v = e.target.value.replace(/\D/g,'').slice(0,5);
                  setZip(v);
                  if (numberMode === 'port' && !portZip) setPortZip(v);
                }} />
              </FlowSection>
            </FlowGrid>
            {numberMode === 'port' && (
              <div className="mt-5">
                <FlowGrid>
                  <FlowSection num={3} title="Current Number & Carrier" sub="The number being ported in and who it's coming from.">
                    <FieldLabel className="mt-3">Number to port</FieldLabel>
                    <FieldInput mono placeholder="(305) 555-0198" value={formatPhone(portNum)} onChange={e => setPortNum(e.target.value.replace(/\D/g,'').slice(0,10))} />
                    <FieldLabel className="mt-3">Current carrier</FieldLabel>
                    <div className="relative">
                      <select
                        value={portCarrier}
                        onChange={e => setPortCarrier(e.target.value)}
                        className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] font-semibold text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all">
                        <option value="" disabled>Select current carrier…</option>
                        {PORT_CARRIERS.map(name => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                      </select>
                      <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true">
                        <path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </FlowSection>
                  <FlowSection num={4} title="Account Credentials" sub="Required by the losing carrier to release the number.">
                    <FieldLabel>Account number</FieldLabel>
                    <FieldInput mono placeholder="12345678" value={portAccount} onChange={e => setPortAccount(e.target.value.replace(/\D/g,''))} />
                    <FieldLabel className="mt-3">Transfer PIN</FieldLabel>
                    <FieldInput mono placeholder="••••••" value={portPin} onChange={e => setPortPin(e.target.value.replace(/\D/g,'').slice(0,8))} />
                    <FieldLabel className="mt-3">ZIP on current account</FieldLabel>
                    <FieldInput mono placeholder="33135" value={portZip} onChange={e => setPortZip(e.target.value.replace(/\D/g,'').slice(0,5))} />
                  </FlowSection>
                </FlowGrid>
              </div>
            )}
          </div>
        )}

        {/* STEP 4 — Plan */}
        {step === 4 && (
          <div className="anim-in">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">Select {carrier?.name} Prepaid Plan</h3>
            <div className="text-[12px] text-text-2 mb-4">First month billed at activation. Tap any plan to select, or “More details” for the full breakdown.</div>
            <div className="grid grid-cols-3 gap-3 items-stretch">
              {carrierPlans.map(p => (
                <window.PlanCardDetailed
                  key={p.id}
                  plan={p}
                  selected={plan?.id === p.id}
                  onSelect={() => setPlan(p)}
                  onDetails={setDetailsPlan}
                />
              ))}
            </div>
            {plan && (
              <Disclosure className="mt-5" body={dataDisclaimer(carrier?.name)} acked={planAck} onAck={setPlanAck} />
            )}
          </div>
        )}

        {/* STEP 5 — Customer */}
        {step === 5 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title="Customer Details" sub="Used for account creation and receipt.">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <FieldLabel>First name</FieldLabel>
                    <FieldInput value={cust.first} onChange={e => setCust({...cust, first:e.target.value})} />
                  </div>
                  <div>
                    <FieldLabel>Last name</FieldLabel>
                    <FieldInput value={cust.last} onChange={e => setCust({...cust, last:e.target.value})} />
                  </div>
                </div>
                <FieldLabel className="mt-3">Email</FieldLabel>
                <FieldInput placeholder="name@example.com" value={cust.email} onChange={e => setCust({...cust, email:e.target.value})} />
                <FieldLabel className="mt-3">Phone</FieldLabel>
                <FieldInput mono placeholder="(305) 555-0198" value={formatPhone(cust.phone)} onChange={e => setCust({...cust, phone: e.target.value.replace(/\D/g,'').slice(0,10)})} />
              </FlowSection>
              <FlowSection num={2} title="Service Address" sub="Used for E911 routing and tax calculation.">
                <FieldLabel>Street address</FieldLabel>
                <FieldInput placeholder="123 Main St, Apt 4" value={cust.address} onChange={e => setCust({...cust, address:e.target.value})} />
                <FieldLabel className="mt-3">City</FieldLabel>
                <FieldInput placeholder="Miami" value={cust.city} onChange={e => setCust({...cust, city:e.target.value})} />
                <div className="grid grid-cols-2 gap-2.5 mt-3">
                  <div>
                    <FieldLabel>State</FieldLabel>
                    <div className="relative">
                      <select
                        value={cust.state}
                        onChange={e => setCust({...cust, state: e.target.value})}
                        className="w-full h-[46px] pl-3 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all">
                        <option value="" disabled>Select…</option>
                        {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true">
                        <path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </div>
                  <div>
                    <FieldLabel>ZIP</FieldLabel>
                    <FieldInput mono placeholder="33135" value={cust.custZip} onChange={e => setCust({...cust, custZip: e.target.value.replace(/\D/g,'').slice(0,5)})} />
                  </div>
                </div>
              </FlowSection>
            </FlowGrid>
          </div>
        )}

        {/* STEP 6 — Review */}
        {step === 6 && (
          <div className="anim-in">
            <div className="grid grid-cols-2 gap-3 mb-5">
              <ReviewCard label="Carrier">
                <div className="flex items-center gap-2">
                  <CarrierLogo id={carrier.id} size={28} radius={6} />
                  <span>{carrier.name} Prepaid</span>
                </div>
              </ReviewCard>
              <ReviewCard label="Plan" sub={plan?.meta}>{plan?.name}</ReviewCard>
              <ReviewCard
                label="Number"
                mono
                sub={numberMode === 'new' ? `New · ZIP ${zip}` : `Port from ${portCarrier || '—'} · ZIP ${zip}`}>
                {numberMode === 'new' ? 'Assigned at activation' : formatPhone(portNum)}
              </ReviewCard>
              <ReviewCard label="SIM / Device" subMono={`IMEI ${formatImei(imei)}`}
                sub={[
                  deviceUnit ? `Device from stock · ${deviceUnit.skuId}` : null,
                  simType === 'esim' ? 'eSIM provisioned' : null,
                ].filter(Boolean).join('   ·   ') || null}>
                {simType === 'esim' ? 'eSIM QR' : `SIM ${formatSim(sim)}`}
              </ReviewCard>
              <div className="col-span-2">
                <ReviewCard label="Customer" sub={`${cust.email} · ${formatPhone(cust.phone)}\n${cust.address}, ${cust.city} ${cust.state} ${cust.custZip}`}>
                  {cust.first} {cust.last}
                </ReviewCard>
              </div>
            </div>
            <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <Row label={plan?.name} value={`$${planPrice.toFixed(2)}`} />
              <Row label="Carrier fees" value={`$${(0.99).toFixed(2)}`} />
              <Row label="Tax (7%)" value={`$${(planPrice * 0.07).toFixed(2)}`} />
              <div className="pt-2.5 mt-1 border-t border-border-soft">
                <Row label="Due today" value={`$${(planPrice + 0.99 + planPrice * 0.07).toFixed(2)}`} big />
              </div>
            </div>
            <Disclosure review acked={reviewAck} onAck={setReviewAck} terms className="mt-3" />
          </div>
        )}

        {step > 1 && (
          <FlowFooter>
            <BtnGhost onClick={() => setStep(s => s - 1)}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
            <div className="flex-1" />
            {step < 6 ? (
              <BtnPrimary disabled={!canNext} onClick={() => setStep(s => s + 1)}>{tr.continue}</BtnPrimary>
            ) : (
              <BtnPrimary disabled={!reviewAck} onClick={() => { commit(); onCancel(); }}>Add to cart · ${(planPrice + 0.99 + planPrice * 0.07).toFixed(2)}</BtnPrimary>
            )}
          </FlowFooter>
        )}
      </FlowCard>
      {detailsPlan && (
        <PlanDetailsDrawer
          plan={detailsPlan}
          carrier={carrier}
          isSelected={plan?.id === detailsPlan.id}
          onClose={() => setDetailsPlan(null)}
          onSelect={() => { setPlan(detailsPlan); setDetailsPlan(null); }}
        />
      )}
    </div>
  );
}

function ReviewCard({ label, children, sub, subMono }) {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{label}</div>
      <div className="text-[15px] font-semibold text-text-1">{children}</div>
      {sub && <div className="text-[11px] text-text-2 mt-1">{sub}</div>}
      {subMono && <div className="text-[11px] text-text-2 mt-1 font-mono">{subMono}</div>}
    </div>
  );
}

function Row({ label, value, big, sage }) {
  return (
    <div className={
      'flex justify-between items-center ' +
      (big ? 'text-[16px] font-bold text-text-1' : sage ? 'text-[12px] text-qp-sage font-medium' : 'text-[12px] text-text-2')
    }>
      <span>{label}</span>
      <span className={big || sage ? '' : 'font-mono tabular-nums'}>{value}</span>
    </div>
  );
}

Object.assign(window, { Activation, ReviewCard, Row });

// ─── Serial field (combobox) ────────────────────────────────────────
// A single ICCID/IMEI field that doubles as a stock lookup. Focusing or typing
// opens a list of matching in-stock serialized units (carrier-matched SIMs
// first); picking one fills the field and flags it as a stock pull. A value
// that matches no unit is saved as manually entered. Never blocks.
// The list is portal'd into #stage and positioned against the input so it is
// not clipped by the flow card's overflow, and lands correctly under the
// CSS-scaled stage.
function SerialField({ kind, carrierId, value, unit, onChange, label, placeholder, maxLength }) {
  const inv = useInventory();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [rect, setRect] = React.useState(null);
  const wrapRef = React.useRef(null);
  const popRef = React.useRef(null);
  const wantSim = kind === 'sim';
  const carrierName = (id) => (CARRIERS.find(c => c.id === id)?.name) || (id || '');
  const fmt = (s) => wantSim ? s.replace(/(.{4})/g, '$1 ').trim() : s;

  let rows = [];
  if (inv) {
    inv.skus
      .filter(s => s.serialized && s.onHand > 0 && (wantSim ? s.cat === 'sim' : (s.cat === 'phones' || s.cat === 'devices')))
      .forEach(s => inv.availableUnits(s.id).forEach(u => rows.push({
        skuId: s.id, name: s.name, color: s.color, carrier: s.carrier,
        onHand: s.onHand, serial: u.serial, esim: !!s.esim,
        match: wantSim ? s.carrier === carrierId : true,
      })));
    rows.sort((a, b) => (b.match ? 1 : 0) - (a.match ? 1 : 0));
  }
  const hasCarrierMatch = wantSim && rows.some(r => r.match);

  // Search by IMEI/serial digits, SKU code, or device name.
  const q = query.trim().toLowerCase();
  const qd = query.replace(/\D/g, '');
  const filtered = q
    ? rows.filter(r =>
        (qd && r.serial.includes(qd)) ||
        r.name.toLowerCase().includes(q) ||
        r.skuId.toLowerCase().includes(q) ||
        (r.color && r.color.toLowerCase().includes(q))
      )
    : rows;

  // What the input shows: the live query while searching, else the committed serial.
  const display = open ? query : fmt(value || '');

  const place = () => {
    const stage = document.getElementById('stage');
    if (!stage || !wrapRef.current) return;
    const sr = stage.getBoundingClientRect();
    const scale = sr.width / 1280 || 1;
    const ir = wrapRef.current.getBoundingClientRect();
    setRect({
      left: (ir.left - sr.left) / scale,
      top: (ir.bottom - sr.top) / scale + 6,
      width: ir.width / scale,
    });
  };
  const openList = () => { setQuery(value ? fmt(value) : ''); place(); setOpen(true); };

  const onType = (raw) => {
    setQuery(raw);
    place();
    setOpen(true);
    // Pure-digit input is treated as a manually entered / scanned serial.
    if (/^[\d\s]*$/.test(raw)) {
      const d = raw.replace(/\D/g, '').slice(0, maxLength);
      onChange(d, rows.find(r => r.serial === d) || null);
    }
  };
  const pick = (r) => { onChange(r.serial, r); setQuery(fmt(r.serial)); setOpen(false); };

  React.useEffect(() => {
    const h = (e) => {
      if (wrapRef.current && wrapRef.current.contains(e.target)) return;
      if (popRef.current && popRef.current.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  const list = open && rect && rows.length > 0 && stage ? ReactDOM.createPortal(
    <div ref={popRef} style={{ position: 'absolute', left: rect.left, top: rect.top, width: rect.width }}
      className="z-[60] bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
      {wantSim && !hasCarrierMatch && (
        <div className="px-3 py-2 text-[11px] text-qp-orange bg-qp-orange/10 border-b border-qp-orange/20">
          No {carrierName(carrierId)} SIMs in stock — showing all carriers.
        </div>
      )}
      <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 border-b border-border-soft flex items-center justify-between">
        <span>From inventory</span>
        <span className="font-mono tabular-nums">{filtered.length}</span>
      </div>
      <div className="max-h-[220px] overflow-y-auto scroll-thin">
        {filtered.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <div className="text-[12px] font-semibold text-text-1">No stock matches “{query.trim()}”</div>
            <div className="text-[11px] text-text-2 mt-1">{/^[\d\s]*$/.test(query) ? "It'll be saved as manually entered." : 'Search by IMEI, SKU, or device name.'}</div>
          </div>
        ) : filtered.map(r => (
          <button key={r.serial} type="button" onClick={() => pick(r)}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-left border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-text-1 truncate flex items-center gap-2">
                <span className="truncate">{r.name}{r.color && r.color !== '—' ? ` · ${r.color}` : ''}</span>
                {wantSim && r.match && <span className="text-[9px] font-bold uppercase tracking-wider text-qp-sage bg-qp-sage/10 px-1.5 py-0.5 rounded whitespace-nowrap">{carrierName(r.carrier)}</span>}
                {wantSim && !r.match && r.carrier && <span className="text-[9px] font-bold uppercase tracking-wider text-text-3 bg-surface-2 px-1.5 py-0.5 rounded whitespace-nowrap">{carrierName(r.carrier)}</span>}
              </div>
              <div className="text-[11px] text-text-2 font-mono truncate mt-0.5">{fmt(r.serial)}</div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-text-3">{r.skuId}</div>
              <div className="text-[11px] font-mono text-text-2 mt-0.5">{r.onHand} in stock</div>
            </div>
          </button>
        ))}
      </div>
    </div>, stage) : null;

  return (
    <div ref={wrapRef} className="relative">
      <FieldLabel>{label}</FieldLabel>
      <input
        value={display}
        onChange={e => onType(e.target.value)}
        onFocus={openList}
        placeholder={placeholder}
        className="w-full bg-surface border border-border-soft rounded-lg outline-none text-text-1 placeholder:text-text-3 focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors text-[13px] py-3 px-3 font-mono tabular-nums" />
      {list}
    </div>
  );
}
window.SerialField = SerialField;

// ─── Helpers for the plan-row layout ─────────────────────────────────
const planIcons = {
  data:    <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M4 17 L9 12 L13 16 L20 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M14 8 H20 V14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  hotspot: <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><circle cx="12" cy="14" r="2" fill="currentColor"/><path d="M8 11 a5.5 5.5 0 0 1 8 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none"/><path d="M5 8 a10 10 0 0 1 14 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none"/></svg>,
  phone:   <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M5 4 h4 l2 5 -2.5 1.5 a11 11 0 0 0 5 5 L15 13 l5 2 v4 a2 2 0 0 1 -2 2 A16 16 0 0 1 3 6 a2 2 0 0 1 2 -2 z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none"/></svg>,
  globe:   <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" fill="none"/><ellipse cx="12" cy="12" rx="4" ry="9" stroke="currentColor" strokeWidth="1.6" fill="none"/><path d="M3 12 H21" stroke="currentColor" strokeWidth="1.6"/></svg>,
};

function PlanFeature({ icon, label, value, muted }) {
  return (
    <div className={'flex items-center gap-2 min-w-0 ' + (muted ? 'opacity-50' : '')}>
      <span className="w-4 h-4 text-text-3 flex-shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3 leading-none">{label}</div>
        <div className="text-[12px] font-semibold text-text-1 truncate mt-0.5">{value}</div>
      </div>
    </div>
  );
}

// ─── Plan details drawer ────────────────────────────────────────────
// Portal'd into #stage so it overlays the activation flow + cart, matching
// the PayDrawer pattern.
function PlanDetailsDrawer({ plan, carrier, onClose, onSelect, isSelected }) {
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!plan || !stage) return null;

  const Stat = ({ label, value, mono }) => (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{label}</div>
      <div className={'text-[14px] font-bold text-text-1 mt-1 ' + (mono ? 'font-mono' : '')}>{value}</div>
    </div>
  );

  const content = (
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        {/* Header */}
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">Plan details</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">{carrier?.name} · {plan.name}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          {/* Price hero */}
          <div className="bg-surface-2 border border-border-soft rounded-2xl p-5 text-center">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-[16px] font-bold text-text-2">$</span>
              <span className="text-[44px] font-extrabold tracking-tight-3 text-text-1 leading-none">{plan.price.toFixed(0)}</span>
              <span className="text-[14px] text-text-3 ml-1">{plan.perLabel || ('/' + (plan.days === 365 ? 'year' : 'month'))}</span>
            </div>
            <div className="text-[14px] font-bold tracking-tight-2 text-text-1 mt-2">{plan.name}</div>
            <div className="flex items-center justify-center gap-2 mt-2">
              {plan.popular && <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-red bg-qp-red/10 border border-qp-red/25 rounded-full px-1.5 py-0.5 leading-none">Popular</span>}
              {plan.bestValue && <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[#8A6A00] bg-qp-yellow/15 border border-qp-yellow/40 rounded-full px-1.5 py-0.5 leading-none">Best value</span>}
              {!plan.specsMin && <span className="text-[10px] text-text-3 font-mono">{plan.g5} · {plan.days} day cycle</span>}
            </div>
          </div>

          {/* What's included */}
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">What's included</div>
            <div className="bg-surface border border-border-soft rounded-xl divide-y divide-border-soft">
              {(plan.perks || []).map((perk, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3">
                  <span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span>
                  <span className="text-[12px] text-text-1 leading-snug">{perk}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Spec grid */}
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Specs</div>
            <div className="bg-surface border border-border-soft rounded-xl p-4 grid grid-cols-2 gap-x-4 gap-y-4">
              {plan.code != null && <Stat label={plan.specsMin ? 'Plan Rate' : 'Rate'} value={`$${plan.price.toFixed(2)}`} mono />}
              {plan.code != null && <Stat label="Plan code" value={plan.code} mono />}
              {plan.data != null && <Stat label="Data"     value={plan.data} />}
              {!plan.specsMin && <Stat label="Hotspot"  value={plan.hotspot || 'Not included'} />}
              {!plan.noTalk && <Stat label="Talk"     value={plan.talk} />}
              {!plan.noTalk && <Stat label="Text"     value={plan.text} />}
              {plan.specsMin && plan.network && <Stat label="Network" value={plan.network} />}
              {!plan.specsMin && <Stat label="Network"  value={plan.g5} mono />}
              {!plan.specsMin && <Stat label="Cycle"    value={`${plan.days} days`} mono />}
              {!plan.specsMin && (
                <div className="col-span-2">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">International</div>
                  <div className="text-[12px] text-text-1 mt-1 leading-snug">{plan.intl}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">Close</BtnGhost>
          <BtnPrimary onClick={onSelect} className="flex-1 justify-center">
            {isSelected ? '✓ Selected' : `Select · $${plan.price.toFixed(0)}`}
          </BtnPrimary>
        </div>
      </div>
    </>
  );
  return ReactDOM.createPortal(content, stage);
}

window.PlanFeature = PlanFeature;
window.PlanDetailsDrawer = PlanDetailsDrawer;
window.planIcons = planIcons;
