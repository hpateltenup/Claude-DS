// Rail, Topbar, Cart — Tailwind utility version
const { useState, useEffect, useMemo, useRef } = React;

// Cart group iconography (mirrors the Cart Options exploration — Option B).
const CART_CHEV = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>;
const CART_TRASH = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>;
const CART_BASKET = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l3-5M19 9l-3-5"/><path d="M2 9h20l-1.4 9.3a2 2 0 01-2 1.7H5.4a2 2 0 01-2-1.7z"/><path d="M9 13v3M15 13v3"/></svg>;

// Cart categories — items roll up under these collapsible groups.
const CART_CATS = {
  account:    { label: 'Account',     tile: 'bg-qp-sage/15',             fg: 'text-qp-sage',    icon: Icon.users },
  activation: { label: 'Activation',  tile: 'bg-qp-yellow/15',           fg: 'text-[#8A6A00]',  icon: Icon.activate },
  service:    { label: 'Services',    tile: 'bg-[rgba(185,35,29,0.10)]', fg: 'text-qp-red',     icon: Icon.receipt },
  device:     { label: 'Devices',     tile: 'bg-qp-moss/10',             fg: 'text-qp-moss',    icon: Icon.phone },
  accessory:  { label: 'Accessories', tile: 'bg-qp-yellow/15',           fg: 'text-[#8A6A00]',  icon: Icon.box },
  protection: { label: 'Protection',  tile: 'bg-qp-sage/15',             fg: 'text-qp-sage',    icon: Icon.shield },
};
const CART_ORDER = ['account', 'activation', 'service', 'device', 'accessory', 'protection'];
// Derive a category from an item. Flows can set `cat` directly; otherwise
// SIM cards are accessories and everything else is a wireless service.
// One total function for Cart, app.jsx and PayDrawer. The $0.99 carrier fee and
// 7% tax skip GenMobile / Charter lines and any line flagged meta.noTax / meta.noCarrierFee.
function cartTotals(items) {
  const billable = items.filter((i) => !i.info && typeof i.price === 'number');
  const legacyFree = (i) => !!(i.meta && (i.meta.genmobile || i.meta.charter));
  const taxable = billable.filter((i) => !legacyFree(i) && !(i.meta && i.meta.noTax));
  const feeLines = billable.filter((i) => !legacyFree(i) && !(i.meta && i.meta.noCarrierFee));
  const subtotal = billable.reduce((s, i) => s + i.price, 0);
  const taxBase = taxable.reduce((s, i) => s + i.price, 0);
  const fees = feeLines.length ? +(feeLines.length * 0.99).toFixed(2) : 0;
  const tax = +(taxBase * 0.07).toFixed(2);
  return { billable, subtotal, fees, tax, total: +(subtotal + fees + tax).toFixed(2) };
}
// GenMobile lines prefix their sub-label with the legacy sale type.
const cartSubOf = (it) => (it.meta && it.meta.genmobile ? `${it.meta.genmobile.saleType} · ${it.sub}` : it.sub);

function cartCatOf(it) {
  if (it.cat) return it.cat;
  if (it.icon === Icon.sim) return 'accessory';
  return 'service';
}

// SmartPay financing eligibility. A line can be financed when it's a billable
// good in a financeable category (device / activation / protection), unless a
// flow explicitly opts it in/out via `sp`.
const SP_FINANCE_CATS = ['device', 'activation', 'protection'];
function spEligible(it) {
  if (it.info || typeof it.price !== 'number') return false;
  if (it.sp === false) return false;
  return it.sp === true || SP_FINANCE_CATS.includes(cartCatOf(it));
}
// Larger Yes/No financing toggle (Option L).
function SPToggleLg({ on, onChange }) {
  return (
    <div className="inline-flex rounded-lg border border-border-soft overflow-hidden h-8 flex-shrink-0">
      <button onClick={() => onChange(true)} aria-pressed={on}
        className={'px-3.5 text-[11.5px] font-bold uppercase tracking-wider transition-colors ' + (on ? 'bg-qp-sage text-white' : 'text-text-3 hover:text-text-1')}>Yes</button>
      <button onClick={() => onChange(false)} aria-pressed={!on}
        className={'px-3.5 text-[11.5px] font-bold uppercase tracking-wider transition-colors border-l border-border-soft ' + (!on ? 'bg-surface-2 text-text-1' : 'text-text-3 hover:text-text-1')}>No</button>
    </div>
  );
}
const SP_SHIELD = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/><path d="M8.5 12l2.5 2.5L16 9"/></svg>;


function Rail({ active, onNav }) {
  const [cog, setCog] = useState(false);
  const cogRef = useRef(null);
  useEffect(() => {
    if (!cog) return;
    const away = (e) => { if (cogRef.current && !cogRef.current.contains(e.target)) setCog(false); };
    const esc = (e) => { if (e.key === 'Escape') setCog(false); };
    document.addEventListener('mousedown', away);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', esc); };
  }, [cog]);
  const items = [
    { id: 'home',      label: t[window.LANG || 'en'].home,         icon: Icon.home },
    { id: 'orders',    label: 'Pending Orders',                    icon: Icon.receipt },
    { id: 'invoices',  label: 'Invoices',                          icon: Icon.card },
    { id: 'transactions', label: 'Transactions',                   icon: Icon.history },
    { id: 'inventory', label: t[window.LANG || 'en'].invTitle,     icon: Icon.inventory },
    { id: 'sales',     label: t[window.LANG || 'en'].sales,        icon: Icon.sales },
    { id: 'customers', label: t[window.LANG || 'en'].customers,    icon: Icon.users },
    { id: 'reports',   label: t[window.LANG || 'en'].reports,      icon: Icon.reports },
  ];
  return (
    <nav className="row-span-2 col-start-1 row-start-1 bg-qp-black text-qp-offwhite flex flex-col items-center py-3.5 gap-1 w-[72px]">
      <div className="w-11 flex flex-col items-center gap-1 mb-3" title="Qpay WQ7">
        <img src="brand/qpay-mark-white.png" alt="" className="h-[30px] w-auto object-contain" />
        <img src="brand/qpay-wq7-wordmark-white.png" alt="Qpay WQ7" className="w-[42px] h-auto object-contain" />
      </div>
      {items.map(it => (
        <button key={it.id}
          className={
            'w-12 h-12 grid place-items-center rounded-xl transition-colors ' +
            (active === it.id
              ? 'bg-white/10 text-white'
              : 'text-white/55 hover:bg-white/5 hover:text-white')
          }
          onClick={() => onNav(it.id)} title={it.label}>
          <span className="w-[22px] h-[22px] inline-flex">{it.icon}</span>
        </button>
      ))}
      <div className="flex-1" />
      <div className="relative" ref={cogRef}>
        <button onClick={() => setCog(v => !v)} aria-haspopup="menu" aria-expanded={cog}
          className={'w-12 h-12 grid place-items-center rounded-xl transition-colors ' + (cog || active === 'preferences' ? 'bg-white/10 text-white' : 'text-white/55 hover:bg-white/5 hover:text-white')}
          title={t[window.LANG || 'en'].settings}>
          <span className="w-[22px] h-[22px] inline-flex">{Icon.settings}</span>
        </button>
        {cog && (
          <div role="menu" className="absolute left-[calc(100%+8px)] bottom-0 w-[196px] bg-surface border border-border-soft rounded-xl shadow-qp-lg py-1.5 z-50 anim-in">
            <button role="menuitem" onClick={() => { setCog(false); onNav('preferences'); }}
              className="w-full flex items-center gap-2.5 px-3 h-10 text-left hover:bg-surface-2 transition-colors">
              <span className="w-4 h-4 inline-flex text-text-2 flex-shrink-0">{Icon.settings}</span>
              <span className="text-[13px] font-semibold text-text-1 truncate">User Preferences</span>
            </button>
            <div className="h-px bg-border-soft my-1.5" />
            <button role="menuitem" onClick={() => { setCog(false); onNav('logout'); }}
              className="w-full flex items-center gap-2.5 px-3 h-10 text-left text-qp-red hover:bg-[rgba(185,35,29,0.06)] transition-colors">
              <span className="w-4 h-4 inline-flex flex-shrink-0"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg></span>
              <span className="text-[13px] font-semibold truncate">Log out</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

function Topbar({ lang, setLang, theme, setTheme, tr }) {
  return (
    <header className="col-start-2 row-start-1 h-14 bg-surface border-b border-border-soft flex items-center px-5 gap-4 shadow-qp-sm whitespace-nowrap">
      <div className="flex items-center gap-1.5 text-xs text-text-2 whitespace-nowrap">
        <span className="w-3.5 h-3.5 inline-flex">{Icon.store}</span>
        <strong className="text-text-1 font-semibold">{tr.store}</strong>
      </div>
      <div className="w-px h-5 bg-border-soft" />
      <div className="text-xs text-text-2 whitespace-nowrap">{tr.branch}: <strong className="text-text-1 font-semibold">#74002222</strong></div>
      <div className="w-px h-5 bg-border-soft" />
      <div className="text-xs text-text-2 whitespace-nowrap">{tr.cashier}: <strong className="text-text-1 font-semibold">M. Alvarez</strong></div>

      <div className="flex-1" />

      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-qp-sage bg-qp-sage/10 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-qp-sage shadow-[0_0_0_3px_rgba(22,139,106,0.18)]" />
        {tr.online}
      </div>

      <div role="tablist" className="flex bg-surface-2 border border-border-soft rounded-full p-0.5 text-[11px] font-semibold">
        {['en', 'es'].map(l => (
          <button key={l}
            onClick={() => setLang(l)}
            className={
              'px-2.5 py-1 rounded-full transition-colors ' +
              (lang === l ? 'bg-text-1 text-bg' : 'text-text-2 hover:text-text-1')
            }>
            {l.toUpperCase()}
          </button>
        ))}
      </div>

      <button
        className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors"
        title={theme === 'dark' ? 'Light' : 'Dark'}
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
        <span className="w-[18px] h-[18px] inline-flex">{theme === 'dark' ? Icon.sun : Icon.moon}</span>
      </button>
      <button className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors" title="Notifications">
        <span className="w-[18px] h-[18px] inline-flex">{Icon.bell}</span>
      </button>
    </header>
  );
}

function Cart({ items, tr, onCharge, onRemove, onClear, spApproval = null, onSpApproval, onAddInventory, onCollapse, headerV3 }) {
  // Info rows (account details, IMEI, ZIP) carry no price and don't bill.
  const { billable, subtotal, fees, tax, total } = cartTotals(items);
  const fmt = (n) => '$' + n.toFixed(2);

  const [open, setOpen] = useState({});
  const [editing, setEditing] = useState(false);
  const isOpen = (key) => open[key] ?? true;

  // SmartPay financing — drawer flow (Option 2): eligibility soft-check, then
  // the lease drawer. Lines only read as leased once the lease is active.
  const sp = useSmartPayLease({ items, eligibleOf: spEligible, initialApproval: spApproval, onApprove: onSpApproval });
  const spShown = items.some((it) => spEligible(it)) || sp.approved;
  const spItemOn = (idx) => sp.leasedIdx.has(idx);
  const financedTotal = sp.active ? sp.financedTotal : 0;
  const dueToday = +(total - financedTotal).toFixed(2);

  // Group items into fixed-order categories, preserving each item's original
  // index so onRemove still targets the right entry.
  const groups = CART_ORDER
    .map((cat) => ({ cat, rows: items.map((it, idx) => ({ it, idx })).filter((x) => cartCatOf(x.it) === cat) }))
    .filter((g) => g.rows.length)
    .flatMap((g) => {
      if (g.cat !== 'activation' || !g.rows.some((r) => r.it.group)) return [{ key: g.cat, cat: g.cat, rows: g.rows }];
      const byGroup = new Map();
      const plain = [];
      g.rows.forEach((r) => {
        if (!r.it.group) { plain.push(r); return; }
        if (!byGroup.has(r.it.group)) byGroup.set(r.it.group, []);
        byGroup.get(r.it.group).push(r);
      });
      const out = [...byGroup.entries()].map(([label, rows]) => ({ key: 'act:' + label, cat: g.cat, label, rows }));
      if (plain.length) out.push({ key: g.cat, cat: g.cat, rows: plain });
      return out;
    });

  // Bulk checkout (e.g. Cricket Activation adding several lines at once)
  // should land with every line collapsed except the last one added.
  const prevActGroupKeys = useRef([]);
  useEffect(() => {
    const actKeys = groups.filter((g) => g.key.startsWith('act:')).map((g) => g.key);
    const added = actKeys.filter((k) => !prevActGroupKeys.current.includes(k));
    if (added.length >= 1) {
      setOpen((s) => {
        const n = { ...s };
        actKeys.forEach((k) => { n[k] = false; });
        n[added[added.length - 1]] = true;
        return n;
      });
    }
    prevActGroupKeys.current = actKeys;
  }, [items]);

  return (
    <aside id="qpay-cart" tabIndex={-1} aria-label="Cart" className="w-[360px] flex flex-col bg-surface border-l border-border-soft outline-none">
      {spShown && sp.drawers}
      {headerV3 ? (
      <div className="pl-3 pr-4 py-3 border-b border-border-soft flex items-center gap-2">
        {onCollapse && (
          <button onClick={onCollapse} aria-label="Collapse cart" title="Collapse cart"
            className="w-8 h-8 grid place-items-center rounded-md text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        )}
        <span className="w-[18px] h-[18px] inline-flex text-text-2 ml-0.5" role="img" aria-label={tr.cart}>{CART_BASKET}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-text-3 tabular-nums">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
        {sp.active && sp.financedCount > 0 && <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/12 px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SP_SHIELD}</span>SmartPay</span>}
        <div className="flex-1" />
        <button onClick={onAddInventory} aria-label="Add inventory" title="Add inventory"
          className="w-8 h-8 grid place-items-center rounded-md text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors">
          <span className="w-4 h-4 inline-flex">{Icon.inventory}</span>
        </button>
        {items.length > 0 && (
          <button onClick={() => setEditing((e) => !e)} aria-label={editing ? 'Done editing' : 'Edit cart'} title={editing ? 'Done' : 'Edit cart'}
            className={'w-8 h-8 grid place-items-center rounded-md transition-colors ' + (editing ? 'text-qp-red bg-[rgba(185,35,29,0.10)]' : 'text-text-2 hover:text-text-1 hover:bg-surface-2')}>
            <span className="w-4 h-4 inline-flex">{editing ? Icon.check : Icon.edit}</span>
          </button>
        )}
      </div>
      ) : (
      <div className="px-5 py-4 border-b border-border-soft flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-[18px] h-[18px] inline-flex text-text-2">{CART_BASKET}</span>
          <h3 className="text-base font-bold tracking-tight-2 text-text-1">{tr.cart}</h3>
          {sp.active && sp.financedCount > 0 && <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/12 px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SP_SHIELD}</span>SmartPay</span>}
        </div>
        <div className="flex items-center gap-1.5">
        <button onClick={onAddInventory} aria-label="Add inventory" title="Add inventory"
          className="w-8 h-8 grid place-items-center rounded-md border border-border-soft text-text-2 hover:text-qp-red hover:border-[rgba(185,35,29,0.28)] hover:bg-surface-2 transition-colors">
          <span className="w-4 h-4 inline-flex">{Icon.inventory}</span>
        </button>
        {items.length > 0 ? (
          <button
            onClick={() => setEditing((e) => !e)}
            aria-label={editing ? 'Done editing' : 'Edit cart'}
            className={'flex items-center gap-1.5 rounded-md px-2 py-1 -mr-2 transition-colors ' +
              (editing ? 'text-qp-red bg-[rgba(185,35,29,0.10)]' : 'text-text-2 hover:text-text-1 hover:bg-surface-2')}>
            <span className="w-3.5 h-3.5 inline-flex">{editing ? Icon.check : Icon.edit}</span>
            <span className="text-[11px] font-semibold uppercase tracking-wider">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-text-3 uppercase tracking-wider">0 items</span>
        )}
        {onCollapse && (
          <button onClick={onCollapse} aria-label="Collapse cart" title="Collapse cart"
            className="w-8 h-8 ml-2 grid place-items-center rounded-md text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        )}
        </div>
      </div>
      )}

      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {items.length === 0 ? (
          <div className="h-full grid place-items-center text-center text-xs text-text-3 px-6">
            <div>
              <div className="w-12 h-12 mx-auto mb-3 text-text-3 opacity-50">{Icon.cart}</div>
              <div className="font-semibold text-text-2 mb-1">{tr.cartEmpty}</div>
              <div>{tr.cartEmptySub}</div>
            </div>
          </div>
        ) : groups.map(({ cat, key, label, rows }) => {
          const c = CART_CATS[cat];
          const priced = rows.filter((r) => !r.it.info && typeof r.it.price === 'number');
          const sub = priced.reduce((s, r) => s + r.it.price, 0);
          const o = isOpen(key);
          return (
            <div key={key} className="border-b border-border-soft last:border-0">
              <button
                onClick={() => setOpen((s) => ({ ...s, [key]: !o }))}
                className="w-full flex items-center gap-2 py-2.5 text-left">
                <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CART_CHEV}</span>
                <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{label || c.label}</span>
                <span className="w-9" />
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? fmt(sub) : ''}</span>
              </button>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-[50px] pb-1.5">
                    {rows.map(({ it, idx }, i) => {
                      const info = it.info || typeof it.price !== 'number';
                      const field = info || it.asField;
                      // Option H: account/info fields are not individually
                      // removable; every other line gets a full-width bar.
                      const removable = !info;
                      const on = spItemOn(idx);
                      return (
                      <React.Fragment key={idx}>
                      <div className={`acc-row group relative flex items-center gap-2 ${field ? 'py-1' : 'py-1.5'}`}
                        style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                        {field ? (
                          <>
                            <span className="text-[12px] font-normal text-text-2 w-[90px] flex-shrink-0 truncate" title={cartSubOf(it)}>{cartSubOf(it)}</span>
                            <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right" title={it.title}>{it.title}</span>
                            {info && it.note && <span className="text-[12px] font-mono tabular-nums text-text-2 flex-shrink-0 whitespace-nowrap">{it.note}</span>}
                            {!info && <span className={`text-[12px] font-mono tabular-nums flex-shrink-0 inline-flex items-center gap-1.5 ${on ? 'text-qp-sage font-semibold' : 'text-text-1 font-normal'}`}>{on && <span className="text-[9.5px] font-bold uppercase tracking-[0.04em] bg-qp-sage/[0.12] text-qp-sage px-1.5 py-0.5 rounded-full">Leased</span>}{fmt(it.price)}</span>}
                          </>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12px] font-semibold text-text-1 truncate leading-tight">{it.title}</div>
                              <div className="text-[10px] text-text-2 truncate" title={cartSubOf(it)}>{cartSubOf(it)}</div>
                            </div>
                            <span className="w-9 flex justify-end">{it.qty > 1 && <span className="text-[11px] font-mono tabular-nums text-text-2 bg-surface-2 border border-border-soft rounded px-1.5 py-0.5">×{it.qty}</span>}</span>
                            <div className={`text-[12px] font-bold font-mono tabular-nums text-right inline-flex items-center justify-end gap-1.5 ${on ? 'text-qp-sage' : 'text-text-1 w-[56px]'}`}>{on && <span className="text-[9.5px] font-bold uppercase tracking-[0.04em] bg-qp-sage/[0.12] text-qp-sage px-1.5 py-0.5 rounded-full">Leased</span>}{fmt(it.price)}</div>
                          </>
                        )}
                      </div>
                      {editing && removable && (
                        <button
                          onClick={() => onRemove(idx)}
                          aria-label={`Remove ${it.title}`}
                          className="w-full mt-1 mb-1.5 h-11 rounded-xl border border-border-soft text-text-2 hover:text-qp-red hover:border-qp-red/40 hover:bg-qp-red/5 transition-all flex items-center justify-center gap-1.5 text-[11px] font-semibold">
                          <span className="w-3.5 h-3.5 inline-flex">{CART_TRASH}</span>{tr.remove || 'Remove'}
                        </button>
                      )}
                      </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-4 border-t border-border-soft">
        {spShown && sp.control}
        <div className="space-y-1 mb-3.5">
          <div className="flex justify-between text-[12px] text-text-2"><span className="whitespace-nowrap">{tr.subtotal}</span><span className="font-mono tabular-nums">{fmt(subtotal)}</span></div>
          {fees > 0 && <div className="flex justify-between text-[12px] text-text-2"><span className="whitespace-nowrap">{tr.fees}</span><span className="font-mono tabular-nums">{fmt(fees)}</span></div>}
          {tax > 0 && <div className="flex justify-between text-[12px] text-text-2"><span className="whitespace-nowrap">{tr.tax} (7%)</span><span className="font-mono tabular-nums">{fmt(tax)}</span></div>}
          {financedTotal > 0 && (
            <div className="flex justify-between text-[12px] text-qp-sage font-semibold"><span className="inline-flex items-center gap-1 whitespace-nowrap"><span className="w-3 h-3 inline-flex">{SP_SHIELD}</span>Financed by SmartPay</span><span className="font-mono tabular-nums">−{fmt(financedTotal)}</span></div>
          )}
          <div className="flex justify-between text-[16px] font-bold text-text-1 pt-2 border-t border-border-soft mt-2"><span className="whitespace-nowrap">{financedTotal > 0 ? 'Due today' : tr.total}</span><span className="font-mono tabular-nums">{fmt(dueToday)}</span></div>
        </div>
        <button
          onClick={onCharge}
          disabled={!items.length}
          className="w-full h-[52px] rounded-xl bg-qp-red text-white text-sm font-bold tracking-tight-2 shadow-qp-btn hover:brightness-95 active:translate-y-px disabled:bg-border-strong disabled:text-text-3 disabled:shadow-none disabled:cursor-not-allowed transition-all">
          {tr.charge} · {fmt(dueToday)}
        </button>
        {items.length > 0 && (
          <button
            onClick={() => { sp.reset(); onClear(); }}
            className="w-full mt-2 h-10 rounded-xl text-[12px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">
            {tr.clear}
          </button>
        )}
      </div>
    </aside>
  );
}

Object.assign(window, { Rail, Topbar, Cart, CART_BASKET, cartTotals, cartSubOf });
