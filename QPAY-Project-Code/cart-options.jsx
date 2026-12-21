// Cart explorations — A / B / C. The POS now sells devices and accessories
// alongside wireless services, so the cart needs to carry a mixed basket
// (service payment + phones + accessories + protection) and stay legible as
// the line count grows. Mocked against the real tokens at the cart's true
// 380px width. Option B is interactive (collapsible category groups).

// ── Demo baskets ─────────────────────────────────────────────────────
const CAT = {
  account:    { tile: 'bg-qp-sage/15',             fg: 'text-qp-sage',    icon: Icon.users,    label: 'Account' },
  activation: { tile: 'bg-qp-yellow/20',           fg: 'text-[#8A6A00]',  icon: Icon.activate, label: 'Activation' },
  service:    { tile: 'bg-[rgba(185,35,29,0.10)]', fg: 'text-qp-red',     icon: Icon.receipt,  label: 'Services' },
  device:     { tile: 'bg-qp-moss/10',             fg: 'text-qp-moss',    icon: Icon.phone,    label: 'Devices' },
  accessory:  { tile: 'bg-qp-yellow/20',           fg: 'text-[#8A6A00]',  icon: Icon.box,      label: 'Accessories' },
  protection: { tile: 'bg-qp-sage/15',             fg: 'text-qp-sage',    icon: Icon.shield,   label: 'Protection' },
};

const ITEMS = [
  { cat: 'service',    title: 'AT&T Service Payment', sub: '(305) 555-0182',   price: 103.75 },
  { cat: 'device',     title: 'Samsung Galaxy A15',           sub: '128 GB · Blue',    price: 189.00, qty: 1 },
  { cat: 'device',     title: 'Schok Volt SV55',              sub: 'Unlocked',         price: 59.99,  qty: 1 },
  { cat: 'accessory',  title: 'Anker 20W USB-C Charger',      sub: 'PowerPort III',    price: 24.99,  qty: 1 },
  { cat: 'accessory',  title: 'Tempered Glass Protector',     sub: '9H · Galaxy A15',  price: 14.99,  qty: 2 },
  { cat: 'accessory',  title: 'Braided USB-C Cable',          sub: '6 ft · Black',     price: 12.99,  qty: 1 },
  { cat: 'protection', title: 'Device Protection',            sub: '12 mo · $7.99/mo', price: 7.99 },
];

// Activation order — Account (info, no charge) + Activation (plan & SIM billed).
const ACT_ITEMS = [
  { cat: 'account',    title: 'John',              sub: 'First name', info: true },
  { cat: 'account',    title: 'Smith',             sub: 'Last name',  info: true },
  { cat: 'account',    title: 'john@example.com',  sub: 'Email',      info: true },
  { cat: 'account',    title: '(305) 555-0123',    sub: 'Phone',      info: true },
  { cat: 'account',    title: '123 Main St, Miami, FL 33135', sub: 'Address', info: true },
  { cat: 'activation', title: 'AT&T · Unlimited Starter', sub: 'Plan', price: 25.00, asField: true },
  { cat: 'activation', title: '8901 4104 1234 5678 90', sub: 'SIM',  info: true },
  { cat: 'activation', title: '35 384123 456789 0',      sub: 'IMEI', info: true },
  { cat: 'activation', title: '33135',                   sub: 'Service ZIP', info: true },
  { cat: 'service',    title: 'AT&T Service Payment',    sub: '(305) 555-0182', price: 50.00 },
  { cat: 'device',     title: 'Samsung Galaxy A15',      sub: '128 GB · Blue',  price: 189.00, qty: 1 },
  { cat: 'accessory',  title: 'Anker 20W USB-C Charger', sub: 'PowerPort III',  price: 24.99, qty: 1 },
  { cat: 'accessory',  title: 'Tempered Glass Protector', sub: '9H · Galaxy A15', price: 14.99, qty: 2 },
];

const GROUP_ORDER = ['account', 'activation', 'service', 'device', 'accessory', 'protection'];
const isInfo = (it) => it.info || typeof it.price !== 'number';
const line = (it) => +(it.price * (it.qty || 1)).toFixed(2);
const money = (n) => '$' + n.toFixed(2);

// ── Shared chrome ────────────────────────────────────────────────────
function CatTile({ cat, size = 38, icon }) {
  const c = CAT[cat];
  return (
    <div className={`grid place-items-center rounded-lg flex-shrink-0 ${c.tile} ${c.fg}`} style={{ width: size, height: size }}>
      <span className="inline-flex" style={{ width: size * 0.5, height: size * 0.5 }}>{icon || c.icon}</span>
    </div>
  );
}

function Qty({ n }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-border-soft bg-surface-2 h-7 overflow-hidden">
      <span className="w-7 h-7 grid place-items-center text-text-3">−</span>
      <span className="w-6 text-center text-[12px] font-bold font-mono tabular-nums text-text-1">{n}</span>
      <span className="w-7 h-7 grid place-items-center text-text-3">+</span>
    </div>
  );
}

function RemoveX() {
  return (
    <span className="w-6 h-6 grid place-items-center rounded-md text-text-3 opacity-0 group-hover:opacity-100 hover:bg-qp-red/10 hover:text-qp-red transition-all flex-shrink-0">
      <span className="w-3.5 h-3.5 inline-flex">{Icon.close}</span>
    </span>
  );
}

function CartHeader({ title = 'Cart', count = ITEMS.length, accessory, icon = BAG, trailing, countInline = false, showCount = true }) {
  const countBadge = <span className="text-[11px] font-semibold text-text-3 uppercase tracking-wider">{count} items</span>;
  return (
    <div className="px-5 py-4 border-b border-border-soft flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-2.5">
        <span className="w-[18px] h-[18px] inline-flex text-text-2">{icon}</span>
        <h3 className="text-base font-bold tracking-tight-2 text-text-1">{title}</h3>
        {countInline && showCount && countBadge}
        {accessory}
      </div>
      <div className="flex items-center gap-3">
        {trailing}
        {!countInline && showCount && countBadge}
      </div>
    </div>
  );
}

function CartFooter({ cta = 'Charge', items = ITEMS }) {
  const billable = items.filter((i) => !isInfo(i));
  const subtotal = +billable.reduce((s, i) => s + line(i), 0).toFixed(2);
  const tax = +(subtotal * 0.07).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);
  return (
    <div className="px-5 py-4 border-t border-border-soft flex-shrink-0">
      <div className="space-y-1 mb-3.5">
        <Row label="Subtotal" value={money(subtotal)} />
        <Row label="Tax (7%)" value={money(tax)} />
        <div className="flex justify-between text-[16px] font-bold text-text-1 pt-2 border-t border-border-soft mt-2">
          <span>Total</span><span className="font-mono tabular-nums">{money(total)}</span>
        </div>
      </div>
      <div className="w-full h-[52px] rounded-xl bg-qp-red text-white text-sm font-bold tracking-tight-2 shadow-qp-btn grid place-items-center px-3">
        <span className="whitespace-nowrap">{cta} · {money(total)}</span>
      </div>
      <div className="w-full mt-2 h-9 rounded-xl text-[12px] font-semibold text-text-2 grid place-items-center">Clear</div>
    </div>
  );
}
function Row({ label, value }) {
  return (
    <div className="flex justify-between text-[12px] text-text-2">
      <span>{label}</span><span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}

function CartFrame({ children }) {
  return (
    <div className="w-full h-full flex" style={{ background: 'var(--bg, #F6F4F0)' }}>
      <div className="flex-1" />
      <aside className="w-[380px] flex flex-col bg-surface border-l border-border-soft h-full">{children}</aside>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION A — Refined flat list. Every line gets a category tile, a chip,
// and (for physical goods) a qty stepper. One uninterrupted scroll.
// ─────────────────────────────────────────────────────────────────────
function FlatCart() {
  return (
    <CartFrame>
      <CartHeader />
      <div className="flex-1 overflow-y-auto scroll-thin px-3 py-2">
        {ITEMS.map((it, i) => {
          const goods = it.cat === 'device' || it.cat === 'accessory';
          return (
            <div key={i} className="group flex items-start gap-3 px-3 py-3 rounded-xl hover:bg-surface-2">
              <CatTile cat={it.cat} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="text-[13px] font-semibold text-text-1 truncate">{it.title}</div>
                </div>
                <div className="text-[11px] text-text-2 truncate">{it.sub}</div>
                <div className="mt-2 flex items-center gap-2">
                  {goods ? <Qty n={it.qty} /> : (
                    <span className={`text-[9px] font-bold uppercase tracking-[0.07em] px-1.5 py-0.5 rounded ${CAT[it.cat].tile} ${CAT[it.cat].fg}`}>{CAT[it.cat].label}</span>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <RemoveX />
                <div className="text-[13px] font-bold text-text-1 font-mono tabular-nums">{money(line(it))}</div>
              </div>
            </div>
          );
        })}
      </div>
      <CartFooter />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION B — Collapsible category groups. Items roll up under Wireless /
// Devices / Accessories / Protection headers, each showing a count + group
// subtotal. Click a header to collapse it. Interactive.
// ─────────────────────────────────────────────────────────────────────
function GroupedCart({ trashUnder = 'chevron', removeToggle = false, items = ITEMS }) {
  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.filter((i) => i.cat === cat) }))
    .filter((g) => g.rows.length);
  // Accessories starts collapsed in the mixed basket to show both states.
  const [open, setOpen] = React.useState({ accessory: false });
  const isOpen = (cat) => open[cat] ?? true;
  // Option B: dustbins stay hidden until the cashier enters "remove" mode
  // via the header toggle. Option A (removeToggle=false) always shows them.
  const [editing, setEditing] = React.useState(false);
  const showTrash = removeToggle ? editing : true;
  // Trash sits either under the chevron (left edge) or under the category
  // icon (one column in). Item content indents to clear it either way.
  const padCls = trashUnder === 'icon' ? 'pl-[50px]' : 'pl-7';
  const trashLeft = trashUnder === 'icon' ? '-left-8' : '-left-[35px]';

  const editBtn = removeToggle ? (
    <button
      onClick={() => setEditing((e) => !e)}
      aria-label={editing ? 'Done editing' : 'Edit cart'}
      className={'flex items-center gap-1.5 rounded-md px-2 py-1 -mr-2 transition-colors ' +
        (editing ? 'text-qp-red bg-qp-red/10' : 'text-text-2 hover:text-text-1 hover:bg-surface-2')}>
      <span className="w-3.5 h-3.5 inline-flex">{editing ? Icon.check : Icon.edit}</span>
      <span className="text-[11px] font-semibold uppercase tracking-wider">{items.length} items</span>
    </button>
  ) : null;

  return (
    <CartFrame>
      <CartHeader icon={BASKET} trailing={editBtn} showCount={!removeToggle} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const priced = rows.filter((r) => !isInfo(r));
          const sub = +priced.reduce((s, r) => s + line(r), 0).toFixed(2);
          const o = isOpen(cat);
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <button
                onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))}
                className="w-full flex items-center gap-2 py-2.5 text-left">
                <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                <span className="w-9" />
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
              </button>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className={`${padCls} pb-1.5`}>
                  {rows.map((it, i) => {
                    const goods = it.cat === 'device' || it.cat === 'accessory';
                    const info = isInfo(it);
                    const field = info || it.asField;
                    return (
                      <div key={i} className={`acc-row group relative flex items-center gap-2 ${field ? 'py-1' : 'py-1.5'}`}
                        style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                        {showTrash && (
                        <button className={`absolute ${trashLeft} top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red active:bg-qp-red/15 transition-all`} aria-label="Remove item">
                          <span className="w-4 h-4 inline-flex">{TRASH}</span>
                        </button>
                        )}
                        {field ? (
                          <>
                            <span className="text-[12px] font-normal text-text-2 w-[90px] flex-shrink-0 truncate">{it.sub}</span>
                            <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                            {!info && <span className="text-[12px] font-normal text-text-1 font-mono tabular-nums flex-shrink-0">{money(line(it))}</span>}
                          </>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <div className={`text-[12px] ${it.cat === 'activation' ? 'font-normal' : 'font-semibold'} text-text-1 truncate leading-tight`}>{it.title}</div>
                              {it.sub && <div className="text-[10px] text-text-2 truncate">{it.sub}</div>}
                            </div>
                            <span className="w-9 flex justify-end">{goods && it.qty > 1 && <span className="text-[11px] font-mono tabular-nums text-text-2 bg-surface-2 border border-border-soft rounded px-1.5 py-0.5">×{it.qty}</span>}</span>
                            <div className={`text-[12px] ${it.cat === 'activation' ? 'font-normal' : 'font-bold'} text-text-1 font-mono tabular-nums w-[56px] text-right`}>{money(line(it))}</div>
                          </>
                        )}
                      </div>
                    );
                  })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <CartFooter items={items} />
    </CartFrame>
  );
}
const CHEV = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>;
const TRASH = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>;
const BAG = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 7h12l1 13a1 1 0 01-1 1H6a1 1 0 01-1-1z"/><path d="M9 7V5a3 3 0 016 0v2"/></svg>;
const BASKET = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l3-5M19 9l-3-5"/><path d="M2 9h20l-1.4 9.3a2 2 0 01-2 1.7H5.4a2 2 0 01-2-1.7z"/><path d="M9 13v3M15 13v3"/></svg>;

// ─────────────────────────────────────────────────────────────────────
// OPTION C — Compact, scan-first. A scan/add bar up top (devices &
// accessories enter by barcode), then dense single-line rows that pack
// many items into view without scrolling. Tile + qty + price on one line.
// ─────────────────────────────────────────────────────────────────────
function CompactCart() {
  return (
    <CartFrame>
      <CartHeader icon={BASKET} />
      <div className="px-3 pt-3 flex-shrink-0">
        <div className="flex items-center gap-2 h-9 px-3 rounded-lg bg-surface-2 border border-border-soft">
          <span className="w-4 h-4 inline-flex text-text-3">{Icon.barcode}</span>
          <span className="text-[12px] text-text-3 flex-1">Scan or search to add an item…</span>
          <kbd className="text-[10px] font-mono font-semibold text-text-3 bg-surface border border-border-soft rounded px-1.5 py-0.5">⌘K</kbd>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-3 py-2">
        {ITEMS.map((it, i) => {
          const goods = it.cat === 'device' || it.cat === 'accessory';
          return (
            <div key={i} className="group flex items-center gap-2.5 px-2 py-2 border-b border-border-soft/70 last:border-0">
              <CatTile cat={it.cat} size={28} />
              <div className="flex-1 min-w-0">
                <div className="text-[12.5px] font-semibold text-text-1 truncate leading-tight">{it.title}</div>
                <div className="text-[10.5px] text-text-2 truncate">{it.sub}</div>
              </div>
              {goods ? (
                <span className="text-[11px] font-mono tabular-nums text-text-2 bg-surface-2 border border-border-soft rounded px-1.5 py-0.5">×{it.qty}</span>
              ) : null}
              <div className="text-[12.5px] font-bold text-text-1 font-mono tabular-nums w-[58px] text-right">{money(line(it))}</div>
              <RemoveX />
            </div>
          );
        })}
      </div>
      <CartFooter />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION D — Labeled accordion (per screenshot). Field-style rows with a
// red label + value + optional price. Remove rules differ by group:
//   • Account    → no delete (info only)
//   • Activation → ONE delete for the whole activation unit
//   • Service    → a delete per line
// Simplified footer: Total only, Submit order, Clear cart.
// ─────────────────────────────────────────────────────────────────────
const D_ITEMS = [
  { cat: 'account',    label: 'First name', value: 'John' },
  { cat: 'account',    label: 'Last name',  value: 'Doe' },
  { cat: 'account',    label: 'Email',      value: 'bute@mailinator.com' },
  { cat: 'account',    label: 'Phone',      value: '2222222222' },
  { cat: 'account',    label: 'Address',    value: 'Nulla modi proident, Miami, AL…' },
  { cat: 'activation', label: 'Plan',        value: 'AT&T · AT&T Data Onl…', price: 35.00 },
  { cat: 'activation', label: 'SIM',         value: 'eSIM' },
  { cat: 'activation', label: 'IMEI',        value: '889186188848437' },
  { cat: 'activation', label: 'Device',      value: 'iPhone 256GB', price: 200.00 },
  { cat: 'activation', label: 'Service ZIP', value: '22222' },
  { cat: 'activation', label: 'eSIM',        value: 'AT&T eSIM', price: 2.25 },
  { cat: 'service',    label: '(222) 222-222…', value: 'AT&T Service Paym…', price: 103.75 },
  { cat: 'service',    label: '(222) 222-222…', value: 'AT&T Change Plan',   price: 35.00 },
];

function LabeledFooter({ total, cta = 'Submit order' }) {
  return (
    <div className="px-5 py-4 border-t border-border-soft flex-shrink-0">
      <div className="flex justify-between items-baseline text-[17px] font-bold text-text-1 mb-3">
        <span>Total</span><span className="font-mono tabular-nums">{money(total)}</span>
      </div>
      <div className="w-full h-[52px] rounded-xl bg-qp-red text-white text-sm font-bold tracking-tight-2 shadow-qp-btn grid place-items-center px-3">
        <span className="whitespace-nowrap">{cta} · {money(total)}</span>
      </div>
      <button className="w-full mt-2 h-9 rounded-xl text-[12px] font-semibold text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors grid place-items-center">Clear cart</button>
    </div>
  );
}

function LabeledCart() {
  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: D_ITEMS.filter((i) => i.cat === cat) }))
    .filter((g) => g.rows.length);
  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const groupSub = (rows) => +rows.reduce((s, r) => s + (r.price || 0), 0).toFixed(2);
  const total = +D_ITEMS.reduce((s, r) => s + (r.price || 0), 0).toFixed(2);

  return (
    <CartFrame>
      <CartHeader count={D_ITEMS.length} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const sub = groupSub(rows);
          const o = isOpen(cat);
          const perRowDelete = cat === 'service';
          const groupDelete = cat === 'activation';
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <div className="w-full flex items-center gap-2 py-2.5 group/head">
                <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="flex items-center gap-2 flex-1 text-left min-w-0">
                  <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                  <span className={`w-6 h-6 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                  <span className="text-[13px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                </button>
                {sub > 0 && <span className="text-[13px] font-bold text-text-1 font-mono tabular-nums">{money(sub)}</span>}
                {groupDelete && (
                  <button className="w-7 h-7 grid place-items-center rounded-md text-text-3 opacity-0 group-hover/head:opacity-100 hover:bg-qp-red/10 hover:text-qp-red transition-all" aria-label="Remove activation">
                    <span className="w-4 h-4 inline-flex">{TRASH}</span>
                  </button>
                )}
              </div>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-7 pb-2">
                    {rows.map((it, i) => (
                      <div key={i} className="acc-row group/row flex items-center gap-2 py-1.5"
                        style={{ transitionDelay: o ? `${60 + i * 40}ms` : '0ms' }}>
                        <span className="text-[12.5px] text-qp-red w-[92px] flex-shrink-0 truncate">{it.label}</span>
                        <span className="flex-1 min-w-0 text-[12.5px] text-text-1 truncate text-right">{it.value}</span>
                        {typeof it.price === 'number' && <span className="text-[12.5px] font-bold text-text-1 font-mono tabular-nums flex-shrink-0">{money(it.price)}</span>}
                        {perRowDelete && (
                          <button className="w-6 h-6 grid place-items-center rounded-md text-text-3 opacity-0 group-hover/row:opacity-100 hover:bg-qp-red/10 hover:text-qp-red transition-all flex-shrink-0" aria-label="Remove item">
                            <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <CartFooter items={D_ITEMS} />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION E — Exact copy of Option B (GroupedCart) using the screenshot's
// content, with the delete rules: Account → none, Activation → ONE delete
// for the whole unit, Service → a delete per line.
// ─────────────────────────────────────────────────────────────────────
const E_ITEMS = [
  { cat: 'account',    title: 'John',                sub: 'First name', info: true },
  { cat: 'account',    title: 'Doe',                 sub: 'Last name',  info: true },
  { cat: 'account',    title: 'bute@mailinator.com', sub: 'Email',      info: true },
  { cat: 'account',    title: '2222222222',          sub: 'Phone',      info: true },
  { cat: 'account',    title: 'Nulla modi proident, Miami, AL…', sub: 'Address', info: true },
  { cat: 'activation', title: 'AT&T · AT&T Data Onl…', sub: 'Plan', price: 35.00, asField: true },
  { cat: 'activation', title: 'eSIM',                  sub: 'SIM',  info: true },
  { cat: 'activation', title: '889186188848437',       sub: 'IMEI', info: true },
  { cat: 'activation', title: 'iPhone 256GB',          sub: 'Device', price: 200.00, asField: true },
  { cat: 'activation', title: '22222',                 sub: 'Service ZIP', info: true },
  { cat: 'activation', title: 'AT&T eSIM',             sub: 'eSIM', price: 2.25, asField: true },
  { cat: 'service',    title: 'AT&T Service Paym…',    sub: '(222) 222-222…', price: 103.75 },
  { cat: 'service',    title: 'AT&T Change Plan',      sub: '(222) 222-222…', price: 35.00 },
];

function GroupedCartE({ items = E_ITEMS, deleteVariant = 'gutter' }) {
  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.filter((i) => i.cat === cat) }))
    .filter((g) => g.rows.length);
  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const hasActivation = items.some((i) => i.cat === 'activation');
  const deletableCount = items.filter((i) => i.cat === 'service').length + (hasActivation ? 1 : 0);

  return (
    <CartFrame>
      <CartHeader icon={BASKET} count={deletableCount} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const priced = rows.filter((r) => !isInfo(r));
          const sub = +priced.reduce((s, r) => s + line(r), 0).toFixed(2);
          const o = isOpen(cat);
          const perRowDelete = cat === 'service';
          const groupDelete = cat === 'activation';
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <div className="w-full flex items-center gap-2 py-2.5 group/head">
                <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="flex items-center gap-2 flex-1 text-left min-w-0">
                  <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                  <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                  <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                </button>
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
                {deleteVariant === 'header' && groupDelete && (
                  <button className="w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red transition-all" aria-label="Remove activation">
                    <span className="w-4 h-4 inline-flex">{TRASH}</span>
                  </button>
                )}
              </div>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-[50px] pb-1.5">
                  {rows.map((it, i) => {
                    const goods = it.cat === 'device' || it.cat === 'accessory';
                    const info = isInfo(it);
                    const field = info || it.asField;
                    const rowDelete = perRowDelete || (groupDelete && i === 0);
                    const gutterTrash = deleteVariant === 'gutter' && rowDelete;
                    const gutterPill = deleteVariant === 'gutterPill' && rowDelete;
                    const linkTrash = deleteVariant === 'link' && rowDelete;
                    const trailTrash = (deleteVariant === 'trailing' && rowDelete)
                      || (deleteVariant === 'header' && perRowDelete);
                    return (
                    <React.Fragment key={i}>
                      <div className={`acc-row group/row relative flex items-center gap-2 ${field ? 'py-1' : 'py-1.5'}`}
                        style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                        {gutterTrash && (
                          <button className="absolute -left-8 top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red active:bg-qp-red/15 transition-all" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                            <span className="w-4 h-4 inline-flex">{TRASH}</span>
                          </button>
                        )}
                        {gutterPill && (
                          <button className="absolute -left-[38px] top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center rounded-full bg-qp-red/8 text-qp-red hover:bg-qp-red/16 active:bg-qp-red/20 transition-all" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                            <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>
                          </button>
                        )}
                        {field ? (
                          <>
                            <span className="text-[12px] font-normal text-text-2 w-[90px] flex-shrink-0 truncate">{it.sub}</span>
                            <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                            {!info && <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums flex-shrink-0">{money(line(it))}</span>}
                          </>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12px] text-text-2 truncate leading-tight">{it.sub}</div>
                              <div className="text-[12px] font-semibold text-text-1 truncate">{it.title}</div>
                            </div>
                            <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{money(line(it))}</div>
                          </>
                        )}
                        {trailTrash && (
                          <button className="w-6 h-6 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red transition-all flex-shrink-0" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                            <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>
                          </button>
                        )}
                        {linkTrash && (
                          <button className="text-[11px] font-semibold text-qp-red/70 hover:text-qp-red transition-colors flex-shrink-0" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>Remove</button>
                        )}
                      </div>
                      {deleteVariant === 'barText' && perRowDelete && (
                        <button key={`bar-${i}`} className="w-full mt-1 mb-1.5 h-8 rounded-lg border border-border-soft text-text-2 hover:text-qp-red hover:border-qp-red/40 hover:bg-qp-red/5 transition-all flex items-center justify-center gap-1.5 text-[11px] font-semibold" aria-label="Remove item">
                          <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>Remove
                        </button>
                      )}
                      {deleteVariant === 'barTint' && perRowDelete && (
                        <button key={`bar-${i}`} className="w-full mt-1 mb-1.5 h-8 rounded-lg bg-qp-red/8 text-qp-red hover:bg-qp-red/14 transition-all flex items-center justify-center gap-1.5 text-[11px] font-bold" aria-label="Remove item">
                          <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>Remove
                        </button>
                      )}
                      {deleteVariant === 'barIcon' && perRowDelete && (
                        <button key={`bar-${i}`} className="w-full mt-0.5 mb-1 h-7 rounded-md text-text-3 hover:text-qp-red hover:bg-qp-red/6 transition-all grid place-items-center" aria-label="Remove item">
                          <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>
                        </button>
                      )}
                    </React.Fragment>
                    );
                  })}
                  {deleteVariant === 'barText' && groupDelete && (
                    <button className="w-full mt-1 mb-1.5 h-8 rounded-lg border border-border-soft text-text-2 hover:text-qp-red hover:border-qp-red/40 hover:bg-qp-red/5 transition-all flex items-center justify-center gap-1.5 text-[11px] font-semibold" aria-label="Remove activation">
                      <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>Remove activation
                    </button>
                  )}
                  {deleteVariant === 'barTint' && groupDelete && (
                    <button className="w-full mt-1 mb-1.5 h-8 rounded-lg bg-qp-red/8 text-qp-red hover:bg-qp-red/14 transition-all flex items-center justify-center gap-1.5 text-[11px] font-bold" aria-label="Remove activation">
                      <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>Remove activation
                    </button>
                  )}
                  {deleteVariant === 'barIcon' && groupDelete && (
                    <button className="w-full mt-0.5 mb-1 h-7 rounded-md text-text-3 hover:text-qp-red hover:bg-qp-red/6 transition-all grid place-items-center" aria-label="Remove activation">
                      <span className="w-3.5 h-3.5 inline-flex">{TRASH}</span>
                    </button>
                  )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <CartFooter items={items} />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION H-copy (base) + OPTION I (new) — SmartPay financing in the cart.
// Same cart chrome as the grouped options; the only additions are:
//   • a per-line "SmartPay Yes/No" toggle on financeable rows (device + plan)
//   • financed rows tint green + carry a small shield
//   • a green SmartPay summary block above the footer listing the financed
//     items against the customer's approval, with "Funds Available" remaining.
// Approval + lease concept mirrors the SmartPay Option-2 flow.
// ─────────────────────────────────────────────────────────────────────
const SP_ITEMS = [
  { cat: 'account',    title: 'John',               sub: 'First name', info: true },
  { cat: 'account',    title: 'Doe',                sub: 'Last name',  info: true },
  { cat: 'account',    title: 'john@example.com',   sub: 'Email',      info: true },
  { cat: 'activation', title: 'Simple Mobile · $25 Unlimited', sub: 'Plan · New Value Prop / 30 Days', price: 25.00, asField: true, sp: true },
  { cat: 'activation', title: 'eSIM',               sub: 'SIM',  info: true },
  { cat: 'activation', title: 'iPhone 16 · 128GB',  sub: 'Device · SN 100000190930619', price: 928.98, asField: true, sp: true },
  { cat: 'activation', title: '22222',              sub: 'Service ZIP', info: true },
];
const SP_APPROVAL = 1300.00;
const SHIELD = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/><path d="M8.5 12l2.5 2.5L16 9"/></svg>;

function SPToggle({ on, onChange }) {
  return (
    <div className="inline-flex rounded-lg border border-border-soft overflow-hidden h-6 flex-shrink-0">
      <button onClick={() => onChange(true)} aria-pressed={on}
        className={'px-2.5 text-[10px] font-bold uppercase tracking-wider transition-colors ' + (on ? 'bg-qp-sage text-white' : 'text-text-3 hover:text-text-1')}>Yes</button>
      <button onClick={() => onChange(false)} aria-pressed={!on}
        className={'px-2.5 text-[10px] font-bold uppercase tracking-wider transition-colors border-l border-border-soft ' + (!on ? 'bg-surface-2 text-text-1' : 'text-text-3 hover:text-text-1')}>No</button>
    </div>
  );
}

function SmartPayCart({ items = SP_ITEMS, approval = SP_APPROVAL }) {
  const [spOn, setSpOn] = React.useState(() => {
    const o = {}; items.forEach((it, i) => { if (it.sp) o[i] = true; }); return o;
  });
  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.map((it, idx) => ({ it, idx })).filter((r) => r.it.cat === cat) }))
    .filter((g) => g.rows.length);

  const financed = items.map((it, i) => ({ it, i })).filter((r) => r.it.sp && spOn[r.i] && !isInfo(r.it));
  const financedTotal = +financed.reduce((s, r) => s + line(r.it), 0).toFixed(2);
  const funds = +(approval - financedTotal).toFixed(2);

  return (
    <CartFrame>
      <CartHeader icon={BASKET} count={items.filter((i) => !isInfo(i)).length}
        accessory={<span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/[0.12] px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay</span>} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const priced = rows.filter((r) => !isInfo(r.it));
          const sub = +priced.reduce((s, r) => s + line(r.it), 0).toFixed(2);
          const o = isOpen(cat);
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="w-full flex items-center gap-2 py-2.5 text-left">
                <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
              </button>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-7 pb-1.5">
                    {rows.map(({ it, idx }, i) => {
                      const info = isInfo(it);
                      const field = info || it.asField;
                      const eligible = it.sp && !info;
                      const on = !!spOn[idx];
                      return (
                        <div key={idx} className={`acc-row ${field ? 'py-1' : 'py-1.5'}`}
                          style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                          {field ? (
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-normal text-text-2 w-[84px] flex-shrink-0 truncate">{it.sub}</span>
                              <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                              {!info && (
                                <span className={`text-[12px] font-semibold font-mono tabular-nums flex-shrink-0 inline-flex items-center gap-1 ${eligible && on ? 'text-qp-sage' : 'text-text-1'}`}>
                                  {eligible && on && <span className="w-3 h-3 inline-flex">{SHIELD}</span>}{money(line(it))}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="text-[12px] font-semibold text-text-1 truncate leading-tight">{it.title}</div>
                                {it.sub && <div className="text-[10px] text-text-2 truncate">{it.sub}</div>}
                              </div>
                              <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{money(line(it))}</div>
                            </div>
                          )}
                          {eligible && (
                            <div className="flex items-center justify-end gap-2 mt-1">
                              <span className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-text-3">Pay with SmartPay</span>
                              <SPToggle on={on} onChange={(v) => setSpOn((s) => ({ ...s, [idx]: v }))} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {financed.length > 0 && (
        <div className="px-5 pt-2 pb-1 flex-shrink-0">
          <div className="rounded-xl border border-qp-sage/30 overflow-hidden bg-qp-sage/[0.06]">
            <div className="flex items-center justify-between px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-qp-sage text-white text-[10px] font-bold uppercase tracking-[0.07em]">
                <span className="w-3.5 h-3.5 inline-flex">{SHIELD}</span>SmartPay
              </span>
              <span className="text-[16px] font-extrabold text-qp-sage font-mono tabular-nums">{money(approval)}</span>
            </div>
            <div className="px-3 pb-2.5 space-y-1">
              {financed.map((r, k) => (
                <div key={k} className="flex items-center justify-between text-[11.5px] text-qp-sage">
                  <span className="truncate pr-2">{r.it.title}</span>
                  <span className="font-mono tabular-nums flex-shrink-0">{money(line(r.it))}</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-qp-sage/20 text-[11.5px] italic text-qp-sage/80">
                <span>SmartPay Funds Available</span>
                <span className="font-mono tabular-nums not-italic font-semibold">{money(funds)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
      <CartFooter items={items} />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION L — Option I, evolved. Adds the left-gutter delete flow (one delete
// for the activation unit, one per service line), a larger Yes/No toggle, and
// a fully revamped SmartPay summary: an approval "balance" card with a usage
// bar (financed vs approved), the financed line items, and funds remaining.
// ─────────────────────────────────────────────────────────────────────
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

function SmartPayCartL({ items = SP_ITEMS, approval = SP_APPROVAL }) {
  const [spOn, setSpOn] = React.useState(() => {
    const o = {}; items.forEach((it, i) => { if (it.sp) o[i] = true; }); return o;
  });
  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.map((it, idx) => ({ it, idx })).filter((r) => r.it.cat === cat) }))
    .filter((g) => g.rows.length);

  const financed = items.map((it, i) => ({ it, i })).filter((r) => r.it.sp && spOn[r.i] && !isInfo(r.it));
  const financedTotal = +financed.reduce((s, r) => s + line(r.it), 0).toFixed(2);
  const funds = +(approval - financedTotal).toFixed(2);
  const pct = Math.min(100, Math.round((financedTotal / approval) * 100));
  const hasActivation = items.some((i) => i.cat === 'activation');
  const deletableCount = items.filter((i) => i.cat === 'service').length + (hasActivation ? 1 : 0);

  return (
    <CartFrame>
      <CartHeader icon={BASKET} count={deletableCount}
        accessory={<span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/[0.12] px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay</span>} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const priced = rows.filter((r) => !isInfo(r.it));
          const sub = +priced.reduce((s, r) => s + line(r.it), 0).toFixed(2);
          const o = isOpen(cat);
          const perRowDelete = cat === 'service';
          const groupDelete = cat === 'activation';
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="w-full flex items-center gap-2 py-2.5 text-left">
                <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
              </button>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-[50px] pb-1.5">
                    {rows.map(({ it, idx }, i) => {
                      const info = isInfo(it);
                      const field = info || it.asField;
                      const eligible = it.sp && !info;
                      const on = !!spOn[idx];
                      const rowDelete = perRowDelete || (groupDelete && i === 0);
                      return (
                        <div key={idx} className={`acc-row group/row relative ${field ? 'py-1' : 'py-1.5'}`}
                          style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                          {rowDelete && (
                            <button className="absolute -left-8 top-[13px] -translate-y-1/2 w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red active:bg-qp-red/15 transition-all" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                              <span className="w-4 h-4 inline-flex">{TRASH}</span>
                            </button>
                          )}
                          {field ? (
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-normal text-text-2 w-[84px] flex-shrink-0 truncate">{it.sub}</span>
                              <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                              {!info && (
                                <span className={`text-[12px] font-semibold font-mono tabular-nums flex-shrink-0 inline-flex items-center gap-1 ${eligible && on ? 'text-qp-sage' : 'text-text-1'}`}>
                                  {eligible && on && <span className="w-3 h-3 inline-flex">{SHIELD}</span>}{money(line(it))}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="text-[12px] font-semibold text-text-1 truncate leading-tight">{it.title}</div>
                                {it.sub && <div className="text-[10px] text-text-2 truncate">{it.sub}</div>}
                              </div>
                              <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{money(line(it))}</div>
                            </div>
                          )}
                          {eligible && (
                            <div className="flex items-center justify-end gap-2 mt-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Pay with SmartPay</span>
                              <SPToggleLg on={on} onChange={(v) => setSpOn((s) => ({ ...s, [idx]: v }))} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {financed.length > 0 && (
        <div className="px-5 pt-2 pb-1 flex-shrink-0">
          <div className="rounded-xl border border-qp-sage/30 overflow-hidden bg-qp-sage/[0.05]">
            <div className="flex items-center gap-2.5 px-3 py-2.5">
              <span className="w-6 h-6 rounded-lg grid place-items-center flex-shrink-0 bg-qp-sage text-white">
                <span className="w-3.5 h-3.5 inline-flex">{SHIELD}</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-qp-sage">SmartPay</span>
              <span className="text-[13px] font-extrabold text-text-1 font-mono tabular-nums">{money(approval)}</span>
              <span className="flex-1" />
              <span className="text-[10px] text-text-3 font-semibold">Available</span>
              <span className="text-[13px] font-extrabold text-qp-sage font-mono tabular-nums">{money(funds)}</span>
            </div>
            <div className="px-3 pb-1">
              <div className="h-1.5 rounded-full overflow-hidden bg-qp-sage/15">
                <div className="h-full rounded-full bg-qp-sage transition-all" style={{ width: pct + '%' }} />
              </div>
            </div>
            <div className="px-3 py-2 space-y-1 border-t border-qp-sage/15 mt-1.5">
              {financed.map((r, k) => (
                <div key={k} className="flex items-center gap-2 text-[11px]">
                  <span className="text-text-2 truncate flex-1">{r.it.title}</span>
                  <span className="font-mono tabular-nums font-semibold text-qp-sage flex-shrink-0">{money(line(r.it))}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <CartFooter items={items} />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION J — SmartPay per-line cards. Each activation line is its own card
// with a "Finance with SmartPay" On/Off toggle: On tints the card sage and
// marks the device financed; Off mutes the card and pays the line normally.
// Cart chrome (header + footer total) is unchanged — this only restyles the
// line rows into toggleable financing cards. Interactive.
// ─────────────────────────────────────────────────────────────────────
const SP_LINES = [
  { id: 1, device: 'Oppo Phone', sn: '867509002050187', devicePrice: 102.00, plan: 'Simple Mobile (Activation) $75 Unlimited', planSub: '(New Value Prop) / 3-Month', planPrice: 75.00, on: true },
  { id: 2, device: 'Oppo Phone', sn: '867509002050443', devicePrice: 102.00, plan: 'Simple Mobile (Activation) $50 Unlimited', planSub: '(New Value Prop) / 30 Days', planPrice: 50.00, on: true },
  { id: 3, device: 'Oppo Phone', sn: '867509002050450', devicePrice: 102.00, plan: 'Simple Mobile (Activation) $50 Unlimited', planSub: '(New Value Prop) / 30 Days', planPrice: 50.00, on: false },
];

function OnOffToggle({ on, onChange }) {
  return (
    <div className="inline-flex items-center rounded-full bg-surface-2 border border-border-soft p-0.5 h-7 flex-shrink-0">
      <button onClick={() => onChange(true)} aria-pressed={on}
        className={'px-3 h-6 rounded-full text-[11px] font-bold transition-all ' + (on ? 'bg-qp-sage text-white shadow-qp-sm' : 'text-text-3 hover:text-text-1')}>On</button>
      <button onClick={() => onChange(false)} aria-pressed={!on}
        className={'px-3 h-6 rounded-full text-[11px] font-bold transition-all ' + (!on ? 'bg-qp-black text-white' : 'text-text-3 hover:text-text-1')}>Off</button>
    </div>
  );
}

function SmartPayLineCart({ lines = SP_LINES }) {
  const [state, setState] = React.useState(() => Object.fromEntries(lines.map((l) => [l.id, l.on])));
  const setOn = (id, v) => setState((s) => ({ ...s, [id]: v }));
  const items = lines.flatMap((l) => [{ cat: 'device', price: l.devicePrice }, { cat: 'activation', price: l.planPrice }]);

  return (
    <CartFrame>
      <CartHeader icon={BASKET} count={lines.length}
        accessory={<span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/[0.12] px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay</span>} />
      <div className="flex-1 overflow-y-auto scroll-thin px-4 py-3 space-y-3">
        {lines.map((l) => {
          const on = !!state[l.id];
          return (
            <div key={l.id}
              className={'rounded-xl border p-3.5 transition-all ' + (on ? 'border-qp-sage/35 bg-qp-sage/[0.04]' : 'border-border-soft bg-surface-2/60')}>
              <div className="flex items-center justify-between mb-3">
                <span className={'text-[12.5px] font-bold tracking-tight-1 ' + (on ? 'text-qp-sage' : 'text-text-3')}>Finance with SmartPay</span>
                <OnOffToggle on={on} onChange={(v) => setOn(l.id, v)} />
              </div>

              <div className="flex items-center gap-2">
                <span className={'w-5 h-5 rounded-full grid place-items-center flex-shrink-0 ' + (on ? 'bg-qp-sage text-white' : 'bg-border-soft text-text-3')}>
                  <span className="w-3.5 h-3.5 inline-flex">{on ? Icon.check : SHIELD}</span>
                </span>
                <span className={'text-[14px] font-bold tracking-tight-1 ' + (on ? 'text-text-1' : 'text-text-2')}>{l.device}</span>
                <span className={'text-[9.5px] font-bold uppercase tracking-[0.06em] px-1.5 py-0.5 rounded ' + (on ? 'bg-qp-moss text-white' : 'bg-border-soft text-text-3')}>Line {l.id}</span>
                <span className="flex-1" />
                <span className={'text-[13px] font-bold font-mono tabular-nums flex-shrink-0 ' + (on ? 'text-text-1' : 'text-text-3')}>{money(l.devicePrice)}</span>
              </div>
              <div className="text-[11px] text-text-3 font-mono mt-1 ml-7">SN: {l.sn}</div>

              <div className="flex items-start gap-2 mt-3 pt-3 border-t border-border-soft">
                <div className="flex-1 min-w-0 ml-7">
                  <div className={'text-[12px] leading-snug ' + (on ? 'text-text-1' : 'text-text-2')}>{l.plan}</div>
                  <div className="text-[11px] text-text-3">{l.planSub}</div>
                </div>
                <span className={'text-[13px] font-bold font-mono tabular-nums flex-shrink-0 ' + (on ? 'text-text-1' : 'text-text-3')}>{money(l.planPrice)}</span>
              </div>
            </div>
          );
        })}
      </div>
      <CartFooter items={items} />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION K — Minimal SmartPay on base H. Identical to Option H (GroupedCartE,
// left-gutter delete flow preserved) — the ONLY addition is a small sage DS
// toggle switch on each financeable line. On → the price tints sage with a
// shield; off → normal. No summary block, no extra rows: financing is a quiet
// per-line switch that leaves the base cart layout and delete flow untouched.
// ─────────────────────────────────────────────────────────────────────
function SPSwitch({ on, onChange }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on} aria-label="Pay with SmartPay"
      className={'relative w-8 h-[18px] rounded-full transition-colors flex-shrink-0 ' + (on ? 'bg-qp-sage' : 'bg-border-strong')}>
      <span className={'absolute top-0.5 w-[14px] h-[14px] bg-white rounded-full shadow transition-transform ' + (on ? 'translate-x-[15px]' : 'translate-x-0.5')} />
    </button>
  );
}

function SmartPayMinimalCart({ items = SP_ITEMS }) {
  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const [spOn, setSpOn] = React.useState(() => {
    const o = {}; items.forEach((it, i) => { if (it.sp) o[i] = true; }); return o;
  });
  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.map((it, idx) => ({ it, idx })).filter((r) => r.it.cat === cat) }))
    .filter((g) => g.rows.length);
  const hasActivation = items.some((i) => i.cat === 'activation');
  const deletableCount = items.filter((i) => i.cat === 'service').length + (hasActivation ? 1 : 0);

  return (
    <CartFrame>
      <CartHeader icon={BASKET} count={deletableCount}
        accessory={<span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/[0.12] px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay</span>} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const priced = rows.filter((r) => !isInfo(r.it));
          const sub = +priced.reduce((s, r) => s + line(r.it), 0).toFixed(2);
          const o = isOpen(cat);
          const perRowDelete = cat === 'service';
          const groupDelete = cat === 'activation';
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="w-full flex items-center gap-2 py-2.5 text-left">
                <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
              </button>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-[50px] pb-1.5">
                    {rows.map(({ it, idx }, i) => {
                      const info = isInfo(it);
                      const field = info || it.asField;
                      const rowDelete = perRowDelete || (groupDelete && i === 0);
                      const eligible = it.sp && !info;
                      const on = !!spOn[idx];
                      return (
                        <div key={idx} className={`acc-row group/row relative flex items-center gap-2 ${field ? 'py-1' : 'py-1.5'}`}
                          style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                          {rowDelete && (
                            <button className="absolute -left-8 top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red active:bg-qp-red/15 transition-all" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                              <span className="w-4 h-4 inline-flex">{TRASH}</span>
                            </button>
                          )}
                          <span className="text-[12px] font-normal text-text-2 w-[80px] flex-shrink-0 truncate">{it.sub}</span>
                          <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                          {eligible && <SPSwitch on={on} onChange={(v) => setSpOn((s) => ({ ...s, [idx]: v }))} />}
                          {!info && (
                            <span className={`text-[12px] font-semibold font-mono tabular-nums flex-shrink-0 w-[52px] text-right inline-flex items-center justify-end gap-0.5 ${eligible && on ? 'text-qp-sage' : 'text-text-1'}`}>
                              {eligible && on && <span className="w-3 h-3 inline-flex">{SHIELD}</span>}{money(line(it))}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <CartFooter items={items} />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTIONS M–P — Base H (left-gutter delete + large Yes/No toggle, exactly
// like Option L) with alternative SmartPay *transaction* summaries. Each
// variant recomputes financed vs. approval and splits the register total
// into "financed by SmartPay" and "due today". Toggle Yes/No to watch it move.
// ─────────────────────────────────────────────────────────────────────
function SPFinanceFooter({ items, financedTotal, cta = 'Charge' }) {
  const billable = items.filter((i) => !isInfo(i));
  const subtotal = +billable.reduce((s, i) => s + line(i), 0).toFixed(2);
  const tax = +(subtotal * 0.07).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);
  const dueToday = +(total - financedTotal).toFixed(2);
  return (
    <div className="px-5 py-4 border-t border-border-soft flex-shrink-0">
      <div className="space-y-1 mb-3.5">
        <Row label="Subtotal" value={money(subtotal)} />
        <Row label="Tax (7%)" value={money(tax)} />
        {financedTotal > 0 && (
          <div className="flex justify-between text-[12px] text-qp-sage font-semibold">
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 inline-flex">{SHIELD}</span>Financed by SmartPay</span>
            <span className="font-mono tabular-nums">−{money(financedTotal)}</span>
          </div>
        )}
        <div className="flex justify-between text-[16px] font-bold text-text-1 pt-2 border-t border-border-soft mt-2">
          <span>Due today</span><span className="font-mono tabular-nums">{money(dueToday)}</span>
        </div>
      </div>
      <div className="w-full h-[52px] rounded-xl bg-qp-red text-white text-sm font-bold tracking-tight-2 shadow-qp-btn grid place-items-center px-3">
        <span className="whitespace-nowrap">{cta} · {money(dueToday)}</span>
      </div>
      <div className="w-full mt-2 h-9 rounded-xl text-[12px] font-semibold text-text-2 grid place-items-center">Clear</div>
    </div>
  );
}

// Donut ring for the balance summary (Option M).
function SPDonut({ pct, size = 52 }) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0 -rotate-90">
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--qp-sage-ring, rgba(22,139,106,0.18))" strokeWidth="6" />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#168B6A" strokeWidth="6" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: 'stroke-dashoffset .4s cubic-bezier(.32,.72,0,1)' }} />
    </svg>
  );
}

function SPSummary({ variant, approval, financed, financedTotal, funds, pct }) {
  if (financed.length === 0) return null;
  const wrap = 'px-5 pt-2 pb-1 flex-shrink-0';
  if (variant === 'donut') {
    return (
      <div className={wrap}>
        <div className="rounded-xl border border-qp-sage/30 bg-qp-sage/[0.05] p-3 flex items-center gap-3.5">
          <div className="relative flex-shrink-0 grid place-items-center">
            <SPDonut pct={pct} />
            <span className="absolute text-[11px] font-extrabold text-qp-sage font-mono">{pct}%</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1"><span className="w-3.5 h-3.5 inline-flex text-qp-sage">{SHIELD}</span><span className="text-[10px] font-bold uppercase tracking-[0.1em] text-qp-sage">SmartPay approval</span></div>
            <div className="flex justify-between text-[11.5px] text-text-2"><span>Financing</span><span className="font-mono tabular-nums font-semibold text-qp-sage">{money(financedTotal)}</span></div>
            <div className="flex justify-between text-[11.5px] text-text-2"><span>Available</span><span className="font-mono tabular-nums font-semibold text-text-1">{money(funds)}</span></div>
            <div className="flex justify-between text-[11.5px] text-text-3 pt-1 mt-1 border-t border-qp-sage/15"><span>Approved</span><span className="font-mono tabular-nums">{money(approval)}</span></div>
          </div>
        </div>
      </div>
    );
  }
  if (variant === 'split') {
    return (
      <div className={wrap}>
        <div className="rounded-xl border border-qp-sage/30 overflow-hidden">
          <div className="grid grid-cols-2 divide-x divide-qp-sage/20">
            <div className="bg-qp-sage/[0.06] px-3 py-2.5">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-qp-sage mb-0.5 inline-flex items-center gap-1"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay covers</div>
              <div className="text-[17px] font-extrabold text-qp-sage font-mono tabular-nums">{money(financedTotal)}</div>
            </div>
            <div className="px-3 py-2.5">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-text-3 mb-0.5">Still available</div>
              <div className="text-[17px] font-extrabold text-text-1 font-mono tabular-nums">{money(funds)}</div>
            </div>
          </div>
          <div className="px-3 py-2 bg-surface-2/60 border-t border-qp-sage/15 space-y-1">
            {financed.map((r, k) => (
              <div key={k} className="flex items-center gap-2 text-[11px]"><span className="text-text-2 truncate flex-1">{r.it.title}</span><span className="font-mono tabular-nums font-semibold text-qp-sage">{money(line(r.it))}</span></div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (variant === 'lease') {
    const monthly = +(financedTotal / 12).toFixed(2);
    return (
      <div className={wrap}>
        <div className="rounded-xl bg-qp-moss text-white overflow-hidden">
          <div className="px-3.5 py-3 flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 bg-white/15"><span className="w-4 h-4 inline-flex">{SHIELD}</span></span>
            <div className="flex-1 min-w-0">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/70">SmartPay lease · 12 mo</div>
              <div className="text-[15px] font-extrabold font-mono tabular-nums">{money(monthly)}<span className="text-[11px] font-semibold text-white/70">/mo</span></div>
            </div>
            <div className="text-right">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-white/70">Financed</div>
              <div className="text-[14px] font-extrabold font-mono tabular-nums">{money(financedTotal)}</div>
            </div>
          </div>
          <div className="px-3.5 py-2 bg-black/15 flex items-center justify-between text-[11px]">
            <span className="text-white/70">{financed.length} item{financed.length > 1 ? 's' : ''} financed</span>
            <span className="font-mono tabular-nums text-white/90">{money(funds)} available</span>
          </div>
        </div>
      </div>
    );
  }
  // 'strip' — no summary block; the finance-aware footer carries the totals.
  return null;
}

function SmartPayCartH({ items = SP_ITEMS, approval = SP_APPROVAL, summary = 'donut', editDelete = false }) {
  const [spOn, setSpOn] = React.useState(() => {
    const o = {}; items.forEach((it, i) => { if (it.sp) o[i] = true; }); return o;
  });
  const [editing, setEditing] = React.useState(false);
  // Touch-safe: with editDelete on, gutter deletes stay hidden until "Edit" is
  // tapped. In finance mode only the SmartPay toggles are live; in edit mode
  // the toggles go inert — the two controls never share a hit zone.
  const showDelete = !editDelete || editing;
  // Group-level financing: a single toggle at the end of the Activation group
  // drives every eligible line at once (replaces the per-row Yes/No controls).
  const eligIdxs = items.map((it, i) => ({ it, i })).filter((r) => r.it.sp && !isInfo(r.it)).map((r) => r.i);
  const allOn = eligIdxs.length > 0 && eligIdxs.every((i) => spOn[i]);
  const setAllFinance = (v) => setSpOn((s) => { const n = { ...s }; eligIdxs.forEach((i) => { n[i] = v; }); return n; });
  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.map((it, idx) => ({ it, idx })).filter((r) => r.it.cat === cat) }))
    .filter((g) => g.rows.length);

  const financed = items.map((it, i) => ({ it, i })).filter((r) => r.it.sp && spOn[r.i] && !isInfo(r.it));
  const financedTotal = +financed.reduce((s, r) => s + line(r.it), 0).toFixed(2);
  const funds = +(approval - financedTotal).toFixed(2);
  const pct = Math.min(100, Math.round((financedTotal / approval) * 100));
  const hasActivation = items.some((i) => i.cat === 'activation');
  const deletableCount = items.filter((i) => i.cat === 'service').length + (hasActivation ? 1 : 0);

  return (
    <CartFrame>
      <CartHeader icon={BASKET} count={deletableCount}
        accessory={eligIdxs.some((i) => spOn[i]) ? <span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/[0.12] px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay</span> : undefined} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const priced = rows.filter((r) => !isInfo(r.it));
          const sub = +priced.reduce((s, r) => s + line(r.it), 0).toFixed(2);
          const o = isOpen(cat);
          const perRowDelete = cat === 'service';
          const groupDelete = cat === 'activation';
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="w-full flex items-center gap-2 py-2.5 text-left">
                <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
              </button>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-[50px] pb-1.5">
                    {rows.map(({ it, idx }, i) => {
                      const info = isInfo(it);
                      const field = info || it.asField;
                      const eligible = it.sp && !info;
                      const on = !!spOn[idx];
                      const rowDelete = perRowDelete || (groupDelete && i === 0);
                      return (
                        <div key={idx} className={`acc-row group/row relative ${field ? 'py-1' : 'py-1.5'}`}
                          style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                          {rowDelete && showDelete && (
                            <button className="absolute -left-8 top-[13px] -translate-y-1/2 w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red active:bg-qp-red/15 transition-all" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                              <span className="w-4 h-4 inline-flex">{TRASH}</span>
                            </button>
                          )}
                          {field ? (
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-normal text-text-2 w-[84px] flex-shrink-0 truncate">{it.sub}</span>
                              <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                              {!info && (
                                <span className={`text-[12px] font-semibold font-mono tabular-nums flex-shrink-0 inline-flex items-center gap-1 ${eligible && on ? 'text-qp-sage' : 'text-text-1'}`}>
                                  {eligible && on && <span className="w-3 h-3 inline-flex">{SHIELD}</span>}{money(line(it))}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="text-[12px] font-semibold text-text-1 truncate leading-tight">{it.title}</div>
                                {it.sub && <div className="text-[10px] text-text-2 truncate">{it.sub}</div>}
                              </div>
                              <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{money(line(it))}</div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {cat === 'activation' && eligIdxs.length > 0 && (
                    <div className={'pl-[50px] pr-1 pt-1 pb-2 transition-opacity ' + (editing ? 'opacity-30 pointer-events-none select-none' : '')} aria-hidden={editing}>
                      <button onClick={() => setAllFinance(!allOn)}
                        className={'w-full flex items-center justify-between gap-2 h-11 px-3 rounded-xl border transition-colors ' + (allOn ? 'border-qp-sage/40 bg-qp-sage/[0.06]' : 'border-border-soft bg-surface-2/60 hover:border-border-strong')}>
                        <span className="inline-flex items-center gap-1.5">
                          <span className={'w-4 h-4 inline-flex ' + (allOn ? 'text-qp-sage' : 'text-text-3')}>{SHIELD}</span>
                          <span className="text-[12.5px] font-bold tracking-tight-1 text-text-1">Pay with SmartPay</span>
                        </span>
                        <span className={'inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider ' + (allOn ? 'text-qp-sage' : 'text-text-3')}>
                          <span className={'relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ' + (allOn ? 'bg-qp-sage' : 'bg-border-strong')}>
                            <span className={'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-qp-sm transition-all ' + (allOn ? 'left-[18px]' : 'left-0.5')} />
                          </span>
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <SPSummary variant={summary} approval={approval} financed={financed} financedTotal={financedTotal} funds={funds} pct={pct} />
      <SPFinanceFooter items={items} financedTotal={financedTotal} />
    </CartFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────
// OPTION Q — Option P (strip footer) + a SmartPay Lease accordion. When at
// least one line is financed ("Pay with SmartPay" on), a new "SmartPay Lease"
// accordion appears at the very end of the cart. It first offers "Send
// Agreement to Customer" beneath a "Ready when the cart is final" hint box;
// sending it opens a confirmation modal, then a toast, and swaps the hint box
// for a live SmartPay Status panel (Agreement / Funding / Status message) with
// a "Check for updates" button that polls until the lease is customer-complete.
// ─────────────────────────────────────────────────────────────────────
const DOC = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>;
const REFRESH = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0115.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 01-15.5 6.3L3 16"/><path d="M3 21v-5h5"/></svg>;
const CLOCK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>;

function LeaseStatusRow({ label, value, done }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-[11.5px] font-semibold text-text-2">{label}</span>
      <span className={'inline-flex items-center gap-1.5 text-[11.5px] font-bold ' + (done ? 'text-qp-sage' : 'text-[#8A6A00]')}>
        <span className={'w-3.5 h-3.5 inline-flex ' + (done ? '' : 'opacity-80')}>{done ? SHIELD : CLOCK}</span>
        {value}
      </span>
    </div>
  );
}

// Compact Approved / Used / Available balance card — shown before the
// agreement is sent, hidden once the status panel takes over.
function LeaseBalance({ approval, financedTotal, dense = false }) {
  if (dense) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-xl border border-qp-sage/35 bg-qp-sage/[0.05]">
        <span className="w-3.5 h-3.5 inline-flex text-qp-sage flex-shrink-0">{SHIELD}</span>
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-sage">Balance</span>
        <span className="flex-1" />
        <span className="text-[11px] text-text-3">Approved <span className="font-mono tabular-nums font-semibold text-text-2">{money(approval)}</span></span>
        <span className="text-[11px] text-text-3">Avail <span className="font-mono tabular-nums font-bold text-qp-sage">{money(approval - financedTotal)}</span></span>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-qp-sage/35 bg-qp-sage/[0.05] px-3 py-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-qp-sage"><span className="w-3.5 h-3.5 inline-flex">{SHIELD}</span>Available balance</span>
        <span className="text-[15px] font-extrabold text-qp-sage font-mono tabular-nums">{money(approval - financedTotal)}</span>
      </div>
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-qp-sage/20 text-[11px] text-text-2 tracking-tight-1">
        <span>Approved <span className="font-mono tabular-nums font-bold text-text-1 text-[12px]">{money(approval)}</span></span>
        <span>Lease used <span className="font-mono tabular-nums font-bold text-text-1 text-[12px]">{money(financedTotal)}</span></span>
      </div>
    </div>
  );
}

// One SmartPay status step, banner-row styled (from Q₃). state: done|active|wait
function LeaseStep({ label, tag, value, state }) {
  const map = {
    done:   { wrap: 'border-qp-sage/30 bg-qp-sage/[0.06]', tile: 'bg-qp-sage text-white',          icon: SHIELD },
    active: { wrap: 'border-qp-sage/30 bg-qp-sage/[0.06]', tile: 'bg-qp-sage text-white',          icon: SHIELD },
    wait:   { wrap: 'border-border-soft bg-surface-2',      tile: 'bg-qp-yellow/20 text-[#8A6A00]', icon: CLOCK },
  }[state];
  const tagCls = state === 'wait' ? 'text-[#8A6A00]' : 'text-qp-sage/80';
  return (
    <div className={'flex items-center gap-2 px-2.5 h-9 rounded-lg border ' + map.wrap}>
      <span className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 ' + map.tile}><span className="w-3 h-3 inline-flex">{map.icon}</span></span>
      <span className={'text-[9px] font-bold uppercase tracking-[0.07em] flex-shrink-0 ' + tagCls}>{label}</span>
      <span className={'text-[11px] font-semibold leading-tight truncate flex-1 text-right ' + (state === 'wait' ? 'text-text-1' : 'text-qp-sage')}>{value}</span>
    </div>
  );
}

// The SmartPay lease accordion body. Everything else in Option Q stays fixed;
// only this workflow changes across variants: 'cards' | 'timeline' | 'banner'.
function LeaseWorkflow({ variant, sent, complete, checking, approval, financedTotal, onSend, onCheck }) {
  // ── CARDS (base Q) ──────────────────────────────────────────────────
  if (variant === 'cards') {
    return !sent ? (
      <div className="space-y-2.5">
        <LeaseBalance approval={approval} financedTotal={financedTotal} />
        <div className="rounded-xl border border-border-soft bg-surface-2 overflow-hidden">
          <div className="px-3 pt-3 pb-3">
            <div className="flex items-start gap-2.5">
              <span className="w-8 h-8 rounded-lg grid place-items-center bg-qp-sage/[0.12] text-qp-sage flex-shrink-0"><span className="w-4 h-4 inline-flex">{DOC}</span></span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-text-1 leading-tight">Ready when the cart is final</div>
                <div className="text-[11px] text-text-2 leading-snug mt-0.5">Review every line, then send the lease agreement for the customer to sign on their device.</div>
              </div>
            </div>
            <button onClick={onSend} className="w-full h-10 mt-3 rounded-lg bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 shadow-qp-sm grid place-items-center hover:brightness-[1.05] active:brightness-95 transition-all">
              <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{DOC}</span>Send Agreement to Customer</span>
            </button>
          </div>
        </div>
      </div>
    ) : (
      <div className="space-y-2.5">
        <LeaseBalance approval={approval} financedTotal={financedTotal} />
        <div className={'rounded-xl border overflow-hidden ' + (complete ? 'border-qp-sage/35 bg-qp-sage/[0.05]' : 'border-border-soft bg-surface-2')}>
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border-soft/70">
          <span className={'w-4 h-4 inline-flex ' + (complete ? 'text-qp-sage' : 'text-[#8A6A00]')}>{complete ? SHIELD : CLOCK}</span>
          <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-text-2 flex-1">SmartPay Status</span>
          <span className={'text-[9px] font-bold uppercase tracking-[0.07em] px-1.5 py-0.5 rounded ' + (complete ? 'bg-qp-sage/15 text-qp-sage' : 'bg-qp-yellow/20 text-[#8A6A00]')}>{complete ? 'Complete' : 'Pending'}</span>
        </div>
        <div className="px-3 py-1 divide-y divide-border-soft/60">
          <LeaseStatusRow label="Agreement" value={complete ? 'Signed' : 'Pending'} done={complete} />
          <LeaseStatusRow label="Funding" value={complete ? 'Complete' : 'Pending'} done={complete} />
        </div>
        <div className={'flex items-center gap-2 px-3 py-2 border-t ' + (complete ? 'border-qp-sage/20' : 'border-border-soft/70')}>
          <span className={'w-3.5 h-3.5 inline-flex flex-shrink-0 ' + (complete ? 'text-qp-sage' : 'text-[#8A6A00]')}>{complete ? SHIELD : CLOCK}</span>
          <span className={'text-[11.5px] font-semibold leading-snug flex-1 ' + (complete ? 'text-qp-sage' : 'text-text-1')}>
            {complete ? 'Customer Complete — Ready to finalize lease' : 'Waiting for customer to sign agreement'}
          </span>
        </div>
        {!complete && (
          <button onClick={onCheck} disabled={checking} className="w-full h-9 bg-surface border-t border-border-soft text-[12px] font-bold text-text-1 grid place-items-center hover:bg-surface-2 active:bg-surface-2 transition-all disabled:opacity-70">
            <span className="inline-flex items-center gap-2">
              <span className={'w-3.5 h-3.5 inline-flex text-text-2 ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>
              {checking ? 'Checking…' : 'Check for updates'}
            </span>
          </button>
        )}
      </div>
      </div>
    );
  }

  // ── TIMELINE — vertical lease-lifecycle stepper ─────────────────────
  if (variant === 'timeline') {
    const steps = [
      { label: 'Agreement', pending: 'Sent for signature', done: 'Signed by customer', wait: 'Send to customer' },
      { label: 'Funding',   pending: 'Awaiting customer',   done: 'Funding complete',    wait: 'After signature' },
      { label: 'Finalize',  pending: 'Locked',               done: 'Ready to finalize',   wait: 'Locked' },
    ];
    // state per step: 2 done, 1 active, 0 upcoming
    const st = complete ? [2, 2, 1] : sent ? [1, 0, 0] : [0, 0, 0];
    return (
      <div className="space-y-2.5">
        <LeaseBalance approval={approval} financedTotal={financedTotal} dense />
        <div className="rounded-xl border border-border-soft bg-surface-2 px-3 py-3">
          {steps.map((s, i) => {
            const state = st[i];
            const dot = state === 2 ? 'bg-qp-sage text-white' : state === 1 ? 'bg-[#8A6A00] text-white' : 'bg-border-strong text-white';
            const val = state === 2 ? s.done : state === 1 ? s.pending : s.wait;
            const valCls = state === 2 ? 'text-qp-sage' : state === 1 ? 'text-[#8A6A00]' : 'text-text-3';
            return (
              <div key={i} className="flex gap-2.5">
                <div className="flex flex-col items-center">
                  <span className={'w-5 h-5 rounded-full grid place-items-center flex-shrink-0 ' + dot}>
                    <span className="w-3 h-3 inline-flex">{state === 2 ? Icon.check : state === 1 ? CLOCK : SHIELD}</span>
                  </span>
                  {i < steps.length - 1 && <span className={'w-0.5 flex-1 my-0.5 ' + (st[i] === 2 ? 'bg-qp-sage/40' : 'bg-border-soft')} style={{ minHeight: 14 }} />}
                </div>
                <div className={'flex items-center justify-between flex-1 min-w-0 ' + (i < steps.length - 1 ? 'pb-2.5' : '')}>
                  <span className={'text-[12px] font-bold ' + (state === 0 ? 'text-text-3' : 'text-text-1')}>{s.label}</span>
                  <span className={'text-[11px] font-semibold ' + valCls}>{val}</span>
                </div>
              </div>
            );
          })}
        </div>
        {!sent && (
          <button onClick={onSend} className="w-full h-10 rounded-xl bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 grid place-items-center shadow-qp-sm hover:brightness-[1.05] active:brightness-95 transition-all">
            <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{DOC}</span>Send Agreement to Customer</span>
          </button>
        )}
        {sent && !complete && (
          <button onClick={onCheck} disabled={checking} className="w-full h-10 rounded-xl border border-border-strong bg-surface text-[12.5px] font-bold text-text-1 grid place-items-center hover:bg-surface-2 transition-all disabled:opacity-70">
            <span className="inline-flex items-center gap-2"><span className={'w-3.5 h-3.5 inline-flex text-text-2 ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>{checking ? 'Checking…' : 'Check for updates'}</span>
          </button>
        )}
        {complete && (
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-qp-sage/[0.06] border border-qp-sage/30">
            <span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0">{SHIELD}</span>
            <span className="text-[11.5px] font-bold text-qp-sage">Customer Complete — Ready to finalize lease</span>
          </div>
        )}
      </div>
    );
  }

  // ── STATUS-ROWS — cards balance + ready block + 3 banner status rows ─
  if (variant === 'statusrows') {
    if (!sent) {
      return (
        <div className="space-y-2.5">
          <LeaseBalance approval={approval} financedTotal={financedTotal} />
          <div className="rounded-xl border border-border-soft bg-surface-2 overflow-hidden">
            <div className="px-3 pt-3 pb-3">
              <div className="text-[12.5px] font-bold text-text-1 leading-tight">Ready when the cart is final</div>
              <div className="text-[11px] text-text-2 leading-snug mt-1">Review every line, then send the lease agreement for the customer to sign on their device.</div>
              <button onClick={onSend} className="w-full h-10 mt-3 rounded-lg bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 shadow-qp-sm grid place-items-center hover:brightness-[1.05] active:brightness-95 transition-all">Send Agreement to Customer</button>
            </div>
          </div>
        </div>
      );
    }
    const st = complete ? [2, 2, 1] : [1, 0, 0];
    const steps = [
      { label: 'Agreement', ...(complete ? { v: 'Signed' } : { v: 'Pending' }) },
      { label: 'Funding',   ...(complete ? { v: 'Complete' } : { v: 'Pending' }) },
      { label: 'Finalize',  ...(complete ? { v: 'Ready' } : { v: 'Locked' }) },
    ];
    const msg = complete ? 'Customer Complete — Ready to finalize lease' : 'Waiting for customer to sign agreement';
    return (
      <div className="space-y-2.5">
        <LeaseBalance approval={approval} financedTotal={financedTotal} />
        <div className={'rounded-xl border overflow-hidden ' + (complete ? 'border-qp-sage/35 bg-qp-sage/[0.05]' : 'border-border-soft bg-surface-2')}>
        <div className="flex items-start px-3 pt-3.5 pb-2">
          {steps.map((s, i) => {
            const state = st[i];
            const dot = state === 2 ? 'bg-qp-sage text-white' : state === 1 ? 'bg-qp-moss text-white' : 'bg-border-strong text-white';
            const valCls = state === 2 ? 'text-qp-sage' : state === 1 ? 'text-qp-moss' : 'text-text-3';
            return (
              <React.Fragment key={i}>
                <div className="flex flex-col items-center gap-1 flex-shrink-0" style={{ width: 64 }}>
                  <span className={'w-6 h-6 rounded-full grid place-items-center ' + dot}><span className="w-3.5 h-3.5 inline-flex">{state === 2 ? Icon.check : state === 1 ? CLOCK : SHIELD}</span></span>
                  <span className={'text-[10px] font-bold text-center leading-tight ' + (state === 0 ? 'text-text-3' : 'text-text-1')}>{s.label}</span>
                  <span className={'text-[9px] font-semibold uppercase tracking-[0.06em] ' + valCls}>{s.v}</span>
                </div>
                {i < steps.length - 1 && <span className={'h-0.5 flex-1 mt-3 rounded ' + (st[i] === 2 ? 'bg-qp-sage/50' : 'bg-border-soft')} />}
              </React.Fragment>
            );
          })}
        </div>
        <div className={'px-3 pt-2 pb-3 border-t ' + (complete ? 'border-qp-sage/20' : 'border-border-soft')}>
          <div className={'text-[11px] font-semibold text-center ' + (complete ? 'text-qp-sage' : 'text-text-2')}>{msg}</div>
          {!complete && (
            <button onClick={onCheck} disabled={checking} className="w-full h-10 mt-2.5 rounded-lg border border-border-strong bg-surface text-[12px] font-bold text-text-1 grid place-items-center hover:bg-surface-2 transition-all disabled:opacity-70">
              <span className="inline-flex items-center gap-2"><span className={'w-3.5 h-3.5 inline-flex text-text-2 ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>{checking ? 'Checking…' : 'Check for updates'}</span>
            </button>
          )}
        </div>
      </div>
      </div>
    );
  }

  // ── HSTEPS — cards balance + horizontal segmented progress ──────────
  if (variant === 'hsteps') {
    const st = complete ? [2, 2, 1] : sent ? [1, 0, 0] : [0, 0, 0];
    const labels = ['Agreement', 'Funding', 'Finalize'];
    const msg = !sent ? 'Ready to send when the cart is final'
      : complete ? 'Customer Complete — Ready to finalize lease'
      : 'Waiting for customer to sign agreement';
    return (
      <div className="space-y-2.5">
        <LeaseBalance approval={approval} financedTotal={financedTotal} />
        <div className="rounded-xl border border-border-soft bg-surface-2 px-3 py-3">
          <div className="flex items-start">
            {labels.map((l, i) => {
              const s = st[i];
              const dot = s === 2 ? 'bg-qp-sage text-white' : s === 1 ? 'bg-[#8A6A00] text-white' : 'bg-border-strong text-white';
              return (
                <React.Fragment key={i}>
                  <div className="flex flex-col items-center gap-1 flex-shrink-0" style={{ width: 62 }}>
                    <span className={'w-6 h-6 rounded-full grid place-items-center ' + dot}><span className="w-3.5 h-3.5 inline-flex">{s === 2 ? Icon.check : s === 1 ? CLOCK : SHIELD}</span></span>
                    <span className={'text-[9.5px] font-bold text-center leading-tight ' + (s === 0 ? 'text-text-3' : 'text-text-1')}>{l}</span>
                  </div>
                  {i < labels.length - 1 && <span className={'h-0.5 flex-1 mt-3 rounded ' + (st[i] === 2 ? 'bg-qp-sage/50' : 'bg-border-soft')} />}
                </React.Fragment>
              );
            })}
          </div>
          <div className={'mt-3 pt-2.5 border-t border-border-soft text-[11.5px] font-semibold text-center ' + (complete ? 'text-qp-sage' : 'text-text-2')}>{msg}</div>
        </div>
        {!sent && (
          <button onClick={onSend} className="w-full h-10 rounded-xl bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 grid place-items-center shadow-qp-sm hover:brightness-[1.05] active:brightness-95 transition-all">
            <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{DOC}</span>Send Agreement to Customer</span>
          </button>
        )}
        {sent && !complete && (
          <button onClick={onCheck} disabled={checking} className="w-full h-10 rounded-xl border border-border-strong bg-surface text-[12.5px] font-bold text-text-1 grid place-items-center hover:bg-surface-2 transition-all disabled:opacity-70">
            <span className="inline-flex items-center gap-2"><span className={'w-3.5 h-3.5 inline-flex text-text-2 ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>{checking ? 'Checking…' : 'Check for updates'}</span>
          </button>
        )}
      </div>
    );
  }

  // ── COMPACT — dense balance + compact step pills + inline refresh ────
  if (variant === 'compact') {
    const st = complete ? [2, 2, 1] : sent ? [1, 0, 0] : [0, 0, 0];
    const labels = ['Agreement', 'Funding', 'Finalize'];
    return (
      <div className="space-y-2">
        <LeaseBalance approval={approval} financedTotal={financedTotal} dense />
        {!sent ? (
          <button onClick={onSend} className="w-full h-11 rounded-xl bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 grid place-items-center shadow-qp-sm hover:brightness-[1.05] active:brightness-95 transition-all">
            <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{DOC}</span>Send Agreement to Customer</span>
          </button>
        ) : (
          <div className={'rounded-xl border px-3 py-2.5 ' + (complete ? 'border-qp-sage/30 bg-qp-sage/[0.06]' : 'border-border-soft bg-surface-2')}>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 flex-1">
                {labels.map((l, i) => {
                  const s = st[i];
                  const cls = s === 2 ? 'bg-qp-sage text-white' : s === 1 ? 'bg-[#8A6A00] text-white' : 'bg-border-soft text-text-3';
                  return <span key={i} className={'inline-flex items-center gap-1 h-6 pl-1.5 pr-2 rounded-full text-[9.5px] font-bold ' + cls}><span className="w-3 h-3 inline-flex">{s === 2 ? Icon.check : s === 1 ? CLOCK : SHIELD}</span>{l}</span>;
                })}
              </div>
              {!complete && (
                <button onClick={onCheck} disabled={checking} aria-label="Check for updates" className="w-8 h-8 grid place-items-center rounded-lg border border-border-strong bg-surface text-text-2 hover:bg-surface-2 transition-all flex-shrink-0 disabled:opacity-70">
                  <span className={'w-4 h-4 inline-flex ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>
                </button>
              )}
            </div>
            <div className={'text-[11px] font-semibold mt-2 pt-2 border-t ' + (complete ? 'border-qp-sage/20 text-qp-sage' : 'border-border-soft text-text-2')}>
              {complete ? 'Customer Complete — Ready to finalize lease' : 'Waiting for customer to sign agreement'}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── CHECKLIST — balance + signable checklist rows (DS) ──────────────
  if (variant === 'checklist') {
    const st = complete ? [2, 2, 1] : sent ? [1, 0, 0] : [0, 0, 0];
    const rows = [
      { label: 'Agreement', done: 'Signed by customer', active: 'Sent — waiting for signature', wait: 'Sends to customer email / SMS' },
      { label: 'Funding',   done: 'Funds released',      active: 'Processing after signature',   wait: 'Begins once agreement is signed' },
      { label: 'Finalize',  done: 'Ready to finalize',   active: 'Ready to finalize lease',       wait: 'Unlocks when funding completes' },
    ];
    return (
      <div className="space-y-2.5">
        <LeaseBalance approval={approval} financedTotal={financedTotal} />
        <div className="rounded-xl border border-border-soft bg-surface-2 overflow-hidden">
          {!sent && (
            <div className="px-3 pt-3 pb-1">
              <div className="text-[12.5px] font-bold text-text-1 leading-tight">Ready when the cart is final</div>
              <div className="text-[11px] text-text-2 leading-snug mt-0.5">Review every line, then send the lease agreement for the customer to sign on their device.</div>
            </div>
          )}
          <div className="px-3 py-2.5 space-y-0.5">
            {rows.map((r, i) => {
              const state = st[i];
              const box = state === 2 ? 'bg-qp-sage border-qp-sage text-white' : state === 1 ? 'border-qp-moss text-qp-moss' : 'border-border-strong text-transparent';
              const sub = state === 2 ? r.done : state === 1 ? r.active : r.wait;
              const subCls = state === 2 ? 'text-qp-sage' : state === 1 ? 'text-qp-moss' : 'text-text-3';
              return (
                <div key={i} className="flex items-start gap-2.5 py-1">
                  <span className={'w-5 h-5 rounded-md border grid place-items-center flex-shrink-0 mt-0.5 ' + box}>
                    <span className="w-3 h-3 inline-flex">{state === 1 ? CLOCK : Icon.check}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={'text-[12px] font-bold leading-tight ' + (state === 0 ? 'text-text-3' : 'text-text-1')}>{r.label}</div>
                    <div className={'text-[10.5px] font-semibold leading-snug ' + subCls}>{sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-3 pb-3 pt-0.5">
            {!sent ? (
              <button onClick={onSend} className="w-full h-10 rounded-lg bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 shadow-qp-sm grid place-items-center hover:brightness-[1.05] active:brightness-95 transition-all">
                <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{DOC}</span>Send Agreement to Customer</span>
              </button>
            ) : complete ? (
              <div className="flex items-center gap-2 h-10 px-3 rounded-lg bg-qp-sage/[0.08] border border-qp-sage/30">
                <span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0">{SHIELD}</span>
                <span className="text-[11.5px] font-bold text-qp-sage">Customer Complete — Ready to finalize lease</span>
              </div>
            ) : (
              <button onClick={onCheck} disabled={checking} className="w-full h-10 rounded-lg border border-border-strong bg-surface text-[12px] font-bold text-text-1 grid place-items-center hover:bg-surface-2 transition-all disabled:opacity-70">
                <span className="inline-flex items-center gap-2"><span className={'w-3.5 h-3.5 inline-flex text-text-2 ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>{checking ? 'Checking…' : 'Check for updates'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── HERO — moss status panel with progress dots (DS) ────────────────
  if (variant === 'hero') {
    const st = complete ? [2, 2, 1] : sent ? [1, 0, 0] : [0, 0, 0];
    const labels = ['Agreement', 'Funding', 'Finalize'];
    const head = complete ? 'Customer Complete' : 'Waiting on customer';
    const msg = complete ? 'Ready to finalize lease' : 'Waiting for customer to sign agreement';
    return (
      <div className="space-y-2.5">
        <LeaseBalance approval={approval} financedTotal={financedTotal} dense />
        {!sent ? (
          <div className="rounded-xl border border-border-soft bg-surface-2 px-3 py-3">
            <div className="text-[12.5px] font-bold text-text-1 leading-tight">Ready when the cart is final</div>
            <div className="text-[11px] text-text-2 leading-snug mt-0.5 mb-3">Review every line, then send the lease agreement for the customer to sign on their device.</div>
            <button onClick={onSend} className="w-full h-10 rounded-lg bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 shadow-qp-sm grid place-items-center hover:brightness-[1.05] active:brightness-95 transition-all">
              <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{DOC}</span>Send Agreement to Customer</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-qp-moss text-white overflow-hidden">
            <div className="px-3.5 pt-3.5 pb-3 flex items-center gap-3">
              <span className={'w-10 h-10 rounded-xl grid place-items-center flex-shrink-0 ' + (complete ? 'bg-qp-sage' : 'bg-white/12')}>
                <span className="w-5 h-5 inline-flex">{complete ? SHIELD : CLOCK}</span>
              </span>
              <div className="min-w-0">
                <div className="text-[9px] font-bold uppercase tracking-[0.1em] text-white/60">SmartPay lease</div>
                <div className="text-[15px] font-extrabold tracking-tight-2 leading-tight">{head}</div>
                <div className="text-[11px] text-white/70 leading-snug">{msg}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-3.5 pb-3">
              {labels.map((l, i) => {
                const s = st[i];
                const cls = s === 2 ? 'bg-qp-sage text-white' : s === 1 ? 'bg-white/20 text-white' : 'bg-white/8 text-white/45';
                return <span key={i} className={'inline-flex items-center gap-1 h-6 pl-1.5 pr-2 rounded-full text-[9.5px] font-bold ' + cls}><span className="w-3 h-3 inline-flex">{s === 2 ? Icon.check : s === 1 ? CLOCK : SHIELD}</span>{l}</span>;
              })}
            </div>
            {!complete && (
              <button onClick={onCheck} disabled={checking} className="w-full h-10 bg-white/10 border-t border-white/12 text-[12px] font-bold text-white grid place-items-center hover:bg-white/[0.16] transition-all disabled:opacity-70">
                <span className="inline-flex items-center gap-2"><span className={'w-3.5 h-3.5 inline-flex ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>{checking ? 'Checking…' : 'Check for updates'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── BANNER — ultra-compact single-row workflow ──────────────────────
  return (
    <div className="space-y-2">
      <LeaseBalance approval={approval} financedTotal={financedTotal} dense />
      {!sent ? (
        <button onClick={onSend} className="w-full h-11 rounded-xl bg-qp-sage text-white text-[12.5px] font-bold tracking-tight-1 grid place-items-center shadow-qp-sm hover:brightness-[1.05] active:brightness-95 transition-all">
          <span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{DOC}</span>Send Agreement to Customer</span>
        </button>
      ) : complete ? (
        <div className="flex items-center gap-2.5 px-3 h-11 rounded-xl bg-qp-sage/[0.06] border border-qp-sage/30">
          <span className="w-7 h-7 rounded-lg grid place-items-center bg-qp-sage text-white flex-shrink-0"><span className="w-4 h-4 inline-flex">{SHIELD}</span></span>
          <div className="min-w-0">
            <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-qp-sage/80">Customer complete</div>
            <div className="text-[12px] font-bold text-qp-sage leading-tight truncate">Ready to finalize lease</div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-3 h-11 rounded-xl bg-surface-2 border border-border-soft">
          <span className="w-7 h-7 rounded-lg grid place-items-center bg-qp-yellow/20 text-[#8A6A00] flex-shrink-0"><span className="w-4 h-4 inline-flex">{CLOCK}</span></span>
          <div className="min-w-0 flex-1">
            <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#8A6A00]">Agreement · Pending</div>
            <div className="text-[11.5px] font-semibold text-text-1 leading-tight truncate">Waiting for customer to sign</div>
          </div>
          <button onClick={onCheck} disabled={checking} aria-label="Check for updates" className="w-8 h-8 grid place-items-center rounded-lg border border-border-strong bg-surface text-text-2 hover:bg-surface-2 transition-all flex-shrink-0 disabled:opacity-70">
            <span className={'w-4 h-4 inline-flex ' + (checking ? 'q-spin' : '')}>{REFRESH}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function SmartPayCartQ({ items = SP_ITEMS, approval = SP_APPROVAL, leaseVariant = 'cards' }) {
  const [spOn, setSpOn] = React.useState(() => {
    const o = {}; items.forEach((it, i) => { if (it.sp) o[i] = true; }); return o;
  });
  const eligIdxs = items.map((it, i) => ({ it, i })).filter((r) => r.it.sp && !isInfo(r.it)).map((r) => r.i);
  const allOn = eligIdxs.length > 0 && eligIdxs.every((i) => spOn[i]);
  const anyOn = eligIdxs.some((i) => spOn[i]);
  const setAllFinance = (v) => setSpOn((s) => { const n = { ...s }; eligIdxs.forEach((i) => { n[i] = v; }); return n; });

  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const [leaseOpen, setLeaseOpen] = React.useState(true);

  // Lease lifecycle: idle → (send) sent+pending → (check ×N) complete.
  const [sent, setSent] = React.useState(false);
  const [status, setStatus] = React.useState('pending'); // 'pending' | 'complete'
  const [checking, setChecking] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const showToast = (msg) => { setToast(msg); clearTimeout(window.__qToast); window.__qToast = setTimeout(() => setToast(null), 3000); };

  // Reset the lease flow whenever financing is turned fully off.
  React.useEffect(() => { if (!anyOn) { setSent(false); setStatus('pending'); } }, [anyOn]);

  const sendAgreement = () => { setConfirm(false); setSent(true); setStatus('pending'); setLeaseOpen(true); showToast('Agreement sent to customer email/SMS'); };
  const checkUpdates = () => {
    if (checking || status === 'complete') return;
    setChecking(true);
    setTimeout(() => { setChecking(false); setStatus('complete'); }, 1400);
  };

  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.map((it, idx) => ({ it, idx })).filter((r) => r.it.cat === cat) }))
    .filter((g) => g.rows.length);

  const financed = items.map((it, i) => ({ it, i })).filter((r) => r.it.sp && spOn[r.i] && !isInfo(r.it));
  const financedTotal = +financed.reduce((s, r) => s + line(r.it), 0).toFixed(2);
  const hasActivation = items.some((i) => i.cat === 'activation');
  const deletableCount = items.filter((i) => i.cat === 'service').length + (hasActivation ? 1 : 0);
  const complete = status === 'complete';

  return (
    <div className="w-full h-full flex" style={{ background: 'var(--bg, #F6F4F0)' }}>
      <div className="flex-1" />
      <aside className="relative w-[380px] flex flex-col bg-surface border-l border-border-soft h-full overflow-hidden">
      <CartHeader icon={BASKET} count={deletableCount}
        accessory={anyOn ? <span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/[0.12] px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay</span> : undefined} />
      <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
        {groups.map(({ cat, rows }) => {
          const c = CAT[cat];
          const priced = rows.filter((r) => !isInfo(r.it));
          const sub = +priced.reduce((s, r) => s + line(r.it), 0).toFixed(2);
          const o = isOpen(cat);
          const perRowDelete = cat === 'service';
          const groupDelete = cat === 'activation';
          return (
            <div key={cat} className="border-b border-border-soft last:border-0">
              <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="w-full flex items-center gap-2 py-2.5 text-left">
                <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
              </button>
              <div className="acc" data-open={o}>
                <div className="acc-clip">
                  <div className="pl-[50px] pb-1.5">
                    {rows.map(({ it, idx }, i) => {
                      const info = isInfo(it);
                      const field = info || it.asField;
                      const eligible = it.sp && !info;
                      const on = !!spOn[idx];
                      const rowDelete = perRowDelete || (groupDelete && i === 0);
                      return (
                        <div key={idx} className={`acc-row group/row relative ${field ? 'py-1' : 'py-1.5'}`}
                          style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                          {rowDelete && (
                            <button className="absolute -left-8 top-[13px] -translate-y-1/2 w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red active:bg-qp-red/15 transition-all" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                              <span className="w-4 h-4 inline-flex">{TRASH}</span>
                            </button>
                          )}
                          {field ? (
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-normal text-text-2 w-[84px] flex-shrink-0 truncate">{it.sub}</span>
                              <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                              {!info && (
                                <span className={`text-[12px] font-semibold font-mono tabular-nums flex-shrink-0 inline-flex items-center gap-1 ${eligible && on ? 'text-qp-sage' : 'text-text-1'}`}>
                                  {eligible && on && <span className="w-3 h-3 inline-flex">{SHIELD}</span>}{money(line(it))}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="text-[12px] font-semibold text-text-1 truncate leading-tight">{it.title}</div>
                                {it.sub && <div className="text-[10px] text-text-2 truncate">{it.sub}</div>}
                              </div>
                              <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{money(line(it))}</div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {cat === 'activation' && eligIdxs.length > 0 && (
                    <div className="pl-[50px] pr-1 pt-1 pb-2">
                      <button onClick={() => setAllFinance(!allOn)}
                        className={'w-full flex items-center justify-between gap-2 h-11 px-3 rounded-xl border transition-colors ' + (allOn ? 'border-qp-sage/40 bg-qp-sage/[0.06]' : 'border-border-soft bg-surface-2/60 hover:border-border-strong')}>
                        <span className="inline-flex items-center gap-1.5">
                          <span className={'w-4 h-4 inline-flex ' + (allOn ? 'text-qp-sage' : 'text-text-3')}>{SHIELD}</span>
                          <span className="text-[12.5px] font-bold tracking-tight-1 text-text-1">Pay with SmartPay</span>
                        </span>
                        <span className={'relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ' + (allOn ? 'bg-qp-sage' : 'bg-border-strong')}>
                          <span className={'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-qp-sm transition-all ' + (allOn ? 'left-[18px]' : 'left-0.5')} />
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {anyOn && (
          <div className="border-b border-border-soft last:border-0">
            <button onClick={() => setLeaseOpen((v) => !v)} className="w-full flex items-center gap-2 py-2.5 text-left">
              <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${leaseOpen ? 'rotate-90' : ''}`}>{CHEV}</span>
              <span className="w-5 h-5 grid place-items-center rounded bg-qp-sage/15 text-qp-sage flex-shrink-0"><span className="w-4 h-4 inline-flex">{DOC}</span></span>
              <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">SmartPay</span>
              {sent && (
                <span className={'text-[9px] font-bold uppercase tracking-[0.07em] px-1.5 py-0.5 rounded ' + (complete ? 'bg-qp-sage/15 text-qp-sage' : 'bg-qp-yellow/20 text-[#8A6A00]')}>{complete ? 'Complete' : 'Pending'}</span>
              )}
            </button>
            <div className="acc" data-open={leaseOpen}>
              <div className="acc-clip">
                <div className="pl-[50px] pb-3 pt-0.5">
                  <LeaseWorkflow variant={leaseVariant} sent={sent} complete={complete} checking={checking} approval={approval} financedTotal={financedTotal} onSend={() => setConfirm(true)} onCheck={checkUpdates} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <SPFinanceFooter items={items} financedTotal={financedTotal} cta={complete ? 'Finalize lease' : 'Charge'} />

      {confirm && (
        <>
          <div onClick={() => setConfirm(false)} className="absolute inset-0 bg-black/45 z-40" />
          <div role="dialog" aria-modal="true" className="absolute z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden anim-in">
            <div className="p-5">
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-9 h-9 rounded-xl grid place-items-center bg-qp-sage/15 text-qp-sage flex-shrink-0"><span className="w-4.5 h-4.5 inline-flex">{DOC}</span></span>
                <h4 className="text-[15px] font-extrabold tracking-tight-2 text-text-1">Send lease agreement?</h4>
              </div>
              <p className="text-[12.5px] text-text-2 leading-snug mb-4">We'll send the SmartPay lease agreement to the customer's email and SMS for {money(financedTotal)} financed. They sign on their own device.</p>
              <div className="flex gap-2">
                <button onClick={() => setConfirm(false)} className="flex-1 h-10 rounded-xl border border-border-strong bg-surface text-[13px] font-bold text-text-1 hover:bg-surface-2 transition-colors">Cancel</button>
                <button onClick={sendAgreement} className="flex-1 h-10 rounded-xl bg-qp-sage text-white text-[13px] font-bold shadow-qp-sm hover:brightness-105 transition-all">Send</button>
              </div>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-5 z-[60] anim-in">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg text-[12.5px] font-semibold text-white whitespace-nowrap" style={{ background: '#181812' }}>
            <span className="w-4 h-4 inline-flex text-qp-sage">{Icon.check}</span>{toast}
          </div>
        </div>
      )}
      </aside>
    </div>
  );
}

const CARD = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19"/><path d="M6 15h4"/></svg>;
const MAIL = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6 8.5-6"/></svg>;
const CAL = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9h18M8 2.5v4M16 2.5v4"/></svg>;

// Eligibility check drawer — email + DOB soft check that returns an approval.
// DS tokens only; self-contained (no smartpay-2 dependency) so it works in the
// Canvas and the Option-2 shell alike.
const spmEmailErr = (v) => (!v ? 'Required' : !/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(v) ? 'Invalid email' : '');
const spmDobErr = (v) => {
  if (!v) return 'Required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Format: YYYY-MM-DD';
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return 'Not a valid date';
  if (dt >= new Date(new Date().setHours(0, 0, 0, 0))) return 'Date must be in the past';
  return '';
};

function SPMField({ label, icon, value, onChange, placeholder, err, touched, onBlur }) {
  const show = touched && err;
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-[0.08em] mb-1.5 text-text-3">{label}</label>
      <div className="relative">
        <span className={'absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] inline-flex pointer-events-none ' + (show ? 'text-qp-red' : 'text-qp-sage')}>{icon}</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder}
          className={'w-full h-[46px] pl-10 pr-3 rounded-lg text-[13px] bg-surface-2 text-text-1 placeholder:text-text-3 border-[1.5px] transition-colors ' + (show ? 'border-qp-red' : 'border-border-strong focus:border-qp-sage')} />
      </div>
      {show && <div className="text-[11px] font-semibold mt-1.5 text-qp-red">{err}</div>}
    </div>
  );
}

function SPMCheckDrawer({ open, limit, onClose, onApproved, onToast }) {
  const [email, setEmail] = React.useState('');
  const [dob, setDob] = React.useState('');
  const [touched, setTouched] = React.useState({ email: false, dob: false });
  const [sim, setSim] = React.useState('approved');
  const [loading, setLoading] = React.useState(false);
  const eErr = spmEmailErr(email), dErr = spmDobErr(dob);
  const submit = () => {
    setTouched({ email: true, dob: true });
    if (eErr || dErr) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (sim === 'incomplete') { onToast('Application in progress — not yet approved'); onClose(); }
      else onApproved(limit);
    }, 1000);
  };
  return (
    <>
      <div onClick={onClose} className={'absolute inset-0 z-[80] transition-opacity duration-200 ' + (open ? 'opacity-100' : 'opacity-0 pointer-events-none')} style={{ background: 'rgba(0,0,0,0.4)' }} />
      <div role="dialog" aria-modal="true" aria-label="SmartPay eligibility" className={'absolute z-[81] top-0 right-0 h-full w-[440px] max-w-[94%] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col transition-transform duration-200 ease-out ' + (open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center gap-3 px-5 h-14 border-b border-border-soft flex-shrink-0">
          <span className="w-8 h-8 rounded-lg grid place-items-center bg-qp-sage/[0.12] text-qp-sage flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{SHIELD}</span></span>
          <span className="text-[15px] font-bold tracking-tight-2 text-text-1 flex-1">SmartPay check</span>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 transition-colors"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <h3 className="text-[17px] font-extrabold m-0 text-text-1 tracking-tight-2">Check eligibility</h3>
          <p className="text-[12.5px] mt-1.5 mb-5 text-text-2 leading-snug">Enter the customer's details to see their approval amount. Soft check — no impact to credit.</p>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <SPMField label="Email address" icon={MAIL} value={email} onChange={setEmail} placeholder="you@example.com" err={eErr} touched={touched.email} onBlur={() => setTouched((t) => ({ ...t, email: true }))} />
            <SPMField label="Date of birth" icon={CAL} value={dob} onChange={setDob} placeholder="YYYY-MM-DD" err={dErr} touched={touched.dob} onBlur={() => setTouched((t) => ({ ...t, dob: true }))} />
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-3">Demo:</span>
              <div className="flex rounded-lg p-0.5 gap-0.5 border border-border-soft bg-surface-2">
                {[{ v: 'approved', l: 'Approved' }, { v: 'incomplete', l: 'In progress' }].map((o) => (
                  <button type="button" key={o.v} onClick={() => setSim(o.v)} className={'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ' + (sim === o.v ? 'bg-qp-sage text-white' : 'text-text-2')}>{o.l}</button>
                ))}
              </div>
            </div>
          </form>
        </div>
        <div className="flex items-center gap-2.5 px-5 py-4 border-t border-border-soft flex-shrink-0">
          <button onClick={onClose} className="h-11 px-5 rounded-xl border border-border-soft bg-surface text-text-1 text-[13px] font-semibold hover:bg-surface-2 transition-colors">Cancel</button>
          <div className="flex-1" />
          <button onClick={submit} disabled={loading} className="h-11 px-5 rounded-xl bg-qp-sage text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-qp-sm hover:brightness-[1.05] active:translate-y-px transition-all disabled:opacity-60">
            {loading && <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin opacity-80" />}Check status
          </button>
        </div>
      </div>
    </>
  );
}
const ARROW = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>;
const SPARK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>;

// ─────────────────────────────────────────────────────────────────────
// SmartPay-via-modal cart — no per-line toggle, no lease accordion.
// A single "Pay with SmartPay" button sits directly above the subtotal.
// Clicking it opens a modal running the full lease lifecycle (SP2 flow):
// left rail = available balance + financed items, right = a stepper with the
// active-step action. The modal can be dismissed mid-application; the cart
// button then reflects the live status until the lease is active.
// ─────────────────────────────────────────────────────────────────────
const SPM_STEPS = [
  { key: 'agreement', short: 'Agreement', label: 'Send agreement', icon: DOC,        desc: 'Send the lease agreement to the customer to review and sign on their own device.' },
  { key: 'funding',   short: 'Funding',   label: 'Funding',         icon: CARD,       desc: 'Waiting for the customer to sign the agreement and complete funding on their device.' },
  { key: 'complete',  short: 'Complete',  label: 'Lease complete',  icon: Icon.check, desc: 'Customer complete — the lease is funded and ready to finalize.' },
];

function SPMBalance({ approval, eligible, selected, onToggle, editable, financedTotal }) {
  const available = Math.max(approval - financedTotal, 0);
  const pct = Math.min(100, Math.round((financedTotal / approval) * 100));
  return (
    <div className="rounded-xl border border-border-soft bg-surface overflow-hidden">
      <div className="px-4 pt-4 pb-3.5 border-b border-border-soft">
        <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-qp-sage">Available balance</div>
        <div className="flex items-end gap-2 mt-1.5">
          <span className="text-[26px] font-extrabold font-mono tabular-nums leading-none text-qp-moss tracking-tight-2">{money(available)}</span>
          <span className="text-[11px] font-semibold pb-0.5 text-text-3">available</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden my-3 bg-qp-sage/15"><div className="h-full rounded-full bg-qp-sage transition-all" style={{ width: pct + '%' }} /></div>
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="text-text-2">Lease used <span className="font-mono font-bold text-text-1">{money(financedTotal)}</span></span>
          <span className="text-text-2 text-right">Approved <span className="font-mono font-bold text-text-1">{money(approval)}</span></span>
        </div>
      </div>
      <div className="flex items-center gap-2 px-4 pt-3 pb-1">
        <span className="w-4 h-4 inline-flex text-qp-sage">{SHIELD}</span>
        <h4 className="text-[12px] font-bold tracking-tight-1 text-text-1 m-0">{editable ? 'Select items to finance' : 'Financed items'}</h4>
        <span className="text-[10px] font-semibold text-text-3 uppercase tracking-wider ml-auto">{eligible.filter((e) => selected[e.idx]).length}/{eligible.length}</span>
      </div>
      <div className="px-2 pb-2.5">
        {eligible.map(({ it, idx }) => {
          const on = !!selected[idx];
          const rowInner = (
            <>
              <span className={'w-5 h-5 rounded-md border grid place-items-center flex-shrink-0 transition-colors ' + (on ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}>
                <span className="w-3 h-3 inline-flex">{Icon.check}</span>
              </span>
              <span className={`w-8 h-8 grid place-items-center rounded-lg flex-shrink-0 ${CAT[it.cat].tile} ${CAT[it.cat].fg}`}><span className="w-4 h-4 inline-flex">{CAT[it.cat].icon}</span></span>
              <div className="flex-1 min-w-0 text-left">
                <div className={'text-[12px] font-semibold truncate leading-tight ' + (on ? 'text-text-1' : 'text-text-2')}>{it.title}</div>
                {it.sub && <div className="text-[10px] text-text-3 truncate">{it.sub}</div>}
              </div>
              <div className={'text-[12px] font-bold font-mono tabular-nums ' + (on ? 'text-text-1' : 'text-text-3')}>{money(line(it))}</div>
            </>
          );
          return editable ? (
            <button key={idx} onClick={() => onToggle(idx)} className={'w-full flex items-center gap-2.5 px-2 py-2 rounded-lg transition-colors ' + (on ? 'bg-qp-sage/[0.05]' : 'hover:bg-surface-2')}>{rowInner}</button>
          ) : (
            <div key={idx} className={'flex items-center gap-2.5 px-2 py-2 rounded-lg ' + (on ? '' : 'opacity-45')}>{rowInner}</div>
          );
        })}
      </div>
    </div>
  );
}

function SPMStatusPill({ stepIndex, done }) {
  const cfg = done
    ? { c: 'text-qp-sage', bg: 'bg-qp-sage/10', label: 'Lease active' }
    : stepIndex >= 1
    ? { c: 'text-[#8A6A00]', bg: 'bg-qp-yellow/20', label: 'Pending signature' }
    : { c: 'text-qp-sage', bg: 'bg-qp-sage/10', label: 'Approved' };
  return <span className={`text-[10.5px] font-bold uppercase tracking-[0.05em] px-2.5 py-1 rounded-full whitespace-nowrap ${cfg.c} ${cfg.bg}`}>{cfg.label}</span>;
}

// Right slide-in drawer running the lease: customer standing, item selection,
// send agreement, then poll for signature. DS tokens throughout.
function SPMDrawer({ open, approval, eligible, nonEligible, selected, onToggle, financedTotal, stepIndex, loading, onClose, onSend, onRefresh }) {
  const sent = stepIndex >= 1;
  const active = stepIndex >= 2;
  const editable = stepIndex === 0;
  const count = eligible.filter((e) => selected[e.idx]).length;
  const available = Math.max(approval - financedTotal, 0);
  const pct = Math.min(100, Math.round((financedTotal / approval) * 100));
  const exceeds = financedTotal > approval;
  const weekly = financedTotal > 0 ? Math.ceil((financedTotal * 1.6) / 52) : 0;
  const canSend = financedTotal > 0 && !exceeds;
  const stat = (l, v, accent) => (
    <div className="flex-1 bg-surface-2 border border-border-soft rounded-xl px-3 py-2.5">
      <div className="text-[11px] text-text-2 leading-tight">{l}</div>
      <div className={'font-mono font-bold text-[15px] tabular-nums mt-0.5 ' + (accent ? 'text-qp-sage' : 'text-text-1')}>{v}</div>
    </div>
  );
  return (
    <>
      <div onClick={onClose} className={'absolute inset-0 z-[80] transition-opacity duration-200 ' + (open ? 'opacity-100' : 'opacity-0 pointer-events-none')} style={{ background: 'rgba(0,0,0,0.4)' }} />
      <div role="dialog" aria-modal="true" aria-label="SmartPay lease" className={'absolute z-[81] top-0 right-0 h-full w-[440px] max-w-[94%] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col transition-transform duration-200 ease-out ' + (open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center gap-3 px-5 h-14 border-b border-border-soft flex-shrink-0">
          <span className="w-8 h-8 rounded-lg grid place-items-center bg-qp-sage/[0.12] text-qp-sage flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{CARD}</span></span>
          <span className="text-[15px] font-bold tracking-tight-2 text-text-1 flex-1">SmartPay lease</span>
          <SPMStatusPill stepIndex={stepIndex} done={active} />
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 transition-colors"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">Customer standing</div>
          <div className="flex gap-2.5">
            {stat('Approved limit', money(approval))}
            {stat('Used this sale', money(financedTotal))}
            {stat('Available', money(available), true)}
          </div>
          <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden mt-3"><div className="h-full bg-qp-sage rounded-full transition-all" style={{ width: pct + '%' }} /></div>

          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 mt-5 mb-1">Select items to lease</div>
          <div>
            {eligible.map(({ it, idx }) => {
              const on = !!selected[idx];
              const inner = (
                <>
                  <span className={'w-[18px] h-[18px] rounded-md border grid place-items-center flex-shrink-0 transition-colors ' + (on ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}><span className="w-3 h-3 inline-flex">{Icon.check}</span></span>
                  <div className="flex-1 min-w-0 text-left">
                    <div className={'text-[13.5px] font-semibold leading-tight ' + (on ? 'text-text-1' : 'text-text-2')}>{it.title}</div>
                    {it.sub && <div className="text-[12px] text-text-3 truncate">{it.sub}</div>}
                  </div>
                  <span className="text-[13px] font-mono tabular-nums text-text-1">{money(line(it))}</span>
                </>
              );
              return editable
                ? <button key={idx} onClick={() => onToggle(idx)} className="w-full flex items-center gap-3 py-2.5 border-b border-border-soft">{inner}</button>
                : <div key={idx} className={'flex items-center gap-3 py-2.5 border-b border-border-soft ' + (on ? '' : 'opacity-55')}>{inner}</div>;
            })}
            {nonEligible.map((it, k) => (
              <div key={'n' + k} className="flex items-center gap-3 py-2.5 border-b border-border-soft opacity-55">
                <span className="w-[18px] h-[18px] rounded-md border border-border-strong flex-shrink-0" />
                <div className="flex-1 min-w-0"><div className="text-[13.5px] font-semibold text-text-1 leading-tight">{it.title}</div><div className="text-[12px] text-text-3">Not lease-eligible</div></div>
                <span className="text-[13px] font-mono tabular-nums text-text-1">{money(line(it))}</span>
              </div>
            ))}
          </div>

          {exceeds && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-qp-yellow/15 border border-qp-yellow/40 text-[12px] font-semibold text-[#8A6A00] flex items-center gap-2">
              <span className="w-4 h-4 inline-flex flex-shrink-0">{CLOCK}</span>Selection exceeds available SmartPay balance
            </div>
          )}

          {financedTotal > 0 && (
            <div className="mt-4 rounded-xl bg-qp-sage/[0.08] border border-qp-sage/25 px-3.5 py-3">
              <div className="flex items-center justify-between text-[13px] font-bold text-qp-moss">
                <span>{count} item{count > 1 ? 's' : ''} selected</span><span className="font-mono tabular-nums">{money(financedTotal)}</span>
              </div>
              <div className="text-[12px] text-qp-sage mt-0.5">12-month lease · ~{money(weekly)}/week · early purchase available</div>
            </div>
          )}

          {sent && (
            <div className="mt-3.5 rounded-xl border border-dashed border-border-strong px-3.5 py-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-text-1">
                <span className="w-4 h-4 inline-flex text-qp-sage">{active ? SHIELD : DOC}</span>{active ? 'Agreement signed' : 'Agreement sent to customer email / SMS'}
              </div>
              <div className="text-[12px] text-text-2 mt-1">{active ? 'Lease is active — items are locked to the lease.' : 'Waiting for the customer to sign. Use “Check for updates” to refresh status.'}</div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 px-5 py-4 border-t border-border-soft flex-shrink-0">
          <button onClick={onClose} className="h-11 px-5 rounded-xl border border-border-soft bg-surface text-text-1 text-[13px] font-semibold hover:bg-surface-2 transition-colors">Close</button>
          <div className="flex-1" />
          {editable && (
            <button onClick={onSend} disabled={loading || !canSend} className="h-11 px-5 rounded-xl bg-qp-red text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-qp-btn hover:brightness-[1.05] active:translate-y-px transition-all disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none">
              {loading && <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin opacity-80" />}Send lease agreement
            </button>
          )}
          {sent && !active && (
            <button onClick={onRefresh} disabled={loading} className="h-11 px-5 rounded-xl bg-qp-sage text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-qp-sm hover:brightness-[1.05] active:translate-y-px transition-all disabled:opacity-60">
              <span className={'w-4 h-4 inline-flex ' + (loading ? 'q-spin' : '')}>{REFRESH}</span>{loading ? 'Checking…' : 'Check for updates'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function SmartPayCartModalFlow({ items = SP_ITEMS, approval = SP_APPROVAL }) {
  const [open, setOpen] = React.useState({});
  const isOpen = (cat) => open[cat] ?? true;
  const [modal, setModal] = React.useState(false);
  const [approved, setApproved] = React.useState(false);
  const [amount, setAmount] = React.useState(0);
  const [checkOpen, setCheckOpen] = React.useState(false);
  const grantApproval = (amt) => { setAmount(amt); setApproved(true); setCheckOpen(false); showToast(`Approved · ${money(amt)} available`); };
  const [stepIndex, setStepIndex] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const showToast = (msg) => { setToast(msg); clearTimeout(window.__qToast); window.__qToast = setTimeout(() => setToast(null), 3000); };

  const eligible = items.map((it, idx) => ({ it, idx })).filter((r) => r.it.sp && !isInfo(r.it));
  const [selected, setSelected] = React.useState(() => { const o = {}; eligible.forEach((e) => { o[e.idx] = true; }); return o; });
  const toggleSel = (idx) => setSelected((s) => ({ ...s, [idx]: !s[idx] }));
  const financed = eligible.filter((e) => selected[e.idx]).map((e) => e.it);
  const financedTotal = +financed.reduce((s, it) => s + line(it), 0).toFixed(2);
  const nonEligible = items.filter((i) => !isInfo(i) && !i.sp);
  const started = stepIndex > 0;
  const done = stepIndex >= 2;
  const active = stepIndex >= 2;

  const sendAgreement = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setStepIndex(1); showToast('Agreement sent to customer email/SMS'); }, 950);
  };
  // Refresh = fetch the live SmartPay status. Advances Funding → Complete.
  const refresh = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (stepIndex === 1) { setStepIndex(2); showToast('Customer complete — lease funded'); }
      else showToast('Status refreshed — no change');
    }, 900);
  };
  const cancel = () => { setStepIndex(0); setModal(false); showToast('Application cancelled'); };

  const groups = GROUP_ORDER
    .map((cat) => ({ cat, rows: items.map((it, idx) => ({ it, idx })).filter((r) => r.it.cat === cat) }))
    .filter((g) => g.rows.length);
  const billable = items.filter((i) => !isInfo(i));
  const subtotal = +billable.reduce((s, i) => s + line(i), 0).toFixed(2);
  const tax = +(subtotal * 0.07).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);
  const dueToday = +(total - (active ? financedTotal : 0)).toFixed(2);
  const hasActivation = items.some((i) => i.cat === 'activation');
  const deletableCount = items.filter((i) => i.cat === 'service').length + (hasActivation ? 1 : 0);

  const statusText = done ? 'Lease funded — ready to finalize' : started ? 'In progress · Funding' : null;

  return (
    <div className="w-full h-full flex relative overflow-hidden" style={{ background: 'var(--bg, #F6F4F0)' }}>
      <div className="flex-1" />
      <aside className="relative w-[380px] flex flex-col bg-surface border-l border-border-soft h-full overflow-hidden">
        <CartHeader icon={BASKET} count={deletableCount}
          accessory={started ? <span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.07em] text-qp-sage bg-qp-sage/[0.12] px-1.5 py-0.5 rounded"><span className="w-3 h-3 inline-flex">{SHIELD}</span>SmartPay</span> : undefined} />
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-1">
          {groups.map(({ cat, rows }) => {
            const c = CAT[cat];
            const priced = rows.filter((r) => !isInfo(r.it));
            const sub = +priced.reduce((s, r) => s + line(r.it), 0).toFixed(2);
            const o = isOpen(cat);
            const perRowDelete = cat === 'service';
            const groupDelete = cat === 'activation';
            return (
              <div key={cat} className="border-b border-border-soft last:border-0">
                <button onClick={() => setOpen((s) => ({ ...s, [cat]: !o }))} className="w-full flex items-center gap-2 py-2.5 text-left">
                  <span className={`w-3.5 h-3.5 inline-flex text-text-3 transition-transform ${o ? 'rotate-90' : ''}`}>{CHEV}</span>
                  <span className={`w-5 h-5 grid place-items-center rounded ${c.tile} ${c.fg} flex-shrink-0`}><span className="w-4 h-4 inline-flex">{c.icon}</span></span>
                  <span className="text-[11.5px] font-bold tracking-tight-1 text-text-1 flex-1">{c.label}</span>
                  <span className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{priced.length ? money(sub) : ''}</span>
                </button>
                <div className="acc" data-open={o}>
                  <div className="acc-clip">
                    <div className="pl-[50px] pb-1.5">
                      {rows.map(({ it, idx }, i) => {
                        const info = isInfo(it);
                        const field = info || it.asField;
                        const eligible = it.sp && !info;
                        const rowDelete = perRowDelete || (groupDelete && i === 0);
                        return (
                          <div key={idx} className={`acc-row group/row relative ${field ? 'py-1' : 'py-1.5'}`} style={{ transitionDelay: o ? `${60 + i * 45}ms` : '0ms' }}>
                            {rowDelete && (
                              <button className="absolute -left-8 top-[13px] -translate-y-1/2 w-7 h-7 grid place-items-center rounded-md text-text-3 hover:bg-qp-red/10 hover:text-qp-red active:bg-qp-red/15 transition-all" aria-label={groupDelete ? 'Remove activation' : 'Remove item'}>
                                <span className="w-4 h-4 inline-flex">{TRASH}</span>
                              </button>
                            )}
                            {field ? (
                              <div className="flex items-center gap-2">
                                <span className="text-[12px] font-normal text-text-2 w-[84px] flex-shrink-0 truncate">{it.sub}</span>
                                <span className="flex-1 min-w-0 text-[12px] font-normal text-text-1 truncate text-right">{it.title}</span>
                                {!info && (
                                  eligible && active && selected[idx] ? (
                                    <span className="flex items-center gap-1.5 flex-shrink-0">
                                      <span className="text-[9.5px] font-bold uppercase tracking-[0.04em] bg-qp-sage/[0.12] text-qp-sage px-1.5 py-0.5 rounded-full">Leased</span>
                                      <span className="text-[12px] font-semibold font-mono tabular-nums text-qp-sage">{money(line(it))}</span>
                                    </span>
                                  ) : (
                                    <span className="text-[12px] font-semibold font-mono tabular-nums flex-shrink-0 text-text-1">{money(line(it))}</span>
                                  )
                                )}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="text-[12px] font-semibold text-text-1 truncate leading-tight">{it.title}</div>
                                  {it.sub && <div className="text-[10px] text-text-2 truncate">{it.sub}</div>}
                                </div>
                                <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums w-[56px] text-right">{money(line(it))}</div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-4 border-t border-border-soft flex-shrink-0">
          {/* Before approval: SmartPay check box. After: the lease pill. */}
          {!approved ? (
            <div className="mb-3 rounded-xl border border-border-soft bg-surface-2 px-3 py-2.5 flex items-center gap-2.5">
              <span className="text-[12.5px] font-bold text-text-1 flex-1 min-w-0">SmartPay financing</span>
              <button onClick={() => setCheckOpen(true)} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-[12.5px] font-bold border border-qp-sage/40 bg-surface text-qp-sage hover:bg-qp-sage/[0.06] active:translate-y-px transition-colors flex-shrink-0">
                <span className="w-[16px] h-[16px] inline-flex">{SHIELD}</span>SmartPay Check
              </button>
            </div>
          ) : (
          <button onClick={() => setModal(true)} className={'w-full mb-2.5 flex items-center justify-center gap-2 h-11 rounded-full border text-[13px] font-semibold transition-colors ' + (started && !active ? 'border-qp-yellow/60 text-[#8A6A00] bg-qp-yellow/[0.06] hover:bg-qp-yellow/12' : 'border-qp-sage/60 text-qp-sage bg-surface hover:bg-qp-sage/[0.06]')}>
            <span className={'w-2 h-2 rounded-full ' + (started && !active ? 'bg-qp-yellow' : 'bg-qp-sage')} />
            {active
              ? `SmartPay lease · ${financed.length} item${financed.length > 1 ? 's' : ''} · ${money(financedTotal)}`
              : started
              ? 'SmartPay · waiting for customer signature'
              : `Lease with SmartPay · Available ${money(amount)}`}
          </button>
          )}
          <div className="space-y-1 mb-3.5">
            <Row label="Subtotal" value={money(subtotal)} />
            {active && financedTotal > 0 && (
              <div className="flex justify-between text-[12px] text-qp-sage font-semibold">
                <span>Leased with SmartPay</span>
                <span className="font-mono tabular-nums">−{money(financedTotal)}</span>
              </div>
            )}
            <Row label="Tax (7%)" value={money(tax)} />
            <div className="flex justify-between text-[16px] font-bold text-text-1 pt-2 border-t border-border-soft mt-2">
              <span>{active ? 'Due today' : 'Total'}</span><span className="font-mono tabular-nums">{money(dueToday)}</span>
            </div>
          </div>
          <div className="w-full h-[52px] rounded-xl bg-qp-red text-white text-sm font-bold tracking-tight-2 shadow-qp-btn grid place-items-center px-3">
            <span className="whitespace-nowrap">Charge · {money(dueToday)}</span>
          </div>
        </div>

        {toast && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-5 z-[90] anim-in">
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg text-[12.5px] font-semibold text-white whitespace-nowrap" style={{ background: '#181812' }}>
              <span className="w-4 h-4 inline-flex text-qp-sage">{Icon.check}</span>{toast}
            </div>
          </div>
        )}
      </aside>

      <SPMDrawer open={modal} approval={amount} eligible={eligible} nonEligible={nonEligible} selected={selected} onToggle={toggleSel} financedTotal={financedTotal} stepIndex={stepIndex} loading={loading}
        onClose={() => setModal(false)} onSend={sendAgreement} onRefresh={refresh} />
      <SPMCheckDrawer open={checkOpen} limit={approval} onClose={() => setCheckOpen(false)} onApproved={grantApproval} onToast={showToast} />
    </div>
  );
}

// ── Canvas composition ───────────────────────────────────────────────
function CartOptions() {
  return (
    <DesignCanvas>
      <DCSection id="carts" title="Cart — mixed basket explorations" subtitle="The POS now sells devices & accessories alongside services. Collapsible category groups (click a header to collapse) vs. a compact scan-first list, shown at the cart's true 380px width. Option B shows an Activation order split into Account + Activation groups; dustbins stay hidden until you tap the edit control.">
        <DCArtboard id="b2" label="A · Collapsible — always-on remove" width={380} height={760}><GroupedCart trashUnder="icon" /></DCArtboard>
        <DCArtboard id="b3" label="B · Activation order — remove on demand" width={380} height={1140}><GroupedCart trashUnder="icon" removeToggle items={ACT_ITEMS} /></DCArtboard>
        <DCArtboard id="c1" label="C · Compact, scan-first" width={380} height={760}><CompactCart /></DCArtboard>
        <DCArtboard id="d1" label="D · Labeled accordion (per screenshot)" width={380} height={880}><LabeledCart /></DCArtboard>
        <DCArtboard id="e1" label="E · delete — left gutter" width={380} height={880}><GroupedCartE deleteVariant="gutter" /></DCArtboard>
        <DCArtboard id="f1" label="F · delete — row trailing" width={380} height={880}><GroupedCartE deleteVariant="trailing" /></DCArtboard>
        <DCArtboard id="g1" label="G · delete — header + service trailing" width={380} height={880}><GroupedCartE deleteVariant="header" /></DCArtboard>
        <DCArtboard id="h1" label="H · delete — full-width bar (outlined)" width={380} height={940}><GroupedCartE deleteVariant="barText" /></DCArtboard>
        <DCArtboard id="i1" label="I · delete — full-width bar (tinted)" width={380} height={940}><GroupedCartE deleteVariant="barTint" /></DCArtboard>
        <DCArtboard id="j1" label="J · delete — right-edge text link" width={380} height={880}><GroupedCartE deleteVariant="link" /></DCArtboard>
        <DCArtboard id="k1" label="K · delete — slim icon bar" width={380} height={920}><GroupedCartE deleteVariant="barIcon" /></DCArtboard>
        <DCArtboard id="l1" label="L · delete — filled gutter pill" width={380} height={880}><GroupedCartE deleteVariant="gutterPill" /></DCArtboard>
      </DCSection>
      <DCSection id="smartpay" title="SmartPay financing in the cart" subtitle="Same cart chrome — the only change is per-line financing. Financeable rows (device + plan) get a “Pay with SmartPay” Yes/No toggle; when Yes, the price tints green with a shield, and a green SmartPay summary lists the financed items against the customer's approval with the funds still available. Interactive — toggle Yes/No to watch the summary recompute.">
        <DCArtboard id="h2" label="H · Base — Simple Mobile order (copy)" width={380} height={620}><GroupedCartE items={SP_ITEMS} deleteVariant="gutter" /></DCArtboard>
        <DCArtboard id="i2" label="I · SmartPay — toggle per line + funds summary" width={380} height={720}><SmartPayCart /></DCArtboard>
        <DCArtboard id="j2" label="J · SmartPay — per-line finance cards" width={380} height={720}><SmartPayLineCart /></DCArtboard>
        <DCArtboard id="k2" label="K · Minimal — base H + per-line sage switch" width={380} height={620}><SmartPayMinimalCart /></DCArtboard>
        <DCArtboard id="l2" label="L · Option I + delete flow + revamped summary" width={380} height={720}><SmartPayCartL /></DCArtboard>
      </DCSection>
      <DCSection id="smartpay-tx" title="SmartPay — base H + transaction summaries" subtitle="All four keep the Option H base exactly: left-gutter delete (one for the activation unit, one per service line) and the larger Yes/No financing toggle. What changes is the SmartPay transaction summary and a finance-aware footer that splits the register total into what SmartPay covers and what's due today. Toggle Yes/No to watch every figure recompute.">
        <DCArtboard id="m2" label="M · Approval donut + balance breakdown" width={380} height={760}><SmartPayCartH summary="donut" /></DCArtboard>
        <DCArtboard id="n2" label="N · Split — SmartPay covers vs available" width={380} height={760}><SmartPayCartH summary="split" /></DCArtboard>
        <DCArtboard id="o2" label="O · Lease framing — $/mo on moss card" width={380} height={760}><SmartPayCartH summary="lease" /></DCArtboard>
        <DCArtboard id="p2" label="P · Minimal strip + finance-aware footer" width={380} height={740}><SmartPayCartH summary="strip" /></DCArtboard>
        <DCArtboard id="p3" label="P′ · Touch-safe — deletes behind Edit mode" width={380} height={740}><SmartPayCartH summary="strip" editDelete /></DCArtboard>
      </DCSection>
      <DCSection id="smartpay-lease" title="SmartPay Lease — accordion workflow variants" subtitle="All are Option Q exactly — same cart, financing toggle, footer and reset. Only the SmartPay accordion workflow differs: how the balance, send-agreement action, and the pending → customer-complete status are presented. Send the agreement and hit “Check for updates” to watch each one advance.">
        <DCArtboard id="q2" label="Q₁ · Cards — balance + status panels" width={380} height={880}><SmartPayCartQ leaseVariant="cards" /></DCArtboard>
        <DCArtboard id="q3" label="Q₂ · Timeline — vertical lifecycle stepper" width={380} height={860}><SmartPayCartQ leaseVariant="timeline" /></DCArtboard>
        <DCArtboard id="q4" label="Q₃ · Banner — ultra-compact single row" width={380} height={800}><SmartPayCartQ leaseVariant="banner" /></DCArtboard>
        <DCArtboard id="q5" label="Q₄ · Mix — full balance + 3 status rows" width={380} height={900}><SmartPayCartQ leaseVariant="statusrows" /></DCArtboard>
        <DCArtboard id="q6" label="Q₅ · Mix — balance + horizontal progress" width={380} height={880}><SmartPayCartQ leaseVariant="hsteps" /></DCArtboard>
        <DCArtboard id="q7" label="Q₆ · Mix — dense balance + step pills" width={380} height={820}><SmartPayCartQ leaseVariant="compact" /></DCArtboard>
        <DCArtboard id="q8" label="Q₇ · Checklist — signable step list (DS)" width={380} height={920}><SmartPayCartQ leaseVariant="checklist" /></DCArtboard>
        <DCArtboard id="q9" label="Q₈ · Hero — moss status panel (DS)" width={380} height={880}><SmartPayCartQ leaseVariant="hero" /></DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

Object.assign(window, { SmartPayCartL, SmartPayCart, SmartPayCartQ, SmartPayCartModalFlow });
if (document.getElementById('root') && !window.__DC_EMBED && !window.__SOLO) {
  ReactDOM.createRoot(document.getElementById('root')).render(<CartOptions />);
}
