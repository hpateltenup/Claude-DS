// Spectrum Service Payment — mock data (spec "Mock data", design review only) + copy (en/es).

const SP_BRAND = {
  brandName: 'Spectrum', brandId: 512, logoUrl: 'assets/spectrum-logo.png', serviceName: 'Spectrum',
  country: { id: 1, countryName: 'United States', dialCode: '+1', phoneNumberFormat: '(###) ###-####', countryCode: 'US' },
  branchOperations: [
    { id: 201, name: 'Lookup', categoryTypeString: 'Lookup' },
    { id: 202, name: 'Make Payment', categoryTypeString: 'MakePayment' },
  ],
};

const SP_MOCK_FORM = { acct: '1111111111111111', zip: '11111', first: 'John', last: 'Doe' };

const spProduct = (code, name, min, max, fee, countryID = 1) => ({
  productCode: code, productID: 0, name, carrierProductCode: code + '-CPC', countryID, productCategory: 'Payment',
  minValue: min, maxValue: max, hasDisclaimer: true, fee, activationFlag: false, isCancelleable: false,
  overPaymentFlag: false, partialPaymentFlag: false, isFixedAmount: min === max, isFeeVariable: false,
});

// E2 lookup responses per Tweaks "Lookup result" (eligibleProducts before the BR2 country filter).
const SP_LOOKUP = {
  products: [spProduct('MOCK-A', 'Mock Plan A', 50, 50, 2), spProduct('MOCK-B', 'Mock Plan B', 10, 500, 2), spProduct('MOCK-C', 'Mock Plan C', 10, 500, 0)],
  zero: [spProduct('MOCK-A', 'Mock Plan A', 50, 50, 2, 2), spProduct('MOCK-B', 'Mock Plan B', 10, 500, 2, 2)],
};
const SP_LOOKUP_DETAIL = 'Account not found for the provided account number.';
const SP_ERR = 'Request failed with status code 500';

const SP_ENV = [
  ['VITE_CHARTER_API_URL', 'Charter API base; cart body fullUrl'],
  ['VITE_APP_CONNECT_HOST_URL', 'Cancel/redirect target; invoice app base'],
  ['VITE_APP_CONNECT_GATEWAY_BASE_URL', 'Gateway calls, logo URLs'],
  ['VITE_APP_SIGN_IN_URL', '401 redirect'],
  ['VITE_APP_FORBIDDEN_URL', '403 redirect'],
  ['VITE_APP_G4_CONNECTION_ID', 'Google Analytics id'],
];

const SP_TWEAK_DEFAULTS = {
  showAnnot: false, invoiceFlag: false, env: 'hide', lang: 'en', auth: 'ok', security: 'ok',
  brand: 'ok', searchGate: 'disabled', lookup: 'products', lookupLoader: 'off',
  planType: 'open', amount: 'empty', fee: 'gt0', policy: 'unchecked', cart: 'success', cartLoader: 'off', promo: 'hidden', legacy: 'off',
};

const SP_T = {
  title: ['Service Payment', 'Pago de servicio'],
  stCarrier: ['CARRIER', 'OPERADOR'], stAccount: ['ACCOUNT', 'CUENTA'], stPlan: ['PRODUCT', 'PRODUCTO'], stReview: ['REVIEW', 'REVISAR'],
  subAccount: ['Look up the Spectrum account', 'Buscar la cuenta de Spectrum'],
  subPlan: ['Choose the payment product and amount', 'Elija el producto de pago y el monto'],
  subReview: ['Read the policy aloud, then send to cart', 'Lea la política en voz alta y envíe al carrito'],
  acct: ['Account Number', 'Número de cuenta'], acctPh: ['Enter Account Number', 'Ingrese el número de cuenta'],
  zip: ['ZIP Code', 'Código postal'], zipPh: ['Enter ZipCode', 'Ingrese el código postal'],
  first: ['First Name', 'Nombre'], firstPh: ['Enter First Name', 'Ingrese el nombre'],
  last: ['Last Name', 'Apellido'], lastPh: ['Enter Last Name', 'Ingrese el apellido'],
  search: ['Search', 'Buscar'], clear: ['Clear', 'Borrar'], continue: ['Continue', 'Continuar'],
  sendToCart: ['Send to Cart', 'Enviar al carrito'], cancelOrder: ['Cancel Order', 'Cancelar orden'],
  acctTitle: ['Account Information', 'Información de la cuenta'],
  acctSub: ['Spectrum account and the customer making this payment.', 'Cuenta de Spectrum y el cliente que realiza este pago.'],
  custTitle: ['Customer Name', 'Nombre del cliente'],
  custSub: ['Name of the customer making this payment.', 'Nombre del cliente que realiza este pago.'],
  acctLookupTitle: ['Account Lookup', 'Búsqueda de cuenta'],
  acctLookupSub: ['Spectrum Account Number and billing ZIP Code.', 'Número de cuenta de Spectrum y código postal de facturación.'],
  captured: ['First Name, Last Name and ZIP Code are captured for the payment — only the Account Number is used for lookup.', 'El nombre, apellido y código postal se registran para el pago; solo el número de cuenta se usa para la búsqueda.'],
  gateHint: ['To search, enter', 'Para buscar, ingrese'],
  gAcct: ['a 16-digit Account Number', 'un número de cuenta de 16 dígitos'], gFirst: ['First Name', 'el nombre'], gLast: ['Last Name', 'el apellido'], gZip: ['a 5-digit ZIP Code', 'un código postal de 5 dígitos'],
  prodSel: ['Product Selection', 'Selección de producto'], selectProduct: ['Select Product', 'Seleccionar producto'], selectPh: ['Select a product', 'Seleccione un producto'],
  selectProductSub: ['Eligible products for this account. Tap a product to select it.', 'Productos elegibles para esta cuenta. Toque un producto para seleccionarlo.'],
  rangeAmt: ['Range amount', 'Monto variable'], variableFee: ['Variable fee', 'Cargo variable'], min: ['Min', 'Mín'], max: ['Max', 'Máx'],
  prodSub: ['Eligible payment products for account {a}.', 'Productos de pago elegibles para la cuenta {a}.'],
  amountToPay: ['Amount to Pay', 'Monto a pagar'], amtSub: ['Pick the minimum or maximum, or enter another amount.', 'Elija el mínimo o el máximo, o ingrese otro monto.'], amtSubFixed: ['This product has a fixed amount.', 'Este producto tiene un monto fijo.'],
  minimum: ['Minimum', 'Mínimo'], maximum: ['Maximum', 'Máximo'], otherAmount: ['Other amount', 'Otro monto'], fixedAmount: ['Fixed amount', 'Monto fijo'],
  enterAmount: ['Enter Amount', 'Ingrese el monto'], minAmt: ['Min amount', 'Monto mínimo'], maxAmt: ['Max amount', 'Monto máximo'],
  between: ['Value must be between {min} and {max}.', 'El valor debe estar entre {min} y {max}.'],
  purchase: ['Purchase Details', 'Detalles de compra'], saleType: ['Sale Type', 'Tipo de venta'], svcPayment: ['Service Payment', 'Pago de servicio'],
  planName: ['Plan Name', 'Nombre del plan'], payment: ['Payment', 'Pago'], fee: ['Fee', 'Cargo'], total: ['Total Payment', 'Pago total'],
  noItems: ['No Items in Cart', 'No hay artículos en el carrito'], account: ['Account', 'Cuenta'],
  mustRead: ['Read aloud to customer', 'Debe leerse en voz alta al cliente'],
  p1: ['Payment may take up to 24 hours to post. (This is based on business days, may be more than 24 hours if a weekend or holiday.)', 'El pago puede tardar hasta 24 horas en aplicarse. (Se basa en días hábiles; puede tardar más de 24 horas en fin de semana o feriado.)'],
  p2: ['If your account is disconnected or suspended, please note payment posting guidelines to the Spectrum Biller which can delay restoral. You may call Spectrum direct or visit a full service Spectrum Store to make payment to avoid delays.', 'Si su cuenta está desconectada o suspendida, tenga en cuenta las pautas de aplicación de pagos del facturador de Spectrum, que pueden retrasar la restauración. Puede llamar directamente a Spectrum o visitar una tienda Spectrum de servicio completo para pagar y evitar retrasos.'],
  p3: ['Payment is final – it cannot be cancelled or reversed.', 'El pago es definitivo; no se puede cancelar ni revertir.'],
  p4: ['If any questions or issues with this payment after completes, please visit the store in which it was made.', 'Si tiene preguntas o problemas con este pago después de completarlo, visite la tienda donde lo realizó.'],
  agree: ['Customer agrees and accepts the cancellation policy', 'El cliente acepta la política de cancelación'],
  sendHint: ['To send to cart', 'Para enviar al carrito'], sPolicy: ['check the cancellation policy box', 'marque la casilla de la política de cancelación'], sTotal: ['Total Payment must be above $0.00', 'el pago total debe ser mayor a $0.00'],
  planHint: ['To continue, select a product and enter a valid amount', 'Para continuar, seleccione un producto e ingrese un monto válido'],
  reviewTitle: ['Review & send to cart', 'Revisar y enviar al carrito'], editAccount: ['Edit account', 'Editar cuenta'], customer: ['Customer', 'Cliente'],
  promo: ['Promo banner — content TBD', 'Banner promocional — contenido por definir'],
  adTitle: ['ACCESS DENIED', 'ACCESO DENEGADO'],
  ad1: ['You do not have permissions to access this application.', 'No tiene permisos para acceder a esta aplicación.'],
  ad2: ['Please contact customer care at 1-866-236-7733 to request permission to the application.', 'Comuníquese con atención al cliente al 1-866-236-7733 para solicitar permiso a la aplicación.'],
  aReq: ['Account Number is required', 'El número de cuenta es obligatorio'], aLen: ['Account number needs to be 16 digits long', 'El número de cuenta debe tener 16 dígitos'], aNum: ['Account number must contain only numbers', 'El número de cuenta solo debe contener números'],
  zReq: ['ZIP Code is required', 'El código postal es obligatorio'], zLen: ['ZIP Code must be exactly 5 digits', 'El código postal debe tener exactamente 5 dígitos'], zNum: ['ZIP Code must contain only numbers', 'El código postal solo debe contener números'],
  nReq: ['{f} is required', '{f} es obligatorio'], nBlank: ['{f} cannot be empty or contain only spaces', '{f} no puede estar vacío ni contener solo espacios'],
  nMin: ['{f} must be at least 2 characters long', '{f} debe tener al menos 2 caracteres'], nPat: ['{f} can only contain letters, spaces, hyphens, and apostrophes', '{f} solo puede contener letras, espacios, guiones y apóstrofos'],
  er1: ['Failed to fetch brand information. Error: {m}', 'No se pudo obtener la información de la marca. Error: {m}'],
  er2Unknown: ['An unknown error occurred', 'Ocurrió un error desconocido'],
  er3: ['Failed to fetch security settings. Error: {m}', 'No se pudo obtener la configuración de seguridad. Error: {m}'],
  er4: ["The item '{i}' is already in your shopping cart. Please complete the current transaction or remove the item before adding it again.", "El artículo '{i}' ya está en su carrito. Complete la transacción actual o elimine el artículo antes de agregarlo nuevamente."],
  er5: ['Payment failed. Error: {e}', 'El pago falló. Error: {e}'],
  e401: ['401 Unauthorized — session expired. Redirecting to sign-in (VITE_APP_SIGN_IN_URL).', '401 No autorizado — sesión expirada. Redirigiendo al inicio de sesión (VITE_APP_SIGN_IN_URL).'],
  ldBoot: ['Loging in into our system ...', 'Loging in into our system ...'],
  ldLookup: ['Loading... Looking up order ...Please wait', 'Cargando... Buscando la orden ...Espere'],
  ldCart: ['Performing Order Payment.', 'Performing Order Payment.'],
};

const spMoney = (v) => '$' + (Number(v) || 0).toFixed(2);

Object.assign(window, { SP_BRAND, SP_MOCK_FORM, SP_LOOKUP, SP_LOOKUP_DETAIL, SP_ERR, SP_ENV, SP_TWEAK_DEFAULTS, SP_T, spMoney });
