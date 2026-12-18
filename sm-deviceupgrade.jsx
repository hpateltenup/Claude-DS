// Simple Mobile — Device Upgrade (spec: simple-mobile-cd-feature-deviceupgrade-ds-spec.md).
// Stepper 01 CARRIER → 02 LOOKUP → 03 VERIFY → 04 NEW DEVICE → 05 REVIEW → shared cart (Add to cart $0.00).
// 02 / 03 reuse the built Simple Mobile Number Change steps (keypad phone step + Matched Line card, SmNcCpniForm),
// with the spec's Phone | ESN tabs (Tracfone VTabs pattern) and no confirm drawer. 04 reuses FlowSection cards,
// window.SerialField (inventory pick / manual IMEI), FieldInput, Seg; 05 reuses GAReviewCard + the GenMobile cart line.
// QPAY tokens only — Simple Mobile logo is the only brand element.

const SM_DU_INACTIVE = ['INACTIVE', 'PASTDUE', 'PAST_DUE', 'EXPIRED', 'DEACTIVATED', 'SUSPENDED']; // core/utilities/index.js:1
const SM_DU_STATUSES = ['ACTIVE', ...SM_DU_INACTIVE];
const SM_DU_PHONE_RE = /^\(?\d{3}\)?[-\s]?\d{3}[-\s]?\d{4}$/;           // core/utilities/index.js:16
const SM_DU_ESN_RE = /^[0-9]{15,18}$/;                                    // LandingPage.vue:298
const SM_DU_TWEAK_DEFAULTS = { status: 'ACTIVE', lock: false, lookupType: 'LINE', esnId: 'phone', pinState: 'notVerified', verifyMode: 'pin', devResult: 'eligSim', entry: 'manual', byod: 'vzw', lang: 'en' };
// Mock data (design review only).
const SM_DU_MOCK = {
  pin: '1234', pinLock: '0000', pinFb1: '1241', pinFb2: '1250', esnPhone: '3055550188', manualImei: '356938035643809', autoSim: '8901260882291348706',
  billingAccountId: '7700112233', fallbackInv: { name: 'Samsung Galaxy A15 5G', serial: '351234567890123' },
};

// EN copy — legacy locale keys / design copy named in the spec.
const SM_DU_EN = {
  title: 'Device Upgrade', sub: 'Upgrade to a new device', steps: ['CARRIER', 'LOOKUP', 'VERIFY', 'NEW DEVICE', 'REVIEW'], back: 'Back', cont: 'Continue', submit: 'Begin verification', // 02 button matches Number Change 02
  tabPhone: 'Phone Number', tabEsn: 'ESN', wireless: 'Enter Wireless Number*', esn: 'ESN*',
  phoneRequired: 'Wireless Number is required', phoneInvalid: 'Wireless Number must be valid', esnRequired: 'ESN is Required', esnInvalid: 'ESN must be at least 15 digits long',
  cartBlocked: 'Finish or remove the SPIFD transaction in the cart to continue.',
  hotspot: 'This is a hotspot line. Device upgrade is not available for hotspot lines right now.',
  matched: 'Matched Line', number: 'Number', status: 'Status', accountDetails: 'Account details', hidden: 'Hidden until verified', active: 'Active', locked: 'Line locked',
  notFound: 'Account not Found', noDevices: 'No devices found on this account.',
  verifyTitle: 'VERIFY PIN', pinFor: 'Account PIN for', expired: 'PIN session expired after 15 minutes — enter the PIN again.',
  cpniMsg: 'Please enter the account PIN to access additional features.', cpniSub: 'Ask the customer for their 4-digit account PIN, then enter it below.',
  enterPin: 'Enter PIN', enterOtp: 'Enter OTP', validatePin: 'Validate PIN', pinRequired: 'PIN is required', pinInvalid: 'Invalid PIN, please try again',
  resendIn: (n) => `Resend PIN in ${n}s`, resend: 'Resend PIN', resent: 'A new PIN has been sent. Enter it above.',
  fbTitle: 'Text code unavailable', fbSub: 'The carrier couldn\u2019t send a code to this number. Ask the customer for their 4-digit account PIN instead.',
  fbCarrier: 'Carrier message:', fbMock: 'Mock carrier message — a text code can\u2019t be sent to this line.', fbMock2: 'Mock carrier message — text messaging is unavailable for this line.',
  lockTitle: 'Sorry You can no longer Proceed.', lockBody: 'Please contact Customer Service to Access Your Account.', lockSupport: '1-888-424-6344 Pin: 56827',
  card1: 'New Device', card2: 'Device Setup', card3: 'Network',
  imeiLabel: 'Device IMEI / ESN', imeiPh: '15–18 digits', scanHint: 'Matches show SKU + serial number.', manualHint: "We'll check if the device is branded or needs BYOP registration.",
  esnExists: 'This ESN / IMEI has already been added to the order.', notEligible: 'Device is not eligible for upgrade. Device must not have an existing account.',
  ineligible: 'Ineligible', byodChip: 'BYOD', devErr: 'Error fetching device type. Please try again.', tryAgain: 'Try again',
  sim: 'SIM', zip: 'Zip Code', simLen: 'SIM must be greater than 19 digits', zipLen: 'Zip Code must be 5 digits long',
  selectNetwork: 'Select network*', vzw: 'Verizon', tmo: 'T-Mobile',
  blockedInactive: (s) => `This line is ${s}. Device upgrade is only available for active lines.`,
  blockedLock: 'This action is blocked because this line is locked. To unlock line(s), the customer must log in to their account and update their line lock settings, or contact customer support.',
  byodNotElig: 'Device is not eligible for upgrade.', byodTimeout: 'Verification timed out. Please try again.',
  reviewCard: '1 · Upgrade details', phoneNumber: 'Phone Number', newImei: 'New IMEI', network: 'Network', source: 'Device source',
  fromInv: 'From inventory', manual: 'Manual entry', notAvail: 'Not available', addToCart: (a) => `Add to cart ${a}`, cartFail: 'Failed to create invoice',
  ldLookup: 'Looking up customer...Please wait', ldDevice: 'Validating', ldByod: "Looks like you're bringing your own device! Cool, let's get it registered.", ldReg: 'Registering Device...',
};
// ES — only the spec's "Spanish draft copy" table (draft, translation team to confirm). Every other key falls back to EN.
const SM_DU_ES = {
  title: 'Actualización de dispositivo', sub: 'Actualice a un nuevo dispositivo', cont: 'Continuar', addToCart: (a) => `Agregar al carrito ${a}`,
  blockedInactive: (s) => `Esta línea está ${s}. La actualización de dispositivo solo está disponible para líneas activas.`,
  hotspot: 'Esta es una línea de hotspot. La actualización de dispositivo no está disponible para líneas de hotspot por ahora.',
  ineligible: 'No elegible', notEligible: 'El dispositivo no es elegible para la actualización. El dispositivo no debe tener una cuenta existente.',
  esnInvalid: 'El ESN debe tener al menos 15 dígitos', esnExists: 'Este ESN / IMEI ya se agregó al pedido.', card2: 'Información del dispositivo',
  devErr: 'Error al obtener el tipo de dispositivo. Inténtelo de nuevo.', tryAgain: 'Reintentar', selectNetwork: 'Seleccionar red*',
  notAvail: 'No disponible', fromInv: 'Desde inventario', manual: 'Ingreso manual',
  byodNotElig: 'El dispositivo no es elegible para la actualización.', byodTimeout: 'Se agotó el tiempo de verificación. Inténtelo de nuevo.', cartFail: 'No se pudo crear la factura',
};

const smDuFmt = (d) => d && d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d;
const smDuGa = (name, params) => { try { console.info('[GA]', name, params || {}); } catch (e) {} };
// ESN display: 15-digit placeholder that fills as digits are keyed (ESN capped at 15 digits — user request).
const smDuFmtEsn = (d) => (d || '').padEnd(15, '•');
const smDuMoney = (n) => '$' + Number(n || 0).toFixed(2);

// ── Tweaks panel — exactly the spec's Tweaks Panel table; same control as the Simple Mobile Number Change panel ──
function SmDuFlowsPanel({ tw, setTw, onClose, onReset }) {
  const drag = useFlowPanelDrag();
  const s = (k) => (v) => setTw(k, v);
  return (
    <div ref={drag.ref} style={drag.style} role="dialog" aria-label="Simple Mobile Device Upgrade flows" className="absolute bottom-[70px] right-4 z-[1001] w-[350px] max-h-[640px] flex flex-col bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">Simple Mobile Device Upgrade</h5>
        <div className="flex items-center gap-1.5">
          {drag.handle}
          <button type="button" onClick={onReset} aria-label="Reset all flow options to the normal flow" title="Reset to normal flow"
            className="h-7 px-2.5 rounded-lg border border-border-soft bg-surface text-[11.5px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors focus-visible:ring-2 focus-visible:ring-qp-red">Reset</button>
          <button type="button" onClick={onClose} aria-label="Close flows" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded focus-visible:ring-2 focus-visible:ring-qp-red"><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-4">
        <div className="rounded-lg border border-border-soft bg-surface-2 divide-y divide-border-soft text-[11.5px]" role="list" aria-label="Test values">
          {[['Phone / ESN (found)', 'Any valid value'], ['Ending 0000', 'Account not Found'], ['Ending 2222', 'No devices found'], ['Ending 7777', 'Hotspot line'], ['Account PIN', SM_DU_MOCK.pin], ['PIN → fallback (12416)', SM_DU_MOCK.pinFb1], ['PIN → fallback (12503)', SM_DU_MOCK.pinFb2], ['PIN → Locked (12432)', SM_DU_MOCK.pinLock]].map(([k, v]) => (
            <div key={k} role="listitem" className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="text-text-3">{k}</span><span className="font-mono tabular-nums font-semibold text-text-1 truncate">{v}</span></div>
          ))}
        </div>

        <GMGroup>Line</GMGroup>
        <GMRow first title="Line 1 status" note="Mocks devices[0].status. Any value except ACTIVE shows the 04 inactive banner and disables inputs + Continue. PASTDUE also skips 03 VERIFY.">
          <select value={tw.status} onChange={e => setTw('status', e.target.value)} aria-label="Line 1 status"
            className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {SM_DU_STATUSES.map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </GMRow>
        <GMRow title="Line lock" note="Mocks devices[0].lineLockIndicator. On → 04 shows the lock banner and disables inputs + Continue (lock blocks Upgrade).">
          <GMSeg label="Line lock" options={[{ value: false, label: 'Off' }, { value: true, label: 'On' }]} value={tw.lock} onChange={s('lock')} />
        </GMRow>

        <GMGroup>Lookup</GMGroup>
        <GMRow first title="Lookup type" note="Selects the active 02 tab.">
          <GMSeg label="Lookup type" options={[{ value: 'LINE', label: 'Phone Number' }, { value: 'HANDSET', label: 'ESN' }]} value={tw.lookupType} onChange={s('lookupType')} />
        </GMRow>
        <GMRow title="ESN identifier" note="Mocks customerAccount.identifier on an ESN lookup. No phone → 03 PIN-only against the ESN and 05 Phone Number reads “Not available”.">
          <GMSeg label="ESN identifier" options={[{ value: 'phone', label: 'Has 10-digit phone' }, { value: 'none', label: 'No phone' }]} value={tw.esnId} onChange={s('esnId')} />
        </GMRow>

        <GMGroup>Verify</GMGroup>
        <GMRow first title="PIN status" note="Not verified → 03 asks for verification. Verified → 03 is skipped (on 03 it jumps to 04). Expired → back to 03 with the 15-min notice above the card.">
          <GMSeg label="PIN status" options={[{ value: 'notVerified', label: 'Not verified' }, { value: 'verified', label: 'Verified' }, { value: 'expired', label: 'Expired' }]} value={tw.pinState} onChange={s('pinState')} />
        </GMRow>
        <GMRow title="Verify mode" note="Forces the 03 screen: PIN (default) · PIN fallback (carrier 12416 / 12503 — text code unavailable notice above the PIN) · Locked (12432 — no inputs, Back only). In PIN mode the test PINs 1241 / 1250 / 0000 trigger the same states through the normal flow.">
          <GMSeg label="Verify mode" options={[{ value: 'pin', label: 'PIN' }, { value: 'fallback', label: 'PIN fallback' }, { value: 'locked', label: 'Locked' }]} value={tw.verifyMode} onChange={s('verifyMode')} />
        </GMRow>

        <GMGroup>Device</GMGroup>
        <GMRow first title="Device-type result" note="Mocks order/device-type for the new IMEI: read-only auto-filled SIM · typed SIM · Ineligible chip + message · BYOD chip · error banner + Try again (SIM, Zip, Continue disabled).">
          <select value={tw.devResult} onChange={e => setTw('devResult', e.target.value)} aria-label="Device-type result"
            className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {[['eligSim', 'Eligible + SIM'], ['eligNoSim', 'Eligible, no SIM'], ['ineligible', 'Ineligible (has account)'], ['byod', 'BYOD'], ['error', 'API error']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </GMRow>
        <GMRow title="Entry mode" note="Opens 04 with an inventory device picked (IMEI filled, “From inventory”) or a manually typed IMEI.">
          <GMSeg label="Entry mode" options={[{ value: 'inventory', label: 'Inventory' }, { value: 'manual', label: 'Manual IMEI' }]} value={tw.entry} onChange={s('entry')} />
        </GMRow>

        <GMGroup>BYOD</GMGroup>
        <GMRow first title="BYOD eligibility" note="Mocks byop-eligibility-check (runs on 04 Continue for a BYOD device). Both → Network card · None → not-eligible toast · Timed out → timeout toast.">
          <select value={tw.byod} onChange={e => setTw('byod', e.target.value)} aria-label="BYOD eligibility"
            className="mt-1.5 w-full h-9 px-2 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 focus:border-qp-red focus-visible:ring-2 focus-visible:ring-qp-red">
            {[['vzw', 'VZW only'], ['tmo', 'TMO only'], ['both', 'Both'], ['none', 'None'], ['timeout', 'Timed out']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </GMRow>

        <GMGroup>Language</GMGroup>
        <GMRow first title="Language" note="ES shows the spec's Spanish draft strings (translation team to confirm); any key still missing falls back to English.">
          <GMSeg label="Language" options={[{ value: 'en', label: 'EN' }, { value: 'es', label: 'ES' }]} value={tw.lang} onChange={s('lang')} />
        </GMRow>
      </div>
    </div>
  );
}

function SimpleMobileDeviceUpgrade({ tr, showTweaksBtn, cartItems = [], onCancel, onChangeCarrier, onAdd }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const inv = useInventory();
  const [tw, setTwState] = React.useState(() => {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('sm-du-flows-v1') || '{}'); } catch (e) {}
    const t = { ...SM_DU_TWEAK_DEFAULTS }; Object.keys(t).forEach(k => { if (k in saved) t[k] = saved[k]; }); return t;
  });
  const [vmTick, setVmTick] = React.useState(0); // re-applies Verify mode even when the same option is clicked again
  const setTw = (k, v) => { setTwState(st => ({ ...st, [k]: v })); if (k === 'verifyMode') setVmTick(t => t + 1); };
  React.useEffect(() => { try { localStorage.setItem('sm-du-flows-v1', JSON.stringify(tw)); } catch (e) {} }, [tw]);
  const [twOpen, setTwOpen] = React.useState(false);
  const T = tw.lang === 'es' ? { ...SM_DU_EN, ...SM_DU_ES } : SM_DU_EN;

  const [stage, setStage] = React.useState('lookup'); // lookup | verify | device | review
  const [phone, setPhone] = React.useState('');
  const [esn, setEsn] = React.useState('');
  const [valInit, setValInit] = React.useState(false);
  const [hotspot, setHotspot] = React.useState(false);
  const [pastDueEntry, setPastDueEntry] = React.useState(false);
  const [locked, setLocked] = React.useState(false); // 03 PIN 12432
  // 04
  const [imei, setImei] = React.useState('');
  const [unit, setUnit] = React.useState(null);      // inventory pick
  const [devState, setDevState] = React.useState(null); // null | eligSim | eligNoSim | ineligible | byod | error
  const [sim, setSim] = React.useState('');
  const [zip, setZip] = React.useState('');
  const [touch, setTouch] = React.useState({});
  const [networks, setNetworks] = React.useState(null); // BYOD eligible networks after the check
  const [network, setNetwork] = React.useState('');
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
  React.useEffect(() => { smDuGa('subscriber_tool_opened', { tool_type: 'upgrade', line_number: 0 }); }, []); // I1
  const busy = !!loaderMsg;

  // ── 02 LOOKUP — V1–V5, B15, B16 ──
  const isEsn = tw.lookupType === 'HANDSET';
  const value = isEsn ? esn : phone;
  const phoneValid = SM_DU_PHONE_RE.test(phone);
  const esnValid = SM_DU_ESN_RE.test(esn);
  const valid = isEsn ? esnValid : phoneValid;
  const lookErr = !valInit ? null : isEsn ? (!esn ? T.esnRequired : !esnValid ? T.esnInvalid : null) : (!phone ? T.phoneRequired : !phoneValid ? T.phoneInvalid : null);
  const cartBlocked = cartItems.some(it => JSON.stringify(it || {}).includes('spifd-transaction'));
  const notFoundVal = (v) => v.endsWith('0000') || v.endsWith('2222');
  const isHotspotVal = (v) => v.endsWith('7777');
  const linePhone = isEsn ? (tw.esnId === 'phone' ? SM_DU_MOCK.esnPhone : '') : phone; // otpStore.phoneNumber
  const canLookup = valid && !cartBlocked && !hotspot && !busy;
  const press = (k) => {
    setHotspot(false);
    const max = isEsn ? 15 : 10;
    const set = isEsn ? setEsn : setPhone;
    if (k === 'clr') { set(''); setValInit(false); return; }
    if (k === 'del') { set(p => p.slice(0, -1)); return; }
    set(p => { if (p.length >= max) return p; const n = p + k; if (n.length >= (isEsn ? 15 : 10)) setValInit(true); return n; });
  };
  const switchTab = (t) => { if (t === tw.lookupType) return; setTw('lookupType', t); };
  React.useEffect(() => { setValInit(false); setHotspot(false); }, [tw.lookupType]);
  const submitLookup = () => {
    if (!canLookup) return;
    smDuGa('phone_lookup_submitted', { lookup_type: tw.lookupType });
    setLoaderMsg(T.ldLookup);
    later(700, () => {
      if (value.endsWith('0000')) { setLoaderMsg(null); smDuGa('phone_lookup_result', { result: 'not_found', amount_due: null }); toast('danger', T.notFound); return; }
      if (value.endsWith('2222')) { setLoaderMsg(null); smDuGa('phone_lookup_result', { result: 'not_found', amount_due: null }); toast('danger', T.noDevices); return; }
      setLoaderMsg(T.ldDevice);
      later(500, () => {
        setLoaderMsg(null);
        smDuGa('phone_lookup_result', { result: 'found', amount_due: 0 });
        if (isHotspotVal(value)) { setHotspot(true); return; } // B16 — stay on 02
        setLocked(false); resetDevice();
        if (tw.status === 'PASTDUE' || tw.pinState === 'verified') { setPastDueEntry(true); enterDevice(); } // B4 · PIN already verified → skip 03
        else { setPastDueEntry(false); setStage('verify'); }
      });
    });
  };
  React.useEffect(() => {
    if (stage !== 'lookup' || busy) return;
    const onKey = (e) => {
      const tgt = e.target;
      if (tgt.closest && tgt.closest('input,select,textarea,[role="dialog"]')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter' && tgt.tagName !== 'BUTTON') { e.preventDefault(); submitLookup(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, phone, esn, tw, busy, cartBlocked, hotspot]);

  // ── 03 VERIFY — SmNcCpniForm; ESN with no phone → PIN validated against the ESN ──
  const verifyId = isEsn && !linePhone ? 'ESN ' + esn : smDuFmt(linePhone);
  React.useEffect(() => { if (stage === 'verify') setLocked((tw.verifyMode || 'pin') === 'locked'); }, [stage, tw.verifyMode, vmTick]); // Verify mode tweak
  const [fbCode, setFbCode] = React.useState(null); // carrier 12416 / 12503 returned for a PIN → fallback notice
  React.useEffect(() => { if (stage === 'verify') setFbCode(null); }, [stage, tw.verifyMode, vmTick]);
  const fallback = (tw.verifyMode === 'fallback' || !!fbCode) && !locked;
  const onPinWrong = (v) => {
    if (v === SM_DU_MOCK.pinLock) { setLocked(true); return true; } // B18 12432
    if (v === SM_DU_MOCK.pinFb1 || v === SM_DU_MOCK.pinFb2) { setFbCode(v === SM_DU_MOCK.pinFb1 ? '12416' : '12503'); smDuGa('pin_fallback_triggered'); return true; } // carrier 12416 / 12503 → fallback
    return false;
  };
  const onPinValid = () => { try { console.info('[API] POST /order/validate-pin', { pin: '••••', phoneNumber: isEsn && !linePhone ? esn : linePhone, deviceType: isEsn ? 'HANDSET' : 'LINE' }); } catch (e) {} enterDevice(); };

  // ── 04 NEW DEVICE — B6–B13, V7–V12 ──
  const status = String(tw.status || '').toUpperCase();
  const inactive = SM_DU_INACTIVE.includes(status);
  const blocked = inactive || !!tw.lock;
  const imeiValid = SM_DU_ESN_RE.test(imei);
  const dup = imeiValid && JSON.stringify(cartItems).includes('"serialNumber":"' + imei + '"');
  const eligible = devState === 'eligSim' || devState === 'eligNoSim' || devState === 'byod';
  const simLocked = devState === 'eligSim';
  const setupOn = eligible && !blocked && !busy;
  const simErr = sim.length < 19 ? T.simLen : null;
  const zipErr = !/^[0-9]{5}$/.test(zip) ? T.zipLen : null;
  const showNetwork = devState === 'byod' && networks && networks.length > 1;
  const canContinue = imeiValid && !dup && eligible && !simErr && !zipErr && !blocked && (!showNetwork || !!network) && !busy;
  const resetDevice = () => { setImei(''); setUnit(null); setDevState(null); setSim(''); setZip(''); setTouch({}); setNetworks(null); setNetwork(''); };
  const checkDevice = (v, mode = tw.devResult) => {
    setDevState(null); setSim(''); setZip(''); setTouch({}); setNetworks(null); setNetwork('');
    if (!SM_DU_ESN_RE.test(v) || JSON.stringify(cartItems).includes('"serialNumber":"' + v + '"')) return; // invalid / duplicate → no call
    setLoaderMsg(T.ldDevice);
    try { console.info('[API] GET order/device-type', { brand: 'SIMPLE_MOBILE', identifier: v, resourceCategory: 'HANDSET' }); } catch (e) {}
    later(600, () => {
      setLoaderMsg(null); setDevState(mode);
      if (mode === 'eligSim') setSim(SM_DU_MOCK.autoSim); // B10 — read-only autofill
    });
  };
  const setImeiValue = (v, u) => { setImei(v); setUnit(u || null); checkDevice(v); };
  const prefill = (mode = tw.entry) => {
    if (mode === 'inventory') {
      let u = null;
      if (inv) inv.skus.filter(s => s.serialized && s.onHand > 0 && (s.cat === 'phones' || s.cat === 'devices')).some(s => { const a = inv.availableUnits(s.id)[0]; if (a) u = { name: s.name, serial: a.serial, skuId: s.id }; return !!u; });
      u = u || SM_DU_MOCK.fallbackInv;
      setImeiValue(u.serial, u);
    } else setImeiValue(SM_DU_MOCK.manualImei, null);
  };
  const enterDevice = () => { setStage('device'); prefill(); };
  const tryAgain = () => checkDevice(imei);
  const goReview = () => {
    if (!canContinue) return;
    smDuGa('upgrade_device_submitted', { new_imei: imei }); // I9
    if (devState !== 'byod') { setStage('review'); return; }
    const register = (carrier) => {
      setLoaderMsg(T.ldReg);
      try { console.info('[API] POST order/byop-registration', { IMEI: imei, SIM: sim, ZipCode: zip, Brand: 'SIMPLE_MOBILE', TransactionId: 'mock-guid', LocationCode: 'mock', CarrierName: carrier }); } catch (e) {}
      later(800, () => { setLoaderMsg(null); setNetwork(carrier); setStage('review'); });
    };
    if (networks && networks.length > 1) { register(network); return; } // dual-eligible: picked network (B13)
    setLoaderMsg(T.ldByod);
    try { console.info('[API] POST order/byop-eligibility-check', { IMEI: imei, ZipCode: zip, Brand: 'SIMPLE_MOBILE', CarrierName: 'VZW → TMO' }); } catch (e) {}
    later(900, () => {
      setLoaderMsg(null);
      const r = tw.byod;
      if (r === 'none') { toast('danger', T.byodNotElig); return; }
      if (r === 'timeout') { toast('danger', T.byodTimeout); return; }
      const list = r === 'both' ? ['VZW', 'TMO'] : [r === 'vzw' ? 'VZW' : 'TMO'];
      setNetworks(list);
      if (list.length > 1) { setNetwork(''); return; } // Network card appears; Continue again after picking
      register(list[0]);
    });
  };
  const backFromDevice = () => setStage(pastDueEntry ? 'lookup' : 'verify');

  // ── 05 REVIEW → cart (B14) — same line shape as the GenMobile cart hand-off; keys per the spec's "Cart line" table ──
  const price = 0;
  const addToCart = () => {
    if (busy) return;
    const body = { BillingAccountId: SM_DU_MOCK.billingAccountId, ZipCode: zip, PhoneNumber: linePhone || '', ESN: imei, SIM: sim };
    const fullUrl = '{VITE_SIMPLEMOBILE_API_URL}order/phone-upgrade';
    const invoiceItem = { skuCode: 'spifd-transaction', invoiceItemDesc: 'Simple Mobile Device Upgrade', quantity: 1, serialNumber: imei, unitPrice: price,
      extensions: [{ InvoiceItemExtensionMasterID: 6, Value: JSON.stringify({ fullUrl, body }) }] };
    const carrierObj = (typeof CARRIERS !== 'undefined' ? CARRIERS : []).find(c => c.id === 'simple');
    try { console.info('[CART] addItems', { items: [invoiceItem], suppressOpenCart: true }); } catch (e) {}
    try {
      onAdd({ title: 'Simple Mobile Device Upgrade', sub: `${linePhone ? smDuFmt(linePhone) : T.notAvail} · ${smDuMoney(price)}`, price, icon: <i className="pi pi-mobile text-[16px] leading-none" aria-hidden="true"></i>,
        meta: { carrier: carrierObj, servicePayment: true, cartPayload: { items: [invoiceItem], suppressOpenCart: true } } });
    } catch (e) { toast('danger', T.cartFail); }
  };

  // ── Live tweaks ──
  const firstRun = React.useRef(true);
  React.useEffect(() => { // PIN status (same as Number Change)
    if (firstRun.current) return;
    if (tw.pinState === 'verified' && stage === 'verify') { setPastDueEntry(true); enterDevice(); }
    if (tw.pinState !== 'verified' && stage === 'device' && !pastDueEntry && tw.status !== 'PASTDUE') setStage('verify');
  }, [tw.pinState]);
  React.useEffect(() => { // PASTDUE skips 03
    if (firstRun.current) return;
    if (tw.status === 'PASTDUE' && stage === 'verify') { setPastDueEntry(true); enterDevice(); }
  }, [tw.status]);
  React.useEffect(() => { if (!firstRun.current && stage === 'device') checkDevice(imei); }, [tw.devResult]);
  React.useEffect(() => { if (!firstRun.current && stage === 'device') prefill(tw.entry); }, [tw.entry]);
  React.useEffect(() => { if (!firstRun.current) { setNetworks(null); setNetwork(''); } }, [tw.byod]);
  React.useEffect(() => { firstRun.current = false; }, []);
  const resetFlows = () => {
    setTwState({ ...SM_DU_TWEAK_DEFAULTS });
    setStage('lookup'); setPhone(''); setEsn(''); setValInit(false); setHotspot(false); setPastDueEntry(false); setLocked(false);
    resetDevice(); setLoaderMsg(null); setToasts([]);
  };

  const stepNo = { lookup: 2, verify: 3, device: 4, review: 5 }[stage];
  const steps = SM_DU_EN.steps.map((label, i) => ({ n: i + 1, label }));
  const errCls = 'text-[11.5px] text-qp-red font-semibold mt-1.5';
  const backBtn = (fn) => <BtnGhost onClick={fn} disabled={busy}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{T.back}</span></BtnGhost>;
  const Lbl = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="block text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{children}</label>;
  const Err = ({ id, show, msg }) => <div id={id} aria-live="polite">{show && msg && <div className={errCls}>{msg}</div>}</div>;
  const badge = (sev, txt) => DS.VBadge ? React.createElement(DS.VBadge, { severity: sev }, txt) : <span>{txt}</span>;
  const msg = (severity, title, subtitle, role = 'status') => DS.VMessage ? <div role={role}>{React.createElement(DS.VMessage, subtitle ? { severity, subtitle } : { severity }, title)}</div> : null;
  const matchedVal = isEsn ? esn : phone;
  const showMatched = valid && !notFoundVal(matchedVal);

  return (
    <div>
      <FlowHead onBack={onCancel} title={T.title} sub={T.sub} step={stepNo} steps={steps} carrierId="simple" onChangeCarrier={onChangeCarrier} tr={tr} />
      <FlowCard>
        {/* 02 LOOKUP — Number Change 02 (keypad + Matched Line) with the spec's Phone Number | ESN tabs */}
        {stage === 'lookup' && (
          <div className="anim-in">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-8 items-start">
              <div className="flex flex-col gap-3 min-w-0">
                <div>
                  {/* Phone Number | ESN switch sits inside the entry block, top-right; the same keypad-driven field swaps between them */}
                  <div className="relative [&>button]:pr-[212px]">
                    <PhoneEntryField label={isEsn ? T.esn : T.wireless} display={isEsn ? smDuFmtEsn(esn) : gmFmtPhone(phone)} empty={!value.length} active cursor={value.length < (isEsn ? 15 : 10)} onClick={() => {}} />
                    <div className="absolute top-1/2 -translate-y-1/2 right-3">{DS.VTabs && React.createElement(DS.VTabs, { key: tw.lookupType, value: tw.lookupType, onUpdateValue: switchTab },
                      React.createElement(DS.VTabList, null, React.createElement(DS.VTab, { value: 'LINE' }, T.tabPhone), React.createElement(DS.VTab, { value: 'HANDSET' }, T.tabEsn)))}</div>
                  </div>
                  <Err id="sm-du-look-e" show={!!lookErr} msg={lookErr} />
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

            {showMatched && (
              <div className="mt-6 anim-in">
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{T.matched}</div>
                <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
                  <div className="flex items-center gap-6">
                    <div className="pr-6 border-r border-qp-sage/20 flex-shrink-0">
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{T.number}</div>
                      <div className={(isEsn && !linePhone ? 'text-[20px]' : 'text-[30px]') + ' font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap'}>{isEsn && !linePhone ? 'ESN ' + esn : smDuFmt(linePhone)}</div>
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
            {hotspot && <div className="mt-4 anim-in">{msg('warn', T.hotspot)}</div>}
            {cartBlocked && valid && (
              <div className="mt-4 flex items-center gap-2 text-[12px] font-semibold text-qp-orange" role="status"><span className="w-4 h-4 inline-flex">{Icon.warning}</span>{T.cartBlocked}</div>
            )}
            <FlowFooter>
              {backBtn(onChangeCarrier)}
              <div className="flex-1" />
              <BtnPrimary disabled={!canLookup} onClick={submitLookup}>{T.submit}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 03 VERIFY — Number Change 03 (SmNcCpniForm), plus the 12432 lock state */}
        {stage === 'verify' && (
          <div className="anim-in">
            <StepHeading title={T.verifyTitle} sub={T.pinFor + ' ' + verifyId} />
            {locked ? (<>
              <div role="alert" className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
                <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
                <div>
                  <div className="text-[13px] font-bold text-text-1">{T.lockTitle}</div>
                  <p className="text-[12px] text-text-2 m-0 mt-0.5">{T.lockBody}</p>
                  <p className="text-[12.5px] font-semibold font-mono tabular-nums text-text-1 m-0 mt-1.5">{T.lockSupport}</p>
                </div>
              </div>
              <FlowFooter>{backBtn(() => { setLocked(false); setStage('lookup'); })}<div className="flex-1" /></FlowFooter>
            </>) : (
              <>
              {tw.pinState === 'expired' && (
                <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-qp-orange" role="status"><span className="w-4 h-4 inline-flex">{Icon.history}</span>{T.expired}</div>
              )}
              {fallback && DS.VMessage && (
                <div role="status" className="mb-4 anim-in">
                  {React.createElement(DS.VMessage, { severity: 'warn', subtitle: T.fbSub + ' ' + T.fbCarrier + ' ' + (fbCode === '12503' ? T.fbMock2 : T.fbMock) }, T.fbTitle)}
                </div>
              )}
              <SmNcCpniForm key={tw.lang + tw.pinState + tw.verifyMode + (fbCode || '') + vmTick} fallback={fallback} T={T} idPrefix="sm-du-cpni" expected={SM_DU_MOCK.pin} onValid={onPinValid} onWrong={onPinWrong} backBtn={backBtn(() => setStage('lookup'))} />
              </>
            )}
          </div>
        )}

        {/* 04 NEW DEVICE — cards 1 · New Device, 2 · Device Setup, 3 · Network (dual-eligible BYOD only) */}
        {stage === 'device' && (
          <div className="anim-in">
            {blocked && (
              <div className="flex flex-col gap-3 mb-4" aria-live="polite">
                {inactive && msg('warn', T.blockedInactive(status))}
                {tw.lock && msg('warn', T.blockedLock)}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
              <FlowSection num={1} title={<span className="inline-flex items-center gap-2">{T.card1}{devState === 'ineligible' && badge('danger', T.ineligible)}{devState === 'byod' && badge('info', T.byodChip)}</span>}>
                <fieldset disabled={blocked || busy} className="m-0 p-0 border-0 min-w-0">
                  <window.SerialField key={'imei-' + (unit ? unit.serial : 'm')} kind="device" carrierId="simple" value={imei} unit={unit} maxLength={18} label={T.imeiLabel} placeholder={T.imeiPh}
                    onChange={(v, u) => setImeiValue(v, u ? { name: u.name, serial: u.serial, skuId: u.skuId } : null)} />
                </fieldset>
                <Err id="sm-du-imei-e" show={imei.length > 0 && (!imeiValid || dup)} msg={!imeiValid ? T.esnInvalid : T.esnExists} />
                {!unit && <FieldHint>{T.scanHint} {T.manualHint}</FieldHint>}
                {unit && <div className="mt-2 flex items-center gap-2 text-[12px] text-text-2"><span className="w-3.5 h-3.5 inline-flex text-qp-sage">{Icon.box}</span><span className="font-semibold text-text-1">{T.fromInv}</span><span className="truncate">· {unit.name}</span></div>}
                {devState === 'ineligible' && <div className={errCls} role="alert">{T.notEligible}</div>}
                {devState === 'error' && (
                  <div className="mt-3 flex flex-col gap-2 anim-in">
                    {msg('error', T.devErr, null, 'alert')}
                    <div><button type="button" onClick={tryAgain} disabled={busy}
                      className="h-10 px-4 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-1 hover:bg-surface-2 hover:border-border-strong transition-colors inline-flex items-center gap-2 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-qp-red">
                      <i className="pi pi-refresh text-[13px] leading-none" aria-hidden="true"></i>{T.tryAgain}</button></div>
                  </div>
                )}
              </FlowSection>

              <FlowSection num={2} title={T.card2}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Lbl htmlFor="sm-du-sim">{T.sim}</Lbl>
                    <FieldInput id="sm-du-sim" mono autoComplete="off" value={sim} disabled={!setupOn} readOnly={simLocked}
                      aria-invalid={!!(touch.sim && simErr)} aria-describedby="sm-du-sim-e"
                      onChange={e => { if (!simLocked) setSim(e.target.value.trim()); }} onBlur={() => setTouch(t => ({ ...t, sim: true }))}
                      className={(!setupOn ? 'opacity-50 cursor-not-allowed ' : '') + (simLocked ? 'bg-surface-2 text-text-2' : '')} />
                    <Err id="sm-du-sim-e" show={setupOn && touch.sim} msg={simErr} />
                  </div>
                  <div>
                    <Lbl htmlFor="sm-du-zip">{T.zip}</Lbl>
                    <FieldInput id="sm-du-zip" mono inputMode="numeric" maxLength={5} autoComplete="off" value={zip} disabled={!setupOn}
                      aria-invalid={!!(touch.zip && zipErr)} aria-describedby="sm-du-zip-e"
                      onChange={e => { setZip(e.target.value.replace(/\D/g, '').slice(0, 5)); setNetworks(null); setNetwork(''); }} onBlur={() => setTouch(t => ({ ...t, zip: true }))}
                      className={!setupOn ? 'opacity-50 cursor-not-allowed' : ''} />
                    <Err id="sm-du-zip-e" show={setupOn && touch.zip} msg={zipErr} />
                  </div>
                </div>
              </FlowSection>

              {showNetwork && (
                <FlowSection num={3} title={T.card3} className="md:col-span-2 anim-in">
                  <Lbl>{T.selectNetwork}</Lbl>
                  <Seg options={[{ value: 'VZW', label: T.vzw }, { value: 'TMO', label: T.tmo }]} value={network} onChange={setNetwork} />
                </FlowSection>
              )}
            </div>
            <FlowFooter>
              {backBtn(backFromDevice)}
              <div className="flex-1" />
              <BtnPrimary disabled={!canContinue} onClick={goReview}>{T.cont}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* 05 REVIEW — what goes to the cart */}
        {stage === 'review' && (
          <div className="anim-in">
            <StepHeading title={T.reviewCard} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2"><GAReviewCard label={T.phoneNumber} mono={!!linePhone}>{linePhone ? smDuFmt(linePhone) : <span className="text-text-3">{T.notAvail}</span>}</GAReviewCard></div>
              <GAReviewCard label={T.newImei} mono>{imei}</GAReviewCard>
              <GAReviewCard label={T.sim} mono>{sim}</GAReviewCard>
              <GAReviewCard label={T.zip} mono>{zip}</GAReviewCard>
              {devState === 'byod' && network && <GAReviewCard label={T.network}>{network === 'VZW' ? T.vzw : T.tmo}</GAReviewCard>}
              <div className={devState === 'byod' && network ? 'sm:col-span-2' : ''}>
                <GAReviewCard label={T.source} sub={unit ? unit.name : null}>{unit ? T.fromInv : T.manual}</GAReviewCard>
              </div>
            </div>
            <FlowFooter>
              {backBtn(() => setStage('device'))}
              <div className="flex-1" />
              <BtnPrimary disabled={busy} onClick={addToCart}>{T.addToCart(smDuMoney(price))}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {loaderMsg && DS.VLoader && ReactDOM.createPortal(
        <div className="absolute inset-0 z-[90]" role="status" aria-live="polite">{React.createElement(DS.VLoader, { visible: true, message: loaderMsg })}</div>, document.getElementById('stage'))}

      {toasts.length > 0 && (
        <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
          {toasts.map(t => DS.VToast ? <div key={t.id} className="anim-in">{React.createElement(DS.VToast, { severity: t.severity, summary: t.summary, onClose: () => setToasts(a => a.filter(x => x.id !== t.id)) })}</div> : null)}
        </div>
      )}

      {showTweaksBtn && (
        <button type="button" onClick={() => setTwOpen(v => !v)} title="Simple Mobile Device Upgrade flows" aria-label="Simple Mobile Device Upgrade flows" aria-expanded={twOpen}
          className="absolute bottom-4 right-4 z-[1001] w-11 h-11 rounded-full bg-qp-black text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-qp-red">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {showTweaksBtn && twOpen && <SmDuFlowsPanel tw={tw} setTw={setTw} onClose={() => setTwOpen(false)} onReset={resetFlows} />}
    </div>
  );
}

Object.assign(window, { SimpleMobileDeviceUpgrade });
