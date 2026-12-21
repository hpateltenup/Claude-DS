// Verizon add-ons, 30+ items — three ways, built only from patterns already in the app:
// Cricket's add-on rows / filters / empty state, the inventory list's count header +
// fixed-height scroll (activation.jsx), and the right-side drawer (plan/add-on details).
const ASC_MAX = 300;
const ASC_TIERS = ['', ' Plus', ' Max'];
const ASC_LARGE = ASC_TIERS.flatMap((tier, k) => AM_ADDONS.map(a => ({ ...a, id: a.id + '-' + k, name: a.name + tier, price: a.price + k * 5 })));

function ASCCountHead({ label, n }) {
  return (
    <div className="px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 border-b border-border-soft flex items-center justify-between bg-surface">
      <span>{label}</span><span className="font-mono tabular-nums">{n}</span>
    </div>
  );
}
// Cricket AddonsPanel filter row: type select only, left-aligned.
function ASCFilters({ type, setType }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="relative">
        <select value={type} onChange={e => setType(e.target.value)} className={amSelect}>
          <option value="all">All types</option>
          {AM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select><AMChevron />
      </div>
    </div>
  );
}
const ascFilter = (type, items = AM_ADDONS) => items.filter(a => type === 'all' || a.type === type);
function useAscSel() {
  const [sel, setSel] = React.useState(['0-1', '1-1']);
  return [sel, (id) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])];
}

// A — first 6 rows; "Show N more" opens the full list inside a fixed-height scroll area
// (inventory list pattern). "Show fewer" folds it back.
function AddonsScrollA() {
  const [sel, toggle] = useAscSel();
  const [open, setOpen] = React.useState(true);
  const rows = open ? AM_ADDONS : AM_ADDONS.slice(0, AM_FOLD);
  return (
    <AMPanel count={sel.length}>
      <div className="bg-surface border border-border-soft rounded-lg overflow-hidden">
        {open && <ASCCountHead label="All add-ons" n={AM_ADDONS.length} />}
        <div className={'divide-y divide-border-soft ' + (open ? 'overflow-y-auto scroll-thin' : '')} style={open ? { maxHeight: ASC_MAX + 120 } : undefined}>
          {rows.map(a => <AMRow key={a.id} a={a} sel={sel.includes(a.id)} onToggle={() => toggle(a.id)} />)}
        </div>
        <div className="border-t border-border-soft"><AMMore open={open} hidden={AM_ADDONS.length - AM_FOLD} onClick={() => setOpen(v => !v)} /></div>
      </div>
    </AMPanel>
  );
}

// B — no "Show more": Cricket type filter on top, every match in one fixed-height scroll list
// with a count header; selected add-ons summarised under the list.
function AddonsScrollB({ items = AM_ADDONS, initialSel = ['0-1', '1-1'] }) {
  const [sel, setSel] = React.useState(initialSel);
  const toggle = (id) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const [type, setType] = React.useState('all');
  const match = ascFilter(type, items);
  const picked = items.filter(a => sel.includes(a.id));
  return (
    <AMPanel count={sel.length}>
      <ASCFilters type={type} setType={setType} />
      <div className="bg-surface border border-border-soft rounded-lg overflow-hidden">
        <ASCCountHead label={type === 'all' ? 'All add-ons' : type} n={match.length} />
        {match.length === 0
          ? <div className="text-center py-6 text-[12px] text-text-2">No add-ons match these filters.</div>
          : <div className="divide-y divide-border-soft overflow-y-auto scroll-thin" style={{ maxHeight: ASC_MAX }}>
              {match.map(a => <AMRow key={a.id} a={a} sel={sel.includes(a.id)} onToggle={() => toggle(a.id)} />)}
            </div>}
      </div>
      {picked.length > 0 && (
        <div className="mt-3 flex items-center justify-between gap-3 text-[12px]">
          <span className="text-text-2 truncate">Selected ({picked.length}): <span className="font-semibold text-text-1">{picked.map(a => a.name).join(', ')}</span></span>
          <span className="font-bold text-text-1 font-mono tabular-nums whitespace-nowrap">+${picked.reduce((s, a) => s + a.price, 0).toFixed(2)}/mo</span>
        </div>
      )}
    </AMPanel>
  );
}

// C — panel lists selected + first 4; "Browse all 32 add-ons" opens a right-side drawer
// (same frame as the plan / add-on details drawers) with filters and a scrolling list.
function AddonsScrollC() {
  const [sel, toggle] = useAscSel();
  const [type, setType] = React.useState('all');
  const [drawer, setDrawer] = React.useState(true);
  const top = AM_ADDONS.filter((a, i) => i < 4 || sel.includes(a.id));
  const match = ascFilter(type);
  return (
    <div className="w-full h-full relative overflow-hidden">
      <AMPanel count={sel.length}>
        <div className="bg-surface border border-border-soft rounded-lg overflow-hidden">
          <div className="divide-y divide-border-soft">{top.map(a => <AMRow key={a.id} a={a} sel={sel.includes(a.id)} onToggle={() => toggle(a.id)} />)}</div>
          <button type="button" onClick={() => setDrawer(true)} className="w-full border-t border-border-soft px-3.5 py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-semibold text-qp-red hover:bg-surface-2 transition-colors">
            Browse all {AM_ADDONS.length} add-ons<span className="w-3.5 h-3.5 inline-flex -rotate-90">{Icon.chevronDown}</span>
          </button>
        </div>
      </AMPanel>
      {drawer && (
        <div className="absolute inset-0 z-10 flex justify-end" style={{ background: 'rgba(24,24,18,0.32)' }} onClick={() => setDrawer(false)}>
          <div className="w-[440px] h-full bg-surface shadow-qp-lg flex flex-col anim-in" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-border-soft flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Add-ons</div>
                <div className="text-[16px] font-bold tracking-tight-2 text-text-1">Browse all add-ons</div>
              </div>
              <button onClick={() => setDrawer(false)} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
            </div>
            <div className="px-5 pt-4"><ASCFilters type={type} setType={setType} /></div>
            <div className="flex-1 overflow-y-auto scroll-thin px-5 pb-4">
              {match.length === 0
                ? <div className="text-center py-6 text-[12px] text-text-2">No add-ons match these filters.</div>
                : <div className="bg-surface border border-border-soft rounded-lg divide-y divide-border-soft">{match.map(a => <AMRow key={a.id} a={a} sel={sel.includes(a.id)} onToggle={() => toggle(a.id)} />)}</div>}
            </div>
            <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
              <span className="text-[12px] text-text-2 flex-1">{sel.length} selected</span>
              <BtnPrimary onClick={() => setDrawer(false)}>Done</BtnPrimary>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddonsScrollBLarge() {
  return <AddonsScrollB items={ASC_LARGE} initialSel={['0-1-0', '1-1-1', '3-2-2', '5-0-0', '2-4-1']} />;
}

Object.assign(window, { AddonsScrollA, AddonsScrollB, AddonsScrollBLarge, AddonsScrollC });
