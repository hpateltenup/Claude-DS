// Top Ups — shared design parts: brand logo (fixed box + spinner), country pill, brand search panel (01), popular grid + number preview (01),
// flow head with brand chip, history modal, flows panel.

// Logo in a fixed box (3:2 rectangle when width is given) so rows never shift; 1–3px inset by size on a light tile (stays light in dark mode so logos stay readable).
// DS VProgressSpinner while loading; on load error the brand name shows as text (FavoriteBrandBar.vue:36-41).
if (!document.getElementById('tu-logo-css')) {
  const st = document.createElement('style'); st.id = 'tu-logo-css';
  st.textContent = '.tu-logo{background:#fff;border:1px solid var(--border-soft,#E8E4DC)}[data-theme="dark"] .tu-logo{background:#EEEAE2;border-color:rgba(255,255,255,.16);box-shadow:0 1px 2px rgba(0,0,0,.35)}.tu-dial{color:#181812}[data-theme="dark"] .tu-dial{color:#f6f4f0}';
  document.head.appendChild(st);
}
// Tweak "Brand logos": auto = load the image (name on error) · loading = hold the spinner · none = name fallback.
const TULogoCtx = React.createContext('auto');
function TUBrandLogo({ logo, name, size = 32, width }) { // width: rectangle tile (defaults to a square)
  const DS = window.QpayDesignSystem_d083ea || {};
  const mode = React.useContext(TULogoCtx);
  const [loadSt, setSt] = React.useState(logo ? 'loading' : 'bad');
  React.useEffect(() => { setSt(logo ? 'loading' : 'bad'); }, [logo]);
  const st = mode === 'loading' ? 'loading' : mode === 'none' ? 'bad' : loadSt;
  return (
    <span className="tu-logo relative inline-grid place-items-center rounded-lg overflow-hidden flex-shrink-0" style={{ width: width || size, height: size, padding: size <= 24 ? 1 : size <= 40 ? 2 : 3 }} aria-hidden="true">
      {logo && st !== 'bad' && mode !== 'loading' && <img src={'resources/logos/' + logo} alt="" onLoad={() => setSt('ok')} onError={() => setSt('bad')}
        className={'w-full h-full object-contain ' + (st === 'ok' ? '' : 'opacity-0')} />}
      {st === 'loading' && <span className="absolute inset-0 grid place-items-center">{DS.VProgressSpinner ? React.createElement(DS.VProgressSpinner, { size: Math.round(size * 0.45) }) : null}</span>}
      {st === 'bad' && <span className="font-bold truncate max-w-full leading-none" style={{ color: '#181812', fontSize: Math.max(8, Math.round(size * 0.24)) }}>{name}</span>}
    </span>
  );
}

// Top Ups brand icon (same PrimeIcons glyph as the Home tile) for the brand empty states.
const TUTopUpIcon = ({ size = 40 }) => <i className="pi pi-arrow-circle-up" style={{ fontSize: size, lineHeight: 1 }} aria-hidden="true" />;

// Country badge (DS VBadge pill, neutral): [flag] country · +dial — each part only when given. No flag in the dropdown.
function TUCountryPill({ dial, name, flag }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const body = (
    <>
      {flag && <span aria-hidden="true">{tuFlag(flag)}</span>}
      {name && <span>{name}</span>}
      {dial != null && <span className="font-mono tabular-nums opacity-70">+{dial}</span>}
    </>
  );
  return DS.VBadge ? React.createElement(DS.VBadge, { variant: 'pill', severity: 'secondary', customClass: 'flex-shrink-0' }, body) : <span>{body}</span>;
}

const tuBrandRow = (b) => ({ key: b.brandId + '-' + b.country.id, brandId: b.brandId, brandName: String(b.brandName).trim(), logo: b.logo,
  countryId: b.country.id, countryName: b.country.countryName, dialCode: b.country.dialCode, phoneNumberFormat: b.country.phoneNumberFormat,
  methods: b.serviceMethods.map(m => ({ id: m.serviceMethodId, name: m.displayName, serviceName: m.serviceName, countryId: m.countryId })) });
function tuPopularRows() { return TU_MOCK.popularBrandIds.map(k => TU_MOCK.brands.find(b => b.brandId + '-' + b.country.id === k)).filter(Boolean).map(tuBrandRow); }
function tuAllRows() { // A–Z by brand, then country
  return TU_MOCK.brands.map(tuBrandRow).sort((x, y) => x.brandName.localeCompare(y.brandName) || x.countryName.localeCompare(y.countryName));
}
const tuRowMatch = (r, t) => r.brandName.toLowerCase().includes(t) || r.countryName.toLowerCase().includes(t);
function tuSearchRows(term) { const t = term.trim().toLowerCase(); return tuAllRows().filter(r => tuRowMatch(r, t)); } // brand-search/{term}
// A pick = brand + country + one service method (the badge clicked; a row click takes the first method).
const tuPickOf = (r, m) => ({ ...r, serviceMethodId: m.id, methodName: m.name, serviceName: m.serviceName });

// Service-method badge: "{displayName}" only (no method id). Clicking it selects that brand + country + method.
function TUMethodBadge({ m, on, disabled, onClick, as }) {
  const cls = 'h-7 px-2 rounded-md border inline-flex items-center gap-1 text-[11.5px] font-semibold whitespace-nowrap transition-colors ' +
    (on ? 'bg-qp-sage/10 border-qp-sage/40 text-qp-sage' : 'bg-surface border-border-soft text-text-1') ;
  const inner = (
    <>
      {on && <span className="w-3 h-3 inline-flex" aria-hidden="true">{Icon.check}</span>}
      <span>{m.name}</span>
    </>
  );
  if (as === 'span') return <span className={cls}>{inner}</span>;
  return (
    <button type="button" disabled={disabled} aria-pressed={!!on} aria-label={m.name} onClick={onClick}
      className={cls + ' focus-visible:ring-2 focus-visible:ring-qp-red disabled:opacity-50 disabled:cursor-not-allowed ' + (on ? '' : 'hover:border-border-strong')}>{inner}</button>
  );
}

// 01 BRAND — Brand Search autocomplete: search field (or the selected value + Change). Focus / click opens the dropdown
// (DS VTabs + Popular / All Brands list, fixed height); closed by default. Badges select brand + country + method.
function TUBrandPanel({ T, tw, onPick, setToast, selected, onClear }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const [open, setOpen] = React.useState(false);
  const wrap = React.useRef(null);
  const [tab, setTab] = React.useState(tw.defaultTab === 'all' ? 'all' : 'popular');
  const [term, setTerm] = React.useState('');
  const [debounced, setDebounced] = React.useState('');
  const [searching, setSearching] = React.useState(false);
  const inputRef = React.useRef(null);
  const [focusNext, setFocusNext] = React.useState(false);
  React.useEffect(() => { if (focusNext && !selected && inputRef.current) { setFocusNext(false); inputRef.current.focus(); setOpen(true); } }, [focusNext, selected]);
  React.useEffect(() => { setTab(tw.defaultTab === 'all' ? 'all' : 'popular'); }, [tw.defaultTab]);
  React.useEffect(() => { // All tab: brand-search/{term} after 500 ms; empty term clears
    if (tab !== 'all' || !term.trim()) { setDebounced(''); setSearching(false); return; }
    setSearching(true);
    const id = setTimeout(() => { setDebounced(term); setSearching(false); }, 500);
    return () => clearTimeout(id);
  }, [term, tab]);
  const failed = tw.lists === 'error';
  const show = open && !selected && !!term.trim(); // the list shows only once something is typed (no chevron, no list on focus)
  const openPanel = () => setOpen(true);
  React.useEffect(() => {
    const h = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  let rows = [];
  if (!failed) {
    if (tab === 'popular') rows = tw.popular === 'empty' ? [] : tuPopularRows().filter(r => !term.trim() || tuRowMatch(r, term.trim().toLowerCase()));
    else rows = debounced ? (tw.search === 'none' ? [] : tuSearchRows(debounced)) : tuAllRows();
  }
  const emptyPopular = !failed && tab === 'popular' && tw.popular === 'empty';
  const noMatch = !failed && !emptyPopular && rows.length === 0 && !searching && !!term.trim();
  const empty = (icon, title, action) => DS.VEmptyState && (
    <div role="status" className="h-full grid">{React.createElement(DS.VEmptyState, { customClass: '!border-0 !rounded-none !bg-transparent !min-h-0',
      icon: <span className="w-10 h-10 inline-grid place-items-center text-text-3 opacity-50" aria-hidden="true">{icon}</span>, title, action })}</div>
  );

  return (
    <div ref={wrap} className="relative">
      <label htmlFor="tu-brand-search" className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{T('brandSearch')}</label>
      <div>
        <div>
          {selected ? (
            <div className="w-full h-[80px] px-3 py-2.5 bg-surface border border-border-soft rounded-lg flex items-stretch gap-3.5" aria-label={T('brandSearch')}>
              <span className="self-center"><TUBrandLogo logo={selected.logo} name={selected.brandName} size={48} width={72} /></span>
              <span className="w-px bg-border-soft flex-shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-bold text-text-1 truncate self-center">{selected.brandName} <span className="font-normal text-text-2">· {selected.countryName}</span></div>
                <div className="mt-2 min-w-0 overflow-hidden"><TUMethodBadge as="span" m={{ id: selected.serviceMethodId, name: selected.methodName }} /></div>
              </div>
              <button type="button" onClick={() => { onClear(); setFocusNext(true); }}
                className="self-center h-9 px-3.5 rounded-lg border border-border-soft bg-surface text-[12.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red flex-shrink-0">{T('change')}</button>
            </div>
          ) : (
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
              <input ref={inputRef} id="tu-brand-search" value={term} onChange={e => { const v = e.target.value; if (failed && !term.trim() && v.trim()) setToast(T('listsFail')); setTerm(v); if (!open) openPanel(); }} onFocus={openPanel} onClick={openPanel}
                onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}
                role="combobox" aria-expanded={show} aria-controls="tu-brand-list" aria-autocomplete="list" autoComplete="off" placeholder={T('brandSearch')}
                className={'w-full h-11 pl-9 pr-3 bg-surface-2 border rounded-lg text-[13px] text-text-1 placeholder:text-text-3 outline-none transition-colors focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] ' + (show ? 'border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'border-border-soft')} />
            </div>
          )}
        </div>
      </div>
      {show && (
      <div className="absolute left-0 right-0 top-full mt-1.5 z-[60] bg-surface border border-border-soft rounded-xl shadow-qp-lg overflow-hidden anim-in">
        <div className="px-3 pt-3 pb-2 border-b border-border-soft">
          {DS.VTabs && React.createElement(DS.VTabs, { key: tab, value: tab, onUpdateValue: v => setTab(v) },
            React.createElement(DS.VTabList, null, React.createElement(DS.VTab, { value: 'popular' }, T('popular')), React.createElement(DS.VTab, { value: 'all' }, T('all'))))}
        </div>
        <div id="tu-brand-list" role="list" aria-label={tab === 'popular' ? T('popular') : T('all')} className="h-[360px] overflow-y-auto scroll-thin">
          {searching && <div className="h-full grid place-items-center" role="status"><span className="w-5 h-5 rounded-full border-2 border-border-strong border-t-qp-red animate-spin" aria-hidden="true"></span></div>}
          {emptyPopular && empty(<TUTopUpIcon size={34} />, T('noPopular'), <button type="button" onClick={() => setTab('all')} className="h-9 px-3.5 rounded-lg border border-border-soft bg-surface text-[12.5px] font-semibold text-qp-red hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">{T('seeAll')}</button>)}
          {noMatch && empty(Icon.search, T('noResults'))}
          {failed && empty(<TUTopUpIcon size={34} />, T('listsFail'))}
          {!searching && rows.map(r => {
            const choose = (m) => { setOpen(false); setTerm(''); onPick(tuPickOf(r, m)); };
            const rowOn = !!selected && selected.brandId === r.brandId && selected.countryId === r.countryId;
            return (
              <div key={r.key} role="listitem" onClick={() => choose(r.methods[0])}
                className={'flex items-stretch gap-3.5 px-4 py-3 border-b border-border-soft last:border-b-0 transition-colors ' + 'cursor-pointer hover:bg-surface-2' + (rowOn ? ' bg-qp-sage/[0.06]' : '')}>
                <span className="self-center"><TUBrandLogo logo={r.logo} name={r.brandName} size={48} width={72} /></span>
                <span className="w-px bg-border-soft flex-shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 min-w-0 min-h-6">
                    <span className="text-[14px] font-bold text-text-1 truncate">{r.brandName}</span>
                    <TUCountryPill name={r.countryName} dial={r.dialCode} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={r.brandName + ' ' + r.countryName + ' — ' + T('cMethods')}>
                    {r.methods.map(m => <TUMethodBadge key={m.id} m={m}
                      on={rowOn && selected.serviceMethodId === m.id}
                      onClick={(e) => { e.stopPropagation(); choose(m); }} />)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
}

// 01 below the search, before a pick — popular brands in the Home tile grid (auto-fill, min 290px) (a click = brand + first method, like a dropdown row).
function TUPopularGrid({ T, tw, onPick }) {
  const rows = tw.lists === 'error' || tw.popular === 'empty' ? [] : tuPopularRows();
  if (!rows.length) return null;
  return (
    <div className="mt-6 anim-in">
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{T('popular')}</div>
      <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-2.5">
        {rows.map(r => (
          <button key={r.key} type="button" onClick={() => onPick(tuPickOf(r, r.methods[0]))} aria-label={r.brandName + ' · ' + r.countryName}
            className="p-3 rounded-xl border border-border-soft bg-surface text-left flex items-center gap-3 min-w-0 hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm transition-all focus-visible:ring-2 focus-visible:ring-qp-red">
            <TUBrandLogo logo={r.logo} name={r.brandName} size={40} width={60} />
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold text-text-1 truncate">{r.brandName}</span>
              <span className="block text-[12px] text-text-2 truncate mt-0.5"><span aria-hidden="true">{tuFlag(tuIso(r.countryName))}</span> {r.countryName}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// 01 below the search, after a pick — preview of the number step 02 expects, then the service method (ChoiceList in the Home tile grid).
function TUBrandPreview({ T, b, busy, onPickMethod }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  if (busy) return (
    <div className="mt-6 flex flex-col gap-3" role="status" aria-busy="true" aria-label="Loading">
      {DS.VSkeleton && React.createElement(DS.VSkeleton, { height: '80px', borderRadius: '8px' })}
      {DS.VSkeleton && React.createElement(DS.VSkeleton, { width: '120px', height: '12px' })}
      <div className="grid grid-cols-2 gap-3">{[0, 1].map(i => <div key={i}>{DS.VSkeleton && React.createElement(DS.VSkeleton, { height: '58px', borderRadius: '12px' })}</div>)}</div>
    </div>
  );
  if (!b) return null;
  const fmt = tuMask(b.phoneNumberFormat || ''); // empty / short format → 11-digit fallback (PhoneNumberInput.vue:36-44)
  const digits = tuDigits(fmt);
  const flag = tuFlag(tuIso(b.countryName));
  return (
    <div className="mt-6 anim-in">
      <div className="h-[80px] px-3 py-2.5 rounded-lg bg-surface-2 border border-border-soft flex items-stretch gap-3.5">{/* same box as the Change block */}
        {flag && <>
          <span className="self-center w-[72px] h-12 grid place-items-center flex-shrink-0 overflow-hidden text-[56px] leading-none" aria-hidden="true">{flag}</span>
          <span className="w-px self-stretch bg-border-soft flex-shrink-0" aria-hidden="true" />{/* same divider as the Change block */}
        </>}
        <div className="min-w-0 flex-1 self-center">
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{T('numPreview').replace('{c}', b.countryName)}</div>
          <div className="mt-1.5 font-mono text-[22px] font-bold tabular-nums truncate"><span className="tu-dial">+{b.dialCode}</span> <span className="text-text-3">{fmt.replace(/#/g, '•')}</span></div>
        </div>
        {DS.VBadge && React.createElement(DS.VBadge, { variant: 'pill', severity: 'secondary', customClass: 'flex-shrink-0 self-center' }, T('cDigits').replace('{n}', digits))}
      </div>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-5">{T('cMethod')}</div>
      {window.ChoiceList && React.createElement(window.ChoiceList, {
        gridClass: 'mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-2.5', // same grid as the Home tiles / popular brands
        value: b.serviceMethodId,
        onChange: (id) => { const m = (b.methods || []).find(x => x.id === id); if (m && id !== b.serviceMethodId) onPickMethod(tuPickOf(b, m)); },
        options: (b.methods || []).map(m => ({ value: m.id, label: m.name, sub: m.serviceName })),
      })}
    </div>
  );
}

// FlowHead markup (ui.jsx) with a brand chip in place of the carrier chip (legacy HeaderLayout.vue:4-19).
function TUFlowHead({ T, onBack, title, sub, step, steps, brand }) {
  return (
    <div className="flex items-stretch gap-4 mb-5">
      <button onClick={onBack} aria-label="Back"
        className="w-10 h-10 grid place-items-center rounded-xl bg-surface border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong transition-colors flex-shrink-0 self-start">
        <span className="w-[18px] h-[18px] inline-flex">{Icon.back}</span>
      </button>
      <div className="min-w-0 flex-1">
        <h2 className="text-[22px] font-bold tracking-tight-3 text-text-1 m-0 truncate leading-tight">{title}</h2>
        {sub && <div className="text-[13px] text-text-2 mt-1.5">{sub}</div>}
      </div>
      <div className="flex flex-col items-end gap-2.5 flex-shrink-0">
        {!brand && <div className="h-7 flex items-center text-[12.5px] font-semibold text-text-3">{T('noBrandSel')}</div>}
        {brand && (
          <div className="h-7 flex items-center gap-2">
            <TUBrandLogo logo={brand.logo} name={brand.brandName} size={24} width={36} />
          </div>
        )}
        <div className="mt-auto"><StepIndicator step={step} steps={steps} /></div>
      </div>
    </div>
  );
}

// R1 — Payment History modal: Ultra UQHistoryModal layout; print opens the browser print window (no in-app preview).
function TUHistoryModal({ rows, T, onClose, onPrint }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const ref = React.useRef(null);
  const [sort, setSort] = React.useState({ key: 'date', dir: 'desc' });
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  const onSort = (key) => setSort(s => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
  const num = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
  const acc = { date: r => Date.parse(r.traxDateString) || 0, brand: r => r.brandName, product: r => r.productName, total: r => num(r.total), conf: r => String(r.transactionId) };
  const sorted = React.useMemo(() => {
    const a = acc[sort.key]; const out = rows.slice().sort((x, y) => { const p = a(x), q = a(y); return typeof p === 'number' ? p - q : String(p ?? '').localeCompare(String(q ?? ''), 'en', { numeric: true }); });
    return sort.dir === 'desc' ? out.reverse() : out;
  }, [rows, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const pageRows = sorted.slice((page - 1) * perPage, page * perPage);
  const printBtn = (r) => (
    <button type="button" onClick={() => onPrint(r)} aria-label={T('printFor').replace('{id}', r.transactionId)} title={T('printFor').replace('{id}', r.transactionId)}
      className="w-9 h-9 inline-grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">
      <span className="w-4 h-4 inline-flex">{Icon.print}</span>
    </button>
  );
  React.useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = el.querySelector('[data-autofocus]'); f && f.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const nodes = [...el.querySelectorAll('button:not([disabled]),select')];
      if (!nodes.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    };
    el.addEventListener('keydown', onKey); return () => el.removeEventListener('keydown', onKey);
  }, []);
  const stage = document.getElementById('stage');
  if (!stage) return null;
  const navCls = 'w-11 h-11 grid place-items-center rounded-lg border border-border-soft text-text-2 hover:text-text-1 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red transition-colors';
  return ReactDOM.createPortal(
    <div className="absolute inset-0 z-[80] grid place-items-center anim-in">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="tu-hist-title" className="relative w-[1040px] max-w-[96%] max-h-[86%] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
        <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft flex-shrink-0">
          <span className="w-8 h-8 rounded-lg grid place-items-center text-text-1 flex-shrink-0 bg-surface-2 border border-border-soft"><span className="w-[18px] h-[18px] inline-flex">{Icon.history}</span></span>
          <h3 id="tu-hist-title" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{T('paymentHistory')}</h3>
          <button data-autofocus onClick={onClose} aria-label={T('close')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors -mr-1.5 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-auto scroll-thin">
          {rows.length === 0 ? (
            <div role="status" className="p-6">{DS.VEmptyState && React.createElement(DS.VEmptyState, { customClass: '!border-0 !bg-transparent',
              icon: <span className="w-10 h-10 inline-flex text-text-3 opacity-50" aria-hidden="true">{Icon.history}</span>, title: T('noData') })}</div>
          ) : (<>
            <table className="w-full text-[12.5px]">
              <caption className="sr-only">{T('paymentHistory')}</caption>
              <thead className="bg-surface">
                <tr className="border-b border-border-soft">
                  <UQSortTh label={T('colDate')} sortKey="date" sort={sort} onSort={onSort} className="pl-6" />
                  <UQSortTh label={T('colBrand')} sortKey="brand" sort={sort} onSort={onSort} />
                  <UQSortTh label={T('colProduct')} sortKey="product" sort={sort} onSort={onSort} />
                  <UQSortTh label={T('colTotal')} sortKey="total" sort={sort} onSort={onSort} align="right" />
                  <UQSortTh label={T('colConf')} sortKey="conf" sort={sort} onSort={onSort} />
                  <th scope="col" className="px-6 py-2.5 text-right font-bold text-[10px] uppercase tracking-wider text-text-3">{T('colAction')}</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map(r => (
                  <tr key={r.traxHeaderId} className="border-b border-border-soft last:border-b-0 hover:bg-surface-2 transition-colors">
                    <td className="pl-6 pr-3 py-3 font-mono tabular-nums text-text-1 whitespace-nowrap">{r.traxDateString}</td>
                    <td className="px-3 py-3 text-text-1 whitespace-nowrap">{r.brandName}</td>
                    <td className="px-3 py-3 text-text-1">{r.productName}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-1 whitespace-nowrap">{r.total}</td>
                    <td className="px-3 py-3 font-mono tabular-nums text-text-1 whitespace-nowrap">{r.transactionId}</td>
                    <td className="px-6 py-2 text-right">{printBtn(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-6 py-3 border-t border-border-soft flex flex-wrap items-center gap-3 justify-end">
              <label className="flex items-center gap-2 text-[11.5px] text-text-2">
                <span>{T('perPage')}</span>
                <select value={perPage} onChange={e => { setPerPage(+e.target.value); setPage(1); }} className="h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
                  {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Previous page" className={navCls}><span className="w-4 h-4 inline-flex">{Icon.back}</span></button>
                <span className="text-[11.5px] font-mono tabular-nums text-text-2 px-1 min-w-[56px] text-center">{page} / {pages}</span>
                <button type="button" onClick={() => setPage(Math.min(pages, page + 1))} disabled={page >= pages} aria-label="Next page" className={navCls}><span className="w-4 h-4 inline-flex rotate-180">{Icon.back}</span></button>
              </div>
            </div>
          </>)}
        </div>
      </div>
    </div>, stage);
}

// Receipt copy → browser print window (hidden iframe so it works inside the POS stage).
function tuPrintReceipt(text) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(f);
  const esc = String(text).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  f.contentDocument.open();
  f.contentDocument.write('<!DOCTYPE html><html><head><title>Receipt</title></head><body><pre style="font:13px/1.5 monospace;margin:24px">' + esc.replace(/\r\n/g, '\n') + '</pre></body></html>');
  f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(() => f.remove(), 1000); }, 50);
}


// Tweaks — same control as the Ultra Mobile Quick Pay Flows panel (UQRow / UQSeg / UQFlagRow / UQGroup); exactly the spec's table.
function TUFlowsPanel({ tw, setTw, onClose, onReset, digits }) {
  const set = (k) => (v) => setTw(k, v);
  const drag = useFlowPanelDrag(); // same drag handle as the Simple Mobile / GenMobile flows panels
  const rep = (d) => (digits ? d.repeat(digits) : d.repeat(4) + '…'); // test numbers follow the picked brand's length
  return (
    <div ref={drag.ref} role="dialog" aria-label="Top Ups flows" style={drag.style} className="absolute bottom-[70px] right-4 z-[1001] w-[340px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0 truncate">Top Ups flows</h5>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {drag.handle}
          <button type="button" onClick={onReset} aria-label="Reset all flow options to the normal flow" title="Reset to normal flow"
            className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
          <button onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <UQGroup>Brand</UQGroup>
        <UQRow first title="Default tab"><UQSeg label="Default tab" options={[{ value: 'popular', label: 'Popular Brands' }, { value: 'all', label: 'All Brands' }]} value={tw.defaultTab} onChange={set('defaultTab')} /></UQRow>
        <UQRow title="Popular list"><UQSeg label="Popular list" options={[{ value: 'rows', label: 'Rows' }, { value: 'empty', label: 'Empty' }]} value={tw.popular} onChange={set('popular')} /></UQRow>
        <UQRow title="Brand lists"><UQSeg label="Brand lists" options={[{ value: 'ok', label: 'OK' }, { value: 'error', label: 'Error' }]} value={tw.lists} onChange={set('lists')} /></UQRow>
        <UQRow title="Search" note="All tab, while typing."><UQSeg label="Search" options={[{ value: 'results', label: 'Results' }, { value: 'none', label: 'No results' }]} value={tw.search} onChange={set('search')} /></UQRow>
        <UQRow title="Brand info" note="Applied when a row is picked. No top-up ops = brand has no Top-up Lookup / Payment operations."><UQSeg label="Brand info" options={[{ value: 'ok', label: 'OK' }, { value: 'error', label: 'Error' }, { value: 'noOps', label: 'No top-up ops' }]} value={tw.brandInfo} onChange={set('brandInfo')} /></UQRow>
        <UQRow title="Brand logos" note="Logo images aren't in the prototype, so Load falls back to the brand name."><UQSeg label="Brand logos" options={[{ value: 'auto', label: 'Load' }, { value: 'loading', label: 'Loading' }, { value: 'none', label: 'No image' }]} value={tw.logos} onChange={set('logos')} /></UQRow>

        <UQGroup>Lookup</UQGroup>
        <UQRow first title="Lookup response" note="A range + fixed + 1 filtered · B fixed only, fee 0 · C zip-required · D no products · Error.">
          <UQSeg label="Lookup response" options={[{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }, { value: 'C', label: 'C' }, { value: 'D', label: 'D' }, { value: 'Error', label: 'Error' }]} value={tw.lookup} onChange={set('lookup')} />
          <div className="mt-2.5 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft" role="list" aria-label="Test numbers">
            {[['A', rep('1'), 'Lookup A'], ['B', rep('2'), 'Lookup B'], ['C', rep('3'), 'Lookup C'], ['D', rep('4'), 'Lookup D (no products)']].map(([k, num, d]) => (
              <div key={k} role="listitem" className={'flex items-center gap-2 px-2.5 py-1.5 text-[11.5px] ' + (tw.lookup === k ? 'text-text-1' : 'text-text-2')}>
                <span className={'w-5 h-5 rounded-md grid place-items-center text-[10px] font-bold flex-shrink-0 ' + (tw.lookup === k ? 'bg-qp-red text-white' : 'bg-surface border border-border-soft text-text-2')}>{k}</span>
                <span className="font-mono tabular-nums font-semibold flex-shrink-0">{num}</span><span className="truncate text-text-3">{d}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft" role="list" aria-label="Failed-scenario numbers">
            {[['ends in 0000', '“Account not found” box'], ['all 9', '“Lookup failed” box'], ['Enter ≠ Confirm', '“Numbers don’t match” box']].map(([k, d]) => (
              <div key={k} role="listitem" className="flex items-center gap-2 px-2.5 py-1.5 text-[11.5px] text-text-2">
                <span className="w-5 h-5 rounded-md grid place-items-center text-[10px] font-bold flex-shrink-0 bg-surface border border-border-soft">!</span>
                <span className="font-mono font-semibold flex-shrink-0">{k}</span><span className="truncate text-text-3">{d}</span>
              </div>
            ))}
          </div>
          <div className="text-[11px] text-text-3 mt-1.5">{digits ? `Numbers are ${digits} digits for the picked brand.` : 'Pick a brand to see full test numbers; length follows its phone format.'} Mock products are re-keyed to the picked brand's country, so any brand reaches 03.</div>
        </UQRow>

        <UQGroup>Add to Cart</UQGroup>
        <UQRow first title="Login check" note={'Check = only ' + TU_MOCK.cartLogin.username + ' / ' + TU_MOCK.cartLogin.password + ' passes · Pass = any login · Fail = always "incorrect".'}>
          <UQSeg label="Login check" options={[{ value: 'creds', label: 'Check' }, { value: 'ok', label: 'Pass' }, { value: 'fail', label: 'Fail' }]} value={tw.cartAuth} onChange={set('cartAuth')} />
        </UQRow>

        <UQGroup>History</UQGroup>
        <UQRow first title="Payment history"><UQSeg label="Payment history" options={[{ value: 'rows', label: 'Rows' }, { value: 'empty', label: 'Empty' }, { value: 'error', label: 'Error' }]} value={tw.history} onChange={set('history')} /></UQRow>

      </div>
    </div>
  );
}

Object.assign(window, { TULogoCtx, TUBrandLogo, TUCountryPill, TUMethodBadge, TUBrandPanel, TUPopularGrid, TUBrandPreview, TUFlowHead, TUHistoryModal, TUFlowsPanel, tuPrintReceipt });
