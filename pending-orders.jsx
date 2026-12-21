// Pending Orders — retail POS master-detail screen (redesign per spec).
// Merges in-progress carrier activation/enrollment orders across 5 gateways
// into one list; inspect an order, supply porting details, take payment,
// complete, or cancel. Travel-Door dealers get a Bulk Activation history view.
// Built entirely on QPAY design-system tokens + shared ui.jsx primitives.

const { useState: usePO, useMemo: useMemoPO } = React;

// ── Carriers ─────────────────────────────────────────────────────────
const PO_CARRIERS = {
  cricket:     { label: 'Cricket',       accent: 'qp-orange', canCancel: true },
  att:         { label: 'AT&T',          accent: 'qp-red',    canCancel: true },
  attPostpaid: { label: 'AT&T PostPaid', accent: 'qp-red',    canCancel: true, continueOnPending: true },
  genmobile:   { label: 'Gen Mobile',    accent: 'qp-sage',   canCancel: false },
  lyca:        { label: 'Lyca Mobile',   accent: 'qp-moss',   canCancel: false, reducedPort: true },
};

// ── Order status system (color + icon + label) ───────────────────────
// OrderStatus: PENDING=1, CONFIRMED=2, INFORMATION_NEEDED=3,
// PAYMENT_REQUIRED=5, READY_TO_COMPLETE=9.
const PO_STATUS = {
  1: { key: 'pending',  label: 'Pending',            fg: 'text-text-2',  bg: 'bg-surface-2 border border-border-soft', dot: 'bg-text-3',    glow: 'rgba(138,138,130,0.18)', icon: Icon.history },
  2: { key: 'confirmed',label: 'Confirmed',          fg: 'text-qp-sage', bg: 'bg-qp-sage/10',   dot: 'bg-qp-sage',   glow: 'rgba(22,139,106,0.18)', icon: Icon.check },
  3: { key: 'info',     label: 'Information needed',  fg: 'text-qp-orange',bg: 'bg-qp-orange/10', dot: 'bg-qp-orange', glow: 'rgba(228,85,38,0.18)', icon: Icon.warning },
  5: { key: 'pay',      label: 'Payment required',   fg: 'text-[#8A6A00]',bg: 'bg-qp-yellow/15', dot: 'bg-qp-yellow', glow: 'rgba(250,174,66,0.22)', icon: Icon.card },
  9: { key: 'complete', label: 'Ready to complete',  fg: 'text-qp-green',bg: 'bg-qp-green/10',  dot: 'bg-qp-green',  glow: 'rgba(82,148,82,0.18)', icon: Icon.check },
};
// Per-line status: 2 → activate, 3 → update port.
const PO_LINE_STATUS = {
  1: { label: 'Pending',            info: 'Pending',            fg: 'text-text-2',    bg: 'bg-surface-2 border border-border-soft', dot: 'bg-text-3', glow: 'rgba(138,138,130,0.18)' },
  2: { label: 'Confirmed',          info: 'Confirmed',          fg: 'text-qp-sage',   bg: 'bg-qp-sage/10',   dot: 'bg-qp-sage',   glow: 'rgba(22,139,106,0.18)' },
  3: { label: 'Information needed', info: 'Information Needed',  fg: 'text-qp-orange', bg: 'bg-qp-orange/10', dot: 'bg-qp-orange', glow: 'rgba(228,85,38,0.18)' },
  5: { label: 'Payment required',   info: 'Ready for Payment',   fg: 'text-[#8A6A00]', bg: 'bg-qp-yellow/15', dot: 'bg-qp-yellow', glow: 'rgba(250,174,66,0.22)' },
  9: { label: 'Ready to complete',  info: 'Ready to Complete',   fg: 'text-qp-green',  bg: 'bg-qp-green/10',  dot: 'bg-qp-green',  glow: 'rgba(82,148,82,0.18)' },
};

// ── Mock merged order list (cricket → att → genmobile → attPostpaid → lyca)
const PO_ORDERS = [
  { id: '8837-CRK', carrier: 'cricket', customer: 'Denise Holloway', phone: '(602) 555-0142', date: '2026-07-16T09:12:00', statusId: 5, type: 'Single Line Activation',
    lines: [{ phone: '(602) 555-0142', statusId: 5, esim: true, port: true, billingAccountNumber: '772041' }], hasPort: true },
  { id: '8831-ATT', carrier: 'att', customer: 'Marcus Bell', phone: '(480) 555-0199', date: '2026-07-16T08:40:00', statusId: 3, type: 'Multi-Line Activation',
    lines: [
      { phone: '(480) 555-0199', statusId: 3, esim: false, port: true, billingAccountNumber: '' },
      { phone: '(480) 555-0200', statusId: 1, esim: true, port: false, billingAccountNumber: '' },
    ], hasPort: true },
  { id: '8829-GEN', carrier: 'genmobile', customer: 'Yolanda', phone: '(305) 555-0170', date: '2026-07-16T08:05:00', statusId: 1, type: 'Single Line Activation',
    lines: [{ phone: '(305) 555-0170', statusId: 1, esim: false, port: false, billingAccountNumber: '' }], hasPort: false },
  { id: '8820-ATP', carrier: 'attPostpaid', customer: 'Priya Nadella', phone: '(206) 555-0133', date: '2026-07-15T17:22:00', statusId: 1, type: 'MDN Change',
    lines: [{ phone: '(206) 555-0133', statusId: 2, esim: true, port: false, billingAccountNumber: '553102', categoryId: 6 }], hasPort: false },
  { id: '8814-CRK', carrier: 'cricket', customer: 'Thomas Wu', phone: '(702) 555-0188', date: '2026-07-15T15:48:00', statusId: 9, type: 'Single Line Activation',
    lines: [{ phone: '(702) 555-0188', statusId: 9, esim: false, port: false, billingAccountNumber: '441220' }], hasPort: false },
  { id: '8808-LYC', carrier: 'lyca', customer: 'Aisha Kone', phone: '(917) 555-0111', date: '2026-07-15T13:10:00', statusId: 5, type: 'Port-In Activation',
    lines: [{ phone: '(917) 555-0111', statusId: 5, esim: true, port: true, billingAccountNumber: '990517' }], hasPort: true },
  { id: '8801-ATT', carrier: 'att', customer: 'Greg Santino', phone: '(312) 555-0164', date: '2026-07-15T11:02:00', statusId: 2, type: 'Multi-Line Activation',
    lines: [
      { phone: '(312) 555-0164', statusId: 2, esim: false, port: false, billingAccountNumber: '220118' },
      { phone: '(312) 555-0165', statusId: 2, esim: true, port: true, billingAccountNumber: '220118' },
    ], hasPort: true },
  { id: '8794-GEN', carrier: 'genmobile', customer: 'Frank', phone: '(786) 555-0155', date: '2026-07-15T09:31:00', statusId: 9, type: 'Single Line Activation',
    lines: [{ phone: '(786) 555-0155', statusId: 9, esim: true, port: false, billingAccountNumber: '' }], hasPort: false },
  { id: '8788-CRK', carrier: 'cricket', customer: 'Lena Vargas', phone: '(602) 555-0210', date: '2026-07-14T16:44:00', statusId: 3, type: 'Port-In Activation',
    lines: [{ phone: '(602) 555-0210', statusId: 3, esim: false, port: true, billingAccountNumber: '366129' }], hasPort: true },
  { id: '8781-ATT', carrier: 'att', customer: 'Omar Haddad', phone: '(469) 555-0177', date: '2026-07-14T14:18:00', statusId: 1, type: 'SIM Swap',
    lines: [{ phone: '(469) 555-0177', statusId: 1, esim: true, port: false, billingAccountNumber: '' }], hasPort: false },
  { id: '8775-LYC', carrier: 'lyca', customer: 'Grace Kim', phone: '(347) 555-0122', date: '2026-07-14T11:57:00', statusId: 5, type: 'Single Line Activation',
    lines: [{ phone: '(347) 555-0122', statusId: 5, esim: false, port: false, billingAccountNumber: '661408' }], hasPort: false },
  { id: '8769-ATP', carrier: 'attPostpaid', customer: 'David Cho', phone: '(415) 555-0188', date: '2026-07-14T10:05:00', statusId: 2, type: 'Multi-Line Activation',
    lines: [
      { phone: '(415) 555-0188', statusId: 2, esim: true, port: true, billingAccountNumber: '330927' },
      { phone: '(415) 555-0189', statusId: 2, esim: true, port: false, billingAccountNumber: '330927' },
    ], hasPort: true },
  { id: '8760-CRK', carrier: 'cricket', customer: 'Maya Fischer', phone: '(702) 555-0244', date: '2026-07-13T17:40:00', statusId: 9, type: 'Single Line Activation',
    lines: [{ phone: '(702) 555-0244', statusId: 9, esim: false, port: false, billingAccountNumber: '558210' }], hasPort: false },
  { id: '8752-ATT', carrier: 'att', customer: 'Ravi Menon', phone: '(312) 555-0299', date: '2026-07-13T13:22:00', statusId: 3, type: 'Port-In Activation',
    lines: [{ phone: '(312) 555-0299', statusId: 3, esim: true, port: true, billingAccountNumber: '' }], hasPort: true },
  { id: '8744-GEN', carrier: 'genmobile', customer: 'Sofia', phone: '(305) 555-0301', date: '2026-07-13T09:14:00', statusId: 1, type: 'Single Line Activation',
    lines: [{ phone: '(305) 555-0301', statusId: 1, esim: false, port: false, billingAccountNumber: '' }], hasPort: false },
  // ── Payment required across carriers ──
  { id: '8738-ATT', carrier: 'att', customer: 'Bianca Rossi', phone: '(469) 555-0410', date: '2026-07-13T08:02:00', statusId: 5, type: 'Single Line Activation',
    lines: [{ phone: '(469) 555-0410', statusId: 5, esim: true, port: false, billingAccountNumber: '447120' }], hasPort: false },
  { id: '8731-CRK', carrier: 'cricket', customer: 'Kwame Boateng', phone: '(602) 555-0455', date: '2026-07-12T18:30:00', statusId: 2, type: 'SIM Swap',
    lines: [{ phone: '(602) 555-0455', statusId: 2, esim: false, port: false, billingAccountNumber: '112503' }], hasPort: false },
  // ── Info needed, Lyca reduced port ──
  { id: '8725-LYC', carrier: 'lyca', customer: 'Hana Suzuki', phone: '(917) 555-0388', date: '2026-07-12T15:11:00', statusId: 3, type: 'Port-In Activation',
    lines: [{ phone: '(917) 555-0388', statusId: 3, esim: true, port: true, billingAccountNumber: '' }], hasPort: true },
  // ── AT&T PostPaid pending (continue-on-pending) ──
  { id: '8719-ATP', carrier: 'attPostpaid', customer: 'Leonard Pace', phone: '(206) 555-0466', date: '2026-07-12T11:47:00', statusId: 1, type: 'Single Line Activation',
    lines: [{ phone: '(206) 555-0466', statusId: 1, esim: false, port: false, billingAccountNumber: '' }], hasPort: false },
  // ── Large multi-line (3 lines), mixed line statuses ──
  { id: '8710-ATT', carrier: 'att', customer: 'The Okafor Family', phone: '(312) 555-0500', date: '2026-07-12T09:20:00', statusId: 3, type: 'Multi-Line Activation',
    lines: [
      { phone: '(312) 555-0500', statusId: 3, esim: false, port: true, billingAccountNumber: '' },
      { phone: '(312) 555-0501', statusId: 2, esim: true, port: false, billingAccountNumber: '558341' },
      { phone: '(312) 555-0502', statusId: 1, esim: true, port: true, billingAccountNumber: '' },
    ], hasPort: true },
  // ── Ready to complete, Gen Mobile ──
  { id: '8704-GEN', carrier: 'genmobile', customer: 'Ivan', phone: '(786) 555-0511', date: '2026-07-11T16:55:00', statusId: 9, type: 'Port-In Activation',
    lines: [{ phone: '(786) 555-0511', statusId: 9, esim: false, port: true, billingAccountNumber: '' }], hasPort: true },
  // ── Cricket MDN Change, confirmed ──
  { id: '8698-CRK', carrier: 'cricket', customer: 'Naomi Clark', phone: '(702) 555-0523', date: '2026-07-11T13:40:00', statusId: 2, type: 'MDN Change',
    lines: [{ phone: '(702) 555-0523', statusId: 2, esim: false, port: false, billingAccountNumber: '667401', categoryId: 6 }], hasPort: false },
  // ── Lyca ready to complete ──
  { id: '8690-LYC', carrier: 'lyca', customer: 'Diego Martín', phone: '(347) 555-0540', date: '2026-07-11T10:12:00', statusId: 9, type: 'Single Line Activation',
    lines: [{ phone: '(347) 555-0540', statusId: 9, esim: true, port: false, billingAccountNumber: '883012' }], hasPort: false },
  // ── AT&T PostPaid payment required, multi-line ──
  { id: '8683-ATP', carrier: 'attPostpaid', customer: 'Claire Dubois', phone: '(415) 555-0552', date: '2026-07-10T17:05:00', statusId: 5, type: 'Multi-Line Activation',
    lines: [
      { phone: '(415) 555-0552', statusId: 5, esim: true, port: true, billingAccountNumber: '551230' },
      { phone: '(415) 555-0553', statusId: 5, esim: false, port: false, billingAccountNumber: '551230' },
    ], hasPort: true },
  // ── Cricket info needed, port ──
  { id: '8677-CRK', carrier: 'cricket', customer: 'Tariq Hassan', phone: '(602) 555-0566', date: '2026-07-10T12:33:00', statusId: 3, type: 'Port-In Activation',
    lines: [{ phone: '(602) 555-0566', statusId: 3, esim: false, port: true, billingAccountNumber: '' }], hasPort: true },
  // ── Gen Mobile MDN Change: ready ──
  { id: '8661-GEN', carrier: 'genmobile', customer: 'Ana', phone: '(786) 555-0592', date: '2026-07-09T15:20:00', statusId: 9, type: 'MDN Change',
    lines: [{ phone: '(786) 555-0592', statusId: 9, esim: false, port: false, billingAccountNumber: '', categoryId: 6 }], hasPort: false },
];
// GenMobile orders created this session (checkout pending activation / pending Number Change).
const PO_GEN_ADDED = [];
function poAddGenOrder({ id, customer, phone, isPort, esim, mdn, lang }) {
  if (!id || PO_GEN_ADDED.some(o => o.id === id)) return;
  const line = { phone, statusId: 1, esim: !!esim, port: !!isPort, billingAccountNumber: '', ...(mdn ? { categoryId: 6 } : {}) };
  PO_GEN_ADDED.unshift({ id, carrier: 'genmobile', customer: customer || 'N/A', phone, date: new Date().toISOString(), statusId: 1,
    type: mdn ? 'MDN Change' : isPort ? 'Port-In Activation' : 'Single Line Activation', lines: [line], hasPort: !!isPort, justSubmitted: lang === 'es' ? 'Recién enviado' : 'Just submitted' });
}
// Fallback when "View in Orders" names an order that was never registered.
const poGenDemoOrder = (id, lang) => {
  const mdn = /^MDN/.test(id);
  const L = (en, es) => (lang === 'es' ? es : en);
  const phone = L('Number pending', 'Número pendiente');
  return { id, carrier: 'genmobile', customer: 'N/A', phone, justSubmitted: L('Just submitted', 'Recién enviado'),
    date: new Date().toISOString(), statusId: 1, type: mdn ? 'MDN Change' : 'Single Line Activation',
    lines: [{ phone, statusId: 1, esim: false, port: false, billingAccountNumber: '', additionalInfo: L('Submitting to GenMobile', 'Enviando a GenMobile'), ...(mdn ? { categoryId: 6 } : {}) }], hasPort: false };
};
// Demo result of POST /enrollment/complete/{orderId} for a GenMobile order.
const poGenCompleteData = (o) => {
  const plan = (PLANS.genmobile || [])[0] || { name: '—', code: '—' };
  const digits = o.phone.replace(/\D/g, '') || '786555' + String(Math.floor(1000 + Math.random() * 9000));
  const line = o.lines[0] || {};
  return { phoneNumber: digits, rtPayConfirmationId: String(Math.floor(1e8 + Math.random() * 9e8)), carrierConfirmationId: 'GM-' + String(Math.floor(1e7 + Math.random() * 9e7)),
    planName: plan.name, planCode: plan.code, sim: line.esim ? '' : '8901240177188301110', imei: '356938035643809', isEsim: !!line.esim,
    qrCode: line.esim ? 'LPA:1$genmobile.sm-dp.example$' + o.id : '', dueAmount: plan.price || 0 };
};
const poGenItem = (data) => ({ title: 'GenMobile · ' + data.planName, price: data.dueAmount,
  meta: { genmobile: { saleType: 'GenMobile', endpoint: '/payment/activation', request: { planCode: data.planCode, imei: data.imei, sim: data.sim, isEsim: data.isEsim } } } });

// Order type derivation (matrix §7). List row = full 3-way; detail card = 2-way (no MDN branch, documented inconsistency).
const PO_ROW_TYPE = (o) => o.lines.length > 1 ? 'Multiline' : (o.lines[0].categoryId === 6 ? 'MDN Change' : 'Single');
const PO_DETAIL_TYPE = (o) => o.lines.length > 1 ? 'Multiline' : 'Single';

const PO_FMT_DATE = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' · ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};
// Split parts for compact multiline table cells.
const PO_DATE_PARTS = (iso) => {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  };
};
const PO_PHONE_PARTS = (p) => {
  const m = p.match(/^(\(\d{3}\))\s*(.*)$/);
  return m ? { a: m[1], b: m[2] } : { a: p, b: '' };
};

// ── Status pill ──────────────────────────────────────────────────────
function POToast({ msg, tone = 'ok' }) {
  if (!msg) return null;
  const ok = tone === 'ok';
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] anim-toast">
      <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg border text-[12.5px] font-semibold ${ok ? 'bg-qp-sage text-white border-qp-sage' : 'bg-surface text-text-1 border-border-strong'}`}>
        <span className="w-4 h-4 inline-flex">{ok ? Icon.check : Icon.warning}</span>{msg}
      </div>
    </div>
  );
}

function POStatusPill({ statusId, sm, wrap }) {
  const s = PO_STATUS[statusId];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-bold ${wrap ? 'text-left' : 'whitespace-nowrap'} ${s.fg} ${s.bg} ${sm ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-1'}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} style={{ boxShadow: `0 0 0 3px ${s.glow}` }} />
      {s.label}
    </span>
  );
}

// Inventory-style flag chip (matches SKU category/flags column: no dot, uppercase).
function POStatusFlag({ statusId }) {
  const s = PO_STATUS[statusId];
  return (
    <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${s.fg} ${s.bg}`}>{s.label}</span>
  );
}

function POCarrierTag({ carrier }) {
  const c = PO_CARRIERS[carrier];
  return (
    <span className="inline-flex items-center text-[11px] font-semibold text-text-2">
      {c.label}
    </span>
  );
}

function POBadge({ children, color }) {
  return <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded whitespace-nowrap bg-${color}/12 text-${color}`}>{children}</span>;
}

// ═══════════════════════════════════════════════════════════════════════
// List row
// ═══════════════════════════════════════════════════════════════════════
function POSortHead({ label, field, active, dir, onSort }) {
  const on = active === field;
  return (
    <button onClick={() => onSort(field)}
      className={`group inline-flex items-center gap-1 uppercase tracking-wider font-bold transition-colors ${on ? 'text-text-1' : 'text-text-3 hover:text-text-2'}`}>
      {label}
      <span className="inline-flex flex-col leading-none -space-y-1">
        <span className={`text-[7px] ${on && dir === 'asc' ? 'text-qp-red' : 'text-border-strong group-hover:text-text-3'}`}>▲</span>
        <span className={`text-[7px] ${on && dir === 'desc' ? 'text-qp-red' : 'text-border-strong group-hover:text-text-3'}`}>▼</span>
      </span>
    </button>
  );
}

function POOrderRow({ o, selected, onSelect }) {
  const c = PO_CARRIERS[o.carrier];
  const td = 'px-3 py-2.5 align-top';
  return (
    <tr
      onClick={onSelect}
      aria-selected={selected}
      className={`cursor-pointer border-t border-border-soft transition-colors ${selected ? 'bg-surface-2' : 'hover:bg-surface-2'}`}>
      {/* Customer + phone | carrier | lines */}
      <td className={`${td} pl-4`}>
        <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
          <span className="text-[12.5px] font-bold text-text-1 break-words">{o.customer}</span>
          <span className="inline-flex items-center px-1.5 py-px rounded-md border border-border-strong bg-surface text-[10px] font-mono font-semibold text-text-2 tabular-nums">#{o.id}</span>
          {o.justSubmitted && <POBadge color="qp-sage">{o.justSubmitted}</POBadge>}
        </div>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px] text-text-3 leading-tight">
          <span className={o.justSubmitted ? 'italic text-text-3' : 'font-mono tabular-nums text-text-2'}>{o.phone}</span>
          <span className="text-border-strong">|</span>
          <span className="font-semibold text-text-2">{c.label}</span>
          <span className="text-border-strong">|</span>
          <span className="tabular-nums">{o.lines.length} line{o.lines.length > 1 ? 's' : ''}</span>
        </div>
      </td>
      {/* Transaction type + date */}
      <td className={td}>
        <div className="text-[12px] text-text-1 leading-tight break-words">{PO_ROW_TYPE(o)}</div>
        <div className="text-[11px] text-text-3 tabular-nums mt-0.5 leading-tight">{PO_FMT_DATE(o.date)}</div>
      </td>
      {/* Status flag */}
      <td className={`${td} pr-4`}><POStatusFlag statusId={o.statusId} /></td>
    </tr>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Detail panel
// ═══════════════════════════════════════════════════════════════════════
function POInfoRow({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border-soft last:border-0">
      <span className="text-[11px] text-text-3">{label}</span>
      <span className={`text-[12px] font-semibold text-text-1 ${mono ? 'font-mono tabular-nums' : ''}`}>{value}</span>
    </div>
  );
}

function PODetail({ o, onUpdatePort, onActivate, onCancel, onPay, onComplete, onContinue, notify, onClose, bare, lang = 'en' }) {
  const c = PO_CARRIERS[o.carrier];
  const s = PO_STATUS[o.statusId];
  const L = (en, es) => (lang === 'es' ? es : en);
  // GenMobile was paid at checkout: 5 and 9 only complete the enrollment; 1 waits.
  const gen = o.carrier === 'genmobile';

  // Primary action by status/carrier (business rules preserved).
  let primary = null;
  if (gen && (o.statusId === 5 || o.statusId === 9)) primary = { label: L('Complete order', 'Completar pedido'), icon: Icon.check, fn: onComplete };
  else if (gen) primary = null;
  else if (o.statusId === 5) primary = { label: 'Ready to pay', icon: Icon.card, fn: onPay };
  else if (o.carrier === 'attPostpaid' && o.statusId === 1) primary = { label: 'Continue', icon: <span className="inline-flex w-4 h-4" style={{transform:'scaleX(-1)'}}>{Icon.back}</span>, fn: onContinue || (() => notify('Redirecting to carrier app…')) };
  else if (o.statusId === 9) primary = { label: 'Complete order', icon: Icon.check, fn: onComplete || (() => notify('Order marked complete.')) };
  const inner = (
      <div className="anim-in">
        {/* Hero */}
        <div className="px-5 pt-4 pb-3.5 border-b border-border-soft">
          <div className="flex items-center justify-between gap-2">
            <POCarrierTag carrier={o.carrier} />
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <POStatusFlag statusId={o.statusId} />
              {onClose && (
                <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">
                  <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-2.5">
            <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0 truncate">{o.customer}</h3>
            <span className="inline-flex items-center px-1.5 py-px rounded-md border border-border-strong bg-surface text-[10px] font-mono font-semibold text-text-2 tabular-nums">#{o.id}</span>
          </div>
        </div>

        {/* Order info */}
        <div className="px-5 py-3">
          <SectionLabel className="mb-1.5">Order details</SectionLabel>
          <POInfoRow label="Phone" value={o.phone} mono={!o.justSubmitted} />
          <POInfoRow label="Order type" value={PO_DETAIL_TYPE(o)} />
          {(() => { const ba = (o.lines.find(l => l.billingAccountNumber) || {}).billingAccountNumber; return ba ? <POInfoRow label="Billing account" value={ba} mono /> : null; })()}
          <POInfoRow label="Lines" value={o.lines.length} mono />
          <POInfoRow label="Created" value={PO_FMT_DATE(o.date)} />
        </div>

        {/* Lines */}
        <div className="px-5 pb-3">
          <SectionLabel className="mb-1.5">Lines</SectionLabel>
          <div className="space-y-2 mt-1">
            {o.lines.map((l, i) => {
              const ls = PO_LINE_STATUS[l.statusId];
              const canUpdate = l.statusId === 3 && l.billingAccountNumber;
              const canActivate = l.statusId === 2 && l.billingAccountNumber;
              const needsInfo = l.statusId === 3 && !l.billingAccountNumber;
              return (
                <div key={i} className="bg-surface-2 border border-border-soft rounded-xl px-3.5 py-3">
                  {/* Row 1: phone + SIM/port badges on the right */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-4 h-4 inline-flex text-text-3">{Icon.phone}</span>
                      <span className="text-[13px] font-semibold text-text-1 font-mono tabular-nums truncate">{l.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {l.esim && <POBadge color="qp-sage">eSIM</POBadge>}
                      {l.port && <POBadge color="qp-orange">Port-in</POBadge>}
                      {!l.esim && !l.port && <span className="text-[10px] text-text-3">Physical SIM</span>}
                    </div>
                  </div>
                  {/* Additional info — plain text, no color */}
                  <div className="text-[11px] text-text-2 mt-1.5">
                    Additional Info: <span className="font-semibold text-text-1">{l.additionalInfo || ls.info}</span>
                  </div>
                  {/* Row: action button (clearly clickable) or hint */}
                  {(canUpdate || canActivate || needsInfo) && (
                    <div className="mt-2.5 pt-2.5 border-t border-border-soft">
                      {canUpdate && (
                        <button onClick={() => onUpdatePort(o, l)}
                          className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[12px] font-bold hover:border-qp-red hover:text-qp-red active:translate-y-px transition-colors">
                          <span className="w-3.5 h-3.5 inline-flex">{Icon.edit}</span>Update port
                        </button>
                      )}
                      {canActivate && (
                        <button onClick={() => onActivate(o, l)}
                          className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-qp-sage text-white text-[12px] font-bold hover:brightness-110 active:translate-y-px transition-all">
                          <span className="w-3.5 h-3.5 inline-flex">{Icon.activate || Icon.check}</span>Activate
                        </button>
                      )}
                      {needsInfo && (
                        <span className="flex items-center justify-center gap-1.5 text-[10.5px] text-text-3 italic">
                          <span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>Port info required before update
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {gen && o.statusId === 1 && (
          <div className="px-5 py-3.5 border-t border-border-soft flex items-center gap-3">
            <span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.history}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold text-text-1">{L('Waiting on GenMobile', 'Esperando a GenMobile')}</div>
              <div className="text-[11px] text-text-2 leading-snug">{L('Usually within 3 minutes. Refresh to check status.', 'Normalmente en 3 minutos. Actualice para ver el estado.')}</div>
            </div>
          </div>
        )}
        {/* Actions */}
        {primary && (
          <div className="px-5 py-4 border-t border-border-soft">
            <BtnPrimary onClick={primary.fn} className="w-full justify-center flex items-center">
              <span className="w-4 h-4 inline-flex mr-1.5">{primary.icon}</span>{primary.label}
            </BtnPrimary>
          </div>
        )}
      </div>
  );
  return bare ? inner : <FlowCard padding={false}>{inner}</FlowCard>;
}

// ═══════════════════════════════════════════════════════════════════════
// Modals
// ═══════════════════════════════════════════════════════════════════════
function POModal({ children, onClose, title, sub, wide }) {
  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/40 z-40" />
      <div className={`fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-border-soft rounded-2xl shadow-qp-lg flex flex-col anim-in ${wide ? 'w-[640px]' : 'w-[440px]'} max-h-[88vh]`}>
        <div className="flex items-center justify-between px-6 h-14 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 truncate">{title}</h3>
            {sub && <div className="text-[11px] text-text-3 mt-0.5 truncate">{sub}</div>}
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">{children}</div>
      </div>
    </>
  );
}

function POCancelDialog({ order, onClose, onConfirm }) {
  const c = PO_CARRIERS[order.carrier];
  return (
    <POModal onClose={onClose} title="Cancel this order?">
      <div className="flex items-start gap-3 p-4 rounded-xl bg-[rgba(185,35,29,0.06)] border border-qp-red/25 mb-4">
        <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-0.5">{Icon.warning}</span>
        <p className="text-[12.5px] text-text-1 m-0 leading-relaxed">This permanently cancels order <span className="font-mono font-bold">{order.id}</span> for <strong>{order.customer}</strong> ({c.label}). This action cannot be undone.</p>
      </div>
      <div className="mb-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-text-3 mb-1.5">{order.lines.length > 1 ? `${order.lines.length} lines affected` : 'Line affected'}</div>
        <div className="space-y-1">
          {order.lines.map((l, i) => (
            <div key={i} className="flex items-center gap-2 text-[12px] text-text-1">
              <span className="w-3.5 h-3.5 inline-flex text-text-3">{Icon.phone}</span>
              <span className="font-mono tabular-nums">{l.phone}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 pt-2">
        <BtnGhost onClick={onClose}>Keep order</BtnGhost>
        <div className="flex-1" />
        <button onClick={onConfirm}
          className="h-11 px-5 rounded-xl bg-qp-red text-white text-[13px] font-bold hover:brightness-110 active:translate-y-px transition-all inline-flex items-center gap-1.5">
          <span className="w-4 h-4 inline-flex">{Icon.delete}</span>Cancel order
        </button>
      </div>
    </POModal>
  );
}

function POPortDialog({ order, line, onClose, onSubmit }) {
  const c = PO_CARRIERS[order.carrier];
  const isAtt = order.carrier === 'att';            // real ATT → Address form, no SSN
  const isAttPostpaid = order.carrier === 'attPostpaid'; // full form, SSN, no Address
  const isLyca = order.carrier === 'lyca';          // reduced: billing + passcode + zip
  const [f, setF] = usePO({
    carrierCode: '', billingAccountNumber: line.billingAccountNumber || '', ssn: '',
    billingAccountPasscode: '', zipCode: '',
    address: '', city: '', state: '', addrZip: '',
  });
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  const portValid = f.billingAccountNumber && f.billingAccountPasscode && f.zipCode.length >= 5 &&
    (isLyca || isAtt || f.ssn.length >= 4) && (isLyca || f.carrierCode);
  const addrValid = !isAtt || (f.address && f.city && f.state && f.addrZip.length === 5);
  const canSubmit = portValid && addrValid;

  const fi = (label, k, ph, mono, num) => (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <FieldInput mono={mono} value={f[k]} placeholder={ph}
        onChange={e => set(k, num ? e.target.value.replace(/[^0-9]/g, '') : e.target.value)} />
    </div>
  );

  return (
    <POModal onClose={onClose} wide title="Update port information" sub={`${order.id} · ${line.phone}`}>
      <div className="grid grid-cols-2 gap-4">
        {!isLyca && fi('Current carrier code', 'carrierCode', 'e.g. 12345')}
        <div className={isLyca ? 'col-span-2' : ''}>
          <FieldLabel>Phone number</FieldLabel>
          <FieldInput mono value={line.phone} disabled />
        </div>
        {fi('Billing account #', 'billingAccountNumber', 'Account number', true)}
        {!isAtt && !isLyca && fi('SSN (last 4)', 'ssn', '••••', true, true)}
        {fi('Billing passcode / PIN', 'billingAccountPasscode', 'PIN', true)}
        {fi('ZIP code', 'zipCode', 'ZIP', true, true)}
      </div>

      {isAtt && (
        <div className="mt-5">
          <SectionLabel>Port-out address</SectionLabel>
          <div className="grid grid-cols-2 gap-4 mt-1">
            <div className="col-span-2"><FieldLabel>Street address</FieldLabel><FieldInput value={f.address} onChange={e => set('address', e.target.value)} placeholder="123 Main St" /></div>
            <div><FieldLabel>City</FieldLabel><FieldInput value={f.city} onChange={e => set('city', e.target.value)} placeholder="City" /></div>
            <div>
              <FieldLabel>State</FieldLabel>
              <select value={f.state} onChange={e => set('state', e.target.value)}
                className="w-full h-[46px] px-3 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors">
                <option value="">—</option>
                {['AZ','CA','FL','IL','NY','TX','WA'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div><FieldLabel>ZIP</FieldLabel><FieldInput mono value={f.addrZip} onChange={e => set('addrZip', e.target.value.replace(/[^0-9]/g, ''))} placeholder="ZIP" /></div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mt-6 pt-5 border-t border-border-soft">
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <div className="flex-1" />
        <BtnPrimary onClick={() => onSubmit(f)} disabled={!canSubmit}>Save port info</BtnPrimary>
      </div>
    </POModal>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Bulk Activation view (Travel-Door)
// ═══════════════════════════════════════════════════════════════════════
const PO_BULK = Array.from({ length: 67 }, (_, i) => {
  const total = 5;
  const processing = i % 5 === 0 && i < 25; // some rows still processing
  const denied = processing ? 0 : [0, 1, 2, 5, 3, 0, 1][i % 7];
  const approved = processing ? 0 : total - denied;
  return {
    batch: 80 - i,
    carrier: ['att', 'cricket', 'genmobile', 'lyca', 'attPostpaid'][i % 5],
    lines: total,
    fileName: { att: 'AttBulkSampleDataFile (1).xlsx', cricket: 'CricketBulkData.xlsx', genmobile: 'GenMobileBatch.xlsx', lyca: 'LycaBulkUpload.xlsx', attPostpaid: 'AttPostpaidBulk.xlsx' }[['att', 'cricket', 'genmobile', 'lyca', 'attPostpaid'][i % 5]],
    date: new Date(Date.UTC(2026, 6, 16 - Math.floor(i / 6))).toISOString(),
    status: processing ? 'Processing' : 'Completed',
    total, denied, approved,
    totalDebit: total * 57,
  };
});

function POBulkView({ notify }) {
  const [page, setPage] = usePO(0);
  const [summary, setSummary] = usePO(null);
  const [q, setQ] = usePO('');
  const [bCarrier, setBCarrier] = usePO('all');
  const [bStatus, setBStatus] = usePO('all');
  const [sortField, setSortField] = usePO('batch');
  const [sortDir, setSortDir] = usePO('desc');
  const per = 10;
  const reset = () => setPage(0);
  const toggleSort = (f) => {
    if (sortField === f) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(f); setSortDir('desc'); }
    reset();
  };

  const filtered = useMemoPO(() => {
    let arr = PO_BULK.filter(b => {
      if (bCarrier !== 'all' && b.carrier !== bCarrier) return false;
      if (bStatus !== 'all' && b.status !== bStatus) return false;
      if (q) {
        const t = q.toLowerCase();
        if (!b.fileName.toLowerCase().includes(t) && !String(b.batch).includes(t)) return false;
      }
      return true;
    });
    arr = [...arr].sort((a, b) => {
      let r;
      if (sortField === 'date') r = new Date(a.date) - new Date(b.date) || a.batch - b.batch;
      else r = a.batch - b.batch;
      return sortDir === 'asc' ? r : -r;
    });
    return arr;
  }, [q, bCarrier, bStatus, sortField, sortDir]);

  const pages = Math.max(1, Math.ceil(filtered.length / per));
  const safePage = Math.min(page, pages - 1);
  const slice = filtered.slice(safePage * per, safePage * per + per);

  const nDone = PO_BULK.filter(b => b.status === 'Completed').length;
  const nProc = PO_BULK.length - nDone;
  const selCls = "h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 outline-none focus:border-qp-red transition-colors";

  return (
    <FlowCard padding={false}>
      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-border-soft flex items-center gap-2.5 flex-wrap">
        <div className="relative flex-1 min-w-[220px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
          <input value={q} onChange={e => { setQ(e.target.value); reset(); }} placeholder="Search file name or batch ID"
            className="w-full h-10 pl-9 pr-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors" />
        </div>
        <select value={bCarrier} onChange={e => { setBCarrier(e.target.value); reset(); }} className={selCls}>
          <option value="all">All carriers</option>
          {Object.entries(PO_CARRIERS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={bStatus} onChange={e => { setBStatus(e.target.value); reset(); }} className={selCls}>
          <option value="all">All statuses</option>
          <option value="Completed">Completed</option>
          <option value="Processing">Processing</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 px-6">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-surface-2 grid place-items-center text-text-3"><span className="w-6 h-6 inline-flex">{Icon.search}</span></div>
          <div className="text-[13px] font-semibold text-text-2">No batches match your filters</div>
          <div className="text-[11px] text-text-3 mt-1">Try clearing search or filters.</div>
        </div>
      ) : (
      <div className="overflow-x-auto scroll-thin">
      <table className="w-full text-[12px]">
        <thead>
          <tr className="text-text-3 text-[10px] uppercase tracking-wider font-bold border-b border-border-soft bg-surface-2/40">
            <th className="text-left px-5 py-2.5">Carrier</th>
            <th className="text-center px-3 py-2.5">No. of Lines</th>
            <th className="text-left px-3 py-2.5">File Name</th>
            <th className="text-left px-3 py-2.5"><POSortHead label="Batch ID" field="batch" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
            <th className="text-left px-3 py-2.5"><POSortHead label="Date" field="date" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
            <th className="text-left px-3 py-2.5">Status</th>
            <th className="text-right px-5 py-2.5">Action</th>
          </tr>
        </thead>
        <tbody>
          {slice.map(b => {
            const done = b.status === 'Completed';
            return (
            <tr key={b.batch}
              className="border-t border-border-soft hover:bg-surface-2 transition-colors">
              <td className="px-5 py-2.5 font-semibold text-text-1">{PO_CARRIERS[b.carrier].label}</td>
              <td className="px-3 py-2.5 text-center">
                <span className="inline-flex items-center justify-center min-w-[24px] h-[20px] px-1.5 rounded-full bg-surface-2 border border-border-soft text-[11px] font-bold text-text-2 font-mono tabular-nums">{b.lines}</span>
              </td>
              <td className="px-3 py-2.5 text-text-1">{b.fileName}</td>
              <td className="px-3 py-2.5 font-mono text-[11px] font-bold text-text-1 tabular-nums">{b.batch}</td>
              <td className="px-3 py-2.5 text-text-2 tabular-nums">{PO_FMT_DATE(b.date)}</td>
              <td className="px-3 py-2.5">
                <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${done ? 'text-qp-green bg-qp-green/10' : 'text-qp-orange bg-qp-orange/10'}`}>{b.status}</span>
              </td>
              <td className="px-5 py-2.5 text-right whitespace-nowrap">
                {done ? (
                  <button onClick={() => setSummary(b)} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[11px] font-bold hover:border-qp-red hover:text-qp-red active:translate-y-px transition-colors">View More</button>
                ) : (
                  <span className="text-[11px] text-text-3">—</span>
                )}
              </td>
            </tr>
          ); })}
        </tbody>
      </table>
      </div>
      )}

      <div className="px-5 py-3 border-t border-border-soft flex items-center justify-between text-[11px] text-text-3">
        <span className="tabular-nums">{filtered.length === 0 ? 'No batches' : `${safePage * per + 1}–${Math.min((safePage + 1) * per, filtered.length)} of ${filtered.length}`}</span>
        <div className="flex items-center gap-1.5">
          <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Prev</button>
          <span className="px-1 tabular-nums">{safePage + 1}/{pages}</span>
          <button disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Next</button>
        </div>
      </div>

      {summary && (
        <POModal onClose={() => setSummary(null)} title="Batch summary" sub={`Batch ${summary.batch}`}>
          {/* File header */}
          <div className="flex items-center gap-3 pb-4 border-b border-border-soft">
            <span className="w-10 h-10 rounded-lg bg-qp-red/10 grid place-items-center text-qp-red flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.print}</span></span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold text-text-1 truncate">{summary.fileName}</div>
              <div className="text-[11px] text-text-3 tabular-nums mt-0.5">Uploaded {PO_FMT_DATE(summary.date)}</div>
            </div>
            <button onClick={() => notify('Downloading batch report (.xlsx)…')}
              className="flex-shrink-0 inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border-soft bg-surface text-text-2 text-[11px] font-bold hover:border-qp-red hover:text-qp-red active:translate-y-px transition-colors">
              <span className="w-4 h-4 inline-flex">{Icon.print}</span>Download
            </button>
          </div>

          {/* Receipt-style breakdown */}
          <div className="mt-4 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-text-2">Items processed</span>
              <span className="font-semibold text-text-1 font-mono tabular-nums">{summary.total}</span>
            </div>
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="flex items-center gap-1.5 text-text-2"><span className="w-1.5 h-1.5 rounded-full bg-qp-green" />Approved</span>
              <span className="font-semibold text-qp-green font-mono tabular-nums">{summary.approved} of {summary.total}</span>
            </div>
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="flex items-center gap-1.5 text-text-2"><span className="w-1.5 h-1.5 rounded-full bg-qp-red" />Denied</span>
              <span className="font-semibold text-qp-red font-mono tabular-nums">{summary.denied} of {summary.total}</span>
            </div>
            <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-border-soft">
              <span className="text-[13px] font-bold text-text-1">Total debit</span>
              <span className="text-[16px] font-extrabold text-text-1 font-mono tabular-nums">${summary.totalDebit}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-5">
            <div className="flex-1" />
            <BtnGhost onClick={() => setSummary(null)}>Close</BtnGhost>
            <BtnPrimary onClick={() => setSummary(null)}>Finish</BtnPrimary>
          </div>
        </POModal>
      )}
    </FlowCard>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// End-to-end action flow (fullFlow mode): pay / complete / activate / continue
// Terminal detail actions open a real step screen instead of firing a toast.
// Business logic preserved — this only visualises the redirect/complete/pay
// journeys the production app hands off to carrier apps + payment.
// ═══════════════════════════════════════════════════════════════════════
const PO_PLAN_PRICE = 45, PO_ACT_FEE = 15, PO_TAX = 0.07;
function poAmount(o) {
  const n = o.lines.length;
  const plans = n * PO_PLAN_PRICE, acts = n * PO_ACT_FEE;
  const sub = plans + acts, tax = +(sub * PO_TAX).toFixed(2);
  return { n, plans, acts, sub, tax, total: +(sub + tax).toFixed(2) };
}

function POFlowSummary({ o }) {
  const amt = poAmount(o);
  const fmt = n => '$' + n.toFixed(2);
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4">
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-border-soft">
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-text-1 truncate">{o.customer}</div>
          <div className="text-[11px] text-text-3 mt-0.5">{PO_CARRIERS[o.carrier].label} · #{o.id} · {PO_DETAIL_TYPE(o)}</div>
        </div>
        <POStatusFlag statusId={o.statusId} />
      </div>
      <div className="space-y-1.5 text-[12.5px]">
        <div className="flex justify-between"><span className="text-text-2">Plan × {amt.n}</span><span className="font-semibold text-text-1 font-mono tabular-nums">{fmt(amt.plans)}</span></div>
        <div className="flex justify-between"><span className="text-text-2">Activation × {amt.n}</span><span className="font-semibold text-text-1 font-mono tabular-nums">{fmt(amt.acts)}</span></div>
        <div className="flex justify-between"><span className="text-text-2">Tax</span><span className="font-semibold text-text-1 font-mono tabular-nums">{fmt(amt.tax)}</span></div>
        <div className="flex justify-between pt-2.5 mt-1 border-t border-border-soft"><span className="text-[13px] font-bold text-text-1">Total due</span><span className="text-[16px] font-extrabold text-text-1 font-mono tabular-nums">{fmt(amt.total)}</span></div>
      </div>
    </div>
  );
}

function POFlow({ kind, order, line, onBack, onDone }) {
  const c = PO_CARRIERS[order.carrier];
  const amt = poAmount(order);
  const fmt = n => '$' + n.toFixed(2);
  const [method, setMethod] = usePO('card');
  const [phase, setPhase] = usePO(kind === 'continue' ? 'handoff' : 'confirm');
  const run = () => { setPhase('processing'); clearTimeout(window.__poFlow); window.__poFlow = setTimeout(() => setPhase('success'), 1700); };
  const goWaiting = () => { setPhase('waiting'); clearTimeout(window.__poFlow); window.__poFlow = setTimeout(() => setPhase('success'), 1700); };

  const meta = {
    pay:      { title: 'Take payment',            sub: 'Collect payment to move this order to ready-to-complete.' },
    complete: { title: 'Complete order',          sub: 'Finalize this activation and clear it from the queue.' },
    activate: { title: 'Activate line',           sub: 'Send this confirmed line to the carrier for activation.' },
    continue: { title: `Continue in ${c.label}`,  sub: 'This enrollment finishes in the carrier app.' },
  }[kind];
  const done = {
    pay:      { h: 'Payment received',      s: `${fmt(amt.total)} charged. Order is ready to complete.`, cta: 'Back to orders', res: 'paid' },
    complete: { h: 'Order completed',        s: `${order.customer}'s order is done and cleared from the queue.`, cta: 'Back to orders', res: 'completed' },
    activate: { h: 'Line activated',         s: `${line ? line.phone : order.phone} is now active on ${c.label}.`, cta: 'Back to order', res: 'activated' },
    continue: { h: 'Enrollment continued',   s: `Returned from the ${c.label} app.`, cta: 'Back to orders', res: 'continued' },
  }[kind];

  return (
    <div className="anim-in">
      <FlowHead onBack={onBack} title={meta.title} sub={meta.sub} />
      <div className="max-w-[760px]">
        <FlowCard>
          {phase === 'success' ? (
            <div className="text-center py-8 px-4">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-qp-sage text-white grid place-items-center shadow-[0_0_0_8px_rgba(22,139,106,0.12)]">
                <span className="w-9 h-9 inline-flex">{Icon.check}</span>
              </div>
              <h3 className="text-[20px] font-bold tracking-tight-3 text-text-1 m-0">{done.h}</h3>
              <p className="text-[13px] text-text-2 mt-1.5 mb-5 max-w-[440px] mx-auto">{done.s}</p>
              <div className="max-w-[420px] mx-auto text-left"><POFlowSummary o={order} /></div>
              <div className="mt-6 flex justify-center"><BtnPrimary onClick={() => onDone(done.res)} className="w-full max-w-[420px] justify-center inline-flex">{done.cta}</BtnPrimary></div>
            </div>
          ) : phase === 'processing' || phase === 'waiting' ? (
            <div className="text-center py-16 px-4">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full border-[3px] border-border-soft border-t-qp-red animate-spin" />
              <h3 className="text-[15px] font-bold text-text-1 m-0">{phase === 'waiting' ? `Waiting for ${c.label}…` : kind === 'pay' ? 'Authorizing payment…' : kind === 'activate' ? 'Activating with carrier…' : 'Completing order…'}</h3>
              <p className="text-[12px] text-text-2 mt-1">Please keep this screen open.</p>
            </div>
          ) : kind === 'pay' ? (
            <FlowGrid>
              <div>
                <SectionLabel className="mb-2.5">Payment method</SectionLabel>
                <div className="grid grid-cols-2 gap-2">
                  {[{ id: 'cash', label: 'Cash', icon: Icon.cash }, { id: 'card', label: 'Card', icon: Icon.card }, { id: 'tap', label: 'Tap', icon: Icon.tap }, { id: 'qr', label: 'QR', icon: Icon.qr }].map(m => {
                    const on = method === m.id;
                    return (
                      <button key={m.id} onClick={() => setMethod(m.id)} className={'flex items-center gap-2.5 px-3 py-3 rounded-xl border transition-all ' + (on ? 'bg-highlight border-qp-red text-text-1 shadow-qp-sm' : 'bg-surface-2 border-border-soft text-text-2 hover:border-border-strong hover:text-text-1')}>
                        <span className="w-5 h-5 inline-flex">{m.icon}</span><span className="text-[12px] font-semibold">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 text-center bg-surface-2 border border-border-soft rounded-xl py-5">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">Amount due</div>
                  <div className="text-[34px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{fmt(amt.total)}</div>
                </div>
                <BtnPrimary onClick={run} className="w-full justify-center inline-flex mt-4"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.card}</span>{`Charge ${fmt(amt.total)}`}</BtnPrimary>
              </div>
              <div>
                <SectionLabel className="mb-2.5">Order summary</SectionLabel>
                <POFlowSummary o={order} />
              </div>
            </FlowGrid>
          ) : kind === 'activate' ? (
            <div>
              <SectionLabel className="mb-2.5">Line to activate</SectionLabel>
              <div className="bg-surface-2 border border-border-soft rounded-xl px-4 py-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 inline-flex text-text-3">{Icon.phone}</span>
                  <span className="text-[14px] font-semibold text-text-1 font-mono tabular-nums truncate">{line ? line.phone : order.phone}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {line?.esim && <POBadge color="qp-sage">eSIM</POBadge>}
                  {line?.port && <POBadge color="qp-orange">Port-in</POBadge>}
                </div>
              </div>
              <p className="text-[12.5px] text-text-2 mt-3 leading-relaxed">Confirm to activate this line on {c.label}. The carrier processes the activation and the line moves to ready-to-complete.</p>
              <BtnPrimary onClick={run} className="w-full justify-center inline-flex mt-4"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.activate}</span>Activate line</BtnPrimary>
            </div>
          ) : kind === 'complete' ? (
            <div>
              <POFlowSummary o={order} />
              <p className="text-[12.5px] text-text-2 mt-3 leading-relaxed">Completing finalizes the order with {c.label} and removes it from the pending queue. This can't be undone.</p>
              <BtnPrimary onClick={run} className="w-full justify-center inline-flex mt-4"><span className="w-4 h-4 inline-flex mr-1.5">{Icon.check}</span>Complete order</BtnPrimary>
            </div>
          ) : (
            <div className="text-center py-6 px-4">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-qp-red/10 text-qp-red grid place-items-center"><span className="w-7 h-7 inline-flex">{Icon.shield}</span></div>
              <h3 className="text-[17px] font-bold tracking-tight-2 text-text-1 m-0">Continue in the {c.label} app</h3>
              <p className="text-[12.5px] text-text-2 mt-2 mb-5 max-w-[440px] mx-auto leading-relaxed">This order type finishes in the carrier's own app. You'll be handed off to {c.label}; return here when the enrollment is complete.</p>
              <div className="max-w-[420px] mx-auto text-left mb-5"><POFlowSummary o={order} /></div>
              <div className="flex items-center gap-2 justify-center">
                <BtnGhost onClick={onBack}>Back to orders</BtnGhost>
                <BtnPrimary onClick={goWaiting} className="inline-flex items-center"><span className="w-4 h-4 inline-flex mr-1.5" style={{ transform: 'scaleX(-1)' }}>{Icon.back}</span>Open {c.label} app</BtnPrimary>
              </div>
            </div>
          )}
        </FlowCard>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Root
// ═══════════════════════════════════════════════════════════════════════
// ── Terminal-action overlays — right slide-in drawers + modal ─────────
function POProcessDrawer({ kind, order, line, onClose, onDone }) {
  const c = PO_CARRIERS[order.carrier];
  const [phase, setPhase] = usePO('confirm');
  const run = () => { setPhase('processing'); clearTimeout(window.__poDrawer); window.__poDrawer = setTimeout(() => setPhase('success'), 1600); };
  const cfg = {
    activate: { title: 'Activate line', res: 'activated', doneH: 'Line activated', doneS: `${line ? line.phone : order.phone} is now active on ${c.label}.`, cta: 'Activate line', ctaIcon: Icon.activate || Icon.check, procH: 'Activating with carrier…' },
    continue: { title: `Continue in ${c.label}`, res: 'continued', doneH: 'Enrollment continued', doneS: `Returned from the ${c.label} app — finish completing the order.`, cta: `Open ${c.label} app`, ctaIcon: <span className="inline-flex w-4 h-4" style={{ transform: 'scaleX(-1)' }}>{Icon.back}</span>, procH: `Waiting for ${c.label}…` },
    complete: { title: 'Complete order', res: 'completed', doneH: 'Order completed', doneS: `${order.customer}'s order is done and cleared from the queue.`, cta: 'Complete order', ctaIcon: Icon.check, procH: 'Completing order…' },
  }[kind];
  return (
    <div className="fixed inset-0 z-[60] anim-in" style={{ background: 'rgba(24,24,18,0.45)' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="absolute top-0 right-0 h-full w-full max-w-[440px] bg-surface shadow-qp-lg border-l border-border-soft flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-soft flex-shrink-0">
          <h3 className="text-[16px] font-bold tracking-tight-3 text-text-1 m-0">{cfg.title}</h3>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2 transition-colors">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-6">
          {phase === 'success' ? (
            <div className="flex flex-col items-center text-center py-6">
              <div className="w-14 h-14 rounded-2xl bg-qp-sage/12 text-qp-sage grid place-items-center mb-4"><span className="w-7 h-7 inline-flex">{Icon.check}</span></div>
              <h4 className="text-[19px] font-bold tracking-tight-3 text-text-1 m-0">{cfg.doneH}</h4>
              <p className="text-[13px] text-text-2 leading-snug mt-2 mb-0 max-w-[320px]">{cfg.doneS}</p>
            </div>
          ) : phase === 'processing' ? (
            <div className="flex flex-col items-center text-center py-10">
              <div className="w-14 h-14 mb-4 rounded-full border-[3px] border-border-soft border-t-qp-red animate-spin" />
              <h4 className="text-[15px] font-bold text-text-1 m-0">{cfg.procH}</h4>
              <p className="text-[12px] text-text-2 mt-1 mb-0">Please keep this open.</p>
            </div>
          ) : kind === 'complete' ? (
            <div>
              <div className="flex items-start gap-3 p-4 rounded-xl bg-qp-sage/[0.08] border border-qp-sage/25 mb-4">
                <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span>
                <p className="text-[12.5px] text-text-1 m-0 leading-relaxed">This finalizes order <span className="font-mono font-bold">{order.id}</span> for <strong>{order.customer}</strong> ({c.label}) and clears it from the pending queue. This can't be undone.</p>
              </div>
              <POFlowSummary o={order} />
            </div>
          ) : (
            <div>
              <SectionLabel className="mb-2.5">{kind === 'activate' ? 'Line to activate' : 'Order'}</SectionLabel>
              <div className="bg-surface-2 border border-border-soft rounded-xl px-4 py-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 inline-flex text-text-3">{Icon.phone}</span>
                  <span className="text-[14px] font-semibold text-text-1 font-mono tabular-nums truncate">{line ? line.phone : order.phone}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {line?.esim && <POBadge color="qp-sage">eSIM</POBadge>}
                  {line?.port && <POBadge color="qp-orange">Port-in</POBadge>}
                </div>
              </div>
              <p className="text-[12.5px] text-text-2 mt-3 leading-relaxed">
                {kind === 'activate'
                  ? `Confirm to activate this line on ${c.label}. The carrier processes the activation and the line moves to ready-to-complete.`
                  : `This enrollment finishes in the ${c.label} app. Continue there, then return to complete the order.`}
              </p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft bg-surface-2 flex-shrink-0">
          {phase === 'success' ? (
            <><div className="flex-1" /><BtnPrimary onClick={() => onDone(cfg.res)}>Done</BtnPrimary></>
          ) : phase === 'processing' ? (
            <BtnGhost onClick={onClose} className="w-full justify-center">Cancel</BtnGhost>
          ) : (
            <><BtnGhost onClick={onClose}>Cancel</BtnGhost><div className="flex-1" /><BtnPrimary onClick={run}><span className="w-4 h-4 inline-flex mr-1.5">{cfg.ctaIcon}</span>{cfg.cta}</BtnPrimary></>
          )}
        </div>
      </div>
    </div>
  );
}

function PendingOrders({ tr, onCancel, isTravelDoor = true, carriersDown = 1, fullFlow = false, initialOrderId = null, onGenCustomer }) {
  const lang = tr === t.es ? 'es' : 'en';
  const [mode, setMode] = usePO('orders'); // orders | bulk
  const [q, setQ] = usePO('');
  const [carrier, setCarrier] = usePO('all');
  const [status, setStatus] = usePO('all');
  const [sortField, setSortField] = usePO('date');
  const [sortDir, setSortDir] = usePO('desc');
  const toggleSort = (field) => {
    if (sortField === field) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }
    else { setSortField(field); setSortDir(field === 'date' ? 'desc' : 'asc'); }
    setPage(0);
  };
  const [orders, setOrders] = usePO(() => {
    const base = [...PO_GEN_ADDED, ...PO_ORDERS];
    return initialOrderId && !base.some(o => o.id === initialOrderId) ? [poGenDemoOrder(initialOrderId, lang), ...base] : base;
  });
  const [selId, setSelId] = usePO(initialOrderId || PO_ORDERS[0].id);
  const [genDone, setGenDone] = usePO(null); // { order, data } after a GenMobile Complete order
  const [page, setPage] = usePO(0);
  const [bannerOff, setBannerOff] = usePO(false);
  const [cancelOrder, setCancelOrder] = usePO(null);
  const [portTarget, setPortTarget] = usePO(null);
  const [toast, setToast] = usePO(null);
  const [flow, setFlow] = usePO(null); // fullFlow terminal-action takeover: {kind, order, line}
  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__poToast); window.__poToast = setTimeout(() => setToast(null), 2600); };
  const startFlow = (kind, order, line) => setFlow({ kind, order, line });
  const finishFlow = (res) => {
    const f = flow;
    if (f) {
      if (res === 'paid') {
        // PAYMENT_REQUIRED (5) → READY_TO_COMPLETE (9) after payment taken.
        setOrders(arr => arr.map(o => o.id !== f.order.id ? o : { ...o, statusId: 9, lines: o.lines.map(l => l.statusId === 5 ? { ...l, statusId: 9 } : l) }));
        setSelId(f.order.id); notify('Payment received. Order ready to complete.');
      } else if (res === 'completed') {
        setOrders(arr => arr.filter(o => o.id !== f.order.id)); notify('Order completed.');
      } else if (res === 'activated') {
        // Line CONFIRMED (2) → READY_TO_COMPLETE (9); order completes when all lines done.
        setOrders(arr => arr.map(o => {
          if (o.id !== f.order.id) return o;
          const lines = o.lines.map(l => l.phone === (f.line && f.line.phone) ? { ...l, statusId: 9 } : l);
          return { ...o, lines, statusId: lines.every(l => l.statusId === 9) ? 9 : o.statusId };
        }));
        setSelId(f.order.id); notify('Line activated.');
      } else { notify('Returned from carrier app.'); }
    }
    setFlow(null);
  };

  const hasGen = orders.some(o => o.carrier === 'genmobile');

  const filtered = useMemoPO(() => {
    let arr = orders.filter(o => {
      if (carrier !== 'all' && o.carrier !== carrier) return false;
      if (status !== 'all' && PO_STATUS[o.statusId].key !== status) return false;
      if (q) {
        const ql = q.toLowerCase();
        if (!o.customer.toLowerCase().includes(ql) && !o.phone.includes(q) && !o.id.toLowerCase().includes(ql)) return false;
      }
      return true;
    });
    arr = [...arr].sort((a, b) => {
      let r;
      if (sortField === 'customer') r = a.customer.localeCompare(b.customer);
      else if (sortField === 'type') r = a.type.localeCompare(b.type) || (new Date(b.date) - new Date(a.date));
      else if (sortField === 'status') r = a.statusId - b.statusId;
      else r = new Date(a.date) - new Date(b.date);
      return sortDir === 'asc' ? r : -r;
    });
    return arr;
  }, [orders, carrier, status, q, sortField, sortDir]);

  // Keep selection valid.
  const PER = 8;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PER));
  const safePage = Math.min(page, pageCount - 1);
  const pageSlice = filtered.slice(safePage * PER, safePage * PER + PER);
  React.useEffect(() => {
    if (!initialOrderId) return;
    const i = filtered.findIndex(o => o.id === initialOrderId);
    if (i >= 0) setPage(Math.floor(i / PER));
  }, []);
  const selected = filtered.find(o => o.id === selId) || pageSlice[0] || filtered[0] || null;
  // GenMobile "Complete order" → demo POST /enrollment/complete/{orderId}.
  const genComplete = (o) => {
    setFlow({ kind: 'genCompleting', order: o });
    setTimeout(() => {
      setFlow(null);
      setOrders(arr => arr.filter(x => x.id !== o.id));
      const k = PO_GEN_ADDED.findIndex(x => x.id === o.id); if (k >= 0) PO_GEN_ADDED.splice(k, 1);
      const mdn = o.lines.some(l => l.categoryId === 6);
      const data = poGenCompleteData(o);
      // MDN Change: legacy genMobileHandler opens Lookup for the order's phone number.
      if (mdn) { notify(lang === 'es' ? 'Pedido completado.' : 'Order completed.'); onGenCustomer && onGenCustomer(((o.lines[0] && o.lines[0].phone) || o.phone).replace(/\D/g, '')); return; }
      setGenDone({ order: o, data });
    }, 1400);
  };
  const resetPage = () => setPage(0);

  const doCancel = () => {
    const id = cancelOrder.id;
    setOrders(arr => arr.filter(o => o.id !== id));
    setCancelOrder(null);
    notify('Order cancelled.');
  };

  const selCls = "h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 outline-none focus:border-qp-red transition-colors";

  return (
    <div className="max-w-[1180px] mx-auto">
      <FlowHead onBack={onCancel} title="Orders" sub="Finalize in-progress activations across all carriers." />

      {/* Mode toggle + degraded notice */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {isTravelDoor && (
          <Seg options={[{ value: 'orders', label: 'Orders' }, { value: 'bulk', label: 'Bulk Activations' }]} value={mode} onChange={setMode} />
        )}
        <div className="flex-1" />
        {carriersDown > 0 && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-qp-orange bg-qp-orange/10 px-2.5 py-1.5 rounded-full">
            <span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>
            {carriersDown} carrier{carriersDown > 1 ? 's' : ''} unavailable
          </span>
        )}
        <button onClick={() => {
          notify(mode === 'bulk' ? 'Refreshing batches…' : 'Refreshing orders…');
          if (mode !== 'bulk') setOrders(arr => arr.map(o => o.carrier === 'genmobile' && o.statusId === 1
            ? { ...o, statusId: 9, justSubmitted: '', lines: o.lines.map(l => ({ ...l, statusId: 9, additionalInfo: undefined })) } : o));
        }} title="Refresh"
          className="h-10 px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-surface border border-border-soft text-text-2 text-[12px] font-bold hover:text-text-1 hover:border-border-strong active:translate-y-px transition-colors">
          <span className="w-[16px] h-[16px] inline-flex">{Icon.refill}</span>Refresh
        </button>
      </div>

      {/* GenMobile banner */}
      {mode === 'orders' && hasGen && !bannerOff && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-qp-orange/10 border border-qp-orange/30 mb-4">
          <span className="w-5 h-5 inline-flex text-qp-orange flex-shrink-0 mt-0.5">{Icon.warning}</span>
          <p className="text-[12px] text-text-1 m-0 flex-1 leading-relaxed">{lang === 'es' ? 'A partir del 02/01/25, las activaciones de Gen Mobile pueden tardar hasta 3 minutos.' : 'Effective 02/01/25, please note that Gen Mobile activations may take up to 3 minutes.'}</p>
          <button onClick={() => setBannerOff(true)} className="w-6 h-6 grid place-items-center rounded-md text-text-3 hover:text-text-1 hover:bg-black/5 transition-colors flex-shrink-0">
            <span className="w-4 h-4 inline-flex">{Icon.close}</span>
          </button>
        </div>
      )}

      {mode === 'bulk' ? (
        <POBulkView notify={notify} />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)_384px] gap-5 items-start">
          {/* List */}
          <FlowCard padding={false}>
            {/* Toolbar */}
            <div className="px-4 py-3 border-b border-border-soft flex items-center gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
                <input value={q} onChange={e => { setQ(e.target.value); resetPage(); }} placeholder="Search name, phone, or order ID"
                  className="w-full h-10 pl-9 pr-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors" />
              </div>
              <select value={carrier} onChange={e => { setCarrier(e.target.value); resetPage(); }} className={selCls}>
                <option value="all">All carriers</option>
                {Object.entries(PO_CARRIERS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <select value={status} onChange={e => { setStatus(e.target.value); resetPage(); }} className={selCls}>
                <option value="all">All statuses</option>
                {Object.values(PO_STATUS).map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>

            {/* Table */}
            {filtered.length === 0 ? (
              <div className="text-center py-16 px-6">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-surface-2 grid place-items-center text-text-3"><span className="w-6 h-6 inline-flex">{Icon.search}</span></div>
                <div className="text-[13px] font-semibold text-text-2">{q || carrier !== 'all' || status !== 'all' ? 'No orders match your filters' : 'No pending orders'}</div>
                <div className="text-[11px] text-text-3 mt-1">{q || carrier !== 'all' || status !== 'all' ? 'Try clearing search or filters.' : 'New activations will appear here.'}</div>
              </div>
            ) : (
              <table className="w-full table-fixed border-collapse">
                <colgroup>
                  <col style={{ width: '40%' }} />
                  <col style={{ width: '32%' }} />
                  <col style={{ width: '28%' }} />
                </colgroup>
                <thead>
                  <tr className="text-text-3 text-[9.5px] uppercase tracking-wider font-bold border-b border-border-soft bg-surface-2/40">
                    <th className="text-left px-2 pl-4 py-2.5"><POSortHead label="Customer" field="customer" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
                    <th className="text-left px-2 py-2.5"><POSortHead label="Transaction" field="type" secondary="date" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
                    <th className="text-left px-2 pr-4 py-2.5"><POSortHead label="Status" field="status" active={sortField} dir={sortDir} onSort={toggleSort} /></th>
                  </tr>
                </thead>
                <tbody>
                  {pageSlice.map(o => (
                    <POOrderRow key={o.id} o={o} selected={selected && o.id === selected.id} onSelect={() => setSelId(o.id)} />
                  ))}
                </tbody>
              </table>
            )}

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-border-soft flex items-center justify-between gap-3 text-[11px] text-text-3">
              <span className="tabular-nums">
                {filtered.length === 0 ? 'No orders' : `${safePage * PER + 1}–${Math.min((safePage + 1) * PER, filtered.length)} of ${filtered.length}`}
              </span>
              <div className="flex items-center gap-1.5">
                <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Prev</button>
                <span className="px-1 tabular-nums">{safePage + 1}/{pageCount}</span>
                <button disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)} className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Next</button>
              </div>
            </div>
          </FlowCard>

          {/* Detail */}
          {selected ? (
            <div className="sticky top-4">
              <PODetail o={selected} notify={notify} lang={lang}
                onUpdatePort={(o, l) => setPortTarget({ order: o, line: l })}
                onActivate={(o, l) => fullFlow ? startFlow('activate', o, l) : notify(`Activating ${l.phone}…`)}
                onCancel={(o) => setCancelOrder(o)}
                onComplete={() => selected.carrier === 'genmobile' ? genComplete(selected) : fullFlow ? startFlow('complete', selected) : notify('Order marked complete.')}
                onContinue={() => fullFlow ? startFlow('continue', selected) : notify('Redirecting to carrier app…')}
                onPay={() => fullFlow ? startFlow('pay', selected) : notify('Redirecting to payment…')} />
            </div>
          ) : (
            <FlowCard>
              <div className="text-center py-16 text-text-3 text-[13px]">Select an order to view details</div>
            </FlowCard>
          )}
        </div>
      )}

      {flow?.kind === 'genCompleting' && (
        <POModal onClose={() => {}} title={lang === 'es' ? 'Completando pedido…' : 'Completing order…'}>
          <div className="flex items-center gap-3 py-2 text-[13px] text-text-2" role="status">
            <span className="w-5 h-5 rounded-full border-2 border-qp-red/20 border-t-qp-red animate-spin flex-shrink-0" />
            {lang === 'es' ? `Completando el pedido #${flow.order.id} con GenMobile…` : `Completing order #${flow.order.id} with GenMobile…`}
          </div>
        </POModal>
      )}
      {genDone && (
        <POModal onClose={() => setGenDone(null)} title={lang === 'es' ? 'Pedido completado' : 'Order completed'} sub={'#' + genDone.order.id}>
          <GenCheckoutLine lang={lang} it={poGenItem(genDone.data)} st={{ status: 'done', data: genDone.data }} hideNext
            onPrint={(lg) => posPrint(lg === 'es' ? 'Recibo GenMobile' : 'GenMobile Receipt', genReceiptRows(lg, poGenItem(genDone.data), { data: genDone.data }, '#' + genDone.order.id, lg === 'es' ? 'Pagado al cobrar' : 'Paid at checkout'))} />
        </POModal>
      )}
      {cancelOrder && <POCancelDialog order={cancelOrder} onClose={() => setCancelOrder(null)} onConfirm={doCancel} />}
      {flow?.kind === 'pay' && (
        <div className="fixed inset-0 z-[60]">
          <PayDrawer tr={tr} total={poAmount(flow.order).total} items={[]}
            onClose={() => setFlow(null)} onComplete={() => finishFlow('paid')} />
        </div>
      )}
      {(flow?.kind === 'activate' || flow?.kind === 'continue' || flow?.kind === 'complete') && (
        <POProcessDrawer kind={flow.kind} order={flow.order} line={flow.line}
          onClose={() => setFlow(null)} onDone={(res) => finishFlow(res)} />
      )}
      {portTarget && <POPortDialog order={portTarget.order} line={portTarget.line} onClose={() => setPortTarget(null)}
        onSubmit={(vals) => {
          // In-place reconcile (spec §311/§357): save port info on the line, move it out of
          // INFORMATION_NEEDED (3) → CONFIRMED (2), keep selection, success toast — no reload.
          const oid = portTarget.order.id, lph = portTarget.line.phone;
          setOrders(arr => arr.map(o => o.id !== oid ? o : {
            ...o,
            lines: o.lines.map(l => l.phone !== lph ? l : {
              ...l,
              statusId: 2,
              billingAccountNumber: (vals && vals.billingAccountNumber) || l.billingAccountNumber,
            }),
          }));
          setSelId(oid);
          setPortTarget(null);
          notify('Port information saved. Line ready to activate.');
        }} />}
      <POToast msg={toast?.msg} tone={toast?.tone} />
    </div>
  );
}

Object.assign(window, { poAddGenOrder, PendingOrders });
