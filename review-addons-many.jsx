// Verizon add-ons at scale (32 items) — Cricket's AddonsPanel parts only: filter selects,
// checkbox rows, "View details", empty state. Two ways to keep the list short.
const AM_TYPES = ['International Calling', 'Hotspot', 'Data', 'Roaming', 'Device Protection', 'Entertainment'];
const AM_SEED = {
  'International Calling': ['Global Calling', 'Mexico & Canada', 'Latin America Calling', 'Asia Calling', 'Europe Calling', 'India Calling'],
  Hotspot: ['Extra Hotspot 5GB', 'Extra Hotspot 15GB', 'Extra Hotspot 30GB', 'Unlimited Hotspot', 'Hotspot Day Pass'],
  Data: ['Data Boost 2GB', 'Data Boost 5GB', 'Data Boost 10GB', 'Data Day Pass', 'Premium Network Access', '5G Ultra Access'],
  Roaming: ['TravelPass Mexico', 'TravelPass Canada', 'TravelPass Global', 'Cruise Pass', 'Roaming Weekly'],
  'Device Protection': ['Basic Protection', 'Total Mobile Protection', 'Screen Repair', 'Loss & Theft'],
  Entertainment: ['Music Streaming', 'Video Streaming', 'Cloud 100GB', 'Cloud 1TB', 'Gaming Pass', 'Call Filter Plus'],
};
const AM_ADDONS = AM_TYPES.flatMap((type, t) => AM_SEED[type].map((name, i) => ({
  id: `${t}-${i}`, type, name, price: [5, 7.5, 10, 15, 20, 25][(t + i) % 6],
  desc: { 'International Calling': 'Unlimited calls to selected countries', Hotspot: 'Adds mobile hotspot data to this line', Data: 'Extra high-speed data for this line', Roaming: 'Use your plan while traveling', 'Device Protection': 'Repair and replacement coverage', Entertainment: 'Included service billed with the line' }[type],
})));
const AM_FOLD = 6;
const amSelect = 'h-9 pl-3 pr-8 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 appearance-none cursor-pointer';
const AMChevron = () => <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>;

function AMRow({ a, sel, onToggle }) {
  return (
    <div className="grid items-center gap-3 px-3.5 py-3" style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto' }}>
      <button type="button" onClick={onToggle} aria-pressed={sel} className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' + (sel ? 'bg-qp-red border-qp-red text-white' : 'border-border-strong text-transparent')}><span className="w-3 h-3 inline-flex">{Icon.check}</span></button>
      <div className="min-w-0">
        <div className="text-[12.5px] font-semibold text-text-1">{a.name}</div>
        <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{a.desc}</div>
        <button type="button" className="text-[10.5px] font-bold text-qp-red hover:underline mt-1">View details</button>
      </div>
      <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums whitespace-nowrap text-right">${a.price.toFixed(2)}<span className="text-text-3">/mo</span></div>
    </div>
  );
}
function AMMore({ open, hidden, onClick }) {
  return (
    <button type="button" onClick={onClick} className="w-full px-3.5 py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-semibold text-qp-red hover:bg-surface-2 transition-colors">
      {open ? 'Show fewer add-ons' : `Show ${hidden} more add-on${hidden === 1 ? '' : 's'}`}
      <span className="w-3.5 h-3.5 inline-flex transition-transform" style={{ transform: open ? 'rotate(180deg)' : 'none' }}>{Icon.chevronDown}</span>
    </button>
  );
}
function AMPanel({ count, children }) {
  return (
    <div className="w-full h-full p-6" style={{ background: 'var(--bg)' }}>
      <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm p-5">
        <div className="rounded-xl border border-border-soft bg-surface-2">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="text-[13px] font-bold text-text-1">Interested in adding an add-on to this plan?{count > 0 && <span className="ml-2 text-[11px] font-bold text-qp-red">{count} selected</span>}</span>
            <span className="flex items-center gap-1.5 text-[12px] font-bold text-qp-red">Hide add-ons<span className="w-3.5 h-3.5 inline-flex rotate-180">{Icon.chevronDown}</span></span>
          </div>
          <div className="px-4 pb-4 pt-3 border-t border-border-soft">{children}</div>
        </div>
      </div>
    </div>
  );
}

// A — Cricket filters (type select + search) on top; list folded to 6 with "Show N more";
// selected add-ons always stay visible.
function AddonsManyA() {
  const [sel, setSel] = React.useState(['0-1', '1-1']);
  const [type, setType] = React.useState('all');
  const [q, setQ] = React.useState('');
  const [all, setAll] = React.useState(false);
  const toggle = (id) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const match = AM_ADDONS.filter(a => (type === 'all' || a.type === type) && (!q || a.name.toLowerCase().includes(q.toLowerCase())));
  const filtering = type !== 'all' || q;
  const shown = all || filtering ? match : match.filter((a, i) => i < AM_FOLD || sel.includes(a.id));
  return (
    <AMPanel count={sel.length}>
      <div className="flex items-center gap-2 mb-3">
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search add-ons" className="w-full h-9 pl-9 pr-3 rounded-lg border border-border-soft bg-surface text-[12px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all" />
        </div>
        <div className="relative">
          <select value={type} onChange={e => setType(e.target.value)} className={amSelect}>
            <option value="all">All types ({AM_ADDONS.length})</option>
            {AM_TYPES.map(t => <option key={t} value={t}>{t} ({AM_SEED[t].length})</option>)}
          </select><AMChevron />
        </div>
      </div>
      {match.length === 0 ? (
        <div className="text-center py-6 text-[12px] text-text-2">No add-ons match these filters.</div>
      ) : (
        <div className="bg-surface border border-border-soft rounded-lg divide-y divide-border-soft">
          {shown.map(a => <AMRow key={a.id} a={a} sel={sel.includes(a.id)} onToggle={() => toggle(a.id)} />)}
          {!filtering && (match.length > shown.length || all) && <AMMore open={all} hidden={match.length - shown.length} onClick={() => setAll(v => !v)} />}
        </div>
      )}
    </AMPanel>
  );
}

// B — grouped by type in the design-system accordion: each group shows its count and how
// many are selected; only the open group lists its rows.
function AddonsManyB() {
  const { VAccordion, VAccordionPanel, VAccordionHeader, VAccordionContent } = window.QpayDesignSystem_d083ea || {};
  const [sel, setSel] = React.useState(['0-1', '1-1']);
  const toggle = (id) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  return (
    <AMPanel count={sel.length}>
      <div className="bg-surface border border-border-soft rounded-lg overflow-hidden">
        <VAccordion value={0}>
          {AM_TYPES.map((t, ti) => {
            const items = AM_ADDONS.filter(a => a.type === t);
            const n = items.filter(a => sel.includes(a.id)).length;
            return (
              <VAccordionPanel key={t} value={ti}>
                <VAccordionHeader>
                  <span className="flex items-center gap-2.5">
                    <span className="text-[13px] font-bold text-text-1">{t}</span>
                    <span className="text-[11px] font-semibold text-text-3">{items.length}</span>
                    {n > 0 && <span className="text-[11px] font-bold text-qp-red">{n} selected</span>}
                  </span>
                </VAccordionHeader>
                <VAccordionContent>
                  <div className="border border-border-soft rounded-lg divide-y divide-border-soft">
                    {items.map(a => <AMRow key={a.id} a={a} sel={sel.includes(a.id)} onToggle={() => toggle(a.id)} />)}
                  </div>
                </VAccordionContent>
              </VAccordionPanel>
            );
          })}
        </VAccordion>
      </div>
    </AMPanel>
  );
}

Object.assign(window, { AddonsManyA, AddonsManyB });
