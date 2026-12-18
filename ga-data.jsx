// GenMobile New Line Activation — mock data (spec "Mock data", verbatim), en.json copy quoted in the spec,
// closed enums (USStates, Pay Ahead, network map, PIN sequences) and Flows defaults.

const GA_MOCK = {
  city: 'Miami', state: 'Florida', pin: '135792', imei: '333333333333333', zip: '33101', sim: '2222222222222222222',
  port: { phoneNumber: '1111111111', firstName: 'Jane', lastName: 'Doe', accountNumber: '44444444', pin: '5555', address: '1 Main St' },
};
const GA_DEVICE_BOTH = { isEsim: true, isPsim: true, networkCodes: ['TMO_MVNO', 'ATT_MVNO', 'DISH_5G'], blocked: '', carrierLocked: '' };
const GA_SIM_OK = { isValidSim: true, carrier: 'DISHTMB' };

// Carrier Identity — eSIM network map. TMB and unmapped codes are dropped (BR6).
const GA_NETWORKS = { TMO_MVNO: { value: 'DISHTMB', text: 'ROSE' }, ATT_MVNO: { value: 'DISHATT', text: 'SKY' }, DISH_5G: { value: 'DISHMNO', text: 'ORANGE' } };

const GA_US_STATES = ['Alaska','Alabama','Army Pacific','Arkansas','Arizona','Armed Forces','Armed Forces Americas','Armed Forces Pacific','California','Colorado','Connecticut','District Of Columbia','Delaware','Florida','Georgia','Guam','Hawaii','Iowa','Idaho','Illinois','Indiana','Kansas','Kentucky','Louisiana','Massachusetts','Maryland','Maine','Michigan','Minnesota','Missouri','Mississippi','Montana','North Carolina','North Dakota','Nebraska','New Hampshire','New Jersey','New Mexico','Nevada','New York','Ohio','Oklahoma','Oregon','Pennsylvania','Puerto Rico','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Virginia','Virgin Islands','Vermont','Washington','Wisconsin','West Virginia','Wyoming'];
// abbrState — "Army Pacific" has no abbreviation (known legacy bug → undefined).
const GA_ABBR = { Alaska:'AK',Alabama:'AL',Arkansas:'AR',Arizona:'AZ','Armed Forces':'AE','Armed Forces Americas':'AA','Armed Forces Pacific':'AP',California:'CA',Colorado:'CO',Connecticut:'CT','District Of Columbia':'DC',Delaware:'DE',Florida:'FL',Georgia:'GA',Guam:'GU',Hawaii:'HI',Iowa:'IA',Idaho:'ID',Illinois:'IL',Indiana:'IN',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Massachusetts:'MA',Maryland:'MD',Maine:'ME',Michigan:'MI',Minnesota:'MN',Missouri:'MO',Mississippi:'MS',Montana:'MT','North Carolina':'NC','North Dakota':'ND',Nebraska:'NE','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM',Nevada:'NV','New York':'NY',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Puerto Rico':'PR','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Virginia:'VA','Virgin Islands':'VI',Vermont:'VT',Washington:'WA',Wisconsin:'WI','West Virginia':'WV',Wyoming:'WY' };
const GA_SEQ_PINS = ['012345','123456','234567','345678','456789','567890','678901','789012','890123','901234','543210','432109','321098','210987','109876','098765','987654','876543','765432','654321'];
const GA_PAY_AHEAD = [{ label: '1', value: 0 }, { label: '3', value: 2 }, { label: '6', value: 5 }, { label: '12', value: 11 }];

const GA_T = {
  title: 'New Activation', sub: 'New line activation and account setup',
  acctTitle: 'Account Information', city: 'City', state: 'State', pin: 'Enter 6 digits PIN', pinConfirm: 'Confirm 6 digits PIN',
  cityReq: 'City is required', stateReq: 'State is required', pinReq: 'PIN is required', pinLen: 'PIN must be 6 digits long',
  pinRepeat: 'PIN cannot have all repeated digits', pinSeq: 'PIN cannot have all sequential digits',
  pinConfReq: 'PIN Confirm is required', pinMatch: 'PIN and PIN Confirm must be the same', btnNext: 'Continue',
  devTitle: 'Device Information', imei: 'IMEI', validateImei: 'VALIDATE IMEI', zip: 'Zip Code',
  imeiReq: 'IMEI is required', imeiLen: 'IMEI must be 15 digits long', zipReq: 'Zipcode is required', zipLen: 'Zipcode must be 5 digits long',
  sim: 'SIM', simReq: 'Sim is required', simLen: 'Please enter SIM Card numbers only. Do not include "F" at the end.',
  network: 'Network', esim: 'eSIM', physical: 'Physical', newNumber: 'New Number', porting: 'Porting Number', next: 'Continue',
  portTitle: 'Port-In Information', phone: 'Phone Number', first: 'First Name', last: 'Last Name', account: 'Account Number', portPin: 'PIN', address: 'Address',
  phoneReq: 'Number required', phoneLen: 'Phone Number have 10 digits', firstReq: 'First Name is required',
  lastReq: 'Last Name is required', accountReq: 'Account Number is required', addressReq: 'Address is required',
  planTitle: 'Plan Selection', planSub: 'Select a plan that fits your needs.',
  payAheadQ: 'PAY AHEAD INSTEAD?', chooseMonths: 'Choose how many months:', monthsLabel: 'Select number of months',
  perDays: '/ 30 Days', talk: 'Talk', text: 'Text', fullDetails: 'FULL PLAN DETAILS', continue: 'Continue',
  planRate: 'Plan Rate', planCode: 'Plan Code', planInfo: 'Plan Information', noPlanInfo: 'No plan information available.',
  selectThis: 'Select This Plan', pickElse: 'Pick Something Else', close: 'Close',
  discHead: (a) => `$${a} | Plan Disclaimer. Must Read Out Loud.`,
  discTerms: 'For full terms and conditions, go to', discLink: 'genmobile.com.',
  discAck: 'I have read the above information to the customer.',
  reviewTitle: 'Review & Accept', location: 'LOCATION', portInfo: 'PORT INFO', deviceInfo: 'DEVICE INFO', ratePlan: 'RATE PLAN INFO',
  product: 'Product', planName: 'Plan Name', termsAck: 'I have read the following information to the customer.',
  purchase: 'Purchase Details', noItems: 'No Items in Cart', saleType: 'Sale Type', total: 'Total Payment', sendToCart: 'Send to Cart',
  blTitle: 'IMEI Blacklisted', blMsg: 'The device IMEI you have entered is blacklisted. Please enter a different IMEI in order to proceed', blBtn: 'Re-enter IMEI',
  clTitle: 'Carrier Locked', clMsg: 'The device IMEI you have entered may be carrier locked. Proceed with caution', clCancel: 'Cancel', clProceed: 'Proceed',
  problem: 'We are having a problem:', incompatible: 'This device is not compatible with eSIM or physical SIM activation.',
  simInvalid: 'We are having a problem:SIM is Invalid', simTmb: 'Invalid SIM; Use an alternate SIM', invoiceFail: 'Failed to create invoice.',
  wait: '...Please Wait', creating: 'Creating Invoice...',
};
// Open Question 5 / known bug: legacy lastNameRequired / accountRequired read "The Amount Received is required".
// Intended behaviour is designed; the two messages above are field-named and flagged for approval.

const GA_LINKS = { byod: 'https://genmobile-website.telgoo5.com/BYOD.php', terms: 'https://www.genmobile.com/pages/terms' };

const GA_TWEAK_DEFAULTS = {
  showAnnot: false,
  esimPortFlag: true, bannerFlag: false,
  device: 'both', blocked: 'clean', locked: 'clean', net: 'all',
  simResult: 'valid', products: 'success', discounts: 'present',
};

Object.assign(window, { GA_MOCK, GA_DEVICE_BOTH, GA_SIM_OK, GA_NETWORKS, GA_US_STATES, GA_ABBR, GA_SEQ_PINS, GA_PAY_AHEAD, GA_T, GA_LINKS, GA_TWEAK_DEFAULTS });
