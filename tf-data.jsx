// Tracfone (TracFone by Verizon) — New Line Activation: copy, mocks, option sets, test IMEIs.
// Copied from the reference design (tf-data.jsx) and brought to the legacy spec TRACFONE-NEW-ACTIVATION-FINAL-SPEC.md.

const TF_T = {
  title: 'New Activation', sub: 'Activate a SIM or eSIM',
  fromInventory: 'From inventory', cost: 'Cost',
  byopZip: 'ZIP code · required for BYOP check', checkElig: 'Check Eligibility',
  esimOk: 'Device verified on Verizon network. eSIM — no physical SIM required.',
  psimOk: 'Device verified on Verizon network. Physical SIM required — please enter the SIM number below.',
  checkHint: "We'll check if the device is branded or needs BYOP registration.",
  sim: 'SIM', esn: 'ESN', zip: 'Zip', zipCode: 'Zip Code', lang: 'Language Preference',
  newNumber: 'New Number', portIn: 'Port-In Number',
  phone: 'Phone Number', carrier: 'Please choose carrier', otherCarrier: 'Other Carrier', account: 'Account Number', transferPin: 'Number Transfer PIN',
  first: 'First Name', last: 'Last Name', address: 'Address', city: 'City', state: 'State', street: 'Street',
  email: 'Email Address', pin: 'PIN', pinConfirm: 'Confirm PIN',
  planTitle: 'Plan Selection', planSub: 'Select a plan that fits your needs.',
  noProducts: 'No products available', loadingPlans: 'Loading plans...',
  portBanner: 'Port-in requests can take up to 48 hours to complete',
  pinBanner: 'The PIN will be used to authenticate the customer, it cannot be: four successive ascending or descending numbers, the same four numbers.',
  consent: 'I have read the following information to the customer.', byod: 'Bring Your Own Device',
  // validation
  fieldReq: 'Field required', zip5: 'Zip Code must be 5 digits long', zipReq: 'Zip Code is required',
  simReq: 'SIM is required', sim12: 'SIM must be at least 12 digits',
  phoneReq: 'Wireless Number is required', phoneBad: 'Wireless Number must be valid', carrierReq: 'Carrier is Required',
  accountReq: 'The Account Number is required', transferReq: 'Number Transfer PIN Required',
  firstReq: 'First Name is Required', lastReq: 'Last Name is Required', addressReq: 'Address is Required', cityReq: 'City is required', stateReq: 'State is required',
  emailBad: 'Email is invalid', pinReq: 'PIN is required', pinLen: 'PIN must be 4 digits long', pinNum: 'PIN must contain only numbers',
  pinSeq: 'PIN cannot be four successive ascending or descending numbers', pinSame: 'PIN cannot be the same four numbers',
  pinConfReq: 'Pin Confirm is required', pinMatch: 'Pin and Pin Confirm must be the same',
  // messages (spec §12)
  devErr: 'Error fetching device type. Please try again.',
  notNew: (s) => `Device status is ${s}. Only new devices can be activated.`,
  notSmart: 'This device does not qualify for wireless activation.',
  brand: 'Looks like this device is registered under a different Verizon Value brand. Please contact Dealer Support at 1-888-424-6344 (Reference/PIN #: 56827) to have it rebranded before activation.',
  eligErr: 'Error checking BYOD eligibility.', notEligible: 'Device is not eligible for BYOD.',
  regErr: 'BYOD registration failed.',
  covErr: 'Error checking coverage.', covNo: 'Device is not qualified for coverage at this ZIP code.',
  plansToast: (m) => `Fetching Brand Products. Error: ${m}`, plansInline: (m) => `Failed to load plans: ${m}`,
  estErr: 'Failed to fetch price estimate. Please try again.',
  noBan: 'Account creation failed: no billing account number returned.', acctFail: 'Account Creation Failed',
  noExt: 'Order validation failed: no external ID returned.', valFail: 'Order validation failed.',
  cartErr: 'An unexpected error occurred.',
  // loaders
  validating: 'Validating', registering: 'Registering device...', estimating: 'Fetching price estimate...', creating: 'Creating Account...',
};

// v1/product/qualification — sample answer (reference design).
const TF_PRODUCTS = [
  { id: 14153, name: 'Tracfone (Activation) $30 10GB Plan /30 days', productCode: '205172', carrierProductCode: 'TFRTR2SPHU0030', planLenght: '30 Days', hotspot: 'Compatible', amount: 30.0, min: 0, max: 360, data: '10GB', talk: 'Unlimited', text: 'Unlimited',
    abbreviatedDescription: ['Tracfone $30 Unlimited Talk and Text, 10GB of Data / 30 Days'],
    fullDescription: ['10 GB of plan data', '$5 for 2 months with auto refill discount', 'Mexico & Canada usage included', 'Spam filter included'], disclaimer: '', deviceCategory: 'HANDSET' },
  { id: 14154, name: 'Tracfone (Activation) $40 20GB Plan /30 days', productCode: '205173', carrierProductCode: 'TFRTR1SPHU0040', planLenght: '30 Days', hotspot: 'Compatible', amount: 40.0, min: 0, max: 480, data: '20GB', talk: 'Unlimited', text: 'Unlimited',
    abbreviatedDescription: ['Tracfone $40 Unlimited Talk and Text, 20GB of Data / 30 Days'],
    fullDescription: ['20 GB of plan data', '$5 auto refill discount / $20 2nd line discount', 'Mexico & Canada usage included', 'Spam filter, ID Notify by Experian'], disclaimer: '', deviceCategory: 'HANDSET' },
];

// Port-in carriers (legacy list, A–Z; OTHER is added last on screen).
const TF_PORT_CARRIERS = ['ASSURANCE WIRELESS', 'AT&T', 'BELLSOUTH', 'BOOST MOBILE', 'CHITCHAT MOBILE', 'CLARO', 'COX COMMUNICATIONS', 'FRONTIER', 'GOOGLE VOICE', 'JOLT MOBILE', 'LEAP WIRELESS', 'LYCA MOBILE', 'MAGIC JACK', 'PAGE PLUS', 'QWEST', 'RED POCKET', 'SPRINT', 'TDS METROCOM', 'TELCEL AMERICA', 'ULTRA MOBILE', 'US CELLULAR', 'VERIZON', 'VONAGE', 'WINDSTREAM'].sort();

const TF_STATES = [['Alabama','AL'],['Alaska','AK'],['Arizona','AZ'],['Arkansas','AR'],['Armed Forces','AE'],['Armed Forces Americas','AA'],['Armed Forces Pacific','AP'],['California','CA'],['Colorado','CO'],['Connecticut','CT'],['Delaware','DE'],['District Of Columbia','DC'],['Florida','FL'],['Georgia','GA'],['Guam','GU'],['Hawaii','HI'],['Idaho','ID'],['Illinois','IL'],['Indiana','IN'],['Iowa','IA'],['Kansas','KS'],['Kentucky','KY'],['Louisiana','LA'],['Maine','ME'],['Maryland','MD'],['Massachusetts','MA'],['Michigan','MI'],['Minnesota','MN'],['Mississippi','MS'],['Missouri','MO'],['Montana','MT'],['Nebraska','NE'],['Nevada','NV'],['New Hampshire','NH'],['New Jersey','NJ'],['New Mexico','NM'],['New York','NY'],['North Carolina','NC'],['North Dakota','ND'],['Ohio','OH'],['Oklahoma','OK'],['Oregon','OR'],['Pennsylvania','PA'],['Puerto Rico','PR'],['Rhode Island','RI'],['South Carolina','SC'],['South Dakota','SD'],['Tennessee','TN'],['Texas','TX'],['Utah','UT'],['Vermont','VT'],['Virgin Islands','VI'],['Virginia','VA'],['Washington','WA'],['West Virginia','WV'],['Wisconsin','WI'],['Wyoming','WY']];

// Mock values. Device check sim starting with "e" = eSIM.
const TF_MOCK = { imei: '356938035643809', zip: '33135', sim: '89148000005678901234', esim: 'E89148000009876543210', email: 'maria.lopez@example.com', pin: '2580', portPhone: '3055550198' };

// Tweaks — every option is also reachable by a test IMEI (TF_TEST), so the flow can be checked without the Tweaks panel.
const TF_TW_DEFAULTS = { device: 'branded', simType: 'psim', portFlag: true, elig: 'ok', reg: 'ok', coverage: 'ok', plans: 'ok', estimate: 'tax', account: 'ok', validation: 'ok', cart: 'ok' };
// Test IMEIs / ESNs: the last 4 digits pick the scenario; any other 14–18 digit number = branded phone, normal flow.
const TF_TEST = [
  ['1001', 'Device', 'Branded eSIM phone', { simType: 'esim' }],
  ['1002', 'Device', 'Phone not New (already active)', { device: 'notNew' }],
  ['1003', 'Device', 'Not a smartphone', { device: 'notSmart' }],
  ['2001', 'BYOP', 'BYOP · physical SIM', { device: 'byop' }],
  ['2002', 'BYOP', 'BYOP · eSIM', { device: 'byop', simType: 'esim' }],
  ['2003', 'BYOP', 'BYOP · not eligible', { device: 'byop', elig: 'no' }],
  ['3001', 'Setup', 'No coverage at ZIP', { coverage: 'no' }],
  ['4001', 'Plan', 'No plans', { plans: 'empty' }],
  ['4003', 'Plan', 'Price with fee rows', { estimate: 'fees' }],
  ['4005', 'Plan', 'Price check fails', { estimate: 'fail' }],
  ['5002', 'Account', 'Create customer fails', { account: 'fail' }],
  ['5004', 'Review', 'Final check fails', { validation: 'fail' }],
];
// Scenario presets — numbered as the spec's scenario table (§11), the same way the reference names its presets (QP1, QP2…).
// [id, label, tweaks, entry] · entry: 'stock' = picks a phone from inventory · 'typed' = types the mock IMEI on the ESN tab.
const TF_SCENARIOS = [
  ['S1', 'S1 · Stock phone, branded, physical SIM', {}, 'stock'],
  ['S2', 'S2 · Stock phone, branded, eSIM', { simType: 'esim' }, 'stock'],
  ['S3', 'S3 · Typed IMEI, branded', {}, 'typed'],
  ['S4', 'S4 · Branded + Port-In', { port: true }, 'typed'],
  ['S5', 'S5 · Typed IMEI, BYOP, physical SIM', { device: 'byop' }, 'typed'],
  ['S6', 'S6 · Typed IMEI, BYOP, eSIM', { device: 'byop', simType: 'esim' }, 'typed'],
  ['S7', 'S7 · Stock phone found as BYOP', { device: 'byop' }, 'stock'],
  ['S8', 'S8 · Phone already active / past due', { device: 'notNew' }, 'typed'],
  ['S9', 'S9 · Not a smartphone', { device: 'notSmart' }, 'typed'],
  ['S10', 'S10 · Phone of another Verizon Value brand', { device: 'brand' }, 'typed'],
  ['S11', 'S11 · BYOP not eligible after 1 min', { device: 'byop', elig: 'no' }, 'typed'],
  ['S12', 'S12 · No coverage at ZIP', { coverage: 'no' }, 'typed'],
  ['S13', 'S13 · Port-In flag OFF', { portFlag: false }, 'typed'],
  ['S14', 'S14 · No plans for the phone', { plans: 'empty' }, 'typed'],
  ['S15', 'S15 · Customer / validation fails', { account: 'fail' }, 'typed'],
  ['S16', 'S16 · Device check API error', { device: 'error' }, 'typed'],
  ['S17', 'S17 · BYOP eligibility / registration error', { device: 'byop', elig: 'error' }, 'typed'],
  ['S18', 'S18 · Price estimate fails', { estimate: 'fail' }, 'typed'],
  ['S19', 'S19 · Back from Plan (plan + estimate cleared)', {}, 'typed'],
  ['S20', 'S20 · Back from Review (validation cleared)', {}, 'typed'],
  ['S21', 'S21 · Cancel on any step', {}, 'typed'],
  ['S22', 'S22 · Add to cart fails', { cart: 'fail' }, 'typed'],
];
const tfByNumber = (v) => { const r = TF_TEST.find(x => String(v || '').endsWith(x[0])); return r ? r[3] : {}; };

const tfMoney = (v) => (v < 0 ? '-$' : '$') + Math.abs(Number(v || 0)).toFixed(2);
const tfFmtPhone = (s) => { const d = String(s || '').replace(/\D/g, '').slice(0, 10); if (d.length <= 3) return d; if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`; return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };
const tfPeriod = (p) => /[a-z]/i.test(p.planLenght || '') ? '/ ' + p.planLenght : `/ ${p.planLenght} days`;
// Adapts a qualification product into the shared PlanCardDetailed / PlanDetailsDrawer props (same cards as every carrier).
const tfPlanShape = (p) => p && ({
  id: p.id, _raw: p, name: p.name, price: p.amount, period: tfPeriod(p), code: p.productCode,
  tag: parseInt(p.planLenght, 10) > 30 ? 'Annual' : '', popular: !!(p.isMostPopular || (p.tags || []).includes('popular')), bestValue: false,
  data: p.data, talk: p.talk, text: p.text, days: parseInt(p.planLenght, 10) || 30,
  perks: [].concat(p.fullDescription || []).length ? [].concat(p.fullDescription) : [].concat(p.abbreviatedDescription || []),
});

// Tracfone layout grids — same column counts as the other carriers at full width (sections / review 2, plan + line cards 3),
// fewer as the screen narrows. auto-fill keeps empty tracks, so a single card never stretches to the full width.
// Never more than 2 / 3 columns (a wide screen gets wider cards, not an extra empty column, like the reference design).
const TF_GRID2 = { gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, max(300px, calc((100% - 1.25rem) / 2))), 1fr))' };
const TF_GRID3 = { gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, max(200px, calc((100% - 1.5rem) / 3))), 1fr))' };
Object.assign(window, { TF_GRID2, TF_GRID3, TF_SCENARIOS, TF_T, TF_PRODUCTS, TF_PORT_CARRIERS, TF_STATES, TF_MOCK, TF_TW_DEFAULTS, TF_TEST, tfByNumber, tfMoney, tfFmtPhone, tfPeriod, tfPlanShape });

// Add a Device (account mode of Activation / Broadband): the looked-up account on top of the flow.
function TFAcctBar({ account }) {
  return (
    <div className="mb-5 rounded-xl border px-5 py-3.5 flex flex-wrap items-center gap-x-8 gap-y-2" role="group" aria-label="Account" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      {[['Account ID', account.ban, true], ['Phone Number', account.phone ? smFmtPhone(account.phone) : '—', true], ...(account.holder ? [['Account Holder', account.holder]] : [])].map(([l, v, m]) => (
        <div key={l} className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{l}</div><div className={'text-[13px] font-semibold text-text-1 ' + (m ? 'font-mono tabular-nums' : '')}>{v}</div></div>
      ))}
    </div>
  );
}
window.TFAcctBar = TFAcctBar;
