// Ultra Mobile Quick Pay — mock data (verbatim from spec "Mock data") + copy.

const UQ_BRAND = {
  "brandName": "Ultra Mobile",
  "brandId": 427,
  "logoUrl": "",
  "country": { "id": 1 },
  "serviceName": "Ultra Mobile",
  "branchOperations": [
    { "id": 91, "name": "Lookup", "categoryType": 0, "categoryTypeString": "Lookup" },
    { "id": 92, "name": "Make Payment", "categoryType": 1, "categoryTypeString": "MakePayment" }
  ]
};

const UQ_LOOKUP = {
  A: {
    "customer": {
      "customerName": "Jane Doe",
      "phoneNumber": "1111111111",
      "customerBalance": "12.50",
      "customerActive": "true",
      "currentPlanName": "Ultra 30-Day Unlimited",
      "subscriptionPlanPaidStatus": "Paid",
      "userState": "Active"
    },
    "plan": { "planName": "Ultra 30-Day Unlimited", "planCost": "49.00", "planState": "Active" },
    "eligibleProducts": [
      { "name": "Ultra Wallet Top-Up", "productCode": "ULTRA-WALLET", "productID": 5012,
        "minValue": 5, "maxValue": 200, "isFixedAmount": false, "isFeeVariable": true, "fee": 0 },
      { "name": "Ultra 30-Day Unlimited", "productCode": "ULTRA-30-UNL", "productID": 5013,
        "minValue": 49, "maxValue": 49, "isFixedAmount": true, "isFeeVariable": false, "fee": 1.99 },
      { "name": "Ultra International Add-On", "productCode": "ULTRA-INTL", "productID": 5014,
        "minValue": 10, "maxValue": 50, "isFixedAmount": false, "isFeeVariable": false, "fee": 0.99 }
    ],
    "message": null,
    "notices": [
      "Plan renews on 11/02/2026.",
      "Auto-renew is disabled for this subscriber.",
      "International credit balance is low.",
      "Subscriber has a pending port-in request; contact support if the payment fails."
    ]
  },
  B: {
    "customer": {
      "customerName": null,
      "phoneNumber": "2222222222",
      "customerBalance": null,
      "customerActive": null,
      "currentPlanName": null,
      "subscriptionPlanPaidStatus": null,
      "userState": null
    },
    "plan": { "planName": null, "planCost": null, "planState": null },
    "eligibleProducts": [
      { "name": "Ultra 15-Day Plan", "productCode": "ULTRA-15", "productID": 5020,
        "minValue": 25, "maxValue": 25, "isFixedAmount": true, "isFeeVariable": false, "fee": 0 }
    ],
    "message": null,
    "notices": []
  },
  C: {
    "customer": { "customerName": null, "phoneNumber": "3333333333", "customerBalance": "0",
      "customerActive": "false", "currentPlanName": null, "subscriptionPlanPaidStatus": null, "userState": "Suspended" },
    "plan": { "planName": null, "planCost": null, "planState": null },
    "eligibleProducts": [],
    "message": null,
    "notices": []
  },
  D: {
    "customer": {
      "customerName": null,
      "phoneNumber": "4444444444",
      "customerBalance": null,
      "customerActive": null,
      "currentPlanName": "Ultra 30-Day Unlimited",
      "subscriptionPlanPaidStatus": "Unpaid",
      "userState": "Active"
    },
    "plan": { "planName": "Ultra 30-Day Unlimited", "planCost": "29.00", "planState": "Active" },
    "eligibleProducts": [
      { "name": "Ultra 30-Day Unlimited", "productCode": "ULTRA-30-UNL-PROMO", "productID": 5030,
        "minValue": 26, "maxValue": 26, "isFixedAmount": true, "isFeeVariable": false, "fee": 1.99 }
    ],
    "message": null,
    "notices": ["Promo price applied for this renewal."]
  },
};

// Error body shape read on any failure: { detail } — Ultra's own message is passed through.
const UQ_ERROR = { "detail": "Subscriber account is suspended. Contact Ultra Mobile support." };

const UQ_FEE = 2.49;

const UQ_HISTORY = [
  {
    "traxProductActionId": 880101, "transactionId": "RT2-000123456", "remoteTransactionId": "UM-77812",
    "traxHeaderId": 990011, "traxDate": "2026-10-01T14:22:00", "traxDateString": "10/01/2026 02:22 PM",
    "productCode": "ULTRA-30-UNL", "productName": "Ultra 30-Day Unlimited",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$50.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "October 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash"
  },
  { "traxProductActionId": 880102, "transactionId": "RT2-000123399", "remoteTransactionId": "UM-77790",
    "traxHeaderId": 990010, "traxDate": "2026-09-02T11:05:00", "traxDateString": "09/02/2026 11:05 AM",
    "productCode": "ULTRA-30-UNL", "productName": "Ultra 30-Day Unlimited",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$50.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "September 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880103, "transactionId": "RT2-000123311", "remoteTransactionId": "UM-77755",
    "traxHeaderId": 990009, "traxDate": "2026-08-18T16:40:00", "traxDateString": "08/18/2026 04:40 PM",
    "productCode": "ULTRA-WALLET", "productName": "Ultra Wallet Top-Up",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$22.49", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "August 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880104, "transactionId": "RT2-000123287", "remoteTransactionId": "UM-77731",
    "traxHeaderId": 990008, "traxDate": "2026-08-03T10:12:00", "traxDateString": "08/03/2026 10:12 AM",
    "productCode": "ULTRA-30-UNL", "productName": "Ultra 30-Day Unlimited",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$50.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "August 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880105, "transactionId": "RT2-000123204", "remoteTransactionId": "UM-77702",
    "traxHeaderId": 990007, "traxDate": "2026-07-21T13:28:00", "traxDateString": "07/21/2026 01:28 PM",
    "productCode": "ULTRA-INTL", "productName": "Ultra International Add-On",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$15.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "July 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880106, "transactionId": "RT2-000123150", "remoteTransactionId": "UM-77688",
    "traxHeaderId": 990006, "traxDate": "2026-07-04T09:47:00", "traxDateString": "07/04/2026 09:47 AM",
    "productCode": "ULTRA-30-UNL", "productName": "Ultra 30-Day Unlimited",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$50.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "July 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880107, "transactionId": "RT2-000123092", "remoteTransactionId": "UM-77650",
    "traxHeaderId": 990005, "traxDate": "2026-06-19T15:03:00", "traxDateString": "06/19/2026 03:03 PM",
    "productCode": "ULTRA-WALLET", "productName": "Ultra Wallet Top-Up",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$42.49", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "June 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880108, "transactionId": "RT2-000123011", "remoteTransactionId": "UM-77611",
    "traxHeaderId": 990004, "traxDate": "2026-06-05T12:21:00", "traxDateString": "06/05/2026 12:21 PM",
    "productCode": "ULTRA-30-UNL", "productName": "Ultra 30-Day Unlimited",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$50.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "June 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880109, "transactionId": "RT2-000122950", "remoteTransactionId": "UM-77580",
    "traxHeaderId": 990003, "traxDate": "2026-05-22T17:55:00", "traxDateString": "05/22/2026 05:55 PM",
    "productCode": "ULTRA-INTL", "productName": "Ultra International Add-On",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$25.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "May 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880110, "transactionId": "RT2-000122877", "remoteTransactionId": "UM-77542",
    "traxHeaderId": 990002, "traxDate": "2026-05-06T10:36:00", "traxDateString": "05/06/2026 10:36 AM",
    "productCode": "ULTRA-30-UNL", "productName": "Ultra 30-Day Unlimited",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$50.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "May 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880111, "transactionId": "RT2-000122803", "remoteTransactionId": "UM-77509",
    "traxHeaderId": 990001, "traxDate": "2026-04-20T14:09:00", "traxDateString": "04/20/2026 02:09 PM",
    "productCode": "ULTRA-WALLET", "productName": "Ultra Wallet Top-Up",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$12.49", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "April 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" },
  { "traxProductActionId": 880112, "transactionId": "RT2-000122741", "remoteTransactionId": "UM-77477",
    "traxHeaderId": 990000, "traxDate": "2026-04-04T11:50:00", "traxDateString": "04/04/2026 11:50 AM",
    "productCode": "ULTRA-30-UNL", "productName": "Ultra 30-Day Unlimited",
    "brandID": 427, "brandName": "Ultra Mobile", "brandLogo": "", "branchId": 3021,
    "total": "$50.99", "paymentMethodDescription": "Cash", "accountId": "1111111111",
    "userName": "agent01", "serviceName": "Ultra Mobile", "canPrint": true, "canCancel": false,
    "dateHeader": "April 2026", "wasCancelled": false, "branchTimeZone": "Eastern Standard Time",
    "paymentType": "Cash" }
];

// Test numbers → lookup scenario (typed number drives the scenario; also shown in the Flows cog).
const UQ_TEST_NUMBERS = { A: '1111111111', B: '2222222222', C: '3333333333', D: '4444444444' };

const UQ_RECEIPT = "ULTRA MOBILE\r\nStore 3021\r\nPhone: (111) 111-1111\r\nProduct: Ultra 30-Day Unlimited\r\nAmount: $49.00\r\nFee: $1.99\r\nTotal: $50.99\r\nConf: RT2-000123456";

// Deep-link Amount tweak → value passed as `Amount` (clamped against eligibleProducts[0]).
const UQ_CART_LOGIN = { username: 'malvarez', password: 'qpay1234' }; // mock credentials for the Add to Cart login check
const UQ_DL_AMOUNT = { within: 20, above: 250, below: 2, nan: NaN };

const UQ_TWEAK_DEFAULTS = {
  invoiceFlag: false, clover: false,
  entry: 'manual', dlAmount: 'within', dlSource: 'empty',
  lookup: 'A', notices: '4+', productType: 'variable',
  fee: 'success', history: 'rows', cart: 'success', savedLookup: 'valid', cartAuth: 'creds',
};

// Copy — EN from legacy locale / spec; ES supplied for the es locale.
const UQ_T = {
  title: ['Quick Pay', 'Pago Rápido'],
  subPhone: ['Look up an Ultra Mobile subscriber', 'Busque un suscriptor de Ultra Mobile'],
  subPay: ['Select product and amount', 'Seleccione producto y monto'],
  subReview: ['Review, read the policy, send to cart', 'Revise, lea la política y envíe al carrito'],
  stCarrier: ['CARRIER', 'OPERADOR'], stPhone: ['PHONE', 'TELÉFONO'], stPay: ['PAY', 'PAGAR'], stProduct: ['PRODUCT', 'PRODUCTO'], stReview: ['REVIEW', 'REVISAR'],
  enterNum: ['Enter Wireless Number', 'Ingrese el número inalámbrico'],
  confirmNum: ['Confirm Wireless Number', 'Confirme el número inalámbrico'],
  v1: ['Wireless Number is required', 'El número inalámbrico es obligatorio'],
  v2: ['Wireless Number must be valid', 'El número inalámbrico debe ser válido'],
  v11: ['Confirmation number is required', 'El número de confirmación es obligatorio'],
  v12: ["Wireless Numbers don't match", 'Los números inalámbricos no coinciden'],
  reenter: ["Re-enter the number to confirm it's correct.", 'Vuelva a ingresar el número para confirmarlo.'],
  demoNotFound: ['(Demo: a number ending in 0000 returns “not found”.)', '(Demo: un número que termina en 0000 no se encuentra.)'],
  mismatchTitle: ["Numbers don't match", 'Los números no coinciden'],
  notFoundTitle: ['Account not found', 'Cuenta no encontrada'],
  lookupFailedTitle: ['Lookup failed', 'La búsqueda falló'],
  notFoundBody: ['Account not found, please try again.', 'Cuenta no encontrada, intente de nuevo.'],
  subscriberLookup: ['Subscriber Lookup', 'Búsqueda de suscriptores'],
  subscriberDetails: ['Subscriber Details', 'Datos del suscriptor'],
  phoneNumber: ['Phone Number', 'Número de teléfono'],
  planName: ['Subscriber Plan Name', 'Nombre del plan del suscriptor'],
  subStatus: ['Subscriber Status', 'Estado del suscriptor'],
  renewal: ['Next Month Renewal Status', 'Estado de renovación del próximo mes'],
  notices: ['Notices', 'Avisos'], noNotices: ['No Notices', 'Sin avisos'],
  showMore: ['Show More', 'Mostrar más'], showLess: ['Show Less', 'Mostrar menos'],
  productSelection: ['Product Selection', 'Selección de producto'],
  selectProduct: ['Select Product', 'Seleccione el producto'],
  selectProductSub: ['Eligible products for this subscriber. Tap a product to select it.', 'Productos elegibles para este suscriptor. Toque un producto para seleccionarlo.'],
  rangeAmt: ['Range amount', 'Monto variable'], variableFee: ['Variable fee', 'Cargo variable'], min: ['Min', 'Mín'], max: ['Max', 'Máx'],
  enterAmount: ['Enter Amount', 'Ingrese el monto'],
  amountToPay: ['Amount to pay', 'Monto a pagar'], minimum: ['Minimum', 'Mínimo'], maximum: ['Maximum', 'Máximo'], otherAmount: ['Other amount', 'Otro monto'], fixedAmount: ['Fixed amount', 'Monto fijo'],
  minAmt: ['Min amount', 'Monto mínimo'], maxAmt: ['Max amount', 'Monto máximo'],
  between: ['Value must be between {min} and {max}.', 'El valor debe estar entre {min} y {max}.'],
  purchaseDetails: ['Purchase Details', 'Detalles de la compra'],
  selectedProduct: ['Selected Product', 'Producto seleccionado'],
  payment: ['Payment', 'Pago'], fee: ['Fee', 'Cargo'], totalPayment: ['Total Payment', 'Pago total'],
  noItems: ['No Items in Cart', 'No hay artículos en el carrito'],
  mustRead: ['Must read out loud to the customer', 'Debe leerse en voz alta al cliente'],
  policy: ['All sales are final. No cancellation or refunds will be accepted after processing payment.', 'Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después de procesar el pago.'],
  agree: ['Customer agrees and Accept the cancellation policy', 'El cliente está de acuerdo y acepta la política de cancelación'],
  paymentHistory: ['Payment History', 'Historial de pagos'],
  histHint: ['View past payments for this number and print a receipt copy.', 'Vea los pagos anteriores de este número e imprima una copia del recibo.'],
  sendToCart: ['Add to Cart', 'Agregar al carrito'],
  authTitle: ['Confirm Payment', 'Confirmar pago'], authBody: ['Please Enter Username and Password', 'Ingrese usuario y contraseña'],
  username: ['Username', 'Usuario'], password: ['Password', 'Contraseña'], showPwd: ['Show password', 'Mostrar contraseña'], hidePwd: ['Hide password', 'Ocultar contraseña'],
  authBad: ['Username or password is incorrect.', 'El usuario o la contraseña son incorrectos.'],
  authCancel: ['Cancel', 'Cancelar'], authSubmit: ['Submit', 'Enviar'], verifying: ['Verifying…', 'Verificando…'],
  cancelOrder: ['Cancel Order', 'Cancelar pedido'],
  continue: ['Continue', 'Continuar'],
  colDate: ['Date & Time EST', 'Fecha y hora EST'], colBrand: ['Brand', 'Marca'], colProduct: ['Product', 'Producto'],
  colTotal: ['Total Amount', 'Monto total'], colConf: ['Qpay Conf. ID', 'ID de conf. Qpay'], colAction: ['Action', 'Acción'],
  noData: ['No data available', 'No hay datos disponibles'],
  printFor: ['Print receipt for {id}', 'Imprimir recibo de {id}'],
  receiptTitle: ['Ultra Mobile Receipt', 'Recibo de Ultra Mobile'],
  close: ['Close', 'Cerrar'],
  deepBanner: ['Prefilled from portal — product and amount locked', 'Precargado desde el portal — producto y monto bloqueados'],
  deepBannerDesc: ['This payment was launched from an external link, so the product and amount can\u2019t be edited here. Start over to choose a different product or amount.', 'Este pago se inició desde un enlace externo, por lo que el producto y el monto no se pueden editar aquí. Comience de nuevo para elegir un producto o monto diferente.'],
  whyAck: ['Tick the cancellation policy checkbox to enable Add to Cart.', 'Marque la casilla de la política de cancelación para habilitar Agregar al carrito.'],
  whyAmt: ['Total Payment must be greater than $0.00.', 'El pago total debe ser mayor que $0.00.'],
  v10: ['Product not found in eligible products', 'Producto no encontrado en los productos elegibles'],
  noProdBody: ['This Ultra Mobile number has no products available for Quick Pay right now. Start over to look up a different number.', 'Este número de Ultra Mobile no tiene productos disponibles para Pago Rápido. Comience de nuevo para buscar otro número.'],
  startOver: ['Start Over', 'Comenzar de nuevo'],
  lookupExpired: ['Lookup expired — please look up the subscriber again.', 'La búsqueda expiró — busque al suscriptor de nuevo.'],
  feeFail: ['Product Fee failed. Error: {detail}', 'Falló el cargo del producto. Error: {detail}'],
};

Object.assign(window, { UQ_BRAND, UQ_LOOKUP, UQ_ERROR, UQ_FEE, UQ_HISTORY, UQ_RECEIPT, UQ_DL_AMOUNT, UQ_CART_LOGIN, UQ_TWEAK_DEFAULTS, UQ_T });
