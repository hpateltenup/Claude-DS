// Simple Mobile activation — DEVICE SETUP (4), PLAN (5), REVIEW (6) + "Add another line?" dialog.
// Same parts as GenMobile / Cricket: numbered FlowSection grid, plan stack grid + drawer,
// Cricket "Lines Information" collapsible cards and price box.
function SmSetup({ c }) {
  const { d, up } = c;
  const p = d.port, pe = c.portErr;
  const chip = <SmLineChip n={c.lineNo} pills={c.pills} />;
  const tch = (k) => () => up({ portTouched: { ...d.portTouched, [k]: true } });
  const byop = !!d.check?.byop;
  // Dual SIM: SIM Type card for a stock phone and for a BYOP dual-SIM phone on Verizon (T-Mobile is physical only).
  const dual = d.check?.type === 'dual' && (!byop || d.check.network === 'verizon');
  const physOnly = !byop && d.check?.type === 'physical' && !c.hotspot;
  const isPort = d.numberMode === 'port' && !c.hotspot;
  let n = 0; const num = () => ++n;
  const fld = (k, label, opts = {}) => (
    <div className={'min-w-0 ' + (opts.className || '')} onBlur={tch(k)}>
      <FieldLabel>{smLbl(label)}</FieldLabel>
      <FieldInput value={opts.display ? opts.display(p[k]) : p[k]} onChange={e => up({ port: { ...p, [k]: opts.filter ? opts.filter(e.target.value) : e.target.value } })} {...(opts.input || {})} />
      {d.portTouched[k] && pe[k] && <GenErr>{smT(pe[k])}</GenErr>}
    </div>
  );
  const sel = (k, label, options, className = '') => (
    <div className={'min-w-0 ' + className} onBlur={tch(k)}>
      <FieldLabel>{smLbl(label)}</FieldLabel>
      <GenSelect value={p[k]} onChange={e => up({ port: { ...p, [k]: e.target.value } })} placeholder={smT('Select…')} options={options} />
      {d.portTouched[k] && pe[k] && <GenErr>{smT(pe[k])}</GenErr>}
    </div>
  );
  const byopStatus = !byop ? null
    : c.byopStatus === 'pending' ? { sev: 'warn', text: 'Transaction is pending for this device' }
    : c.byopStatus === 'notEligible' ? { sev: 'error', text: 'Device not eligible.' }
    : { sev: 'success', text: d.simType === 'esim' ? 'Device is eligible for BYOP (eSIM).' : 'Device is eligible for BYOP. Please enter SIM.' };
  const numberCard = !c.hotspot && (
    // Same Number Source card as the reference Tracfone (Simple Mobile's sibling flow): same title, subtitle, a compact
    // switch (not full width) and the same labels — New Number · Port-In Number.
    <FlowSection num={num()} title={smT('Number Source')} sub={smT('New line or porting an existing number.')}>
      <Seg options={[{ value: 'new', label: smT('New Number') }, { value: 'port', label: smT('Port-In Number') }]} value={d.numberMode} onChange={c.setNumberMode} />
      {isPort && <SmMsg severity="info" className="mt-3">Port-in requests can take up to 48 hours to complete</SmMsg>}
    </FlowSection>
  );
  const setupCard = (
    <FlowSection num={num()} title={<span className="inline-flex items-center gap-2">{smT('Device Setup')}<SmSimPill kind={c.simPill} /></span>} sub="Confirm the device, ZIP code and SIM for this line.">
      {/* Reference Tracfone Device Setup fields: ESN (read-only, full width), then Zip + SIM on one row (Zip narrower —
          5 digits — so a 20-digit SIM still fits). eSIM: no SIM field, Zip takes the row. Labels, placeholders and
          errors as the other carriers: Zip* "33135" · SIM* "8901 2401 •••• •••• •••" · errors on blur. */}
      {/* BYOP status message — top of the card, above the ESN. Closable; shows again on a new result. */}
      {byopStatus && !d.byopMsgClosed && <div className="mb-3 anim-in"><SmMsg severity={byopStatus.sev} closable onClose={() => up({ byopMsgClosed: true })}>{byopStatus.text}</SmMsg></div>}
      <SmReadField label="ESN" value={c.imei} />
      <div className="mt-3 grid gap-x-2.5 gap-y-3 items-start" style={{ gridTemplateColumns: d.simType !== 'esim' ? 'minmax(0, 2fr) minmax(0, 3fr)' : 'minmax(0, 1fr)' }}>
        <div className="min-w-0" onBlur={byop ? undefined : tch('setupZip')}>
          {byop ? <SmReadField label="Zip*" value={d.setupZip} /> : <SmZipField label="Zip*" value={d.setupZip} onChange={v => up({ setupZip: v })} />}
          {!byop && d.portTouched.setupZip && c.setupZipErr && <GenErr>{smT(c.setupZipErr)}</GenErr>}
        </div>
        {d.simType !== 'esim' && (byop && d.sim ? <div className="min-w-0"><SmReadField label="SIM*" value={d.sim} /></div> : (
          <div className="min-w-0" onBlur={tch('setupSim')}>
            <FieldLabel>{smLbl('SIM*')}</FieldLabel>
            <FieldWithScan value={d.setupSim} onChange={e => up({ setupSim: smDigits(e.target.value, 20) })} placeholder="8901 2401 •••• •••• •••" mono scan={false} />
            {d.portTouched.setupSim && c.setupSimErr && <GenErr>{smT(c.setupSimErr)}</GenErr>}
          </div>
        ))}
      </div>
      {physOnly && <SmMsg severity="info" className="mt-3">This device is only eligible for a physical SIM.</SmMsg>}
    </FlowSection>
  );
  const simCard = dual && (
    <FlowSection num={num()} title={smT('SIM Type')} sub={smT('Use a physical SIM card or activate an eSIM.')}>
      {/* Same SIM switch as GenMobile / Verizon: Physical SIM · eSIM, compact. */}
      <Seg options={[{ value: 'physical', label: smT('Physical SIM') }, { value: 'esim', label: 'eSIM' }]} value={d.simType} onChange={v => up({ simType: v, setupSim: byop && v === 'physical' ? d.sim : '' })} />
    </FlowSection>
  );
  const top = [numberCard, setupCard, simCard].filter(Boolean);
  return (
    <div className="anim-in">
      <div className="mb-3 flex">{chip}</div>
      <FlowGrid>{top.map((x, i) => <React.Fragment key={i}>{x}</React.Fragment>)}</FlowGrid>
      {isPort && (
        <div className="mt-5 anim-in">
          <FlowGrid>
            <FlowSection num={num()} title="Current Number & Carrier" sub="The number being ported in and who it's coming from.">
              {fld('phone', 'Phone Number*', { input: { mono: true, inputMode: 'numeric', placeholder: '(305) 555-0198' }, display: smFmtPhone, filter: v => smDigits(v, 10) })}
              {sel('carrier', 'Please choose carrier*', SM_PORT_CARRIERS.map(x => ({ value: x, label: x })), 'mt-3')}
              {p.carrier === 'OTHER' && fld('other', 'Other Carrier*', { className: 'mt-3', input: { placeholder: 'Carrier name' } })}
            </FlowSection>
            <FlowSection num={num()} title={smT('Account Credentials')} sub={smT('Required by the losing carrier to release the number.')}>
              {fld('account', 'Account Number*', { input: { mono: true, autoComplete: 'off', placeholder: '12345678' } })}
              {fld('pin', 'Number Transfer PIN*', { className: 'mt-3', input: { mono: true, autoComplete: 'off', maxLength: 10, placeholder: '••••••' } })}
            </FlowSection>
          </FlowGrid>
          {/* Port-in owner — same as reference Tracfone: Account Holder · Billing Address (Street · City · State + ZIP). */}
          <div className="mt-5">
            <FlowGrid>
              <FlowSection num={num()} title={smT('Account Holder')} sub="Name as shown on the current carrier.">
                {fld('first', 'First Name*', { input: { placeholder: 'Maria' } })}
                {fld('last', 'Last Name*', { className: 'mt-3', input: { placeholder: 'Garcia' } })}
              </FlowSection>
              <FlowSection num={num()} title="Billing Address" sub="Service address on file with the current carrier.">
                {/* Street suggests verified addresses (Smarty, simulated) — picking one fills City, State and Zip Code. */}
                <div className="min-w-0" onBlur={tch('address')}>
                  <FieldLabel>{smLbl('Street*')}</FieldLabel>
                  <SmAddressInput id="sm-port-street" value={p.address} onChange={v => up({ port: { ...p, address: v } })}
                    onPick={x => up({ port: { ...p, address: x.street, city: x.city, state: x.state, zip: x.zip }, portTouched: { ...d.portTouched, address: true } })} />
                  {d.portTouched.address && pe.address && <GenErr>{smT(pe.address)}</GenErr>}
                </div>
                {fld('city', 'City*', { className: 'mt-3', input: { placeholder: 'Miami' } })}
                <div className="grid grid-cols-2 gap-2.5 mt-3">
                  {sel('state', 'State*', SM_STATES.map(s => ({ value: s, label: s })))}
                  {fld('zip', 'Zip Code*', { input: { mono: true, inputMode: 'numeric', placeholder: '33135' }, filter: v => smDigits(v, 5) })}
                </div>
              </FlowSection>
            </FlowGrid>
          </div>
        </div>
      )}
    </div>
  );
}

function SmPlan({ c }) {
  const { d } = c;
  return (
    <div className="anim-in">
      <div className="mb-3 flex"><SmLineChip n={c.lineNo} pills={c.pills} /></div>
      <div className="flex items-center gap-2.5 mb-1">
        <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">Select Simple Mobile Plan</h3>
        <SmSimPill kind={c.simPill} />
      </div>
      <div className="text-[12px] text-text-2 mb-4">Tap any plan to select, or “More…” for the full plan details.</div>
      {c.isPort && <SmMsg severity="info" className="mb-4">Port-in requests can take up to 48 hours to complete</SmMsg>}
      {c.plansErr ? <SmMsg severity="error">{c.plansErr}</SmMsg> : c.plans.length === 0 ? <GenEmpty icon={Icon.plan} title="No products available" /> : (
        <div className="grid grid-cols-3 gap-3 items-stretch" role="radiogroup" aria-label="Simple Mobile plans">
          {c.plans.map(pl => (
            <div key={pl.id} role="radio" aria-checked={d.plan === pl.id} tabIndex={0} className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qp-red"
              onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.pickPlan(pl.id); } }}>
              <window.PlanCardDetailed plan={smToCardPlan(pl)} selected={d.plan === pl.id} onSelect={() => c.pickPlan(pl.id)} onDetails={() => c.setDetails(pl.id)} />
            </div>
          ))}
        </div>
      )}
      {d.pricingErr && <SmMsg severity="error" className="mt-4">{d.pricingErr}</SmMsg>}
    </div>
  );
}

// REVIEW — each line in Cricket's "Lines Information" card (cricket-activation.jsx Review): header = "Line n" pill +
// actions; body = plan name, one mono line (number · SIM · IMEI / ESN · ZIP), "Porting from …", then the line's price
// rows and its Line total. Everything the old DEVICE / PORT / PLAN / DISCOUNT sections showed is still on the card:
//   device name, BYOP and Hotspot Device chips → header · Serial / IMEI or ESN, SIM or the eSIM chip, Zip → mono line ·
//   Cost (tax incl.) → device row with its SN · Port Phone Number + Carrier → mono line + "Porting from" ·
//   Plan Name, Plan Code, Plan Amount → plan row · Discount → green row · SmartPay → last row.
// Under the cards, Cricket's totals box: Sale Type · Devices (n) · Plans (n) · Discount · Total.
function SmReview({ c }) {
  const { lines } = c;
  const { VBadge } = window.QpayDesignSystem_d083ea || {};
  const [open, setOpen] = React.useState(() => new Set(lines.map(l => l.n)));
  const toggle = (n) => setOpen(s => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  // Plan names split so the "(…) / 30 Days" part sits on its own row (legacy Purchase Details).
  const splitName = (name) => { const i = name.lastIndexOf(' ('); return i > 0 ? [name.slice(0, i), name.slice(i + 1)] : [name, '']; };
  const money = (v) => (v == null ? '—' : smMoney(v));
  // Price row — Cricket's line-card row: label (+ a small mono second row) · amount.
  const Row = ({ label, sub, value, green, strong, className = '' }) => (
    <div className={'flex justify-between gap-3 text-[12px] ' + (green ? 'text-qp-sage ' : 'text-text-2 ') + className}>
      <span className="min-w-0"><span className={'block ' + (strong ? 'font-semibold text-text-1' : '')}>{label}</span>{sub && <span className="block text-[11px] text-text-3 font-mono">{sub}</span>}</span>
      <span className="font-mono tabular-nums flex-shrink-0">{money(value)}</span>
    </div>
  );
  const anyPort = lines.some(l => l.numberMode === 'port');
  const nDev = lines.filter(l => l.invDev).length;
  const nDc = lines.filter(l => c.discountFor(l)).length;
  return (
    <div className="anim-in">
      {anyPort && <SmMsg severity="info" className="mb-4">Port-in requests can take up to 48 hours to complete</SmMsg>}
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">{smL('Lines Information', 'Información de Líneas')} ({c.existing + lines.length}/5)</div>
      <div className="space-y-2.5 mb-5">
        {lines.map(l => {
          const plan = SM_PLANS.find(pl => pl.id === l.plan);
          const dc = c.discountFor(l);
          const isOpen = open.has(l.n);
          const name = l.invDev ? l.invDev.skuDesc : l.byop ? 'Bring Your Own Phone' : '';
          const port = l.numberMode === 'port';
          const [main, rest] = splitName(plan.name);
          const price = l.price != null ? l.price : plan.amount; // carrier price (can differ from the plan card)
          const lineTotal = (l.invDev ? l.invDev.cost : 0) + price - (dc ? dc.value : 0);
          // Cricket's mono line: number · SIM · IMEI (Serial / IMEI of an inventory phone, ESN otherwise) · ZIP.
          // SIM as Cricket shows it: last 4 digits, the rest as dots. Separators are | (asked for instead of ·).
          const meta = [port ? smFmtPhone(l.port.phone) : smT('New number'), l.simType === 'esim' ? <SmSimPill kind="eSIM" /> : 'SIM ' + (l.sim ? l.sim.slice(-4).padStart(l.sim.length, '•') : '-'),
            (l.invDev ? 'IMEI ' : 'ESN ') + l.imei, 'ZIP ' + (l.zip || '-')];
          return (
            <div key={l.n} className="bg-surface border border-border-soft rounded-xl overflow-hidden">
              <div onClick={() => toggle(l.n)} role="button" tabIndex={0} aria-expanded={isOpen} aria-label={(isOpen ? 'Hide' : 'Show') + ' line ' + l.n + ' details'}
                onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(l.n); } }} className="flex items-center gap-3 p-4 cursor-pointer">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-border-soft px-2.5 py-1 rounded-full flex-shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-text-3 shadow-[0_0_0_3px_rgba(100,100,100,0.18)]" />{smT('Line')} {l.n}</span>
                {name && <span className="text-[13px] font-semibold text-text-1 truncate">{name}</span>}
                {VBadge && l.byop && <VBadge variant="tag" severity="secondary" value="BYOP" />}
                {/* Already sent to the cart by Add Line (Cricket pattern) — locked on Review. */}
                {VBadge && l.sent && <VBadge variant="tag" severity="success" value={smT('In cart')} />}
                {VBadge && c.hotspot && <VBadge variant="tag" severity="success" value={smT('Hotspot Device')} />}
                <div className="flex-1" />
                {/* Same delete icon as Cricket's Lines Information card. Disabled with 1 line (legacy). */}
                <button type="button" disabled={lines.length === 1 || !!l.sent} onClick={(e) => { e.stopPropagation(); c.deleteLine(l.n); }} title={smT('Remove')} aria-label={`${smT('Remove')} ${smT('Line')} ${l.n}`} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red disabled:opacity-40 disabled:pointer-events-none"><span className="w-4 h-4 inline-flex">{Icon.trash}</span></button>
                <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0 transition-transform" style={{ transform: isOpen ? 'none' : 'rotate(-90deg)' }} aria-hidden="true">{Icon.chevronDown}</span>
              </div>
              {isOpen && (
                <div className="px-4 pb-4 space-y-2 anim-in">
                  {/* No plan-details › on Review — legacy has none (details stay on the Plan step). */}
                  <div className="text-[15px] font-semibold text-text-1 min-w-0">{smShortName(plan.name)}</div>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-text-2 font-mono tabular-nums">
                    {meta.map((m, i) => <React.Fragment key={i}>{i > 0 && <span className="text-text-3" aria-hidden="true">|</span>}<span className="inline-flex">{m}</span></React.Fragment>)}
                  </div>
                  {port && <div className="text-[11px] text-qp-sage">{smL('Porting from', 'Portando de')} {l.port.carrier === 'OTHER' ? l.port.other : l.port.carrier}</div>}
                  <div className="pt-2 mt-1 border-t border-dashed border-border-soft space-y-1">
                    {l.invDev && <Row label={l.invDev.skuDesc + ' (tax incl.)'} sub={'SN: ' + l.invDev.serial} value={l.invDev.cost} />}
                    {/* Phone + plan on one line: a dotted divider between them; the plan name is normal weight, like the other rows. */}
                    <Row label={main} sub={[rest, plan.code].filter(Boolean).join(' | ')} value={c.repricing ? null : price}
                      className={l.invDev ? 'pt-1.5 mt-1.5 border-t border-dotted border-border-strong' : ''} />
                    {dc && <Row label={dc.name} value={c.repricing ? null : -dc.value} green />}
                    <div className="flex justify-between pt-1.5 mt-0.5 border-t border-border-soft text-[13px] font-bold text-text-1"><span>{smT('Line total')}</span><span className="font-mono tabular-nums">{money(c.repricing ? null : lineTotal)}</span></div>
                  </div>
                  {c.spShown && l.invDev && (
                    <div className="pt-2.5 border-t border-dashed border-border-soft flex items-center justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span className={'w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 ' + (c.spOn[l.n] ? 'bg-qp-sage/10 text-qp-sage' : 'bg-surface-2 text-text-3')} title={c.spOn[l.n] ? 'Financed via SmartPay' : 'SmartPay eligible — currently Off'}><span className="w-4 h-4 inline-flex" aria-hidden="true">{Icon.shield}</span></span>
                        <div className="min-w-0"><div className="text-[12.5px] font-semibold text-text-1">Finance with SmartPay</div><div className={'text-[11px] font-semibold ' + (c.spOn[l.n] ? 'text-qp-sage' : 'text-text-3')}>{c.spOn[l.n] ? 'On' : 'Off'}</div></div>
                      </div>
                      <SmSwitch on={!!c.spOn[l.n]} onClick={() => c.spToggle(l.n)} disabled={!!l.sent || (!c.spOn[l.n] && c.spBlocked(l))} label={`Finance line ${l.n} with SmartPay`}
                        title={!c.spOn[l.n] && c.spBlocked(l) ? 'Approval limit reached — turn off another line to enable' : undefined} />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {c.repricing && <div className="mb-2 text-[12px] font-semibold text-text-2" aria-live="polite">Calculating total...</div>}
      <SmPriceBox rows={[{ heading: 'Sale Type · SimpleMobile' },
        ...(nDev ? [{ label: `Devices (${nDev})`, value: c.totals.devices }] : []),
        { label: smL(`Plans (${lines.length})`, `Planes (${lines.length})`), value: c.repricing ? null : c.totals.plans },
        ...(nDc ? [{ label: `Multi-Line Discount (${nDc})`, value: c.repricing ? null : -c.totals.discounts }] : [])]} total={c.totals.total} />
    </div>
  );
}

// Cricket "Add another line?" dialog.
function SmAddLineDialog({ onContinue, onCheckout, onClose }) {
  // Same as Cricket: the Terms & Conditions box starts checked; Checkout needs it checked.
  const [agree, setAgree] = React.useState(true);
  return (
    <div className="absolute inset-0 z-50 grid place-items-center anim-in">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div role="alertdialog" aria-modal="true" aria-labelledby="sm-al-ask" className="relative w-[440px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
        <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
          <span className="w-8 h-8 rounded-lg grid place-items-center text-qp-moss flex-shrink-0 bg-qp-moss/10"><span className="w-[18px] h-[18px] inline-flex">{Icon.plus}</span></span>
          <h3 id="sm-al-ask" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{smT('Add another line?')}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0 -mr-1.5"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="px-6 py-5">
          <p className="text-[13px] text-text-2 m-0" style={{ textWrap: 'pretty' }}>{smT('Continue to add another line to this order, or check out with the lines you’ve already added.')}</p>
          <label className="mt-4 flex items-start gap-2.5 cursor-pointer">
            <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-border-strong text-qp-red accent-qp-red focus:ring-[rgba(185,35,29,0.18)] flex-shrink-0" />
            <span className="text-[12px] text-text-2 leading-snug">{smT('I confirm the customer agrees to the Terms & Conditions.')}</span>
          </label>
        </div>
        <div className="px-6 pb-5 flex justify-end gap-2.5">
          <ALNeg onClick={onContinue}>{smT('Continue adding line')}</ALNeg>
          <BtnPrimary autoFocus disabled={!agree} onClick={onCheckout}>{smT('Checkout')}</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { SmSetup, SmPlan, SmReview, SmAddLineDialog });
