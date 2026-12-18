// SPIFD Inventory — demo dataset shaped to the documented API payloads.
// Keys mirror the spec's Data Model mapping (skuCode/skuDesc/serialNumber/
// availableQuantity/cost/createDate/inventoryID, carrierSKUTypeID 1|2|3).

const SPIFD_CATEGORIES = [
  { id: 'HANDSET',   label: 'Handset' },
  { id: 'SIM',       label: 'SIM / eSIM' },
  { id: 'ACCESSORY', label: 'Accessory' },
  { id: 'VOUCHER',   label: 'PIN / Voucher' },
  { id: 'SERVICE',   label: 'Service' },
];

// CarrierSKUType: 1 = Serialized, 2 = Non-Serialized, 3 = Service
const SPIFD_SKU_TYPES = { 1: 'Serialized', 2: 'Non-serialized', 3: 'Service' };

// Status IDs are fixed by the service: Active(3) / Inactive(2)
const SPIFD_STATUSES = [{ id: 3, label: 'Active' }, { id: 2, label: 'Inactive' }];

// 15 hardcoded retirement reasons (business rule — preserved verbatim in count)
const SPIFD_RETIRE_REASONS = [
  { id: 1,  label: 'IMEI Retirement File' },
  { id: 2,  label: 'Retired by Payment Center' },
  { id: 3,  label: 'Adjusted out by Dealer - Stolen' },
  { id: 4,  label: 'Adjusted out by Dealer - Lost' },
  { id: 5,  label: 'Adjusted out by Dealer - Damaged' },
  { id: 6,  label: 'Adjusted out by Dealer - DOA' },
  { id: 8,  label: 'Retired by MetroPCS Gateway API' },
  { id: 9,  label: 'Adjusted out by Dealer - DEMO conversion' },
  { id: 10, label: 'Adjusted Out - DEMO' },
  { id: 11, label: 'Adjusted OUT - RMA' },
  { id: 12, label: 'Retired by Marketplace Tools' },
  { id: 13, label: 'Retired by RMA process' },
  { id: 14, label: 'Adjusted Out by Inventory Processor' },
  { id: 15, label: 'Retired by Unsolicited Returns Process' },
  { id: 7,  label: 'Other' },
];

// GET SkuProperties/values — property masters + their allowed values
const SPIFD_PROPERTY_GROUPS = [
  { carrierSKUPropertyMasterID: 2, carrierSKUPropertyMasterDesc: 'Color', isDealerSpecific: false,
    values: [{ carrierSKUPropertyValueID: 21, propertyValue: 'Black' }, { carrierSKUPropertyValueID: 22, propertyValue: 'Blue' }, { carrierSKUPropertyValueID: 23, propertyValue: 'Silver' }, { carrierSKUPropertyValueID: 24, propertyValue: 'Red' }] },
  { carrierSKUPropertyMasterID: 1, carrierSKUPropertyMasterDesc: 'Carrier', isDealerSpecific: false,
    values: [{ carrierSKUPropertyValueID: 11, propertyValue: 'Cricket' }, { carrierSKUPropertyValueID: 12, propertyValue: 'AT&T' }, { carrierSKUPropertyValueID: 13, propertyValue: 'Unlocked' }] },
];

// GET inventories/skus — SKU catalog
const SPIFD_SKUS = [
  { carrierSKUID: 101, skuCode: 'CRK-MOTOG-64-BLK', skuDesc: 'Motorola Moto G Play 64GB — Black', cost: 79.99,  minPrice: 99.00,  upc: '723755123401', category: 'HANDSET',   statusID: 3, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 11, 2: 21, 3: 31, 4: 41 } },
  { carrierSKUID: 102, skuCode: 'CRK-SAMA15-128',   skuDesc: 'Samsung Galaxy A15 5G 128GB',       cost: 149.99, minPrice: 179.00, upc: '887276554120', category: 'HANDSET',   statusID: 3, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 11, 2: 22, 3: 32, 4: 41 } },
  { carrierSKUID: 103, skuCode: 'ATT-IPHSE3-64',    skuDesc: 'Apple iPhone SE (3rd gen) 64GB',    cost: 279.00, minPrice: 329.00, upc: '194253000112', category: 'HANDSET',   statusID: 3, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 12, 2: 21, 3: 31, 4: 41 } },
  { carrierSKUID: 104, skuCode: 'CRK-SIM-STD',      skuDesc: 'Cricket Standard SIM Kit',          cost: 3.50,   minPrice: 9.99,   upc: '812345000019', category: 'SIM',       statusID: 3, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 11 } },
  { carrierSKUID: 105, skuCode: 'ATT-SIM-TRIO',     skuDesc: 'AT&T Trio SIM Kit',                 cost: 2.75,   minPrice: 9.99,   upc: '812345000026', category: 'SIM',       statusID: 3, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 12 } },
  { carrierSKUID: 106, skuCode: 'ACC-CHG-20W',      skuDesc: '20W USB-C Wall Charger',            cost: 8.25,   minPrice: 19.99,  upc: '190199000334', category: 'ACCESSORY', statusID: 3, carrierSKUTypeID: 2, discountFlag: true,  nonRevenueFlag: false, assignments: { 2: 21 } },
  { carrierSKUID: 107, skuCode: 'ACC-CASE-A15',     skuDesc: 'Galaxy A15 Protective Case',        cost: 4.10,   minPrice: 14.99,  upc: '190199000341', category: 'ACCESSORY', statusID: 3, carrierSKUTypeID: 2, discountFlag: true,  nonRevenueFlag: false, assignments: { 2: 22 } },
  { carrierSKUID: 108, skuCode: 'VCH-RTR-25',       skuDesc: '$25 Refill Voucher',                cost: 25.00,  minPrice: 25.00,  upc: '', category: 'VOUCHER',   statusID: 3, carrierSKUTypeID: 2, discountFlag: false, nonRevenueFlag: false, assignments: {} },
  { carrierSKUID: 109, skuCode: 'SVC-ACT-FEE',      skuDesc: 'Activation Service Fee',            cost: 15.00,  minPrice: 15.00,  upc: '', category: 'SERVICE',   statusID: 3, carrierSKUTypeID: 3, discountFlag: false, nonRevenueFlag: true,  assignments: {} },
  { carrierSKUID: 110, skuCode: 'ACC-SCRN-UNI',     skuDesc: 'Universal Screen Protector',        cost: 2.40,   minPrice: 9.99,   upc: '190199000358', category: 'ACCESSORY', statusID: 2, carrierSKUTypeID: 2, discountFlag: false, nonRevenueFlag: false, assignments: {} },
  { carrierSKUID: 111, skuCode: 'CRK-SIM-ESIM',     skuDesc: 'Cricket eSIM Activation Kit',       cost: 1.00,   minPrice: 9.99,   upc: '', category: 'SIM',       statusID: 2, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 11 } },
  { carrierSKUID: 112, skuCode: 'CRK-PIXEL8A-128',  skuDesc: 'Google Pixel 8a 128GB',              cost: 349.00, minPrice: 399.00, upc: '840244701234', category: 'HANDSET',   statusID: 3, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 11, 2: 21, 3: 32, 4: 41 } },
  { carrierSKUID: 113, skuCode: 'UNL-MOTOE14-64',   skuDesc: 'Motorola Moto E14 64GB — Refurbished', cost: 54.50,  minPrice: 79.00,  upc: '', category: 'HANDSET',   statusID: 3, carrierSKUTypeID: 1, discountFlag: true,  nonRevenueFlag: false, assignments: { 1: 13, 2: 23, 3: 31, 4: 42, 5: 52 } },
  { carrierSKUID: 114, skuCode: 'ATT-SIM-ESIM',     skuDesc: 'AT&T eSIM Activation Kit',            cost: 1.25,   minPrice: 9.99,   upc: '', category: 'SIM',       statusID: 3, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 12 } },
  { carrierSKUID: 115, skuCode: 'ACC-EARBUD-BT',    skuDesc: 'Bluetooth Earbuds — Black',           cost: 11.90,  minPrice: 29.99,  upc: '190199000365', category: 'ACCESSORY', statusID: 3, carrierSKUTypeID: 2, discountFlag: true,  nonRevenueFlag: false, assignments: { 2: 21, 5: 51 } },
  { carrierSKUID: 116, skuCode: 'ACC-PWRBNK-10K',   skuDesc: '10,000 mAh Power Bank',               cost: 14.75,  minPrice: 34.99,  upc: '190199000372', category: 'ACCESSORY', statusID: 3, carrierSKUTypeID: 2, discountFlag: false, nonRevenueFlag: false, assignments: { 2: 23 } },
  { carrierSKUID: 117, skuCode: 'VCH-RTR-50',       skuDesc: '$50 Refill Voucher',                  cost: 50.00,  minPrice: 50.00,  upc: '', category: 'VOUCHER',   statusID: 3, carrierSKUTypeID: 2, discountFlag: false, nonRevenueFlag: false, assignments: {} },
  { carrierSKUID: 118, skuCode: 'SVC-SIM-SWAP',     skuDesc: 'SIM Swap Service',                    cost: 5.00,   minPrice: 5.00,   upc: '', category: 'SERVICE',   statusID: 3, carrierSKUTypeID: 3, discountFlag: false, nonRevenueFlag: true,  assignments: {} },
  { carrierSKUID: 119, skuCode: 'CRK-MOTOG-64-BLU', skuDesc: 'Motorola Moto G Play 64GB — Blue',    cost: 79.99,  minPrice: 99.00,  upc: '723755123402', category: 'HANDSET',   statusID: 2, carrierSKUTypeID: 1, discountFlag: false, nonRevenueFlag: false, assignments: { 1: 11, 2: 22, 3: 31, 4: 41 } },
  { carrierSKUID: 120, skuCode: 'ACC-CAR-MNT',      skuDesc: 'Vent Car Mount',                      cost: 3.20,   minPrice: 12.99,  upc: '190199000389', category: 'ACCESSORY', statusID: 2, carrierSKUTypeID: 2, discountFlag: false, nonRevenueFlag: false, assignments: {} },
];

// Deterministic pseudo-random so serials are stable across reloads.
function spifdRand(seedRef) { seedRef.s = (seedRef.s * 1103515245 + 12345) & 0x7fffffff; return seedRef.s / 0x7fffffff; }
function spifdDigits(seedRef, prefix, len) { let s = prefix; while (s.length < len) s += Math.floor(spifdRand(seedRef) * 10); return s; }

// GET inventories — on-hand rows for this branch
const SPIFD_INVENTORY = (() => {
  const seed = { s: 20260825 };
  const rows = [];
  let id = 5000;
  const plan = [
    { code: 'CRK-MOTOG-64-BLK', n: 5, date: '2026-08-19' },
    { code: 'CRK-SAMA15-128',   n: 4, date: '2026-08-20' },
    { code: 'ATT-IPHSE3-64',    n: 3, date: '2026-08-12' },
    { code: 'CRK-SIM-STD',      n: 6, date: '2026-08-21' },
    { code: 'ATT-SIM-TRIO',     n: 4, date: '2026-08-14' },
    { code: 'CRK-PIXEL8A-128',  n: 1, date: '2026-08-24' },  // single unit on hand
    { code: 'UNL-MOTOE14-64',   n: 2, date: '2026-07-30' },  // refurb / dealer-graded
    { code: 'ATT-SIM-ESIM',     n: 8, date: '2026-08-23' },
  ];
  plan.forEach(p => {
    const sku = SPIFD_SKUS.find(s => s.skuCode === p.code);
    const isSim = sku.category === 'SIM';
    for (let i = 0; i < p.n; i++) {
      rows.push({
        inventoryID: id++, skuCode: sku.skuCode, skuDesc: sku.skuDesc,
        serialNumber: isSim ? spifdDigits(seed, '8901410', 19) : spifdDigits(seed, '35', 15),
        availableQuantity: 1, cost: sku.cost, createDate: p.date + 'T09:' + String(10 + i * 3).padStart(2, '0') + ':00Z',
      });
    }
  });
  [
    { code: 'ACC-CHG-20W',  qty: 24, date: '2026-08-18' },
    { code: 'ACC-CASE-A15', qty: 12, date: '2026-08-18' },
    { code: 'VCH-RTR-25',   qty: 40, date: '2026-08-22' },
    { code: 'ACC-EARBUD-BT', qty: 5,  date: '2026-08-15' },  // low stock
    { code: 'ACC-PWRBNK-10K', qty: 1, date: '2026-08-16' },  // qty 1 — no stepper
    { code: 'VCH-RTR-50',   qty: 18, date: '2026-08-22' },
  ].forEach(p => {
    const sku = SPIFD_SKUS.find(s => s.skuCode === p.code);
    rows.push({ inventoryID: id++, skuCode: sku.skuCode, skuDesc: sku.skuDesc, serialNumber: null, availableQuantity: p.qty, cost: sku.cost, createDate: p.date + 'T11:05:00Z' });
  });
  return rows;
})();

// Sample batch file used by the uploader's "load sample" affordance.
const SPIFD_SAMPLE_CSV = [
  'SKU Code,Serial or Quantity',
  'CRK-MOTOG-64-BLK,351234509876541',
  'CRK-MOTOG-64-BLK,351234509876542',
  'CRK-SIM-STD,8901410123456789012',
  'ACC-CHG-20W,6',
  'VCH-RTR-25,10',
  'CRK-SAMA15-128,12',
  'ACC-CASE-A15,ABC',
  'SVC-ACT-FEE,1',
  'NOT-A-REAL-SKU,4',
  'CRK-MOTOG-64-BLK,351234509876541',
  'ACC-PWRBNK-10K,0',
  'ACC-CHG-20W,',
  'SVC-SIM-SWAP,2',
].join('\n');

Object.assign(window, {
  SPIFD_CATEGORIES, SPIFD_SKU_TYPES, SPIFD_STATUSES, SPIFD_RETIRE_REASONS,
  SPIFD_PROPERTY_GROUPS, SPIFD_SKUS, SPIFD_INVENTORY, SPIFD_SAMPLE_CSV,
});
