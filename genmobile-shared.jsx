// GenMobile — shared pieces for every GenMobile flow: demo-response store
// (Tweaks edit GEN_RES fields), product adapters, session, formatters and the
// small hoisted components the flows reuse. Loaded before genmobile-*.jsx.

window.GEN_RES = window.GEN_RES || {};
const GEN_BYOD_URL = 'https://genmobile-website.telgoo5.com/BYOD.php';
const GEN_TERMS_URL = 'https://www.genmobile.com/pages/terms';
const GEN_INACTIVE_PLAN_CODES = ['63', '64', '119', '144'];
const GEN_PAY_AHEAD_MONTHS = [1, 3, 6, 12];
const GEN_NETWORK_MAP = { TMO_MVNO: { value: 'DISHTMB', label: 'ROSE' }, ATT_MVNO: { value: 'DISHATT', label: 'SKY' }, DISH_5G: { value: 'DISHMNO', label: 'ORANGE' } };
const GEN_PLAN_DISCLAIMER = {
  en: "International calling and texting do not include off network/special locations. Unlimited 100+ destinations is for unlimited calls to the first 20 unique int'l numbers called in a month. Gen Mobile plan refills are applied at the end of your plan expiration date. If your plan has already expired, the plan refill will start immediately. To have your plan refill start before the end of your plan expiration date, call 611.",
  es: 'Las llamadas y mensajes de texto internacionales no incluyen redes fuera de cobertura o ubicaciones especiales. Las llamadas ilimitadas a más de 100 destinos permiten llamadas ilimitadas a los primeros 20 números internacionales únicos marcados en un mes. Las recargas del plan de Gen Mobile se aplican al final de la fecha de vencimiento de tu plan. Si tu plan ya ha expirado, la recarga comenzará inmediatamente. Para que tu recarga comience antes de la fecha de vencimiento de tu plan, llama al 611.',
};
const GEN_ALL_SALES_FINAL = {
  head: { en: 'MUST BE READ ALOUD TO THE CUSTOMER!', es: '¡DEBE LEERSE EN VOZ ALTA AL CLIENTE!' },
  body: { en: 'All sales are final. No cancellations or refunds will be accepted once the payment is processed.', es: 'Todas las ventas son finales. No se aceptarán cancelaciones ni reembolsos después del procesamiento del pago.' },
  label: { en: 'I have read the following information to the customer. The customer agrees.', es: 'He leído la siguiente información al cliente. El cliente acepta.' },
};

// ── Demo-response store ─────────────────────────────────────────────────
const GEN_RES_KEY = 'gen-res';
function genReadRes() {
  try { return { ...GEN_RES, ...JSON.parse(localStorage.getItem(GEN_RES_KEY) || '{}') }; } catch (e) { return GEN_RES; }
}
// Reset: drop every demo override (GenMobile responses, Ultra checkout demo, Charter demo) + verified sessions, then reload with defaults.
function genResetTweaks() {
  [GEN_RES_KEY, 'ultra-demo', 'charter-demo'].forEach(k => localStorage.removeItem(k));
  Object.keys(sessionStorage).filter(k => k.startsWith('cpniSession_genmobile_')).forEach(k => sessionStorage.removeItem(k));
  location.reload();
}
function useGenRes() {
  const [res, setState] = React.useState(genReadRes);
  const setRes = (k, v) => setState(r => {
    const n = { ...r, [k]: v };
    const over = JSON.parse(localStorage.getItem(GEN_RES_KEY) || '{}');
    over[k] = v;
    localStorage.setItem(GEN_RES_KEY, JSON.stringify(over));
    return n;
  });
  return [res, setRes];
}

// ── Adapters (API product → PlanCardDetailed props) ─────────────────────
// Missing / empty API values → "—" (dates fall back to N/A in genFmtDate).
const genDash = (v) => (v === undefined || v === null || String(v).trim() === '' ? '—' : v);
const genSimText = (v) => (genDash(v) === '—' ? '—' : formatSim(String(v)));
// No accountPassword on file → every PIN is rejected.
// Account PIN is 4 digits (existing accounts) or 6 digits (created by GenMobile Activation).
const genPinLenOk = (pin) => pin.length === 4 || pin.length === 6;
const genPinOk = (cd, pin) => { const pw = cd && cd.secretInformation && cd.secretInformation.accountPassword; return !!pw && pin === String(pw); };
function genPlanCard(p) {
  return { id: p.productCode, code: String(p.carrierProductCode), name: genDash(p.name), price: Number(p.amount) || 0, min: p.min, max: p.max,
    data: genDash(p.data), talk: genDash(p.talk), text: genDash(p.text), perks: (p.abbreviatedDescription || []).filter(Boolean), fullDescription: (p.fullDescription || []).filter(Boolean),
    // Same card as AT&T ("/mo"); perLabel set so long API names wrap instead of truncating.
    perLabel: '/mo', meta: genDash(p.data) };
}
function genCatalog(products) {
  const list = products || [];
  const plans = list.filter(p => !p.isAddon).map(genPlanCard);
  const addons = list.filter(p => p.isAddon).map(genPlanCard);
  return { plans, addons, hasAddons: addons.length > 0 };
}
// specsMin: GenMobile drawer shows only Rate, Plan Code, Data, Talk, Text + plan information.
const genDetailsPlan = (p, lang) => p && { ...p, specsMin: true, code: p.id, perks: p.fullDescription.length ? p.fullDescription : [lang === 'es' ? 'No hay información del plan disponible.' : 'No plan information available.'] };
// Service request (Quick Pay / Change Plan / Add-on) — fields the legacy checkout sends.
const genServiceRequest = (cd, phone, product, months, overrideExistingPlan, amount) => ({
  customerId: (cd && cd.customerID) || '', phoneNumber: phone, enrollmentId: (cd && cd.enrollmentId) || '', carrier: (cd && cd.carrier) || '',
  rtrProductCode: product.id, carrierProductCode: product.code, currentPlanCode: cd && cd.carrierProductCode != null ? String(cd.carrierProductCode) : '',
  additionalMonths: months - 1, overrideExistingPlan, amount,
});
const GEN_SALE = { activation: ['GenMobile', '/payment/activation'], servicePayment: ['GenMobile Top Up', '/payment/rtr'], changePlan: ['GenMobile Top Up', '/payment/rtr'], addon: ['GenMobile Addon', '/payment/rtr'] };
const genMeta = (type, request) => ({ type, saleType: GEN_SALE[type][0], endpoint: GEN_SALE[type][1], request });
// Legacy ProductDetails.vue: network tag after the price on existing-customer cards.
const genNetTag = (cd) => ({ TELGOOATT: 'BLU', TMB: 'PINK' })[String((cd && cd.carrier) || '').toUpperCase()] || '';
const genWithNet = (plans, cd) => { const t = genNetTag(cd); return t ? plans.map(p => ({ ...p, perLabel: '/mo · ' + t })) : plans; };
const genCurrentPlan = (plans, cd) => (cd ? plans.find(p => p.code === String(cd.carrierProductCode)) || null : null);
function genPayAhead(plan, months, discounts) {
  if (!plan) return { price: 0, name: '' };
  const set = (discounts || []).find(d => d.additionalMonths === months - 1);
  const opt = set && set.options.find(o => String(o.planCode) === plan.code);
  const full = plan.price * months;
  const price = opt ? opt.discount : full;
  return { price, full, save: Math.max(0, +(full - price).toFixed(2)), name: plan.name + (months > 1 ? ` (${months} Months)` : '') };
}
const genNetworks = (codes) => (codes || []).map(c => GEN_NETWORK_MAP[c]).filter(Boolean);
const genNetworkLabel = (value) => (Object.values(GEN_NETWORK_MAP).find(n => n.value === value) || {}).label || value;
function genPortStatus(res) {
  const s = (res.portStatus && res.portStatus.responseDescription) || '';
  return s.slice(s.lastIndexOf('-') + 1).trim();
}
// API formats "YYYY-MM-DD HH:mm:ss" and "YYYY-MM-DD" → MM/DD/YYYY; N/A when empty or invalid.
function genFmtDate(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: \d{2}:\d{2}:\d{2})?$/.exec(String(v || '').trim());
  if (!m) return 'N/A';
  const [, y, mo, da] = m;
  const d = new Date(+y, +mo - 1, +da);
  return d.getFullYear() === +y && d.getMonth() === +mo - 1 && d.getDate() === +da ? `${mo}/${da}/${y}` : 'N/A';
}
const genName = (cd) => genDash(`${(cd && cd.firstName) || ''} ${(cd && cd.lastName) || ''}`.trim());
// Lookup outcome from the customer/details response (0000 = demo not-found).
function genLookup(res, phone) {
  if (phone.endsWith('0000') || res.customerDetailsError) return { error: (res.customerDetailsError && res.customerDetailsError.detail) || '' };
  return { customer: { ...res.customerDetails, phoneNumber: phone } };
}
function genPinIssues(pin) {
  const d = pin.replace(/\D/g, '');
  const six = d.length === 6;
  const same = six && /^(\d)\1{5}$/.test(d);
  let seq = false;
  if (six) {
    const n = d.split('').map(Number);
    seq = n.every((v, i) => i === 0 || v === (n[i - 1] + 1) % 10) || n.every((v, i) => i === 0 || v === (n[i - 1] + 9) % 10);
  }
  return { six, same, seq, ok: six && !same && !seq };
}

// ── Verified session (per phone, 15 min) ──────────────
const GEN_SESSION_MS = 15 * 60 * 1000;
const genSession = {
  key: (phone) => 'cpniSession_genmobile_' + phone,
  valid: (phone) => { try { const raw = sessionStorage.getItem(genSession.key(phone)); return !!raw && Date.now() - JSON.parse(raw).ts < GEN_SESSION_MS; } catch (e) { return false; } },
  start: (phone) => { try { sessionStorage.setItem(genSession.key(phone), JSON.stringify({ ts: Date.now() })); } catch (e) {} },
  clear: (phone) => { try { sessionStorage.removeItem(genSession.key(phone)); } catch (e) {} },
};

// ── Hooks ───────────────────────────────────────────────────────────────
function useGenToast() {
  const [toast, setToast] = React.useState(null);
  React.useEffect(() => { if (!toast) return; const t0 = setTimeout(() => setToast(null), 3800); return () => clearTimeout(t0); }, [toast]);
  const ok = (summary, detail) => setToast({ severity: 'success', summary, detail });
  const bad = (summary, detail) => setToast({ severity: 'danger', summary, detail });
  return { toast, setToast, ok, bad };
}
function useGenBusy() {
  const [busy, setBusy] = React.useState(null);
  const wait = (msg, ms, fn) => { setBusy(msg); setTimeout(() => { setBusy(null); fn(); }, ms); };
  return { busy, setBusy, wait };
}

// ── Hoisted components ──────────────────────────────────────────────────
const genLbl = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3';
const genSelCls = 'w-full h-[46px] pl-3 pr-10 rounded-lg border border-border-soft bg-surface text-[13px] text-text-1 appearance-none cursor-pointer focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all';
function GenErr({ children }) { return <div className="text-[11.5px] font-semibold text-qp-red mt-1.5">{children}</div>; }
function GenChev() {
  return <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function GenSelect({ value, onChange, onBlur, placeholder, options }) {
  return (
    <div className="relative">
      <select value={value} onChange={onChange} onBlur={onBlur} className={genSelCls}>
        <option value="" disabled>{placeholder}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <GenChev />
    </div>
  );
}
function GenRule({ ok, children }) {
  return (
    <li className={'flex items-center gap-2 text-[12px] ' + (ok ? 'text-qp-sage' : 'text-text-2')}>
      <span className={'w-4 h-4 rounded-full grid place-items-center flex-shrink-0 ' + (ok ? 'bg-qp-sage text-white' : 'border border-border-strong')}>{ok && <span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span>}</span>{children}
    </li>
  );
}
function GenKeypad({ onPress, deleteLabel }) {
  return (
    <div className="grid grid-cols-3 gap-2 w-[260px]">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => {
        if (k === '') return <div key={i} />;
        if (k === 'del') return <button key={i} type="button" onClick={() => onPress('del')} aria-label={deleteLabel} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center hover:bg-qp-red/10 hover:border-qp-red/40 hover:text-qp-red active:translate-y-px transition-all"><span className="w-5 h-5 inline-flex">{Icon.delete}</span></button>;
        return <button key={i} type="button" onClick={() => onPress(k)} className="h-[60px] rounded-xl bg-surface-2 border border-border-soft text-text-1 text-xl font-semibold tracking-tight-2 hover:bg-surface hover:border-border-strong active:translate-y-px transition-all">{k}</button>;
      })}
    </div>
  );
}
// Loading overlay = design-system VLoader (VDialog + VCard + VProgressSpinner).
function GenBusy({ msg }) {
  if (!msg) return null;
  const { VLoader } = window.QpayDesignSystem_d083ea || {};
  return VLoader ? <VLoader visible message={msg} /> : null;
}
function GenToast({ toast, onClose, closeLabel }) {
  if (!toast) return null;
  return (
    <div role="alert" className={'absolute top-5 right-5 z-[70] anim-toast qp-toast qp-toast--' + toast.severity}>
      <div className="qp-toast__content">
        <span className={'qp-toast__icon qp-toast__icon--' + toast.severity}><span className="w-3.5 h-3.5 inline-flex">{toast.severity === 'danger' ? Icon.warning : Icon.check}</span></span>
        <div className="qp-toast__body">
          {toast.summary && <span className="qp-toast__summary">{toast.summary}</span>}
          {toast.detail && <div className="qp-toast__detail">{toast.detail}</div>}
        </div>
        <button type="button" className="qp-toast__close" onClick={onClose} aria-label={closeLabel}><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>
      </div>
    </div>
  );
}
function GenAlert({ tone = 'red', title, body }) {
  const red = tone === 'red';
  return (
    <div className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={red ? { background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' } : { background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
      <span className={'w-5 h-5 inline-flex flex-shrink-0 mt-px ' + (red ? 'text-qp-red' : 'text-qp-orange')}>{Icon.warning}</span>
      <div>{title && <div className="text-[13px] font-bold text-text-1">{title}</div>}{body && <p className={'text-[12px] m-0 ' + (title ? 'text-text-2 mt-0.5' : 'text-text-1')}>{body}</p>}</div>
    </div>
  );
}
function GenSessionNote({ lang, text }) {
  return (
    <div className="flex items-center gap-2 mb-4 text-qp-sage text-[12px] font-semibold anim-in">
      <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>{text || (lang === 'es' ? 'Verificado en los últimos 15 minutos — no se requiere PIN.' : 'Verified in the last 15 minutes — PIN not required.')}
    </div>
  );
}
function GenNotOffered({ lang, action, className = '' }) {
  return (
    <div className={'flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-[12.5px] font-semibold text-text-1 ' + className} style={{ background: 'rgba(228,85,38,0.07)', borderColor: 'rgba(228,85,38,0.30)' }}>
      <span className="w-4 h-4 inline-flex text-qp-orange flex-shrink-0">{Icon.warning}</span>
      <span className="flex-1 min-w-0">{lang === 'es' ? 'El plan del cliente ya no está disponible.' : 'The customer plan is no longer offered.'}</span>
      {action}
    </div>
  );
}
// Empty state — same card as Cricket's "No plan changes available".
function GenEmpty({ icon, title, body }) {
  return (
    <div className="rounded-xl border border-border-soft bg-surface-2 p-8 flex flex-col items-center text-center">
      <span className="w-12 h-12 rounded-2xl grid place-items-center text-text-3 bg-surface border border-border-soft mb-3"><span className="w-6 h-6 inline-flex">{icon || Icon.plan}</span></span>
      <div className="text-[14px] font-bold text-text-1">{title}</div>
      {body && <p className="text-[12.5px] text-text-2 m-0 mt-1 max-w-[380px]" style={{ textWrap: 'pretty' }}>{body}</p>}
    </div>
  );
}
// Masked PIN boxes (design-system VInputOtp), Cricket style — 6 boxes so 4- and 6-digit PINs both fit.
function GenPinBoxes({ resetKey, invalid, onChange, onEnter }) {
  const cells = (root) => Array.from(root.querySelectorAll('.qp-otp input'));
  const setCell = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const nextSlot = (list) => { const i = list.findIndex(c => !c.value); return i < 0 ? list.length - 1 : i; };
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && onEnter) { onEnter(); return; }
    const list = cells(e.currentTarget), i = list.indexOf(e.target);
    if (i < 0) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (list[i].value) setCell(list[i], '');
      else if (i > 0) { setCell(list[i - 1], ''); list[i - 1].focus(); }
    } else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); list[i - 1].focus(); }
    else if (e.key === 'ArrowRight' && i < nextSlot(list)) { e.preventDefault(); list[i + 1].focus(); }
  };
  // Clicking any box puts the cursor on the next box to fill.
  const onMouseDown = (e) => {
    const list = cells(e.currentTarget);
    if (list.indexOf(e.target) < 0) return;
    e.preventDefault(); list[nextSlot(list)].focus();
  };
  return (
    <div onChange={(e) => onChange(cells(e.currentTarget).map(i => i.value).join(''))} onKeyDown={onKeyDown} onMouseDown={onMouseDown}>
      {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { key: resetKey, length: 6, integerOnly: true, mask: true, size: 'large', invalid, autoFocus: true })}
    </div>
  );
}
function GenSendLink({ lang, onSend }) {
  const es = lang === 'es';
  return (
    <div className="mt-4 pt-3.5 border-t border-border-soft flex items-center gap-3 flex-wrap text-[12.5px] text-text-2">
      <span>{es ? '¿Olvidó su contraseña?' : 'Forgot your password?'} <span className="text-text-3">|</span> {es ? 'Reenviar enlace de contraseña para restablecer.' : 'Resend password reset link.'}</span>
      <div className="flex-1" />
      <button type="button" onClick={onSend} className="h-9 px-3 rounded-lg text-[13px] font-semibold text-qp-red hover:bg-qp-red/5">{es ? 'Enviar Enlace' : 'Send Link'}</button>
    </div>
  );
}
function GenReadOnly({ label, value, mono }) {
  return <div><FieldLabel>{label}</FieldLabel><div className={'h-[46px] px-3.5 rounded-lg border border-border-soft bg-surface-2 flex items-center text-[13px] font-semibold text-text-2 ' + (mono ? 'font-mono tabular-nums' : '')}>{value}</div></div>;
}
// Pay ahead (legacy months 1/3/6/12) as the design-system Seg; "Amount to pay" shown separately below.
function GenPayAheadGrid({ lang, months, onChange, plan, discounts, className = 'mt-6' }) {
  const L = (en, s) => (lang === 'es' ? s : en);
  const mLbl = n => (n === 1 ? L('1 month', '1 mes') : `${n} ${L('months', 'meses')}`);
  const pa = genPayAhead(plan, months, discounts);
  return (
    <div className={className + ' flex flex-col gap-5'}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <div className={genLbl}>{L('Pay ahead instead?', '¿Pagar por adelantado?')}</div>
          <div className="text-[12px] text-text-2 mt-1">{L('Choose how many months:', 'Elige cuántos meses:')}</div>
        </div>
        <Seg value={months} onChange={onChange} options={GEN_PAY_AHEAD_MONTHS.map(n => ({ value: n, label: mLbl(n) }))} />
      </div>
      {plan && <div>
        <div className={genLbl + ' mb-2.5'}>{L('Amount to pay', 'Monto a pagar')}</div>
        <div className="grid grid-cols-4 gap-3 max-[720px]:grid-cols-2">
          <div className="p-4 rounded-xl border bg-highlight border-qp-red shadow-qp-md text-left">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{mLbl(months)}</div>
            <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{'$' + pa.price.toFixed(2)}</div>
            {pa.save > 0 && <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono tabular-nums">
              <span className="text-text-3 line-through">{'$' + pa.full.toFixed(2)}</span>
              <span className="font-bold text-qp-sage">{L('Save', 'Ahorra') + ' $' + pa.save.toFixed(2)}</span>
            </div>}
          </div>
        </div>
      </div>}
    </div>
  );
}
function GenAllSalesFinal({ lang, acked, onAck, className = 'mt-5' }) {
  const k = lang === 'es' ? 'es' : 'en';
  return <Disclosure className={className} headLabel={GEN_ALL_SALES_FINAL.head[k]} body={GEN_ALL_SALES_FINAL.body[k]} acked={acked} onAck={onAck} label={GEN_ALL_SALES_FINAL.label[k]} />;
}

// ── Promo banner (legacy SpifdSmallBanner) ──────────────────────────────
// Demo of GET connect.api/banner/get-small-banners/{serviceMethodId}/{brandId}; dates relative to today.
const genIsoDay = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function genDemoBanners(set) {
  const b = (id, title, priority, created, start, end) => ({ MessageID: id, Title: title, priority, createDate: genIsoDay(created) + ' 09:00:00', startDate: genIsoDay(start) + ' 00:00:00', endDate: genIsoDay(end) + ' 23:59:59', bannerImage: { imageName: `promo-${id}.png` } });
  if (set === 'two') return [b(102, 'Spring Promo', 2, -3, -10, 20), b(101, 'Bonus Data Offer', 1, -8, -5, 30)];
  if (set === 'oneExpired') return [b(101, 'Bonus Data Offer', 1, -8, -5, 30), b(103, 'Holiday Promo', 1, -60, -60, -2)];
  return [];
}
const GEN_BANNER_GATEWAY = 'https://gateway.qpay.example';
// Neutral placeholder artwork (no brand art) — stands in for <gateway>/resources/banner/{imageName}.
const genBannerSrc = (b) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 200"><rect width="1200" height="200" fill="#EFEBE4"/><text x="600" y="96" text-anchor="middle" font-family="monospace" font-size="26" fill="#8A857A">${b.Title}</text><text x="600" y="132" text-anchor="middle" font-family="monospace" font-size="16" fill="#A8A399">${GEN_BANNER_GATEWAY}/resources/banner/${b.bannerImage.imageName}</text></svg>`);
function genActiveBanners(res) {
  try {
    if (!res.bannerFlag) return [];
    const today = genIsoDay(0);
    return genDemoBanners(res.bannerSet || 'two')
      .filter(b => b.startDate.slice(0, 10) <= today && today <= b.endDate.slice(0, 10))
      .sort((a, b) => (a.priority - b.priority) || (b.createDate < a.createDate ? -1 : b.createDate > a.createDate ? 1 : 0));
  } catch (e) { console.error('GenMobile banners', e); return []; }
}
function GenPromoBanner({ res, lang }) {
  const list = genActiveBanners(res);
  const [i, setI] = React.useState(0);
  const n = list.length;
  React.useEffect(() => { if (n < 2) return; const t0 = setInterval(() => setI(v => (v + 1) % n), 6000); return () => clearInterval(t0); }, [n]);
  if (!n) return null;
  const b = list[i % n];
  const { VButton } = window.QpayDesignSystem_d083ea;
  const L = (en, es) => (lang === 'es' ? es : en);
  const arrow = (dir) => (
    <span title={dir < 0 ? L('Previous', 'Anterior') : L('Next', 'Siguiente')} onClick={() => setI(v => (v + dir + n) % n)} className="absolute top-1/2 -translate-y-1/2 " style={{ [dir < 0 ? 'left' : 'right']: 8 }}>
      <VButton severity="secondary" rounded icon={<span className={'w-4 h-4 inline-flex ' + (dir < 0 ? 'rotate-90' : '-rotate-90')}>{Icon.chevronDown}</span>} />
    </span>
  );
  return (
    <div className="mt-4 relative rounded-2xl overflow-hidden border border-border-soft bg-surface shadow-qp-sm anim-in">
      <img key={b.MessageID} src={genBannerSrc(b)} alt={b.Title} className="block w-full h-auto anim-in" />
      {n > 1 && <>{arrow(-1)}{arrow(1)}</>}
    </div>
  );
}
function GenBannerTweaks({ lang, res, setRes }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  return (
    <>
      <GenTwToggle title={L('Promo banner flag', 'Indicador de banner promocional')} hint={L('Shows only when the flag is on and a banner is active today.', 'Se muestra solo si el indicador está activo y hay un banner vigente hoy.')} on={!!res.bannerFlag} onClick={() => setRes('bannerFlag', !res.bannerFlag)} />
      <GenTwRow title={L('Banners returned', 'Banners devueltos')}>
        <Seg fullWidth value={res.bannerSet || 'two'} onChange={v => setRes('bannerSet', v)}
          options={[{ value: 'two', label: L('Two active', 'Dos activos') }, { value: 'oneExpired', label: L('One active + one expired', 'Uno activo + uno vencido') }, { value: 'none', label: L('None', 'Ninguno') }]} />
      </GenTwRow>
    </>
  );
}

// ── Tweaks shell (floating button + panel) ──────────────────────────────
function GenTwRow({ title, hint, children }) {
  return (
    <div className="border-t border-border-soft first-of-type:border-t-0 mt-2 pt-2.5">
      <div className="text-[13px] font-semibold text-text-1">{title}</div>
      {hint && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{hint}</div>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
function GenTwToggle({ title, hint, on, onClick }) {
  return (
    <div className="flex items-start justify-between gap-3 border-t border-border-soft mt-2 pt-2.5">
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-text-1">{title}</div>
        {hint && <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{hint}</div>}
      </div>
      <button type="button" onClick={onClick} aria-pressed={on} className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 ' + (on ? 'bg-qp-red' : 'bg-border-strong')}>
        <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
      </button>
    </div>
  );
}
function GenTwSelect({ value, onChange, options }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-border-soft bg-surface text-[12.5px] text-text-1">
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
// Demo controls — a section of the Tweaks panel (editor's Tweaks toggle).
function GenTwPanel({ title, closeLabel, resetLabel = 'Reset tweaks', children }) {
  return <TwSection title={title} onReset={genResetTweaks} resetLabel={resetLabel}>{children}</TwSection>;
}

// Generic pickers (Refill / Activation carrier tiles) read PLANS[carrier]; derive it from the response.
// (reference sets PLANS.genmobile here — skipped so this design's own GenMobile plans stay untouched)

Object.assign(window, { genNetTag, genWithNet, GenPromoBanner, GenBannerTweaks, genPinLenOk, GenEmpty, GenPinBoxes, genServiceRequest, genMeta,
  GEN_BYOD_URL, GEN_TERMS_URL, GEN_INACTIVE_PLAN_CODES, GEN_NETWORK_MAP, GEN_PLAN_DISCLAIMER,
  genReadRes, useGenRes, genPlanCard, genCatalog, genDetailsPlan, genCurrentPlan, genPayAhead, genNetworks, genNetworkLabel,
  genPortStatus, genFmtDate, genName, genLookup, genPinIssues, genSession, useGenToast, useGenBusy, genLbl,
  GenErr, GenChev, GenSelect, GenRule, GenKeypad, GenBusy, GenToast, GenAlert, GenSessionNote, GenNotOffered, GenSendLink,
  genDash, genSimText, genPinOk, GenReadOnly, GenPayAheadGrid, GenAllSalesFinal, GenTwRow, GenTwToggle, GenTwSelect, GenTwPanel,
});
