// Verizon Account Lookup — VIP NR identity verification (secure SMS link → OTP → security code).
// Demo outcomes (lookup result, device type, link delivery, customer response, OTP/code result)
// live in the Verizon demo panel — never in the screen itself.

const VZT = {
  en: {
    smsTitle: 'Secure link verification', smartphone: 'Smartphone', basic: 'Basic phone', dataOnly: 'Data-only device',
    deviceType: 'Device category', sendingLink: 'Sending secure link…', waitingLink: 'Waiting for customer response',
    sendError: 'Unable to send secure link', sendErrorSub: 'The secure link could not be delivered to this number.', resendLink: 'Resend secure link',
    linkSentTo: 'Secure link sent to', retryNote: '2 SMS attempts maximum.', linkExpiresIn: 'Expires in',
    deniedOnce: 'First attempt denied. Sending a second secure link…', timeoutOnce: 'First attempt timed out. Sending a second secure link…',
    attempt: 'Attempt', of: 'of',
    secTitle: 'OTP Verification', secSubBasic: 'This line uses a basic phone — verify with an OTP.', secSubData: 'This line is on a data-only device — verify with an OTP.', secSubTimeout: 'Both SMS verification attempts timed out — OTP Verification is enabled. A 6-digit OTP has been sent to the customer.', secSubDeniedTimeout: 'The first SMS attempt was denied and the second timed out — OTP Verification is enabled. A 6-digit OTP has been sent to the customer.',
    secPinSentTo: 'OTP sent by text to', secPinAskReadback: 'Ask the customer to read back the 6-digit OTP, then enter it below.', secResend: 'Resend OTP', secResendIn: 'Resend OTP in', secContinueCode: 'Continue with Security Code', secResent: 'A new OTP has been sent.', otpExpiresIn: 'Expires in',
    secPinLabel: 'Enter 6-digit OTP', secMaxAttempts: 'Maximum 3 attempts', secPinAttemptsLeft: 'attempt(s) remaining', secPinWrong: 'Incorrect OTP — ask the customer to read it again.',
    secCodeTitle: 'Security code', secCodeSub: 'OTP validation failed 3 times — verify with the security code.', secCodeMaxAttempts: 'Maximum 5 attempts',
    secCodeLabel: 'Enter security code', secCodeAttemptsLeft: 'attempt(s) remaining', secCodeWrong: 'Incorrect security code.',
    submit: 'Submit',
    blocked24Title: 'Account locked for 24 hours', blocked24Body: 'The second SMS verification attempt was denied. Account lookup access is blocked for 24 hours.',
    blockedTitle: 'Account temporarily blocked', blockedBody: 'This line is blocked from verification due to previous failed attempts. You can try again at:', blockedUnblockAt: 'Unblocks at',
    blockedFinalTitle: 'Account access blocked', blockedFinalBody: 'OTP and security code validation both failed. No additional attempts are allowed for 24 hours.',
    startOver: 'Start over', close: 'Close', verifiedVia: 'Verified via', viaSms: 'secure link', viaPin: 'OTP', viaCode: 'security code', identityVerified: 'Identity verified',
    deviceInfo: 'Device Info', planType: 'Plan type', pricePlanId: 'Plan ID', planPrice: 'Plan price', pricePlanDescription: 'Plan description', deviceId: 'Device ID/IMEI', modelFamily: 'Model name', networkType: 'Device type', emailId: 'Email ID', acctNo: 'Account No.', simNumber: 'Sim Number', autoPayStatus: 'Auto Pay Status', enabled: 'Enabled', disabled: 'Disabled', linesTitle: 'Lines on this account', phoneInvalid: 'Mobile number is not valid', lineLabel: 'Line',
    stepVerify: 'VERIFY', stepLookup: 'PHONE', viewDetails: 'View details',
  },
  es: {
    smsTitle: 'Verificación por enlace seguro', smartphone: 'Smartphone', basic: 'Teléfono básico', dataOnly: 'Dispositivo solo datos',
    deviceType: 'Categoría del dispositivo', sendingLink: 'Enviando enlace seguro…', waitingLink: 'Esperando la respuesta del cliente',
    sendError: 'No se pudo enviar el enlace seguro', sendErrorSub: 'El enlace seguro no se pudo entregar a este número.', resendLink: 'Reenviar enlace seguro',
    linkSentTo: 'Enlace seguro enviado a', retryNote: 'Máximo 2 intentos de SMS.', linkExpiresIn: 'Expira en',
    deniedOnce: 'Primer intento denegado. Enviando un segundo enlace seguro…', timeoutOnce: 'El primer intento agotó el tiempo. Enviando un segundo enlace seguro…',
    attempt: 'Intento', of: 'de',
    secTitle: 'Verificación por OTP', secSubBasic: 'Esta línea usa un teléfono básico — verifique con un OTP.', secSubData: 'Esta línea está en un dispositivo solo datos — verifique con un OTP.', secSubTimeout: 'Ambos intentos de verificación por SMS agotaron el tiempo — la verificación por OTP está habilitada. Se envió un OTP de 6 dígitos al cliente.', secSubDeniedTimeout: 'El primer intento de SMS fue denegado y el segundo agotó el tiempo — la verificación por OTP está habilitada. Se envió un OTP de 6 dígitos al cliente.',
    secPinSentTo: 'OTP enviado por mensaje a', secPinAskReadback: 'Pida al cliente que lea el OTP de 6 dígitos y luego ingréselo a continuación.', secResend: 'Reenviar OTP', secResendIn: 'Reenviar OTP en', secContinueCode: 'Continuar con código de seguridad', secResent: 'Se ha enviado un nuevo OTP.', otpExpiresIn: 'Expira en',
    secPinLabel: 'Ingrese el OTP de 6 dígitos', secMaxAttempts: 'Máximo 3 intentos', secPinAttemptsLeft: 'intento(s) restante(s)', secPinWrong: 'OTP incorrecto — pida al cliente que lo lea de nuevo.',
    secCodeTitle: 'Código de seguridad', secCodeSub: 'La validación del OTP falló 3 veces — verifique con el código de seguridad.', secCodeMaxAttempts: 'Máximo 5 intentos',
    secCodeLabel: 'Ingrese el código de seguridad', secCodeAttemptsLeft: 'intento(s) restante(s)', secCodeWrong: 'Código de seguridad incorrecto.',
    submit: 'Enviar',
    blocked24Title: 'Cuenta bloqueada por 24 horas', blocked24Body: 'El segundo intento de verificación por SMS fue denegado. El acceso a la consulta de cuenta está bloqueado por 24 horas.',
    blockedTitle: 'Cuenta bloqueada temporalmente', blockedBody: 'Esta línea está bloqueada para verificación debido a intentos fallidos anteriores. Puede intentarlo de nuevo a las:', blockedUnblockAt: 'Se desbloquea a las',
    blockedFinalTitle: 'Acceso a la cuenta bloqueado', blockedFinalBody: 'La validación del OTP y del código de seguridad fallaron. No se permiten intentos adicionales durante 24 horas.',
    startOver: 'Empezar de nuevo', close: 'Cerrar', verifiedVia: 'Verificado vía', viaSms: 'enlace seguro', viaPin: 'OTP', viaCode: 'código de seguridad', identityVerified: 'Identidad verificada',
    deviceInfo: 'Información del dispositivo', planType: 'Tipo de plan', pricePlanId: 'ID del plan', planPrice: 'Precio del plan', pricePlanDescription: 'Descripción del plan', deviceId: 'ID del dispositivo/IMEI', modelFamily: 'Nombre del modelo', networkType: 'Tipo de dispositivo', emailId: 'Correo electrónico', acctNo: 'Número de cuenta', simNumber: 'Número de SIM', autoPayStatus: 'Estado de pago automático', enabled: 'Habilitado', disabled: 'Deshabilitado', linesTitle: 'Líneas de esta cuenta', phoneInvalid: 'El número de móvil no es válido', lineLabel: 'Línea',
    stepVerify: 'VERIFICAR', stepLookup: 'TELÉFONO', viewDetails: 'Ver detalles',
  },
};

const VZ_SMS_WAIT = 60, VZ_OTP_TTL = 90, VZ_RESEND_COOLDOWN = 60;
const VZ_BLOCK_KEY = 'qpay-verizon-al-blocks';
function vzGetBlock(phone) { try { return JSON.parse(localStorage.getItem(VZ_BLOCK_KEY) || '{}')[phone] || 0; } catch (e) { return 0; } }
function vzSetBlock(phone, ts) {
  try { const m = JSON.parse(localStorage.getItem(VZ_BLOCK_KEY) || '{}'); if (ts) m[phone] = ts; else delete m[phone]; localStorage.setItem(VZ_BLOCK_KEY, JSON.stringify(m)); } catch (e) {}
}
const vzFmtUnblock = (ts) => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

const VZ_ACCT = { name: 'Elena Ruiz', balance: 70.0, email: 'james.hope@verizon.com', acctNo: 'A36180244977' };
const VZ_LINES = [
  { phone: '1234567890', deviceCategory: 'smartphone', deviceId: '355234108847592', modelFamily: 'iPhone 14', networkType: '5GE', simNumber: '89148000009712669961', plan: { planType: 'IN', pricePlanId: '28359', planPrice: 35.00, pricePlanDescription: '$35-0MB-2020-VOICE-PLAN', autoPay: true } },
  { phone: '1234567891', deviceCategory: 'smartphone', deviceId: '355234108847593', modelFamily: 'Galaxy S24', networkType: '4G LTE', simNumber: '89148000009712669962', plan: { planType: 'IN', pricePlanId: '30214', planPrice: 20.00, pricePlanDescription: '$20-1GB-2021-DATA-ADDON', autoPay: true } },
  { phone: '1234567892', deviceCategory: 'basic', deviceId: '355234108847594', modelFamily: 'Alcatel GO FLIP 3', networkType: '3G', simNumber: '89148000009712669963', plan: { planType: 'OUT', pricePlanId: '31889', planPrice: 10.00, pricePlanDescription: '$10-INTL-2022-TEXT-PLAN', autoPay: false } },
  { phone: '1234567893', deviceCategory: 'data', deviceId: '355234108847595', modelFamily: 'Inseego MiFi X Pro', networkType: '5GE', simNumber: '89148000009712669964', plan: { planType: 'IN', pricePlanId: '27650', planPrice: 5.00, pricePlanDescription: '$5-VOICEMAIL-2019-ADDON', autoPay: true } },
  { phone: '1234567894', deviceCategory: 'smartphone', deviceId: '355234108847596', modelFamily: 'iPhone 15 Pro', networkType: '4G LTE', simNumber: '89148000009712669965', plan: { planType: 'IN', pricePlanId: '29901', planPrice: 55.00, pricePlanDescription: '$55-UNL-2023-PREMIUM-PLAN', autoPay: false } },
];

const VZLink = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 17H7a5 5 0 010-10h2"/><path d="M15 7h2a5 5 0 010 10h-2"/><path d="M8 12h8"/></svg>;
const VZStop = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8" strokeLinecap="round"/></svg>;
const vzRedBox = { background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' };
const vzSageBox = { background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' };

function VZDetailRow({ label, children, mono }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-border-soft last:border-0">
      <span className="text-[12px] text-text-2 flex-shrink-0">{label}</span>
      <span className={'text-[13px] font-semibold text-text-1 text-right min-w-0 break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children}</span>
    </div>
  );
}

function VZLineDrawer({ line, phoneFmt, tr, vt, onClose }) {
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  const dcLabel = line.deviceCategory === 'smartphone' ? vt.smartphone : line.deviceCategory === 'basic' ? vt.basic : vt.dataOnly;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">{phoneFmt}</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">{dcLabel}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="rounded-xl border border-border-soft bg-surface-2 p-4">
            <div className="flex items-center gap-2 mb-2.5"><span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.phone}</span><span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{vt.deviceInfo}</span></div>
            <VZDetailRow label={vt.deviceId} mono>{line.deviceId}</VZDetailRow>
            <VZDetailRow label={vt.modelFamily}>{line.modelFamily}</VZDetailRow>
            <VZDetailRow label={vt.networkType}>{line.networkType}</VZDetailRow>
            <VZDetailRow label={vt.simNumber} mono>{line.simNumber}</VZDetailRow>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-4 mt-4">
            <div className="flex items-center gap-2 mb-2.5"><span className="w-4 h-4 inline-flex text-text-3 flex-shrink-0">{Icon.plan}</span><span className="text-[12px] font-bold tracking-tight-2 text-text-1 whitespace-nowrap">{tr.alPlan}</span></div>
            <VZDetailRow label={vt.planType}>{line.plan.planType}</VZDetailRow>
            <VZDetailRow label={vt.pricePlanId} mono>{line.plan.pricePlanId}</VZDetailRow>
            <VZDetailRow label={vt.planPrice} mono>${line.plan.planPrice.toFixed(2)}</VZDetailRow>
            <VZDetailRow label={vt.pricePlanDescription}>{line.plan.pricePlanDescription}</VZDetailRow>
            <VZDetailRow label={vt.autoPayStatus}><span className={line.plan.autoPay ? 'text-qp-sage font-semibold' : 'text-text-2'}>{line.plan.autoPay ? vt.enabled : vt.disabled}</span></VZDetailRow>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnPrimary onClick={onClose} className="flex-1 justify-center">{vt.close}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

function VZTerminal({ title, body, unblockAt, vt, onStartOver, onClose }) {
  return (
    <div className="anim-in">
      <div className="py-4 flex flex-col items-center text-center">
        <span className="w-16 h-16 rounded-2xl grid place-items-center mb-4 text-qp-red" style={{ background: 'rgba(185,35,29,0.08)' }}><span className="w-8 h-8 inline-flex">{VZStop}</span></span>
        <h3 className="text-[20px] font-bold tracking-tight-3 text-text-1 m-0">{title}</h3>
        <p className="text-[13px] text-text-2 max-w-[440px] mt-2 mb-0 leading-relaxed" style={{ textWrap: 'pretty' }}>{body}</p>
        {unblockAt > 0 && <div className="mt-3 px-3.5 py-2 rounded-lg bg-surface-2 border border-border-soft text-[13px] font-bold text-text-1">{vt.blockedUnblockAt}: {vzFmtUnblock(unblockAt)}</div>}
      </div>
      <FlowFooter>
        <div className="flex-1" />
        <ALNeg onClick={onStartOver}><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{vt.startOver}</ALNeg>
        <BtnPrimary onClick={onClose}>{vt.close}</BtnPrimary>
      </FlowFooter>
    </div>
  );
}

// OTP / security-code boxes — design-system VInputOtp, same wrapper as Cricket's PIN step.
function VZOtpField({ length, resetKey, invalid, onChange, onEnter }) {
  const read = (el) => Array.from(el.querySelectorAll('.qp-otp input')).map(i => i.value).join('');
  return (
    <div onChange={(e) => onChange(read(e.currentTarget))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } }}>
      {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { key: resetKey, length, integerOnly: true, mask: true, size: 'large', invalid, autoFocus: true })}
    </div>
  );
}

// Countdown block used by the secure-link and OTP cards.
function VZCountdown({ label, secs, warnAt = 15 }) {
  return (
    <div className="text-right flex-shrink-0">
      <div className="text-[11px] text-text-2">{label}</div>
      <div className={'text-[18px] font-bold font-mono tabular-nums ' + (secs <= warnAt ? 'text-qp-red' : 'text-text-1')}>{vzMmss(secs)}</div>
    </div>
  );
}

function VerizonAccountLookup({ tr, mode = 'lookup', onCancel, onChangeCarrier, onAdd }) {
  const lang = tr === t.es ? 'es' : 'en';
  const L = (en, es) => (lang === 'es' ? es : en);
  const vt = VZT[lang];
  const [tw, setTw] = useVzTw();
  const carrierObj = CARRIERS.find(c => c.id === 'verizon');
  const planList = PLANS.verizon || [];
  const currentPlan = planList[0];

  const [phone, setPhone] = React.useState('');
  const [stage, setStage] = React.useState('lookup');
  const [secondaryReason, setSecondaryReason] = React.useState(null);
  const [firstSmsOutcome, setFirstSmsOutcome] = React.useState(null);
  const [smsAttempt, setSmsAttempt] = React.useState(1);
  const [smsPhase, setSmsPhase] = React.useState('sending'); // sending|waiting|denied1|timeout1|error
  const [smsSendErrorCount, setSmsSendErrorCount] = React.useState(0);
  const sendCallCountRef = React.useRef(0);
  const [smsTimer, setSmsTimer] = React.useState(VZ_SMS_WAIT);
  const [secPin, setSecPin] = React.useState('');
  const [otpKey, setOtpKey] = React.useState(0);
  const [secPinAttempts, setSecPinAttempts] = React.useState(0);
  const [secPinError, setSecPinError] = React.useState(false);
  const [secPinResent, setSecPinResent] = React.useState(false);
  const [secPinResendCount, setSecPinResendCount] = React.useState(0);
  const [resendCooldown, setResendCooldown] = React.useState(0);
  const [otpExpireTimer, setOtpExpireTimer] = React.useState(VZ_OTP_TTL);
  const [secCode, setSecCode] = React.useState('');
  const [codeKey, setCodeKey] = React.useState(0);
  const [secCodeAttempts, setSecCodeAttempts] = React.useState(0);
  const [secCodeError, setSecCodeError] = React.useState(false);
  const [verifiedVia, setVerifiedVia] = React.useState(null);
  const [selectedPlan, setSelectedPlan] = React.useState(null);
  const [detailsPlan, setDetailsPlan] = React.useState(null);
  const [planAck, setPlanAck] = React.useState(false);
  const [selectedLineIdx, setSelectedLineIdx] = React.useState(0);
  const [openLineIdx, setOpenLineIdx] = React.useState(null);
  const [phoneTouched, setPhoneTouched] = React.useState(false);
  const [blockTick, setBlockTick] = React.useState(0);
  const selectedLine = VZ_LINES[selectedLineIdx];

  const full = phone.length === 10;
  const found = full && tw.lookup !== 'notFound';
  const notFound = full && tw.lookup === 'notFound';
  const storedBlock = found ? vzGetBlock(phone) : 0;
  const blockUntilTs = found && tw.lookup === 'blocked' ? Date.now() + 24 * 3600 * 1000 : storedBlock;
  const isCurrentlyBlocked = found && blockUntilTs > Date.now();
  const fmtPhone = (n) => { const p = n.padEnd(10, '•'); return `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6, 10)}`; };
  const press = (k) => { if (k === 'del') setPhone(p => p.slice(0, -1)); else setPhone(p => (p.length < 10 ? p + k : p)); setPhoneTouched(true); };

  const deviceType = React.useMemo(() => {
    if (!found) return null;
    if (tw.deviceType !== 'auto') return tw.deviceType;
    const m = phone.split('').reduce((a, d) => a + (+d), 0) % 5;
    return m <= 2 ? 'smartphone' : m === 3 ? 'basic' : 'data';
  }, [phone, found, tw.deviceType]);
  const dcLabel = deviceType === 'smartphone' ? vt.smartphone : deviceType === 'basic' ? vt.basic : vt.dataOnly;

  const beginVerification = () => {
    if (!found || isCurrentlyBlocked) return;
    if (deviceType === 'smartphone') { setSmsAttempt(1); setStage('vzsms'); }
    else { setSecondaryReason(deviceType); setStage('vzsecondary'); }
  };

  React.useEffect(() => {
    if (stage !== 'lookup') return;
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter') { beginVerification(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, phone, found, isCurrentlyBlocked, deviceType]);

  const sendSms = () => {
    setSmsPhase('sending');
    const callIdx = sendCallCountRef.current++;
    setTimeout(() => {
      const fails = tw.linkSend === 'always' || (tw.linkSend === 'first' && callIdx === 0);
      setSmsPhase(fails ? 'error' : 'waiting');
    }, 1000);
  };
  React.useEffect(() => { if (stage === 'vzsms') sendSms(); }, [stage, smsAttempt]);

  React.useEffect(() => {
    if (stage !== 'vzsms' || smsPhase !== 'waiting') return;
    setSmsTimer(VZ_SMS_WAIT);
    const iv = setInterval(() => setSmsTimer(s => (s > 0 ? s - 1 : 0)), 1000);
    const to = setTimeout(() => onSmsTimeout(), VZ_SMS_WAIT * 1000);
    return () => { clearInterval(iv); clearTimeout(to); };
  }, [stage, smsPhase, smsAttempt]);

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const to = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(to);
  }, [resendCooldown]);
  React.useEffect(() => { if (!secPinResent) return; const id = setTimeout(() => setSecPinResent(false), 5000); return () => clearTimeout(id); }, [secPinResent]);

  const freshOtp = () => { setSecPin(''); setOtpKey(k => k + 1); setOtpExpireTimer(VZ_OTP_TTL); setResendCooldown(VZ_RESEND_COOLDOWN); };
  React.useEffect(() => { if (stage === 'vzsecondary') freshOtp(); }, [stage]);
  React.useEffect(() => {
    if (stage !== 'vzsecondary') return;
    const iv = setInterval(() => setOtpExpireTimer(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(iv);
  }, [stage, otpKey]);
  React.useEffect(() => {
    if (stage !== 'vzsecondary' || otpExpireTimer > 0) return;
    if (secPinResendCount >= 2) { setStage('vzseccode'); return; }
    setSecPinResent(true); setSecPinResendCount(c => c + 1); freshOtp();
  }, [otpExpireTimer, stage]);

  const reset = () => {
    setPhone(''); setStage('lookup'); setSecondaryReason(null); setFirstSmsOutcome(null); setSmsAttempt(1); setSmsSendErrorCount(0); sendCallCountRef.current = 0;
    setSecPin(''); setSecPinAttempts(0); setSecPinError(false); setSecPinResent(false); setSecPinResendCount(0); setResendCooldown(0);
    setSecCode(''); setSecCodeAttempts(0); setSecCodeError(false); setVerifiedVia(null);
    setSelectedPlan(null); setPlanAck(false); setSelectedLineIdx(0); setPhoneTouched(false);
  };

  const granted = () => setStage(mode === 'changePlan' ? 'selectplan' : 'account');
  const block24 = (next) => { vzSetBlock(phone, Date.now() + 24 * 3600 * 1000); setBlockTick(x => x + 1); setStage(next); };
  const onSmsAllow = () => { setVerifiedVia('sms'); granted(); };
  const onSmsDeny = () => {
    if (smsAttempt === 1) { setSmsPhase('denied1'); setFirstSmsOutcome('denied'); setTimeout(() => setSmsAttempt(2), 1400); }
    else block24('vzblocked24');
  };
  const onSmsTimeout = () => {
    if (smsAttempt === 1) { setSmsPhase('timeout1'); setFirstSmsOutcome('timeout'); setTimeout(() => setSmsAttempt(2), 1400); }
    else { setSecondaryReason('timeout'); setStage('vzsecondary'); }
  };
  const retryAfterSendError = () => {
    if (smsSendErrorCount >= 1) { setStage('vzseccode'); return; }
    setSmsSendErrorCount(c => c + 1); sendSms();
  };

  const submitSecPin = () => {
    if (secPin.length !== 6 || otpExpireTimer === 0) return;
    if (tw.otpResult !== 'incorrect') { setVerifiedVia('pin'); granted(); return; }
    const next = secPinAttempts + 1;
    setSecPinAttempts(next); setSecPinError(true); setSecPin(''); setOtpKey(k => k + 1);
    if (next >= 3) setStage('vzseccode');
  };
  const resendSecPin = () => {
    if (resendCooldown > 0) return;
    setSecPinError(false); setSecPinResent(true); setSecPinResendCount(c => c + 1); freshOtp();
  };
  const submitSecCode = () => {
    if (secCode.length !== 4) return;
    if (tw.codeResult !== 'incorrect') { setVerifiedVia('code'); granted(); return; }
    const next = secCodeAttempts + 1;
    setSecCodeAttempts(next); setSecCodeError(true); setSecCode(''); setCodeKey(k => k + 1);
    if (next >= 5) block24('vzblockedfinal');
  };

  const addChangePlan = () => {
    if (!selectedPlan || !onAdd) return;
    onAdd({ title: `${carrierObj.name} ${tr.cpServicePayment}`, sub: `${fmtPhone(phone)} · ${selectedPlan.name}`,
      price: selectedPlan.price, icon: Icon.plan, meta: { carrier: carrierObj, phone, plan: selectedPlan, changePlan: true } });
  };

  const verifyStages = ['vzsms', 'vzsecondary', 'vzseccode', 'vzblocked24', 'vzblockedfinal'];
  const inPlanFlow = mode === 'changePlan';
  const stepMap = inPlanFlow
    ? { lookup: 1, ...Object.fromEntries(verifyStages.map(s => [s, 2])), selectplan: 3, confirm: 4, disclaimer: 5 }
    : { lookup: 1, ...Object.fromEntries(verifyStages.map(s => [s, 2])), account: 3 };
  const steps = inPlanFlow
    ? [{ n: 1, label: vt.stepLookup }, { n: 2, label: vt.stepVerify }, { n: 3, label: tr.cpStepChange }, { n: 4, label: tr.cpStepConfirm }, { n: 5, label: tr.cpStepPay }]
    : [{ n: 1, label: vt.stepLookup }, { n: 2, label: vt.stepVerify }, { n: 3, label: tr.alStepAccount }];
  const backBtn = (to) => <BtnGhost onClick={to}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;
  const viaLabel = verifiedVia === 'sms' ? vt.viaSms : verifiedVia === 'pin' ? vt.viaPin : verifiedVia === 'code' ? vt.viaCode : '';
  const waiting = stage === 'vzsms' && smsPhase === 'waiting';
  const smsMsg = { sending: vt.sendingLink, denied1: vt.deniedOnce, timeout1: vt.timeoutOnce, error: vt.sendError, waiting: vt.waitingLink }[smsPhase];
  const otpDisabledStyle = 'h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-text-1 hover:border-text-3 transition-colors flex items-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-text-2 disabled:hover:border-border-strong';

  return (
    <div>
      <FlowHead onBack={onCancel} title={mode === 'changePlan' ? tr.planChangeTitle : tr.accountLookupTitle} sub={mode === 'changePlan' ? tr.planChangeDesc : tr.accountLookupDesc}
        step={stepMap[stage] ?? 1} steps={steps} carrierId="verizon" onChangeCarrier={onChangeCarrier} tr={tr} />

      <FlowCard>
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[1fr_auto] gap-8 items-start">
              <div>
                <div className={'bg-surface-2 border rounded-2xl p-5 ' + (phoneTouched && phone.length > 0 && !full ? 'border-qp-red' : 'border-border-soft')}>
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2">{tr.alPhoneLabel}</div>
                  <div className="font-mono text-[34px] font-bold tabular-nums tracking-tight-3 text-text-1 flex items-center whitespace-nowrap">
                    <span className={phone.length === 0 ? 'text-text-3' : ''}>{fmtPhone(phone)}</span>
                    {!full && <span className="inline-block w-0.5 h-7 bg-qp-red animate-pulse ml-1" />}
                  </div>
                </div>
                {phoneTouched && phone.length > 0 && !full && <div className="mt-1.5 text-[12px] font-semibold text-qp-red">{vt.phoneInvalid}</div>}
                {notFound && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={vzRedBox}>
                    <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                    <div><div className="text-[13px] font-bold text-text-1">{tr.alNotFound}</div><p className="text-[12px] text-text-2 m-0 mt-0.5">{tr.alNotFoundSub}</p></div>
                  </div>
                )}
                {isCurrentlyBlocked && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={vzRedBox}>
                    <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{VZStop}</span>
                    <div>
                      <div className="text-[13px] font-bold text-text-1">{vt.blockedTitle}</div>
                      <p className="text-[12px] text-text-2 m-0 mt-0.5">{vt.blockedBody}</p>
                      <p className="text-[12px] font-bold text-qp-red m-0 mt-1.5">{vt.blockedUnblockAt}: {vzFmtUnblock(blockUntilTs)}</p>
                    </div>
                  </div>
                )}
              </div>
              <GenKeypad onPress={press} deleteLabel={L('Delete', 'Borrar')} />
            </div>
            {found && !isCurrentlyBlocked && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{tr.alMatchedLine}</div>
                <div className="rounded-xl border p-5" style={vzSageBox}>
                  <div className="flex items-center gap-6">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{tr.alNumber}</div>
                      <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{fmtPhone(phone)}</div>
                    </div>
                    <ALCol label={vt.deviceType}><span className="inline-flex items-center gap-1.5"><span className="w-3.5 h-3.5 inline-flex text-text-3">{Icon.phone}</span>{dcLabel}</span></ALCol>
                    <ALCol label={tr.alAcctDetails}>
                      <span className="inline-flex items-center gap-1.5 text-text-3"><span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>{tr.alHiddenDetail}</span>
                    </ALCol>
                  </div>
                </div>
              </div>
            )}
            <FlowFooter>
              {backBtn(onCancel)}
              <div className="flex-1" />
              <BtnPrimary disabled={!found || isCurrentlyBlocked} onClick={beginVerification}>{tr.alBeginVerify}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'vzsms' && (
          <div className="anim-in">
            <StepHeading title={vt.smsTitle} sub={`${vt.smartphone} · ${vt.attempt} ${smsAttempt} ${vt.of} 2`} />
            <div className="flex items-center gap-3 rounded-xl border p-4" style={smsPhase === 'error' ? vzRedBox : vzSageBox}>
              <span className={'w-10 h-10 rounded-lg grid place-items-center flex-shrink-0 ' + (smsPhase === 'error' ? 'bg-qp-red/10 text-qp-red' : 'bg-qp-sage/10 text-qp-sage')}>
                {smsPhase === 'sending' ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full inline-block q-spin" /> : <span className="w-5 h-5 inline-flex">{smsPhase === 'error' ? VZStop : VZLink}</span>}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold text-text-1">{smsMsg}</div>
                <div className="text-[12px] text-text-2 mt-0.5">{smsPhase === 'error' ? vt.sendErrorSub : <>{vt.linkSentTo} <span className="font-mono tabular-nums">{fmtPhone(phone)}</span></>}</div>
              </div>
              {waiting && <VZCountdown label={vt.linkExpiresIn} secs={smsTimer} />}
            </div>
            <FieldHint>{vt.retryNote}</FieldHint>
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              {smsPhase === 'error' && (smsSendErrorCount >= 1
                ? <BtnPrimary onClick={retryAfterSendError}>{vt.secContinueCode}</BtnPrimary>
                : <ALOutline onClick={retryAfterSendError}><span className="w-4 h-4 inline-flex">{VZLink}</span>{vt.resendLink}</ALOutline>)}
            </FlowFooter>
          </div>
        )}

        {stage === 'vzsecondary' && (
          <div className="anim-in">
            <StepHeading title={vt.secTitle} sub={secondaryReason === 'basic' ? vt.secSubBasic : secondaryReason === 'data' ? vt.secSubData : (firstSmsOutcome === 'denied' ? vt.secSubDeniedTimeout : vt.secSubTimeout)} />
            <div className="flex items-start gap-3 rounded-xl border p-3.5" style={vzSageBox}>
              <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.mail}</span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold text-text-1">{vt.secPinSentTo} <span className="font-mono tabular-nums">{fmtPhone(phone)}</span></div>
                <p className="text-[12px] text-text-2 m-0 mt-0.5">{vt.secPinAskReadback}</p>
              </div>
              <VZCountdown label={vt.otpExpiresIn} secs={otpExpireTimer} />
            </div>
            {secPinResent && <div className="mt-3 flex items-center gap-2 text-qp-sage text-[12px] font-semibold anim-in"><span className="w-4 h-4 inline-flex">{Icon.check}</span>{vt.secResent}</div>}
            <div className="mt-4 rounded-xl border border-border-soft bg-surface-2 p-5">
              <FieldLabel>{vt.secPinLabel}</FieldLabel>
              <VZOtpField length={6} resetKey={otpKey} invalid={secPinError} onChange={(v) => { setSecPinError(false); setSecPin(v); }} onEnter={submitSecPin} />
              {secPinError && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{vt.secPinWrong}</div>}
              <div className="flex items-center justify-between mt-2">
                <FieldHint>{vt.secMaxAttempts}</FieldHint>
                <div className="text-[11px] font-semibold text-text-3">{3 - secPinAttempts} {vt.secPinAttemptsLeft}</div>
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              {secPinResendCount >= 2
                ? <ALOutline onClick={() => setStage('vzseccode')}>{vt.secContinueCode}</ALOutline>
                : <button type="button" disabled={resendCooldown > 0} onClick={resendSecPin} className={otpDisabledStyle}>
                    <span className="w-4 h-4 inline-flex">{ALSend}</span>{resendCooldown > 0 ? `${vt.secResendIn} ${vzMmss(resendCooldown)}` : vt.secResend}</button>}
              <BtnPrimary disabled={secPin.length !== 6 || otpExpireTimer === 0} onClick={submitSecPin}>{vt.submit}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'vzseccode' && (
          <div className="anim-in">
            <StepHeading title={vt.secCodeTitle} sub={vt.secCodeSub} />
            <div className="rounded-xl border border-border-soft bg-surface-2 p-5">
              <FieldLabel>{vt.secCodeLabel}</FieldLabel>
              <VZOtpField length={4} resetKey={codeKey} invalid={secCodeError} onChange={(v) => { setSecCodeError(false); setSecCode(v); }} onEnter={submitSecCode} />
              {secCodeError && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{vt.secCodeWrong}</div>}
              <div className="flex items-center justify-between mt-2">
                <FieldHint>{vt.secCodeMaxAttempts}</FieldHint>
                <div className="text-[11px] font-semibold text-text-3">{5 - secCodeAttempts} {vt.secCodeAttemptsLeft}</div>
              </div>
            </div>
            <FlowFooter>
              <div className="flex-1" />
              <BtnPrimary disabled={secCode.length !== 4} onClick={submitSecCode}>{vt.submit}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'vzblocked24' && <VZTerminal title={vt.blocked24Title} body={vt.blocked24Body} unblockAt={vzGetBlock(phone)} vt={vt} onStartOver={reset} onClose={onCancel} />}
        {stage === 'vzblockedfinal' && <VZTerminal title={vt.blockedFinalTitle} body={vt.blockedFinalBody} unblockAt={vzGetBlock(phone)} vt={vt} onStartOver={reset} onClose={onCancel} />}

        {stage === 'account' && (
          <div className="anim-in">
            <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold">
              <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>{vt.identityVerified}
              {verifiedVia && <span className="text-text-3 font-medium">· {vt.verifiedVia} {viaLabel}</span>}
            </div>
            <div className="rounded-xl border p-5" style={vzSageBox}>
              <div className="flex items-center gap-5">
                <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{tr.alOwner}</div>
                  <div className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none whitespace-nowrap">{VZ_ACCT.name}</div>
                </div>
                <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{tr.alNumber}</div>
                  <div className="text-[13px] font-semibold text-text-1 font-mono tabular-nums whitespace-nowrap">{fmtPhone(phone)}</div>
                </div>
                <div className="pr-5 border-r border-qp-sage/20 flex-shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1 whitespace-nowrap">{tr.alStatus}</div>
                  <div className="text-[13px] font-semibold text-qp-sage whitespace-nowrap">● {tr.alActive}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] text-text-2 truncate">{vt.emailId}: <span className="font-semibold text-text-1">{VZ_ACCT.email}</span></div>
                  <div className="text-[13px] text-text-2 mt-1 truncate">{vt.acctNo}: <span className="font-semibold text-text-1">{VZ_ACCT.acctNo}</span></div>
                </div>
              </div>
            </div>
            <div className="mt-5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{vt.linesTitle} ({VZ_LINES.length})</div>
              <div className="grid grid-cols-3 gap-3">
                {VZ_LINES.map((ln, i) => {
                  const active = i === selectedLineIdx;
                  return (
                    <div key={ln.phone} role="radio" aria-checked={active} tabIndex={0} onClick={() => setSelectedLineIdx(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedLineIdx(i); } }}
                      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all flex flex-col cursor-pointer text-left ' + (active ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
                      <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' + (active ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
                        <div className="min-w-0">
                          <div className={'text-[10px] font-bold uppercase tracking-[0.08em] ' + (active ? 'text-qp-red' : 'text-text-3')}>{vt.lineLabel} {i + 1}</div>
                          <div className="text-[14px] font-bold tracking-tight-2 text-text-1 font-mono tabular-nums whitespace-nowrap">{fmtPhone(ln.phone)}</div>
                        </div>
                        <span className="flex items-baseline gap-0.5 flex-shrink-0">
                          <span className="text-[11px] font-bold text-text-2">$</span>
                          <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none">{ln.plan.planPrice.toFixed(0)}</span>
                          <span className="text-[10px] font-semibold text-text-3 ml-0.5">/mo</span>
                        </span>
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="text-[12px] text-text-2 leading-snug truncate mb-3">{ln.plan.pricePlanDescription}</div>
                        <div className="flex flex-col gap-1.5 mb-3">
                          {[[vt.modelFamily, ln.modelFamily], ['Network', ln.networkType], [vt.planType, ln.plan.planType]].map(([k, v]) => (
                            <div key={k} className="flex items-baseline justify-between gap-3 min-w-0"><span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 whitespace-nowrap">{k}</span><span className="text-[12px] font-semibold text-text-1 truncate text-right">{v}</span></div>
                          ))}
                        </div>
                        <div className="mt-auto pt-3 border-t border-border-soft flex justify-center">
                          <span role="button" tabIndex={0} onClick={e => { e.stopPropagation(); setSelectedLineIdx(i); setOpenLineIdx(i); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setSelectedLineIdx(i); setOpenLineIdx(i); } }}
                            className="text-[11px] font-bold text-qp-red hover:underline cursor-pointer">{vt.viewDetails}</span>
                          </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <FlowFooter>
              <div className="flex-1" />
              <button disabled className="h-11 px-5 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-3 opacity-60 cursor-not-allowed flex items-center gap-2 whitespace-nowrap" title={tr.comingSoon}><span className="w-4 h-4 inline-flex">{Icon.plan}</span>{tr.alChangePlan} · {fmtPhone(selectedLine.phone)}</button>
              <button disabled className="h-11 px-6 rounded-xl bg-qp-red/40 text-white text-[13px] font-bold cursor-not-allowed flex items-center gap-2 whitespace-nowrap" title={tr.comingSoon}><span className="w-4 h-4 inline-flex">{Icon.refill}</span>{tr.alRefill} · {fmtPhone(selectedLine.phone)}</button>
            </FlowFooter>
          </div>
        )}

        {stage === 'selectplan' && (
          <div className="anim-in">
            <StepHeading title={tr.cpSelectTitle} sub={tr.cpSelectSub} />
            <div className="grid grid-cols-3 gap-3 items-stretch">
              {planList.map(p => <window.PlanCardDetailed key={p.id} plan={p} selected={selectedPlan?.id === p.id} current={currentPlan?.id === p.id} onSelect={() => setSelectedPlan(p)} onDetails={setDetailsPlan} />)}
            </div>
            <FlowFooter>
              {backBtn(() => setStage('lookup'))}
              <div className="flex-1" />
              <ALNeg onClick={onCancel}><span className="w-4 h-4 inline-flex">{VZStop}</span>{tr.cpKeep}</ALNeg>
              <BtnPrimary disabled={!selectedPlan} onClick={() => setStage('confirm')}>{tr.cpContinue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'confirm' && selectedPlan && (
          <div className="anim-in">
            <StepHeading title={tr.cpConfirmTitle} sub={tr.cpConfirmSub} />
            <div className="grid grid-cols-3 gap-x-3 gap-y-1 items-stretch">
              <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">{tr.cpCurrentPlan}</div>
              <div></div>
              <div className="self-end text-center text-[11px] font-bold uppercase tracking-[0.08em] text-qp-red">{tr.cpNewPlan}</div>
              <window.PlanCardDetailed plan={currentPlan} current onDetails={setDetailsPlan} />
              <div className="self-center justify-self-center w-9 h-9 rounded-full border border-border-soft bg-surface grid place-items-center text-text-2">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <window.PlanCardDetailed plan={selectedPlan} selected onDetails={setDetailsPlan} />
            </div>
            <FlowFooter>
              {backBtn(() => setStage('selectplan'))}
              <div className="flex-1" />
              <ALNeg onClick={onCancel}><span className="w-4 h-4 inline-flex">{VZStop}</span>{tr.cpKeep}</ALNeg>
              <BtnPrimary onClick={() => setStage('disclaimer')}>{tr.cpContinue}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {stage === 'disclaimer' && selectedPlan && (
          <div className="anim-in">
            <StepHeading title={tr.cpDiscTitle} sub={tr.cpDiscSub} />
            <Disclosure body={tr.cpDisclaimer} acked={planAck} onAck={setPlanAck} label={tr.cpDiscAck} />
            <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <div className="flex justify-between items-center text-[12px] text-text-2"><span>{selectedPlan.name} — {tr.cpChangeLine}</span><span className="font-mono tabular-nums">${selectedPlan.price.toFixed(2)}</span></div>
              <div className="pt-2.5 mt-1 border-t border-border-soft flex justify-between items-center text-[16px] font-bold text-text-1"><span>{tr.cpDueToday}</span><span className="font-mono tabular-nums">${selectedPlan.price.toFixed(2)}</span></div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('confirm'))}
              <div className="flex-1" />
              <ALNeg onClick={onCancel}><span className="w-4 h-4 inline-flex">{VZStop}</span>{tr.cpKeep}</ALNeg>
              <BtnPrimary disabled={!planAck} onClick={addChangePlan}>{tr.cpAddToCart} · ${selectedPlan.price.toFixed(2)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {openLineIdx !== null && <VZLineDrawer line={VZ_LINES[openLineIdx]} phoneFmt={fmtPhone(VZ_LINES[openLineIdx].phone)} tr={tr} vt={vt} onClose={() => setOpenLineIdx(null)} />}
      {detailsPlan && window.PlanDetailsDrawer && (
        <window.PlanDetailsDrawer plan={detailsPlan} carrier={carrierObj} isSelected={selectedPlan?.id === detailsPlan.id}
          onClose={() => setDetailsPlan(null)} onSelect={() => { setSelectedPlan(detailsPlan); setDetailsPlan(null); }} />
      )}

      <VZTwPanel lang={lang} title={L('Verizon demo', 'Demo Verizon')}>
        <GenTwRow title={L('Lookup result', 'Resultado de la búsqueda')} hint={L('Applies when a 10-digit number is entered.', 'Se aplica al ingresar un número de 10 dígitos.')}>
          <Seg fullWidth value={tw.lookup} onChange={v => setTw('lookup', v)} options={[{ value: 'found', label: L('Found', 'Encontrada') }, { value: 'notFound', label: L('Not found', 'No encontrada') }, { value: 'blocked', label: L('Blocked', 'Bloqueada') }]} />
        </GenTwRow>
        <GenTwRow title={L('Device category', 'Categoría del dispositivo')} hint={L('Auto picks it from the number. Smartphone uses the secure link; the others go straight to OTP.', 'Auto la elige según el número. Smartphone usa el enlace seguro; los demás van directo al OTP.')}>
          <GenTwSelect value={tw.deviceType} onChange={v => setTw('deviceType', v)} options={[['auto', 'Auto'], ['smartphone', vt.smartphone], ['basic', vt.basic], ['data', vt.dataOnly]]} />
        </GenTwRow>
        <GenTwRow title={L('Secure link delivery', 'Entrega del enlace seguro')}>
          <Seg fullWidth value={tw.linkSend} onChange={v => setTw('linkSend', v)} options={[{ value: 'ok', label: L('Delivered', 'Entregado') }, { value: 'first', label: L('Fails once', 'Falla 1 vez') }, { value: 'always', label: L('Always fails', 'Siempre falla') }]} />
        </GenTwRow>
        <GenTwRow title={L('Customer response', 'Respuesta del cliente')} hint={waiting ? L('Sends the customer\u2019s reply to the waiting secure link.', 'Envía la respuesta del cliente al enlace en espera.') : L('Available while a secure link is waiting for a response.', 'Disponible mientras un enlace seguro espera respuesta.')}>
          <div className="grid grid-cols-3 gap-1.5">
            {[['allow', L('Allow', 'Permitir'), onSmsAllow], ['deny', L('Deny', 'Denegar'), onSmsDeny], ['timeout', L('No response', 'Sin respuesta'), onSmsTimeout]].map(([k, label, fn]) => (
              <button key={k} type="button" disabled={!waiting} onClick={fn}
                className="h-9 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 hover:border-qp-red hover:text-qp-red transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border-soft disabled:hover:text-text-1">{label}</button>
            ))}
          </div>
        </GenTwRow>
        <GenTwRow title={L('OTP result', 'Resultado del OTP')}>
          <Seg fullWidth value={tw.otpResult} onChange={v => setTw('otpResult', v)} options={[{ value: 'correct', label: L('Correct', 'Correcto') }, { value: 'incorrect', label: L('Incorrect', 'Incorrecto') }]} />
        </GenTwRow>
        <GenTwRow title={L('Security code result', 'Resultado del código')}>
          <Seg fullWidth value={tw.codeResult} onChange={v => setTw('codeResult', v)} options={[{ value: 'correct', label: L('Correct', 'Correcto') }, { value: 'incorrect', label: L('Incorrect', 'Incorrecto') }]} />
        </GenTwRow>
        {storedBlock > 0 && (
          <GenTwRow title={L('24-hour block on this number', 'Bloqueo de 24 horas en este número')}>
            <button type="button" onClick={() => { vzSetBlock(phone, 0); setBlockTick(x => x + 1); }} className="w-full h-9 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 hover:border-qp-red hover:text-qp-red transition-colors">{L('Clear block', 'Quitar bloqueo')}</button>
          </GenTwRow>
        )}
      </VZTwPanel>
    </div>
  );
}

window.VerizonAccountLookup = VerizonAccountLookup;
