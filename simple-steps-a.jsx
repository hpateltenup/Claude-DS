// Simple Mobile activation — DEVICE INTAKE (2) and ACCOUNT SETUP (3).
// Numbered FlowSection grid, SerialField inventory lookup, Seg tabs, FieldInput, GenSelect,
// design-system VMessage — the same parts as ATT / GenMobile / Verizon.
// DEVICE INTAKE — same layout as Tracfone's Device Intake (WQ7): two equal cards side by side.
// ① Device IMEI (search stock or type) with status messages under the field.
// ② SIM Type & Network: "Device check pending" before the check → detected SIM type for a Simple Mobile phone
//    → BYOP: ZIP, network, SIM type, SIM (spec §5.6). No Check Eligibility button (legacy has none): Continue / Enter
//    runs the check, and a new 5-digit ZIP re-checks on its own.
function SmIntake({ c }) {
  const { d, up } = c;
  const net = d.network, cap = c.byopCap;
  const DS = window.QpayDesignSystem_d083ea || {};
  const chip = <SmLineChip n={c.lineNo} pills={c.pills} />;
  const blocked = d.phase === 'net' && net === 'tmobile' && cap === 'esim';
  const simCtl = cap === 'dual' && net === 'verizon' ? 'switch' : cap === 'dual' ? 'tmo' : cap === 'esim' ? 'esim' : 'phys';
  const byop = d.phase === 'zip' || d.phase === 'net';
  const branded = d.check && !d.check.byop; // after Back the checked result stays (a new IMEI clears it); Continue still re-checks
  const brandedType = branded ? (d.simType === 'esim' ? 'eSIM' : d.check.type === 'dual' ? 'Dual SIM · Physical' : 'Physical SIM') : '';
  // Typed IMEI / ESN shorter than 15 digits — shown on blur on both tabs (spec F1). The IMEI tab is also a stock
  // search, so leaving it empty isn't an error there; the ESN tab keeps its "required" message (Tracfone pattern).
  const shortErr = !d.invDev && d.esnTouched && d.imei.length < 15
    ? (d.imei ? 'ESN must be at least 15 digits long' : '') : '';
  const zipRow = (onChange, onEnter, onLeave) => (
    <div>
      <FieldLabel>{smT('ZIP code · required for BYOP check')}</FieldLabel>
      <div>
        <div className="min-w-0">
          <FieldInput mono inputMode="numeric" maxLength={5} autoComplete="postal-code" placeholder="33135" value={d.zip}
            aria-invalid={!!(d.zipTouched && d.zip.length !== 5)}
            onChange={e => onChange(smDigits(e.target.value, 5))} onBlur={() => { up({ zipTouched: true }); if (onLeave) onLeave(); }} onKeyDown={e => { if (e.key === 'Enter' && onEnter) onEnter(); }} />
        </div>
      </div>
      {d.zipTouched && d.zip.length !== 5 && <GenErr>{smT(!d.zip ? 'Zip Code is required' : 'Zip Code must be 5 digits long')}</GenErr>}
    </div>
  );
  return (
    <div className="anim-in">
      <div className="mb-3 flex">{chip}</div>
      <div className="grid grid-cols-2 gap-5 items-stretch">
        <FlowSection num={1} title={smT(c.idType === 'esn' ? 'Device ESN' : 'Device IMEI')} sub={smT(c.idType === 'esn' ? 'Scan or type the number from the device label or box' : 'Scan, type, or pick from stock · dial *#06#')}>
          {/* IMEI | ESN tabs — same as Tracfone (design-system VTabs). IMEI = stock search; ESN = plain 15–18 digit box. */}
          {DS.VTabs && <div className="mb-3">{React.createElement(DS.VTabs, { key: c.idType, value: c.idType, onUpdateValue: v => { if (v !== c.idType) c.setIdType(v); } },
            React.createElement(DS.VTabList, null, React.createElement(DS.VTab, { value: 'imei' }, 'IMEI'), React.createElement(DS.VTab, { value: 'esn' }, 'ESN')))}</div>}
          {c.idType === 'imei'
            // Leaving the field marks it touched; moving into the stock list (to pick a phone) doesn't.
            ? <div onBlur={e => { const to = e.relatedTarget; if (to && to.closest && to.closest('[class~="z-[60]"]')) return; up({ esnTouched: true }); }}>
                <window.SerialField key="imei" kind="device" carrierId="simple" value={c.imei} unit={d.unit} maxLength={18}
                  label="IMEI (From inventory)" placeholder={smT('Search by IMEI, SKU, or device name')} onChange={c.changeDevice} />
              </div>
            : <div>
                <FieldLabel>IMEI / ESN</FieldLabel>
                <FieldInput mono inputMode="numeric" maxLength={18} autoComplete="off" placeholder={smT('15–18 digits')} value={d.imei}
                  aria-invalid={!!(d.esnTouched && d.imei.length < 15)}
                  onChange={e => c.changeDevice(e.target.value.replace(/\D/g, '').slice(0, 18))} onBlur={() => up({ esnTouched: true })} />
              </div>}
          {d.imeiErr ? <GenErr>{smT(d.imeiErr)}</GenErr> : shortErr ? <GenErr>{smT(shortErr)}</GenErr> : !d.invDev && <FieldHint>{smT(c.idType === 'esn' ? "We'll check if the device is branded or needs BYOP registration." : 'Matches show SKU + serial number.')}</FieldHint>}
          {d.invDev && !d.imeiErr && !d.mismatch && (
            <div className="mt-3"><SmStatus severity="success" title={d.invDev.skuDesc}>{smT('From inventory')} · SN <span className="font-mono tabular-nums">{d.invDev.serial}</span> · {smT('Cost')} <span className="font-mono tabular-nums">{smMoney(d.invDev.cost)}</span></SmStatus></div>
          )}
          {d.mismatch && (
            <div className="mt-3"><SmStatus severity="error">{d.mismatch === 'notHotspot'
              ? 'This device is not a hotspot device. Please go back and choose New Line Activation, or enter a hotspot-eligible IMEI.'
              : 'This is a hotspot device. Please go back and choose Hotspot Activation to continue.'}</SmStatus></div>
          )}
        </FlowSection>

        {/* Hotspot: the card stays in place, greyed out (BYOP is not available for hotspots). */}
        <div className={c.hotspot ? 'opacity-50 pointer-events-none select-none flex flex-col [&>*]:flex-1' : 'contents'} aria-disabled={c.hotspot || undefined}>
        <FlowSection num={2} title={<span className="inline-flex items-center gap-2">SIM Type &amp; Network<SmSimPill kind={c.simPill} /></span>}
          sub={c.hotspot ? 'Hotspot devices only — BYOP is not available.' : 'Physical SIM or eSIM. BYOP devices are checked on Verizon and T-Mobile.'}>
          {!byop && !branded && (
            <SmStatus severity="info" title="Device check pending">{smT(c.hotspot ? 'Checked after you continue. The device must be a hotspot device.' : 'Checked after you continue.')}</SmStatus>
          )}
          {branded && <SmStatus severity="success" title={c.hotspot ? 'Hotspot device' : brandedType}>Simple Mobile device · checked</SmStatus>}
          {d.phase === 'zip' && (
            <div className="flex flex-col gap-3 anim-in">
              <SmStatus severity="info">BYOP: We need a bit more info to verify your device.</SmStatus>
              {zipRow(v => up({ zip: v }), c.next)}
            </div>
          )}
          {d.phase === 'net' && (
            <div className="flex flex-col gap-3 anim-in">
              {/* Both networks: the info message and the picker stay after a pick, no green message. */}
              {d.nets.length > 1 && <SmStatus severity="info">This device is compatible on more than one network. Please choose which network to activate on.</SmStatus>}
              {/* One network: green message. T-Mobile eSIM-only: green T-Mobile message above the red one, no ZIP / network box. */}
              {d.nets.length === 1 && net && !d.netMsgClosed && (
                <SmStatus severity="success" onClose={() => up({ netMsgClosed: true })}>{smL(`Your device is compatible on the ${smNetName(net)} network.`, `Su dispositivo es compatible con la red de ${smNetName(net)}.`)} <b className="text-text-1">{smL(`Please use an approved Simple Mobile - ${smNetName(net)} network sim card.`, `Por favor use una tarjeta SIM aprobada de Simple Mobile - red ${smNetName(net)}.`)}</b></SmStatus>
              )}
              {blocked && <SmStatus severity="error">eSIM is not available on the T-Mobile network. Please try a different device.</SmStatus>}
              {!(blocked && d.nets.length === 1) && <>
                {zipRow(c.changeByopZip, null, c.blurByopZip)}
                {d.nets.length > 1 && <div className="min-w-0"><FieldLabel>{smT('Select network')}*</FieldLabel><GenSelect value={net} onChange={e => c.chooseNetwork(e.target.value)} placeholder={smT('Select network…')} options={[{ value: 'verizon', label: 'Verizon' }, { value: 'tmobile', label: 'T-Mobile' }]} /></div>}
              </>}
              {net && !blocked && (
                <div className="anim-in flex flex-col gap-3">
                  {/* ZIP · SIM · SIM type. The SIM field takes what's typed (no digits-only filter). */}
                  {d.simType !== 'esim' && (
                    <div onBlur={() => up({ simTouched: true })}>
                      <FieldLabel>SIM*</FieldLabel>
                      <FieldWithScan value={d.sim} onChange={e => up({ sim: e.target.value.slice(0, 20) })} placeholder="8901 2401 •••• •••• •••" mono scan={false} />
                      {d.simTouched && c.simErr && <GenErr>{smT(c.simErr)}</GenErr>}
                    </div>
                  )}
                  {simCtl === 'switch'
                    ? <div><FieldLabel>{smT('SIM type')}</FieldLabel><Seg options={[{ value: 'physical', label: smT('Physical SIM') }, { value: 'esim', label: 'eSIM' }]} value={d.simType} onChange={v => up({ simType: v })} /></div>
                    : <SmReadField label="SIM type" value={smT(simCtl === 'tmo' ? 'Physical only · T-Mobile' : simCtl === 'esim' ? 'eSIM only' : 'Physical')} mono={false} />}
                </div>
              )}
            </div>
          )}
        </FlowSection>
        </div>
      </div>
    </div>
  );
}

function SmAccount({ c }) {
  const { a, setA } = c;
  const clerk = a.by === 'clerk';
  const chip = <span className="inline-flex items-center gap-2"><SmLineChip n={c.lineNo} pills={c.pills} /><SmSimPill kind={c.simPill} /></span>;
  const f = (k) => (e) => setA({ [k]: e.target.value });
  const tch = (k) => () => setA({ tch: { ...a.tch, [k]: true } });
  const err = c.acctErr;
  return (
    <div className="anim-in">
      <div className="mb-3 flex">{chip}</div>
      <FlowGrid>
        <FlowSection num={1} title="Completed By" sub="Who will be filling out the Account Information?">
          <Seg options={[{ value: 'clerk', label: smT('Clerk') }, { value: 'customer', label: smT('Customer') }]} value={a.by} onChange={v => setA({ by: v })} />
        </FlowSection>
        {clerk ? (
          <FlowSection num={2} title="Account Security" sub="4-digit PIN to secure the account.">
            {/* Tracfone Account Setup pattern: one field per row; ZIP moved to Account Address. */}
            <div className="grid grid-cols-1 gap-y-3">
              <div className="min-w-0" onBlur={tch('pin')}>
                <FieldLabel>{smL('PIN', 'Ingrese un PIN de 4 dígitos')}*</FieldLabel>
                <SmPinInput value={a.pin} show={a.showPin} onToggle={() => setA({ showPin: !a.showPin })} onChange={v => setA({ pin: v })} />
                {a.tch.pin && err.pin && <GenErr>{smT(err.pin)}</GenErr>}
              </div>
              <div className="min-w-0" onBlur={tch('pin2')}>
                <FieldLabel>{smL('Confirm PIN', 'Confirme el PIN de 4 dígitos')}*</FieldLabel>
                <SmPinInput value={a.pin2} show={a.showPin2} onToggle={() => setA({ showPin2: !a.showPin2 })} onChange={v => setA({ pin2: v })} />
                {a.tch.pin2 && err.pin2 && <GenErr>{smT(err.pin2)}</GenErr>}
              </div>
            </div>
            {/* Legacy PIN info text only (spec §6.2) — no extra checklist. */}
            <FieldHint>The PIN will be used to authenticate the customer, it cannot be: <b>four successive ascending or descending numbers, the same four numbers.</b></FieldHint>
          </FlowSection>
        ) : (
          <FlowSection num={2} title="Send Account Link" sub="Want the Customer to fill out information? Send form to Email?">
            <div onBlur={tch('email')}>
              <FieldLabel>{smT('Email Address')}*</FieldLabel>
              <FieldInput type="email" autoComplete="email" placeholder="name@example.com" value={a.email} onChange={e => setA({ email: e.target.value, linkSent: false, notFound: false })} />
              {a.tch.email && err.email && <GenErr>{smT(err.email)}</GenErr>}
            </div>
            <div className="mt-3" onBlur={tch('email2')}>
              <FieldLabel>Confirm Email*</FieldLabel>
              <FieldInput type="email" autoComplete="off" placeholder="name@example.com" value={a.email2} onChange={e => setA({ email2: e.target.value, linkSent: false, notFound: false })} />
              {a.tch.email2 && err.email2 && <GenErr>{smT(err.email2)}</GenErr>}
            </div>
            {a.notFound && <SmMsg severity="warn" className="mt-3">Account not found yet. Please wait for the customer to complete registration.</SmMsg>}
            <div className="mt-4 pt-4 border-t border-border-soft flex items-center justify-end gap-2.5">
              <BtnGhost disabled={!!(err.email || err.email2)} onClick={c.sendLink}><span className="w-4 h-4 inline-flex">{Icon.mail}</span>{smT('SEND LINK')}</BtnGhost>
              <BtnPrimary disabled={!a.linkSent} onClick={c.checkInfo}>CHECK INFO</BtnPrimary>
            </div>
          </FlowSection>
        )}
      </FlowGrid>
      {clerk && (
        <div className="mt-5 anim-in">
          <FlowGrid>
            <FlowSection num={3} title="Customer Name" sub="Name of the account holder (optional).">
              <div className="grid grid-cols-1 gap-y-3">
                <div className="min-w-0"><FieldLabel>{smT('First Name')}</FieldLabel><FieldInput autoComplete="given-name" placeholder="Maria" value={a.first} onChange={f('first')} /></div>
                <div className="min-w-0"><FieldLabel>{smT('Last Name')}</FieldLabel><FieldInput autoComplete="family-name" placeholder="Garcia" value={a.last} onChange={f('last')} /></div>
              </div>
            </FlowSection>
            {/* Account Address — same as reference Tracfone: Street · City (full width) · State + ZIP. ZIP is the only required field. */}
            <FlowSection num={4} title="Account Address" sub="Service address used for the account.">
              <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
                <div className="min-w-0 col-span-2 grid gap-x-2.5" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
                  <div className="min-w-0"><FieldLabel>{smT('Street')}</FieldLabel><SmAddressInput id="sm-acct-street" placeholder="123 Main St" value={a.street} onChange={v => setA({ street: v })}
                    onPick={x => setA({ street: x.street, city: x.city, state: x.state, zip: x.zip })} /></div>
                  <div className="min-w-0"><FieldLabel>{smT('Apt / Suite')}</FieldLabel><FieldInput autoComplete="address-line2" placeholder="Apt 4" value={a.apt} onChange={f('apt')} /></div>
                </div>
                <div className="min-w-0 col-span-2"><FieldLabel>{smT('City')}</FieldLabel><FieldInput autoComplete="address-level2" placeholder="Miami" value={a.city} onChange={f('city')} /></div>
                <div className="min-w-0"><FieldLabel>{smT('State')}</FieldLabel><GenSelect value={a.state} onChange={f('state')} placeholder={smT('Select…')} options={SM_STATES.map(s => ({ value: s, label: s }))} /></div>
                <div className="min-w-0" onBlur={tch('zip')}>
                  <SmZipField label={smT('Zip Code') + '*'} value={a.zip} onChange={v => setA({ zip: v })} />
                  {a.tch.zip && err.zip && <GenErr>{smT(err.zip)}</GenErr>}
                </div>
              </div>
            </FlowSection>
          </FlowGrid>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { SmIntake, SmAccount });
