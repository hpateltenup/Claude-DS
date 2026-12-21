// Simple Mobile — demo tweaks store, catalog, account mock, formatters and shared parts
// for every Simple Mobile module (activation, hotspot, add a line, account services).
// Visual parts reuse the app's existing pieces (FlowSection, FieldInput, Seg, GenSelect,
// PlanCardDetailed / PlanDetailsDrawer markup, VMessage, VLoader, toast). Flows are English (spec §1).
// Every time the design opens it starts on the normal (happy-path) flow: flags off, the real test phone
// (Simple Mobile, already has an account → no Account Setup / Completed By), no failures. Flags and
// other scenarios are switched on from the Tweaks panel and last until the page is reloaded.
// EN / ES — every Simple Mobile screen follows the header EN / ES switch, the same as GenMobile and Cricket (window.LANG).
// smT(en) gives the Spanish from SM_ES (below, near the end of this file) when ES is on; a text that is not listed there stays as it is —
// carrier / server messages, plan names and plan details are never listed, so they always show as received.
// smL(en, es) is the inline pair (GenMobile's L) for texts built from values.
const smIsEs = () => (window.LANG || 'en') === 'es';
const smT = (en) => (typeof en === 'string' && smIsEs() && typeof SM_ES !== 'undefined' && Object.prototype.hasOwnProperty.call(SM_ES, en) ? SM_ES[en] : en);
const smL = (en, es) => (smIsEs() ? es : en);
const smLbl = (s) => (typeof s === 'string' && s.endsWith('*') ? smT(s.slice(0, -1)) + '*' : smT(s)); // field label with a required *
const SM_TW_DEFAULTS = {
  smartPayFlag: false, hotspotFlag: true,
  acctResult: 'has', deviceType: 'physical',
  byopNet: 'both',
  checkInfo: 'found', discounts: false, failure: 'none', byopStatus: 'eligible',
  lookupResult: 'found', lineCount: 2, l2: 'active', l3: 'pastDue', l4: 'expired', lookupBy: 'phone', reOpen: 'off', reCart: 'ok', line1Plan: 'current', sendWait: 'full', activeCount: 'few', pendingCart: false, line1: 'active', verify: 'pin', pinState: 'notVerified', esnId: 'phone', acct: 'allActive', lineLock: false, amountDue: true,
  swapSim: 'returned', refillCart: 'ok', actPrice: 'same', upDevResult: 'eligSim', upEntry: 'manual', upByod: 'vzw', upReg: 'ok', upCart: 'ok', cpCurrent: 'catalog', cpCatalog: 'plans', cpPricing: 'ok', cpCart: 'ok', swapResult: 'ok', ncResult: 'ok',
  upDevice: 'noAccount', upSim: true, reDevice: 'phone', hsPayFlag: true, rePlans: true, rePricing: 'ok',
};
const smTwListeners = new Set();
// ── Test numbers ─────────────────────────────────────────────────────────────
// Every scenario can be opened by the value typed, so the flows can be checked without the Tweaks panel (e.g. the
// downloaded ZIP run in Chrome). The last 4 digits pick the scenario; any other value = the normal flow. A test value
// sets the same options the Tweaks panel sets; the next lookup / device check (or opening the flow again) puts them back.
// Services: the phone or ESN typed on LOOKUP. Activation (also Add Line / Hotspot): the IMEI / ESN typed on Device Intake.
const SM_SVC_TEST = [
  ['3333', 'Lookup', 'Device check failed', { lookupResult: 'deviceErr' }],
  ['9100', 'Lookup', 'ESN with no phone → Verify opens on the PIN only', { esnId: 'none' }],
  ['1101', 'Verify', 'PIN already verified → Verify is skipped', { pinState: 'verified' }],
  ['1102', 'Verify', 'PIN expired → 15-min notice on Verify', { pinState: 'expired' }],
  ['1103', 'Account', 'Line 1 past due → Verify skipped, account page', { line1: 'pastDue' }],
  ['1104', 'Account', 'Line 1 inactive → stop message (services) / Reactivate (Account Lookup)', { line1: 'inactive' }],
  ['1105', 'Account', 'Line 1 plan outdated', { line1Plan: 'discontinued' }],
  ['1106', 'Account', 'Line 1 plan has no name (Not Specified)', { line1Plan: 'notSpecified' }],
  ['1107', 'Account', 'One line on the account', { lineCount: 1 }],
  ['1108', 'Account', '4 lines: active · inactive · past due · expired', { lineCount: 4, l2: 'inactive', l3: 'pastDue', l4: 'expired' }],
  ['1113', 'Account', '2 lines to reactivate (pick one in the drawer)', { lineCount: 3, l2: 'inactive', l3: 'pastDue' }],
  ['1109', 'Account', 'Line 1 locked (blocks SIM Swap / Upgrade)', { lineLock: true }],
  ['1110', 'Account', 'Amount-due pricing fails (no Amount Due, no Refill)', { amountDue: false }],
  ['1111', 'Account', '5 active lines → Add Line disabled', { activeCount: 'max' }],
  ['1112', 'Account', 'Hotspot line + hotspot payments flag off → back to Simple Mobile home', { reDevice: 'hotspot', hsPayFlag: false }],
  ['2001', 'Reactivation', 'Line 1 inactive · plans + pricing OK', { line1: 'inactive' }],
  ['2002', 'Reactivation', 'No plans', { line1: 'inactive', rePlans: 'none' }],
  ['2003', 'Reactivation', 'Plans + plain card', { line1: 'inactive', rePlans: 'plain' }],
  ['2004', 'Reactivation', 'Hotspot line (hotspot plans)', { line1: 'inactive', reDevice: 'hotspot' }],
  ['2005', 'Reactivation', 'Pricing: no total', { line1: 'inactive', rePricing: 'noTotal' }],
  ['2006', 'Reactivation', 'Pricing call fails', { line1: 'inactive', rePricing: 'fail' }],
  ['2007', 'Reactivation', 'Cart add fails', { line1: 'inactive', reCart: 'fail' }],
  ['2101', 'Refill', 'Refill cart add fails · with error message', { refillCart: 'msg' }],
  ['2102', 'Refill', 'Refill cart add fails · no message', { refillCart: 'nomsg' }],
  ['3001', 'Change Plan', 'Current plan found by carrier code', { cpCurrent: 'carrier' }],
  ['3002', 'Change Plan', 'Current plan outdated ($0.00 card)', { cpCurrent: 'outdated' }],
  ['3003', 'Change Plan', 'No plan code → NO PLAN CHANGE', { cpCurrent: 'noCode' }],
  ['3004', 'Change Plan', 'Catalog empty', { cpCatalog: 'empty' }],
  ['3005', 'Change Plan', 'Catalog error', { cpCatalog: 'error' }],
  ['3006', 'Change Plan', 'Pricing · multi-line total', { cpPricing: 'multi' }],
  ['3007', 'Change Plan', 'Pricing · carrier total differs ($25)', { cpPricing: 'carrierDiff' }],
  ['3008', 'Change Plan', 'Pricing · no total → Validation failed', { cpPricing: 'noTotal' }],
  ['3009', 'Change Plan', 'Pricing · server error', { cpPricing: 'error' }],
  ['3010', 'Change Plan', 'Cart add fails', { cpCart: 'fail' }],
  ['4001', 'SIM Swap', 'No current SIM returned', { swapSim: 'empty' }],
  ['4002', 'SIM Swap', 'Swap fails', { swapResult: 'fail' }],
  ['4003', 'SIM Swap', 'Server error', { swapResult: 'server' }],
  ['5001', 'Number Change', 'Fails · with error message', { ncResult: 'fail' }],
  ['5002', 'Number Change', 'Fails · no message', { ncResult: 'failNoMsg' }],
  ['6001', 'Device Upgrade', 'Eligible, no SIM', { upDevResult: 'eligNoSim' }],
  ['6002', 'Device Upgrade', 'Ineligible (has account)', { upDevResult: 'ineligible' }],
  ['6003', 'Device Upgrade', 'BYOD · Verizon only', { upDevResult: 'byod', upByod: 'vzw' }],
  ['6004', 'Device Upgrade', 'BYOD · T-Mobile only', { upDevResult: 'byod', upByod: 'tmo' }],
  ['6005', 'Device Upgrade', 'BYOD · both networks', { upDevResult: 'byod', upByod: 'both' }],
  ['6006', 'Device Upgrade', 'BYOD · not eligible', { upDevResult: 'byod', upByod: 'none' }],
  ['6007', 'Device Upgrade', 'BYOD · timed out', { upDevResult: 'byod', upByod: 'timeout' }],
  ['6008', 'Device Upgrade', 'BYOD · registration fails', { upDevResult: 'byod', upReg: 'fail' }],
  ['6009', 'Device Upgrade', 'Device check API error', { upDevResult: 'error' }],
  ['6010', 'Device Upgrade', 'Cart add fails', { upCart: 'fail' }],
];
const SM_ACT_TEST = [
  ['1201', 'Account Setup', 'No account → Account Setup', { acctResult: 'none' }],
  ['1202', 'Account Setup', 'Dummy account → Account Setup', { acctResult: 'dummy' }],
  ['1203', 'Account Setup', 'Customer link · CHECK INFO not found yet', { acctResult: 'none', checkInfo: 'notYet' }],
  ['1204', 'Account Setup', 'Create account fails (duplicate email)', { acctResult: 'none', failure: 'acctFail' }],
  ['1205', 'Account Setup', 'Send link fails', { acctResult: 'none', failure: 'sendFail' }],
  ['1211', 'Device', 'Dual SIM device (SIM Type card)', { deviceType: 'dual' }],
  ['1212', 'Device', 'eSIM device', { deviceType: 'esim' }],
  ['1221', 'BYOP', 'BYOP · Verizon and T-Mobile (network picker)', { acctResult: 'byop', byopNet: 'both' }],
  ['1222', 'BYOP', 'BYOP · Verizon only', { acctResult: 'byop', byopNet: 'verizon' }],
  ['1223', 'BYOP', 'BYOP · T-Mobile only', { acctResult: 'byop', byopNet: 'tmobile' }],
  ['1224', 'BYOP', 'BYOP · device not eligible', { acctResult: 'byop', byopNet: 'none' }],
  ['1225', 'BYOP', 'BYOP · verification timed out', { acctResult: 'byop', byopNet: 'timeout' }],
  ['1226', 'BYOP', 'BYOP · Verizon eSIM (registers on its own)', { acctResult: 'byop', byopNet: 'verizon', deviceType: 'esim' }],
  ['1227', 'BYOP', 'BYOP · registration fails', { acctResult: 'byop', byopNet: 'verizon', failure: 'regFail' }],
  ['1228', 'BYOP', 'BYOP · registration call error', { acctResult: 'byop', byopNet: 'verizon', failure: 'regError' }],
  ['1229', 'BYOP', 'BYOP · status Pending (Continue disabled)', { acctResult: 'byop', byopNet: 'verizon', byopStatus: 'pending' }],
  ['1230', 'BYOP', 'BYOP · status Not eligible (Continue disabled)', { acctResult: 'byop', byopNet: 'verizon', byopStatus: 'notEligible' }],
  ['1241', 'Device Intake', 'Hotspot device entered (Hotspot flow: not a hotspot device)', { failure: 'wrongDevice' }],
  ['1242', 'Device Intake', 'Other brand', { failure: 'otherBrand' }],
  ['1243', 'Device Intake', 'Already active', { failure: 'active' }],
  ['1244', 'Device Intake', 'Past due', { failure: 'pastDue' }],
  ['1245', 'Device Intake', 'Different account (line 2 or later)', { failure: 'diffAccount' }],
  ['1246', 'Device Intake', 'Unlink fails', { failure: 'unlinkFail' }],
  ['1251', 'Plan', 'Carrier price differs from the plan card', { actPrice: 'diff' }],
  ['1252', 'Plan', 'Carrier pricing error', { failure: 'pricing' }],
  ['1253', 'Plan', 'No total returned', { failure: 'pricingNoTotal' }],
  ['1254', 'Plan', 'Pricing call fails', { failure: 'pricingCall' }],
  ['1255', 'Plan', 'No plans returned', { failure: 'plansEmpty' }],
  ['1256', 'Plan', 'Plan list fails', { failure: 'plansFail' }],
  ['1261', 'Review', 'Multi-line discount (-$5.00 per line, 2+ lines)', { discounts: true }],
];
const smTestKeys = {}; // group → tweak keys the last test value set
function smApplyTest(group, table, value, keep) {
  const hit = table.find(r => String(value || '').endsWith(r[0])) || null;
  const prev = smTestKeys[group] || [];
  if (!hit && !prev.length) return null;
  const back = {}; prev.forEach(k => { back[k] = SM_TW_DEFAULTS[k]; });
  smTestKeys[group] = hit ? Object.keys(hit[3]) : [];
  smWriteTw({ ...smReadTw(), ...back, ...(hit ? hit[3] : {}), ...(keep || {}) });
  return hit;
}
function smTestReset() {
  const back = {};
  Object.keys(smTestKeys).forEach(g => { smTestKeys[g].forEach(k => { back[k] = SM_TW_DEFAULTS[k]; }); smTestKeys[g] = []; });
  if (Object.keys(back).length) smWriteTw({ ...smReadTw(), ...back });
}
let smTwState = { ...SM_TW_DEFAULTS };
try { localStorage.removeItem('qpay-simple-tweaks-v3'); } catch (e) {}
function smReadTw() { return { ...smTwState }; }
function smWriteTw(next) {
  smTwState = { ...next };
  smTwListeners.forEach(fn => fn({ ...smTwState }));
}
function useSmTw() {
  const [tw, setTwState] = React.useState(smReadTw);
  React.useEffect(() => { smTwListeners.add(setTwState); return () => smTwListeners.delete(setTwState); }, []);
  const setTw = (k, v) => smWriteTw({ ...smReadTw(), [k]: v });
  return [tw, setTw];
}

// Plan catalog (R2). Only the $50 plan is real test data; others illustrative (Q26).
const SM_PLANS = [
  // Handset plans as the legacy plan slider shows them ($25 15GB · $30 20GB · $40 30GB). The $50 plan is the spec's real test data.
  { id: '205102', code: 'SMRTRVZ0025', name: 'Simple Mobile (Activation) $25 Plan / 30 Days', amount: 25, planLenght: '30 Days', data: '15GB', talk: 'Unlimited', text: 'Unlimited', autoPay: '', cat: 'HANDSET',
    abbr: ['15GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'], full: ['15GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'] },
  { id: '205130', code: 'SMRTRVZ0030', name: 'Simple Mobile (Activation) $30 Plan / 30 Days', amount: 30, planLenght: '30 Days', data: '20GB', talk: 'Unlimited', text: 'Unlimited', autoPay: '', cat: 'HANDSET',
    abbr: ['20GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'], full: ['20GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'] },
  { id: '205140', code: 'SMRTRVZ0040', name: 'Simple Mobile (Activation) $40 Plan / 30 Days', amount: 40, planLenght: '30 Days', data: '30GB', talk: 'Unlimited', text: 'Unlimited', autoPay: '', cat: 'HANDSET',
    abbr: ['30GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'], full: ['30GB high-speed data', 'Unlimited talk & text', '$10 Worldwide Calling Credit'] },
  { id: '205105', code: 'SMRTRVZ0050', name: 'Simple Mobile (Activation) $50 Unlimited (New Value Prop) / 30 Days', amount: 50, planLenght: '30 Days', data: 'Unlimited', talk: 'Unlimited', text: 'Unlimited', autoPay: '', cat: 'HANDSET',
    abbr: ['Nationwide 5G', '10GB mobile hotspot'], full: [] },
  { id: '205235', code: 'SMHSPT0035', name: 'Simple Mobile Hotspot $35 Plan / 30 Days', amount: 35, planLenght: '30 Days', data: '30GB', talk: '—', text: '—', autoPay: '', cat: 'HOTSPOT',
    abbr: ['30GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'], full: ['30GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'] },
  { id: '205255', code: 'SMHSPT0055', name: 'Simple Mobile Hotspot $55 Plan / 30 Days', amount: 55, planLenght: '30 Days', data: '100GB', talk: '—', text: '—', autoPay: '', cat: 'HOTSPOT',
    abbr: ['100GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'], full: ['100GB high-speed data', 'Nationwide 5G coverage', 'Data only — no talk or text'] },
];
// Service-plan catalog (120) — same plans without the activation tag.
const SM_SVC_PLANS = SM_PLANS.map(p => ({ ...p, id: 's' + p.id, name: p.name.replace('(Activation) ', '').replace(' (New Value Prop)', '') }));

const SM_PORT_CARRIERS = ['ASSURANCE WIRELESS', 'AT&T', 'BELLSOUTH', 'BOOST MOBILE', 'CHITCHAT MOBILE', 'CLARO', 'COX COMMUNICATIONS', 'FRONTIER', 'GOOGLE VOICE', 'JOLT MOBILE', 'LEAP WIRELESS', 'LYCA MOBILE', 'MAGIC JACK', 'PAGE PLUS', 'QWEST', 'RED POCKET', 'SPRINT', 'TDS METROCOM', 'TELCEL AMERICA', 'ULTRA MOBILE', 'US CELLULAR', 'VERIZON', 'VONAGE', 'WINDSTREAM', 'OTHER'];
// State list for Simple Mobile addresses: US states + DC + US territories (Guam, Virgin Islands, …), like legacy.
const SM_STATES = [...US_STATES, ...['AS', 'GU', 'MP', 'VI', 'FM', 'MH', 'PW'].filter(x => !US_STATES.includes(x))];
const SM_EMPTY_PORT = { account: '', pin: '', phone: '', carrier: '', other: '', first: '', last: '', address: '', city: '', state: '', zip: '' };
const SM_INACTIVE = ['INACTIVE', 'PASTDUE', 'PAST_DUE', 'EXPIRED', 'DEACTIVATED', 'SUSPENDED'];
// Line status → design-system VBadge severity, same as Tracfone: Active = success · Past Due = warn · Suspended = danger ·
// Expired = caution · Inactive / Deactivated / other = secondary.
const smStatusSev = (st) => { const u = String(st || '').toUpperCase();
  return u === 'ACTIVE' ? 'success' : (u === 'PASTDUE' || u === 'PAST_DUE') ? 'warn' : u === 'SUSPENDED' ? 'danger' : u === 'EXPIRED' ? 'caution' : 'secondary'; };
window.smStatusSev = smStatusSev;
const SM_LOCK_TIP = 'This action is blocked because this line is locked. To unlock line(s), the customer must log in to their account and update their line lock settings, or contact customer support.';
const smNetName = (n) => (n === 'tmobile' ? 'T-Mobile' : n === 'verizon' ? 'Verizon' : '');
const smMoney = (v) => (v < 0 ? '-$' : '$') + Math.abs(Number(v) || 0).toFixed(2);
const smFmtPhone = (d) => { const s = String(d || '').replace(/\D/g, ''); if (s.length < 4) return s; if (s.length < 7) return `(${s.slice(0, 3)}) ${s.slice(3)}`; return `(${s.slice(0, 3)}) ${s.slice(3, 6)}-${s.slice(6, 10)}`; };
const smDashPhone = (d) => { const s = String(d || '').replace(/\D/g, ''); return s.length === 10 ? `${s.slice(0, 3)}-${s.slice(3, 6)}-${s.slice(6)}` : s; };
const smDigits = (v, n) => String(v || '').replace(/\D/g, '').slice(0, n);
const smLinePhone = (p) => (!p ? 'N/A' : String(p).length === 10 ? smFmtPhone(p) : `•••• ${p}`); // blank phone (ESN – no phone) → N/A, legacy fallback

// R12 customer lookup + device check mock, shaped by the service tweaks.
function smAccount(tw) {
  const past = tw.line1 === 'pastDue';
  const lines = [{ phone: '3055551001', status: past ? 'PASTDUE' : 'ACTIVE', zip: '33101', productCode: tw.acct === 'outdated' ? '' : '205105', productName: 'Simple Mobile $50 Unlimited', carrierProductCode: 'SMRTRVZ0050', lock: !!tw.lineLock }];
  if (tw.acct === 'mixed') lines.push({ phone: '1002', status: 'INACTIVE', zip: '', productCode: '205140', productName: 'Simple Mobile $40 Plan', carrierProductCode: 'SMRTRVZ0040', lock: false }, { phone: '1003', status: 'PASTDUE', zip: '10001', productCode: '205102', productName: 'Simple Mobile $25 Plan', carrierProductCode: 'SMRTRVZ0025', lock: false });
  else lines.push({ phone: '1002', status: 'ACTIVE', zip: '33101', productCode: '205140', productName: 'Simple Mobile $40 Plan', carrierProductCode: 'SMRTRVZ0040', lock: false });
  return { accountId: '750939822', billingAccountID: '0250003366', phone: '3055551001', status: lines[0].status, deviceCount: lines.length,
    activeLines: lines.filter(l => !SM_INACTIVE.includes(l.status)).length, lines, outdated: tw.acct === 'outdated', amountDue: tw.amountDue ? 50 : null };
}

// Design-system inline message.
function SmMsg({ severity = 'info', title, closable, onClose, className = '', children }) {
  const { VMessage } = window.QpayDesignSystem_d083ea || {};
  // DS VMessage exactly as the reference carriers use it: title in the default slot + subtitle.
  if (!VMessage) return null;
  return <div className={className}>{title
    ? React.createElement(VMessage, { severity, closable, onClose, subtitle: smT(children) }, smT(title))
    : React.createElement(VMessage, { severity, closable, onClose }, smT(children))}</div>;
}
// 03 VERIFY — same as the reference Simple Mobile Number Change / Device Upgrade SmNcCpniForm (GenMobile CPNI form,
// no Send Link, Resend PIN after 90 s). fallback = PIN used because the text code failed (12416 / 12503): no intro box, no Resend.
// Normal state = the one-time code texted to the customer, so every text there says code / OTP (legacy: "One-Time Password
// Required." · "To view or change your account, please enter code. We've sent a code to your customer at:"). PIN wording only in the PIN state.
function SmCpniForm({ expected, onValid, onWrong, autoFocus = true, idPrefix = 'sm-cpni', backBtn, fallback = false, phone }) {
  const n = fallback ? 4 : 6;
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
      <i className="pi pi-send text-[14px] leading-none" aria-hidden="true"></i>{cooldown > 0 ? `Resend Code in ${cooldown}s` : 'Resend Code'}
    </button>
  );
  const validate = (v = pin) => {
    // Legacy wording: incomplete → "PIN must be 4 digits" · non-digits → "PIN must contain only numbers" · wrong PIN →
    // the carrier's message (onWrong may return it), or "Incorrect PIN" when there is none.
    const w = fallback ? 'PIN' : 'OTP';
    if (v.length !== n) { setErr(w + ' must be ' + n + ' digits'); return; }
    if (!new RegExp('^\\d{' + n + '}$').test(v)) { setErr(w + ' must contain only numbers'); return; }
    if (v !== String(expected)) { const r = onWrong && onWrong(v); if (r === true) return; setErr(typeof r === 'string' && r ? r : fallback ? 'Incorrect PIN' : 'Incorrect code'); return; }
    setErr(null); onValid();
  };
  const label = smT(fallback ? 'Enter PIN' : 'Enter OTP');
  // OTP (texted code) = 6 digits, shown; PIN = 4 digits, masked — same as Tracfone.
  return (
    <div>
      {!fallback && <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
        <span className="w-5 h-5 inline-flex text-qp-sage flex-shrink-0 mt-px">{Icon.pin}</span>
        <div>
          <div className="text-[13px] font-bold text-text-1">To view or change your account, please enter code.</div>
          {phone && <p className="text-[12px] text-text-2 m-0 mt-0.5">We've sent a code to your customer at: <span className="font-mono tabular-nums font-semibold text-text-1">{smDashPhone(phone)}</span></p>}
        </div>
      </div>}
      <div className={(fallback ? '' : 'mt-4 ') + 'rounded-xl border border-border-soft bg-surface-2 p-5'}>
        <FieldLabel>{label}</FieldLabel>
        <div className="flex gap-3 items-center flex-wrap">
          <div key={otpKey} id={idPrefix + '-pin'} role="group" aria-label={label} aria-describedby={idPrefix + '-err'}
            onChange={e => { const v = Array.from(e.currentTarget.querySelectorAll('.qp-otp input')).map(i => i.value).join(''); setPin(v); setErr(null); }}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); validate(); } }}>
            {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { length: n, integerOnly: true, mask: fallback, size: 'large', invalid: !!err, autoFocus })}
          </div>
        </div>
        {resent && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-sage anim-in" role="status"><span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>{fallback ? smT('A new PIN has been sent. Enter it above.') : 'A new code has been sent. Enter it above.'}</div>}
        <div id={idPrefix + '-err'} aria-live="polite">{err && <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-qp-red anim-in"><span className="w-3.5 h-3.5 inline-flex">{Icon.warning}</span>{smT(err)}</div>}</div>
      </div>
      <FlowFooter>
        {backBtn}
        <div className="flex-1" />
        {!fallback && resendBtn}
        <BtnPrimary disabled={pin.length !== n} onClick={() => validate()}>{fallback ? smT('Validate PIN') : 'Validate Code'}</BtnPrimary>
      </FlowFooter>
    </div>
  );
}
// Toasts — DS VToast stack at the reference placement (top-right of the stage), same as Simple Mobile Number Change.
// Several can show at once (e.g. Change Plan pricing failure: the error text, then "Validation failed").
function useSmToasts() {
  const [toasts, setToasts] = React.useState([]);
  const seq = React.useRef(0);
  const dismiss = (id) => setToasts(a => a.filter(t => t.id !== id));
  const push = (severity, summary, detail) => { const id = ++seq.current; setToasts(a => [...a, { id, severity, summary, detail }]); setTimeout(() => dismiss(id), 4200); };
  return { toasts, dismiss, ok: (s, d) => push('success', s, d), bad: (s, d) => push('danger', s, d) };
}
function SmToast({ toasts, onClose }) {
  const { VToast } = window.QpayDesignSystem_d083ea || {};
  if (!toasts || !toasts.length || !VToast) return null;
  return (
    <div className="absolute top-5 right-5 z-[95] flex flex-col gap-2" aria-live="assertive">
      {toasts.map(t => <div key={t.id} className="anim-in">{React.createElement(VToast, { severity: t.severity, summary: smT(t.summary), detail: smT(t.detail), onClose: () => onClose(t.id) })}</div>)}
    </div>
  );
}
// Status message — same as Tracfone's TFMsg (WQ7): bordered box, round icon, optional bold title + text.
function SmStatus({ severity = 'info', title, children, onClose }) {
  // Info = design-system VMessage (title + subtitle), exactly like Tracfone's "Device check pending".
  const { VMessage } = window.QpayDesignSystem_d083ea || {};
  title = smT(title); children = smT(children);
  if (severity === 'info' && VMessage) return React.createElement(VMessage, { severity: 'info', subtitle: title ? children : undefined, closable: !!onClose, onClose }, title || children);
  const tone = {
    success: { box: 'bg-qp-sage/10 border-qp-sage/30', dot: 'bg-qp-sage text-white', ic: Icon.check },
    error: { box: 'bg-qp-red/[0.07] border-qp-red/30', dot: 'bg-qp-red text-white', ic: Icon.warning },
    warn: { box: 'bg-qp-yellow/[0.12] border-qp-yellow/40', dot: 'bg-qp-yellow text-white', ic: Icon.warning },
    info: { box: 'bg-surface border-border-soft', dot: 'bg-surface-2 text-text-2 border border-border-soft', ic: Icon.info },
  }[severity];
  return (
    <div role={severity === 'error' ? 'alert' : 'status'} className={'flex items-start gap-2.5 border rounded-lg p-3 anim-in ' + tone.box}>
      <span className={'w-7 h-7 rounded-full grid place-items-center flex-shrink-0 ' + tone.dot} aria-hidden="true"><span className="w-4 h-4 inline-flex">{tone.ic}</span></span>
      <div className="min-w-0 pt-0.5 flex-1">
        {title && <div className="text-[13px] font-semibold text-text-1">{title}</div>}
        {children && <div className={'text-[11.5px] text-text-2 leading-snug' + (title ? ' mt-0.5' : '')}>{children}</div>}
      </div>
      {onClose && <button type="button" onClick={onClose} aria-label="Dismiss" className="w-6 h-6 grid place-items-center rounded text-text-3 hover:text-text-1 flex-shrink-0"><span className="w-3.5 h-3.5 inline-flex">{Icon.close}</span></button>}
    </div>
  );
}
// Line chip "Line n / 5" — same chip as Cricket / Verizon ("Adding line n of 9"): SIM icon, muted pill.
// Only the Hotspot Device pill sits beside it; the eSIM / SIM pill goes next to the card or step title
// (Device Setup, Plan, Review), the same place Cricket, Verizon and Tracfone show it.
function SmLineChip({ n, pills = [] }) {
  const { VBadge } = window.QpayDesignSystem_d083ea || {};
  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-text-3 bg-surface-2 border border-border-soft rounded-full px-2.5 py-1 whitespace-nowrap">
        <span className="w-3.5 h-3.5 inline-flex" aria-hidden="true">{Icon.sim}</span>{smT('Line')} {n} / 5
      </span>
      {VBadge && pills.map(p => <VBadge key={p} variant="tag" severity="success" value={smT(p)} />)}
    </div>
  );
}
// eSIM / SIM pill — Cricket / Verizon eSIM pill style.
function SmSimPill({ kind }) {
  if (!kind) return null;
  return kind === 'eSIM'
    ? <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-1.5 py-0.5 leading-none">eSIM</span>
    : <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.06em] text-text-2 bg-surface-2 border border-border-soft rounded-full px-1.5 py-0.5 leading-none"><span className="w-2.5 h-2.5 inline-flex" aria-hidden="true">{Icon.sim}</span>SIM</span>;
}
// Read-only value in a field — same as Tracfone Device Setup's ESN (FieldInput readOnly, muted).
function SmReadField({ label, value, mono = true }) {
  return (
    <div className="min-w-0">
      <FieldLabel>{smLbl(label)}</FieldLabel>
      <div className="relative">
        <FieldInput mono={mono} readOnly aria-readonly="true" value={value || '-'} className="text-text-2 cursor-default focus:!border-border-soft focus:!ring-0" style={{ paddingRight: 36 }} />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3" aria-hidden="true" title="Read-only">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>
        </span>
      </div>
    </div>
  );
}
// Adapts a Simple Mobile plan (R7) to the shared PlanCardDetailed shape (ATT / Verizon / Tracfone plan cards).
// Card: name, $amount /planLenght, auto-pay line + abbreviatedDescription features (with *), Talk / Text / Data, "More details".
// Card title is the short plan name (like "Unlimited" on ATT / Verizon cards): the brand prefix, "(New Value Prop)"
// and "/ 30 Days" are dropped because the card already shows the carrier and "/30 Days". The full name stays in the drawer and on Review.
const smShortName = (n) => n.replace(/^Simple Mobile\s*(\(Activation\)|Hotspot)?\s*/i, '').replace(/\s*\([^)]*\)/g, '').replace(/\s*\/\s*\d+\s*Days$/i, '').trim();
const smToCardPlan = (p) => ({ ...p, id: p.id, name: smShortName(p.name), price: p.amount, perLabel: '/' + p.planLenght,
  perks: [...(p.autoPay ? [p.autoPay] : []), ...p.abbr.map(f => f + '*')], talk: p.talk, text: p.text, data: p.data });

// Masked 4-digit PIN with eye toggle (Verizon account PIN pattern); paste/copy blocked.
function SmPinInput({ value, onChange, show, onToggle }) {
  return (
    <div className="relative">
      <FieldInput mono type={show ? 'text' : 'password'} inputMode="numeric" autoComplete="new-password" placeholder="••••" style={{ paddingRight: 44 }}
        value={value} onPaste={e => e.preventDefault()} onCopy={e => e.preventDefault()} onChange={e => onChange(smDigits(e.target.value, 4))} />
      <button type="button" onClick={onToggle} aria-label={show ? 'Hide PIN' : 'Show PIN'}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-md text-text-3 hover:text-text-1 hover:bg-surface-2 transition-colors"><i className={'pi ' + (show ? 'pi-eye-slash' : 'pi-eye')} style={{ fontSize: 16 }} /></button>
    </div>
  );
}
function smPinIssue(pin) {
  if (!pin) return 'PIN is required';
  if (!/^\d+$/.test(pin)) return 'PIN must contain only numbers';
  if (pin.length !== 4) return 'PIN must be 4 digits long';
  const d = pin.split('').map(Number);
  if (d.every(x => x === d[0])) return 'PIN cannot be the same four numbers';
  const up = d.every((x, i) => i === 0 || x === d[i - 1] + 1), down = d.every((x, i) => i === 0 || x === d[i - 1] - 1);
  if (up || down) return 'PIN cannot be four successive ascending or descending numbers';
  return '';
}
// Lookup keypad — same as the reference Simple Mobile keypads: 1–9, Clear all (eraser, bottom-left, disabled when
// empty) · 0 · Delete. Copied from GenKeypad + the reference KeypadClearKey (ui.jsx); GenMobile's keypad is unchanged.
function SmKeypad({ onPress, onClear, canClear, deleteLabel }) {
  return (
    <div className="grid grid-cols-3 gap-2 w-[260px]">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clr', '0', 'del'].map((k, i) => {
        if (k === 'clr') return (
          <button key={i} type="button" onClick={onClear} disabled={!canClear} aria-label="Clear all" title="Clear all"
            className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red disabled:opacity-40 disabled:pointer-events-none">
            <i className="pi pi-eraser" style={{ fontSize: 18 }} aria-hidden="true" />
          </button>
        );
        if (k === 'del') return (
          <button key={i} type="button" onClick={() => onPress('del')} aria-label={deleteLabel}
            className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">
            <span className="w-5 h-5 inline-flex">{Icon.delete}</span>
          </button>
        );
        return <button key={i} type="button" onClick={() => onPress(k)} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all focus-visible:ring-2 focus-visible:ring-qp-red">{k}</button>;
      })}
    </div>
  );
}
// Lookup entry without Phone Number | ESN tabs (Account Lookup / services + Quick Pay). Dev note: no Phone/ESN selector.
// Type is detected by length: 10 digits = LINE, 15–18 digits = HANDSET; the lengths never overlap in legacy (phone
// exactly 10, ESN /^[0-9]{15,18}$/), so the API calls and verification are the same as legacy.
const smDetectBy = (v) => (/^\d{10}$/.test(v || '') ? 'phone' : /^\d{15,18}$/.test(v || '') ? 'esn' : null);
const smLookupIssue = (v) => (!v ? 'Phone Number or ESN is required' : !smDetectBy(v) ? 'Enter a valid 10-digit phone number or a 15–18 digit ESN' : '');
// Up to 10 digits → phone format (305) 555-1001; more → plain digits (the ESN); 16+ digits step down to 20px.
const smFmtEntry = (v) => (!v || v.length <= 10 ? ckqFmtPhone(v || '') : v.length > 15 ? <span className="text-[20px]">{v}</span> : v);
function SmZipField({ value, onChange, onEnter, label, disabled }) {
  return (
    <div className="min-w-0">
      <FieldLabel>{smLbl(label)}</FieldLabel>
      <FieldInput mono inputMode="numeric" autoComplete="postal-code" placeholder="33135" value={value} disabled={disabled}
        onChange={e => onChange(smDigits(e.target.value, 5))} onKeyDown={e => { if (e.key === 'Enter' && onEnter) onEnter(); }} />
    </div>
  );
}
// Street with address suggestions — Smarty US Autocomplete (in development, simulated here), same look as Verizon's
// address input in this design (VZAddressInput). Typing 2+ characters of the street suggests verified addresses;
// picking one fills Street, City, State and Zip. Arrow keys + Enter pick, Esc closes. Uses Verizon's demo address list.
const smSmartyLookup = (q) => {
  const t = (q || '').trim().toLowerCase();
  if (t.length < 2 || typeof VZ_SMARTY_DEMO === 'undefined') return [];
  return VZ_SMARTY_DEMO.filter(a => (a.n + ' ' + a.st).toLowerCase().includes(t) || a.st.toLowerCase().includes(t)).slice(0, 6);
};
function SmAddressInput({ value, onChange, onPick, placeholder = '123 Main St, Apt 4', id }) {
  const [open, setOpen] = React.useState(false);
  const [hi, setHi] = React.useState(0);
  const list = open ? smSmartyLookup(value) : [];
  const listId = (id || 'sm-street') + '-list';
  const pick = (a) => { onPick({ street: a.n + ' ' + a.st, city: a.city, state: a.abbr, zip: a.zip }); setOpen(false); };
  return (
    <div className="relative">
      <FieldInput id={id} autoComplete="off" placeholder={placeholder} value={value} role="combobox" aria-autocomplete="list" aria-expanded={list.length > 0} aria-controls={listId}
        onChange={e => { onChange(e.target.value); setOpen(true); setHi(0); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={e => {
          if (!list.length) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(h + 1, list.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(list[hi]); }
          else if (e.key === 'Escape') setOpen(false);
        }} />
      {list.length > 0 && (
        <div className="absolute left-0 z-30 mt-1 bg-surface border border-border-soft rounded-lg shadow-qp-lg overflow-hidden" style={{ minWidth: '100%', width: 'max-content', maxWidth: 420 }}>
          <ul id={listId} role="listbox" className="m-0 p-1 list-none max-h-[240px] overflow-y-auto scroll-thin">
            {list.map((a, i) => (
              <li key={a.n + a.st + a.zip} role="option" aria-selected={i === hi} onMouseDown={e => { e.preventDefault(); pick(a); }} onMouseEnter={() => setHi(i)}
                className={'flex items-start gap-2.5 px-2.5 py-2 rounded-md cursor-pointer ' + (i === hi ? 'bg-surface-2' : '')}>
                <span className="w-4 h-4 mt-0.5 inline-flex text-text-3 flex-shrink-0" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-text-1">{a.n} {a.st}</span>
                  <span className="block text-[11.5px] text-text-2">{a.city}, {a.abbr} {a.zip}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="px-3 py-1.5 border-t border-border-soft text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3">{smT('Verified address suggestions')}</div>
        </div>
      )}
    </div>
  );
}
// Same info card as GenMobile's "uses a physical SIM" / eSIM QR cards.
function SmInfoCard({ icon, dark, title, sub, action }) {
  return (
    <div className="mt-3 flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
      <div className={'grid place-items-center flex-shrink-0 rounded-lg ' + (dark ? 'w-11 h-11 bg-qp-black text-qp-yellow' : 'w-7 h-7 bg-surface-2 text-text-2 border border-border-soft')}><span className={dark ? 'w-5 h-5 inline-flex' : 'w-[15px] h-[15px] inline-flex'}>{icon}</span></div>
      <div className="min-w-0 flex-1"><div className="text-[13px] font-semibold text-text-1">{smT(title)}</div>{sub && <div className="text-[11px] text-text-2 mt-0.5">{smT(sub)}</div>}</div>
      {action}
    </div>
  );
}

// Plan card = ATT PlanCardDetailed + Simple Mobile auto-pay line under the price.
function SmPlanCard({ plan, selected, current, onSelect, onDetails }) {
  return (
    <div onClick={onSelect} role="radio" aria-checked={!!selected} tabIndex={onSelect ? 0 : -1}
      onKeyDown={e => { if (onSelect && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(); } }}
      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qp-red ' + (onSelect ? 'cursor-pointer ' : '') +
        (selected ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
      <div className={'flex items-start justify-between gap-2 px-4 py-3 border-b ' + (selected ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
        <span className="text-[13px] font-bold tracking-tight-2 text-text-1 min-w-0 leading-snug" style={{ textWrap: 'pretty' }}>{plan.name}</span>
        <div className="flex flex-col items-end flex-shrink-0">
          <span className="flex items-baseline gap-0.5">
            <span className="text-[11px] font-bold text-text-2">$</span>
            <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none">{plan.amount.toFixed(0)}</span>
            <span className="text-[10px] font-semibold text-text-3 ml-0.5 whitespace-nowrap">/{plan.planLenght}</span>
          </span>
          {plan.autoPay && <span className="text-[10px] font-semibold text-qp-sage mt-1 whitespace-nowrap">{plan.autoPay}</span>}
        </div>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        {current && <div className="flex items-center gap-1.5 mb-3 text-qp-sage text-[11px] font-semibold"><span className="w-3.5 h-3.5 inline-flex">{Icon.check}</span>{smT('Current plan')}</div>}
        <div className="flex flex-col gap-2 mb-3">
          {plan.abbr.slice(0, 3).map((p, i) => <CPFeat key={i}>{p}</CPFeat>)}
          {onDetails && (
            <button type="button" onClick={(e) => { e.stopPropagation(); onDetails(plan); }} className="flex items-center gap-2 text-left group">
              <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}><span className="w-2.5 h-2.5 inline-flex -rotate-90">{Icon.chevronDown}</span></span>
              <span className="text-[12px] text-text-2 leading-snug group-hover:text-text-1">{smT('Full details')}</span>
            </button>
          )}
        </div>
        <div className="mt-auto pt-3 border-t border-border-soft flex items-center justify-between">
          <CPStat label={smT('Data')} value={plan.data} /><CPStat label={smT('Talk')} value={plan.talk} /><CPStat label={smT('Text')} value={plan.text} />
        </div>
      </div>
    </div>
  );
}
function SmPlanGrid({ plans, sel, current, onPick, onDetails }) {
  return (
    <div className="grid grid-cols-3 gap-3 items-stretch" role="radiogroup">
      {plans.map(p => <SmPlanCard key={p.id} plan={p} selected={sel === p.id} current={current === p.id} onSelect={onPick ? () => onPick(p.id) : null} onDetails={onDetails} />)}
    </div>
  );
}
// Plan details drawer = ATT PlanDetailsDrawer markup + legacy Plan Name / Plan Rate rows.
function SmPlanDrawer({ plan, isSelected, onClose, onSelect }) {
  const stage = document.getElementById('stage');
  if (!plan || !stage) return null;
  const feats = plan.full.length ? plan.full : plan.abbr;
  const Stat = ({ label, value, mono, wide }) => (
    <div className={wide ? 'col-span-2' : ''}><div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{label}</div><div className={'text-[14px] font-bold text-text-1 mt-1 ' + (mono ? 'font-mono' : '')}>{value}</div></div>
  );
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label={smT('Plan details')} className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <div className="min-w-0"><h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">{smT('Plan details')}</h3><div className="text-[11px] text-text-3 mt-0.5 truncate">Simple Mobile</div></div>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="bg-surface-2 border border-border-soft rounded-2xl p-5 text-center">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-[16px] font-bold text-text-2">$</span>
              <span className="text-[44px] font-extrabold tracking-tight-3 text-text-1 leading-none">{plan.amount.toFixed(0)}</span>
              <span className="text-[14px] text-text-3 ml-1">/{plan.planLenght}</span>
            </div>
            <div className="text-[14px] font-bold tracking-tight-2 text-text-1 mt-2">{plan.data} Data</div>
            {plan.autoPay && <div className="text-[11px] font-semibold text-qp-sage mt-1">{plan.autoPay}</div>}
          </div>
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{smT("What's included")}</div>
            <div className="bg-surface border border-border-soft rounded-xl divide-y divide-border-soft">
              {feats.map((f, i) => <div key={i} className="flex items-start gap-3 px-4 py-3"><span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span><span className="text-[12px] text-text-1 leading-snug">{f}</span></div>)}
            </div>
          </div>
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{smT('Specs')}</div>
            <div className="bg-surface border border-border-soft rounded-xl p-4 grid grid-cols-2 gap-x-4 gap-y-4">
              <Stat label={smT('Plan Name')} value={plan.name} wide />
              <Stat label={smT('Plan Rate')} value={smMoney(plan.amount)} mono />
              <Stat label={smT('Data')} value={plan.data} />
              <Stat label={smT('Talk')} value={plan.talk} />
              <Stat label={smT('Text')} value={plan.text} />
            </div>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{smT('Close')}</BtnGhost>
          {onSelect && <BtnPrimary onClick={onSelect} className="flex-1 justify-center">{isSelected ? smT('✓ Selected') : smL(`Select · $${plan.amount.toFixed(0)}`, `Seleccionar · $${plan.amount.toFixed(0)}`)}</BtnPrimary>}
        </div>
      </div>
    </>, stage);
}
// Price box (same as Cricket / GenMobile totals box).
function SmPriceBox({ rows, total, totalLabel = 'Total' }) {
  return (
    <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5" aria-live="polite">
      {rows.map((r, i) => r.heading
        ? <div key={i} className={'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 ' + (i ? 'pt-2.5 mt-1 border-t border-dashed border-border-soft' : '')}>{smT(r.heading)}</div>
        : <div key={i} className={'flex justify-between gap-3 text-[12px] ' + (r.value < 0 ? 'text-qp-sage' : 'text-text-2')}>
            <span className="min-w-0"><span className="block truncate">{smT(r.label)}</span>{r.sub && <span className="block text-[11px] text-text-3 truncate font-mono">{r.sub}</span>}</span>
            <span className="font-mono tabular-nums flex-shrink-0">{r.value == null ? '—' : smMoney(r.value)}</span>
          </div>)}
      <div className={'flex justify-between text-[16px] font-bold text-text-1 ' + (rows.length ? 'pt-2 mt-1 border-t border-border-soft' : '')}><span>{smT(totalLabel)}</span><span className="font-mono tabular-nums">{smMoney(total)}</span></div>
    </div>
  );
}
// Small On/Off switch (same as the Tweaks toggles).
function SmSwitch({ on, onClick, disabled, label, title }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label} title={title}
      className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ' + (on ? 'bg-qp-red' : 'bg-border-strong')}>
      <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}

// Demo controls — black pill at the bottom center, always reachable (same as the other carriers' demo panels).
function SmTwPanel({ title = 'Simple Mobile', children }) {
  return <TwSection title={title} onReset={() => smWriteTw({ ...SM_TW_DEFAULTS })}>{children}</TwSection>;
}
function SmTwHead({ children }) {
  return <div className="mt-4 mb-0.5 pt-3 border-t-2 border-border-soft text-[10px] font-bold uppercase tracking-[0.08em] text-qp-red">{children}</div>;
}
function SmTwSeg({ title, hint, k, tw, setTw, options }) {
  return <GenTwRow title={title} hint={hint}><Seg fullWidth value={tw[k]} onChange={v => setTw(k, v)} options={options.map(([value, label]) => ({ value, label }))} /></GenTwRow>;
}

// Simple Mobile EN → ES. Order of use: (a) the legacy Simple Mobile Spanish when the English is the legacy text;
// (b) otherwise the Spanish the reference design / GenMobile / Cricket already show for the same text or meaning.
// Any text not listed stays in English (and carrier / server messages, plan names and plan details are never listed).
const SM_ES = {
  "Confirm the below details": "Confirme los siguientes datos",
  "Check the line below, then tap Change Number to give it a new phone number.": "Revise la línea y toque Cambiar número para asignarle un número nuevo.",
  "The carrier has given this line a new phone number.": "El operador asignó un nuevo número de teléfono a esta línea.",
  "The line keeps the same device and ZIP code. Tap Done to go back to Simple Mobile.": "La línea conserva el mismo equipo y código postal. Toque Listo para volver a Simple Mobile.",
  "Change record": "Registro del cambio",
  "Previous number removed": "Número anterior eliminado",
  "New number assigned by the carrier": "Nuevo número asignado por el operador",
  "The customer receives it from Simple Mobile.": "El cliente lo recibe de Simple Mobile.",
  "Main Phone Number": "Número de teléfono principal",
  "Current IMEI": "IMEI actual",
  "Change Number": "Cambiar número",
  "Replaced": "Reemplazado",
  "Payment Amount": "Monto del Pago",
  "The Payment Amount is required": "El Monto del Pago es obligatorio",
  "The amount entered does not match the amount due.": "El monto ingresado no coincide con el monto adeudado.",
  "Resend PIN": "Reenviar PIN",
  "Enter PIN": "Introducir PIN",
  "Enter OTP": "Ingrese el OTP",
  "Validate PIN": "Validar PIN",
  "PIN must be 4 digits": "El PIN debe tener 4 dígitos",
  "PIN must contain only numbers": "El PIN debe contener solo números",
  "OTP must be 6 digits": "El OTP debe tener 6 dígitos",
  "Account actions": "Acciones de la cuenta",
  "Select the line to reactivate.": "Seleccione la línea a reactivar.",
  "Reactivate": "Reactivar",
  "OTP must contain only numbers": "El OTP debe contener solo números",
  "PIN is required": "Se requiere el PIN",
  "PIN must be 4 digits long": "El PIN debe tener 4 dígitos",
  "Line": "Línea",
  "Hotspot Device": "Dispositivo Hotspot",
  "Verified address suggestions": "Sugerencias de direcciones verificadas",
  "Current plan": "Plan Actual",
  "Full details": "Detalles",
  "Data": "Datos",
  "Talk": "Llamadas",
  "Text": "Mensajes",
  "Plan details": "Detalles del Plan",
  "What's included": "Qué incluye",
  "Specs": "Especificaciones",
  "Plan Name": "Nombre del Plan",
  "Plan Rate": "Tarifa del Plan",
  "Close": "Cerrar",
  "✓ Selected": "✓ Seleccionado",
  "CARRIER": "OPERADOR",
  "DEVICE": "EQUIPO",
  "ACCOUNT": "CUENTA",
  "PLAN": "PLAN",
  "REVIEW": "REVISAR",
  "Hotspot Activation": "Activación de Hotspot",
  "New Activation": "Nueva Activación",
  "Activate a SIM or eSIM": "Activar un SIM o eSIM",
  "Back": "Atrás",
  "Continue": "Continuar",
  "Cancel": "Cancelar",
  "Add Additional Line": "Agregar Línea Adicional",
  "Add to cart": "Agregar al carrito",
  "Dismiss notification": "Descartar notificación",
  "ZIP code · required for BYOP check": "Código ZIP · requerido para verificación BYOP",
  "Zip Code is required": "Se requiere el código postal",
  "Zip Code must be 5 digits long": "El código postal debe tener 5 dígitos",
  "Device IMEI": "IMEI del Equipo",
  "Scan, type, or pick from stock · dial *#06#": "Escanee, escriba o elija del inventario · marque *#06#",
  "Search by IMEI, SKU, or device name": "Buscar por IMEI, SKU o nombre del equipo",
  "15–18 digits": "15–18 dígitos",
  "Matches show SKU + serial number.": "Los resultados muestran SKU + número de serie.",
  "We'll check if the device is branded or needs BYOP registration.": "Verificaremos si el dispositivo es de marca o necesita registro BYOP.",
  "First Name is Required": "El nombre es obligatorio",
  "Last Name is Required": "El apellido es obligatorio",
  "Address is Required": "Se requiere la dirección",
  "Field required": "Campo requerido",
  "Phone Number or ESN": "Número de Teléfono o ESN",
  "Confirm phone number or ESN": "Confirme el número de teléfono o ESN",
  "Phone Number or ESN is required": "Se requiere el número de teléfono o ESN",
  "Enter a valid 10-digit phone number or a 15–18 digit ESN": "Ingrese un número de teléfono válido de 10 dígitos o un ESN de 15 a 18 dígitos",
  "I confirm the customer agrees to the Terms & Conditions.": "Confirmo que el cliente acepta los Términos y Condiciones.", // same Spanish as Cricket
  "Device IMEI / ESN": "IMEI / ESN del dispositivo",
  "Upgrade Device": "Actualizar dispositivo",
  "Remove": "Eliminar",
  "Looks like you're bringing your own device! Cool, let's get it registered.": "¡Parece que traes tu propio dispositivo! Genial, vamos a registrarlo.",
  "We are registering your device. Please wait...": "Estamos registrando su dispositivo. Por favor espere...",
  "BYOP: We need a bit more info to verify your device.": "BYOP: Necesitamos un poco más de información para verificar su dispositivo.",
  "This device is compatible on more than one network. Please choose which network to activate on.": "Este dispositivo es compatible con más de una red. Por favor elija en qué red activar.",
  "eSIM is not available on the T-Mobile network. Please try a different device.": "eSIM no está disponible en la red T-Mobile. Por favor intente con un dispositivo diferente.",
  "This device is not a hotspot device. Please go back and choose New Line Activation, or enter a hotspot-eligible IMEI.": "Este dispositivo no es un dispositivo hotspot. Regrese y seleccione Activación de Nueva Línea, o ingrese un IMEI elegible para hotspot.",
  "This is a hotspot device. Please go back and choose Hotspot Activation to continue.": "Este es un dispositivo hotspot. Regrese y seleccione Activación de Hotspot para continuar.",
  "This device is registered to another carrier and cannot be used for Simple Mobile.": "Este dispositivo está registrado con otro operador y no puede ser utilizado para Simple Mobile.",
  "Hotspot device": "Dispositivo Hotspot",
  "Select network": "Seleccionar red",
  "Select network…": "Seleccione la red…",
  "Network": "Red",
  "SIM type": "Tipo de SIM",
  "SIM Type": "Tipo de SIM",
  "Physical SIM": "SIM física",
  "Physical only · T-Mobile": "Solo física · T-Mobile",
  "eSIM only": "Solo eSIM",
  "Physical": "Físico",
  "Customer": "Cliente",
  "Email Address": "Correo electrónico",
  "First Name": "Nombre",
  "Last Name": "Apellido",
  "Street": "Dirección",
  "City": "Ciudad",
  "State": "Estado",
  "Zip Code": "Código Postal",
  "Select…": "Seleccione…",
  "Cost": "Costo",
  "Email is invalid": "Correo electrónico es inválido",
  "Confirm Email is required": "Se requiere confirmar el correo electrónico",
  "Pin Confirm is required": "Se requiere confirmar el PIN",
  "Pin and Pin Confirm must be the same": "El PIN y la confirmación del PIN deben ser iguales",
  "Wireless Number is required": "Se requiere el número inalámbrico",
  "Wireless Number must be valid": "El número inalámbrico debe ser válido",
  "Carrier is Required": "El operador es obligatorio",
  "The Account Number is required": "Número de cuenta requerido",
  "Number Transfer PIN Required": "PIN de Transferencia de Número Requerido",
  "First Name is required": "El nombre es obligatorio",
  "Last Name is required": "El apellido es obligatorio",
  "Address is required": "Se requiere la dirección",
  "City is required": "Se requiere la Ciudad",
  "State is required": "Se requiere el Estado",
  "SIM is required": "Se requiere la SIM",
  "SIM must be at least 12 digits": "La SIM debe tener al menos 12 dígitos",
  "SIM must be greater than 19 digits": "La SIM debe tener entre 19 y 20 dígitos",
  "Loading...": "Buscando información...",
  "Number Source": "Origen del número",
  "New line or porting an existing number.": "Línea nueva o portar un número existente.",
  "New Number": "Número Nuevo",
  "New number": "Número Nuevo",
  "Port-In Number": "Portar Número",
  "Device Setup": "Información del Dispositivo",
  "Zip": "Código Postal",
  "This device is only eligible for a physical SIM.": "Este dispositivo solo es elegible para una SIM física.",
  "Use a physical SIM card or activate an eSIM.": "Usa una tarjeta SIM física o activa una eSIM.",
  "Phone Number": "Número de Teléfono",
  "Account Credentials": "Credenciales de Cuenta",
  "Required by the losing carrier to release the number.": "Requerido por el operador anterior para liberar el número.",
  "Account Number": "Número de Cuenta",
  "Number Transfer PIN": "PIN de Transferencia de Número",
  "Account Holder": "Titular de la cuenta",
  "Line total": "Total de línea",
  "Add another line?": "¿Agregar otra línea?",
  "Continue to add another line to this order, or check out with the lines you’ve already added.": "Continúe para agregar otra línea a este pedido, o pague con las líneas que ya agregó.",
  "Continue adding line": "Continuar agregando línea",
  "Checkout": "Finalizar compra",
  "Account Lookup": "Buscar Cuenta",
  "Add Line": "Agregar Línea",
  "Quick Pay": "Pago Rápido",
  "Change Plan": "Cambiar Plan",
  "SIM Swap": "Cambio de SIM",
  "Number Change": "Cambio de Número",
  "Device Upgrade": "Actualización de dispositivo",
  "LOOKUP": "BÚSQUEDA",
  "VERIFY": "VERIFICAR",
  "ADD LINE": "AGREGAR LÍNEA",
  "CHANGE": "CAMBIAR",
  "CONFIRM": "CONFIRMAR",
  "NEW SIM": "SIM NUEVA",
  "Account not Found": "Cuenta no encontrada",
  "Looking up customer...Please wait": "Buscando al cliente... Por favor espere",
  "Enter Wireless Number": "Ingrese el número del móvil",
  "Delete": "Borrar",
  "Matched line": "Línea encontrada",
  "Number": "Número",
  "Status": "Estado",
  "Active": "Activa",
  "Line locked": "Línea Bloqueada",
  "Amount Due": "Monto Adeudado",
  "Not available": "No disponible",
  "Begin verification": "Iniciar verificación",
  "VERIFY PIN": "VERIFICAR PIN",
  "To view or change your account, please enter PIN.": "Para ver o cambiar su cuenta, por favor introduzca el PIN.",
  "Sorry You can no longer Proceed.": "Lo sentimos, ya no puede continuar.",
  "Please contact Customer Service to Access Your Account.": "Por favor, contacte con el Servicio de Atención al Cliente para acceder a su cuenta.",
  "Please complete or clear the pending transaction in your cart before starting a new one.": "Complete o borre la transacción pendiente en su carrito antes de iniciar una nueva.",
  "Plan No Longer Available": "Plan Ya No Disponible",
  "This customer's current plan is outdated and cannot be renewed. Please use \"Change Plan\" to select a current plan before processing payment.": "El plan actual de este cliente está desactualizado y no puede ser renovado. Por favor use \"Cambiar Plan\" para seleccionar un plan actual antes de procesar el pago.",
  "Account Information": "Información de la Cuenta",
  "Account ID": "ID de cuenta",
  "Account Status": "Estado de la cuenta",
  "Total Active Lines": "Total de líneas activas",
  "Discontinued": "Descontinuado",
  "Refill": "Recargar",
  "Make Payment": "Realizar Pago",
  "ZIP Code": "Código Postal",
  "Select a Plan": "Selecciona este Plan",
  "Carrier": "Operador",
  "Select new plan": "Seleccionar nuevo plan",
  "Please select a plan": "Por favor seleccione un plan",
  "Change plan confirmation": "Confirmación de cambio de plan",
  "Confirm the switch before adding it to the cart": "Confirme el cambio antes de agregarlo al carrito",
  "New plan": "Nuevo Plan",
  "No plan change": "SIN CAMBIO DE PLAN",
  "Selected Plan": "Plan Seleccionado",
  "Next Billing Cycle": "Próxima Facturación",
  "Immediately": "Inmediatamente",
  "Review": "Revisar",
  "Current SIM": "SIM actual",
  "New SIM": "SIM nueva",
  "Done": "Listo",
  "Confirm": "Confirmar",
  "New SIM Number": "Nuevo Número de SIM",
  "Phone number changed successfully!": "¡Número de teléfono cambiado exitosamente!",
  "Device is not eligible for upgrade. Device must not have an existing account.": "El dispositivo no es elegible para la actualización. El dispositivo no debe tener una cuenta existente.",
  "Device is not eligible for upgrade.": "El dispositivo no es elegible para la actualización.",
  "Ineligible": "No elegible",
  "15–18 digits.": "15–18 dígitos.",
  "An unknown error occurred": "Ocurrió un error desconocido",
  "Amount due": "Monto Adeudado",
  "PAY": "PAGAR",
  "Amount to pay": "Monto a pagar",
  "Due today": "A pagar hoy",
  "Enter phone number": "Ingrese el número de teléfono",
  "Confirm phone number": "Confirme el número de teléfono",
  "Numbers don't match": "Los números no coinciden",
  "Matched account": "Cuenta encontrada",
  "Continue to payment": "Continuar al pago",
};

Object.assign(window, { SM_SVC_TEST, SM_ACT_TEST, smApplyTest, smTestReset, SM_ES, smT, smL, smLbl, SM_TW_DEFAULTS, smReadTw, smWriteTw, useSmTw, SM_PLANS, SM_SVC_PLANS, SM_PORT_CARRIERS, SM_EMPTY_PORT, SM_INACTIVE, SM_LOCK_TIP,
  smDetectBy, smLookupIssue, smFmtEntry, SmKeypad, SM_STATES, smNetName, smMoney, smFmtPhone, smDashPhone, smDigits, smLinePhone, smAccount, SmMsg, SmToast, useSmToasts, SmCpniForm, SmStatus, SmLineChip, SmSimPill, SmReadField, smToCardPlan, SmPinInput, smPinIssue, SmZipField, SmAddressInput, SmInfoCard,
  SmPlanCard, SmPlanGrid, SmPlanDrawer, SmPriceBox, SmSwitch, SmTwPanel, SmTwSeg, SmTwHead });
