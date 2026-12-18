// Simple Mobile — Number Change (spec: simple-mobile-cd-feature-numberchange-ds-spec.md).
// Stepper 01 CARRIER → 02 LOOKUP → 03 VERIFY → 04 CONFIRM, launched from the Simple Mobile hub tile.
// Built from the GenMobile Number Change parts (FlowHead · FlowCard · keypad phone step · GAReviewCard ·
// VMessage · VToast · VLoader · drawer shell · flows panel). QPAY tokens only — no carrier colours.
// 02 and 03 mirror GenMobile Number Change UI + logic (user request), with the confirm drawer before lookup,
// no Send Link and a 90s Resend PIN.
// Named exception (user-approved): 04 calls POST /order/phone-change directly — no cart line, no price.

const SM_NC_INACTIVE = ['INACTIVE', 'PASTDUE', 'PAST_DUE', 'EXPIRED', 'DEACTIVATED', 'SUSPENDED']; // utilities/index.js:1
const SM_NC_STATUSES = ['ACTIVE', ...SM_NC_INACTIVE];
const SM_NC_PHONE_RE = /^\(?\d{3}\)?[-\s]?\d{3}[-\s]?\d{4}$/; // utilities/index.js:16
const SM_NC_TWEAK_DEFAULTS = { customer: 'found', cart: 'clear', pinState: 'notVerified', verifyMode: 'pin', status: 'ACTIVE', lock: false, api: 'success' };
// Mock values (design review). Lookup: any valid number finds the line, except numbers ending 0000.
const SM_NC_MOCK = { phone: '3055551234', imei: '356789104523871', zip: '33130', esnPhone: '3055550188', pin: '1234', pinLock: '0000', pinFb1: '1241', pinFb2: '1250' };

// UI copy for the current flow. EN = legacy keys + GenMobile CPNI strings. ES = draft translations for design
// review (the spec lists these keys as missing from es.json — Open Question 2). Not wired to a control.
const SM_NC_COPY = {
  en: {
    title: 'Number Change', sub: 'Give the line a new phone number', steps: ['CARRIER', 'LOOKUP', 'VERIFY', 'CONFIRM'], back: 'Back', cancel: 'Cancel',
    drawerQ: 'Are you sure you want to change your number?', yes: 'YES, Change Number',
    wireless: 'Phone Number', submit: 'Begin verification', numberRequired: 'Number required', numberInvalid: 'Phone Number must be valid',
    notFoundTitle: 'Account Not Found', unableFind: 'Unable to find the customer', cartBlocked: 'Finish or remove the SPIFD transaction in the cart to continue.',
    matched: 'Matched Line', number: 'Number', status: 'Status', accountDetails: 'Account details', hidden: 'Hidden until verified', active: 'Active', locked: 'Line locked',
    verifyTitle: 'VERIFY PIN', pinFor: 'Account PIN for', expired: 'PIN session expired after 15 minutes — enter the PIN again.',
    cpniMsg: 'Please enter the account PIN to access additional features.', cpniSub: 'Ask the customer for their 4-digit account PIN, then enter it below.',
    enterPin: 'Enter PIN', enterOtp: 'Enter OTP', validatePin: 'Validate PIN', pinRequired: 'PIN is required', pinInvalid: 'Invalid PIN, please try again',
    resendIn: (n) => `Resend PIN in ${n}s`, resend: 'Resend PIN', resent: 'A new PIN has been sent. Enter it above.',
    confirmCard: 'Confirm the below details', confirmSub: 'Check the line below, then tap Change Number to give it a new phone number.',
    confirmSubDone: 'The carrier has given this line a new phone number.',
    mainPhone: 'Main Phone Number', imei: 'Current IMEI', zip: 'Zip Code', replaced: 'Replaced', replacedNote: 'No longer on this line',
    blocked: (s) => `This line is ${s}. Number change is only available for active lines.`, 
    changeNumber: 'Change Number', done: 'Done', ok: 'Phone number changed successfully!', failed: (m) => `Failed to change phone number. Error: ${m}`,
    okSub: () => 'The line keeps the same device and ZIP code. Tap Done to go back to Simple Mobile.', skipped: 'PIN verification (03) was skipped because the line is past due.', record: 'Change record', removed: 'Previous number removed', assigned: 'New number assigned by the carrier', assignedSub: 'The customer receives it from Simple Mobile.', blockedTitle: 'Number change unavailable', lockTitle: 'This line is locked', lockSub: 'Line lock only blocks Upgrade and SIM Swap. You can still change the number.', failedTitle: 'Number change failed',
    fbTitle: 'Text code unavailable', fbSub: 'The carrier couldn\u2019t send a code to this number. Ask the customer for their 4-digit account PIN instead.',
    fbCarrier: 'Carrier message:', fbMock: 'Mock carrier message — a text code can\u2019t be sent to this line.', fbMock2: 'Mock carrier message — text messaging is unavailable for this line.',
    lockTitle: 'Sorry You can no longer Proceed.', lockBody: 'Please contact Customer Service to Access Your Account.', lockSupport: '1-888-424-6344 Pin: 56827',
    tabPhone: 'Phone Number', tabEsn: 'ESN', esnLabel: 'ESN*', esnRequired: 'ESN is Required', esnInvalid: 'ESN must be at least 15 digits long',
    loaderChange: 'Changing Phone Number...', reset: 'Flows reset — back to the normal flow.',
  },
  es: {
    title: 'Cambio de número', sub: 'Asigne un nuevo número de teléfono a la línea', steps: ['OPERADOR', 'BÚSQUEDA', 'VERIFICAR', 'CONFIRMAR'], back: 'Atrás', cancel: 'Cancelar',
    drawerQ: '¿Está seguro de que desea cambiar su número?', yes: 'SÍ, cambiar número',
    wireless: 'Número de teléfono', submit: 'Iniciar verificación', numberRequired: 'Número requerido', numberInvalid: 'El número de teléfono debe ser válido',
    notFoundTitle: 'Cuenta no encontrada', unableFind: 'No se pudo encontrar al cliente', cartBlocked: 'Termine o quite la transacción SPIFD del carrito para continuar.',
    matched: 'Línea encontrada', number: 'Número', status: 'Estado', accountDetails: 'Datos de la cuenta', hidden: 'Ocultos hasta verificar', active: 'Activa', locked: 'Línea bloqueada',
    verifyTitle: 'VERIFICAR PIN', pinFor: 'PIN de la cuenta para', expired: 'La sesión del PIN expiró después de 15 minutos — ingrese el PIN de nuevo.',
    cpniMsg: 'Ingrese el PIN de la cuenta para acceder a funciones adicionales.', cpniSub: 'Pida al cliente su PIN de 4 dígitos y escríbalo abajo.',
    enterPin: 'Ingrese el PIN', enterOtp: 'Ingrese el OTP', validatePin: 'Validar PIN', pinRequired: 'El PIN es obligatorio', pinInvalid: 'PIN no válido, inténtelo de nuevo',
    resendIn: (n) => `Reenviar PIN en ${n}s`, resend: 'Reenviar PIN', resent: 'Se envió un nuevo PIN. Ingréselo arriba.',
    confirmCard: 'Confirme los siguientes datos', confirmSub: 'Revise la línea y toque Cambiar número para asignarle un número nuevo.',
    confirmSubDone: 'El operador asignó un nuevo número de teléfono a esta línea.',
    mainPhone: 'Número de teléfono principal', imei: 'IMEI actual', zip: 'Código postal', replaced: 'Reemplazado', replacedNote: 'Ya no está en esta línea',
    blocked: (s) => `Esta línea está ${s}. El cambio de número solo está disponible para líneas activas.`,
    changeNumber: 'Cambiar número', done: 'Listo', ok: '¡Número de teléfono cambiado con éxito!', failed: (m) => `No se pudo cambiar el número de teléfono. Error: ${m}`,
    okSub: () => 'La línea conserva el mismo equipo y código postal. Toque Listo para volver a Simple Mobile.', skipped: 'Se omitió la verificación del PIN (03) porque la línea tiene pagos vencidos.', record: 'Registro del cambio', removed: 'Número anterior eliminado', assigned: 'Nuevo número asignado por el operador', assignedSub: 'El cliente lo recibe de Simple Mobile.', blockedTitle: 'Cambio de número no disponible', lockTitle: 'Esta línea está bloqueada', lockSub: 'El bloqueo de línea solo impide Upgrade y SIM Swap. Aún puede cambiar el número.', failedTitle: 'No se pudo cambiar el número',
    loaderChange: 'Cambiando número de teléfono...', reset: 'Opciones restablecidas — flujo normal.',
  },
};

const smNcFmtParen = (d) => d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d;
const smNcFmtDash = (d) => d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d;
// GA events kept from legacy (gaTracking.js). Design review: logged to the console.
const smNcGa = (name, params) => { try { console.info('[GA]', name, params || {}); } catch (e) {} };
// Error codes like "12410: " are stripped from OTP / PIN messages before display (store/otp.js:67-71).
const smNcClean = (m) => String(m || '').replace(/^\s*\d{5}:\s*/, '');

// ── Confirm drawer — QPAY drawer shell (CricketReadDrawer: portal into #stage, right side, 460px) with the legacy question ──
function SmNcConfirmDrawer({ T, onYes, onCancel }) {
  React.useEffect(() => {
    const prev = document.activeElement;
    const t = setTimeout(() => { const b = document.querySelector('#sm-nc-dlg [data-foot] button:last-of-type'); b && b.focus(); }, 30);
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); onCancel(); } };
    window.addEventListener('keydown', onKey);
    // Drawer sits at z-[1002]/[1003] so it stays above the app Tweaks panel (z-60) and the flows cog (z-1001).
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  }, []);
  const stage = document.getElementById('stage');
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onCancel} className="absolute inset-0 bg-black/40 z-[1002]" />
      <div id="sm-nc-dlg" role="dialog" aria-modal="true" aria-labelledby="sm-nc-dlg-t" aria-describedby="sm-nc-dlg-q" className="absolute right-0 top-0 bottom-0 w-[460px] max-w-full bg-surface border-l border-border-soft z-[1003] flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 id="sm-nc-dlg-t" className="text-base font-bold tracking-tight-2 text-text-1 m-0">{T.title}</h3>
          <button type="button" onClick={onCancel} aria-label={T.cancel} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-6">
          <div className="flex items-start gap-3 rounded-xl border border-border-soft bg-surface-2 p-4">
            <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px" aria-hidden="true">{Icon.phone}</span>
            <p id="sm-nc-dlg-q" className="text-[14px] font-semibold text-text-1 m-0 leading-snug">{T.drawerQ}</p>
          </div>
        </div>
        <div data-foot className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onCancel} className="flex-1 justify-center">{T.cancel}</BtnGhost>
          <BtnPrimary onClick={onYes} className="flex-1 justify-center">{T.yes}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

// ── 03 VERIFY — local copy of GenMobile GMCpniForm (same UI + logic) with the Simple Mobile changes:
//    no Send Link block, Resend PIN cooldown 90s. GenMobile itself is untouched.
function SmNcCpniForm({ T, expected, onValid, onWrong, autoFocus = true, idPrefix = 'sm-nc-cpni', backBtn, fallback = false }) {
  // fallback: PIN used because the text code failed (carrier 12416 / 12503) — no intro box and no Resend PIN timer.
  const [pin, setPin] = React.useState('');
  const [err, setErr] = React.useState(null);
  const [cooldown, setCooldown] = React.useState(90);
  const [resent, setResent] = React.useState(false);
  const [otpKey, setOtpKey] = React.useState(0);
  React.useEffect(() => { if (cooldown <= 0) return; const t = setTimeout(() => setCooldown(c => c - 1), 1000); return () => clearTimeout(t); }, [cooldown]);
  React.useEffect(() => { if (!resent) return; const t = setTimeout(() => setResent(false), 2800); return () => clearTimeout(t); }, [resent]);
  const resendPin = () => { if (cooldown > 0) return; setPin(''); setErr(null); setCooldown(90); setResent(true); setOtpKey(k => k + 1); };
  const resendBtn = (
    <button type="button" disabled={cooldown > 0} onClick={resendPin}
      className="h-11 px-5 rounded-xl border border-border-strong bg-surface text-[13px] font-semibold text-text-2 hover:text-text-1 hover:border-text-3 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-qp-red">
      <i className="pi pi-send text-[14px] leading-none" aria-hidden="true"></i>{cooldown > 0 ? T.resendIn(cooldown) : T.resend}
    </button>
  );
  const validate = (v = pin) => {
    if (!v) { setErr(T.pinRequired); return; }
    if (v !== String(expected)) { if (onWrong && onWrong(v)) return; setErr(T.pinInvalid); return; } // onWrong: optional hook (Device Upgrade uses it for the 12432 lock)
    setErr(null); onValid();
  };
  return (
    <div>
      {!fallback && <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
        <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.pin}</span>
        <div>
          <div className="text-[13px] font-bold text-text-1">{T.cpniMsg}</div>
          <p className="text-[12px] text-text-2 m-0 mt-0.5">{T.cpniSub}</p>
        </div>
      </div>}
      <div className={(fallback ? '' : 'mt-4 ') + 'rounded-xl border border-border-soft bg-surface-2 p-5'}>
        <FieldLabel>{fallback ? T.enterPin : (T.enterOtp || T.enterPin)}</FieldLabel>
        <div className="flex gap-3 items-center flex-wrap">
          <div key={otpKey} id={idPrefix + '-pin'} role="group" aria-label={fallback ? T.enterPin : (T.enterOtp || T.enterPin)} aria-describedby={idPrefix + '-err'}
            onChange={e => { const v = Array.from(e.currentTarget.querySelectorAll('.qp-otp input')).map(i => i.value).join(''); setPin(v); setErr(null); }}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); validate(); } }}>
            {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { length: 4, integerOnly: true, mask: true, size: 'large', invalid: !!err, autoFocus })}
          </div>
          {!backBtn && <BtnPrimary disabled={pin.length !== 4} onClick={() => validate()}>{T.validatePin}</BtnPrimary>}
          {!backBtn && !fallback && resendBtn}
        </div>
        {resent && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-sage anim-in" role="status"><span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>{T.resent}</div>}
        <div id={idPrefix + '-err'} aria-live="polite">{err && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{err}</div>}</div>
      </div>
      {backBtn && (
        <FlowFooter>
          {backBtn}
          <div className="flex-1" />
          {!fallback && resendBtn}
          <BtnPrimary disabled={pin.length !== 4} onClick={() => validate()}>{T.validatePin}</BtnPrimary>
        </FlowFooter>
      )}
    </div>
  );
}

// ── Flows (tweaks) panel — exactly the spec's Tweaks Panel table; same control/look as the Tracfone / GenMobile panels ──
function SmNcFlowsPanel({ tw, setTw, onClose, onReset, at, onJump }) {
  const drag = useFlowPanelDrag();
  const s = (k) => (v) => setTw(k, v);
  return (
    <div ref={drag.ref} style={drag.style} role="dialog" aria-label="Simple Mobile Number Change flows" className="absolute bottom-[70px] right-4 z-[1001] w-[350px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">Simple Mobile Number Change</h5>
        <div className="flex items-center gap-1.5">
          {drag.handle}
          <button type="button" onClick={onReset} aria-label="Reset all flow options to the normal flow" title="Reset to normal flow"
            className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
          <button type="button" onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <div className="rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test values">
          {[['Phone (found)', 'Any 10 digits'], ['Phone ending 0000', 'Account Not Found'], ['Account PIN', SM_NC_MOCK.pin], ['PIN → fallback (12416)', SM_NC_MOCK.pinFb1], ['PIN → fallback (12503)', SM_NC_MOCK.pinFb2], ['PIN → Locked (12432)', SM_NC_MOCK.pinLock]].map(([k, v]) => (
            <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
          ))}
        </div>

        <GMGroup>Jump to</GMGroup>
        <GMRow first title="Screen" note="Opens a step with the test number filled in, using the options below. Reset returns to 02 with everything cleared.">
          <GMSeg label="Jump to screen" options={[{ value: 'lookup', label: '02' }, { value: 'verify', label: '03' }, { value: 'confirm', label: '04' }, { value: 'done', label: '04 ✓' }]} value={at} onChange={onJump} />
        </GMRow>

        <GMGroup>02 · Lookup</GMGroup>
        <GMRow first title="Account lookup result" note="Not found → Account Not Found banner on 02 for any number (on 03 / 04 it sends you back to 02). Found → Matched Line card; numbers ending 0000 are still not found.">
          <GMSeg label="Account lookup result" options={[{ value: 'found', label: 'Found' }, { value: 'notFound', label: 'Not found' }]} value={tw.customer} onChange={s('customer')} />
        </GMRow>
        <GMRow title="Cart (B11)" note="SPIFD item in cart → Begin verification is disabled, with the reason shown under the matched line.">
          <GMSeg label="Cart" options={[{ value: 'clear', label: 'Clear' }, { value: 'spifd', label: 'SPIFD item' }]} value={tw.cart} onChange={s('cart')} />
        </GMRow>

        <GMGroup>03 · Verify PIN</GMGroup>
        <GMRow first title="PIN status" note="Not verified → 03 asks for the PIN. Verified → 03 is skipped (on 03 it jumps to 04). Expired → back to 03 with the 15-min notice above the PIN boxes.">
          <GMSeg label="PIN status" options={[{ value: 'notVerified', label: 'Not verified' }, { value: 'verified', label: 'Verified' }, { value: 'expired', label: 'Expired' }]} value={tw.pinState} onChange={s('pinState')} />
        </GMRow>
        <GMRow title="Verify mode" note="Forces the 03 screen: PIN (default) · PIN fallback (carrier 12416 / 12503 — text code unavailable notice above the PIN) · Locked (12432 — no inputs, Back only). In PIN mode the test PINs 1241 / 1250 / 0000 trigger the same states through the normal flow.">
          <GMSeg label="Verify mode" options={[{ value: 'pin', label: 'PIN' }, { value: 'fallback', label: 'PIN fallback' }, { value: 'locked', label: 'Locked' }]} value={tw.verifyMode} onChange={s('verifyMode')} />
        </GMRow>

        <GMGroup>04 · Line</GMGroup>
        <GMRow first title="Line 1 status" note="Shown on the 02 matched line. Anything but ACTIVE shows the 04 blocked message and disables Change Number. PASTDUE also skips 03 VERIFY: lookup goes straight to 04, switching to it on 03 jumps to 04, and switching away on a skipped 04 returns to 03.">
          <select value={tw.status} onChange={e => setTw('status', e.target.value)} aria-label="Line 1 status"
            className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {SM_NC_STATUSES.map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </GMRow>
        <GMRow title="Line lock" note="On → “Line locked” on the 02 matched line and an info note on 04. Legacy: lock blocks Upgrade / SIM Swap only, so Change Number stays enabled.">
          <GMSeg label="Line lock" options={[{ value: false, label: 'Off' }, { value: true, label: 'On' }]} value={tw.lock} onChange={s('lock')} />
        </GMRow>

        <GMGroup>04 · API</GMGroup>
        <GMRow first title="Number Change result" note="POST /order/phone-change, applied when you tap Change Number. Success → done state + success message. Error w/ message → error message (title + carrier detail). Network error → exception path. Changing it on 04 re-arms the button.">
          <GMSeg label="Number Change result" options={[{ value: 'success', label: 'Success' }, { value: 'error', label: 'Error w/ message' }, { value: 'network', label: 'Network error' }]} value={tw.api} onChange={s('api')} />
        </GMRow>
      </div>
    </div>
  );
}

function SimpleMobileNumberChange({ tr, showTweaksBtn, cartItems = [], onCancel, onChangeCarrier, onDone }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const [tw, setTwState] = React.useState(() => {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('sm-nc-flows-v1') || '{}'); } catch (e) {}
    const t = { ...SM_NC_TWEAK_DEFAULTS }; Object.keys(t).forEach(k => { if (k in saved) t[k] = saved[k]; }); return t;
  });
  const [vmTick, setVmTick] = React.useState(0); // re-applies Verify mode even when the same option is clicked again
  const setTw = (k, v) => { setTwState(st => ({ ...st, [k]: v })); if (k === 'verifyMode') setVmTick(t => t + 1); };
  React.useEffect(() => { try { localStorage.setItem('sm-nc-flows-v1', JSON.stringify(tw)); } catch (e) {} }, [tw]);
  const [twOpen, setTwOpen] = React.useState(false);

  const [stage, setStage] = React.useState('lookup'); // lookup (02 PHONE) | verify (03 CPNI PIN) | confirm
  const [phone, setPhone] = React.useState('');
  const [lookupType, setLookupType] = React.useState('LINE'); // LINE (phone) | HANDSET (ESN) — same switch as Device Upgrade 02
  const [esn, setEsn] = React.useState('');
  const [valInit, setValInit] = React.useState(false);
  const [notFound, setNotFound] = React.useState(false);
  const [pastDueEntry, setPastDueEntry] = React.useState(false);
  // 04 CONFIRM
  const [submit, setSubmit] = React.useState('idle'); // idle | submitting | done | error
  const [errMsg, setErrMsg] = React.useState('');
  const [loaderMsg, setLoaderMsg] = React.useState(null);

  const [toasts, setToasts] = React.useState([]);
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms, fn) => { timers.current.push(setTimeout(fn, ms)); };
  const toast = (severity, summary, life = 6000) => {
    const id = Date.now() + Math.random();
    setToasts(a => [...a, { id, severity, summary }]);
    later(life, () => setToasts(a => a.filter(t => t.id !== id)));
  };
  React.useEffect(() => { smNcGa('subscriber_tool_opened', { tool_type: 'number_change', line_number: 0 }); }, []); // I1

  const T = SM_NC_COPY.en; // Language tweak removed (user request); ES draft copy kept below for when es.json lands
  const back = T.back;

  // ── 02 PHONE — same logic as GenMobile Number Change 02 (gm-flow.jsx F1) ──
  const isFound = (p, cust = tw.customer) => cust === 'found' && p.length === 10 && !p.endsWith('0000'); // mock: any number except ****0000
  const cartBlocked = tw.cart === 'spifd' || cartItems.some(it => JSON.stringify(it || {}).includes('spifd-transaction')); // B11
  const isEsn = lookupType === 'HANDSET';
  const typed = isEsn ? esn : phone;
  const full = isEsn ? 15 : 10;
  const typedFound = tw.customer === 'found' && typed.length === full && !typed.endsWith('0000'); // mock: anything except ****0000
  const linePhone = isEsn ? SM_NC_MOCK.esnPhone : phone; // ESN lookup → the line's phone comes back from the carrier
  const enableSearchCustomer = typed.length === full && !cartBlocked;
  const phoneErr = !valInit ? null : isEsn ? (!esn.length ? T.esnRequired : esn.length !== 15 ? T.esnInvalid : null) : (phone.length === 0 ? T.numberRequired : phone.length !== 10 ? T.numberInvalid : null);
  const press = (k) => {
    setNotFound(false);
    const set = isEsn ? setEsn : setPhone;
    if (k === 'clr') { set(''); setValInit(false); return; }
    if (k === 'del') { set(p => p.slice(0, -1)); return; }
    set(p => { if (p.length >= full) return p; const n = p + k; if (n.length === full) setValInit(true); return n; });
  };
  const switchTab = (t) => { if (t === lookupType) return; setLookupType(t); setValInit(false); setNotFound(false); };
  const [drawer, setDrawer] = React.useState(false);
  const openConfirm = () => { if (enableSearchCustomer) setDrawer(true); };
  const submitLookup = () => {
    setDrawer(false);
    if (!enableSearchCustomer) return;
    smNcGa('number_change_confirmed');
    smNcGa('phone_lookup_submitted', { lookup_type: lookupType });
    if (!typedFound) { smNcGa('phone_lookup_result', { result: 'not_found', amount_due: null }); setNotFound(true); return; }
    smNcGa('phone_lookup_result', { result: 'found', amount_due: 0 });
    setNotFound(false); setSubmit('idle'); setErrMsg('');
    if (tw.status === 'PASTDUE' || tw.pinState === 'verified') { setPastDueEntry(true); setStage('confirm'); } // B4 · PIN already verified → skip 03
    else { setPastDueEntry(false); setStage('verify'); }
  };
  React.useEffect(() => {
    if (stage !== 'lookup' || loaderMsg || drawer) return;
    const onKey = (e) => {
      const tgt = e.target;
      if (tgt.closest && tgt.closest('input,select,textarea,[role="dialog"]')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter' && tgt.tagName !== 'BUTTON') { e.preventDefault(); openConfirm(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, phone, esn, lookupType, tw, loaderMsg, cartBlocked, drawer]);

  // ── 03 VERIFY — CPNI PIN (SmNcCpniForm): 4-digit PIN, Resend PIN 90s ──
  const onCpniValid = () => { smNcGa('pin_validated'); setStage('confirm'); };
  // 03 states: pin (default) · fallback (carrier 12416 / 12503 → PIN instead of a text code) · locked (12432)
  const [vm, setVm] = React.useState(tw.verifyMode || 'pin');
  const [fbCode, setFbCode] = React.useState('12416'); // carrier error behind the fallback notice
  React.useEffect(() => { if (stage === 'verify') { setVm(tw.verifyMode || 'pin'); setFbCode('12416'); } }, [stage, tw.verifyMode, vmTick]);
  const onPinWrong = (v) => {
    if (v === SM_NC_MOCK.pinLock) { setVm('locked'); return true; } // 12432
    if (v === SM_NC_MOCK.pinFb1 || v === SM_NC_MOCK.pinFb2) { setFbCode(v === SM_NC_MOCK.pinFb1 ? '12416' : '12503'); setVm('fallback'); smNcGa('pin_fallback_triggered'); return true; } // carrier 12416 / 12503 → fallback
    return false;
  };

  // ── 04 CONFIRM — B6 eligibility, B7 lock ignored, B9 success test, B10 direct call ──
  const status = String(tw.status || '').toUpperCase();
  const ineligible = SM_NC_INACTIVE.includes(status);
  const payload = { phoneNumber: linePhone, zipCode: SM_NC_MOCK.zip, esn: SM_NC_MOCK.imei }; // exactly these three keys
  const changeNumber = () => {
    if (ineligible || submit === 'submitting' || submit === 'done') return;
    setSubmit('submitting'); setErrMsg(''); setLoaderMsg(T.loaderChange);
    try { console.info('[API] POST /order/phone-change', payload); } catch (e) {}
    later(1000, () => {
      setLoaderMsg(null);
      if (tw.api === 'success') { setSubmit('done'); return; } // shown in the 04 success message, no toast
      const m = tw.api === 'error' ? 'Mock carrier message — the number could not be changed.' : 'Network Error';
      setSubmit('error'); setErrMsg(m); // shown in the 04 error message, no toast
    });
  };
  // ── Flows panel actions ──
  const at = stage === 'confirm' && submit === 'done' ? 'done' : stage;
  const jump = (to) => {
    setDrawer(false); setLoaderMsg(null); setErrMsg(''); setNotFound(false);
    if (to === 'lookup') { setStage('lookup'); setSubmit('idle'); return; }
    if (!typedFound) { setLookupType('LINE'); setPhone(SM_NC_MOCK.phone); setValInit(true); }
    if (tw.customer !== 'found') setTw('customer', 'found');
    const pastDue = tw.status === 'PASTDUE';
    setPastDueEntry(pastDue);
    if (to === 'verify' && pastDue) { setSubmit('idle'); setStage('confirm'); return; } // B4: PASTDUE skips 03
    if (to === 'verify') { if (tw.pinState === 'verified') setTw('pinState', 'notVerified'); setSubmit('idle'); setStage('verify'); return; }
    setStage('confirm'); setSubmit(to === 'done' ? 'done' : 'idle');
  };
  const resetFlows = () => {
    setTwState({ ...SM_NC_TWEAK_DEFAULTS });
    setStage('lookup'); setPhone(''); setEsn(''); setLookupType('LINE'); setValInit(false); setNotFound(false); setPastDueEntry(false);
    setDrawer(false); setSubmit('idle'); setErrMsg(''); setLoaderMsg(null); setToasts([]);
    toast('info', SM_NC_COPY.en.reset, 3000);
  };
  // Live tweaks: changes apply to the screen that is open, not only to the next run.
  const firstRun = React.useRef(true);
  React.useEffect(() => { // lookup result
    if (firstRun.current) return;
    if (tw.customer === 'notFound' && stage !== 'lookup' && submit !== 'done') { setStage('lookup'); setSubmit('idle'); setNotFound(true); }
  }, [tw.customer]);
  React.useEffect(() => { // PIN status
    if (firstRun.current) return;
    if (tw.pinState === 'verified' && stage === 'verify') onCpniValid();
    if (tw.pinState !== 'verified' && stage === 'confirm' && submit !== 'done' && !pastDueEntry && tw.status !== 'PASTDUE') setStage('verify');
  }, [tw.pinState]);
  React.useEffect(() => { // Line 1 status — B4: PASTDUE skips 03 VERIFY
    if (firstRun.current || submit === 'done') return;
    if (tw.status === 'PASTDUE' && stage === 'verify') { setPastDueEntry(true); setStage('confirm'); }
    else if (tw.status !== 'PASTDUE' && stage === 'confirm' && pastDueEntry && tw.pinState !== 'verified') { setPastDueEntry(false); setStage('verify'); }
  }, [tw.status]);
  React.useEffect(() => { // API result → re-arm Change Number
    if (firstRun.current) return;
    if (stage === 'confirm' && submit !== 'submitting') { setSubmit('idle'); setErrMsg(''); }
  }, [tw.api]);
  React.useEffect(() => { firstRun.current = false; }, []);

  const backFromConfirm = () => { setSubmit('idle'); setErrMsg(''); setStage(pastDueEntry ? 'lookup' : 'verify'); };

  const stepNo = { lookup: 2, verify: 3, confirm: 4 }[stage];
  const steps = T.steps.map((label, i) => ({ n: i + 1, label }));
  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';
  const backBtn = (fn, disabled) => <BtnGhost onClick={fn} disabled={disabled}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{back}</span></BtnGhost>;
  const busy = !!loaderMsg;

  return (
    <div>
      <FlowHead onBack={onCancel} title={T.title} sub={T.sub} step={stepNo} steps={steps} carrierId="simple" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {/* 02 PHONE — same UI as GenMobile Number Change 02 (gm-flow.jsx F1) */}
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-8 items-start">
              <div className="flex flex-col gap-3 min-w-0">
                <div>
                  {/* Phone Number | ESN switch inside the entry block, top-right (same as Device Upgrade 02) */}
                  <div className="relative [&>button]:pr-[212px]">
                    <PhoneEntryField label={isEsn ? T.esnLabel : T.wireless} display={isEsn ? esn.padEnd(15, '•') : gmFmtPhone(phone)} empty={!typed.length} active cursor={typed.length < full} onClick={() => {}} />
                    <div className="absolute top-1/2 -translate-y-1/2 right-3">{DS.VTabs && React.createElement(DS.VTabs, { key: lookupType, value: lookupType, onUpdateValue: switchTab },
                      React.createElement(DS.VTabList, null, React.createElement(DS.VTab, { value: 'LINE' }, T.tabPhone), React.createElement(DS.VTab, { value: 'HANDSET' }, T.tabEsn)))}</div>
                  </div>
                  <div aria-live="polite">{phoneErr && <div className={errCls}>{phoneErr}</div>}</div>
                </div>
                <div aria-live="polite">
                  {(notFound || (typed.length === full && !typedFound)) && (
                    <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                      <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                      <div><div className="text-[13px] font-bold text-text-1">{T.notFoundTitle}</div><p className="text-[12px] text-text-2 m-0 mt-0.5">{T.unableFind}</p></div>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 w-[260px]" aria-label="Keypad" role="group">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clr', '0', 'del'].map((k, i) => {
                  if (k === 'clr') return <KeypadClearKey key={i} onClick={() => press('clr')} disabled={!(isEsn ? esn : phone)} />;
                  if (k === 'del') return (
                    <button key={i} type="button" onClick={() => press('del')} aria-label="Delete digit"
                      className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">
                      <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
                    </button>
                  );
                  return <button key={i} type="button" onClick={() => press(k)} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">{k}</button>;
                })}
              </div>
            </div>

            {typedFound && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{T.matched}</div>
                <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                  <div className="flex items-center gap-6">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T.number}</div>
                      <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{smNcFmtParen(linePhone)}</div>
                    </div>
                    <GMField label={T.status} className="flex-1">
                      <span className="flex flex-col gap-1">
                        {tw.status === 'ACTIVE' ? <span className="text-qp-sage font-semibold">● {T.active}</span> : <span className="text-qp-orange font-semibold">● {tw.status}</span>}
                        {tw.lock && <span className="inline-flex items-center gap-1.5 text-[12px] text-text-2"><span className="w-3.5 h-3.5 inline-flex">{Icon.pin}</span>{T.locked}</span>}
                      </span>
                    </GMField>
                    <GMField label={T.accountDetails} className="flex-1"><span className="inline-flex items-center gap-1.5 text-text-3"><span className="w-3.5 h-3.5 inline-flex">{Icon.shield}</span>{T.hidden}</span></GMField>
                  </div>
                </div>
              </div>
            )}

            {cartBlocked && typed.length === full && (
              <div className="mt-4 flex items-center gap-2 text-[12px] font-semibold text-qp-orange" role="status"><span className="w-4 h-4 inline-flex">{Icon.warning}</span>{T.cartBlocked}</div>
            )}
            <FlowFooter>
              {backBtn(onChangeCarrier)}
              <div className="flex-1" />
              <BtnPrimary disabled={!enableSearchCustomer} onClick={openConfirm}>{T.submit}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 03 VERIFY — GenMobile CPNI PIN UI + logic, no Send Link, 90s resend (SmNcCpniForm) */}
        {stage === 'verify' && (
          <div className="anim-in">
            <StepHeading title={T.verifyTitle} sub={T.pinFor + ' ' + smNcFmtParen(linePhone)} />
            {tw.pinState === 'expired' && (
              <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-qp-orange" role="status"><span className="w-4 h-4 inline-flex">{Icon.history}</span>{T.expired}</div>
            )}
            {vm === 'locked' ? (<>
              <div role="alert" className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                <div>
                  <div className="text-[13px] font-bold text-text-1">{T.lockTitle}</div>
                  <p className="text-[12px] text-text-2 m-0 mt-0.5">{T.lockBody}</p>
                  <p className="text-[12.5px] font-semibold font-mono tabular-nums text-text-1 m-0 mt-1.5">{T.lockSupport}</p>
                </div>
              </div>
              <FlowFooter>{backBtn(() => setStage('lookup'))}<div className="flex-1" /></FlowFooter>
            </>) : (<>
              {vm === 'fallback' && DS.VMessage && (
                <div role="status" className="mb-4 anim-in">
                  {React.createElement(DS.VMessage, { severity: 'warn', subtitle: T.fbSub + ' ' + T.fbCarrier + ' ' + smNcClean(fbCode + ': ' + (fbCode === '12503' ? T.fbMock2 : T.fbMock)) }, T.fbTitle)}
                </div>
              )}
              <SmNcCpniForm key={tw.pinState + vm + fbCode + vmTick} fallback={vm === 'fallback'} T={T} expected={SM_NC_MOCK.pin} onValid={onCpniValid} onWrong={onPinWrong} backBtn={backBtn(() => setStage('lookup'))} />
            </>)}
          </div>
        )}

        {/* 04 CONFIRM */}
        {stage === 'confirm' && (
          <div className="anim-in">
            <StepHeading title={T.confirmCard} sub={submit === 'done' ? T.confirmSubDone : T.confirmSub} />
            {/* Status messages — DS VMessage: title (default slot) + subtitle, default size */}
            {DS.VMessage && (submit === 'done' || ineligible || tw.lock || (submit === 'error' && errMsg)) && (
              <div className="flex flex-col gap-3 mb-4" aria-live="polite">
                {submit === 'done' && <div role="status" className="anim-in">{React.createElement(DS.VMessage, { severity: 'success', subtitle: T.okSub() }, T.ok)}</div>}
                {ineligible && submit !== 'done' && <div role="status">{React.createElement(DS.VMessage, { severity: 'warn', subtitle: T.blocked(status) + (pastDueEntry && status === 'PASTDUE' ? ' ' + T.skipped : '') }, T.blockedTitle)}</div>}
                {tw.lock && submit !== 'done' && <div role="status">{React.createElement(DS.VMessage, { severity: 'info', subtitle: T.lockSub }, T.lockTitle)}</div>}
                {submit === 'error' && errMsg && <div role="alert" className="anim-in">{React.createElement(DS.VMessage, { severity: 'error', subtitle: errMsg }, T.failedTitle)}</div>}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                {submit === 'done' ? (
                  <div className="rounded-xl border border-border-soft bg-surface-2 p-4 anim-in">
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">{T.record}</div>
                    <ol className="m-0 p-0 list-none">
                      <li className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span className="w-6 h-6 rounded-full grid place-items-center bg-surface border border-border-strong text-text-3 flex-shrink-0"><i className="pi pi-minus text-[10px]" aria-hidden="true"></i></span>
                          <span className="w-px flex-1 bg-border-strong my-1" />
                        </div>
                        <div className="pb-4">
                          <div className="text-[12px] font-semibold text-text-2">{T.removed}</div>
                          <div className="text-[15px] font-semibold font-mono tabular-nums text-text-3 line-through mt-0.5" aria-label={T.mainPhone + ' ' + smNcFmtParen(linePhone) + ', ' + T.replaced}>{smNcFmtParen(linePhone)}</div>
                        </div>
                      </li>
                      <li className="flex gap-3">
                        <span className="w-6 h-6 rounded-full grid place-items-center bg-qp-sage text-white flex-shrink-0"><i className="pi pi-check text-[10px]" aria-hidden="true"></i></span>
                        <div>
                          <div className="text-[12px] font-semibold text-text-1">{T.assigned}</div>
                          <div className="text-[11.5px] text-text-2 mt-0.5">{T.assignedSub}</div>
                        </div>
                      </li>
                    </ol>
                  </div>
                ) : (
                  <GAReviewCard label={T.mainPhone} mono>{smNcFmtParen(linePhone)}</GAReviewCard>
                )}
              </div>
              <GAReviewCard label={T.imei} mono>{SM_NC_MOCK.imei}</GAReviewCard>
              <GAReviewCard label={T.zip} mono>{SM_NC_MOCK.zip}</GAReviewCard>
            </div>
            <FlowFooter>
              {submit !== 'done' && backBtn(backFromConfirm, submit === 'submitting')}
              <div className="flex-1" />
              {submit === 'done'
                ? <BtnPrimary onClick={onDone}>{T.done}</BtnPrimary>
                : <BtnPrimary disabled={ineligible || submit === 'submitting'} onClick={changeNumber}>{T.changeNumber}</BtnPrimary>}
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {drawer && <SmNcConfirmDrawer T={T} onYes={submitLookup} onCancel={() => { setDrawer(false); onChangeCarrier(); }} />}

      {loaderMsg && DS.VLoader && ReactDOM.createPortal(
        <div className="absolute inset-0 z-[90]" role="status" aria-live="polite">{React.createElement(DS.VLoader, { visible: true, message: loaderMsg })}</div>, document.getElementById('stage'))}

      {toasts.length > 0 && (
        <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
          {toasts.map(t => DS.VToast ? <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div> : null)}
        </div>
      )}

      {showTweaksBtn && (
        <button type="button" onClick={() => setTwOpen(v => !v)} title="Simple Mobile Number Change flows" aria-label="Simple Mobile Number Change flows" aria-expanded={twOpen}
          className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {showTweaksBtn && twOpen && <SmNcFlowsPanel tw={tw} setTw={setTw} at={at} onJump={jump} onClose={() => setTwOpen(false)} onReset={resetFlows} />}
    </div>
  );
}

Object.assign(window, { SimpleMobileNumberChange });
