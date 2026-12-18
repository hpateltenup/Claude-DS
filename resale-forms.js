// Resale Certificate forms by US state, copied from the legacy server.
// Swap this file for the server response at build time. States not listed here need no Resale Certificate.
(function () {
  var MULTI = { name: 'Multijurisdiction form', url: 'http://incommagentsolutions.com/rcf/pdf/Unif-Resale-Cert-final-3-11-2021.pdf' };
  var SST = 'http://www.streamlinedsalestax.org/index.php?page=sst-exemption-certificate';
  var group1 = { AL: 'Alabama', AR: 'Arkansas', AZ: 'Arizona', CO: 'Colorado', CT: 'Connecticut', DC: 'Washington D.C.', GA: 'Georgia', HI: 'Hawaii', IA: 'Iowa', ID: 'Idaho', KS: 'Kansas', KY: 'Kentucky', MD: 'Maryland', ME: 'Maine', MI: 'Michigan', MN: 'Minnesota', MO: 'Missouri', MS: 'Mississippi', NC: 'North Carolina', ND: 'North Dakota', NE: 'Nebraska', NJ: 'New Jersey', NV: 'Nevada', OH: 'Ohio', OK: 'Oklahoma', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', WI: 'Wisconsin' };
  var forms = {};
  Object.keys(group1).forEach(function (k) { forms[k] = { state: group1[k], type: 'State Resale', name: MULTI.name, url: MULTI.url }; });
  var group2 = {
    CA: ['California', "Seller's Permit", 'https://services.cdtfa.ca.gov/webservices/verification.jsp'],
    FL: ['Florida', 'State Form', 'https://ritx-fl-sales.bswa.net/(S(fhtjzqewwxdfgh3ds205fn45))/Login.aspx'],
    IL: ['Illinois', 'Multijurisdiction form', 'http://tax.illinois.gov/taxforms/Sales/Crt-61.pdf'],
    IN: ['Indiana', 'State Form', SST],
    LA: ['Louisiana', 'State Form', 'http://revenue.louisiana.gov/SalesTax/ResaleCertificate'],
    MA: ['Massachusetts', 'State Form', 'https://www.mass.gov/doc/form-st-4-sales-tax-resale-certificate/download'],
    NM: ['New Mexico', 'State Form', 'https://tap.state.nm.us/TAP/_/'],
    PR: ['Puerto Rico', 'State Form', 'http://www.hacienda.gobierno.pr/downloads/pdf/formularios/AS%202916.1.pdf'],
    VA: ['Virginia', 'State Form', SST],
    WA: ['Washington', 'Reseller Permit', SST],
    WV: ['West Virginia', 'State Form', SST],
    WY: ['Wyoming', 'State Form', SST]
  };
  Object.keys(group2).forEach(function (k) { var g = group2[k]; forms[k] = { state: g[0], type: 'State Resale', name: g[1], url: g[2] }; });
  window.AS_RESALE_FORMS = forms;
})();
