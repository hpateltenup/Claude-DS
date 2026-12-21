// QPAY plan-card layout exploration — 5 variations side-by-side via DesignCanvas

// Realistic AT&T prepaid plan catalog with full attributes
const PLANS = [
  { id: 'at25',  name: 'Unlimited Starter',  price: 25, days: 30,  talk: 'Unlimited', text: 'Unlimited', data: '16 GB',     hotspot: null,    intl: 'MX & CA',                              g5: '5G'   },
  { id: 'at35',  name: 'Unlimited',          price: 35, days: 30,  talk: 'Unlimited', text: 'Unlimited', data: '20 GB',     hotspot: '5 GB',  intl: 'MX & CA',                              g5: '5G'   },
  { id: 'at40',  name: 'Unlimited Plus',     price: 40, days: 30,  talk: 'Unlimited', text: 'Unlimited', data: '25 GB',     hotspot: '10 GB', intl: 'MX & CA + text to 100 countries',      g5: '5G',   popular: true },
  { id: 'at55',  name: 'Unlimited Max',      price: 55, days: 30,  talk: 'Unlimited', text: 'Unlimited', data: '50 GB',     hotspot: '20 GB', intl: 'MX & CA + 100 min to 100 countries',   g5: '5G'   },
  { id: 'at65',  name: 'Unlimited Premium',  price: 65, days: 30,  talk: 'Unlimited', text: 'Unlimited', data: 'Unlimited', hotspot: '30 GB', intl: 'Unlimited text to 200+ countries',     g5: '5G+'  },
  { id: 'at75',  name: 'Unlimited Premium+', price: 75, days: 30,  talk: 'Unlimited', text: 'Unlimited', data: 'Unlimited', hotspot: '35 GB', intl: 'Unlimited text to 230 + 200 min to 80', g5: '5G+', bestValue: true },
  { id: 'at300', name: 'Multi-Month',        price: 300,days: 365, talk: 'Unlimited', text: 'Unlimited', data: '16 GB/mo',  hotspot: null,    intl: 'MX & CA',                              g5: '5G'   },
  { id: 'at100', name: 'Annual',             price: 100,days: 365, talk: 'Unlimited', text: 'Unlimited', data: '8 GB/yr',   hotspot: null,    intl: '—',                                    g5: '4G LTE' },
];

// ─── Icons ────────────────────────────────────────────────────────────
const I = {
  data:    <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M4 17 L9 12 L13 16 L20 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M14 8 H20 V14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  hotspot: <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><circle cx="12" cy="14" r="2" fill="currentColor"/><path d="M8 11 a5.5 5.5 0 0 1 8 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none"/><path d="M5 8 a10 10 0 0 1 14 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none"/></svg>,
  phone:   <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M5 4 h4 l2 5 -2.5 1.5 a11 11 0 0 0 5 5 L15 13 l5 2 v4 a2 2 0 0 1 -2 2 A16 16 0 0 1 3 6 a2 2 0 0 1 2 -2 z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none"/></svg>,
  msg:     <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M4 6 a2 2 0 0 1 2 -2 h12 a2 2 0 0 1 2 2 v10 a2 2 0 0 1 -2 2 H10 l-4 3 v-3 H6 a2 2 0 0 1 -2 -2 z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none"/></svg>,
  globe:   <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" fill="none"/><ellipse cx="12" cy="12" rx="4" ry="9" stroke="currentColor" strokeWidth="1.6" fill="none"/><path d="M3 12 H21" stroke="currentColor" strokeWidth="1.6"/></svg>,
  bolt:    <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M13 3 L5 14 H11 L10 21 L18 10 H12 L13 3 Z" fill="currentColor"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M5 12 L10 17 L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  dot:     <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>,
  chevron: <svg viewBox="0 0 24 24" fill="none" className="w-full h-full"><path d="M9 6 L15 12 L9 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
};

// ─── Shared bits ──────────────────────────────────────────────────────
const Badge = ({ tone, children }) => {
  const tones = {
    red:    'text-qp-red bg-qp-red/10 border-qp-red/25',
    yellow: 'text-[#8A6A00] bg-qp-yellow/15 border-qp-yellow/40',
    sage:   'text-qp-sage bg-qp-sage/10 border-qp-sage/25',
  };
  return <span className={`text-[9px] font-bold uppercase tracking-[0.06em] border rounded-full px-1.5 py-0.5 leading-none whitespace-nowrap ${tones[tone] || tones.red}`}>{children}</span>;
};

const Frame = ({ children, title, sub }) => (
  <div className="w-full h-full bg-bg p-7 overflow-y-auto scroll-thin" style={{ fontFamily: "'Geist', system-ui, sans-serif" }}>
    <div className="mb-5">
      <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{title}</h3>
      <div className="text-[12px] text-text-2 mt-1">{sub}</div>
    </div>
    {children}
  </div>
);

// ─── Variation A — Horizontal rows (recommended) ─────────────────────
function VariationA() {
  const [selected, setSelected] = React.useState('at40');
  const Feature = ({ icon, label, value, muted }) => (
    <div className={`flex items-center gap-2 min-w-0 ${muted ? 'opacity-50' : ''}`}>
      <span className="w-4 h-4 text-text-3 flex-shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3 leading-none">{label}</div>
        <div className="text-[12px] font-semibold text-text-1 truncate mt-0.5">{value}</div>
      </div>
    </div>
  );
  return (
    <Frame title="Select AT&T Prepaid Plan" sub="First month billed at activation. Click any plan to select.">
      <div className="flex flex-col gap-2.5">
        {PLANS.map(p => {
          const isSel = selected === p.id;
          return (
            <button key={p.id}
              onClick={() => setSelected(p.id)}
              className={'group relative w-full rounded-2xl border bg-surface text-left transition-all overflow-hidden ' +
                (isSel ? 'border-qp-red shadow-qp-md ring-1 ring-qp-red/40' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
              <div className="flex items-stretch">
                {/* Price column */}
                <div className={'w-[120px] flex-shrink-0 flex flex-col items-center justify-center py-4 px-3 border-r ' + (isSel ? 'border-qp-red/30 bg-highlight' : 'border-border-soft bg-surface-2')}>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-[11px] font-bold text-text-2">$</span>
                    <span className="text-[28px] font-extrabold tracking-tight-3 text-text-1 leading-none">{p.price}</span>
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3 mt-1">/{p.days === 365 ? 'year' : 'month'}</div>
                </div>
                {/* Name + features */}
                <div className="flex-1 px-4 py-3 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[14px] font-bold tracking-tight-2 text-text-1">{p.name}</span>
                    {p.popular && <Badge tone="red">Popular</Badge>}
                    {p.bestValue && <Badge tone="yellow">Best value</Badge>}
                    <span className="text-[10px] text-text-3 font-mono">{p.g5} · {p.days}d</span>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    <Feature icon={I.data}    label="DATA"    value={p.data} />
                    <Feature icon={I.hotspot} label="HOTSPOT" value={p.hotspot || 'Not incl.'} muted={!p.hotspot} />
                    <Feature icon={I.phone}   label="TALK"    value={p.talk} />
                    <Feature icon={I.globe}   label="INT'L"   value={p.intl} />
                  </div>
                </div>
                {/* CTA */}
                <div className="flex items-center pr-4 pl-2 flex-shrink-0">
                  <div className={'w-10 h-10 rounded-full grid place-items-center transition-all ' +
                    (isSel ? 'bg-qp-red text-white' : 'bg-surface-2 text-text-3 group-hover:bg-text-1 group-hover:text-white')}>
                    <span className="w-4 h-4 inline-flex">{isSel ? I.check : I.chevron}</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </Frame>
  );
}

// ─── Variation B — Rich 2-up cards (like screenshot) ──────────────────
function VariationB() {
  const [selected, setSelected] = React.useState('at40');
  return (
    <Frame title="Select AT&T Prepaid Plan" sub="Full plan details on each card.">
      <div className="grid grid-cols-2 gap-3">
        {PLANS.map(p => {
          const isSel = selected === p.id;
          return (
            <div key={p.id} className={'relative bg-surface border rounded-2xl overflow-hidden transition-all ' +
              (isSel ? 'border-qp-red shadow-qp-md' : 'border-border-soft')}>
              <button onClick={() => setSelected(p.id)} className={'block w-full text-center py-2 text-[12px] font-bold uppercase tracking-[0.08em] transition-all ' +
                (isSel ? 'bg-qp-red text-white' : 'bg-surface-2 text-qp-red hover:bg-qp-red/10')}>
                {isSel ? '✓ Selected' : 'Select This Plan'}
              </button>
              <div className="p-4">
                <div className="grid grid-cols-2 gap-3 pb-3 border-b border-border-soft">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Plan</div>
                    <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 leading-tight mt-1">${p.price}/{p.days === 365 ? 'yr' : 'mo'}</div>
                    <div className="text-[11px] text-text-2 mt-0.5">{p.name}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Data</div>
                    <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 leading-tight mt-1 uppercase">{p.data}</div>
                    <div className="text-[11px] text-text-2 mt-0.5">{p.g5} network</div>
                  </div>
                </div>
                <div className="py-3 space-y-1.5">
                  <Bullet>{p.data} high-speed data · {p.talk.toLowerCase()} talk &amp; text</Bullet>
                  <Bullet muted={!p.hotspot}>{p.hotspot ? `${p.hotspot} of mobile hotspot` : 'Hotspot not included'}</Bullet>
                  <Bullet muted={p.intl === '—'}>{p.intl === '—' ? 'No international' : p.intl}</Bullet>
                </div>
                <div className="pt-2 border-t border-border-soft">
                  <button className="text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red hover:underline flex items-center gap-1.5">
                    <span className="w-3 h-3 inline-flex">{I.chevron}</span>
                    Full plan details
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 mt-1 border-t border-border-soft">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Talk</div>
                    <div className="text-[14px] font-bold text-text-1 uppercase mt-0.5">{p.talk}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Text</div>
                    <div className="text-[14px] font-bold text-text-1 uppercase mt-0.5">{p.text}</div>
                  </div>
                </div>
              </div>
              {(p.popular || p.bestValue) && (
                <div className="absolute top-12 right-3">
                  {p.popular && <Badge tone="red">Popular</Badge>}
                  {p.bestValue && <Badge tone="yellow">Best value</Badge>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Frame>
  );
}
const Bullet = ({ children, muted }) => (
  <div className={'flex items-start gap-2 text-[12px] ' + (muted ? 'text-text-3' : 'text-text-1')}>
    <span className={'w-3.5 h-3.5 inline-flex flex-shrink-0 mt-0.5 ' + (muted ? 'text-text-3' : 'text-qp-sage')}>{I.check}</span>
    <span className="leading-snug">{children}</span>
  </div>
);

// ─── Variation C — Compare table ──────────────────────────────────────
function VariationC() {
  const [selected, setSelected] = React.useState('at40');
  const Cell = ({ children, muted, mono, big }) => (
    <td className={'px-3 py-3 text-center border-b border-border-soft ' +
      (muted ? 'text-text-3 ' : 'text-text-1 ') +
      (mono ? 'font-mono ' : '') +
      (big ? 'text-[14px] font-bold ' : 'text-[12px] ')}>{children}</td>
  );
  return (
    <Frame title="Select AT&T Prepaid Plan" sub="Direct comparison — features as rows, plans as columns.">
      <div className="bg-surface border border-border-soft rounded-2xl overflow-hidden">
        <table className="w-full text-left" style={{ tableLayout: 'fixed' }}>
          <thead>
            <tr className="bg-surface-2">
              <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 border-b border-border-soft">Plan</th>
              {PLANS.slice(0, 6).map(p => (
                <th key={p.id} className={'px-2 py-3 text-center border-b transition-all ' + (selected === p.id ? 'bg-highlight border-qp-red' : 'border-border-soft')}>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-bold text-text-1">{p.name}</span>
                    {p.popular && <Badge tone="red">Popular</Badge>}
                    {p.bestValue && <Badge tone="yellow">Best</Badge>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 border-b border-border-soft bg-surface-2">Price</td>
              {PLANS.slice(0,6).map(p => (
                <Cell key={p.id} big mono>${p.price}/{p.days === 365 ? 'yr' : 'mo'}</Cell>
              ))}
            </tr>
            <tr>
              <td className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 border-b border-border-soft bg-surface-2">Data</td>
              {PLANS.slice(0,6).map(p => <Cell key={p.id} big>{p.data}</Cell>)}
            </tr>
            <tr>
              <td className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 border-b border-border-soft bg-surface-2">5G</td>
              {PLANS.slice(0,6).map(p => <Cell key={p.id} mono>{p.g5}</Cell>)}
            </tr>
            <tr>
              <td className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 border-b border-border-soft bg-surface-2">Hotspot</td>
              {PLANS.slice(0,6).map(p => <Cell key={p.id} muted={!p.hotspot}>{p.hotspot || '—'}</Cell>)}
            </tr>
            <tr>
              <td className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 border-b border-border-soft bg-surface-2">Talk &amp; text</td>
              {PLANS.slice(0,6).map(p => <Cell key={p.id}>Unlimited</Cell>)}
            </tr>
            <tr>
              <td className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-text-3 border-b border-border-soft bg-surface-2">International</td>
              {PLANS.slice(0,6).map(p => <Cell key={p.id} muted={p.intl === '—'}>{p.intl === '—' ? '—' : p.intl.length > 22 ? p.intl.slice(0,22) + '…' : p.intl}</Cell>)}
            </tr>
            <tr>
              <td className="px-3 py-3 bg-surface-2"></td>
              {PLANS.slice(0,6).map(p => (
                <td key={p.id} className="px-2 py-3 text-center">
                  <button onClick={() => setSelected(p.id)}
                    className={'w-full py-1.5 text-[11px] font-bold rounded-lg transition-all ' +
                      (selected === p.id ? 'bg-qp-red text-white' : 'bg-surface-2 text-qp-red border border-qp-red/30 hover:bg-qp-red/10')}>
                    {selected === p.id ? '✓ Selected' : 'Select'}
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-3 text-[11px] text-text-3 text-center">Showing 6 of {PLANS.length} plans · <span className="text-qp-red font-semibold cursor-pointer hover:underline">View all plans →</span></div>
    </Frame>
  );
}

// ─── Variation D — Compact grid + detail panel ────────────────────────
function VariationD() {
  const [selected, setSelected] = React.useState('at40');
  const p = PLANS.find(x => x.id === selected) || PLANS[0];
  const Stat = ({ label, value, big, mono }) => (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{label}</div>
      <div className={(big ? 'text-[22px] font-extrabold tracking-tight-3 ' : 'text-[14px] font-bold ') + (mono ? 'font-mono ' : '') + 'text-text-1 mt-1'}>{value}</div>
    </div>
  );
  return (
    <Frame title="Select AT&T Prepaid Plan" sub="Pick a plan on the left to see its full details on the right.">
      <div className="grid grid-cols-[1fr_320px] gap-4">
        {/* Compact grid */}
        <div className="grid grid-cols-2 gap-2">
          {PLANS.map(plan => {
            const isSel = selected === plan.id;
            return (
              <button key={plan.id}
                onClick={() => setSelected(plan.id)}
                className={'relative p-3 rounded-xl border text-left transition-all ' +
                  (isSel ? 'bg-highlight border-qp-red shadow-qp-sm' : 'bg-surface border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-0.5">
                      <span className="text-[10px] font-bold text-text-3">$</span>
                      <span className="text-[18px] font-extrabold tracking-tight-3 text-text-1 leading-none">{plan.price}</span>
                      <span className="text-[10px] text-text-3 ml-0.5">/{plan.days === 365 ? 'yr' : 'mo'}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-text-1 mt-1 truncate">{plan.name}</div>
                    <div className="text-[10px] text-text-2 mt-0.5">{plan.data} · {plan.g5}</div>
                  </div>
                  {plan.popular && <Badge tone="red">Pop</Badge>}
                  {plan.bestValue && <Badge tone="yellow">Best</Badge>}
                </div>
              </button>
            );
          })}
        </div>
        {/* Detail panel */}
        <aside className="bg-surface border border-border-soft rounded-2xl p-4 sticky top-0 h-fit">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[13px] font-bold tracking-tight-2 text-text-1">{p.name}</span>
            {p.popular && <Badge tone="red">Popular</Badge>}
            {p.bestValue && <Badge tone="yellow">Best</Badge>}
          </div>
          <div className="grid grid-cols-2 gap-3 pb-3 border-b border-border-soft">
            <Stat label="Price" big mono value={`$${p.price}/${p.days === 365 ? 'yr' : 'mo'}`} />
            <Stat label="Data" big value={p.data} />
          </div>
          <div className="grid grid-cols-2 gap-3 py-3 border-b border-border-soft">
            <Stat label="Talk" value={p.talk} />
            <Stat label="Text" value={p.text} />
            <Stat label="Hotspot" value={p.hotspot || 'Not incl.'} />
            <Stat label="Network" value={p.g5} mono />
          </div>
          <div className="py-3 border-b border-border-soft">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">International</div>
            <div className="text-[12px] text-text-1 mt-1 leading-snug">{p.intl === '—' ? 'Not included' : p.intl}</div>
          </div>
          <button className="mt-3 w-full h-10 rounded-xl bg-qp-red text-white text-[13px] font-bold hover:brightness-95 transition-all">
            Continue with ${p.price}/mo
          </button>
        </aside>
      </div>
    </Frame>
  );
}

// ─── Today (reference) — current 4-up tile grid ──────────────────────
function VariationToday() {
  const [selected, setSelected] = React.useState('at40');
  return (
    <Frame title="Select AT&T Prepaid Plan" sub="Today's design — 4-column compact tiles.">
      <div className="grid grid-cols-4 gap-3">
        {PLANS.map(p => {
          const isSel = selected === p.id;
          return (
            <button key={p.id}
              onClick={() => setSelected(p.id)}
              className={'relative p-4 rounded-xl border text-left transition-all ' +
                (isSel ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-bold text-text-1">{p.name}</span>
                {p.popular && <Badge tone="red">Pop</Badge>}
              </div>
              <div className="text-[11px] text-text-2 mt-1">{p.data} · {p.days}d</div>
              <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 mt-2">${p.price}</div>
            </button>
          );
        })}
      </div>
      <div className="mt-4 text-[11px] text-text-3">⚠ With 8+ plans this layout shows only price + data; no hotspot, intl, network tier.</div>
    </Frame>
  );
}

// ─── Render ───────────────────────────────────────────────────────────
const W = 860, H = 760;
function App() {
  return (
    <DesignCanvas>
      <DCSection id="layouts" title="Plan selection layouts" subtitle="Pick a layout for the activation flow's plan step. Each artboard is the real activation content width (~820px). Click an artboard label to open it fullscreen.">
        <DCArtboard id="today" label="Today · 4-up tiles" width={W} height={H}><VariationToday /></DCArtboard>
        <DCArtboard id="rows"  label="A · Horizontal rows (recommended)" width={W} height={H}><VariationA /></DCArtboard>
        <DCArtboard id="rich"  label="B · Rich 2-up cards" width={W} height={H}><VariationB /></DCArtboard>
        <DCArtboard id="table" label="C · Compare table" width={W} height={H}><VariationC /></DCArtboard>
        <DCArtboard id="split" label="D · Compact grid + detail panel" width={W} height={H}><VariationD /></DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
