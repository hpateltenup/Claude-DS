// Quick Pay flow (Option B — two-step) — forked from the Refill UI.
// Carrier → PHONE (double-entry + keypad + matched-account card) →
// PAY (matched account + amount + due-today summary + read-aloud
// disclosure). Phone and Pay are discrete steps with an explicit
// "Continue to payment" between them. Footer matches the Activation footer.

const SP_FEE = 1.99;
const SP_BALANCE = 103.75;

function spFmtPhone(n) {
  const p = n.padEnd(10, '•');
  return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`;
}

function ServicePay({ tr, carrierId, onCancel, onChangeCarrier, onAdd, onCricket, onUltra, onCharter, onGen, onSimple }) {
  const [carrier, setCarrier] = React.useState(carrierId || null);
  const [phone, setPhone] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [active, setActive] = React.useState('enter');   // which field the keypad fills
  const [stage, setStage] = React.useState('phone');     // 'phone' | 'pay'
  const [amtMode, setAmtMode] = React.useState('full');
  const [custom, setCustom] = React.useState('');
  const [ack, setAck] = React.useState(false);

  const carrierObj = CARRIERS.find(c => c.id === carrier);

  const bothComplete = phone.length === 10 && confirm.length === 10;
  const match = bothComplete && phone === confirm;
  const mismatch = bothComplete && phone !== confirm;
  // Demo lookup: any matched number resolves to an account, except numbers
  // ending in 0000 (so the "not found" state is easy to exercise).
  const account = match && !phone.endsWith('0000')
    ? { balance: SP_BALANCE, plan: 'Unlimited Plus', status: 'Active', cycleEnds: 'Jun 21, 2026' }
    : null;
  const found = !!account;
  const notFound = match && !account;

  // Step model: 1 CARRIER · 2 PHONE · 3 PAY  (carrier preset → starts at 2)
  const step = !carrier ? 1 : (stage === 'pay' ? 3 : 2);

  const press = (k) => {
    if (k === 'del') {
      if (active === 'enter') setPhone(p => p.slice(0, -1));
      else setConfirm(p => p.slice(0, -1));
      return;
    }
    if (active === 'enter') {
      if (phone.length < 10) {
        const n = phone + k;
        setPhone(n);
        if (n.length === 10) setActive('confirm');
      }
    } else if (confirm.length < 10) {
      setConfirm(confirm + k);
    }
  };

  const changeNumber = () => { setPhone(''); setConfirm(''); setActive('enter'); setAck(false); setStage('phone'); };

  // Physical-keyboard support for the PHONE step: digits fill the active
  // field, Backspace deletes, Tab toggles between Enter / Confirm.
  React.useEffect(() => {
    if (step !== 2) return;
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Tab') { setActive(a => a === 'enter' ? 'confirm' : 'enter'); e.preventDefault(); }
      else if (e.key === 'Enter' && found) { setStage('pay'); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, active, phone, confirm, found]);

  const presets = [
    { id: 'full', label: 'Balance', amt: SP_BALANCE, hint: 'Recommended' },
    { id: 'p40', label: 'Top-up', amt: 40 },
    { id: 'p60', label: 'Top-up', amt: 60 },
  ];
  const amt = amtMode === 'full' ? SP_BALANCE
    : amtMode === 'p40' ? 40
    : amtMode === 'p60' ? 60
    : (parseFloat(custom) || 0);
  const total = +amt.toFixed(2);
  const canAdd = found && amt > 0 && ack;

  const changeCarrier = () => {
    if (onChangeCarrier) onChangeCarrier();
    else { setCarrier(null); changeNumber(); }
  };

  const add = () => {
    if (!canAdd || !carrierObj) return;
    onAdd({
      title: `${carrierObj.name} Service Payment`,
      sub: `${spFmtPhone(phone)} · ${'$' + amt.toFixed(2)}`,
      price: total,
      icon: Icon.refill,
      meta: { carrier: carrierObj, phone, amount: amt, fee: 0, servicePayment: true },
    });
  };

  return (
    <div>
      <FlowHead
        onBack={onCancel}
        title="Quick Pay"
        sub={stage === 'pay' ? 'Confirm amount and add to cart' : 'Pay toward an active prepaid balance'}
        step={step}
        steps={[{ n: 1, label: 'CARRIER' }, { n: 2, label: 'PHONE' }, { n: 3, label: 'PAY' }]}
        carrierId={carrier}
        onChangeCarrier={changeCarrier}
        tr={tr}
      />

      <FlowCard>
        {/* STEP 1 — Carrier */}
        {step === 1 && (
          <div className="anim-in">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 mb-1">Select Carrier</h3>
            <div className="text-[12px] text-text-2 mb-4">Pick the carrier this payment is for.</div>
            <div className="grid grid-cols-3 gap-3">
              {CARRIERS.map(c => {
                const cs = c.comingSoon;
                return (
                  <button key={c.id}
                    onClick={() => { if (cs) return; if (c.id === 'cricket' && onCricket) { onCricket(); return; } if (c.id === 'ultra' && onUltra) { onUltra(); return; } if (c.id === 'charter' && onCharter) { onCharter(); return; } if (c.id === 'genmobile' && onGen) { onGen(); return; } if (c.id === 'simple' && onSimple) { onSimple(); return; } setCarrier(c.id); }}
                    aria-disabled={cs || undefined}
                    className={
                      'relative p-5 rounded-xl border bg-surface text-left transition-all flex flex-col items-center justify-center gap-2 min-h-[120px] ' +
                      (cs ? 'border-border-soft opacity-50 cursor-not-allowed grayscale'
                          : 'border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')
                    }>
                    <CarrierLogo id={c.id} size={40} bare />
                    <div className="text-[11px] text-text-2">{c.id === 'charter' ? 'Spectrum bill' : 'Prepaid service'}</div>
                    {cs && <div className="absolute top-2 right-2 text-[9px] font-bold uppercase tracking-[0.06em] text-qp-orange bg-qp-orange/10 border border-qp-orange/25 rounded-full px-1.5 py-0.5 leading-none">{tr.comingSoon}</div>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2 — Phone double-entry + lookup */}
        {step === 2 && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div className="flex flex-col gap-3">
                <PhoneEntryField
                  label="Enter phone number"
                  display={spFmtPhone(phone)} empty={phone.length === 0}
                  active={active === 'enter'} cursor={active === 'enter' && phone.length < 10}
                  onClick={() => setActive('enter')}
                />
                <PhoneEntryField
                  label="Confirm phone number"
                  display={spFmtPhone(confirm)} empty={confirm.length === 0}
                  active={active === 'confirm'} cursor={active === 'confirm' && confirm.length < 10}
                  onClick={() => setActive('confirm')}
                />
                {!found && (
                  <FieldHint>Re-enter the number to confirm it's correct. <span className="text-text-3">(Demo: a number ending in 0000 returns “not found”.)</span></FieldHint>
                )}

                {mismatch && (
                  <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in"
                    style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-orange flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">Numbers don't match</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">Re-enter the confirmation number so it matches.</p>
                    </div>
                  </div>
                )}

                {notFound && (
                  <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in"
                    style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                    <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">Account not found</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">No active prepaid line matches this number. Check the digits and try again.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Keypad — fills the active field */}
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

            {/* Matched account — appears below once the number resolves */}
            {found && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched account</div>
                <SPAccountCard account={account} phone={phone} />
              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!found} onClick={() => setStage('pay')}>Continue to payment</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* STEP 3 — Pay: account + amount + summary + disclosure */}
        {step === 3 && account && (
          <div className="anim-in">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Matched account</div>
            <SPAccountCard account={account} phone={phone} />

            {/* Amount to pay */}
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-6 mb-2.5">Amount to pay</div>
            <div className="grid grid-cols-4 gap-3">
              {presets.map(p => {
                const on = amtMode === p.id;
                return (
                  <button key={p.id} onClick={() => setAmtMode(p.id)}
                    className={'relative p-4 rounded-xl border text-left transition-all ' +
                      (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm')}>
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{p.label}</div>
                    <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{'$' + p.amt.toFixed(2)}</div>
                    {p.hint && <div className="absolute top-2.5 right-2.5 text-[8px] font-bold uppercase tracking-wide text-qp-red bg-qp-red/10 px-1 py-0.5 rounded">{p.hint}</div>}
                  </button>
                );
              })}
              <button onClick={() => setAmtMode('custom')}
                className={'p-4 rounded-xl border text-left transition-all ' +
                  (amtMode === 'custom' ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong')}>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Other amount</div>
                <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                  <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
                  <input inputMode="decimal" placeholder="0.00" value={custom}
                    onChange={e => { setCustom(e.target.value.replace(/[^0-9.]/g, '')); setAmtMode('custom'); }}
                    className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                </div>
              </button>
            </div>

            {/* Due today summary */}
            <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={`${carrierObj?.name || ''} Service Payment`} value={'$' + amt.toFixed(2)} />
              <div className="pt-2.5 mt-1 border-t border-border-soft">
                <SPRow label="Due today" value={'$' + total.toFixed(2)} big />
              </div>
            </div>

            {/* Read-aloud disclosure (last) */}
            <Disclosure
              className="mt-5"
              body="All sales are final. No cancellation or refunds will be accepted after the payment is processed."
              acked={ack}
              onAck={setAck}
              terms
              label="I read this disclosure to the customer." />

            {/* Footer */}
            <FlowFooter>
              <BtnGhost onClick={() => setStage('phone')}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!canAdd} onClick={add}>Add to cart · {'$' + total.toFixed(2)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>
    </div>
  );
}

// Matched-account card — green success tint. Balance-due hero, then the
// line's identifying number (mono) inline with Plan / Status / Renews.
function SPAccountCard({ account, phone }) {
  return (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6">
        <div className="pr-6 border-r border-qp-sage/20">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Balance due</div>
          <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none">{'$' + account.balance.toFixed(2)}</div>
        </div>
        <LineCol label="Number" mono>{spFmtPhone(phone)}</LineCol>
        <LineCol label="Plan">{account.plan}</LineCol>
        <LineCol label="Status"><span className="text-qp-sage font-semibold">● {account.status}</span></LineCol>
        <LineCol label="Renews">{account.cycleEnds}</LineCol>
      </div>
    </div>
  );
}

function SPRow({ label, value, big }) {
  return (
    <div className={'flex justify-between items-center ' + (big ? 'text-[16px] font-bold text-text-1' : 'text-[12px] text-text-2')}>
      <span>{label}</span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}

function PhoneEntryField({ label, display, empty, active, cursor, onClick }) {
  return (
    <button onClick={onClick}
      className={'w-full text-left bg-surface-2 rounded-2xl p-4 border transition-all ' +
        (active ? 'border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'border-border-soft hover:border-border-strong')}>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{label}</div>
      <div className="font-mono text-[26px] font-bold tabular-nums tracking-tight-2 text-text-1 flex items-center whitespace-nowrap">
        <span className={empty ? 'text-text-3' : ''}>{display}</span>
        {cursor && <span className="inline-block w-0.5 h-6 bg-qp-red animate-pulse ml-1" />}
      </div>
    </button>
  );
}

function LineCol({ label, children, mono }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 truncate ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}

window.ServicePay = ServicePay;
