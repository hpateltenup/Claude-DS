// GenMobile — mock data (spec "Mock data", verbatim) + copy (en.json strings from the spec) + Flows defaults.

const GM_CUSTOMER = {
  "customerID": 44444,
  "carrier": "TMB",
  "carrierProductCode": "109",
  "firstName": "TEST",
  "lastName": "CUSTOMER",
  "sim": "2222222222222222222",
  "phoneNumber": "1111111111",
  "secretInformation": { "accountPassword": 1234 },
  "lastBillAmount": "20",
  "disconnectDate": "",
  "dueAmount": "20",
  "accountNumber": "44444",
  "deviceImei": "333333333333333",
  "enrollmentId": "5555555555",
  "planExpiracionDate": "2026-12-31T00:00:00",
  "advanceMonths": 1,
  "lastStackedPlan": { "planExpirationDate": "2027-01-31T00:00:00" }
};

const GM_PRODUCTS = [
  { "id": 9297, "name": "Gen Mobile Activation $10 2GB Unl Talk-Text", "productCode": "202655", "carrierProductCode": "41",  "hotspot": "No",  "amount": 10, "min": 10, "max": 10, "data": "2 GB",      "autoPay": null, "talk": "UNLIMITED", "text": "UNLIMITED", "abbreviatedDescription": ["2GB of high-speed data.","Unlimited nationwide talk & global text.","Mobile hotspot included.","Powered by America’s largest 5G networks."], "fullDescription": ["2GB of high-speed data.","Unlimited nationwide talk & global text.","Mobile hotspot included.","Unlimited calling to 100+ int’l destinations while in the U.S.","Powered by America’s largest 5G networks."], "fee": null, "disclaimer": "Gen Mobile plan refills are applied at the end of your plan expiration date. If your plan has already expired, the plan refill will start immediately. To have your plan refill start before the end of your plan expiration date, call 611. " },
  { "id": 9298, "name": "Gen Mobile Activation $20 8GB Unl Talk-Text", "productCode": "202656", "carrierProductCode": "109", "hotspot": "No",  "amount": 20, "min": 20, "max": 20, "data": "8 GB",      "autoPay": null, "talk": "UNLIMITED", "text": "UNLIMITED", "abbreviatedDescription": ["8GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 5GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], "fullDescription": ["8GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 5GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."], "fee": null, "disclaimer": "International calling and texting do not include off network/special locations. Unlimited 100+ destinations is for unlimited calls to the first 10 unique int’l numbers called in a month. Gen Mobile plan refills are applied at the end of your plan expiration date. If your plan has already expired, the plan refill will start immediately. To have your plan refill start before the end of your plan expiration date, call 611.  " },
  { "id": 9299, "name": "Gen Mobile Activation $30 15GB Unl Talk-Text", "productCode": "202657", "carrierProductCode": "110", "hotspot": "No",  "amount": 30, "min": 30, "max": 30, "data": "15 GB",     "autoPay": null, "talk": "UNLIMITED", "text": "UNLIMITED", "abbreviatedDescription": ["15GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], "fullDescription": ["15GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."], "fee": null, "disclaimer": "International calling and texting do not include off network/special locations. Unlimited 100+ destinations is for unlimited calls to the first 10 unique int’l numbers called in a month. Gen Mobile plan refills are applied at the end of your plan expiration date. If your plan has already expired, the plan refill will start immediately. To have your plan refill start before the end of your plan expiration date, call 611.  " },
  { "id": 9300, "name": "Gen Mobile Activation $40 25GB Unl Talk-Text", "productCode": "202658", "carrierProductCode": "111", "hotspot": "No",  "amount": 40, "min": 40, "max": 40, "data": "25 GB",     "autoPay": null, "talk": "UNLIMITED", "text": "UNLIMITED", "abbreviatedDescription": ["25GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], "fullDescription": ["25GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."], "fee": null, "disclaimer": "International calling and texting do not include off network/special locations. Unlimited 100+ destinations is for unlimited calls to the first 10 unique int’l numbers called in a month. Gen Mobile plan refills are applied at the end of your plan expiration date. If your plan has already expired, the plan refill will start immediately. To have your plan refill start before the end of your plan expiration date, call 611.  " },
  { "id": 9301, "name": "Gen Mobile Activation $50 Unl Data, Talk-Text", "productCode": "202659", "carrierProductCode": "112", "hotspot": "Yes", "amount": 50, "min": 50, "max": 50, "data": "UNLIMITED", "autoPay": null, "talk": "UNLIMITED", "text": "UNLIMITED", "abbreviatedDescription": ["Unlimited data, nationwide talk & global text.","45GB of high-speed data, reduced speeds thereafter.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], "fullDescription": ["Unlimited data, nationwide talk & global text.","45GB of high-speed data, reduced speeds thereafter.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."], "fee": null, "disclaimer": "International calling and texting do not include off network/special locations. Unlimited 100+ destinations is for unlimited calls to the first 10 unique int’l numbers called in a month. Gen Mobile plan refills are applied at the end of your plan expiration date. If your plan has already expired, the plan refill will start immediately. To have your plan refill start before the end of your plan expiration date, call 611.  " },
  { "id": 9302, "name": "Gen Mobile Activation $60", "productCode": "202660", "carrierProductCode": "113", "hotspot": "Yes", "amount": 60, "min": 60, "max": 60, "data": "20 GB", "autoPay": null, "talk": "UNLIMITED", "text": "UNLIMITED", "abbreviatedDescription": ["Unlimited Nationwide Talk & Text","Unlimited Calling to 100+ Destinations","Unlimited Global Text","Up to 20GB Mobile Hotspot"], "fullDescription": ["35GB of 5G or 4G LTE data per month","Data speeds reduced after 35GB to 512 kbps","20GB Mobile hotspot/tethering data for the $60 plan draws from the plan’s 5G/4G data allotment. ","Visit genmobile.com/international for list of unlimited 100+ destinations and rate per minute when using international talk credit"], "fee": null, "disclaimer": "International calling and texting do not include off network/special locations. Unlimited 100+ destinations is for unlimited calls to the first 10 unique int’l numbers called in a month. Gen Mobile plan refills are applied at the end of your plan expiration date. If your plan has already expired, the plan refill will start immediately. To have your plan refill start before the end of your plan expiration date, call 611.  " },

  { "id": 1, "name": "Gen Mobile Add-on $5",  "productCode": "100001", "carrierProductCode": "901", "hotspot": "No", "amount": 5,  "min": 5,  "max": 5,  "data": "1 GB", "autoPay": null, "talk": "N/A", "text": "N/A", "abbreviatedDescription": ["1 GB add-on data."], "fullDescription": ["1 GB add-on data."], "fee": null, "disclaimer": "", "isAddon": true },
  { "id": 2, "name": "Gen Mobile Add-on $10", "productCode": "100002", "carrierProductCode": "902", "hotspot": "No", "amount": 10, "min": 10, "max": 10, "data": "2 GB", "autoPay": null, "talk": "N/A", "text": "N/A", "abbreviatedDescription": ["2 GB add-on data."], "fullDescription": ["2 GB add-on data."], "fee": null, "disclaimer": "", "isAddon": true },
  { "id": 3, "name": "Gen Mobile Add-on $15", "productCode": "100003", "carrierProductCode": "903", "hotspot": "No", "amount": 15, "min": 15, "max": 15, "data": "3 GB", "autoPay": null, "talk": "N/A", "text": "N/A", "abbreviatedDescription": ["3 GB add-on data."], "fullDescription": ["3 GB add-on data."], "fee": null, "disclaimer": "", "isAddon": true }
];

// E2 — GET /product/discounts (live response). discount = absolute total for that plan × month count.
const GM_DISCOUNTS = [
  { "additionalMonths": 0,  "options": [ { "planCode": "109", "discount": 20 },  { "planCode": "110", "discount": 30 },  { "planCode": "111", "discount": 40 },  { "planCode": "112", "discount": 50 } ] },
  { "additionalMonths": 2,  "options": [ { "planCode": "109", "discount": 54 },  { "planCode": "110", "discount": 81 },  { "planCode": "111", "discount": 108 }, { "planCode": "112", "discount": 128 } ] },
  { "additionalMonths": 5,  "options": [ { "planCode": "109", "discount": 102 }, { "planCode": "110", "discount": 153 }, { "planCode": "111", "discount": 204 }, { "planCode": "112", "discount": 240 } ] },
  { "additionalMonths": 11, "options": [ { "planCode": "109", "discount": 192 }, { "planCode": "110", "discount": 288 }, { "planCode": "111", "discount": 384 }, { "planCode": "112", "discount": 450 } ] }
];

const GM_BALANCE = { "talk": "0", "text": "0", "data": "1 GB" };
const GM_PORT = {
  "responseDescription": "Portin status fail.Conflict ~ statusReasonCode - 8A ~ statusReasonDescription - Account number required",
  "carrier": "TMB", "mdn": "1111111111", "reasonCode": "", "responseType": "", "resultMsg": ""
};
const GM_RTR = { "phoneNumber": null, "remoteTransactionId": "9999999999", "traxHeaderId": 111111, "iasProductCode": "202656", "dueAmount": 20, "iasConfirmationId": "QPAYPC111111" };
const GM_SIMSWAP = { "confirmationMessage": "SIM change successful!" }; // ⚠ inferred
const GM_MDNSWAP = { "newMdn": "8888888888" };                          // ⚠ inferred
const GM_BRANCH_CODE = "1111";                                           // ⚠ shell placeholder
const GM_BASE = '{VUE_APP_GENMOBILE_BASE_URL}';
const GM_INACTIVE_CODES = ["63", "64", "119", "144"];
const GM_PAY_AHEAD = [{ label: '1', value: 0 }, { label: '3', value: 2 }, { label: '6', value: 5 }, { label: '12', value: 11 }];
const GM_DEMO = { pin: '1234', newSim: '6666666666666666666', zip: '77777' };

const GM_TWEAK_DEFAULTS = {
  showAnnot: false, bannerFlag: false,
  launch: 'standalone', backToLookUp: false,
  pinState: 'notVerified', sendLink: 'success',
  customer: 'found', port: 'present', balance: 'success', products: 'success',
  hasAddons: true, currentPlan: '109', network: 'TMB',
  discounts: 'present', payAhead: 0, planChoice: 'same', effDate: 'next', terms: false,
  simResult: 'success', mdnResult: 'present', mdnConfirm: 'details',
  addonList: 'populated',
};

// Copy — verbatim en.json strings quoted in the spec. English only (spec has no es/fr strings).
const GM_T = {
  numberRequired: 'Number required',
  numberInvalid: 'Phone Number must be valid',
  wireless: 'Phone Number',
  submit: 'Begin verification',
  unableFind: 'Unable to find the customer',
  cpniMsg: 'Please enter the account PIN to access additional features.',
  cpniSub: 'Ask the customer for their 4-digit account PIN, then enter it below.',
  enterPin: 'Enter PIN',
  validatePin: 'Validate PIN',
  pinRequired: 'PIN is required',
  pinInvalid: 'Invalid PIN, please try again',
  forgot: 'Customer forgot their PIN? Send a reset link to the number on file.',
  sendLink: 'Send Link',
  sendOk: 'SUCCESS! You have successfully sent the password link',
  sendErr: 'We are having a problem sending the link',
  balanceErr: "We are having trouble obtaining the customer's data balance",
  productsErr: 'We are having trouble retrieving the available products',
  notOffered: 'The customer plan is no longer offered.',
  payAheadQ: 'PAY AHEAD INSTEAD?', chooseMonths: 'Choose how many months:',
  selectPlanErr: 'Please select a plan',
  noPlanChange: 'NO PLAN CHANGE', noPlanChangeBody: 'You have chosen not to change your plan.',
  immediate: 'PLAN CHANGE will occur IMMEDIATELY once PAYMENT is made.',
  effLabel: 'Effective date',
  effNote: '*Be Aware - All remaining balance and/or days remaining on current plan will be lost.',
  termsTitle: 'READ ALOUD TO CUSTOMER',
  mustRead: 'All sales are final. No cancellations or refunds will be accepted once the payment is processed.',
  agree: 'I have read the following information to the customer.',
  simTitle: "Transfer the customer's phone number to a new SIM card.",
  simInstr1: "Please complete the form below. After successful completion, place the replacement SIM into the back of the customer's phone and power it on.",
  simInstr2: "The customer's existing number will be transferred to the new SIM.",
  enterPinNumber: 'Enter PIN Number', newSimLabel: 'Enter the new SIM number',
  swapPinLen: 'PIN must be 4 digits or 6 digits long', swapPinBad: 'Invalid Password/PIN.',
  simRequired: 'SIM number is required', simLen: 'SIM must be between 19 and 20 digits',
  simBanner: 'Oh no! Something must have happened while trying to communicate with GenMobile. Please click "Activate SIM" to try again.',
  mdnTitle: 'Change Device Phone Number',
  mdnInstrShort: "Complete the form to replace the customer's current phone number with a new one.",
  zipLabel: 'Enter ZIP Code', zipRequired: 'ZIP code is required', zipLen: 'ZIP code must be 5 digits',
  mdnBanner: 'Oh no! Something went wrong while trying to communicate with GenMobile. Please click "Continue" to try again.',
  chooseAddon: 'Choose Addon', addonInfo: 'Add on Info',
  noItemsB: 'There are no items in the cart', noItemsE: 'No items in the cart',
  noPlans: 'No plans available', noAddons: 'No add-ons available',
  cartFail: 'Failed to create invoice.',
  wait: '...Please Wait',
};

Object.assign(window, { GM_CUSTOMER, GM_PRODUCTS, GM_DISCOUNTS, GM_BALANCE, GM_PORT, GM_RTR, GM_SIMSWAP, GM_MDNSWAP, GM_BRANCH_CODE, GM_BASE, GM_INACTIVE_CODES, GM_PAY_AHEAD, GM_DEMO, GM_TWEAK_DEFAULTS, GM_T });
