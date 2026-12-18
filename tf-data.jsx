// Tracfone — New Line Activation: copy, mocks, closed option sets (spec: tracfone-cd-feature-activation-ds-spec.md).

const TF_T = {
  title: 'New Activation', sub: 'Activate a SIM or eSIM',
  imeiLabel: 'Device IMEI / ESN', imeiPh: 'Type to search...', imeiHint: '15–18 digits', checkHint: "We'll check if the device is branded or needs BYOP registration.",
  fromInventory: 'From inventory', purchaseName: 'Purchase Name', serial: 'Serial Number / IMEI', cost: 'Cost',
  byopZip: 'ZIP code · required for BYOP check', checkElig: 'Check Eligibility', verified: 'Device verified on Verizon network.',
  esimLine: ' eSIM — no physical SIM required.', psimLine: ' Physical SIM required — please enter the SIM number below.',
  sim: 'SIM', esn: 'ESN', zip: 'Zip', zipCode: 'Zip Code', lang: 'Language Preference',
  newNumber: 'New Number', portIn: 'Port-In Number',
  phone: 'Phone Number', carrier: 'Please choose carrier', otherCarrier: 'Other Carrier', account: 'Account Number', transferPin: 'Number Transfer PIN',
  first: 'First Name', last: 'Last Name', address: 'Address', city: 'City', state: 'State', street: 'Street',
  email: 'Email Address', pin: 'PIN', pinConfirm: 'Confirm PIN', optional: 'Information Below Optional',
  planTitle: 'Select Tracfone Plan', planSub: 'Tap any plan to select, or the arrow for full details.',
  noProducts: 'No products available', portBanner: 'Port-in requests can take up to 48 hours to complete',
  consent: 'I have read the following information to the customer.', total: 'Total Payment', byod: 'Bring Your Own Device',
  // validation
  fieldReq: 'Field required', zip5: 'Zip Code must be 5 digits long', zipReq: 'Zip Code is required',
  simReq: 'SIM is required', sim12: 'SIM must be at least 12 digits',
  phoneReq: 'Wireless Number is required', phoneBad: 'Wireless Number must be valid', carrierReq: 'Carrier is Required',
  accountReq: 'The Account Number is required', transferReq: 'Number Transfer PIN Required',
  firstReq: 'First Name is Required', lastReq: 'Last Name is Required', addressReq: 'Address is Required', cityReq: 'City is required', stateReq: 'State is required',
  emailBad: 'Email is invalid', pinReq: 'PIN is required', pinLen: 'PIN must be 4 digits long', pinNum: 'PIN must contain only numbers',
  pinSeq: 'PIN cannot be four successive ascending or descending numbers', pinSame: 'PIN cannot be the same four numbers',
  pinConfReq: 'Pin Confirm is required', pinMatch: 'Pin and Pin Confirm must be the same',
  // errors
  er1: (s) => `Device status is ${s}. Only new devices can be activated.`,
  er2: 'This device does not qualify for wireless activation.',
  br14: 'Looks like this device is registered under a different Verizon Value brand. Please contact Dealer Support at 1-888-424-6344 (Reference/PIN #: 56827) to have it rebranded before activation.',
  er4: 'Device is not eligible for BYOD.', er7: 'Device is not qualified for coverage at this ZIP code.',
  er9: 'Error fetching products. Error: ', er9inline: (m) => `Failed to load plans: ${m}`,
  er10: 'Failed to fetch price estimate. Please try again.',
  er11: 'Account creation failed: no billing account number returned.', er12: 'Order validation failed: no external ID returned.',
  er13: 'An unexpected error occurred.',
  // loaders
  validating: 'Validating', registering: 'Registering device...', estimating: 'Fetching price estimate...', creating: 'Creating Account...',
};

// E7 v1/product/qualification — verbatim sample.
const TF_PRODUCTS = [
  { id: 14153, name: 'Tracfone (Activation) $30 10GB Plan /30 days', productCode: '205172', carrierProductCode: 'TFRTR2SPHU0030', planLenght: '30 Days', hotspot: 'Compatible', amount: 30.0, min: 0, max: 360, data: '10GB', talk: 'Unlimited', text: 'Unlimited',
    abbreviatedDescription: ['Tracfone $30 Unlimited Talk and Text, 10GB of Data / 30 Days'],
    fullDescription: ['10 GB of plan data', '$5 for 2 months with auto refill discount', 'Mexico & Canada usage included', 'Spam filter included'], disclaimer: '', deviceCategory: 'HANDSET' },
  { id: 14154, name: 'Tracfone (Activation) $40 20GB Plan /30 days', productCode: '205173', carrierProductCode: 'TFRTR1SPHU0040', planLenght: '30 Days', hotspot: 'Compatible', amount: 40.0, min: 0, max: 480, data: '20GB', talk: 'Unlimited', text: 'Unlimited',
    abbreviatedDescription: ['Tracfone $40 Unlimited Talk and Text, 20GB of Data / 30 Days'],
    fullDescription: ['20 GB of plan data', '$5 auto refill discount / $20 2nd line discount', 'Mexico & Canada usage included', 'Spam filter, ID Notify by Experian'], disclaimer: '', deviceCategory: 'HANDSET' },
];

const TF_PORT_CARRIERS = ['ASSURANCE WIRELESS', 'AT&T', 'BELLSOUTH', 'BOOST MOBILE', 'CHITCHAT MOBILE', 'CLARO', 'COX COMMUNICATIONS', 'FRONTIER', 'GOOGLE VOICE', 'JOLT MOBILE', 'LEAP WIRELESS', 'LYCA MOBILE', 'MAGIC JACK', 'PAGE PLUS', 'QWEST', 'RED POCKET', 'SPRINT', 'TDS METROCOM', 'TELCEL AMERICA', 'ULTRA MOBILE', 'US CELLULAR', 'VERIZON', 'VONAGE', 'WINDSTREAM'].sort();

const TF_STATES = [['Alabama','AL'],['Alaska','AK'],['Arizona','AZ'],['Arkansas','AR'],['Armed Forces','AE'],['Armed Forces Americas','AA'],['Armed Forces Pacific','AP'],['California','CA'],['Colorado','CO'],['Connecticut','CT'],['Delaware','DE'],['District Of Columbia','DC'],['Florida','FL'],['Georgia','GA'],['Guam','GU'],['Hawaii','HI'],['Idaho','ID'],['Illinois','IL'],['Indiana','IN'],['Iowa','IA'],['Kansas','KS'],['Kentucky','KY'],['Louisiana','LA'],['Maine','ME'],['Maryland','MD'],['Massachusetts','MA'],['Michigan','MI'],['Minnesota','MN'],['Mississippi','MS'],['Missouri','MO'],['Montana','MT'],['Nebraska','NE'],['Nevada','NV'],['New Hampshire','NH'],['New Jersey','NJ'],['New Mexico','NM'],['New York','NY'],['North Carolina','NC'],['North Dakota','ND'],['Ohio','OH'],['Oklahoma','OK'],['Oregon','OR'],['Pennsylvania','PA'],['Puerto Rico','PR'],['Rhode Island','RI'],['South Carolina','SC'],['South Dakota','SD'],['Tennessee','TN'],['Texas','TX'],['Utah','UT'],['Vermont','VT'],['Virgin Islands','VI'],['Virginia','VA'],['Washington','WA'],['West Virginia','WV'],['Wisconsin','WI'],['Wyoming','WY']];

const TF_MOCK = {
  imeiBranded: '356938035643809', imeiByop: '353260112233445', esn: '270113180000123456', zip: '33135', sim: '89148000005678901234', simEsim: 'E89148000009876543210',
  email: 'maria.lopez@example.com', pin: '2580', portPhone: '3055550198',
};

const TF_FAILURES = [
  ['none', 'None'], ['notNew', 'Device not New'], ['notSmart', 'Not smartphone'], ['invalidBrand', 'Invalid brand'], ['byodNotEligible', 'BYOD not eligible'],
  ['coverage', 'Coverage not qualified'], ['plansEmpty', 'Plans empty'], ['plansError', 'Plans error'], ['estimateFail', 'Estimate fail'],
  ['accountFail', 'Account create fail'], ['validationFail', 'Validation fail'], ['cartFail', 'Add to cart fail'],
];

const TF_TWEAK_DEFAULTS = { showAnnot: false, path: 'branded', idType: 'imei', esnNetwork: 'Verizon', simType: 'psim', numberType: 'new', estimate: 'tax', failure: 'none' };

const TF_BASE = 'https://tracfone.api/'; // VITE_TRACFONE_API_URL (mock)

const tfMoney = (v) => '$' + Number(v || 0).toFixed(2);
const tfFmtPhone = (s) => { const d = String(s || '').replace(/\D/g, '').slice(0, 10); if (d.length <= 3) return d; if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`; return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };
const tfPeriod = (p) => /[a-z]/i.test(p.planLenght || '') ? '/ ' + p.planLenght : `/ ${p.planLenght} days`;
// Adapts an E7 product into the shared PlanCardDetailed / PlanDetailsDrawer props (F5 mapping only; no hotspot / intl / network rows).
const tfPlanShape = (p, forDrawer) => p && ({
  id: p.id, _raw: p, name: p.name, price: p.amount, period: tfPeriod(p),
  tag: parseInt(p.planLenght, 10) > 30 ? 'Annual' : '', popular: !!(p.isMostPopular || (p.tags || []).includes('popular')), bestValue: false,
  data: p.data, talk: p.talk, text: p.text, days: parseInt(p.planLenght, 10) || 30,
  perks: [].concat(p.fullDescription || []).length ? [].concat(p.fullDescription) : [].concat(p.abbreviatedDescription || []),
});

Object.assign(window, { TF_T, TF_PRODUCTS, TF_PORT_CARRIERS, TF_STATES, TF_MOCK, TF_FAILURES, TF_TWEAK_DEFAULTS, TF_BASE, tfMoney, tfFmtPhone, tfPeriod, tfPlanShape });
