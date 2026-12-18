// Top Ups — mock data + copy (topups-design-spec.md).
// Mock JSON = the spec's "Mock data" block, verbatim. Copy: legacy text, Ultra QPAY keys, or [grill] / [adapted] lines.

const TU_MOCK = {
  // Brand list = the real API response (tu-brands.jsx, verbatim shape). Popular tab = these brand+country keys from the same list.
  brands: TU_BRAND_LIST,
  popularBrandIds: ['9-109', '6-91', '1-84', '33-140', '7-56', '36-91'],
  brandDetails_Digicel_Jamaica: {
    brandName: 'Digicel', brandId: 101, logoUrl: 'digicel.png', countryCode: 'JM', serviceName: 'Digicel',
    branchOperations: [
      { id: 601, name: 'Top-up Lookup', categoryType: 1, categoryTypeString: 'Lookup' },
      { id: 602, name: 'Top-up Payment', categoryType: 2, categoryTypeString: 'MakePayment' },
    ],
    country: { id: 12, countryName: 'Jamaica', dialCode: 1, phoneNumberFormat: '(###) ###-####', countryCode: 'JM' },
  },
  lookup: {
    A: { customer: { phoneNumber: '1111111111' }, eligibleProducts: [
      { productCode: 'DG-OPEN', productID: 9001, name: 'Digicel Open Top-up', carrierProductCode: 'DGO', countryID: 12, minValue: '5.00', maxValue: '100.00', fee: '1.99', zipcodeRequired: false },
      { productCode: 'DG-10', productID: 9002, name: 'Digicel $10 Top-up', carrierProductCode: 'DG10', countryID: 12, minValue: '10.00', maxValue: '10.00', fee: '1.99', zipcodeRequired: false },
      { productCode: 'DG-OTHER', productID: 9003, name: 'Filtered out (other country)', carrierProductCode: 'DGX', countryID: 13, minValue: '5.00', maxValue: '50.00', fee: '1.99', zipcodeRequired: false }] },
    B: { customer: { phoneNumber: '2222222222' }, eligibleProducts: [
      { productCode: 'DG-25', productID: 9004, name: 'Digicel $25 Top-up', carrierProductCode: 'DG25', countryID: 12, minValue: '25.00', maxValue: '25.00', fee: '0', zipcodeRequired: false }] },
    C: { customer: { phoneNumber: '3333333333' }, eligibleProducts: [
      { productCode: 'DG-ZIP', productID: 9005, name: 'Digicel Top-up (Zip)', carrierProductCode: 'DGZ', countryID: 12, minValue: '5.00', maxValue: '60.00', fee: '1.99', zipcodeRequired: true }] },
    D: { customer: { phoneNumber: '4444444444' }, eligibleProducts: [] },
    Error: { detail: 'Customer lookup failed at carrier.' },
  },
  history: [
    { traxHeaderId: 77001, traxDateString: '12/01/2026 10:15 AM', brandName: 'Digicel', productName: 'Digicel $10 Top-up', total: '$11.99', transactionId: 'RT-000771' },
    { traxHeaderId: 77002, traxDateString: '11/20/2026 04:42 PM', brandName: 'Digicel', productName: 'Digicel Open Top-up', total: '$26.99', transactionId: 'RT-000702' },
  ],
  cartLogin: { username: 'malvarez', password: 'qpay1234' }, // mock credentials for the Add to Cart login check
  receiptCopy: 'DIGICEL TOP-UP\r\nPhone: (111) 111-1111\r\nProduct: Digicel $10 Top-up\r\nAmount: $10.00\r\nFee: $1.99\r\nTotal: $11.99\r\nConf: RT-000771',
};


const TU_TWEAK_DEFAULTS = {
  defaultTab: 'popular', popular: 'rows', lists: 'ok', search: 'results', brandInfo: 'ok', logos: 'auto',
  lookup: 'A', history: 'rows', cartAuth: 'creds',
};

// Copy: [en, es]. es = the Ultra QPAY Spanish where the key is Ultra's; Top Ups-only lines have no approved Spanish
// in the spec (legacy es.json not supplied), so es repeats en until the translation is provided.
const TU_T = {
  title: ['Top Ups', 'Top Ups'],
  subBrand: ['Choose the carrier and country for this top-up', 'Choose the carrier and country for this top-up'],
  subPhone: ['Look up a subscriber to top up', 'Look up a subscriber to top up'],
  subPay: ['Select product and amount', 'Seleccione producto y monto'],
  subReview: ['Review, read the policy, send to cart', 'Revise, lea la política y envíe al carrito'],
  stBrand: ['BRAND', 'BRAND'], stPhone: ['PHONE', 'TELÉFONO'], stProduct: ['PRODUCT', 'PRODUCTO'], stReview: ['REVIEW', 'REVISAR'],
  brandSearch: ['Brand Search', 'Brand Search'], popular: ['Popular Brands', 'Popular Brands'], all: ['All Brands', 'All Brands'],
  noResults: ['Your search did not return any results', 'Your search did not return any results'],
  noPopular: ['No popular brands yet.', 'No popular brands yet.'], seeAll: ['See all brands', 'See all brands'],
  change: ['Change', 'Change'],
  listsFail: ["Couldn't load brands. Please try again.", "Couldn't load brands. Please try again."],
  brandInfoFail: ['Failed to fetch brand information. Error:', 'Failed to fetch brand information. Error:'],
  notAvailable: ['Top Ups is not available for this brand.', 'Top Ups is not available for this brand.'],
  subscriberLookup: ['Subscriber Lookup', 'Búsqueda de suscriptores'],
  enterNum: ['Enter Wireless Number', 'Ingrese el número inalámbrico'],
  confirmNum: ['Confirm Wireless Number', 'Confirme el número inalámbrico'],
  v1: ['Wireless Number is required', 'El número inalámbrico es obligatorio'],
  v2: ['Confirmation number is required', 'El número de confirmación es obligatorio'],
  v3: ["Wireless Numbers don't match", 'Los números inalámbricos no coinciden'],
  reenter: ["Re-enter the number to confirm it's correct.", 'Vuelva a ingresar el número para confirmarlo.'],
  mismatchTitle: ["Numbers don't match", 'Los números no coinciden'],
  notFoundTitle: ['Account not found', 'Cuenta no encontrada'], notFoundBody: ['Account not found, please try again.', 'Cuenta no encontrada, intente de nuevo.'],
  noBrandSel: ['No brand selected', 'No brand selected'], clearAll: ['Clear all', 'Clear all'], numPreview: ['{c} phone number', 'Número de teléfono de {c}'], cDigits: ['{n} digits', '{n} digits'], cMethod: ['Service method', 'Service method'], cMethods: ['Service methods', 'Service methods'], lookupFailedTitle: ['Lookup failed', 'La búsqueda falló'], unknownErr: ['An unknown error occurred', 'An unknown error occurred'],
  selectProduct: ['Select Product', 'Seleccione el producto'],
  prodDesc: ['Choose a plan available for this number.', 'Elija un plan disponible para este número.'],
  ldPlans: ['Loading plans', 'Cargando planes'],
  rangeAmt: ['Range amount', 'Monto variable'], variableFee: ['Variable fee', 'Cargo variable'], min: ['Min', 'Mín'], max: ['Max', 'Máx'],
  enterAmount: ['Enter Amount', 'Ingrese el monto'],
  amountToPay: ['Amount to pay', 'Monto a pagar'], minimum: ['Minimum', 'Mínimo'], maximum: ['Maximum', 'Máximo'], otherAmount: ['Other amount', 'Otro monto'], fixedAmount: ['Fixed amount', 'Monto fijo'],
  minAmt: ['Min amount', 'Monto mínimo'], maxAmt: ['Max amount', 'Monto máximo'],
  between: ['Value must be between {min} and {max}.', 'El valor debe estar entre {min} y {max}.'],
  zip: ['Zip Code', 'Zip Code'], zipReq: ['Zip code is required', 'Zip code is required'],
  zipFmt: ['Zip code must be 5 digits or ZIP+4 (e.g., 12345 or 12345-6789)', 'Zip code must be 5 digits or ZIP+4 (e.g., 12345 or 12345-6789)'],
  v10: ['Product not found in eligible products', 'Producto no encontrado en los productos elegibles'],
  noProdBody: ['This number has no products available for Top Ups right now. Start over to look up a different number.', 'This number has no products available for Top Ups right now. Start over to look up a different number.'],
  startOver: ['Start Over', 'Comenzar de nuevo'],
  purchaseDetails: ['Purchase Details', 'Detalles de la compra'], selectedProduct: ['Selected Product', 'Producto seleccionado'],
  payment: ['Payment', 'Pago'], fee: ['Fee', 'Cargo'], totalPayment: ['Total Payment', 'Pago total'], noItems: ['No Items in Cart', 'No hay artículos en el carrito'],
  mustRead: ['Must read out loud to the customer', 'Debe leerse en voz alta al cliente'],
  policy: ['All sales are final. No cancellation or refunds will be accepted after processing payment.', 'Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.'],
  agree: ['Customer agrees and Accept the cancellation policy', 'El cliente está de acuerdo y acepta la política de cancelación'],
  paymentHistory: ['Payment History', 'Historial de pagos'],
  histHint: ['View past payments for this number and print a receipt copy.', 'Vea los pagos anteriores de este número e imprima una copia del recibo.'],
  sendToCart: ['Add to Cart', 'Agregar al carrito'], continue: ['Continue', 'Continuar'],
  authTitle: ['Confirm Payment', 'Confirmar pago'],
  authBody: ['Please Enter Username and Password', 'Ingrese usuario y contraseña'],
  username: ['Username', 'Usuario'], password: ['Password', 'Contraseña'], showPwd: ['Show password', 'Mostrar contraseña'], hidePwd: ['Hide password', 'Ocultar contraseña'],
  authBad: ['Username or password is incorrect.', 'El usuario o la contraseña son incorrectos.'],
  submit: ['Submit', 'Enviar'], cancel: ['Cancel', 'Cancelar'], verifying: ['Verifying…', 'Verificando…'],
  whyAmt: ['Total Payment must be greater than $0.00.', 'El pago total debe ser mayor que $0.00.'],
  colDate: ['Date & Time EST', 'Fecha y hora EST'], colBrand: ['Brand', 'Marca'], colProduct: ['Product', 'Producto'],
  colTotal: ['Total Amount', 'Monto total'], colConf: ['RTPay Conf. ID', 'RTPay Conf. ID'], colAction: ['Action', 'Acción'],
  perPage: ['Items per page', 'Items per page'], noData: ['No data available', 'No hay datos disponibles'],
  printFor: ['Print receipt for {id}', 'Imprimir recibo de {id}'], close: ['Close', 'Cerrar'],
  ldLogin: ['Logging in into our system...', 'Logging in into our system...'],
  ldLookup: ['Looking up customer...Please wait', 'Looking up customer...Please wait'],
  ldReceipt: ['Receipt Retrieval.', 'Receipt Retrieval.'],
};

const tuMoney = (v) => '$' + (Number(v) || 0).toFixed(2);
// Country mask: format when longer than 6 chars, else the 11-digit fallback (PhoneNumberInput.vue:36-44).
const tuMask = (fmt) => (fmt && fmt.length > 6 ? fmt : '###########');
const tuDigits = (mask) => (mask.match(/#/g) || []).length;
const tuApplyMask = (mask, d, fill = '•') => { let i = 0; return mask.replace(/#/g, () => (i < d.length ? d[i++] : fill)); };
// The brand response has no country code, so flags use the UI-only TU_ISO lookup by country name (tu-brands.jsx).
const tuIso = (name) => TU_ISO[name] || null;
// Flag from the ISO country code (identity only; legacy loads {GATEWAY}/resources/flags/{countryCode}.png).
const tuFlag = (cc) => (cc && cc.length === 2 ? String.fromCodePoint(...cc.toUpperCase().split('').map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '');

Object.assign(window, { TU_MOCK, TU_TWEAK_DEFAULTS, TU_T, tuMoney, tuMask, tuDigits, tuApplyMask, tuFlag, tuIso });
