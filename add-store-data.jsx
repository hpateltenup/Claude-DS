// Add Store — mock server data + validation rules (legacy Control Center parity).

const AS_STEPS = [
  { n: 1, label: 'Validate Ownership' },
  { n: 2, label: 'Add New Store' },
  { n: 3, label: 'Review Information' },
  { n: 4, label: 'Confirm' },
];

// ── Mock server responses ──
const AS_COUNTRIES = { US: 'United States', CA: 'Canada' };
const AS_STATES = {
  US: [['AA','Army America'],['AE','Army Europe'],['AK','Alaska'],['AL','Alabama'],['AP','Army Pacific'],['AR','Arkansas'],['AZ','Arizona'],['CA','California'],['CO','Colorado'],['CT','Connecticut'],['DC','Washington D.C.'],['DE','Delaware'],['FL','Florida'],['GA','Georgia'],['HI','Hawaii'],['IA','Iowa'],['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['MA','Massachusetts'],['MD','Maryland'],['ME','Maine'],['MI','Michigan'],['MN','Minnesota'],['MO','Missouri'],['MS','Mississippi'],['MT','Montana'],['NC','North Carolina'],['ND','North Dakota'],['NE','Nebraska'],['NH','New Hampshire'],['NJ','New Jersey'],['NM','New Mexico'],['NV','Nevada'],['NY','New York'],['OH','Ohio'],['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['PR','Puerto Rico'],['RI','Rhode Island'],['SC','South Carolina'],['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],['UT','Utah'],['VA','Virginia'],['VI','Virgin Islands'],['VT','Vermont'],['WA','Washington'],['WI','Wisconsin'],['WV','West Virginia'],['WY','Wyoming']],
  CA: [['AB','Alberta'],['BC','British Columbia'],['MB','Manitoba'],['NB','New Brunswick'],['NL','Newfoundland and Labrador'],['NS','Nova Scotia'],['NT','Northwest Territories'],['NU','Nunavut'],['ON','Ontario'],['PE','Prince Edward Island'],['QC','Quebec'],['SK','Saskatchewan'],['YT','Yukon']],
};
// States that require a resale form come from window.AS_RESALE_FORMS (resale-forms.js).
const AS_BANKS = [{ id: 'b1', routing: '02100002', last4: '4821' }, { id: 'b2', routing: '02600959', last4: '0937' }, { id: 'b3', routing: '02150250', last4: '2210' }];
const asBankLabel = (b) => b.routing + ' - ***' + b.last4;
const AS_CARRIERS = ['AT&T', 'Tracfone', 'Metro by T-Mobile', 'Utilities and Bill Pay', 'UltraMobile', 'Freedom Mobile', 'Cricket', 'Boost Mobile', 'Gen Mobile', 'Charter/Spectrum'];
const AS_ACCOUNT_TYPES = ['Checking', 'Saving'];

const asStateName = (country, code) => ((AS_STATES[country] || []).find((s) => s[0] === code) || [])[1] || '';
const asNeedsDocs = (st) => st.country === 'US' && !!(window.AS_RESALE_FORMS || {})[st.state];

const AS_F_EMPTY = { fein: '', first: '', last: '', title: '', email: '', phone: '', dob: '', ssn: '' };
const AS_DOCS_EMPTY = { resale1: null, resale2: null, check: null };
const AS_ST_EMPTY = { branch: '', address: '', country: '', city: '', state: '', zip: '', phone: '', bank: '', carrier: '', newBank: false, nbName: '', nbType: '', nbAcct: '', nbRouting: '', docs: AS_DOCS_EMPTY };

// ── Validation ──
const asDigits = (v, n) => (v || '').replace(/\D/g, '').slice(0, n);
const asFein = (v) => { const d = asDigits(v, 9); return d.length > 2 ? d.slice(0, 2) + '-' + d.slice(2) : d; };
const asPhone = (v) => { const d = asDigits(v, 10); if (!d) return ''; if (d.length < 4) return '(' + d; if (d.length < 7) return '(' + d.slice(0, 3) + ') ' + d.slice(3); return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); };
const asPhoneRule = (v) => !asHas(v) ? 'The Phone Number is required' : asDigits(v, 11).length === 10 ? '' : 'Phone Number is not valid';
const asHas = (v) => !!(v || '').trim();
const AS_EMAIL_RE = /^([a-zA-Z0-9_\-\.]+)@([a-zA-Z0-9_\-\.]+)\.([a-zA-Z]{2,4})$/;
const asReq = (msg) => (v) => asHas(v) ? '' : msg;
const asFmt = (reqMsg, re, badMsg) => (v) => !asHas(v) ? reqMsg : re.test(v.trim()) ? '' : badMsg;

const AS_RULES1 = {
  first: asReq('The First Name is required'),
  last: asReq('The Last Name is required'),
  title: asReq('The Title is required'),
  email: asFmt('The Email is required', AS_EMAIL_RE, 'Email is not valid'),
  phone: asPhoneRule,
  dob: asReq('The Date of Birth is required'),
  ssn: asFmt('The Last 4 digits of SSN are required', /^\d{4}$/, 'Last 4 digits of SSN are not valid'),
};
const asOnlyIf = (cond, rule) => (v, st) => cond(st) ? rule(v) : '';
const nbOpen = (st) => st.newBank;
const AS_RULES2 = {
  branch: asReq('The Name is required'),
  address: asReq('The Address is required'),
  country: asReq('The Country is required'),
  city: asReq('The City is required'),
  state: asReq('The State is required'),
  zip: asFmt('The Zip Code is required', /^[A-Za-z0-9 ]{5,7}$/, 'Zip Code is not valid'),
  phone: asPhoneRule,
  bank: asOnlyIf((st) => !st.newBank, asReq('The Bank Account is required')),
  nbName: asOnlyIf(nbOpen, asReq('The Bank Name is required')),
  nbType: asOnlyIf(nbOpen, asReq('The Bank Type is required')),
  nbAcct: asOnlyIf(nbOpen, asFmt('The Account Number is required', /^\d{1,17}$/, 'Account Number is not valid')),
  nbRouting: asOnlyIf(nbOpen, asFmt('The Routing Number is required', /^\d{1,8}$/, 'Routing Number is not valid')),
};

const AS_DOC_MAX = 5 * 1024 * 1024;
const AS_DOC_TYPES = ['image/gif', 'image/jpg', 'image/jpeg', 'image/png'];
const asFileErr = (d) => d.size > AS_DOC_MAX ? 'The size of the selected file exceeds maximum allowable limit of 5 MB.'
  : AS_DOC_TYPES.indexOf(d.type) < 0 ? 'The selected file is not in the acceptable file format.' : '';

const asRun = (rules, obj) => Object.keys(rules).reduce((e, k) => { const m = rules[k](obj[k], obj); if (m) e[k] = m; return e; }, {});
function asValidate1(f, sig) { const e = asRun(AS_RULES1, f); if (!sig) e.sig = true; return e; }
function asValidate2(st) {
  const e = asRun(AS_RULES2, st), d = st.docs;
  const chk = (k, reqMsg) => { if (!d[k]) { if (reqMsg) e[k] = reqMsg; return; } const m = asFileErr(d[k]); if (m) e[k] = m; };
  if (asNeedsDocs(st)) chk('resale1', 'The Resale Certificate is required');
  if (st.newBank) chk('check', 'The Voided Check is required');
  return e;
}

Object.assign(window, {
  AS_STEPS, AS_COUNTRIES, AS_STATES, AS_BANKS, asBankLabel, AS_CARRIERS, AS_ACCOUNT_TYPES,
  asStateName, asNeedsDocs, AS_F_EMPTY, AS_DOCS_EMPTY, AS_ST_EMPTY, asDigits, asFein, asPhone,
  AS_RULES1, AS_RULES2, asValidate1, asValidate2,
});
