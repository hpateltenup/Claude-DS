// Data for the POS — carriers, plans, services, translations

const t = {
  en: {
    appTitle: 'QPAY POS',
    home: 'Home', sales: 'Sales', customers: 'Customers', reports: 'Reports', settings: 'Settings',
    store: 'Miami — Little Havana #024',
    cashier: 'Cashier',
    shift: 'Shift',
    branch: 'Branch',
    online: 'Online',
    searchPh: 'Search services, customers, transactions…',
    ordersTitle: 'Orders',
    ordersDesc: 'Finalize in-progress activations',
    servicesTitle: 'Services',
    servicesSub: 'Wireless prepaid services',
    carriersLabel: 'Carriers',
    refillTitle: 'Quick Pay',
    refillDesc: 'Recharge an active prepaid line',
    quickPaymentTitle: 'Quick Payment',
    quickPaymentDesc: 'Pay toward an active prepaid balance',
    activationTitle: 'New Activation',
    activationDesc: 'Activate a SIM or eSIM',
    bulkActivationTitle: 'Bulk Activation',
    bulkActivationDesc: 'Activate multiple SIMs in one batch',
    accountLookupTitle: 'Account Lookup',
    accountLookupDesc: 'Find a customer, line, or transaction',
    accountLookupSub: 'Find a customer by phone number',
    alPhoneLabel: 'Phone number',
    alBeginVerify: 'Begin verification',
    alMatchedLine: 'Matched line',
    alNumber: 'Number',
    alAcctDetails: 'Account details',
    alHiddenDetail: 'Hidden until verified',
    alStatus: 'Status',
    alActive: 'Active',
    alNotFound: 'Account not found',
    alNotFoundSub: 'No active prepaid line matches this number. Check the digits and try again.',
    alStepLookup: 'PHONE', alStepId: 'ID', alStepIdentity: 'IDENTITY', alStepCpni: 'CPNI', alStepAccount: 'ACCOUNT',
    alStepCarrier: 'CARRIER',
    alSelectCarrier: 'Select carrier',
    alCarrierPick: 'Pick the carrier for this account.',
    alPrepaidService: 'Prepaid service',
    alServicePayment: 'Service Payment',
    alIdTitle: 'Present government ID',
    alIdSub: 'Visually inspect a valid photo ID',
    alCopyId: 'For the protection of your identity and account, we need to visually inspect a valid government-issued photo ID. May I see your ID, please?',
    alAck: 'I have read this information to the customer.',
    alIdYes: 'Yes, ID presented',
    alIdNo: 'No ID available',
    alIdentityTitle: 'Validate customer identity',
    alIdentitySub: 'Confirm the ID matches the account owner',
    alValidate: 'Visually inspect the government ID and confirm the name on the ID matches the account owner below.',
    alOwner: 'Account owner',
    alIdentityYes: 'Yes, ID matched',
    alIdentityNo: 'Does not match',
    alCpniTitle: 'CPNI attestation',
    alCpniSub: 'Customer consent for this interaction',
    alCopyCpni: 'Under federal privacy law, it is your right and our duty to protect your account information. May I use your account information during this visit to discuss other products and services? Your decision will not affect your service.',
    alCpniYes: 'Yes, consent granted',
    alCpniNo: 'Consent denied',
    alAccountTitle: 'Account',
    alAccountSub: 'Identity verified for this interaction',
    alVerified: 'Identity & CPNI consent confirmed',
    alBalanceDue: 'Balance due',
    alDue: 'Due',
    alDeviceLine: 'Device & line',
    alDevice: 'Device',
    alOs: 'Operating system',
    alSim: 'SIM',
    alPlanName: 'Plan name',
    alPlanCode: 'Plan code',
    alMonthlyRate: 'Monthly rate',
    alRenews: 'Renews',
    alChangePlan: 'Change plan',
    alPlan: 'Plan',
    alRefill: 'Refill / add plan',
    alVerification: 'Verification',
    alVerificationSub: 'Could not be completed',
    alFailTitle: 'Identity not verified',
    alFailBody: 'Account access is blocked for this interaction. No customer information can be displayed.',
    alFailHint: 'Ask the customer to contact care, or restart once a valid matching ID is presented.',
    alReasonLabel: 'Reason',
    alReasonNoId: 'No government ID was presented.',
    alReasonNoMatch: 'ID does not match the account owner.',
    alReasonNoCpni: 'Customer denied CPNI consent for this interaction.',
    alConsentDeniedTitle: 'Customer consent denied',
    alConsentDeniedBody: 'Since consent was denied, you should not use information about this customer’s wireless services to market third-party products or services to them.',
    alOk: 'Ok',
    alStartOver: 'Start over',
    alClose: 'Close',
    alNameTitle: 'Validate customer name',
    alNameSub: 'Determine whether the name is fictitious or the legal name',
    alNameInstruction: 'The ID did not match. Determine whether the customer’s name below is fictitious or is their legal name, then choose how to proceed.',
    alNameLegalNote: 'If the name appears to be the customer’s legal name and does not match the ID provided, you MUST select “Name does not match.”',
    alNameFictitiousNote: 'If the name is clearly fictitious (e.g. “John DBA”), an abbreviated name (e.g. “John A.”), or no name is present, you MUST send a one-time PIN to validate the customer’s identity.',
    alNameNo: 'Name does not match',
    alSendPin: 'Send 1-time PIN',
    alReasonNoName: 'Customer name does not match the ID provided.',
    alPinTitle: 'PIN verification',
    alPinSub: 'Verify the customer with a one-time PIN',
    alPinSent: 'One-time PIN sent by text to',
    alPinAsk: 'Ask the customer to read back the 6-digit PIN, then enter it below.',
    alPinResent: 'A new one-time PIN has been sent.',
    alPinLabel: 'Enter PIN',
    alPinSubmit: 'Submit PIN received',
    alPinResend: 'Resend PIN',
    cpSelectTitle: 'Select new plan',
    cpSelectSub: 'Choose the new plan for this line',
    cpAvailable: 'Available plans',
    cpStepPlan: 'PLAN', cpStepConfirm: 'CONFIRM', cpStepTerms: 'TERMS',
    cpStepVerify: 'VERIFY',
    cpStepChange: 'CHANGE', cpStepPay: 'PAY',
    cpTagPopular: 'Most popular', cpTagBest: 'Best value', cpTagCurrent: 'Current plan',
    cpCurrentLine: 'This line’s current plan',
    cpMore: 'More...',
    cpContinue: 'Continue',
    cpKeep: 'No, keep current plan',
    cpConfirmTitle: 'Change plan confirmation',
    cpConfirmSub: 'Confirm the switch before adding it to the cart',
    cpComparison: 'Plan comparison',
    cpCurrentPlan: 'Current plan', cpNewPlan: 'New plan',
    cpDiscTitle: 'Change plan disclaimer',
    cpDiscSub: 'Read the disclaimer, then add the plan change to the cart',
    cpDisclaimer: 'We recommend waiting until the day before the current plan expires to change plans, to avoid losing service. Payment for the new plan is due immediately, and any remaining data and time in the billing cycle will be permanently lost. Stream Saver will be turned on for eligible plans. Continued use of the service constitutes acceptance of the carrier’s Consumer Service Agreement, including dispute resolution by arbitration.',
    cpDiscAck: 'I have read this disclaimer to the customer.',
    cpDueToday: 'Due today',
    cpChangeLine: 'change plan',
    cpAddToCart: 'Add change to cart',
    cpServicePayment: 'Change Plan',
    cpPlanDetails: 'Plan details',
    cpIncluded: "What's included",
    cpData: 'Data', cpHotspot: 'Hotspot', cpTalk: 'Talk', cpText: 'Text', cpIntl: "Int'l", cp5g: '5G', cpTerm: 'Term',
    pinTitle: 'PIN / Voucher',
    pinDesc: 'Print carrier PINs & vouchers',
    addonsTitle: 'Add-ons',
    addonsDesc: 'Add or remove roaming packs',
    simSwapTitle: 'SIM Swap',
    simSwapDesc: 'Move a number to a new SIM or eSIM',
    addLineTitle: 'Add Line',
    addLineDesc: 'Add a new line to an existing account',
    planChangeTitle: 'Change Plan',
    planChangeDesc: 'Upgrade or switch plan',
    numberChangeTitle: 'Number Change',
    numberChangeDesc: 'Assign the customer a new phone number',
    unlockTitle: 'Device Unlock',
    unlockDesc: 'Carrier unlock request',
    simTitle: 'SIM / eSIM',
    simDesc: 'Sell blank SIM or eSIM QR',
    cartEmpty: 'No services yet',
    cartEmptySub: 'Pick a service above to start a sale.',
    cart: 'Cart',
    subtotal: 'Subtotal',
    fees: 'Carrier fees',
    tax: 'Tax',
    total: 'Total',
    charge: 'Charge',
    clear: 'Clear',
    remove: 'Remove',
    enterPhone: 'Enter phone number',
    customer: 'Customer',
    carrierLabel: 'Carrier',
    lineStatus: 'Line status',
    selectPlan: 'Select a refill amount',
    continue: 'Continue',
    back: 'Back',
    payment: 'Payment',
    cash: 'Cash', card: 'Card', qr: 'QR Pay', tap: 'Tap to pay',
    amountDue: 'Amount due',
    tendered: 'Amount tendered',
    change: 'Change due',
    quickAmts: 'Quick amounts',
    presentCard: 'Present card',
    presentCardSub: 'Insert, tap, or swipe on the terminal',
    completeSale: 'Complete sale',
    paymentSuccess: 'Payment approved',
    paymentSuccessSub: 'Receipt is ready to print or send',
    reference: 'Reference',
    printReceipt: 'Print',
    emailReceipt: 'Email',
    newSale: 'New sale',
    pinHeader: 'Refill PIN',
    step: 'STEP',
    of: 'OF',
    actStep1: 'SIM & DEVICE',
    actStep2: 'NUMBER',
    actStep3: 'PLAN',
    actStep4: 'CUSTOMER',
    actStep5: 'REVIEW',
    billPayTitle: 'Bill Pay',
    billPayDesc: 'Pay 1,000+ utility & service billers',
    comingSoon: 'Coming Soon',
    hubHelper: 'Choose a service to start a transaction for this carrier.',
    hubMostUsed: 'Most used',
    hubSelectService: 'Select service',
    ctxScopedTo: 'Carrier',
    ctxChange: 'Change carrier',
    billPaySearchPh: 'Search 1,000+ billers — by name or category',
    billPayRecent: 'Recent billers',
    billPayAll: 'All billers',
    billPayCategoryAll: 'All',
    billPayAccountLabel: 'Account number',
    billPayAccountPh: 'Enter customer account number',
    billPayLookup: 'Look up account',
    billPayAccountFound: 'Account found',
    billPayBalanceDue: 'Balance due',
    billPayDueDate: 'Due date',
    billPayCustomerName: 'Account holder',
    billPayAmount: 'Payment amount',
    billPayPayFull: 'Pay full balance',
    billPayPayMin: 'Minimum',
    billPayPayCustom: 'Other amount',
    billPayConvenienceFee: 'Convenience fee',
    billPayReview: 'Review payment',
    billPayAddToCart: 'Add to cart',
    invTitle: 'Inventory',
    invDesc: 'Stock, SKUs & shipments',
    invTabStock: 'My Inventory',
    invTabReceive: 'Receive',
    invTabSkus: 'SKUs',
    invSearchPh: 'Search by SKU code, name, UPC, or serial…',
    invAddSku: 'Add SKU',
    invReceive: 'Receive stock',
    invAdjust: 'Adjust',
    invHistory: 'History',
    invDeactivate: 'Deactivate',
    invFilterAll: 'All categories',
    invFilterActive: 'Active', invFilterInactive: 'Inactive', invFilterArchived: 'Archived',
    invColCode: 'SKU code', invColName: 'Description', invColCat: 'Category', invColCost: 'Cost', invColMinPrice: 'Min price', invColUpc: 'UPC', invColCarrier: 'Carrier', invColColor: 'Color', invColQty: 'On hand', invColValue: 'Value', invColStatus: 'Status', invColAction: 'Action',
    invKpiSkus: 'Active SKUs', invKpiOnHand: 'Units on hand', invKpiValue: 'Stock value', invKpiLow: 'Low stock', invKpiSerialized: 'Serialized',
    invSerialized: 'Serialized', invNonRev: 'Non-revenue', invDiscount: 'Discountable',
    invStatusActive: 'Active', invStatusInactive: 'Inactive',
    invStockHealthy: 'Healthy', invStockLow: 'Low', invStockOut: 'Out',
    invSerial: 'Serial', invImei: 'IMEI', invIccid: 'ICCID',
    invEmptySerials: 'Scan or paste serials below — one per line.',
    invShipmentRef: 'Shipment / PO #',
    invSupplier: 'Supplier',
    invQtyReceived: 'Qty received',
    invUnitCost: 'Unit cost',
    invConfirmReceive: 'Confirm receipt',
    invNewSku: 'New SKU',
    invEditSku: 'Edit SKU',
    invSaveSku: 'Save SKU',
    invAdjustQty: 'Adjust quantity',
    invAdjustReason: 'Reason',
    invConfirmAdjust: 'Save adjustment',
  },
  es: {
    appTitle: 'QPAY POS',
    home: 'Inicio', sales: 'Ventas', customers: 'Clientes', reports: 'Informes', settings: 'Ajustes',
    store: 'Miami — Little Havana #024',
    cashier: 'Cajero',
    shift: 'Turno',
    branch: 'Sucursal',
    online: 'En línea',
    searchPh: 'Buscar servicios, clientes, transacciones…',
    ordersTitle: 'Órdenes',
    ordersDesc: 'Finalizar activaciones en curso',
    servicesTitle: 'Servicios',
    servicesSub: 'Servicios prepago inalámbricos',
    carriersLabel: 'Operadores',
    refillTitle: 'Pago Rápido',
    refillDesc: 'Recargar una línea prepago activa',
    quickPaymentTitle: 'Pago de Servicio',
    quickPaymentDesc: 'Pagar el saldo de una línea prepago activa',
    activationTitle: 'Nueva Activación',
    activationDesc: 'Activar un SIM o eSIM',
    bulkActivationTitle: 'Activación Masiva',
    bulkActivationDesc: 'Activar varios SIMs en un lote',
    accountLookupTitle: 'Buscar Cuenta',
    accountLookupDesc: 'Buscar cliente, línea o transacción',
    accountLookupSub: 'Buscar un cliente por número de teléfono',
    alPhoneLabel: 'Número de teléfono',
    alBeginVerify: 'Iniciar verificación',
    alMatchedLine: 'Línea encontrada',
    alNumber: 'Número',
    alAcctDetails: 'Detalles de la cuenta',
    alHiddenDetail: 'Oculto hasta verificar',
    alStatus: 'Estado',
    alActive: 'Activa',
    alNotFound: 'Cuenta no encontrada',
    alNotFoundSub: 'Ninguna línea prepago activa coincide con este número. Verifique los dígitos e intente de nuevo.',
    alStepLookup: 'TELÉFONO', alStepId: 'ID', alStepIdentity: 'IDENTIDAD', alStepCpni: 'CPNI', alStepAccount: 'CUENTA',
    alStepCarrier: 'OPERADOR',
    alSelectCarrier: 'Seleccionar operador',
    alCarrierPick: 'Elija el operador de esta cuenta.',
    alPrepaidService: 'Servicio prepago',
    alServicePayment: 'Pago de servicio',
    alIdTitle: 'Presentar identificación oficial',
    alIdSub: 'Inspeccione visualmente una identificación válida con foto',
    alCopyId: 'Para proteger su identidad y su cuenta, debemos inspeccionar visualmente una identificación oficial vigente con foto. ¿Me permite ver su identificación, por favor?',
    alAck: 'He leído esta información al cliente.',
    alIdYes: 'Sí, ID presentada',
    alIdNo: 'Sin ID disponible',
    alIdentityTitle: 'Validar identidad del cliente',
    alIdentitySub: 'Confirme que la identificación coincide con el titular',
    alValidate: 'Inspeccione visualmente la identificación oficial y confirme que el nombre coincide con el titular de la cuenta a continuación.',
    alOwner: 'Titular de la cuenta',
    alIdentityYes: 'Sí, ID coincide',
    alIdentityNo: 'No coincide',
    alCpniTitle: 'Atestación CPNI',
    alCpniSub: 'Consentimiento del cliente para esta interacción',
    alCopyCpni: 'Conforme a la ley federal de privacidad, es su derecho y nuestro deber proteger la información de su cuenta. ¿Me permite usar la información de su cuenta durante esta visita para hablar de otros productos y servicios? Su decisión no afectará su servicio.',
    alCpniYes: 'Sí, consentimiento otorgado',
    alCpniNo: 'Consentimiento denegado',
    alAccountTitle: 'Cuenta',
    alAccountSub: 'Identidad verificada para esta interacción',
    alVerified: 'Identidad y consentimiento CPNI confirmados',
    alBalanceDue: 'Saldo a pagar',
    alDue: 'Vence',
    alDeviceLine: 'Dispositivo y línea',
    alDevice: 'Dispositivo',
    alOs: 'Sistema operativo',
    alSim: 'SIM',
    alPlanName: 'Nombre del plan',
    alPlanCode: 'Código del plan',
    alMonthlyRate: 'Tarifa mensual',
    alRenews: 'Renueva',
    alChangePlan: 'Cambiar plan',
    alPlan: 'Plan',
    alRefill: 'Recargar / agregar plan',
    alVerification: 'Verificación',
    alVerificationSub: 'No se pudo completar',
    alFailTitle: 'Identidad no verificada',
    alFailBody: 'El acceso a la cuenta está bloqueado para esta interacción. No se puede mostrar información del cliente.',
    alFailHint: 'Pida al cliente que contacte a atención al cliente, o reinicie cuando se presente una identificación válida que coincida.',
    alReasonLabel: 'Motivo',
    alReasonNoId: 'No se presentó identificación oficial.',
    alReasonNoMatch: 'La identificación no coincide con el titular de la cuenta.',
    alReasonNoCpni: 'El cliente denegó el consentimiento CPNI para esta interacción.',
    alConsentDeniedTitle: 'Consentimiento del cliente denegado',
    alConsentDeniedBody: 'Dado que se denegó el consentimiento, no debe usar la información sobre los servicios inalámbricos de este cliente para promocionarle productos o servicios de terceros.',
    alOk: 'Aceptar',
    alStartOver: 'Empezar de nuevo',
    alClose: 'Cerrar',
    alNameTitle: 'Validar nombre del cliente',
    alNameSub: 'Determine si el nombre es ficticio o es el nombre legal',
    alNameInstruction: 'La identificación no coincidió. Determine si el nombre del cliente a continuación es ficticio o es su nombre legal, y luego elija cómo continuar.',
    alNameLegalNote: 'Si el nombre parece ser el nombre legal del cliente y no coincide con la identificación presentada, DEBE seleccionar “El nombre no coincide”.',
    alNameFictitiousNote: 'Si el nombre es claramente ficticio (p. ej. “John DBA”), un nombre abreviado (p. ej. “John A.”) o no hay nombre, DEBE enviar un PIN de un solo uso para validar la identidad del cliente.',
    alNameNo: 'El nombre no coincide',
    alSendPin: 'Enviar PIN de un solo uso',
    alReasonNoName: 'El nombre del cliente no coincide con la identificación presentada.',
    alPinTitle: 'Verificación de PIN',
    alPinSub: 'Verifique al cliente con un PIN de un solo uso',
    alPinSent: 'PIN de un solo uso enviado por mensaje a',
    alPinAsk: 'Pida al cliente que lea el PIN de 6 dígitos y luego ingréselo a continuación.',
    alPinResent: 'Se ha enviado un nuevo PIN de un solo uso.',
    alPinLabel: 'Ingrese el PIN',
    alPinSubmit: 'Enviar PIN recibido',
    alPinResend: 'Reenviar PIN',
    cpSelectTitle: 'Seleccionar nuevo plan',
    cpSelectSub: 'Elija el nuevo plan para esta línea',
    cpAvailable: 'Planes disponibles',
    cpStepPlan: 'PLAN', cpStepConfirm: 'CONFIRMAR', cpStepTerms: 'TÉRMINOS',
    cpStepVerify: 'VERIFICAR',
    cpStepChange: 'CAMBIAR', cpStepPay: 'PAGAR',
    cpTagPopular: 'Más popular', cpTagBest: 'Mejor valor', cpTagCurrent: 'Plan actual',
    cpCurrentLine: 'El plan actual de esta línea',
    cpMore: 'Más...',
    cpContinue: 'Continuar',
    cpKeep: 'No, mantener plan actual',
    cpConfirmTitle: 'Confirmación de cambio de plan',
    cpConfirmSub: 'Confirme el cambio antes de agregarlo al carrito',
    cpComparison: 'Comparación de planes',
    cpCurrentPlan: 'Plan actual', cpNewPlan: 'Plan nuevo',
    cpDiscTitle: 'Aviso de cambio de plan',
    cpDiscSub: 'Lea el aviso, luego agregue el cambio de plan al carrito',
    cpDisclaimer: 'Recomendamos esperar hasta el día antes de que venza el plan actual para cambiar de plan, para evitar perder el servicio. El pago del nuevo plan vence de inmediato, y los datos y el tiempo restantes en el ciclo de facturación se perderán permanentemente. Stream Saver se activará para los planes elegibles. El uso continuo del servicio constituye la aceptación del Acuerdo de Servicio al Consumidor del operador, incluida la resolución de disputas por arbitraje.',
    cpDiscAck: 'He leído este aviso al cliente.',
    cpDueToday: 'A pagar hoy',
    cpChangeLine: 'cambio de plan',
    cpAddToCart: 'Agregar cambio al carrito',
    cpServicePayment: 'Cambio de Plan',
    cpPlanDetails: 'Detalles del plan',
    cpIncluded: 'Qué incluye',
    cpData: 'Datos', cpHotspot: 'Hotspot', cpTalk: 'Llamadas', cpText: 'Textos', cpIntl: 'Int’l', cp5g: '5G', cpTerm: 'Vigencia',
    pinTitle: 'PIN / Cupón',
    pinDesc: 'Imprimir PINs y cupones',
    addonsTitle: 'Complementos',
    addonsDesc: 'Agregue o quite paquetes de roaming',
    simSwapTitle: 'Cambio de SIM',
    simSwapDesc: 'Mover un número a un nuevo SIM o eSIM',
    addLineTitle: 'Agregar Línea',
    addLineDesc: 'Agregue una nueva línea a una cuenta existente',
    planChangeTitle: 'Cambiar Plan',
    planChangeDesc: 'Actualizar o cambiar plan',
    numberChangeTitle: 'Cambio de Número',
    numberChangeDesc: 'Asigne un nuevo número al cliente',
    unlockTitle: 'Desbloqueo',
    unlockDesc: 'Solicitud de desbloqueo',
    simTitle: 'SIM / eSIM',
    simDesc: 'Vender SIM o eSIM',
    cartEmpty: 'Sin servicios',
    cartEmptySub: 'Elige un servicio arriba para comenzar.',
    cart: 'Carrito',
    subtotal: 'Subtotal',
    fees: 'Cargos del operador',
    tax: 'Impuesto',
    total: 'Total',
    charge: 'Cobrar',
    clear: 'Vaciar',
    remove: 'Quitar',
    enterPhone: 'Ingresar número',
    customer: 'Cliente',
    carrierLabel: 'Operador',
    lineStatus: 'Estado',
    selectPlan: 'Seleccione un monto',
    continue: 'Continuar',
    back: 'Atrás',
    payment: 'Pago',
    cash: 'Efectivo', card: 'Tarjeta', qr: 'QR', tap: 'Contactless',
    amountDue: 'Monto a cobrar',
    tendered: 'Monto recibido',
    change: 'Cambio',
    quickAmts: 'Montos rápidos',
    presentCard: 'Presente tarjeta',
    presentCardSub: 'Inserte, acerque o deslice',
    completeSale: 'Completar venta',
    paymentSuccess: 'Pago aprobado',
    paymentSuccessSub: 'Recibo listo para imprimir',
    reference: 'Referencia',
    printReceipt: 'Imprimir',
    emailReceipt: 'Correo',
    newSale: 'Nueva venta',
    pinHeader: 'PIN de recarga',
    step: 'PASO',
    of: 'DE',
    actStep1: 'SIM Y EQUIPO',
    actStep2: 'NÚMERO',
    actStep3: 'PLAN',
    actStep4: 'CLIENTE',
    actStep5: 'REVISAR',
    billPayTitle: 'Pago de Servicios',
    billPayDesc: 'Pague más de 1.000 servicios públicos',
    comingSoon: 'Próximamente',
    hubHelper: 'Elige un servicio para iniciar una transacción con este operador.',
    hubMostUsed: 'Más usado',
    hubSelectService: 'Elige un servicio',
    ctxScopedTo: 'Operador',
    ctxChange: 'Cambiar operador',
    billPaySearchPh: 'Buscar más de 1.000 servicios — por nombre o categoría',
    billPayRecent: 'Recientes',
    billPayAll: 'Todos los servicios',
    billPayCategoryAll: 'Todos',
    billPayAccountLabel: 'Número de cuenta',
    billPayAccountPh: 'Ingresar número de cuenta del cliente',
    billPayLookup: 'Buscar cuenta',
    billPayAccountFound: 'Cuenta encontrada',
    billPayBalanceDue: 'Saldo a pagar',
    billPayDueDate: 'Vencimiento',
    billPayCustomerName: 'Titular',
    billPayAmount: 'Monto a pagar',
    billPayPayFull: 'Pagar saldo total',
    billPayPayMin: 'Mínimo',
    billPayPayCustom: 'Otro monto',
    billPayConvenienceFee: 'Cargo por servicio',
    billPayReview: 'Revisar pago',
    billPayAddToCart: 'Agregar al carrito',
    invTitle: 'Inventario',
    invDesc: 'Stock, SKUs y envíos',
    invTabStock: 'Mi Inventario',
    invTabReceive: 'Recibir',
    invTabSkus: 'SKUs',
    invSearchPh: 'Buscar por código, nombre, UPC o serie…',
    invAddSku: 'Nuevo SKU',
    invReceive: 'Recibir stock',
    invAdjust: 'Ajustar',
    invHistory: 'Historial',
    invDeactivate: 'Desactivar',
    invFilterAll: 'Todas las categorías',
    invFilterActive: 'Activo', invFilterInactive: 'Inactivo', invFilterArchived: 'Archivado',
    invColCode: 'Código', invColName: 'Descripción', invColCat: 'Categoría', invColCost: 'Costo', invColMinPrice: 'Precio mín.', invColUpc: 'UPC', invColCarrier: 'Operador', invColColor: 'Color', invColQty: 'En stock', invColValue: 'Valor', invColStatus: 'Estado', invColAction: 'Acción',
    invKpiSkus: 'SKUs activos', invKpiOnHand: 'Unidades', invKpiValue: 'Valor de stock', invKpiLow: 'Bajo stock', invKpiSerialized: 'Serializados',
    invSerialized: 'Serializado', invNonRev: 'No-ingreso', invDiscount: 'Descuento OK',
    invStatusActive: 'Activo', invStatusInactive: 'Inactivo',
    invStockHealthy: 'OK', invStockLow: 'Bajo', invStockOut: 'Agotado',
    invSerial: 'Serie', invImei: 'IMEI', invIccid: 'ICCID',
    invEmptySerials: 'Escanee o pegue series — una por línea.',
    invShipmentRef: 'Envío / OC #',
    invSupplier: 'Proveedor',
    invQtyReceived: 'Cant. recibida',
    invUnitCost: 'Costo unitario',
    invConfirmReceive: 'Confirmar recepción',
    invNewSku: 'Nuevo SKU',
    invEditSku: 'Editar SKU',
    invSaveSku: 'Guardar SKU',
    invAdjustQty: 'Ajustar cantidad',
    invAdjustReason: 'Motivo',
    invConfirmAdjust: 'Guardar ajuste',
  },
};

const CARRIERS = [
  { id: 'att',      name: 'AT&T',          color: '#00A8E0', short: 'AT', hasLogo: true },
  { id: 'cricket',  name: 'Cricket',       color: '#000000', short: 'CKT', hasLogo: true, logoImg: 'assets/cricket-logo.png' },
  { id: 'verizon',  name: 'Verizon',       color: '#CD040B', short: 'V',  hasLogo: true },
  { id: 'lyca',     name: 'Lycamobile',    color: '#F26A1B', short: 'L',  hasLogo: true, comingSoon: true },
  { id: 'simple',   name: 'Simple Mobile', color: '#1B5FB3', short: 'S',  hasLogo: true },
  { id: 'ultra',    name: 'Ultra Mobile',  color: '#6B2C91', short: 'U',  hasLogo: true, paymentOnly: true },
  { id: 'genmobile', name: 'GenMobile',    color: '#181812', short: 'GEN', hasLogo: true, logoImg: 'assets/genmobile-logo.png' },
  { id: 'tracfone', name: 'Tracfone',      color: '#181812', short: 'TF', hasLogo: true, logoImg: 'assets/tracfone-logo.png' },
  { id: 'charter',  name: 'Spectrum', color: '#0099D8', short: 'SPEC', hasLogo: true, logoImg: 'assets/spectrum-logo.png', paymentOnly: true, keywords: 'spectrum charter charter communications' },
];

// Carrier logo marks — SVG wordmarks rendered on a neutral tile.
// Each takes a `size` prop (height) and uses the carrier brand color.
const CarrierLogo = ({ id, size = 44, radius, square = false, bare = false }) => {
  const c = CARRIERS.find(x => x.id === id);
  if (!c) return null;
  const r = radius != null ? radius : Math.round(size * 0.22);
  const tileBg = bare ? 'transparent' : '#FFFFFF';
  const border = bare ? 'none' : '1px solid rgba(15, 23, 42, 0.08)';
  const wrapStyle = {
    width: square ? size : 'auto',
    minWidth: size,
    height: size,
    borderRadius: bare ? 0 : r,
    background: tileBg,
    border,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: bare ? 0 : (square ? 0 : `0 ${Math.round(size * 0.18)}px`),
    boxSizing: 'border-box',
    overflow: 'hidden',
    flexShrink: 0,
  };
  // Wordmark height inside tile
  const h = bare ? size : Math.round(size * 0.46);
  let mark = null;
  if (id === 'tmobile') {
    // Magenta T followed by ·Mobile·
    mark = (
      <svg height={h} viewBox="0 0 120 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="32" height="32" rx="6" fill="#E20074"/>
        <path d="M9 9 H23 V13 H18 V25 H14 V13 H9 Z" fill="#fff"/>
        <text x="38" y="23" fontFamily="Geist, system-ui, sans-serif" fontWeight="800" fontSize="18" fill="#E20074" letterSpacing="-0.5">Mobile</text>
      </svg>
    );
  } else if (id === 'att') {
    // Real AT&T prepaid wordmark (PNG with transparency)
    mark = (
      <img
        src="assets/att-prepaid-logo.png"
        alt="AT&T prepaid"
        style={{ height: h, width: 'auto', display: 'block' }}
      />
    );
  } else if (id === 'verizon') {
    // Verizon prepaid wordmark (PNG with transparency)
    mark = (
      <img src="assets/verizon-prepaid-logo.png" alt="Verizon prepaid" style={{ height: h, width: 'auto', display: 'block' }} />
    );
  } else if (id === 'lyca') {
    // Lycamobile — orange wordmark with dot
    mark = (
      <svg height={h} viewBox="0 0 130 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <text x="0" y="23" fontFamily="Geist, system-ui, sans-serif" fontWeight="800" fontSize="19" fill="#F26A1B" letterSpacing="-0.6">lyca</text>
        <circle cx="50" cy="22" r="2.4" fill="#F26A1B"/>
        <text x="56" y="23" fontFamily="Geist, system-ui, sans-serif" fontWeight="600" fontSize="19" fill="#1F2937" letterSpacing="-0.6">mobile</text>
      </svg>
    );
  } else if (id === 'simple') {
    // Simple Mobile — real brand logo (PNG)
    mark = <img src="assets/simple-mobile-logo.png" alt="Simple Mobile" style={{ height: h, width: 'auto', display: 'block', borderRadius: Math.max(2, Math.round(h * 0.12)) }} />;
  } else if (id === 'ultra') {
    // Ultra Mobile — real brand logo (PNG)
    mark = <img src="assets/ultra-mobile-logo.png" alt="Ultra Mobile" style={{ height: h, width: 'auto', display: 'block' }} />;
  } else if (id === 'charter') {
    // Spectrum (Charter) — logo PNG; plain wordmark fallback until the asset is added.
    mark = <ImgMark h={h} src={c.logoImg} label="Spectrum" />;
  } else if (id === 'tracfone') {
    // Tracfone — supplied brand mark (logo only; no carrier colors elsewhere) — same as the reference design.
    mark = <img src={c.logoImg} alt="Tracfone" style={{ height: bare ? Math.round(h * 0.85) : Math.round(size * 0.52), width: 'auto', display: 'block' }} />;
  } else if (id === 'genmobile') {
    // GenMobile — brand PNG; plain wordmark fallback until the asset is added.
    mark = <ImgMark h={h} src={c.logoImg} label="GenMobile" />;
  } else if (id === 'cricket') {
    // Cricket — brand mark image only; no invented colors. Falls back to a
    // plain text wordmark if the hosted asset can't be reached.
    mark = <CricketMark h={h} src={c.logoImg} />;
  }
  return <span style={wrapStyle} title={c.name}>{mark}</span>;
};

function CricketMark({ h, src }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) {
    return (
      <svg height={h} viewBox="0 0 130 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <text x="0" y="23" fontFamily="Geist, system-ui, sans-serif" fontWeight="800" fontSize="19" fill="var(--text)" letterSpacing="-0.6">Cricket</text>
      </svg>
    );
  }
  return <img src={src} alt="Cricket" style={{ height: h, width: 'auto', display: 'block' }} onError={() => setFailed(true)} />;
}
function ImgMark({ h, src, label }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) {
    return (
      <svg height={h} viewBox="0 0 150 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <text x="0" y="23" fontFamily="Geist, system-ui, sans-serif" fontWeight="800" fontSize="19" fill="var(--text)" letterSpacing="-0.6">{label}</text>
      </svg>
    );
  }
  return <img src={src} alt={label} style={{ height: h, width: 'auto', display: 'block' }} onError={() => setFailed(true)} />;
}
window.CarrierLogo = CarrierLogo;

const PLANS = {
  tmobile: [
    { id: 'tm15', name: '$15 Top-up', meta: '1 GB · 1 day', price: 15.00 },
    { id: 'tm25', name: '$25 Plan',   meta: 'Unlimited · 7 days', price: 25.00 },
    { id: 'tm40', name: '$40 Plan',   meta: '10 GB · 30 days', price: 40.00, popular: true },
    { id: 'tm60', name: '$60 Unlimited', meta: 'Unlimited 5G · 30 days', price: 60.00 },
  ],
  att: [
    { id: 'at25', name: 'Unlimited Starter',  meta: '16 GB · 30 days', price: 25.00, days: 30,
      data: '16 GB',     hotspot: null,    talk: 'Unlimited', text: 'Unlimited',
      intl: 'Mexico & Canada talk/text',                              g5: '5G',
      perks: ['Unlimited talk & text in U.S.', 'Mexico & Canada included', 'Mobile hotspot not included'] },
    { id: 'at35', name: 'Unlimited',          meta: '20 GB · 30 days', price: 35.00, days: 30,
      data: '20 GB',     hotspot: '5 GB',  talk: 'Unlimited', text: 'Unlimited',
      intl: 'Mexico & Canada talk/text',                              g5: '5G',
      perks: ['20 GB high-speed, then 128 Kbps', '5 GB mobile hotspot', 'Mexico & Canada included'] },
    { id: 'at40', name: 'Unlimited Plus',     meta: '25 GB · 30 days', price: 40.00, days: 30,
      data: '25 GB',     hotspot: '10 GB', talk: 'Unlimited', text: 'Unlimited',
      intl: 'Mexico & Canada + text to 100 countries',                g5: '5G', popular: true,
      perks: ['25 GB high-speed data', '10 GB mobile hotspot', 'Unlimited text to 100+ countries'] },
    { id: 'at55', name: 'Unlimited Max',      meta: '50 GB · 30 days', price: 55.00, days: 30,
      data: '50 GB',     hotspot: '20 GB', talk: 'Unlimited', text: 'Unlimited',
      intl: 'Mexico & Canada + 100 min to 100 countries',             g5: '5G',
      perks: ['50 GB high-speed data', '20 GB mobile hotspot', '100 international minutes to 100+ countries'] },
    { id: 'at65', name: 'Unlimited Premium',  meta: 'Unlimited · 30 GB hotspot', price: 65.00, days: 30,
      data: 'Unlimited', hotspot: '30 GB', talk: 'Unlimited', text: 'Unlimited',
      intl: 'Unlimited text to 200+ countries',                       g5: '5G+',
      perks: ['Truly unlimited high-speed data', '30 GB mobile hotspot', 'Unlimited text to 200+ countries', 'HD video streaming'] },
    { id: 'at75', name: 'Unlimited Premium+', meta: 'Unlimited · 35 GB hotspot', price: 75.00, days: 30,
      data: 'Unlimited', hotspot: '35 GB', talk: 'Unlimited', text: 'Unlimited',
      intl: 'Unlimited text to 230 + 200 min to 80 countries',        g5: '5G+', bestValue: true,
      perks: ['Truly unlimited high-speed data', '35 GB mobile hotspot', 'Unlimited text to 230+ countries', '200 min international calling to 80+ countries', '4K UHD video streaming'] },
  ],
  verizon: [
    { id: 'vz35', name: '$35 Plan', meta: '5 GB · 30 days', price: 35.00 },
    { id: 'vz50', name: '$50 Plan', meta: '15 GB · 30 days', price: 50.00, popular: true },
    { id: 'vz70', name: '$70 Unlimited', meta: 'Unlimited · 30 days', price: 70.00 },
    { id: 'vz80', name: '$80 Premium', meta: 'Unlimited + Hotspot', price: 80.00 },
  ],
  lyca: [
    { id: 'ly19', name: '$19 Plan', meta: '3 GB · 30 days', price: 19.00 },
    { id: 'ly23', name: '$23 Plan', meta: '7 GB · 30 days', price: 23.00, popular: true },
    { id: 'ly29', name: '$29 Unlimited', meta: 'Unlimited · 30 days', price: 29.00 },
    { id: 'ly39', name: '$39 Unlimited +', meta: 'Unlimited 5G', price: 39.00 },
  ],
  simple: [
    { id: 'sm25', name: '$25 Plan', meta: '3 GB · 30 days', price: 25.00 },
    { id: 'sm30', name: '$30 Unlimited', meta: '10 GB high-speed', price: 30.00 },
    { id: 'sm40', name: '$40 Unlimited +', meta: '25 GB high-speed', price: 40.00, popular: true },
    { id: 'sm50', name: '$50 Truly Unlimited', meta: '60 GB high-speed', price: 50.00 },
  ],
  ultra: [
    { id: 'ul19', name: '$19 Paygo', meta: '100 min · 30 days', price: 19.00 },
    { id: 'ul23', name: '$23 Plan', meta: '3 GB · 30 days', price: 23.00 },
    { id: 'ul29', name: '$29 Unlimited', meta: 'Unlimited · 12 GB HS', price: 29.00, popular: true },
    { id: 'ul39', name: '$39 Unlimited +', meta: 'Unlimited · 22 GB HS', price: 39.00 },
  ],
  cricket: [
    { id: 'ck30', name: 'Core $30', iasProductCode: 'CKT30COR', cricketProductCode: '30COR', meta: '2 GB · 30 days', price: 30.00, days: 30,
      data: '2 GB', hotspot: null, talk: 'Unlimited', text: 'Unlimited', intl: 'Mexico & Canada talk/text', g5: '5G',
      perks: ['Unlimited talk & text in U.S.', '2 GB high-speed data', 'Mexico & Canada included'] },
    { id: 'ck40', name: 'Core $40', iasProductCode: 'CKT40COR', cricketProductCode: '40COR', meta: '10 GB · 30 days', price: 40.00, days: 30,
      data: '10 GB', hotspot: '5 GB', talk: 'Unlimited', text: 'Unlimited', intl: 'Mexico & Canada talk/text', g5: '5G',
      perks: ['10 GB high-speed data', '5 GB mobile hotspot', 'Mexico & Canada included'] },
    { id: 'ck50', name: 'Unlimited Basic $50', iasProductCode: 'CKT50UNL', cricketProductCode: '50UNL', meta: '35 GB · 30 days', price: 50.00, days: 30, popular: true,
      data: '35 GB', hotspot: '—', talk: 'Unlimited', text: 'Unlimited', intl: 'Mexico & Canada + text to 100 countries', g5: '5G',
      perks: ['35 GB high-speed, then reduced speed', 'Unlimited text to 100+ countries', 'Mexico & Canada included'] },
    { id: 'ck55', name: 'Unlimited Core $55', iasProductCode: 'CKT55UNL', cricketProductCode: '55UNLCOR', meta: 'Unlimited · 30 days', price: 55.00, days: 30, bestValue: true, unlimitedDisclaimer: true,
      data: 'Unlimited', hotspot: '15 GB', talk: 'Unlimited', text: 'Unlimited', intl: 'Unlimited text to 100+ countries', g5: '5G',
      perks: ['Truly unlimited high-speed data', '15 GB mobile hotspot', 'Unlimited text to 100+ countries', 'HD video streaming'] },
    { id: 'ck60', name: 'Unlimited Plus $60', iasProductCode: 'CKT60UNL', cricketProductCode: '60UNL', meta: 'Unlimited · 30 days', price: 60.00, days: 30,
      data: 'Unlimited', hotspot: '25 GB', talk: 'Unlimited', text: 'Unlimited', intl: '5 GB roaming in Mexico + unlimited text to 100+ countries', g5: '5G+',
      perks: ['Truly unlimited high-speed data', '25 GB mobile hotspot', '5 GB Mexico roaming', 'HD video streaming'] },
  ],
};

// Cricket Quick Pay — demo account resolved by phone lookup (single eligible
// plan). Also used as the Account Lookup feature's matched account (adds
// device/SIM demo fields the lookup's Review step surfaces).
const CRICKET_SERVICE_ACCOUNT = {
  firstName: 'Elena', lastName: 'Ruiz', accountNumber: 'CKT-8827104', zipCode: '33135',
  amountDue: 45.00, dueDate: 'Sep 18, 2026', preferredLanguage: 'English',
  device: 'Samsung Galaxy A15', os: 'Android 14', sim: '8934 0388 2444 9128 037',
  authorizedUsers: ['Marco Ruiz'],
  hboMax: { status: 'Eligible', enrollmentStatus: 'Not enrolled' },
  imei: '356938035643809',
  // GetAddOns → accountAddOnsDetails.currentAddOns (API sends no price → $0)
  currentAddOns: [
    { addOnCode: 'ILDMXUNL', addOnName: 'International Calling — Mexico Unlimited', quantity: 1, addOnType: 'REGULAR', addOnDescription: 'Unlimited calling to landlines & mobiles in Mexico.' },
  ],
  billingAddress: { addressLine1: '1450 SW 8th St', city: 'Miami', state: 'FL', zipCode: '33135' },
  plan: { name: 'Unlimited Basic $50', iasProductCode: 'CKT50UNL', cricketProductCode: '50UNL', amount: 50.00, min: 5, max: 200, fee: 0 },
};

// Cricket add-ons (International Calling / International Roaming) — ONE-TIME vs Monthly Recurring
const CRICKET_ADDON_COUNTRIES = ['Mexico','Canada','Cuba','Dominican Republic','Colombia','Honduras','Guatemala','El Salvador','India','Philippines','China','Vietnam'];
const CRICKET_ADDONS = [
  { id: 'ao1', name: 'International Calling — 100 min',   type: 'International Calling', billing: 'onetime', rate: 5.00,  country: 'Mexico',  desc: '100 minutes to landlines & mobiles in Mexico.' },
  { id: 'ao2', name: 'International Calling — 250 min',   type: 'International Calling', billing: 'onetime', rate: 10.00, country: 'Mexico',  desc: '250 minutes to landlines & mobiles in Mexico.' },
  { id: 'ao3', name: 'International Calling — Unlimited', type: 'International Calling', billing: 'monthly', rate: 15.00, country: 'India',   desc: 'Unlimited calling to landlines & mobiles in India.' },
  { id: 'ao4', name: 'International Calling — Unlimited', type: 'International Calling', billing: 'monthly', rate: 10.00, country: 'Philippines', desc: 'Unlimited calling to landlines & mobiles in the Philippines.' },
  { id: 'ao5', name: 'International Roaming — Mexico & Canada', type: 'International Roaming', billing: 'monthly', rate: 5.00,  country: 'Mexico',  desc: 'Talk, text & data roaming in Mexico & Canada.' },
  { id: 'ao6', name: 'International Roaming — Latin America Pass', type: 'International Roaming', billing: 'onetime', rate: 3.00, country: 'Colombia', desc: '7-day roaming pass for Colombia, Honduras, Guatemala & El Salvador.' },
];
// Demo stand-in for esimCompensation (GET /esim/get-compensation). Real value is
// server/env config, not a code fact; app state defaults to 0 until fetched.
const CRICKET_ESIM_FEE = 10.00;
// Bilingual payment method labels used at Step 5
const CRICKET_PAYMENT_METHODS = {
  en: ['Cash', 'Debit Card', 'Credit Card', 'Check'],
  es: ['Efectivo', 'Tarjeta de débito', 'Tarjeta de crédito', 'Cheque'],
};

// GenMobile — demo API responses (from the uploaded real samples). Screens read ONLY these
// fields; Tweaks edit these responses (see genmobile-shared.jsx useGenRes), never "result" enums.
// GET /product?isActivationServiceMethodId=true
const GEN_ACTIVATION_PRODUCTS = [
  { productCode: '202655', carrierProductCode: '108', name: 'Gen Mobile Activation $10', amount: 10, min: 0, max: 10, data: '2 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["2GB of high-speed data.","Unlimited nationwide talk & global text.","Mobile hotspot included.","Powered by America’s largest 5G networks."], fullDescription: ["2GB of high-speed data.","Unlimited nationwide talk & global text.","Mobile hotspot included.","Unlimited calling to 100+ int’l destinations while in the U.S.","Powered by America’s largest 5G networks."] },
  { productCode: '202656', carrierProductCode: '109', name: 'Gen Mobile Activation $20', amount: 20, min: 0, max: 20, data: '8 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["8GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 5GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["8GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 5GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
  { productCode: '202657', carrierProductCode: '110', name: 'Gen Mobile Activation $30', amount: 30, min: 0, max: 30, data: '15 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["15GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["15GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
  { productCode: '202658', carrierProductCode: '111', name: 'Gen Mobile Activation $40', amount: 40, min: 0, max: 40, data: '25 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["25GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["25GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
  { productCode: '202659', carrierProductCode: '112', name: 'Gen Mobile Activation $50', amount: 50, min: 0, max: 50, data: 'UNLIMITED', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["Unlimited data, nationwide talk & global text.","45GB of high-speed data, reduced speeds thereafter.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["Unlimited data, nationwide talk & global text.","45GB of high-speed data, reduced speeds thereafter.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
];
// GET /product?isActivationServiceMethodId=false — plans + add-ons
const GEN_PLAN_PRODUCTS = [
  { productCode: '202661', carrierProductCode: '108', name: 'Gen Mobile Service Payment $10', amount: 10, min: 0, max: 10, data: '2 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["2GB of high-speed data.","Unlimited nationwide talk & global text.","Mobile hotspot included.","Powered by America’s largest 5G networks."], fullDescription: ["2GB of high-speed data.","Unlimited nationwide talk & global text.","Mobile hotspot included.","Unlimited calling to 100+ int’l destinations while in the U.S.","Powered by America’s largest 5G networks."] },
  { productCode: '202662', carrierProductCode: '109', name: 'Gen Mobile Service Payment $20', amount: 20, min: 0, max: 20, data: '8 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["8GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 5GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["8GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 5GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
  { productCode: '202663', carrierProductCode: '110', name: 'Gen Mobile Service Payment $30', amount: 30, min: 0, max: 30, data: '15 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["15GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["15GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
  { productCode: '202664', carrierProductCode: '111', name: 'Gen Mobile Service Payment $40', amount: 40, min: 0, max: 40, data: '25 GB', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["25GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["25GB of high-speed data.","Unlimited nationwide talk & global text.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
  { productCode: '202665', carrierProductCode: '112', name: 'Gen Mobile Service Payment $50', amount: 50, min: 0, max: 50, data: 'UNLIMITED', talk: 'UNLIMITED', text: 'UNLIMITED', isAddon: false,
    abbreviatedDescription: ["Unlimited data, nationwide talk & global text.","45GB of high-speed data, reduced speeds thereafter.","Up to 10GB mobile hotspot.","Unlimited calling to 100+ int’l destinations."], fullDescription: ["Unlimited data, nationwide talk & global text.","45GB of high-speed data, reduced speeds thereafter.","Up to 10GB mobile hotspot (uses plan high-speed data).","Unlimited calling to 100+ int’l destinations while in the U.S.","$10 monthly international talk credit to call outside the 100+ destinations.","$10 monthly Canada & Mexico roaming credit.","Powered by America’s largest 5G networks."] },
];
const GEN_ADDON_PRODUCTS = [
  { productCode: '204276', carrierProductCode: '187', name: 'Gen Mobile North America Roaming $5', amount: 5, min: 0, max: 5, data: '250 MB', talk: '250 Minutes', text: '250 Texts', isAddon: true,
    abbreviatedDescription: ["Talk, Text & Data in Canada and Mexico","250 Minutes","250 Texts","250MB Data"], fullDescription: ["Talk, Text & Data in Canada and Mexico","250 Minutes","250 Texts","250MB Data"] },
  { productCode: '204277', carrierProductCode: '188', name: 'Gen Mobile North America Roaming $10', amount: 10, min: 0, max: 10, data: '500 MB', talk: '500 Minutes', text: '500 Texts', isAddon: true,
    abbreviatedDescription: ["Talk, Text & Data in Canada and Mexico","500 Minutes","500 Texts","500MB Data"], fullDescription: ["Talk, Text & Data in Canada and Mexico","500 Minutes","500 Texts","500MB Data"] },
  { productCode: '204304', carrierProductCode: 'GENDATA05', name: 'Gen Mobile RTR Add-On 1GB Data $5', amount: 5, min: 0, max: 5, data: '1 GB', talk: 'N/A', text: 'N/A', isAddon: true,
    abbreviatedDescription: ["1GB High-Speed Data"], fullDescription: ["1GB High-Speed Data"] },
  { productCode: '204305', carrierProductCode: 'GENDATA10', name: 'Gen Mobile RTR Add-On 2 GB Data $10', amount: 10, min: 0, max: 10, data: '2 GB', talk: 'N/A', text: 'N/A', isAddon: true,
    abbreviatedDescription: ["2GB High-Speed Data"], fullDescription: ["2GB High-Speed Data"] },
];
const GEN_RES = {
  // GET /customer/details/{phone}   (error → { detail })
  customerDetails: { customerID: 6675160, firstName: 'EDJ', lastName: 'GONZALEZ', phoneNumber: '3234924329', sim: '89014102333792814052', deviceImei: '356835115491143',
    carrier: 'DISHATT', carrierProductCode: '109', enrollmentId: 'A7815918', planExpiracionDate: '2026-11-07 03:00:00', advanceMonths: 0,
    lastStackedPlan: null, secretInformation: { accountPassword: '1234' } },
  customerDetailsError: null,
  // GET /customer/balance/{phone}
  balance: { data: '6.2 GB' }, balanceError: false,
  // POST /customer/port-status {PhoneNumber, Carrier} — errors are silent
  portStatus: { responseDescription: 'PS-104 - Account number required or incorrect' },
  // GET /product?isActivationServiceMethodId=false / =true
  serviceProducts: [...GEN_PLAN_PRODUCTS, ...GEN_ADDON_PRODUCTS], serviceProductsError: false,
  activationProducts: GEN_ACTIVATION_PRODUCTS, activationProductsError: false,
  // GET /product/discounts
  discounts: [],
  // GET /activation/device-info/{carrier}/{imei}
  deviceInfo: { isEsim: true, isPsim: true, blocked: 'clean', carrierLocked: 'unlocked', networkCodes: ['TMO_MVNO', 'ATT_MVNO', 'DISH_5G', 'TMB'] }, deviceInfoError: null,
  // GET /activation/validate-sim/{sim}
  validateSim: { isValidSim: true, carrier: 'DISHATT' }, validateSimError: null, capsValues: false,
  // Feature flag DynamicSmallBannerIsEnabled + GET connect.api/banner/get-small-banners (demo set)
  bannerFlag: false, bannerSet: 'two',
  // POST /customer/send-password
  sendPassword: { ok: true },
  // POST /customer/sim-swap   (error → { detail } or {})
  simSwap: { ok: true },
  // POST /customer/mdn-swap → { newMdn }   (error → { detail } or {})
  mdnSwap: { ok: true, newMdn: '7865550142' },
  // POST /payment/activation — phone | esim | pending | errDetail | errNone (demo tweak)
  paymentActivation: 'phone',
  // POST /payment/rtr — ok | noCarrier | errDetail | errNone (demo tweak)
  paymentRtr: 'ok',
  // Flags
  flags: { GenMobileEsimForPortIsEnabled: true },
};
// Sample /product/discounts response (default; Tweak "Pay-ahead discounts" off → []).
const GEN_SAMPLE_DISCOUNTS = [2, 5, 11].map(additionalMonths => ({ additionalMonths,
  options: GEN_PLAN_PRODUCTS.map(p => ({ planCode: p.carrierProductCode, discount: +(p.amount * (additionalMonths + 1) * (additionalMonths === 2 ? 0.95 : additionalMonths === 5 ? 0.9 : 0.85)).toFixed(2) })) }));

// US states (postal codes) — for service address selection
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC','PR'];

// Losing-carrier list for port-in flows (alphabetical, "Other" last)
const PORT_CARRIERS = [
  'Airvoice',
  'Claro (P.R.)',
  'Cricket',
  'H20 (Locus)',
  'MetroPCS',
  'Net10',
  'Page Plus',
  'Red Pocket',
  'Simple Mobile',
  'Sprint',
  'Straight Talk',
  'T-Mobile Prepaid',
  'T-Mobile Postpaid',
  'Tracfone',
  'Ultra Mobile',
  'Verizon Prepaid',
  'Verizon Postpaid',
  'Other',
];

// Bill Pay billers — categories & demo dataset
const BILLER_CATEGORIES = [
  { id: 'electric',   label: 'Electric & Gas',  color: '#F5A623' },
  { id: 'water',      label: 'Water & Waste',   color: '#1E88E5' },
  { id: 'cable',      label: 'Cable & Internet',color: '#7B1FA2' },
  { id: 'wireless',   label: 'Wireless',        color: '#E20074' },
  { id: 'insurance',  label: 'Insurance',       color: '#168B6A' },
  { id: 'credit',     label: 'Credit Cards',    color: '#0F3D35' },
  { id: 'loans',      label: 'Loans / Auto',    color: '#5E35B1' },
  { id: 'gov',        label: 'Government',      color: '#37474F' },
  { id: 'intl',       label: "Int'l Top-up",    color: '#E45526' },
];

// Mix of branded + generic billers
const BILLERS = [
  // Electric & Gas
  { id: 'ameren-ip',  name: 'AmerenIP',                 cat: 'electric', region: 'United States', mode: 'Indirect', balance: 142.36, due: '2026-05-18' },
  { id: 'ameren-ue',  name: 'AmerenUE',                 cat: 'electric', region: 'United States', mode: 'Indirect', balance: 187.04, due: '2026-05-21' },
  { id: 'aps',        name: 'Arizona Public Service',   cat: 'electric', region: 'United States', mode: 'Indirect', balance: 96.50,  due: '2026-05-15' },
  { id: 'atlanticce', name: 'Atlantic City Electric',   cat: 'electric', region: 'United States', mode: 'Indirect', balance: 211.80, due: '2026-05-23' },
  { id: 'atmos',      name: 'Atmos Energy',             cat: 'electric', region: 'United States', mode: 'Indirect', balance: 78.42,  due: '2026-05-20' },
  { id: 'avista',     name: 'Avista Utilities',         cat: 'electric', region: 'United States', mode: 'Indirect', balance: 134.10, due: '2026-05-17' },
  { id: 'amerigas',   name: 'AmeriGas',                 cat: 'electric', region: 'United States', mode: 'Indirect', balance: 162.95, due: '2026-05-22' },
  // Water & Waste
  { id: 'aquaam',     name: 'Aqua America',             cat: 'water', region: 'United States', mode: 'Indirect', balance: 54.20,  due: '2026-05-14' },
  { id: 'azwater',    name: 'Arizona Water Co',         cat: 'water', region: 'United States', mode: 'Indirect', balance: 47.85,  due: '2026-05-19' },
  { id: 'allied',     name: 'Allied Waste',             cat: 'water', region: 'United States', mode: 'Indirect', balance: 38.50,  due: '2026-05-16' },
  // Cable & Internet
  { id: 'advance',    name: 'Advance Newhouse Partners',cat: 'cable',  region: 'United States', mode: 'Indirect', balance: 89.99,  due: '2026-05-12' },
  { id: 'comcast',    name: 'Comcast Xfinity',          cat: 'cable',  region: 'United States', mode: 'Indirect', balance: 124.50, due: '2026-05-11' },
  { id: 'spectrum',   name: 'Spectrum',                 cat: 'cable',  region: 'United States', mode: 'Indirect', balance: 79.99,  due: '2026-05-25' },
  // Wireless
  { id: 'airvoiceu',  name: 'Airvoice Unlimited',       cat: 'wireless', region: 'United States', mode: 'Pin', balance: 25.00, due: '2026-05-10' },
  { id: 'airvoiceg',  name: 'Airvoice GSM',             cat: 'wireless', region: 'United States', mode: 'Pin', balance: 30.00, due: '2026-05-13' },
  // Insurance
  { id: 'geico',      name: 'GEICO',                    cat: 'insurance', region: 'United States', mode: 'Indirect', balance: 218.40, due: '2026-05-28' },
  { id: 'progressive',name: 'Progressive',              cat: 'insurance', region: 'United States', mode: 'Indirect', balance: 192.10, due: '2026-05-26' },
  // Credit Cards
  { id: 'capone',     name: 'Capital One',              cat: 'credit', region: 'United States', mode: 'Indirect', balance: 312.55, due: '2026-05-09' },
  // Int'l Top-up
  { id: 'digicel',    name: 'Digicel',                  cat: 'intl',   region: 'Caribbean', mode: "Int'l Top-up", balance: 20.00, due: '—' },
  { id: 'claro',      name: 'Claro',                    cat: 'intl',   region: 'Latin America', mode: "Int'l Top-up", balance: 15.00, due: '—' },
];

GEN_RES.discounts = GEN_SAMPLE_DISCOUNTS;
Object.assign(window, { GEN_RES, GEN_SAMPLE_DISCOUNTS });
Object.assign(window, { t, CARRIERS, PLANS, CarrierLogo, BILLERS, BILLER_CATEGORIES, PORT_CARRIERS, US_STATES, CRICKET_ADDONS, CRICKET_ADDON_COUNTRIES, CRICKET_ESIM_FEE, CRICKET_PAYMENT_METHODS, CRICKET_SERVICE_ACCOUNT });

// ── Inventory ───────────────────────────────────────────────

const INVENTORY_CATEGORIES = [
  { id: 'phones',      label: 'Phones',         color: '#B9231D', icon: 'phone' },
  { id: 'sim',         label: 'SIM / eSIM',     color: '#168B6A', icon: 'sim' },
  { id: 'accessories', label: 'Accessories',    color: '#F5A623', icon: 'accessory' },
  { id: 'pins',        label: 'PINs / Vouchers',color: '#7B1FA2', icon: 'pin' },
  { id: 'devices',     label: 'Devices & MiFi', color: '#1B5FB3', icon: 'device' },
  { id: 'other',       label: 'Other',          color: '#475569', icon: 'box' },
];

// ~30 SKUs across categories. Mix of serialized and non-serialized.
const SKUS = [
  // Phones — serialized
  { id: 'IPH16-128-BLK',  name: 'iPhone 16 128GB',           cat: 'phones', cost: 928.98, minPrice: 999.00, upc: '194253515203', carrier: '',        color: 'Black',     serialized: true,  onHand: 7,  status: 'active', discount: true,  nonRev: false, esim: true },
  { id: 'IPH16-128-BLU',  name: 'iPhone 16 128GB',           cat: 'phones', cost: 928.98, minPrice: 999.00, upc: '194253515210', carrier: '',        color: 'Ultramarine', serialized: true, onHand: 4,  status: 'active', discount: true,  nonRev: false, esim: true },
  { id: 'IPH16-256-BLK',  name: 'iPhone 16 256GB',           cat: 'phones', cost: 1028.98, minPrice: 1099.00, upc: '194253515227', carrier: '',       color: 'Black',     serialized: true,  onHand: 0,  status: 'active', discount: true,  nonRev: false, esim: true },
  { id: 'IPH17P-1TB-TI',  name: 'iPhone 17 Pro 1TB',         cat: 'phones', cost: 1499.00, minPrice: 1599.00, upc: '194253720101', carrier: '',       color: 'Titanium',  serialized: true,  onHand: 2,  status: 'active', discount: false, nonRev: false, esim: true },
  { id: 'SAMS24-128',     name: 'Samsung Galaxy S24 128GB',  cat: 'phones', cost: 749.50, minPrice: 799.00, upc: '887276832101',  carrier: '',        color: 'Onyx',      serialized: true,  onHand: 5,  status: 'active', discount: true,  nonRev: false, esim: true },
  { id: 'SAMA15-64',      name: 'Samsung Galaxy A15 64GB',   cat: 'phones', cost: 168.00, minPrice: 199.00, upc: '887276912304',  carrier: 'tmobile', color: 'Blue Black',serialized: true,  onHand: 12, status: 'active', discount: true,  nonRev: false, esim: false },
  { id: 'MOTG54-128',     name: 'Moto G 5G (2024) 128GB',    cat: 'phones', cost: 142.50, minPrice: 179.00, upc: '840023263201',  carrier: 'att',     color: 'Sage',      serialized: true,  onHand: 3,  status: 'active', discount: true,  nonRev: false, esim: false },
  { id: 'NOK-C100',       name: 'Nokia C100',                cat: 'phones', cost:  48.00, minPrice:  69.00, upc: '500200103040',  carrier: 'simple',  color: 'Charcoal',  serialized: true,  onHand: 1,  status: 'active', discount: true,  nonRev: false, esim: false },

  // SIM / eSIM — serialized by ICCID
  { id: 'SIM-LYCA-3CUT',  name: 'Lycamobile Triple-cut SIM', cat: 'sim',    cost:   1.20, minPrice:   9.99, upc: '850001234567',  carrier: 'lyca',    color: '—',         serialized: true,  onHand: 84, status: 'active', discount: false, nonRev: false },
  { id: 'SIM-TM-3CUT',    name: 'T-Mobile Prepaid SIM',      cat: 'sim',    cost:   1.50, minPrice:  10.00, upc: '850001234574',  carrier: 'tmobile', color: '—',         serialized: true,  onHand: 56, status: 'active', discount: false, nonRev: false },
  { id: 'SIM-ATT-3CUT',   name: 'AT&T Prepaid SIM',          cat: 'sim',    cost:   1.50, minPrice:  10.00, upc: '850001234581',  carrier: 'att',     color: '—',         serialized: true,  onHand: 41, status: 'active', discount: false, nonRev: false },
  { id: 'SIM-VZ-3CUT',    name: 'Verizon Prepaid SIM',       cat: 'sim',    cost:   1.80, minPrice:  10.00, upc: '850001234598',  carrier: 'verizon', color: '—',         serialized: true,  onHand: 22, status: 'active', discount: false, nonRev: false },
  { id: 'SIM-ULTRA',      name: 'Ultra Mobile SIM',          cat: 'sim',    cost:   1.20, minPrice:   9.99, upc: '850001234604',  carrier: 'ultra',   color: '—',         serialized: true,  onHand: 4,  status: 'active', discount: false, nonRev: false },
  { id: 'SIM-GEN-3CUT',   name: 'GenMobile SIM',             cat: 'sim',    cost:   1.20, minPrice:   9.99, upc: '850001234611',  carrier: 'genmobile', color: '—',       serialized: true,  onHand: 5,  status: 'active', discount: false, nonRev: false },
  { id: 'ESIM-TM-QR',     name: 'T-Mobile eSIM QR',          cat: 'sim',    cost:   0.50, minPrice:   5.00, upc: '',              carrier: 'tmobile', color: '—',         serialized: false, onHand: 0,  status: 'active', discount: false, nonRev: true },

  // Accessories — non-serialized
  { id: 'ACC-CHRG-USBC20',name: 'USB-C 20W Charger',         cat: 'accessories', cost: 6.20, minPrice: 14.99, upc: '194253015203', carrier: '',     color: 'White',     serialized: false, onHand: 36, status: 'active', discount: true, nonRev: false },
  { id: 'ACC-CABLE-USBC', name: 'USB-C to USB-C Cable 1m',   cat: 'accessories', cost: 2.40, minPrice:  9.99, upc: '194253015210', carrier: '',     color: 'White',     serialized: false, onHand: 58, status: 'active', discount: true, nonRev: false },
  { id: 'ACC-CASE-IPH16', name: 'Silicone Case — iPhone 16', cat: 'accessories', cost: 4.80, minPrice: 19.99, upc: '194253015227', carrier: '',     color: 'Assorted',  serialized: false, onHand: 24, status: 'active', discount: true, nonRev: false },
  { id: 'ACC-SCRN-IPH16', name: 'Tempered Glass — iPhone 16',cat: 'accessories', cost: 1.10, minPrice: 12.99, upc: '194253015234', carrier: '',     color: 'Clear',     serialized: false, onHand: 3,  status: 'active', discount: true, nonRev: false },
  { id: 'ACC-EARB-BUDS',  name: 'Wireless Earbuds — Lite',   cat: 'accessories', cost: 8.40, minPrice: 24.99, upc: '194253015241', carrier: '',     color: 'White',     serialized: false, onHand: 14, status: 'active', discount: true, nonRev: false },
  { id: 'ACC-PWRBANK-10K',name: 'Power Bank 10,000 mAh',     cat: 'accessories', cost: 7.80, minPrice: 29.99, upc: '194253015258', carrier: '',     color: 'Black',     serialized: false, onHand: 9,  status: 'active', discount: true, nonRev: false },
  { id: 'ACC-CARMNT',     name: 'Magnetic Car Mount',        cat: 'accessories', cost: 3.20, minPrice: 14.99, upc: '194253015265', carrier: '',     color: 'Black',     serialized: false, onHand: 18, status: 'active', discount: true, nonRev: false },

  // PINs / Vouchers — non-serialized (PIN issued at sale)
  { id: 'PIN-ATT-25',     name: 'AT&T $25 Refill PIN',       cat: 'pins',   cost:  23.50, minPrice:  25.00, upc: '',              carrier: 'att',     color: '—',         serialized: false, onHand: 999,status: 'active', discount: false, nonRev: false },
  { id: 'PIN-ATT-40',     name: 'AT&T $40 Refill PIN',       cat: 'pins',   cost:  37.60, minPrice:  40.00, upc: '',              carrier: 'att',     color: '—',         serialized: false, onHand: 999,status: 'active', discount: false, nonRev: false },
  { id: 'PIN-TM-30',      name: 'T-Mobile $30 PIN',          cat: 'pins',   cost:  28.20, minPrice:  30.00, upc: '',              carrier: 'tmobile', color: '—',         serialized: false, onHand: 999,status: 'active', discount: false, nonRev: false },
  { id: 'PIN-VZ-50',      name: 'Verizon $50 PIN',           cat: 'pins',   cost:  47.00, minPrice:  50.00, upc: '',              carrier: 'verizon', color: '—',         serialized: false, onHand: 999,status: 'active', discount: false, nonRev: false },

  // Devices & MiFi — serialized
  { id: 'MIFI-FRANKLIN',  name: 'Franklin T10 Hotspot',      cat: 'devices', cost: 49.00, minPrice:  79.00, upc: '857230001230', carrier: 'tmobile', color: 'Black',     serialized: true,  onHand: 6,  status: 'active', discount: true,  nonRev: false },
  { id: 'TF-HINT-5G',     name: 'Tracfone 5G Home Internet Gateway', cat: 'devices', cost: 99.00, minPrice: 129.00, upc: '616960301245', carrier: 'tracfone', color: 'White', serialized: true,  onHand: 4,  status: 'active', discount: false, nonRev: false },
  { id: 'TAB-A9-32',      name: 'Galaxy Tab A9 32GB Wi-Fi',  cat: 'devices', cost: 118.00, minPrice: 149.00, upc: '887276923405', carrier: '',       color: 'Graphite',  serialized: true,  onHand: 2,  status: 'active', discount: true,  nonRev: false },

  // Other
  { id: 'GIFT-WRAP',      name: 'Gift Bag (small)',          cat: 'other',  cost:   0.30, minPrice:   1.00, upc: '',              carrier: '',        color: 'Kraft',     serialized: false, onHand: 120,status: 'active', discount: false, nonRev: true  },
  { id: 'PROMO-LANYARD',  name: 'Qpay Lanyard (promo)',      cat: 'other',  cost:   0.00, minPrice:   0.00, upc: '',              carrier: '',        color: 'Red',       serialized: false, onHand: 8,  status: 'inactive', discount: false, nonRev: true },
];

// Recent stock movements — for activity feeds
const STOCK_MOVES = [
  { id: 'm1', sku: 'IPH16-128-BLK', delta: +5, kind: 'receive', ref: 'PO-7821', ts: '2026-05-06 14:21', user: 'M. Alvarez' },
  { id: 'm2', sku: 'SIM-LYCA-3CUT', delta: -1, kind: 'sale',    ref: 'QP-A8K2', ts: '2026-05-07 10:14', user: 'M. Alvarez' },
  { id: 'm3', sku: 'ACC-CHRG-USBC20', delta: -2, kind: 'sale',  ref: 'QP-A8K1', ts: '2026-05-07 09:48', user: 'M. Alvarez' },
  { id: 'm4', sku: 'IPH17P-1TB-TI', delta: +2, kind: 'receive', ref: 'PO-7820', ts: '2026-05-05 16:02', user: 'R. Diaz' },
  { id: 'm5', sku: 'ACC-SCRN-IPH16', delta: -1, kind: 'adjust', ref: 'damaged', ts: '2026-05-04 11:30', user: 'M. Alvarez' },
];

Object.assign(window, { INVENTORY_CATEGORIES, SKUS, STOCK_MOVES });
