// Invoices — dealer POS invoicing surface (list screen + root router).
// Spec: uploads/invoice-design-spec.md. Two screens: list → detail.
// Business rules, status enum, validations and payload shapes preserved;
// presentation rebuilt on QPAY design-system tokens + ui.jsx primitives.

const { useState: useInv, useMemo: useMemoInv, useEffect: useEffectInv } = React;

// ── Status enum (1..6). statusDesc computed client-side, per spec. ────
const INV_STATUS = {
  1: { key: 'draft',    label: 'Draft',         fg: 'text-text-2',    bg: 'bg-surface-2 border border-border-soft', dot: 'bg-text-3',    glow: 'rgba(138,138,130,0.18)' },
  2: { key: 'pending',  label: 'Pending',       fg: 'text-[#8A6A00]', bg: 'bg-qp-yellow/15', dot: 'bg-qp-yellow', glow: 'rgba(250,174,66,0.22)' },
  3: { key: 'partial',  label: 'Partially paid',fg: 'text-qp-orange', bg: 'bg-qp-orange/10', dot: 'bg-qp-orange', glow: 'rgba(228,85,38,0.18)' },
  4: { key: 'paid',     label: 'Paid',          fg: 'text-qp-green',  bg: 'bg-qp-green/10',  dot: 'bg-qp-green',  glow: 'rgba(82,148,82,0.18)' },
  5: { key: 'voided',   label: 'Voided',        fg: 'text-qp-red',    bg: 'tint-red',    dot: 'bg-qp-red',    glow: 'rgba(185,35,29,0.18)' },
  6: { key: 'refunded', label: 'Refunded',      fg: 'text-qp-moss',   bg: 'bg-qp-moss/10',   dot: 'bg-qp-moss',   glow: 'rgba(15,61,53,0.18)' },
};
const INV_READY = [1, 2, 3];                     // ready-to-pay statuses
const INV_CARRIERS = {
  SimpleMobile: 'Simple Mobile', Cricket: 'Cricket', GenMobile: 'Gen Mobile',
  Att: 'AT&T', AttPostPaid: 'AT&T PostPaid', Spectrum: 'Spectrum', TracfoneByVz: 'Tracfone by Verizon', Verizon: 'Verizon',
};

const INV_FMT = (n) => '$' + (Number(n) || 0).toFixed(2);
// Timezone: follow code convention — browser-local toLocaleString (no fixed EST offset).
const INV_DATE = (iso) => {
  const d = new Date(iso);
  return { date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) };
};
const INV_DATETIME = (iso) => { const p = INV_DATE(iso); return p.date + ' · ' + p.time; };
const INV_ISODAY = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ── Mock data — field names/casing match the live DTOs ────────────────
const INV_ITEM_KITS = {
  sm: (c) => [
    { invoiceItemID: 9001, skuCode: 'SM-A15-64', invoiceItemDesc: 'Samsung Galaxy A15 64GB', serialNumber: '356938035643809', quantity: 1, unitPrice: 149.99, discount: 0, tax: 10.5, item_type: 'device', carrier: c, financed: true },
    { invoiceItemID: 9002, skuCode: 'SM-UNL-40', invoiceItemDesc: 'Simple Mobile Unlimited · 40', serialNumber: null, quantity: 1, unitPrice: 40, discount: 0, tax: 0, item_type: 'service_plan', carrier: c },
    { invoiceItemID: 9003, skuCode: 'ACC-CASE-A15', invoiceItemDesc: 'Rugged case · Galaxy A15', serialNumber: null, quantity: 1, unitPrice: 24.99, discount: 0, tax: 1.75, item_type: 'accessory', financed: true },
  ],
  carrier: (c, plan, price) => [
    { invoiceItemID: 9101, skuCode: 'DEV-MOTO-G', invoiceItemDesc: 'Moto G Play 2026', serialNumber: '354820116543210', quantity: 1, unitPrice: 89.99, discount: 10, tax: 5.6, item_type: 'device', carrier: c },
    { invoiceItemID: 9102, skuCode: 'PLN-' + c.slice(0, 3).toUpperCase(), invoiceItemDesc: plan, serialNumber: null, quantity: 1, unitPrice: price, discount: 0, tax: 0, item_type: 'service_plan', carrier: c },
  ],
  acc: () => [
    { invoiceItemID: 9201, skuCode: 'ACC-PWR-20K', invoiceItemDesc: 'Power bank 20,000 mAh', serialNumber: null, quantity: 2, unitPrice: 29.99, discount: 0, tax: 4.2, item_type: 'accessory' },
    { invoiceItemID: 9202, skuCode: 'ACC-CBL-USBC', invoiceItemDesc: 'USB-C braided cable 6ft', serialNumber: null, quantity: 3, unitPrice: 9.99, discount: 0, tax: 2.1, item_type: 'accessory' },
  ],
  zero: () => [
    { invoiceItemID: 9401, skuCode: 'PROMO-BOGO', invoiceItemDesc: 'Promotional SIM kit (no charge)', serialNumber: null, quantity: 1, unitPrice: 0, discount: 0, tax: 0, item_type: 'accessory' },
  ],
  pr: () => [
    { invoiceItemID: 9501, skuCode: 'BILL-ACP-UTIL', invoiceItemDesc: 'Utility bill payment · account 55210', serialNumber: null, quantity: 1, unitPrice: 84.5, discount: 0, tax: 0, item_type: 'service_plan', paymentRequest: true },
  ],
  refill: (c, plan, price) => [
    { invoiceItemID: 9301, skuCode: 'RFL-' + c.slice(0, 3).toUpperCase(), invoiceItemDesc: plan, serialNumber: null, quantity: 1, unitPrice: price, discount: 0, tax: 0, item_type: 'service_plan', carrier: c },
  ],
};

// [invoiceID, dayOffset, HH:MM, title, invoiceStatusID, userName, kind]
const INV_RAW = [
  // Every status is represented, plus the spec's edge cases: zero-total, no items,
  // SmartPay parse failure, awaiting funding, re-sign, generic PaymentRequest,
  // AttPostPaid (print hidden), refunded and partially-paid without SmartPay.
  [10436, 0, '17:05', 'Nadia Farouk', 1, 'M. Alvarez', 'zero'],
  [10435, 0, '16:48', 'Owen Blackwood', 1, 'J. Park', 'empty'],
  [10434, 0, '16:33', 'Camille Roux', 2, 'D. Okafor', 'smbroken'],
  [10433, 0, '16:26', 'Hector Silva', 2, 'M. Alvarez', 'sm'],
  [10432, 0, '16:20', 'Junie Alvarez', 3, 'J. Park', 'cricket'],
  [10431, 0, '16:18', 'Rosa Delgado', 6, 'D. Okafor', 'refill'],
  [10430, 0, '16:15', 'Malik Turner', 2, 'M. Alvarez', 'pr'],
  [10429, 0, '16:14', 'Elise Chen', 5, 'J. Park', 'sm'],
  [10428, 0, '16:12', 'Denise Holloway', 1, 'M. Alvarez', 'sm'],
  [10427, 0, '15:48', 'Marcus Bell', 2, 'M. Alvarez', 'cricket'],
  [10426, 0, '15:20', 'Yolanda Reyes', 4, 'J. Park', 'acc'],
  [10425, 0, '14:55', 'Priya Nadella', 1, 'M. Alvarez', 'attpost'],
  [10424, 0, '14:31', 'Thomas Wu', 4, 'J. Park', 'refill'],
  [10423, 0, '13:58', 'Aisha Kone', 3, 'M. Alvarez', 'sm'],
  [10422, 0, '13:14', 'Greg Santino', 4, 'D. Okafor', 'genmobile'],
  [10421, 0, '12:40', 'Frank Osei', 5, 'D. Okafor', 'acc'],
  [10420, 0, '11:52', 'Lena Vargas', 1, 'M. Alvarez', 'spectrum'],
  [10419, 0, '11:07', 'Omar Haddad', 4, 'J. Park', 'refill'],
  [10418, 0, '10:34', 'Grace Kim', 2, 'D. Okafor', 'tracfone'],
  [10417, 0, '09:58', 'David Cho', 4, 'M. Alvarez', 'att'],
  [10416, 0, '09:22', 'Maya Fischer', 1, 'J. Park', 'acc'],
  [10415, 0, '08:45', 'Ravi Menon', 4, 'M. Alvarez', 'cricket'],
  [10414, 1, '17:40', 'Sofia Ruiz', 4, 'D. Okafor', 'sm'],
  [10413, 1, '16:02', 'Bianca Rossi', 5, 'J. Park', 'refill'],
  [10412, 1, '14:18', 'Kwame Boateng', 4, 'M. Alvarez', 'genmobile'],
  [10411, 1, '11:26', 'Hana Suzuki', 4, 'D. Okafor', 'acc'],
  [10410, 2, '16:49', 'Leonard Pace', 6, 'J. Park', 'att'],
  [10409, 2, '13:03', 'The Okafor Family', 4, 'M. Alvarez', 'sm'],
  [10408, 2, '10:11', 'Ivan Petrov', 4, 'D. Okafor', 'refill'],
  [10407, 3, '15:37', 'Naomi Clark', 4, 'J. Park', 'cricket'],
  [10406, 3, '12:24', 'Diego Martín', 5, 'M. Alvarez', 'acc'],
  [10405, 4, '17:05', 'Claire Dubois', 4, 'D. Okafor', 'attpost'],
  [10404, 5, '14:52', 'Tariq Hassan', 4, 'J. Park', 'spectrum'],
  [10403, 6, '09:41', 'Wei Chen', 4, 'M. Alvarez', 'refill'],
];

const INV_TODAY = new Date(2026, 6, 30);
const INV_MAKE = ([invoiceID, off, hm, title, invoiceStatusID, userName, kind]) => {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date(INV_TODAY); d.setDate(d.getDate() - off); d.setHours(h, m, 0, 0);
  const items =
    kind === 'empty' ? [] :
    kind === 'zero' ? INV_ITEM_KITS.zero() :
    kind === 'pr' ? INV_ITEM_KITS.pr() :
    (kind === 'sm' || kind === 'smbroken') ? INV_ITEM_KITS.sm('SimpleMobile') :
    kind === 'acc' ? INV_ITEM_KITS.acc() :
    kind === 'cricket' ? INV_ITEM_KITS.carrier('Cricket', 'Cricket Unlimited · 55', 55) :
    kind === 'genmobile' ? INV_ITEM_KITS.carrier('GenMobile', 'Gen Mobile Talk & Text · 25', 25) :
    kind === 'att' ? INV_ITEM_KITS.carrier('Att', 'AT&T Prepaid Unlimited · 50', 50) :
    kind === 'attpost' ? INV_ITEM_KITS.carrier('AttPostPaid', 'AT&T PostPaid Enrollment', 65) :
    kind === 'spectrum' ? INV_ITEM_KITS.carrier('Spectrum', 'Spectrum Mobile Unlimited · 45', 45) :
    kind === 'tracfone' ? INV_ITEM_KITS.carrier('TracfoneByVz', 'Tracfone by Verizon · 35', 35) :
    INV_ITEM_KITS.refill('Cricket', 'Cricket Refill · 30', 30);
  const carrier = (items.find(i => i.carrier) || {}).carrier || null;
  const smartPay = kind === 'sm' || kind === 'smbroken';
  return {
    invoiceID, createDate: d.toISOString(), title, invoiceStatusID,
    quantity: items.reduce((s, i) => s + i.quantity, 0), userName,
    storeName: 'QPAY Retail · Scottsdale', branchCode: 'BR-2041',
    modifiedDate: d.toISOString(), modifiedBy: userName,
    notes: invoiceStatusID === 1 ? '' : invoiceStatusID === 5 ? 'Voided at customer request — SIM returned to stock.' : invoiceStatusID === 6 ? 'Refunded to original payment method.' : 'Customer requested paper receipt.',
    items, carrier, smartPay,
    smartPayData: (smartPay && kind !== 'smbroken') ? {
      applicationId: 'SP-' + invoiceID, approvedAmount: 400, email: title.split(' ')[0].toLowerCase() + '@example.com',
      firstInstallment: 49.5, totalAmountDueToday: 89.5,
      uiState: { agreementSent: invoiceStatusID !== 1, requiresResign: invoiceStatusID === 3, pendingAgreementAction: invoiceStatusID === 3 ? 'resend' : 'send' },
      funded: invoiceStatusID === 4,
    } : null,
  };
};
const INV_DATA = INV_RAW.map(INV_MAKE);

// Money math — line totals, financed credit, due today.
function invTotals(inv, financedOn) {
  const lines = inv.items.map(i => ({ ...i, lineTotal: +(i.unitPrice * i.quantity - i.discount + i.tax).toFixed(2) }));
  const orderTotal = +lines.reduce((s, i) => s + i.lineTotal, 0).toFixed(2);
  const fin = (inv.smartPay && inv.smartPayData) ? lines.filter(i => i.item_type !== 'service_plan' && (financedOn ? financedOn[i.invoiceItemID] !== false : true)) : [];
  const financed = +fin.reduce((s, i) => s + i.lineTotal, 0).toFixed(2);
  return { lines, orderTotal, financed, dueToday: +(orderTotal - financed).toFixed(2) };
}

// ═════════════════════════════════════════════════════════════════════
// Shared bits
// ═════════════════════════════════════════════════════════════════════
function InvToast({ msg, tone = 'ok' }) {
  if (!msg) return null;
  const cls = tone === 'err' ? 'bg-qp-red text-white border-qp-red' : tone === 'warn' ? 'bg-qp-yellow text-qp-black border-qp-yellow' : 'bg-qp-sage text-white border-qp-sage';
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[80] anim-toast">
      <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg border text-[12.5px] font-semibold ${cls}`}>
        <span className="w-4 h-4 inline-flex">{tone === 'ok' ? Icon.check : Icon.warning}</span>{msg}
      </div>
    </div>
  );
}

// Status flag — same pattern as the Orders table (uppercase, tinted, no dot).
function InvStatusFlag({ statusId, lg }) {
  const s = INV_STATUS[statusId];
  return (
    <span className={`inline-flex items-center font-bold uppercase tracking-wider rounded ${s.fg} ${s.bg} ${lg ? 'text-[10.5px] px-2.5 py-1' : 'text-[10px] px-2 py-0.5'}`}>{s.label}</span>
  );
}

function InvIconTile({ icon, tone = 'red', size = 44 }) {
  const tones = { red: 'tint-red text-qp-red', sage: 'bg-qp-sage/12 text-qp-sage', yellow: 'bg-qp-yellow/18 text-[#8A6A00]', neutral: 'bg-surface-2 text-text-2 border border-border-soft' };
  return (
    <span className={`grid place-items-center rounded-xl flex-shrink-0 ${tones[tone]}`} style={{ width: size, height: size }}>
      <span className="inline-flex" style={{ width: size * 0.5, height: size * 0.5 }}>{icon}</span>
    </span>
  );
}

function InvModal({ title, sub, children, onClose, footer, wide }) {
  useEffectInv(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div onClick={onClose} className="fixed inset-0 z-[70]" style={{ background: 'rgba(24,24,18,0.45)' }} />
      <div role="dialog" aria-modal="true" className={`fixed z-[71] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-border-soft rounded-2xl shadow-qp-lg flex flex-col anim-in ${wide ? 'w-[600px]' : 'w-[440px]'} max-h-[88vh]`}>
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{title}</h3>
            {sub && <div className="text-[11.5px] text-text-3 mt-1">{sub}</div>}
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">{children}</div>
        {footer && <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft bg-surface-2 rounded-b-2xl flex-shrink-0">{footer}</div>}
      </div>
    </>
  );
}

function InvDrawer({ title, sub, children, onClose, footer, width = 480 }) {
  return (
    <div className="fixed inset-0 z-[60]" style={{ background: 'rgba(24,24,18,0.45)' }} onClick={onClose ? onClose : undefined}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-modal="true"
        className="absolute top-0 right-0 h-full w-full bg-surface border-l border-border-soft shadow-qp-lg flex flex-col anim-drawer" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-[16px] font-bold tracking-tight-3 text-text-1 m-0">{title}</h3>
            {sub && <div className="text-[11.5px] text-text-3 mt-1">{sub}</div>}
          </div>
          {onClose && (
            <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
              <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">{children}</div>
        {footer && <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft bg-surface-2 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
}

// Label / value record row (read mode pattern used across QPAY prefs screens).
function InvRecord({ label, value, mono, className = '' }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2 border-b border-border-soft last:border-0 ${className}`}>
      <span className="text-[11px] text-text-3 flex-shrink-0">{label}</span>
      <span className={`text-[12.5px] font-semibold text-text-1 text-right ${mono ? 'font-mono tabular-nums' : ''}`}>{value}</span>
    </div>
  );
}

function InvSortHead({ label, field, active, dir, onSort, align }) {
  const on = active === field;
  return (
    <button onClick={() => onSort(field)}
      className={`group inline-flex items-center gap-1 uppercase tracking-wider font-bold transition-colors ${align === 'right' ? 'justify-end w-full' : ''} ${on ? 'text-text-1' : 'text-text-3 hover:text-text-2'}`}>
      {label}
      <span className="inline-flex flex-col leading-none -space-y-1">
        <span className={`text-[7px] ${on && dir === 'asc' ? 'text-qp-red' : 'text-border-strong group-hover:text-text-3'}`}>▲</span>
        <span className={`text-[7px] ${on && dir === 'desc' ? 'text-qp-red' : 'text-border-strong group-hover:text-text-3'}`}>▼</span>
      </span>
    </button>
  );
}

// ═════════════════════════════════════════════════════════════════════
// List screen
// ═════════════════════════════════════════════════════════════════════
function InvoiceList({ onOpen, notify, onCancel }) {
  const [error, setError] = useInv(false);
  const [range, setRange] = useInv('today');
  const [from, setFrom] = useInv(INV_ISODAY(INV_TODAY));
  const [to, setTo] = useInv(INV_ISODAY(INV_TODAY));
  const [status, setStatus] = useInv(0);
  const [group, setGroup] = useInv(false);
  const [collapsed, setCollapsed] = useInv({});
  const toggleGroup = (sid) => setCollapsed(m => ({ ...m, [sid]: !m[sid] }));
  const [q, setQ] = useInv('');
  const [sortField, setSortField] = useInv('createDate');
  const [sortDir, setSortDir] = useInv('desc');
  const [page, setPage] = useInv(0);
  const PER = 10;

  const fetchRows = (fail) => setError(!!fail);

  const applyRange = (key) => {
    const t = new Date(INV_TODAY), f = new Date(INV_TODAY);
    if (key === 'last7') f.setDate(f.getDate() - 6);
    if (key === 'last30') f.setDate(f.getDate() - 29);
    setRange(key); setFrom(INV_ISODAY(f)); setTo(INV_ISODAY(t)); setPage(0); fetchRows();
  };

  const dateErr = !from || !to ? 'noDates' : (new Date(from) > new Date(to) ? 'invalidRange' : null);

  const rows = useMemoInv(() => {
    const f = new Date(from + 'T00:00:00'), t = new Date(to + 'T23:59:59');
    let arr = INV_DATA.filter(i => { const d = new Date(i.createDate); return d >= f && d <= t; });
    if (status) arr = arr.filter(i => i.invoiceStatusID === status);
    if (q.trim()) {
      const ql = q.trim().toLowerCase();
      arr = arr.filter(i => i.title.toLowerCase().includes(ql) || String(i.invoiceID).includes(ql));
    }
    arr = [...arr].sort((a, b) => {
      let r;
      if (sortField === 'title') r = a.title.localeCompare(b.title);
      else if (sortField === 'invoiceID') r = a.invoiceID - b.invoiceID;
      else if (sortField === 'invoiceStatusID') r = a.invoiceStatusID - b.invoiceStatusID;
      else if (sortField === 'quantity') r = a.quantity - b.quantity;
      else r = new Date(a.createDate) - new Date(b.createDate);
      return sortDir === 'asc' ? r : -r;
    });
    return arr;
  }, [from, to, status, q, sortField, sortDir]);

  const toggleSort = (f) => {
    if (sortField === f) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(f); setSortDir(f === 'createDate' ? 'desc' : 'asc'); }
    setPage(0);
  };

  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const safePage = Math.min(page, pages - 1);
  const slice = group ? rows : rows.slice(safePage * PER, safePage * PER + PER);
  const filtersOn = !!q.trim() || status !== 0 || range !== 'today';
  const resetFilters = () => { setQ(''); setStatus(0); applyRange('today'); };

  const groups = useMemoInv(() => {
    if (!group) return null;
    const map = new Map();
    rows.forEach(r => { const k = r.invoiceStatusID; if (!map.has(k)) map.set(k, []); map.get(k).push(r); });
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [group, rows]);

  const dateCls = "h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors";
  const selCls = "h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 outline-none focus:border-qp-red transition-colors";

  const Head = () => (
    <thead>
      <tr className="text-text-3 text-[9.5px] uppercase tracking-wider font-bold border-b border-border-soft bg-surface-2/40">
        <th className="text-left px-3 pl-4 py-2.5"><InvSortHead label="Invoice" field="title" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
        <th className="text-left px-3 py-2.5"><InvSortHead label="Date & time" field="createDate" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
        <th className="text-left px-3 py-2.5"><InvSortHead label="Status" field="invoiceStatusID" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
        <th className="text-left px-3 py-2.5"><InvSortHead label="Qty" field="quantity" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
        <th className="text-left px-3 py-2.5">User</th>
        <th className="text-right px-3 pr-4 py-2.5">Action</th>
      </tr>
    </thead>
  );

  const Row = ({ i }) => {
    const d = INV_DATE(i.createDate);
    const voided = i.invoiceStatusID === 5;
    return (
      <tr className="border-t border-border-soft hover:bg-surface-2 transition-colors">
        <td className="px-3 pl-4 py-2.5 align-middle">
          <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
            <span className="text-[12.5px] font-bold text-text-1">{i.title}</span>
            <span className="inline-flex items-center px-1.5 py-px rounded-md border border-border-strong bg-surface text-[10px] font-mono font-semibold text-text-2 tabular-nums">#{i.invoiceID}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 mt-1 text-[11px] text-text-3 leading-tight">
            <span>{i.carrier ? INV_CARRIERS[i.carrier] : 'Retail'}</span>
            {i.smartPay && <><span className="text-border-strong">|</span><span className="font-semibold text-qp-moss">SmartPay</span></>}
          </div>
        </td>
        <td className="px-3 py-2.5 align-middle">
          <div className="text-[12px] text-text-1 tabular-nums leading-tight">{d.date}</div>
          <div className="text-[11px] text-text-3 tabular-nums mt-0.5 leading-tight">{d.time}</div>
        </td>
        <td className="px-3 py-2.5 align-middle"><InvStatusFlag statusId={i.invoiceStatusID} /></td>
        <td className="px-3 py-2.5 align-middle">
          <span className="inline-flex items-center justify-center min-w-[24px] h-[20px] px-1.5 rounded-full bg-surface-2 border border-border-soft text-[11px] font-bold text-text-2 font-mono tabular-nums">{i.quantity}</span>
        </td>
        <td className="px-3 py-2.5 align-middle text-[12px] text-text-2">{i.userName}</td>
        <td className="px-3 pr-4 py-2.5 align-middle text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-1.5">
            <button onClick={() => onOpen(i)} title="View invoice"
              className="w-9 h-9 grid place-items-center rounded-lg border border-border-soft bg-surface text-text-2 hover:border-qp-red hover:text-qp-red active:translate-y-px transition-colors">
              <span className="w-4 h-4 inline-flex">{Icon.receipt}</span>
            </button>
            <button disabled={voided} onClick={() => notify('Preparing invoice PDF…')} title={voided ? 'Printing disabled for voided invoices' : 'Print invoice'}
              className="w-9 h-9 grid place-items-center rounded-lg border border-border-soft bg-surface text-text-2 hover:border-qp-red hover:text-qp-red active:translate-y-px disabled:opacity-35 disabled:pointer-events-none transition-colors">
              <span className="w-4 h-4 inline-flex">{Icon.print}</span>
            </button>
          </div>
        </td>
      </tr>
    );
  };

  const Card = ({ i }) => {
    const d = INV_DATE(i.createDate);
    return (
      <button onClick={() => onOpen(i)} className="w-full text-left bg-surface border border-border-soft rounded-xl p-4 hover:border-border-strong active:translate-y-px transition-all">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[13.5px] font-bold text-text-1 truncate">{i.title}</div>
            <div className="text-[11px] text-text-3 mt-1 tabular-nums">#{i.invoiceID} · {d.date} · {d.time}</div>
          </div>
          <InvStatusFlag statusId={i.invoiceStatusID} />
        </div>
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border-soft text-[11px] text-text-2">
          <span>{i.quantity} item{i.quantity > 1 ? 's' : ''}</span><span className="text-border-strong">|</span>
          <span>{i.carrier ? INV_CARRIERS[i.carrier] : 'Retail'}</span><span className="text-border-strong">|</span>
          <span>{i.userName}</span>
        </div>
      </button>
    );
  };

  return (
    <div className="max-w-[1180px] mx-auto">
      <FlowHead onBack={onCancel} title="Invoices" sub="Find an invoice, review the sale, and take payment at the counter." />

      {/* Filter bar */}
      <FlowCard padding={false}>
        <div className="px-4 py-3.5 border-b border-border-soft flex flex-wrap items-end gap-x-2.5 gap-y-3">
          <div className="flex items-end gap-2.5">
            <div>
              <FieldLabel className="!mb-1">From</FieldLabel>
              <input type="date" value={from} onChange={e => { setFrom(e.target.value); setRange('custom'); setPage(0); }} className={dateCls + ' w-[148px]'} />
            </div>
            <div>
              <FieldLabel className="!mb-1">To</FieldLabel>
              <input type="date" value={to} onChange={e => { setTo(e.target.value); setRange('custom'); setPage(0); }} className={dateCls + ' w-[148px]'} />
            </div>
            <BtnPrimary disabled={!!dateErr} onClick={() => fetchRows()} className="!h-10 !px-4 inline-flex items-center">
              <span className="w-4 h-4 inline-flex mr-1.5">{Icon.search}</span>Search
            </BtnPrimary>
            <Seg options={[{ value: 'today', label: 'Today' }, { value: 'last7', label: 'Last 7 days' }, { value: 'last30', label: 'Last 30 days' }]} value={range} onChange={applyRange} />
          </div>
        </div>

        {dateErr && (
          <div className="px-4 py-2.5 border-b border-border-soft tint-red-soft flex items-center gap-2 text-[11.5px] text-qp-red font-semibold">
            <span className="w-4 h-4 inline-flex">{Icon.warning}</span>
            {dateErr === 'noDates' ? 'Select both a from and a to date.' : 'From date must be on or before the to date.'}
          </div>
        )}

        {/* Search + status filter */}
        <div className="px-4 py-3 border-b border-border-soft flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
            <input value={q} onChange={e => { setQ(e.target.value); setPage(0); }} placeholder="Search name or invoice ID"
              className="w-full h-10 pl-9 pr-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors" />
          </div>
          <select value={status} onChange={e => { setStatus(Number(e.target.value)); setPage(0); }} className={selCls}>
            <option value={0}>All statuses</option>
            <option value={1}>Draft</option>
            <option value={2}>Pending</option>
            <option value={3}>Partially paid</option>
            <option value={4}>Paid</option>
            <option value={5}>Voided</option>
            <option value={6}>Refunded</option>
          </select>
          <button onClick={() => setGroup(g => !g)} aria-pressed={group}
            className="h-10 px-3 inline-flex items-center gap-2 rounded-lg border border-border-soft bg-surface-2 text-[11.5px] font-semibold text-text-2 hover:text-text-1 hover:border-border-strong transition-colors">
            <span className={'w-9 h-5 rounded-full p-0.5 transition-colors flex-shrink-0 ' + (group ? 'bg-qp-sage' : 'bg-border-strong')}>
              <span className={'block w-4 h-4 rounded-full bg-white transition-transform ' + (group ? 'translate-x-4' : '')} />
            </span>
            Group by status
          </button>
        </div>

        {/* Results */}
        {error ? (
          <div className="text-center py-16 px-6">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full tint-red grid place-items-center text-qp-red"><span className="w-6 h-6 inline-flex">{Icon.warning}</span></div>
            <div className="text-[13px] font-semibold text-text-1">Couldn't load invoices</div>
            <div className="text-[11.5px] text-text-3 mt-1 mb-4">The invoice service didn't respond. Your filters are unchanged.</div>
            <BtnPrimary onClick={() => fetchRows()}>Try again</BtnPrimary>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full table-fixed border-collapse">
                <colgroup><col style={{ width: '32%' }} /><col style={{ width: '17%' }} /><col style={{ width: '17%' }} /><col style={{ width: '8%' }} /><col style={{ width: '14%' }} /><col style={{ width: '12%' }} /></colgroup>
                <Head />
                {rows.length === 0 ? null : group ? (
                  groups.map(([sid, list]) => {
                    const open = !collapsed[sid];
                    return (
                      <tbody key={sid}>
                        <tr onClick={() => toggleGroup(sid)} aria-expanded={open}
                          className="bg-surface-2/70 border-t border-border-soft cursor-pointer hover:bg-surface-2 transition-colors">
                          <td colSpan={6} className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <span className="w-6 h-6 grid place-items-center rounded-md border border-border-soft bg-surface text-text-2 flex-shrink-0">
                                <span className="w-3.5 h-3.5 inline-flex transition-transform" style={{ transform: open ? 'rotate(-90deg)' : 'rotate(180deg)' }}>{Icon.back}</span>
                              </span>
                              <InvStatusFlag statusId={sid} />
                              <span className="text-[11px] text-text-3 tabular-nums">{list.length} invoice{list.length > 1 ? 's' : ''}</span>
                              <div className="flex-1" />
                              <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-3">{open ? 'Collapse' : 'Expand'}</span>
                            </div>
                          </td>
                        </tr>
                        {open && list.map(i => <Row key={i.invoiceID} i={i} />)}
                      </tbody>
                    );
                  })
                ) : (
                  <tbody>{slice.map(i => <Row key={i.invoiceID} i={i} />)}</tbody>
                )}
              </table>
            </div>

            {/* Touch cards */}
            {rows.length > 0 && (
              <div className="md:hidden p-4 grid gap-2.5">
                {group ? groups.map(([sid, list]) => {
                  const open = !collapsed[sid];
                  return (
                    <div key={sid} className="grid gap-2.5">
                      <button onClick={() => toggleGroup(sid)} aria-expanded={open}
                        className="flex items-center gap-2.5 px-3 h-11 rounded-xl bg-surface-2 border border-border-soft">
                        <span className="w-3.5 h-3.5 inline-flex text-text-2 transition-transform" style={{ transform: open ? 'rotate(-90deg)' : 'rotate(180deg)' }}>{Icon.back}</span>
                        <InvStatusFlag statusId={sid} />
                        <span className="text-[11px] text-text-3 tabular-nums">{list.length}</span>
                      </button>
                      {open && list.map(i => <Card key={i.invoiceID} i={i} />)}
                    </div>
                  );
                }) : slice.map(i => <Card key={i.invoiceID} i={i} />)}
              </div>
            )}

            {rows.length === 0 && (
              <div className="text-center py-16 px-6">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-surface-2 grid place-items-center text-text-3"><span className="w-6 h-6 inline-flex">{Icon.search}</span></div>
                <div className="text-[13px] font-semibold text-text-2">{filtersOn ? 'No results for this filter' : 'No invoices in this date range'}</div>
                <div className="text-[11.5px] text-text-3 mt-1 mb-4">{filtersOn ? 'Try a wider date range or clear the filters.' : 'Invoices created at this store will appear here.'}</div>
                {filtersOn && <BtnGhost onClick={resetFilters}>Reset filters</BtnGhost>}
              </div>
            )}

            <div className="px-4 py-3 border-t border-border-soft flex items-center justify-between gap-3 text-[11px] text-text-3">
              <span className="tabular-nums">
                {rows.length === 0 ? 'No invoices' : group ? `${rows.length} invoice${rows.length > 1 ? 's' : ''} in ${groups.length} status group${groups.length > 1 ? 's' : ''}` : `${safePage * PER + 1}–${Math.min((safePage + 1) * PER, rows.length)} of ${rows.length}`}
              </span>
              {!group && (
                <div className="flex items-center gap-1.5">
                  <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Prev</button>
                  <span className="px-1 tabular-nums">{safePage + 1}/{pages}</span>
                  <button disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Next</button>
                </div>
              )}
            </div>
          </>
        )}
      </FlowCard>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Root
// ═════════════════════════════════════════════════════════════════════
function Invoices({ tr, cloverEnabled = true, smartPayEnabled = true, onCancel, initialOpenId = null }) {
  const [openId, setOpenId] = useInv(initialOpenId);
  const [data, setData] = useInv(INV_DATA);
  const [toast, setToast] = useInv(null);
  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__invToast); window.__invToast = setTimeout(() => setToast(null), 2600); };
  const current = data.find(i => i.invoiceID === openId) || null;
  // Also written back to INV_DATA so the invoice keeps its status when reopened (e.g. after Verizon Submit Funds).
  const patch = (id, next) => { const o = INV_DATA.find(i => i.invoiceID === id); if (o) Object.assign(o, next); setData(arr => arr.map(i => i.invoiceID === id ? { ...i, ...next } : i)); };

  return (
    <>
      {current
        ? <InvoiceDetail inv={current} onBack={() => setOpenId(null)} notify={notify} patch={patch} cloverEnabled={cloverEnabled} smartPayEnabled={smartPayEnabled} />
        : <InvoiceList onOpen={(i) => setOpenId(i.invoiceID)} notify={notify} onCancel={onCancel} />}
      <InvToast msg={toast?.msg} tone={toast?.tone} />
    </>
  );
}

Object.assign(window, {
  Invoices, InvoiceList, INV_TODAY, INV_STATUS, INV_READY, INV_CARRIERS, INV_DATA, INV_FMT, INV_DATE, INV_DATETIME,
  invTotals, InvToast, InvStatusFlag, InvIconTile, InvModal, InvDrawer, InvRecord, InvSortHead,
});
