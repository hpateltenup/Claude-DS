// Invoice Detail — mock data + the rules from the spec (§11, §16, §17). Pure functions, no UI.

const invdFmt = (n) => '$' + Math.abs(+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const INVD_STATUS = {
  draft: { id: 1, label: 'Draft', sev: 'secondary' },
  pending: { id: 2, label: 'Pending', sev: 'warn' },
  partial: { id: 3, label: 'Partially paid', sev: 'caution' },
  paid: { id: 4, label: 'Paid', sev: 'success' },
  voided: { id: 5, label: 'Voided', sev: 'danger' },
  refunded: { id: 6, label: 'Refunded', sev: 'forest' },
  none: { id: null, label: null, sev: null },
};

const INVD_CARRIER_LABEL = { SimpleMobile: 'Simple Mobile', TracfoneByVz: 'Tracfone', Att: 'AT&T', AttPostPaid: 'AT&T PostPaid', Cricket: 'Cricket', GenMobile: 'Gen Mobile', Spectrum: 'Spectrum' };
const INVD_CATEGORY = { activation: 'Carrier service', device: 'Device', accessory: 'Accessory', service_plan: 'Service plan', merchandise: 'Item' };
const INVD_BADGE = { esim: { label: 'eSIM', sev: 'teal' }, port: { label: 'Port in', sev: 'caution' }, hotspot: { label: 'Hotspot', sev: 'success' }, byod: { label: 'BYOD', sev: 'info' } };

// Group helper — a field is omitted when its value is empty or "N/A"; a group with no fields is dropped.
function invdGroup(title, rows) {
  const r = rows.filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'N/A');
  return r.length ? { title, rows: r } : null;
}
const invdGroups = (...g) => g.filter(Boolean);

const INVD_DEVICE = (id, extra = {}) => ({
  invoiceItemID: id, skuCode: 'SM-A156U', skuDesc: 'Samsung Galaxy A15 5G', kind: 'device', quantity: 1, unitPrice: 199.99, discount: 0, tax: 16.5,
  serialNumber: '356789104523871', financeable: 'eligible', ...extra,
});

// Port status per variant: raw carrier text + error list (codes drive the correction form, §14.5).
const INVD_PORT = {
  pending: { status: 'Pending', errors: [] },
  failed: { status: 'Failed', errors: [
    { code: '2010', message: 'ACCOUNT NUMBER DOES NOT MATCH OLD SERVICE PROVIDER RECORDS' },
    { code: '2012', message: 'PASSWORD/PIN INVALID' },
    { code: '2016', message: 'STATE INVALID' },
    { code: '2017', message: 'ADDRESS INVALID' },
    { code: '2012', message: 'PASSWORD/PIN INVALID' },
    { code: '9999', message: 'UNKNOWN' },
  ], orderId: 'VZP-55120934' },
  completed: { status: 'COMPLETED', errors: [] },
};

// Each invoice item renders one card per carrier line (`lines`). `paid` gates receipt fields (§17.3).
function invdBuildItems(mix, paid) {
  const sm = (variant) => {
    const port = variant ? INVD_PORT[variant] : null;
    return [{
      invoiceItemID: 501, skuCode: variant ? 'SM40UNL' : 'SMHS30', skuDesc: variant ? 'Simple Mobile $40 Unlimited' : 'Simple Mobile Hotspot 30GB', kind: 'activation', carrier: 'SimpleMobile',
      quantity: 1, unitPrice: variant ? 40 : 35, discount: 0, tax: variant ? 3.3 : 2.89, financeable: 'pass',
      lines: [{
        badges: variant ? ['port'] : ['hotspot'],
        port: port ? { ...port, completed: port.status === 'COMPLETED' } : null,
        canRefreshPhone: paid && !variant ? false : false,
        groups: invdGroups(
          invdGroup('Device', [['ESN', '356789104523871'], ['SIM', '8901260882310456789'], ['ZIP', '30303']]),
          invdGroup('Rate plan', [['Plan name', variant ? 'Unlimited $40' : 'Hotspot 30GB'], ['Plan code', variant ? 'SM40UNL' : 'SMHS30'], ['Plan amount', variant ? '$40.00' : '$35.00']]),
          invdGroup('Activation receipt', [['Phone', paid ? '(404) 555-0182' : ''], ['Confirmation ID', paid ? 'SM-7741203' : ''], ['Service days', paid ? '30' : ''], ['Service until', paid ? 'Dec 18, 2026' : '']]),
          variant ? invdGroup('Port in', [['Account number', '88213945'], ['PIN', paid ? '****' : '']]) : null,
        ),
      }],
    }, INVD_DEVICE(502, { linkedTo: 501, lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '356789104523871']])) }] })];
  };
  switch (mix) {
    case 'sm-port-pending': return sm('pending');
    case 'sm-port-failed': return sm('failed');
    case 'sm-port-done': return sm('completed');
    case 'sm-hotspot': return sm(null);
    case 'cricket-esim': {
      const line = (n, head) => ({
        badges: ['esim'], qr: true, esimEmail: true,
        groups: invdGroups(
          invdGroup('Rate plan', [['Plan name', 'Cricket Unlimited']]),
          invdGroup('Activation receipt', [['Phone', paid ? (n === 1 ? '(470) 555-0143' : '(470) 555-0198') : ''], ['Confirmation ID', paid ? 'CRK-90314' + n : ''], ['ICCID', '89010303000' + (4471200 + n)], ['Remote transaction ID', head && paid ? 'RTX-5530912' : '']]),
        ),
      });
      return [
        { invoiceItemID: 601, skuCode: 'CRKUNL2', skuDesc: 'Cricket Unlimited · 2 lines', kind: 'activation', carrier: 'Cricket', quantity: 1, unitPrice: 110, discount: 10, tax: 8.25, financeable: 'pass', orderId: 'CRK-ORD-77120', paymentRequest: true, activationLines: 2, lines: [line(1, true), line(2, false)] },
        { invoiceItemID: 602, skuCode: 'CRKESIMFEE', skuDesc: 'Cricket eSIM activation fee', kind: 'service_plan', carrier: 'Cricket', quantity: 2, unitPrice: 5, discount: 0, tax: 0, financeable: 'none', orderId: 'CRK-ORD-77120', lines: [{ badges: [], groups: [] }] },
        INVD_DEVICE(603, { orderId: 'CRK-ORD-77120', lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '356789104523871']])) }] }),
      ];
    }
    case 'att': return [
      { invoiceItemID: 701, skuCode: 'ATTPP65', skuDesc: 'AT&T Prepaid Unlimited Plus $65', kind: 'activation', carrier: 'Att', quantity: 1, unitPrice: 65, discount: 0, tax: 5.36, financeable: 'pass', paymentRequest: true, activationLines: 1,
        lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '356789104523871']]), invdGroup('Activation receipt', [['Phone', paid ? '(678) 555-0127' : ''], ['Confirmation ID', paid ? 'ATT-4410293' : '']])) }] },
      INVD_DEVICE(702, { linkedTo: 701, lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '356789104523871']])) }] }),
    ];
    case 'attpp': return [
      { invoiceItemID: 801, skuCode: 'ATTPOSTUNLP', skuDesc: 'AT&T Unlimited Premium PL', kind: 'activation', carrier: 'AttPostPaid', quantity: 1, unitPrice: 35, discount: 0, tax: 2.89, financeable: 'none',
        lines: [{ badges: ['byod'], groups: invdGroups(
          invdGroup('Device', [['Name', 'iPhone 13'], ['SIM type', 'eSIM'], ['Device price', '$0.00']]),
          invdGroup('Rate plan', [['Plan name', 'Unlimited Premium PL'], ['Plan amount', '$85.99']]),
          invdGroup('Activation receipt', [['Phone', paid ? '(404) 555-0166' : '']]),
          invdGroup('Order', [['Order number', '25-71840392'], ['Customer', 'Maria Gonzalez'], ['Total billed by carrier', '$85.99'], ['Insurance', 'N/A'], ['Autopay', 'Enrolled']]),
        ) }] },
    ];
    case 'genmobile': return [
      { invoiceItemID: 901, skuCode: 'GM30UNL', skuDesc: 'Gen Mobile Unlimited $30', kind: 'activation', carrier: 'GenMobile', quantity: 1, unitPrice: 30, discount: 0, tax: 2.48, financeable: 'pass',
        lines: [{ badges: [], canRefreshPhone: paid, groups: invdGroups(
          invdGroup('Device', [['Serial / IMEI', '352094118823456']]),
          invdGroup('Activation receipt', [['Phone', ''], ['Confirmation ID', paid ? 'GM-55120' : ''], ['Remote transaction ID', paid ? 'RTX-88412' : ''], ['Enrollment ID', 'ENR-4410927']]),
        ) }] },
      INVD_DEVICE(902, { lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '356789104523871']])) }] }),
    ];
    case 'spectrum': return [
      { invoiceItemID: 1001, skuCode: 'SPECUNL', skuDesc: 'Spectrum Mobile Unlimited', kind: 'activation', carrier: 'Spectrum', quantity: 1, unitPrice: 30, discount: 0, tax: 2.48, financeable: 'pass', paymentRequest: true,
        lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '352094118823456']]), invdGroup('Activation receipt', [['Account number', '8350110022345567'], ['Confirmation ID', paid ? 'SPC-201893' : '']])) }] },
      INVD_DEVICE(1002, { lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '356789104523871']])) }] }),
    ];
    case 'tracfone': return [
      { invoiceItemID: 1101, skuCode: 'TF1YR1500', skuDesc: 'Tracfone 1-Year 1500 Minutes', kind: 'activation', carrier: 'TracfoneByVz', quantity: 1, unitPrice: 125, discount: 0, tax: 10.31, financeable: 'pass',
        lines: [{ badges: ['esim'], groups: invdGroups(
          invdGroup('Device', [['ESN', '356789104523871'], ['SIM', 'eSIM'], ['ZIP', '30303']]),
          invdGroup('Rate plan', [['Plan name', '1-Year 1500 Minutes'], ['Plan code', 'TF1YR1500'], ['Plan amount', '$125.00']]),
          invdGroup('Activation receipt', [['Phone', paid ? '(404) 555-0191' : ''], ['Confirmation ID', paid ? 'TF-3390127' : '']]),
        ) }] },
    ];
    default: return [
      INVD_DEVICE(401, { lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Serial / IMEI', '356789104523871']]), invdGroup('Activation receipt', [['Confirmation ID', paid ? 'QP-RTL-88120' : '']])) }] }),
      { invoiceItemID: 402, skuCode: 'ACC-CHG25', skuDesc: 'USB-C Fast Charger 25W', kind: 'accessory', quantity: 2, unitPrice: 24.99, discount: 5, tax: 3.71, financeable: 'eligible',
        lines: [{ badges: [], groups: invdGroups(invdGroup('Device', [['Qty', '2']]), invdGroup('Activation receipt', [['Confirmation ID', paid ? 'QP-RTL-88121' : '']])) }] },
    ];
  }
}

// Line math (§11.1)
const invdLineSubtotal = (it) => +(it.unitPrice * it.quantity - (it.discount || 0)).toFixed(2);
const invdLineTotal = (it) => +(invdLineSubtotal(it) + (it.tax || 0)).toFixed(2);

// Lease scenarios (§38) → the invoice's SmartPay props. `null` data = lease data couldn't be read.
const INVD_LEASE_SCENARIOS = [
  ['none', 'No lease'], ['unavailable', 'Data unavailable'], ['inconsistent', 'Inconsistent figures'], ['noApp', 'No application'],
  ['notStarted', 'Not started'], ['agreementPending', 'Pending signature'], ['awaitingSig', 'Awaiting signature'], ['awaitingFunding', 'Awaiting funding'],
  ['fraud', 'Fraud check'], ['ready', 'Ready to finalize'], ['resign', 'Re-sign required'], ['unoriginated', 'Unoriginated'], ['active', 'Lease active'], ['reversed', 'Lease reversed'],
  ['closedLease', 'Closed invoice with lease (View lease, read-only)'], ['planCredit', 'Lease with plan credit'],
];

function invdLease(scenario, items) {
  if (scenario === 'none') return { smartPay: false, data: null };
  if (scenario === 'unavailable') return { smartPay: true, data: null };
  const devices = items.filter(i => i.kind === 'device' && i.financeable === 'eligible');
  const eligible = items.filter(i => i.financeable === 'eligible');
  const pass = items.filter(i => i.financeable === 'pass');
  // Lease active finances every eligible line; otherwise the device anchors the lease alone.
  const activeLike = scenario === 'active' || scenario === 'closedLease';
  const financed = activeLike ? eligible : devices.slice(0, 1);
  const sent = !['notStarted', 'inconsistent', 'noApp'].includes(scenario);
  const ws = { agreementPending: null, awaitingSig: 'signature', awaitingFunding: 'funding', fraud: 'fraud', ready: 'ready', unoriginated: 'ready', active: 'ready', closedLease: 'ready', planCredit: 'ready', reversed: 'ready', resign: 'signature' }[scenario];
  return {
    smartPay: true,
    data: {
      applicationId: scenario === 'noApp' ? null : 'SPA-2026-118402',
      financedKeys: financed.map(i => String(i.invoiceItemID)),
      lockedKeys: devices.slice(0, 1).map(i => String(i.invoiceItemID)),
      passKeys: pass.map(i => String(i.invoiceItemID)),
      agreementSent: sent,
      requiresResign: scenario === 'resign',
      originated: activeLike,
      reversed: scenario === 'reversed',
      unoriginated: scenario === 'unoriginated',
      vendorLoaded: scenario !== 'agreementPending',
      workflow: ws,
      inconsistent: scenario === 'inconsistent',
      approved: 1200,
      quoted: sent,
    },
  };
}

// Builds the full view model for one tweak combination + local overrides (name, notes, removed items, payments).
function invdBuildInvoice(tw, local) {
  const st = INVD_STATUS[tw.status];
  const paidish = st.id === 4 || st.id === 6;
  let items = invdBuildItems(tw.mix, paidish).filter(i => !local.removed.includes(i.invoiceItemID));
  items = items.concat(local.added || []);
  // "Lease with plan credit" (§38): needs a plan line the lease pays through. Retail mixes have none, so the mock adds one.
  if (tw.lease === 'planCredit' && !items.some(i => i.financeable === 'pass') && !local.removed.includes(450))
    items = items.concat([{ invoiceItemID: 450, skuCode: 'QP-PLAN-40', skuDesc: 'Unlimited plan · 30 days', kind: 'service_plan', quantity: 1, unitPrice: 40, discount: 0, tax: 3.3, financeable: 'pass',
      lines: [{ badges: [], groups: [] }] }]);
  const lease = invdLease(tw.lease, items);
  if (lease.data && local.financedKeys) lease.data.financedKeys = local.financedKeys.filter(k => items.some(i => String(i.invoiceItemID) === k));
  const byKey = (k) => items.find(i => String(i.invoiceItemID) === k);
  let used = 0, covered = 0;
  if (lease.data) {
    used = lease.data.financedKeys.reduce((s, k) => s + (byKey(k) ? invdLineTotal(byKey(k)) : 0), 0);
    const pass = lease.data.passKeys.reduce((s, k) => s + (byKey(k) ? invdLineTotal(byKey(k)) : 0), 0);
    covered = lease.data.reversed ? 0 : +(used + (lease.data.financedKeys.length ? pass : 0)).toFixed(2);
  }
  const carriers = [...new Set(items.map(i => i.carrier).filter(Boolean))];
  return {
    invoiceID: 1042, createDate: '2026-11-18T14:14:00', title: local.title, notes: local.notes,
    invoiceStatusID: st.id, statusKey: tw.status, storeName: 'QPAY Main St', branchCode: '0451', userName: 'J. Rivera',
    modifiedBy: 'J. Rivera', modifiedDate: 'Nov 18, 2026',
    items, carriers, smartPay: lease.smartPay, smartPayData: lease.data,
    smartPayInconsistent: !!lease.data?.inconsistent, smartPayCovered: covered, smartPayUsed: +used.toFixed(2),
    smartPayApproved: lease.data?.approved || 0, smartPayAvailable: lease.data ? +Math.max(lease.data.approved - used, 0).toFixed(2) : 0,
  };
}

// Totals (HLP:164-189). Payments depend on status in the mock.
function invdTotals(inv, smartPayOn, extraPayments) {
  const orderTotal = +inv.items.reduce((s, i) => s + invdLineTotal(i), 0).toFixed(2);
  const tax = +inv.items.reduce((s, i) => s + (i.tax || 0), 0).toFixed(2);
  const financed = smartPayOn ? Math.max(inv.smartPayCovered, 0) : 0;
  const dueToday = +(orderTotal - financed).toFixed(2);
  let payments = [];
  if (inv.statusKey === 'partial') payments = [{ method: 'Cash', amount: +Math.min(50, dueToday).toFixed(2) }];
  if (inv.statusKey === 'paid' || inv.statusKey === 'refunded') payments = extraPayments && extraPayments.length ? extraPayments : [{ method: 'Cash', amount: dueToday }];
  const amountPaid = +payments.reduce((s, p) => s + p.amount, 0).toFixed(2);
  // Shown in two parts (SUM:38-40, REC): the plan draws nothing from the approval.
  const planFinanced = financed > 0 ? +Math.max(financed - inv.smartPayUsed, 0).toFixed(2) : 0;
  const leaseFinanced = +(financed - planFinanced).toFixed(2);
  return { orderTotal, tax, financed, planFinanced, leaseFinanced, dueToday, payments, amountPaid, balanceDue: +(dueToday - amountPaid).toFixed(2) };
}

// Print rule (HLP:58-61)
const invdCanPrint = (inv) => ![1, 5].includes(inv.invoiceStatusID) && !inv.items.some(i => i.carrier === 'AttPostPaid');

// leaseActionBlock (HLP:87-94)
function invdLeaseActionBlock(inv) {
  if (![1, 2, 3].includes(inv.invoiceStatusID)) return 'closed';
  if (inv.smartPayInconsistent) return 'inconsistentData';
  if (!inv.smartPayData?.applicationId) return 'noApplication';
  return null;
}

// Payment blockReason (§16.5) — first match wins.
function invdBlockReason(inv, smartPayOn) {
  const unsupported = inv.items.some(i => i.paymentRequest && !['Att', 'Cricket'].includes(i.carrier));
  if (unsupported) return 'This invoice has lines this app can\u2019t activate yet. Take payment where the invoice was created.';
  const d = smartPayOn ? inv.smartPayData : null;
  if (!d || d.inconsistent) return null;
  if (d.reversed && d.financedKeys.length) return 'This SmartPay lease was reversed, so it finances nothing. The invoice total has to be corrected before payment can be taken.';
  if (d.requiresResign) return 'SmartPay agreement needs re-signing before payment.';
  if (d.unoriginated) return 'This lease was never completed, so nothing is financed. Finish the sale in the cart before collecting.';
  if (d.agreementSent && d.vendorLoaded && d.workflow === 'signature') return 'Waiting for the customer to sign the SmartPay agreement.';
  if (d.agreementSent && d.workflow === 'funding') return 'Waiting for the customer to complete their SmartPay payment.';
  if (d.agreementSent && d.workflow === 'fraud') return 'SmartPay is still running its fraud check.';
  if (!d.agreementSent && d.applicationId) return 'Send the SmartPay agreement before taking payment.';
  return null;
}

// Removal group (order-group.ts): a Cricket line takes its whole order with it.
function invdRemovalGroup(inv, item) {
  if (!item.orderId) return [item];
  return inv.items.filter(i => i.orderId === item.orderId);
}

// Removal block (domain/removal.ts) — returns warning text or null.
function invdRemovalBlock(inv, item, smartPayOn) {
  const d = smartPayOn ? inv.smartPayData : null;
  if (d && item.kind === 'device' && d.financedKeys.includes(String(item.invoiceItemID)) && inv.items.some(i => i.activationLines || i.financeable === 'pass'))
    return 'This device anchors the SmartPay lease. The plan and accessories on it can\u2019t be financed without it, so remove the activation item instead, which removes the whole lease.';
  if (item.linkedTo && inv.items.some(i => i.invoiceItemID === item.linkedTo)) return 'This device cannot be removed because it\u2019s linked to an activation. Please remove the activation first.';
  return null;
}

function invdFmtDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' \u00b7 ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// Add Inventory search source (IAC).
const INVD_INVENTORY = [
  { skuCode: 'ACC-CASE-A15', skuDesc: 'Galaxy A15 Clear Case', cost: 14.99, available: 12, serialized: false, kind: 'accessory' },
  { skuCode: 'ACC-SCRN-A15', skuDesc: 'Galaxy A15 Tempered Glass', cost: 9.99, available: 3, serialized: false, kind: 'accessory' },
  { skuCode: 'ACC-CHG25', skuDesc: 'USB-C Fast Charger 25W', cost: 24.99, available: 0, serialized: false, kind: 'accessory' },
  { skuCode: 'MOTO-G24', skuDesc: 'Moto G 2024', cost: 149.99, available: 4, serialized: true, serial: '351122334455667', kind: 'device' },
  { skuCode: 'ACC-CBL-C2C', skuDesc: 'USB-C to USB-C Cable 6ft', cost: 12.99, available: 25, serialized: false, kind: 'accessory' },
];

Object.assign(window, {
  invdFmt, INVD_STATUS, INVD_CARRIER_LABEL, INVD_CATEGORY, INVD_BADGE, INVD_LEASE_SCENARIOS, INVD_INVENTORY,
  invdBuildInvoice, invdTotals, invdCanPrint, invdLeaseActionBlock, invdBlockReason, invdRemovalGroup, invdRemovalBlock,
  invdLineSubtotal, invdLineTotal, invdFmtDateTime, invdBuildItems,
});
