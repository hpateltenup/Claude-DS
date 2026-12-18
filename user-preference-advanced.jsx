// User Preference — advanced (gated) sections + nav shell + router.
// Depends on user-preference.jsx (primitives & basic sections).

const { useState: useStateA } = React;

// Touch-first choice list: full-width option rows (52px targets) instead of
// small segmented tabs — sized for a POS screen, styled like the form's cards.
function ChoiceList({ options, value, onChange, cols = 1, gridClass }) { // gridClass (optional) replaces the default grid layout classes
  return (
    <div className={gridClass || ('grid gap-1.5 ' + (cols === 2 ? 'grid-cols-2' : 'grid-cols-1'))}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={on}
            className={'flex items-center gap-3 min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left transition-all ' + (on ? 'bg-highlight border-qp-red shadow-qp-sm' : 'bg-surface border-border-soft hover:border-border-strong')}>
            <span className={'w-[18px] h-[18px] rounded-full border-2 grid place-items-center flex-shrink-0 ' + (on ? 'border-qp-red' : 'border-border-strong')}>
              {on && <span className="w-2.5 h-2.5 rounded-full bg-qp-red" />}
            </span>
            <span className="min-w-0">
              <span className={'block text-[13px] font-semibold ' + (on ? 'text-text-1' : 'text-text-2')}>{o.label}</span>
              {o.sub && <span className={'block text-[11.5px] leading-snug mt-0.5 ' + (on ? 'text-text-2' : 'text-text-3')}>{o.sub}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Section: Security Settings (advanced)
// ═══════════════════════════════════════════════════════════════════════
function SecuritySection({ notify }) {
  const [edit, setEdit] = useStateA(false);
  const init = { logoff: 'minutes', minutes: '30', txn: 'confirmation', cancel: 'password', print: true };
  const [f, setF] = useStateA(init);
  const [d, setD] = useStateA(init);
  const set = (k, v) => setD(o => ({ ...o, [k]: v }));
  const mins = parseInt(d.minutes, 10);
  const minsErr = d.logoff === 'minutes' && (!(mins >= 1 && mins <= 1440)) ? 'Value must be from 1 to 1440' : null;
  const valid = !minsErr;
  const changed = Object.keys(f).filter(k => d[k] !== f[k] && !(k === 'minutes' && d.logoff !== 'minutes'));
  const start = () => { setD(f); setEdit(true); };
  const cancel = () => { setD(f); setEdit(false); };
  const save = () => { setF(d); setEdit(false); notify('Security settings successfully updated!'); };
  const SEC_LABELS = { logoff: 'Automatic log-off', minutes: 'Minutes of inactivity', txn: 'All transactions require', cancel: 'All cancellations require', print: 'Automatically print receipt' };
  const secVal = (k, v) => k === 'print' ? (v ? 'On' : 'Off')
    : k === 'logoff' ? (v === '24h' ? 'After 24 hours' : 'After N minutes')
    : k === 'minutes' ? `${v} min`
    : k === 'txn' && v === 'none' ? 'No authorization'
    : String(v).charAt(0).toUpperCase() + String(v).slice(1);
  const secDetails = (rev) => changed.map(k => ({ label: SEC_LABELS[k] || k, from: secVal(k, rev ? d[k] : f[k]), to: secVal(k, rev ? f[k] : d[k]) }));

  const TXN = { none: 'No authorization', confirmation: 'Confirmation', password: 'Password' };

  const gate = '';
  const label = "text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5";

  return (
    <SettingsCard icon={Icon.shield} title="Security Settings" desc="Auto-logoff and transaction authorization policy for this account.">
      <EditStrip edit={edit} onEdit={start} label="Edit settings">
        <StripLead icon={UPI.lock} tint="bg-qp-orange/10 text-qp-orange"
          title="Account-wide policy"
          sub={edit ? 'Changes take effect the next time you sign in.' : 'Applies on every device this account signs in to.'} />
      </EditStrip>
      {!edit ? (
        <div>
          <ProfileRow label="Automatic log-off" value={f.logoff === '24h' ? 'After 24 hours' : `After ${f.minutes} minutes`} />
          <ProfileRow label="Transactions require" value={TXN[f.txn]} />
          <ProfileRow label="Cancellations require" value={TXN[f.cancel]} />
          <ProfileRow label="Automatic receipt print" value={f.print ? 'On — prints after every completed transaction' : 'Off'} muted={!f.print} />
        </div>
      ) : (
        <div>
        <FlowSection title="Session &amp; authorization" sub="How long a signed-in session stays active, and what staff must provide before a sale or cancellation goes through.">
          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2">
              <FieldCell label="Automatic log-off" error={minsErr}>
                <ChoiceList cols={2} value={d.logoff} onChange={v => set('logoff', v)} options={[
                  { value: '24h', label: 'After 24 hours', sub: 'Stays signed in through a full day of shifts.' },
                  { value: 'minutes', label: 'After N minutes of inactivity', sub: 'Locks an idle register on the sales floor.' },
                ]} />
                {d.logoff === 'minutes' && (
                  <div className="anim-in mt-3 rounded-xl border border-border-soft bg-surface px-4 py-3.5">
                    <FieldLabel>Minutes of inactivity</FieldLabel>
                    <FieldInput mono value={d.minutes} inputMode="numeric" placeholder="30"
                      onChange={e => set('minutes', e.target.value.replace(/\D/g, '').slice(0, 4))} />
                    <FieldHint>Any value from 1 to 1440 minutes.</FieldHint>
                  </div>
                )}
              </FieldCell>
            </div>
            <FieldCell label="All transactions require">
              <ChoiceList value={d.txn} onChange={v => set('txn', v)} options={[
                { value: 'none', label: 'No authorization', sub: 'Fastest checkout — sale completes straight away.' },
                { value: 'confirmation', label: 'Confirmation', sub: 'Cashier taps to confirm before the sale posts.' },
                { value: 'password', label: 'Password', sub: 'Account password required on every sale.' },
              ]} />
            </FieldCell>
            <FieldCell label="All cancellations require">
              <ChoiceList value={d.cancel} onChange={v => set('cancel', v)} options={[
                { value: 'confirmation', label: 'Confirmation', sub: 'Cashier taps to confirm the cancellation.' },
                { value: 'password', label: 'Password', sub: 'Account password required to cancel.' },
              ]} />
            </FieldCell>
            <div className="col-span-2">
              <FieldCell label="Receipts">
                <div className="rounded-xl border border-border-soft bg-surface px-4 py-3 flex items-center gap-3">
                  <ToggleSwitch checked={d.print} onChange={v => set('print', v)} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-text-1">Automatically print receipt</div>
                    <div className="text-[11.5px] text-text-2 leading-snug mt-0.5">Print after every completed transaction.</div>
                  </div>
                </div>
              </FieldCell>
            </div>
          </div>
        </FlowSection>
        </div>
      )}
      {edit && <EditFooter onCancel={cancel} onUpdate={save} disabled={!changed.length || !valid} cancelDisabled={!changed.length}
        cancelCopy={{ title: 'Cancel security changes?', sub: 'Account-wide policy', confirm: 'Cancel changes', details: secDetails(true), body: 'These edits are discarded and the current policy stays in force on every register.' }}
        updateCopy={{ title: 'Update security policy?', sub: 'Account-wide policy', confirm: 'Update policy', details: secDetails(false), body: 'This applies to every device this account signs in to, and takes effect the next time you sign in.' }} />}
    </SettingsCard>
  );
}
// ═══════════════════════════════════════════════════════════════════════
function ReceiptsSection({ notify }) {
  const [edit, setEdit] = useStateA(false);
  const init = { t1: 'Thank you for shopping with us!', t2: 'QPAY Wireless — Little Havana', t3: '', b1: 'Returns accepted within 14 days', b2: 'with original receipt.', b3: '', phone: '3055551824' };
  const [f, setF] = useStateA(init);
  const [d, setD] = useStateA(init);
  const set = (k, v) => setD(o => ({ ...o, [k]: v }));
  const phoneErr = d.phone && !/^\d{10}$/.test(d.phone.replace(/\D/g, '')) ? 'Phone must be 10 digits' : null;
  const changed = Object.keys(f).filter(k => (d[k] || '') !== (f[k] || ''));
  const start = () => { setD(f); setEdit(true); };
  const cancel = () => { setD(f); setEdit(false); };
  const save = () => { setF(d); setEdit(false); notify('Receipt settings successfully updated!'); };
  const RCP_LABELS = { top: 'Top message', bottom: 'Bottom message', phone: 'Phone on receipt', logo: 'Print logo' };
  const rcpDetails = (rev) => changed.map(k => ({ label: RCP_LABELS[k] || k, from: String((rev ? d[k] : f[k]) ?? '') || 'Empty', to: String((rev ? f[k] : d[k]) ?? '') || 'Empty' }));
  const cur = edit ? d : f;

  return (
    <SettingsCard icon={Icon.receipt} title="Customized Receipts" desc="Header and footer messages printed on customer receipts.">
      <EditStrip edit={edit} onEdit={start} label="Edit messages">
        <StripLead icon={Icon.print} tint="bg-qp-sage/10 text-qp-sage"
          title="Printed on every receipt"
          sub={edit ? 'The preview on the right updates as you type.' : 'Printed and reprinted copies use these messages.'} />
      </EditStrip>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-stretch">
        <div className="md:col-span-3 flex flex-col">
        {!edit ? (
        <div>
          <ProfileRow label="Top message" value={[f.t1, f.t2, f.t3].filter(Boolean).length
            ? <div className="space-y-0.5">{[f.t1, f.t2, f.t3].filter(Boolean).map((l, i) => <div key={i}>{l}</div>)}</div> : 'None set'}
            muted={![f.t1, f.t2, f.t3].filter(Boolean).length} />
          <ProfileRow label="Bottom message" value={[f.b1, f.b2, f.b3].filter(Boolean).length
            ? <div className="space-y-0.5">{[f.b1, f.b2, f.b3].filter(Boolean).map((l, i) => <div key={i}>{l}</div>)}</div> : 'None set'}
            muted={![f.b1, f.b2, f.b3].filter(Boolean).length} />
          <ProfileRow label="Store phone" value={fmtPhone(f.phone)} mono />
          <ProfileRow label="Store address" value="1424 SW 8th St, Miami, FL 33135" />
        </div>
        ) : (
        <FlowSection title="Printed messages" sub="Up to three lines print above and below the transaction detail." className="flex-1 flex flex-col">
          <div className="flex-1 min-h-0 flex flex-col gap-5">
            <FieldCell label="Top message">
              <div className="space-y-2">
                {['t1', 't2', 't3'].map((k, i) => <FieldInput key={k} value={d[k]} onChange={e => set(k, e.target.value)} placeholder={`Line ${i + 1}`} />)}
              </div>
            </FieldCell>
            <FieldCell label="Bottom message">
              <div className="space-y-2">
                {['b1', 'b2', 'b3'].map((k, i) => <FieldInput key={k} value={d[k]} onChange={e => set(k, e.target.value)} placeholder={`Line ${i + 1}`} />)}
              </div>
            </FieldCell>
            <div className="grid grid-cols-2 gap-x-2.5 mt-auto pt-1">
              <FieldCell label="Store phone" error={phoneErr}><FieldInput mono value={fmtPhone(d.phone)} onChange={e => set('phone', e.target.value)} placeholder="(305) 555-0000" /></FieldCell>
              <FieldCell label="Store address" hint="Contact RTPay to make changes."><FieldInput value="1424 SW 8th St, Miami, FL 33135" disabled /></FieldCell>
            </div>
          </div>
        </FlowSection>
        )}
        </div>
        <div className="md:col-span-2 flex flex-col">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Preview</div>
          <div className="bg-surface-2 border border-dashed border-border-strong rounded-lg p-5 font-mono text-[12px] text-text-1 max-w-[420px]">
            <div className="text-center pb-3 mb-3 border-b border-dashed border-border-strong">
              <img src="brand/qpay-black.png" alt="Qpay" className="h-7 mx-auto object-contain" />
              {[cur.t1, cur.t2, cur.t3].filter(Boolean).map((l, i) => <div key={i} className="text-[11.5px] text-text-1 font-semibold mt-1.5 first:mt-2">{l}</div>)}
              <div className="text-[11px] text-text-2 mt-2">Reg #024 · Shift 4821 · Cashier M.A.</div>
              <div className="text-[11px] text-text-2 mt-1.5">{new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            </div>
            {[{ t: '1x Refill · AT&T', p: '$40.00' }, { t: '1x SIM Card', p: '$4.99' }].map((it, i) => (
              <div key={i} className="flex justify-between gap-3 py-1">
                <span className="truncate">{it.t}</span>
                <span className="tabular-nums whitespace-nowrap">{it.p}</span>
              </div>
            ))}
            <div className="border-t border-dashed border-border-strong my-3" />
            <div className="flex justify-between gap-3 py-0.5"><span className="text-text-2">Subtotal</span><span className="tabular-nums">$44.99</span></div>
            <div className="flex justify-between gap-3 py-0.5"><span className="text-text-2">Tax</span><span className="tabular-nums">$3.16</span></div>
            <div className="border-t border-dashed border-border-strong my-3" />
            <div className="flex justify-between gap-3 py-0.5 font-bold text-[14px]"><span>Total</span><span className="tabular-nums">$48.15</span></div>
            <div className="flex justify-between gap-3 py-0.5"><span className="text-text-2">Card</span><span className="tabular-nums">$48.15</span></div>
            <div className="border-t border-dashed border-border-strong my-3" />
            <div className="flex justify-between gap-3 py-0.5"><span className="text-text-2">Reference</span><span className="tabular-nums">QP-4821-0093</span></div>
            <div className="text-center mt-3 pt-3 border-t border-dashed border-border-strong">
              {[cur.b1, cur.b2, cur.b3].filter(Boolean).map((l, i) => <div key={i} className="text-[11.5px] text-text-2 leading-relaxed">{l}</div>)}
              <div className="text-[11px] text-text-2 mt-2 tabular-nums">{fmtPhone(cur.phone)}</div>
              <div className="text-[11px] text-text-2">1424 SW 8th St, Miami, FL</div>
              <div className="text-center text-text-2 text-[10px] mt-3 font-sans">Thank you · Gracias<br />qpaynet.com</div>
            </div>
          </div>
        </div>
      </div>
      {edit && <EditFooter onCancel={cancel} onUpdate={save} disabled={!changed.length || !!phoneErr} cancelDisabled={!changed.length}
        cancelCopy={{ title: 'Cancel receipt changes?', sub: 'Printed messages', confirm: 'Cancel changes', details: rcpDetails(true), body: 'These edits are discarded and receipts keep printing the text saved now.' }}
        updateCopy={{ title: 'Update receipt messages?', sub: 'Printed messages', confirm: 'Update messages', details: rcpDetails(false), body: 'Every receipt printed at this store from now on uses these messages.' }} />}
    </SettingsCard>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Section: Clover Connect (advanced, OAuth flow)
// ═══════════════════════════════════════════════════════════════════════
const TERMINALS_INIT = [
  { id: 'C032-8841', name: 'Front Counter' },
  { id: 'C032-8842', name: 'Terminal 2' },
];

// Read-only field: visually distinct from an editable FieldInput so staff can
// see at a glance which values Clover owns.
function ReadOnlyInput({ value, mono }) {
  return (
    <div className="relative">
      <input value={value} readOnly tabIndex={-1} aria-readonly="true"
        className={'w-full h-11 pl-3.5 pr-9 rounded-xl bg-surface-2 border border-dashed border-border-strong text-[13px] text-text-2 cursor-not-allowed outline-none ' + (mono ? 'font-mono tabular-nums' : '')} />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{UPI.lock}</span>
    </div>
  );
}

function CloverSection({ notify, canViewAdvanced = true, authorized = true }) {
  // Card is hidden entirely without advanced-settings permission.
  if (!canViewAdvanced) return null;

  const CLOVER_BLANK = { mid: '', user: '', pw: '' };
  const [c, setC] = useStateA({ mid: 'CLZ8-4471-MIA-024', user: 'store024.ops', pw: 'Cl0ver!2024' });
  const [d, setD] = useStateA(c);
  const [connected, setConnected] = useStateA(true);
  const [confirm, setConfirm] = useStateA(false);
  const [credConfirm, setCredConfirm] = useStateA(false);
  const [namesConfirm, setNamesConfirm] = useStateA(false);
  const [touched, setTouched] = useStateA({});
  const [fetching, setFetching] = useStateA(false);
  const [saved, setSaved] = useStateA(TERMINALS_INIT);
  const [terminals, setTerminals] = useStateA(TERMINALS_INIT);
  const [dirty, setDirty] = useStateA(false);
  const set = (k, v) => setD(o => ({ ...o, [k]: v }));
  const blur = (k) => setTouched(o => ({ ...o, [k]: true }));
  const rename = (i, v) => { setTerminals(t => t.map((x, j) => j === i ? { ...x, name: v } : x)); setDirty(true); };

  // Merchant ID always required; username + password are a cross-required pair.
  const errs = {};
  if (!d.mid.trim()) errs.mid = 'Merchant ID is required.';
  if (d.pw.trim() && !d.user.trim()) errs.user = 'Username is required.';
  if (d.user.trim() && !d.pw.trim()) errs.pw = 'Password is required.';
  const credValid = Object.keys(errs).length === 0;
  const credChanged = ['mid', 'user', 'pw'].some(k => d[k] !== c[k]);
  const err = (k) => (touched[k] ? errs[k] : null);

  const startEdit = () => { setD(c); setTouched({}); };
  const cancelEdit = () => { setD(c); setTouched({}); };

  const askSubmit = () => {
    setTouched({ mid: 1, user: 1, pw: 1 });
    if (!credValid) { notify('Fix the highlighted fields before saving.', 'warn'); return; }
    setCredConfirm(true);
  };

  const submit = () => {
    setCredConfirm(false);
    setTouched({ mid: 1, user: 1, pw: 1 });
    if (!credValid) { notify('Fix the highlighted fields before saving.', 'warn'); return; }
    setFetching(true);
    setTimeout(() => {
      setFetching(false); setC(d);
      setTerminals(TERMINALS_INIT); setSaved(TERMINALS_INIT); setDirty(false); setConnected(true);
      notify(connected ? 'Credentials updated — terminals refreshed from Clover.' : 'Connected to Clover — terminals loaded.');
    }, 900);
  };

  const showDevices = connected && terminals.length > 0;

  return (
    <SettingsCard icon={UPI.terminal} title="Clover Connect" desc="Connect your Clover account to manage payment terminals.">
      <div className={authorized ? '' : 'opacity-50 pointer-events-none select-none'} aria-disabled={!authorized}>
        {!authorized && (
          <div className="mb-4 rounded-xl border border-border-soft bg-surface-2 px-4 py-3 text-[12.5px] text-text-2">Your account isn't authorized to change Clover settings. Ask a store administrator.</div>
        )}

        <div className="grid gap-3 md:grid-cols-2 items-stretch">
          {!showDevices && (
          <div className="px-1 py-1">
            <div className="w-11 h-11 rounded-xl bg-surface border border-border-soft shadow-qp-sm grid place-items-center text-text-2 mb-4">
              <span className="w-[22px] h-[22px] inline-flex">{UPI.terminal}</span>
            </div>
            <h3 className="text-[19px] font-extrabold tracking-tight-3 text-text-1 mt-0 mb-0">How it works</h3>
            <ol className="relative mt-5 pl-0 m-0 list-none">
              {[
                { t: 'Find your Merchant ID', d: 'Clover dashboard → Account & Setup. It identifies this store to Clover.' },
                { t: 'Add the sign-in pair', d: 'Optional — username and password go together. They let QPAY pull this merchant’s terminals.' },
                { t: 'Connect & name devices', d: 'Then give each terminal a friendly name your staff will recognise.' },
              ].map((s2, i) => (
                <li key={i} className="relative flex items-start gap-4 pb-5 last:pb-0">
                  <span className="text-[13px] font-bold text-qp-red tabular-nums flex-shrink-0 w-3 text-right pt-0.5">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-bold tracking-tight-2 text-text-1">{s2.t}</span>
                    <span className="block text-[12.5px] text-text-2 leading-relaxed mt-1">{s2.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          )}
          <FlowSection className="relative" title="Merchant credentials" sub={connected ? 'The Clover account this store processes card payments through. Update a field and save to re-fetch terminals.' : 'Merchant ID is required. Add the username and password together if you have them for this merchant.'}
            action={connected ? <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-qp-sage bg-qp-sage/10 px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-qp-sage shadow-[0_0_0_3px_rgba(22,139,106,0.18)]" />Connected</span> : null}>
              <div>
                <div className="grid gap-3">
                  <FieldCell label="Merchant ID" error={err('mid')}>
                    <FieldInput mono value={d.mid} onBlur={() => blur('mid')} onChange={e => set('mid', e.target.value)} placeholder="CLZ8-0000-000-000" />
                  </FieldCell>
                  <FieldCell label="Clover username" error={err('user')}>
                    <FieldInput value={d.user} onBlur={() => blur('user')} onChange={e => set('user', e.target.value)} placeholder="name@store.com" />
                  </FieldCell>
                  <FieldCell label="Clover password" error={err('pw')}>
                    <PwInput value={d.pw} onBlur={() => blur('pw')} onChange={e => set('pw', e.target.value)} placeholder="Enter password" />
                  </FieldCell>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-3.5">
                  <div className="flex items-center gap-2 ml-auto">
                    {connected && credChanged && <BtnGhost onClick={cancelEdit} className="border border-border-soft whitespace-nowrap">Revert</BtnGhost>}
                    {connected && !credChanged && <BtnGhost onClick={() => setConfirm(true)} className="border border-border-soft text-qp-red hover:bg-[rgba(185,35,29,0.06)] whitespace-nowrap">Disconnect</BtnGhost>}
                    <BtnPrimary disabled={!credValid || fetching || (connected && !credChanged)} onClick={askSubmit} className="whitespace-nowrap">
                      {fetching ? (connected ? 'Updating…' : 'Connecting…') : connected ? 'Update' : 'Connect to Clover'}
                    </BtnPrimary>
                  </div>
                </div>
              </div>
          </FlowSection>
          {showDevices && (
          <FlowSection title="Hand held devices" sub="Unit IDs come from Clover and can't be changed. Friendly names are what staff see when picking a terminal.">
              <div className="grid grid-cols-[minmax(120px,150px)_1fr] gap-x-2.5 gap-y-2 items-start">
                <FieldLabel>Unit ID <span className="text-text-3 font-semibold normal-case tracking-normal">· read-only</span></FieldLabel>
                <FieldLabel>Friendly name</FieldLabel>
                {terminals.map((t, i) => (
                  <React.Fragment key={t.id}>
                    <ReadOnlyInput mono value={t.id} />
                    <FieldInput value={t.name} onChange={e => rename(i, e.target.value)} placeholder={`Terminal ${i + 1}`} />
                  </React.Fragment>
                ))}
              </div>
              <div className="flex justify-end gap-2 mt-3.5">
                {dirty && <BtnGhost className="border border-border-soft" onClick={() => { setTerminals(saved); setDirty(false); }}>Cancel</BtnGhost>}
                <BtnPrimary disabled={!dirty} onClick={() => setNamesConfirm(true)}>Save changes</BtnPrimary>
              </div>
            </FlowSection>
          )}
        </div>
      </div>
      <ConfirmModal open={credConfirm} title={connected ? 'Update Clover credentials?' : 'Connect to Clover?'}
        sub={d.mid ? `Merchant ${d.mid}` : 'Clover Connect'}
        confirmLabel={connected ? 'Update credentials' : 'Connect'} cancelLabel="Keep editing"
        body={connected
          ? 'QPAY signs in with the new details and reloads the terminals registered to this merchant. Card payments pause briefly while that happens.'
          : 'QPAY signs in to Clover with these details and loads the terminals registered to this merchant.'}
        details={connected ? ['mid', 'user', 'pw'].filter(k => d[k] !== c[k]).map(k => ({
          label: k === 'mid' ? 'Merchant ID' : k === 'user' ? 'Clover username' : 'Clover password',
          from: k === 'pw' ? '•'.repeat(8) : (c[k] || '—'),
          to: k === 'pw' ? '•'.repeat(8) + ' (new)' : (d[k] || '—'),
        })) : null}
        onClose={() => setCredConfirm(false)} onConfirm={submit} />
      <ConfirmModal open={namesConfirm} title="Save terminal names?" sub={`${terminals.length} device${terminals.length === 1 ? '' : 's'}`}
        confirmLabel="Save changes" cancelLabel="Keep editing"
        body="These friendly names are what staff see when picking a terminal to take payment on. Unit IDs stay as Clover assigned them."
        details={terminals.filter(t => t.name !== ((saved.find(x => x.id === t.id) || {}).name)).map(t => ({ label: t.id, from: (saved.find(x => x.id === t.id) || {}).name, to: t.name }))}
        onClose={() => setNamesConfirm(false)}
        onConfirm={() => { setSaved(terminals); setDirty(false); setNamesConfirm(false); notify('Terminal names successfully updated!'); }} />
      <ConfirmModal open={confirm} title="Disconnect from Clover?" sub={c.mid ? `Merchant ${c.mid}` : 'Clover Connect'}
        confirmLabel="Disconnect" danger cancelLabel="Keep connected"
        body="Card processing stops on every terminal at this store, the saved credentials are cleared, and the device list is removed until you connect again. Your friendly names are not kept."
        onClose={() => setConfirm(false)}
        onConfirm={() => { setConnected(false); setConfirm(false); setC(CLOVER_BLANK); setD(CLOVER_BLANK); setTouched({}); setTerminals([]); setDirty(false); notify('Disconnected from Clover.', 'warn'); }} />
    </SettingsCard>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Unlock gate for advanced sections
// ═══════════════════════════════════════════════════════════════════════
// Padlock glyph (matches Unauthorized.html)
const PadlockGlyph = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /><path d="M12 15v2" /></svg>;

// Locked settings sit blurred behind a scrim; the prompt flows in normal
// position so the card height follows the form, not the decorative layer.
function UnlockGate({ onUnlock }) {
  const [pw, setPw] = useStateA('');
  return (
    <div className="relative bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden min-h-[340px]">
      <div className="absolute inset-0 px-6 py-6 select-none pointer-events-none" style={{ filter: 'blur(6px)', opacity: 0.45 }} aria-hidden="true">
        <div className="text-[15px] font-bold text-text-1">Session &amp; authorization</div>
        <div className="grid grid-cols-2 gap-2.5 mt-4">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="rounded-xl border border-border-soft bg-surface-2 h-[52px]" />)}</div>
      </div>
      <div className="relative grid place-items-center px-6 py-8" style={{ background: 'color-mix(in oklab, var(--surface) 76%, transparent)' }}>
        <form className="w-full max-w-[400px] text-center" onSubmit={e => { e.preventDefault(); if (pw) onUnlock(); }}>
          <span className="w-[72px] h-[72px] rounded-[22px] grid place-items-center text-qp-red mx-auto" style={{ background: 'color-mix(in srgb, var(--qp-red) 8%, var(--surface))' }}>
            <span className="w-8 h-8 inline-flex">{PadlockGlyph}</span>
          </span>
          <div className="text-[19px] font-extrabold tracking-tight-3 text-text-1 mt-4">Advanced settings locked</div>
          <span className="inline-flex items-center gap-2 mt-2.5 font-mono text-[10.5px] font-semibold tracking-[0.04em] text-text-3 bg-surface-2 border border-border-soft px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-qp-red" />PASSWORD REQUIRED
          </span>
          <div className="text-[12.5px] text-text-2 leading-relaxed mt-3 max-w-[340px] mx-auto">These settings affect every register at this store.</div>
          <div className="mt-4 text-left"><PwInput value={pw} onChange={e => setPw(e.target.value)} placeholder="Enter your password" /></div>
          <BtnPrimary type="submit" className="mt-3 w-full !h-12" disabled={!pw}>Unlock advanced settings</BtnPrimary>
        </form>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Nav + router
// ═══════════════════════════════════════════════════════════════════════
const UP_NAV = [
  { group: 'Basic settings', items: [
    { id: 'stores', label: 'My Stores', icon: Icon.store },
    { id: 'profile', label: 'User Profile', icon: UPI.userCircle },
    { id: 'password', label: 'Change Password', icon: UPI.key },
  ]},
  { group: 'Advanced settings', advanced: true, items: [
    { id: 'security', label: 'Security Settings', icon: Icon.shield },
    { id: 'receipts', label: 'Customized Receipts', icon: Icon.receipt },
    { id: 'clover', label: 'Clover Connect', icon: UPI.terminal },
  ]},
  { group: 'Shortcuts', items: [
    { id: 'users', label: 'Manage Users', icon: Icon.users, external: true },
    { id: 'devices', label: 'Manage Devices', icon: UPI.device, external: true },
    { id: 'hours', label: 'Store Hours', icon: UPI.clock, external: true },
  ]},
];

function UserPreference() {
  const [active, setActive] = useStateA('profile');
  const [unlocked, setUnlocked] = useStateA(false);
  const [toast, setToast] = useStateA(null);
  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__upToast); window.__upToast = setTimeout(() => setToast(null), 2600); };

  const isAdvanced = ['security', 'receipts', 'clover'].includes(active);
  const showGate = isAdvanced && !unlocked;

  const body = () => {
    if (showGate) return <UnlockGate onUnlock={() => { setUnlocked(true); notify('Advanced settings unlocked.'); }} />;
    switch (active) {
      case 'stores': return <StoresSection />;
      case 'profile': return <ProfileSection notify={notify} />;
      case 'password': return <PasswordSection notify={notify} />;
      case 'security': return <SecuritySection notify={notify} />;
      case 'receipts': return <ReceiptsSection notify={notify} />;
      case 'clover': return <CloverSection notify={notify} />;
      default: return null;
    }
  };

  return (
    <div className="max-w-[1120px] mx-auto">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight-3 text-text-1 m-0">Settings</h1>
          <p className="text-[13px] text-text-2 mt-1.5 mb-0">Manage your account, security, receipts, and payment terminals.</p>
        </div>
        {unlocked && (
          <button onClick={() => setUnlocked(false)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-qp-sage bg-qp-sage/10 hover:bg-qp-sage/16 px-3 py-1.5 rounded-full transition-colors">
            <span className="w-3.5 h-3.5 inline-flex">{Icon.unlock}</span>Advanced unlocked · Lock
          </button>
        )}
      </div>

      <div className="grid grid-cols-[240px_1fr] gap-6 items-start">
        <nav className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm p-2.5 sticky top-0">
          {UP_NAV.map((sec) => (
            <div key={sec.group} className="mb-1 last:mb-0">
              <div className="flex items-center gap-1.5 px-3 pt-3 pb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{sec.group}</span>
                {sec.advanced && !unlocked && <span className="w-3 h-3 inline-flex text-text-3">{UPI.lock}</span>}
                {sec.advanced && unlocked && <span className="w-3 h-3 inline-flex text-qp-sage">{Icon.unlock}</span>}
              </div>
              {sec.items.map((it) => {
                const on = active === it.id;
                const locked = sec.advanced && !unlocked;
                return (
                  <button key={it.id}
                    onClick={() => it.external ? notify('Opens in a new tab (external).', 'warn') : setActive(it.id)}
                    className={'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors mb-0.5 ' +
                      (on ? 'bg-[rgba(185,35,29,0.08)] text-qp-red' : 'text-text-2 hover:bg-surface-2 hover:text-text-1')}>
                    <span className={'w-[18px] h-[18px] inline-flex flex-shrink-0 ' + (on ? 'text-qp-red' : 'text-text-3')}>{it.icon}</span>
                    <span className="text-[13px] font-semibold flex-1 truncate">{it.label}</span>
                    {it.external && <span className="w-3.5 h-3.5 inline-flex text-text-3">{UPI.external}</span>}
                    {locked && !it.external && <span className="w-3.5 h-3.5 inline-flex text-text-3">{UPI.lock}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="min-w-0">{body()}</div>
      </div>

      <Toast msg={toast?.msg} tone={toast?.tone} />
    </div>
  );
}

Object.assign(window, { SecuritySection, ReceiptsSection, CloverSection, UnlockGate, UserPreference, UP_NAV, ChoiceList });
