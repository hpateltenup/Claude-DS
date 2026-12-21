// Verizon Account Lookup — "Lines on this account" options. Design-system parts only;
// picking a line updates the footer actions, same as the live screen.
const RL_LINES = [
  { phone: '1234567890', dev: 'Smartphone', model: 'iPhone 14', net: '5GE', imei: '355234108847592', sim: '89148000009712669961', planId: '28359', plan: '$35-0MB-2020-VOICE-PLAN', type: 'IN', price: 35, autoPay: true },
  { phone: '1234567891', dev: 'Smartphone', model: 'Galaxy S24', net: '4G LTE', imei: '355234108847593', sim: '89148000009712669962', planId: '30214', plan: '$20-1GB-2021-DATA-ADDON', type: 'IN', price: 20, autoPay: true },
  { phone: '1234567892', dev: 'Basic phone', model: 'Alcatel GO FLIP 3', net: '3G', imei: '355234108847594', sim: '89148000009712669963', planId: '31889', plan: '$10-INTL-2022-TEXT-PLAN', type: 'OUT', price: 10, autoPay: false },
  { phone: '1234567893', dev: 'Data-only', model: 'Inseego MiFi X Pro', net: '5GE', imei: '355234108847595', sim: '89148000009712669964', planId: '27650', plan: '$5-VOICEMAIL-2019-ADDON', type: 'IN', price: 5, autoPay: true },
  { phone: '1234567894', dev: 'Smartphone', model: 'iPhone 15 Pro', net: '4G LTE', imei: '355234108847596', sim: '89148000009712669965', planId: '29901', plan: '$55-UNL-2023-PREMIUM-PLAN', type: 'IN', price: 55, autoPay: false },
];
const RL_MANY = [...RL_LINES,
  { phone: '1234567895', dev: 'Smartphone', model: 'Pixel 8', net: '5GE', imei: '355234108847597', sim: '89148000009712669966', planId: '28360', plan: '$40-15GB-2023-DATA-PLAN', type: 'IN', price: 40, autoPay: true },
  { phone: '1234567896', dev: 'Tablet', model: 'iPad 10th gen', net: '4G LTE', imei: '355234108847598', sim: '89148000009712669967', planId: '30215', plan: '$20-5GB-2022-TABLET-PLAN', type: 'IN', price: 20, autoPay: false },
  { phone: '1234567897', dev: 'Smartwatch', model: 'Apple Watch S9', net: '4G LTE', imei: '355234108847599', sim: '89148000009712669968', planId: '31890', plan: '$10-WATCH-2023-CONNECT-PLAN', type: 'IN', price: 10, autoPay: true },
];
const RL_FOLD = 4;
const rlLbl = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3';
const rlDS = () => window.QpayDesignSystem_d083ea || {};
const rlPlanName = (p) => p.split('-').slice(1, -1).join(' ').replace(/^0MB /, '') || p;

function RLNet({ net }) {
  const { VBadge } = rlDS();
  return <VBadge variant="tag" severity="secondary" value={net} />;
}
function RLChip({ n, on }) {
  return (
    <span className={'inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ' + (on ? 'bg-qp-red/10 text-qp-red' : 'bg-border-soft text-text-2')}>
      <span className={'w-1.5 h-1.5 rounded-full ' + (on ? 'bg-qp-red' : 'bg-text-3')} />Line {n}
    </span>
  );
}
function RLRow({ label, children, mono }) {
  return (
    <div className="py-2 border-b border-border-soft last:border-0">
      <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-text-3 mb-0.5">{label}</div>
      <div className={'text-[13px] font-semibold text-text-1 ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</div>
    </div>
  );
}
function RLPanel({ icon, title, children }) {
  return (
    <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
      <div className="flex items-center gap-2 mb-2.5"><span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{icon}</span><span className="text-[12px] font-bold tracking-tight-2 text-text-1">{title}</span></div>
      {children}
    </div>
  );
}
function RLDetails({ l }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <RLPanel icon={Icon.phone} title="Device Info">
        <RLRow label="Device ID/IMEI" mono>{l.imei}</RLRow>
        <RLRow label="Model name">{l.model}</RLRow>
        <RLRow label="Sim Number" mono>{l.sim}</RLRow>
      </RLPanel>
      <RLPanel icon={Icon.plan} title="Plan">
        <RLRow label="Plan ID" mono>{l.planId} · {l.type}</RLRow>
        <RLRow label="Plan description">{l.plan}</RLRow>
        <RLRow label="Auto Pay Status"><span className={l.autoPay ? 'text-qp-sage' : 'text-text-2'}>{l.autoPay ? 'Enabled' : 'Disabled'}</span></RLRow>
      </RLPanel>
    </div>
  );
}
function RLViewLink() {
  return <span role="link" tabIndex={0} onClick={e => { e.preventDefault(); e.stopPropagation(); }} className="text-[10.5px] font-bold text-qp-red hover:underline cursor-pointer mt-1 inline-block" title="Opens the existing line drawer">View details</span>;
}

// Account header + footer shared by every option (unchanged from the live screen).
function RLShell({ idx, children, lines = RL_LINES }) {
  const l = lines[idx];
  return (
    <div className="w-full h-full flex flex-col" style={{ background: 'var(--bg)', padding: '20px 24px 18px' }}>
      <div className="flex items-start gap-3 mb-4 flex-shrink-0">
        <button className="w-9 h-9 grid place-items-center rounded-lg bg-surface border border-border-soft text-text-2 flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.back}</span></button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] font-bold tracking-tight-3 text-text-1 leading-tight m-0">Account Lookup</h2>
          <div className="text-[12px] text-text-2 mt-1">Find a customer, line, or transaction</div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <CarrierLogo id="verizon" size={22} bare />
          <StepIndicator step={3} steps={[{ n: 1, label: 'PHONE' }, { n: 2, label: 'VERIFY' }, { n: 3, label: 'ACCOUNT' }]} />
        </div>
      </div>
      <div className="flex-1 min-h-0 bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden flex flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto scroll-thin p-6">
      <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold"><span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>Identity verified<span className="text-text-3 font-medium">· Verified via secure link</span></div>
      <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
        <div className="flex items-center gap-5">
          <div className="pr-5 border-r border-qp-sage/20"><div className={rlLbl + ' mb-1'}>Account owner</div><div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap">Elena Ruiz</div></div>
          <div className="pr-5 border-r border-qp-sage/20"><div className={rlLbl + ' mb-1'}>Status</div><div className="text-[13px] font-semibold text-qp-sage whitespace-nowrap">● Active</div></div>
          <div className="min-w-0"><div className="text-[13px] text-text-2 truncate">Account No.: <span className="font-semibold text-text-1">A36180244977</span></div><div className="text-[13px] text-text-2 mt-1 truncate">Email: <span className="font-semibold text-text-1">james.hope@verizon.com</span></div></div>
        </div>
      </div>
      <div className="mt-5">{children}</div>
      </div>
      <div className="px-6 py-4 border-t border-border-soft flex items-center gap-2.5 flex-shrink-0">
        <div className="flex-1" />
        <button disabled className="h-11 px-5 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-3 opacity-60 cursor-not-allowed flex items-center gap-2 whitespace-nowrap"><span className="w-4 h-4 inline-flex">{Icon.plan}</span>Change Plan · {formatPhone(l.phone)}</button>
        <button disabled className="h-11 px-6 rounded-xl bg-qp-red/40 text-white text-[13px] font-bold cursor-not-allowed flex items-center gap-2 whitespace-nowrap"><span className="w-4 h-4 inline-flex">{Icon.refill}</span>Refill · {formatPhone(l.phone)}</button>
      </div>
      </div>
    </div>
  );
}

// A — Cricket "Lines Information" (Add Line review): same collapsible line cards, plus select.
function LinesA() {
  const [idx, setIdx] = React.useState(0);
  const [open, setOpen] = React.useState(() => new Set([0]));
  const toggle = (i) => setOpen(s => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return (
    <RLShell idx={idx}>
      <div className={rlLbl + ' mb-2'}>Lines on this account ({RL_LINES.length})</div>
      <div className="space-y-2.5">
        {RL_LINES.map((l, i) => {
          const isOpen = open.has(i), on = i === idx;
          return (
            <div key={l.phone} className={'border rounded-xl overflow-hidden transition-colors ' + (on ? 'bg-highlight border-qp-red' : 'bg-surface border-border-soft')}>
              <div onClick={() => { setIdx(i); toggle(i); }} className="flex items-center gap-3 p-4 cursor-pointer">
                <RLChip n={i + 1} on={on} />
                <span className="text-[14px] font-bold text-text-1 font-mono tabular-nums whitespace-nowrap">{formatPhone(l.phone)}</span>
                <div className="flex-1" />
                <span className="text-[13px] font-bold text-text-1 font-mono tabular-nums whitespace-nowrap">${l.price.toFixed(2)}<span className="text-[11px] font-normal text-text-3">/mo</span></span>
                <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0 transition-transform" style={{ transform: isOpen ? 'none' : 'rotate(-90deg)' }}>{Icon.chevronDown}</span>
              </div>
              {isOpen && (
                <div className="px-4 pb-4 space-y-2">
                  <div className="text-[15px] font-semibold text-text-1">{l.plan}</div>
                  <div className="text-[11px] text-text-2 font-mono">SIM {l.sim.slice(-4).padStart(l.sim.length, '•')} · IMEI {l.imei}</div>
                  <div className="pt-2 mt-1 border-t border-dashed border-border-soft space-y-1">
                    <div className="flex justify-between text-[12px] text-text-2"><span>{l.model} · {l.net}</span><span>{l.dev}</span></div>
                    <div className="flex justify-between text-[12px] text-text-2"><span>Auto Pay</span><span className={l.autoPay ? 'text-qp-sage font-semibold' : ''}>{l.autoPay ? 'Enabled' : 'Disabled'}</span></div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </RLShell>
  );
}

// B — Seg line switcher (the segmented tabs used across flows) + the account panels
// from Cricket / AT&T account review (icon title + label/value rows).
function LinesB() {
  const [idx, setIdx] = React.useState(0);
  const l = RL_LINES[idx];
  return (
    <RLShell idx={idx}>
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <div className={rlLbl}>Lines on this account ({RL_LINES.length})</div>
      </div>
      <Seg fullWidth value={idx} onChange={setIdx} options={RL_LINES.map((x, i) => ({ value: i, label: `Line ${i + 1} · ${x.phone.slice(-4)}` }))} />
      <div key={idx} className="mt-3 anim-in grid grid-cols-2 gap-3">
        <RLPanel icon={Icon.phone} title="Line & device">
          <RLRow label="Phone number" mono>{formatPhone(l.phone)}</RLRow>
          <RLRow label="Device">{l.model} · {l.net}</RLRow>
          <RLRow label="Sim Number" mono>{l.sim}</RLRow>
        </RLPanel>
        <RLPanel icon={Icon.plan} title="Plan information">
          <RLRow label="Plan price" mono>${l.price.toFixed(2)}/mo</RLRow>
          <RLRow label="Plan description">{l.plan}</RLRow>
          <RLRow label="Auto Pay Status"><span className={l.autoPay ? 'text-qp-sage' : 'text-text-2'}>{l.autoPay ? 'Enabled' : 'Disabled'}</span></RLRow>
        </RLPanel>
      </div>
    </RLShell>
  );
}

// C — "Matched line" card (AT&T / Cricket lookup) for the selected line, with the line
// picked from the standard select dropdown.
function LinesC() {
  const [idx, setIdx] = React.useState(0);
  const l = RL_LINES[idx];
  const col = (label, v, mono) => <div className="pr-5 border-r border-qp-sage/20 last:border-0 last:pr-0 min-w-0"><div className={rlLbl + ' mb-1 whitespace-nowrap'}>{label}</div><div className={'text-[13px] font-semibold text-text-1 whitespace-nowrap ' + (mono ? 'font-mono tabular-nums' : '')}>{v}</div></div>;
  return (
    <RLShell idx={idx}>
      <div className="flex items-end justify-between gap-4 mb-2.5">
        <div className={rlLbl + ' whitespace-nowrap'}>Lines on this account ({RL_LINES.length})</div>
        <div className="relative w-[260px] flex-shrink-0">
          <select value={idx} onChange={e => setIdx(+e.target.value)} className="w-full h-[46px] pl-3 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all">
            {RL_LINES.map((x, i) => <option key={x.phone} value={i}>Line {i + 1} · {formatPhone(x.phone)}</option>)}
          </select>
          <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
      </div>
      <div key={idx} className="rounded-xl border p-5 anim-in" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
        <div className="flex items-center gap-5">
          <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
            <div className={rlLbl + ' mb-1'}>Line {idx + 1}</div>
            <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{formatPhone(l.phone)}</div>
          </div>
          {col('Plan price', `$${l.price.toFixed(2)}/mo`, true)}
          {col('Device', l.model)}
          {col('Auto Pay', l.autoPay ? 'Enabled' : 'Disabled')}
        </div>
        <div className="mt-3 pt-3 border-t border-qp-sage/20 text-[12px] text-text-2">{l.plan} · <span className="font-mono">SIM {l.sim}</span></div>
      </div>
    </RLShell>
  );
}

// D — Cricket add-on list concept: one bordered list, radio + line title + one-line
// description + red "View details" link, network badge and price on the right.
function LinesD() {
  const { VRadioButton } = rlDS();
  const [idx, setIdx] = React.useState(0);
  return (
    <RLShell idx={idx}>
      <div className={rlLbl + ' mb-2.5'}>Lines on this account ({RL_LINES.length})</div>
      <div role="radiogroup" className="bg-surface border border-border-soft rounded-lg divide-y divide-border-soft overflow-hidden">
        {RL_LINES.map((l, i) => {
          const on = i === idx;
          return (
            <div key={l.phone} onClick={() => setIdx(i)} className={'grid items-center gap-3 px-3.5 py-3 cursor-pointer transition-colors ' + (on ? 'bg-highlight' : 'hover:bg-surface-2')} style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto 88px' }}>
              <VRadioButton size="small" checked={on} onChange={() => setIdx(i)} />
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-text-1">Line {i + 1} — <span className="font-mono tabular-nums whitespace-nowrap">{formatPhone(l.phone)}</span></div>
                <div className="text-[11px] text-text-2 mt-0.5 leading-snug truncate">{l.model} · {l.plan}</div>
                <RLViewLink />
              </div>
              <RLNet net={l.net} />
              <div className="text-right text-[13px] font-bold text-text-1 font-mono tabular-nums">${l.price.toFixed(2)}<span className="text-[11px] font-normal text-text-3">/mo</span></div>
            </div>
          );
        })}
      </div>
    </RLShell>
  );
}

// E — many lines (8): option D list, folded to ${RL_FOLD} rows + "Show N more lines",
// with the standard search field to find a line by number. Selected line always stays visible.
function LinesManyList() {
  const { VRadioButton } = rlDS();
  const [idx, setIdx] = React.useState(0);
  const [all, setAll] = React.useState(false);
  const [q, setQ] = React.useState('');
  const digits = q.replace(/\D/g, '');
  const match = RL_MANY.map((l, i) => ({ l, i })).filter(({ l }) => !digits || l.phone.includes(digits));
  const shown = digits || all ? match : match.filter(({ i }) => i < RL_FOLD || i === idx);
  const hidden = match.length - shown.length;
  return (
    <RLShell idx={idx} lines={RL_MANY}>
      <div className="flex items-center justify-between gap-4 mb-2.5">
        <div className={rlLbl + ' whitespace-nowrap'}>Lines on this account ({RL_MANY.length})</div>
        <div className="relative w-[240px] flex-shrink-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
          <input value={q} onChange={e => setQ(e.target.value)} inputMode="numeric" placeholder="Search by phone number"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-soft bg-surface text-[13px] text-text-1 placeholder:text-text-3 focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] outline-none transition-all" />
        </div>
      </div>
      {match.length === 0 ? (
        <div className="text-center py-6 text-[12px] text-text-2 bg-surface border border-border-soft rounded-lg">No lines match this number.</div>
      ) : (
        <div role="radiogroup" className="bg-surface border border-border-soft rounded-lg divide-y divide-border-soft overflow-hidden">
          {shown.map(({ l, i }) => {
            const on = i === idx;
            return (
              <div key={l.phone} onClick={() => setIdx(i)} className={'grid items-center gap-3 px-3.5 py-3 cursor-pointer transition-colors ' + (on ? 'bg-highlight' : 'hover:bg-surface-2')} style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto 88px' }}>
                <VRadioButton size="small" checked={on} onChange={() => setIdx(i)} />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-text-1">Line {i + 1} — <span className="font-mono tabular-nums whitespace-nowrap">{formatPhone(l.phone)}</span></div>
                  <div className="text-[11px] text-text-2 mt-0.5 leading-snug truncate">{l.model} · {l.plan}</div>
                  <RLViewLink />
                </div>
                <RLNet net={l.net} />
                <div className="text-right text-[13px] font-bold text-text-1 font-mono tabular-nums">${l.price.toFixed(2)}<span className="text-[11px] font-normal text-text-3">/mo</span></div>
              </div>
            );
          })}
          {!digits && (hidden > 0 || all) && (
            <button type="button" onClick={() => setAll(a => !a)} className="w-full px-3.5 py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-semibold text-qp-red hover:bg-surface-2 transition-colors">
              {all ? 'Show fewer lines' : `Show ${hidden} more line${hidden === 1 ? '' : 's'}`}
              <span className="w-3.5 h-3.5 inline-flex transition-transform" style={{ transform: all ? 'rotate(180deg)' : 'none' }}>{Icon.chevronDown}</span>
            </button>
          )}
        </div>
      )}
    </RLShell>
  );
}

// F — many lines (8) in the live tile grid: 2 rows of 3 tiles, then "Show N more lines".
function LinesManyTiles() {
  const [idx, setIdx] = React.useState(0);
  const [all, setAll] = React.useState(false);
  const FOLD = 6;
  const shown = all ? RL_MANY.map((l, i) => ({ l, i })) : RL_MANY.map((l, i) => ({ l, i })).filter(({ i }) => i < FOLD || i === idx);
  const hidden = RL_MANY.length - shown.length;
  return (
    <RLShell idx={idx} lines={RL_MANY}>
      <div className={rlLbl + ' mb-2.5'}>Lines on this account ({RL_MANY.length})</div>
      <div role="radiogroup" className="grid grid-cols-3 gap-3">
        {shown.map(({ l, i }) => {
          const on = i === idx;
          return (
            <button key={l.phone} type="button" role="radio" aria-checked={on} onClick={() => setIdx(i)}
              className={'text-left p-4 rounded-xl border flex flex-col gap-1.5 transition-all ' + (on ? 'bg-highlight border-qp-red shadow-qp-sm' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5')}>
              <div className="flex items-center justify-between gap-2"><RLChip n={i + 1} on={on} /><RLNet net={l.net} /></div>
              <div className="text-[16px] font-bold text-text-1 font-mono tabular-nums mt-1">{formatPhone(l.phone)}</div>
              <div className="text-[11.5px] text-text-2 truncate">{l.model} · {rlPlanName(l.plan)}</div>
              <div className="flex items-end justify-between mt-1">
                <div className="text-[17px] font-bold text-text-1 font-mono tabular-nums">${l.price.toFixed(2)}<span className="text-[11px] font-normal text-text-3"> /mo</span></div>
                <RLViewLink />
              </div>
            </button>
          );
        })}
      </div>
      {(hidden > 0 || all) && (
        <button type="button" onClick={() => setAll(a => !a)} className="mt-3 w-full h-10 rounded-xl border border-dashed border-border-strong flex items-center justify-center gap-1.5 text-[12px] font-semibold text-qp-red hover:bg-surface-2 transition-colors">
          {all ? 'Show fewer lines' : `Show ${hidden} more line${hidden === 1 ? '' : 's'}`}
          <span className="w-3.5 h-3.5 inline-flex transition-transform" style={{ transform: all ? 'rotate(180deg)' : 'none' }}>{Icon.chevronDown}</span>
        </button>
      )}
    </RLShell>
  );
}

Object.assign(window, { LinesA, LinesB, LinesC, LinesD, LinesManyList, LinesManyTiles });
