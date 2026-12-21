// Verizon New Activation — retrievePricePlans (plan / AutoPay / contract) + submitOrder.
// Steps: DEVICE · CUSTOMER · NUMBER · PLAN · REVIEW. Uses the shared AT&T / Cricket parts.

const VZ_ACTIVATION_PLANS = [
  { planId: '28267', accessFee: 10.00, pricePlanCategory: 'N', coverageArea: 'National', planType: 'IN', autoPayDiscount: 5.00, description: '$10-0MB-2020-VOICE-PLAN', data: '0 MB', talk: 'Unlimited', text: 'Unlimited', contracts: [{ id: 'CNT=0:CNTID=0020', description: '0 Month' }] },
  { planId: '28354', accessFee: 35.00, pricePlanCategory: 'N', coverageArea: 'National', planType: 'IN', autoPayDiscount: 5.00, description: '$35-5GB-2020-DATA-PLAN', data: '5 GB', talk: 'Unlimited', text: 'Unlimited', contracts: [{ id: 'CNT=0:CNTID=0020', description: '0 Month' }] },
  { planId: '28358', accessFee: 75.00, pricePlanCategory: 'N', coverageArea: 'National', planType: 'IN', autoPayDiscount: 10.00, description: '$75-UNL-2020-DATA-PLAN', data: 'Unlimited', talk: 'Unlimited', text: 'Unlimited', popular: true, contracts: [{ id: 'CNT=0:CNTID=0020', description: '0 Month' }] },
  { planId: '28397', accessFee: 60.00, pricePlanCategory: 'N', coverageArea: 'National', planType: 'IN', autoPayDiscount: 5.00, description: '$60-UNL-2022-VOICE-PLAN', data: 'Unlimited', talk: 'Unlimited', text: 'Unlimited', contracts: [{ id: 'CNT=0:CNTID=0020', description: '0 Month' }] },
  { planId: '28401', accessFee: 100.00, pricePlanCategory: 'N', coverageArea: 'National', planType: 'IN', autoPayDiscount: 10.00, description: '$100-UNL-2022-PREMIUM-PLAN', data: 'Unlimited + 50GB hotspot', talk: 'Unlimited', text: 'Unlimited', bestValue: true, contracts: [{ id: 'CNT=0:CNTID=0020', description: '0 Month' }] },
];
const VZ_ADDONS = [
  { id: 'intl', name: 'Global Calling', desc: 'Unlimited calls to 30+ countries', price: 10.00, type: 'International Calling' },
  { id: 'hotspot', name: 'Extra Hotspot 15GB', desc: 'Adds 15GB of mobile hotspot data', price: 10.00, type: 'Hotspot' },
  { id: 'travel', name: 'TravelPass', desc: 'Use your plan in Canada & Mexico', price: 5.00, type: 'International Roaming', country: 'Canada, Mexico' },
  { id: 'protect', name: 'Device Protection', desc: 'Loss, theft & damage coverage', price: 7.00, type: 'Protection' },
  { id: 'mxca', name: 'Mexico & Canada Calling', desc: 'Unlimited calls to Mexico & Canada', price: 5.00, type: 'International Calling' },
  { id: 'latam', name: 'Latin America Calling', desc: 'Unlimited calls to 20 Latin American countries', price: 15.00, type: 'International Calling' },
  { id: 'hotspot5', name: 'Extra Hotspot 5GB', desc: 'Adds 5GB of mobile hotspot data', price: 5.00, type: 'Hotspot' },
  { id: 'hotspot30', name: 'Extra Hotspot 30GB', desc: 'Adds 30GB of mobile hotspot data', price: 20.00, type: 'Hotspot' },
  { id: 'boost5', name: 'Data Boost 5GB', desc: 'Extra 5GB of high-speed data', price: 10.00, type: 'Data' },
  { id: 'boost10', name: 'Data Boost 10GB', desc: 'Extra 10GB of high-speed data', price: 15.00, type: 'Data' },
  { id: 'dayPass', name: 'Data Day Pass', desc: '24 hours of extra high-speed data', price: 2.00, type: 'Data' },
  { id: 'travelGlobal', name: 'TravelPass Global', desc: 'Use your plan in 185+ countries', price: 10.00, type: 'International Roaming', country: '185+ countries' },
  { id: 'cruise', name: 'Cruise Pass', desc: 'Talk, text and data at sea', price: 25.00, type: 'International Roaming' },
  { id: 'screen', name: 'Screen Repair', desc: 'Cracked screen repair coverage', price: 4.00, type: 'Protection' },
  { id: 'cloud', name: 'Cloud 100GB', desc: 'Backup storage for photos and files', price: 3.00, type: 'Entertainment' },
  { id: 'music', name: 'Music Streaming', desc: 'Ad-free music streaming', price: 10.00, type: 'Entertainment' },
];
// Plan card + plan details — shown as the retrievePricePlans answer gives them (like the live QPAY Verizon screen):
// name = description, price = accessFee − autoPayDiscount when AutoPay is on, "No contract" from the 0-Month contract,
// "Save $x/mo with AutoPay" from autoPayDiscount, and specs Data (read from the description) · Type (planType) ·
// Coverage (coverageArea) · Plan category (pricePlanCategory). Same look as the shared PlanCardDetailed / PlanDetailsDrawer.
const vzPlanData = (desc) => { const m = /-(\d+)(MB|GB)-/i.exec(desc || ''); if (/-UNL-/i.test(desc || '')) return 'Unlimited'; if (!m) return '—'; return m[2].toUpperCase() === 'MB' && Number(m[1]) === 0 ? 'No data' : m[1] + m[2].toUpperCase(); };
const vzPlanView = (p, autoPay, L) => {
  const c0 = (p.contracts || [])[0];
  return {
    price: p.accessFee - (autoPay ? p.autoPayDiscount : 0),
    perks: [(!c0 || /^0\s*Month/i.test(c0.description)) ? L('No contract', 'Sin contrato') : c0.description,
      ...(p.autoPayDiscount > 0 ? [L(`Save $${p.autoPayDiscount.toFixed(2)}/mo with AutoPay`, `Ahorre $${p.autoPayDiscount.toFixed(2)}/mes con AutoPay`)] : [])],
    stats: [[L('Data', 'Datos'), vzPlanData(p.description)], [L('Type', 'Tipo'), p.planType], [L('Coverage', 'Cobertura'), p.coverageArea]],
  };
};
const VZFeat = ({ children }) => (
  <div className="flex items-start gap-2">
    <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 mt-px text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}><span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span></span>
    <span className="text-[12px] text-text-2 leading-snug">{children}</span>
  </div>
);
function VZPlanCard({ p, autoPay, lang, selected, onSelect, onDetails }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const v = vzPlanView(p, autoPay, L);
  return (
    <div onClick={onSelect} role="radio" aria-checked={!!selected}
      className={'relative rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col cursor-pointer ' +
        (selected ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
      <div className={'flex flex-col gap-1.5 px-4 py-3 border-b ' + (selected ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
        <span className="text-[13px] font-bold tracking-tight-2 text-text-1 break-words leading-snug">{p.description}</span>
        <span className="flex items-baseline gap-0.5">
          <span className="text-[11px] font-bold text-text-2">$</span>
          <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none">{v.price.toFixed(2)}</span>
          <span className="text-[10px] font-semibold text-text-3 ml-0.5 whitespace-nowrap">/{L('month', 'mes')}</span>
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex flex-col gap-2 mb-3">
          {v.perks.map((x, i) => <VZFeat key={i}>{x}</VZFeat>)}
          <button type="button" onClick={(e) => { e.stopPropagation(); onDetails(); }} className="flex items-center gap-2 text-left group">
            <span className="w-4 h-4 rounded-full grid place-items-center flex-shrink-0 text-qp-sage" style={{ background: 'rgba(22,139,106,0.14)' }}>
              <svg viewBox="0 0 24 24" className="w-2.5 h-2.5" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
            </span>
            <span className="text-[12px] text-text-2 leading-snug group-hover:text-text-1">{L('More…', 'Más…')}</span>
          </button>
        </div>
        <div className="mt-auto pt-3 border-t border-border-soft grid grid-cols-3 gap-2">
          {v.stats.map(([k, val]) => (
            <div key={k} className="min-w-0"><div className="text-[9px] font-bold uppercase tracking-[0.07em] text-text-3">{k}</div><div className="text-[12px] font-semibold text-text-1 truncate">{val}</div></div>
          ))}
        </div>
      </div>
    </div>
  );
}
function VZPlanDrawer({ p, autoPay, lang, isSelected, onClose, onSelect }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!p || !stage) return null;
  const v = vzPlanView(p, autoPay, L);
  const specs = [...v.stats, [L('Plan category', 'Categoría del plan'), p.pricePlanCategory]];
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-label={L('Plan details', 'Detalles del plan')} className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">{L('Plan details', 'Detalles del plan')}</h3>
          <button type="button" onClick={onClose} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          <div className="bg-surface-2 border border-border-soft rounded-2xl p-5 text-center">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-[16px] font-bold text-text-2">$</span>
              <span className="text-[44px] font-extrabold tracking-tight-3 text-text-1 leading-none">{v.price.toFixed(2)}</span>
              <span className="text-[14px] text-text-3 ml-1">/{L('month', 'mes')}</span>
            </div>
            <div className="text-[14px] font-bold tracking-tight-2 text-text-1 mt-2">{p.description}</div>
            <div className="text-[10px] text-text-3 font-mono mt-2">{p.planType} · {p.planId}</div>
          </div>
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L("What's included", 'Qué incluye')}</div>
            <div className="bg-surface border border-border-soft rounded-xl divide-y divide-border-soft">
              {v.perks.map((x, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3"><span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span><span className="text-[12px] text-text-1 leading-snug">{x}</span></div>
              ))}
            </div>
          </div>
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">{L('Specs', 'Especificaciones')}</div>
            <div className="bg-surface border border-border-soft rounded-xl p-4 grid grid-cols-2 gap-x-4 gap-y-4">
              {specs.map(([k, val]) => (
                <div key={k}><div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{k}</div><div className="text-[14px] font-bold text-text-1 mt-1">{val}</div></div>
              ))}
            </div>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">{L('Close', 'Cerrar')}</BtnGhost>
          <BtnPrimary onClick={onSelect} className="flex-1 justify-center">{isSelected ? '✓ ' + L('Selected', 'Seleccionado') : `${L('Select', 'Seleccionar')} · $${v.price.toFixed(2)}`}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}
const vzFmtPhone = (s) => {
  const d = (s || '').replace(/\D/g, '').slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
};
const vzFmtIccid = (s) => (s || '').replace(/\D/g, '').slice(0, 20).replace(/(.{4})/g, '$1 ').trim();

// Add-ons — same collapsible panel + row layout as Cricket's AddonsPanel.
function VZAddonsPanel({ lang, addons, setAddons }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [expanded, setExpanded] = React.useState(addons.length > 0);
  const [type, setType] = React.useState('all');
  const toggle = (id) => setAddons(addons.includes(id) ? addons.filter(x => x !== id) : [...addons, id]);
  const types = [...new Set(VZ_ADDONS.map(a => a.type))];
  const typeEs = { 'International Calling': 'Llamadas Internacionales', 'International Roaming': 'Roaming Internacional', Hotspot: 'Hotspot', Protection: 'Protección', Data: 'Datos', Entertainment: 'Entretenimiento' };
  const match = VZ_ADDONS.filter(a => type === 'all' || a.type === type);
  return (
    <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl overflow-hidden">
      <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-surface/60 transition-colors focus-visible:ring-2 focus-visible:ring-qp-red focus-visible:ring-inset">
        <span className="text-[13px] font-bold text-text-1">{L('Interested in adding an add-on to this plan?', '¿Interesado en agregar un complemento a este plan?')}{addons.length > 0 && <span className="ml-2 text-[11px] font-semibold text-text-3">{addons.length} {L('selected', 'seleccionado(s)')}</span>}</span>
        <span className="flex items-center gap-1.5 text-[12px] font-bold text-qp-red flex-shrink-0">
          {expanded ? L('Hide add-ons', 'Ocultar complementos') : L('Yes, show me add-ons', 'Sí, muéstrame complementos')}
          <svg viewBox="0 0 16 16" fill="none" className={'w-3.5 h-3.5 flex-shrink-0 transition-transform' + (expanded ? ' rotate-180' : '')}><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </button>
      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-border-soft">
          <div className="flex gap-2.5 mb-3 flex-wrap justify-end">
            <div className="relative">
              <select value={type} onChange={e => setType(e.target.value)} className="h-9 pl-3 pr-8 rounded-lg border border-border-soft bg-surface text-[12px] font-semibold text-text-1 appearance-none cursor-pointer">
                <option value="all">{L('All types', 'Todos los tipos')}</option>
                {types.map(t => <option key={t} value={t}>{L(t, typeEs[t] || t)}</option>)}
              </select>
              <svg viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-3" aria-hidden="true"><path d="M4 6 L8 10 L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>
          {match.length === 0 ? <div className="text-center py-6 text-[12px] text-text-2">{L('No add-ons match these filters.', 'No hay complementos con estos filtros.')}</div> : (
          <div className="bg-surface border border-border-soft rounded-lg divide-y divide-border-soft overflow-y-auto scroll-thin" style={{ maxHeight: 300 }}>
            {match.map(a => {
              const sel = addons.includes(a.id);
              return (
                <div key={a.id} className="grid items-center gap-3 px-3.5 py-3" style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto' }}>
                  <button type="button" onClick={() => toggle(a.id)} aria-pressed={sel}
                    className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' + (sel ? 'bg-qp-red border-qp-red text-white' : 'border-border-strong text-transparent')}>
                    <span className="w-3 h-3 inline-flex">{Icon.check}</span>
                  </button>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-text-1">{a.name}</div>
                    <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{a.desc}</div>
                  </div>
                  <div className="text-[12px] font-bold text-text-1 font-mono tabular-nums whitespace-nowrap text-right">${a.price.toFixed(2)}<span className="text-text-3">/mo</span></div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Customer validation (shared by the Customer step and the Edit customer modal) ──
const VZ_NAME_RE = /^[A-Za-z][A-Za-z' .-]*$/;
const VZ_CITY_RE = /^[A-Za-z][A-Za-z' .-]*$/;
const VZ_STREETNO_RE = /^\d+[A-Za-z]?(-\d+[A-Za-z]?)?$/;
const VZ_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function vzCustErrors(c, pin, lang, withPin = true) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const e = {};
  const req = L('This field is required', 'Este campo es obligatorio');
  if (!c.first.trim()) e.first = req; else if (!VZ_NAME_RE.test(c.first.trim())) e.first = L('First name must contain only letters', 'El nombre solo debe contener letras');
  if (!c.last.trim()) e.last = req; else if (!VZ_NAME_RE.test(c.last.trim())) e.last = L('Last name must contain only letters', 'El apellido solo debe contener letras');
  if (c.email.trim() && !VZ_EMAIL_RE.test(c.email.trim())) e.email = L('Email must be valid', 'El correo debe ser válido');
  if (c.phone.length !== 10) e.phone = L('Enter a valid 10-digit US phone number.', 'Ingrese un número de EE. UU. válido de 10 dígitos.');
  if (withPin && !/^\d{4}$/.test(pin || '')) e.pin = L('Must be 4 digits', 'Debe tener 4 dígitos');
  if (!c.streetNumber.trim()) e.streetNumber = req; else if (!VZ_STREETNO_RE.test(c.streetNumber.trim())) e.streetNumber = L('This field is not valid', 'Este campo no es válido');
  if (!c.streetName.trim()) e.streetName = req;
  if (!c.city.trim()) e.city = req; else if (!VZ_CITY_RE.test(c.city.trim())) e.city = L('City must contain only letters', 'La ciudad solo debe contener letras');
  if (!c.state) e.state = req;
  if (!/^\d{5}$/.test(c.zipCode)) e.zipCode = L('Enter a valid ZIP code', 'Ingrese un código postal válido');
  return e;
}
function VZErr({ id, msg }) {
  return msg ? <div id={id} className="mt-1.5 text-[11.5px] text-qp-red">{msg}</div> : null;
}
const vzErrStyle = (bad) => (bad ? { borderColor: '#B9231D' } : undefined);

// ── Address autocomplete (Smarty US Autocomplete Pro, simulated) ──
// Typing in Street name or City suggests verified addresses; picking one fills
// street number, street name, city, state and ZIP.
const VZ_SMARTY_DEMO = [
  { n: '6500', st: 'Emerald Pkwy', city: 'Dublin', state: 'Ohio', abbr: 'OH', zip: '43016' },
  { n: '6555', st: 'Emerald Pkwy', city: 'Dublin', state: 'Ohio', abbr: 'OH', zip: '43016' },
  { n: '1600', st: 'Pennsylvania Ave NW', city: 'Washington', state: 'District of Columbia', abbr: 'DC', zip: '20500' },
  { n: '350', st: '5th Ave', city: 'New York', state: 'New York', abbr: 'NY', zip: '10118' },
  { n: '233', st: 'S Wacker Dr', city: 'Chicago', state: 'Illinois', abbr: 'IL', zip: '60606' },
  { n: '1', st: 'Infinite Loop', city: 'Cupertino', state: 'California', abbr: 'CA', zip: '95014' },
  { n: '1355', st: 'Market St', city: 'San Francisco', state: 'California', abbr: 'CA', zip: '94103' },
  { n: '100', st: 'Main St', city: 'Los Angeles', state: 'California', abbr: 'CA', zip: '90012' },
  { n: '1800', st: 'Main St', city: 'Dallas', state: 'Texas', abbr: 'TX', zip: '75201' },
  { n: '500', st: 'Main St', city: 'Houston', state: 'Texas', abbr: 'TX', zip: '77002' },
  { n: '2400', st: 'Main St', city: 'Kansas City', state: 'Missouri', abbr: 'MO', zip: '64108' },
  { n: '1700', st: 'Lincoln St', city: 'Denver', state: 'Colorado', abbr: 'CO', zip: '80203' },
  { n: '1437', st: 'Bannock St', city: 'Denver', state: 'Colorado', abbr: 'CO', zip: '80202' },
  { n: '3500', st: 'Deer Creek Rd', city: 'Palo Alto', state: 'California', abbr: 'CA', zip: '94304' },
  { n: '200', st: 'S Biscayne Blvd', city: 'Miami', state: 'Florida', abbr: 'FL', zip: '33131' },
  { n: '3401', st: 'NW 7th St', city: 'Miami', state: 'Florida', abbr: 'FL', zip: '33125' },
  { n: '600', st: 'Peachtree St NE', city: 'Atlanta', state: 'Georgia', abbr: 'GA', zip: '30308' },
  { n: '400', st: 'Broad St', city: 'Seattle', state: 'Washington', abbr: 'WA', zip: '98109' },
  { n: '1', st: 'Washington Sq', city: 'San Jose', state: 'California', abbr: 'CA', zip: '95192' },
  { n: '45', st: 'Washington St', city: 'Boston', state: 'Massachusetts', abbr: 'MA', zip: '02108' },
  { n: '75', st: 'State St', city: 'Boston', state: 'Massachusetts', abbr: 'MA', zip: '02109' },
  { n: '2', st: 'N Central Ave', city: 'Phoenix', state: 'Arizona', abbr: 'AZ', zip: '85004' },
  { n: '3570', st: 'Las Vegas Blvd S', city: 'Las Vegas', state: 'Nevada', abbr: 'NV', zip: '89109' },
  { n: '120', st: 'Broadway', city: 'New York', state: 'New York', abbr: 'NY', zip: '10271' },
  { n: '1100', st: 'Broadway', city: 'Nashville', state: 'Tennessee', abbr: 'TN', zip: '37203' },
];
function vzSmartyLookup(field, q, cust) {
  const t = (q || '').trim().toLowerCase();
  if (field === 'streetName' ? t.length < 2 : t.length < 2) return [];
  const no = (cust.streetNumber || '').trim();
  return VZ_SMARTY_DEMO.filter(a => field === 'streetName'
    ? a.st.toLowerCase().includes(t) && (!no || a.n.startsWith(no))
    : a.city.toLowerCase().startsWith(t)).slice(0, 6);
}
const vzStateValue = (a) => (typeof US_STATES !== 'undefined' && US_STATES.find(x => x === a.state || x === a.abbr)) || a.state;

// Input with a Smarty-style suggestion list underneath.
function VZAddressInput({ field, cust, onPick, lang, inputProps }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [open, setOpen] = React.useState(false);
  const [hi, setHi] = React.useState(0);
  const list = open ? vzSmartyLookup(field, inputProps.value, cust) : [];
  const listId = `vz-smarty-${field}`;
  const pick = (a) => { onPick(a); setOpen(false); };
  return (
    <div className="relative">
      <FieldInput {...inputProps} role="combobox" aria-autocomplete="list" aria-expanded={list.length > 0} aria-controls={listId}
        onChange={(e) => { inputProps.onChange(e); setOpen(true); setHi(0); }}
        onFocus={() => setOpen(true)}
        onBlur={(e) => { setTimeout(() => setOpen(false), 120); inputProps.onBlur && inputProps.onBlur(e); }}
        onKeyDown={(e) => {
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
              <li key={a.n + a.st + a.zip} role="option" aria-selected={i === hi}
                onMouseDown={(e) => { e.preventDefault(); pick(a); }} onMouseEnter={() => setHi(i)}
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
          <div className="px-3 py-1.5 border-t border-border-soft text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3">{L('Verified address suggestions', 'Sugerencias de direcciones verificadas')}</div>
        </div>
      )}
    </div>
  );
}

// Terms & Conditions drawer — same right-side drawer as AT&T / Cricket, Verizon copy.
function VZTermsDrawer({ lang, onAgree, onDecline, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const stage = typeof document !== 'undefined' ? document.getElementById('stage') : null;
  if (!stage) return null;
  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40" />
      <div role="dialog" aria-modal="true" aria-labelledby="vz-terms-title" className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 id="vz-terms-title" className="text-base font-bold tracking-tight-2 text-text-1 m-0">{L('Terms & Conditions', 'Términos y Condiciones')}</h3>
          <button type="button" onClick={onClose} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5 text-[13px] text-text-1 leading-relaxed">
          {/* Verizon T&C text (as given by the live QPAY Verizon screen). Shown in English in both languages. */}
          <p className="m-0">Taxes, fees and surcharges are not included in your Verizon service charges reflected here. Verizon uses your service address for each wireless service line to determine how Verizon bills taxes, other governmental charges, and Verizon surcharges (which are Verizon charges, not taxes). As of January 1, 2025, for service other than 5G Home and LTE Home (which are not subject to these charges), these charges can add between 14% and 50% to your standard monthly access and other charges, and may include a Federal Universal Service Charge (36.3% of the interstate and international telecom charges; varies quarterly based on FCC rate), Regulatory Charge ($0.19 per voice line, $0.02 per data-only line) and Administrative and Telco Recovery Charge ($3.50 per voice line, $1.60 per data-only line). Taxes, other governmental charges, and Verizon surcharges are subject to change. For more details on these charges and additional plan information, terms and conditions, see https://www.verizon.com/support/important-plan-information/ and https://www.verizon.com/support/broadband-services/ or call 1-888-684-1888.</p>
        </div>
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5">
          <BtnGhost onClick={onDecline} className="flex-1 justify-center border border-border-strong">{L('Decline', 'Rechazar')}</BtnGhost>
          <BtnPrimary onClick={onAgree} className="flex-1 justify-center">{L('Agree', 'Aceptar')}</BtnPrimary>
        </div>
      </div>
    </>, stage);
}

// Edit customer info — modal opened from the Customer card on Review.
function VZEditCustomerModal({ lang, cust, onSave, onClose }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [d, setD] = React.useState(cust);
  const set = (k, v) => setD(x => ({ ...x, [k]: v }));
  const errs = vzCustErrors(d, null, lang, false);
  const ok = Object.keys(errs).length === 0;
  const [touched, setTouched] = React.useState({});
  const show = (k) => (touched[k] || (d[k] || '').length > 0) ? errs[k] : null;
  const tb = (k) => ({ onBlur: () => setTouched(t => ({ ...t, [k]: true })), 'aria-invalid': !!show(k), style: vzErrStyle(!!show(k)) });
  const pickAddr = (a) => setD(x => ({ ...x, streetNumber: a.n, streetName: a.st, city: a.city, state: vzStateValue(a) }));
  const Req = () => <span className="text-qp-red" aria-hidden="true"> *</span>;
  return (
    <div className="absolute inset-0 z-50 grid place-items-center anim-in">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="vz-edit-cust" className="relative w-[600px] max-w-[92%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border-soft">
          <div>
            <h3 id="vz-edit-cust" className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{L('Edit customer info', 'Editar datos del cliente')}</h3>
            <div className="text-[12px] text-text-2 mt-0.5">{L('Update the customer information for this order.', 'Actualice los datos del cliente para este pedido.')}</div>
          </div>
          <button type="button" onClick={onClose} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 flex-shrink-0 -mr-1.5"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="px-6 py-5 max-h-[60vh] overflow-y-auto scroll-thin">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0"><FieldLabel>{L('First name', 'Nombre')}<Req /></FieldLabel><FieldInput value={d.first} onChange={e => set('first', e.target.value)} {...tb('first')} /><VZErr msg={show('first')} /></div>
            <div className="min-w-0"><FieldLabel>{L('Last name', 'Apellido')}<Req /></FieldLabel><FieldInput value={d.last} onChange={e => set('last', e.target.value)} {...tb('last')} /><VZErr msg={show('last')} /></div>
            <div className="min-w-0"><FieldLabel>Email</FieldLabel><FieldInput type="email" value={d.email} onChange={e => set('email', e.target.value)} {...tb('email')} /><VZErr msg={show('email')} /></div>
            <div className="min-w-0"><FieldLabel>{L('Phone', 'Teléfono')}<Req /></FieldLabel><FieldInput mono value={vzFmtPhone(d.phone)} onChange={e => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} {...tb('phone')} /><VZErr msg={show('phone')} /></div>
          </div>
          <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)' }}>
            <div className="min-w-0"><FieldLabel>{L('Street number', 'Número')}<Req /></FieldLabel><FieldInput mono value={d.streetNumber} onChange={e => set('streetNumber', e.target.value.slice(0, 10))} {...tb('streetNumber')} /><VZErr msg={show('streetNumber')} /></div>
            <div className="min-w-0"><FieldLabel>{L('Street name', 'Nombre de la calle')}<Req /></FieldLabel><VZAddressInput field="streetName" cust={d} lang={lang} onPick={pickAddr} inputProps={{ value: d.streetName, onChange: e => set('streetName', e.target.value), ...tb('streetName') }} /><VZErr msg={show('streetName')} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div className="min-w-0"><FieldLabel>{L('Address line 2 (optional)', 'Línea de dirección 2 (opcional)')}</FieldLabel><FieldInput placeholder={L('Building, floor, etc.', 'Edificio, piso, etc.')} value={d.addressLine2} onChange={e => set('addressLine2', e.target.value)} /></div>
            <div className="min-w-0"><FieldLabel>{L('City', 'Ciudad')}<Req /></FieldLabel><VZAddressInput field="city" cust={d} lang={lang} onPick={pickAddr} inputProps={{ value: d.city, onChange: e => set('city', e.target.value), ...tb('city') }} /><VZErr msg={show('city')} /></div>
            <div className="min-w-0"><FieldLabel>{L('State', 'Estado')}<Req /></FieldLabel><GenSelect value={d.state} onChange={e => set('state', e.target.value)} placeholder={L('Select…', 'Seleccionar…')} options={US_STATES.map(st => ({ value: st, label: st }))} /></div>
            <div className="min-w-0"><FieldLabel>ZIP<Req /></FieldLabel><FieldInput mono disabled value={d.zipCode} aria-describedby="vz-zip-locked" /></div>
          </div>
          <div id="vz-zip-locked" className="mt-2 text-[11px] text-text-3">{L('ZIP is locked — it sets the market for the lines on this order.', 'El código postal está bloqueado — define el mercado de las líneas de este pedido.')}</div>
        </div>
        <div className="px-6 py-4 border-t border-border-soft flex items-center justify-between gap-2.5">
          <BtnGhost onClick={onClose}>{L('Back', 'Atrás')}</BtnGhost>
          <BtnPrimary disabled={!ok} onClick={() => onSave(d)}>{L('Save', 'Guardar')}</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

function VerizonActivation({ tr, onCancel, onChangeCarrier, onAdd, spApproval: spApprovalProp, setSpApproval: setSpApprovalProp }) {
  const lang = tr === t.es ? 'es' : 'en';
  const L = (en, es) => (lang === 'es' ? es : en);
  const carrier = CARRIERS.find(c => c.id === 'verizon');
  const [tw, setTw] = useVzTw();
  const { VSelectButton, VRadioButton } = window.QpayDesignSystem_d083ea;
  const [step, setStep] = React.useState(1);
  const [deviceId, setDeviceId] = React.useState('');
  const [deviceUnit, setDeviceUnit] = React.useState(null);
  const [iccid, setIccid] = React.useState('');
  const [simType, setSimType] = React.useState('physical');
  // Number Source — same as the AT&T activation: New number / Port-in (per line).
  const [numberMode, setNumberMode] = React.useState('new');
  const [portNum, setPortNum] = React.useState('');
  const [portAccount, setPortAccount] = React.useState('');
  const [portPin, setPortPin] = React.useState('');
  const [cust, setCust] = React.useState({ first: '', last: '', email: '', phone: '', streetNumber: '', streetName: '', addressLine2: '', city: '', state: '', zipCode: '' });
  const [accountPin, setAccountPin] = React.useState('');
  const [showPin, setShowPin] = React.useState(false);
  const [planId, setPlanId] = React.useState(null);
  const [contractId, setContractId] = React.useState('CNT=0:CNTID=0020');
  const [autoPay, setAutoPay] = React.useState(true);
  const [addons, setAddons] = React.useState([]);
  const [detailsPlanId, setDetailsPlanId] = React.useState(null);
  const [planAck, setPlanAck] = React.useState(false);
  const [reviewAck, setReviewAck] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  // SmartPay financing approval — shared with the cart via App (same as AT&T);
  // falls back to local state when used standalone.
  const [spApprovalLocal, setSpApprovalLocal] = React.useState(null);
  const spApproval = spApprovalProp !== undefined ? spApprovalProp : spApprovalLocal;
  const setSpApproval = setSpApprovalProp || setSpApprovalLocal;

  const inv = typeof useInventory === 'function' ? useInventory() : null;

  // ── Multi-line (same pattern as Cricket) ──
  // Each committed line carries its own device / SIM / plan / AutoPay / add-ons;
  // the customer + account PIN are shared by every line on the order.
  const maxLines = 9;
  const [lines, setLines] = React.useState([]);
  const [editIdx, setEditIdx] = React.useState(null);
  const [openLines, setOpenLines] = React.useState(() => new Set());
  React.useEffect(() => { setOpenLines(new Set([lines.length - 1])); }, [lines.length]);
  const [addLineAsk, setAddLineAsk] = React.useState(false);
  const [termsOpen, setTermsOpen] = React.useState(false);
  const [editCustOpen, setEditCustOpen] = React.useState(false);
  const [planDetailsLineIdx, setPlanDetailsLineIdx] = React.useState(null);
  const [removeConfirmIdx, setRemoveConfirmIdx] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  React.useEffect(() => { if (!toast) return; const t0 = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t0); }, [toast]);

  const plan = VZ_ACTIVATION_PLANS.find(p => p.planId === planId);
  const maxAutoPay = Math.max(...VZ_ACTIVATION_PLANS.map(p => p.autoPayDiscount));
  const carrierFee = 0.99;
  const vzLineCalc = (l) => {
    const p = VZ_ACTIVATION_PLANS.find(x => x.planId === l.planId);
    const base = p ? p.accessFee - (l.autoPay ? p.autoPayDiscount : 0) : 0;
    const ads = VZ_ADDONS.filter(a => (l.addons || []).includes(a.id));
    const price = base + ads.reduce((sum, a) => sum + a.price, 0);
    return { plan: p, contract: p ? (p.contracts.find(c => c.id === l.contractId) || p.contracts[0]) : null, base, ads, price };
  };
  const lineCalcs = lines.map(vzLineCalc);
  const plansTotal = lineCalcs.reduce((sum, c) => sum + c.base, 0);
  const addonsTotal = lineCalcs.reduce((sum, c) => sum + c.ads.reduce((x, a) => x + a.price, 0), 0);
  const feesTotal = carrierFee * lines.length;
  const tax = (plansTotal + addonsTotal) * 0.07;
  const total = plansTotal + addonsTotal + feesTotal + tax;

  const imeiFull = deviceId.replace(/\D/g, '').length === 15;
  const imeiDup = imeiFull && lines.some((l, i) => l.deviceId === deviceId && i !== editIdx);
  const iccidDup = simType === 'physical' && iccid.replace(/\D/g, '').length >= 19 && lines.some((l, i) => l.simType === 'physical' && l.iccid === iccid && i !== editIdx);
  const compatible = imeiFull && tw.deviceCompat === 'compatible';
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cust.email);
  const simOk = (simType === 'esim' || iccid.replace(/\D/g, '').length >= 19) && !iccidDup;
  const zip = cust.zipCode; // Service ZIP (NUMBER step) = the order's market ZIP; CUSTOMER shows it locked
  const numberOk = numberMode === 'new'
    ? zip.length === 5
    : (zip.length === 5 && portNum.replace(/\D/g, '').length === 10 && portAccount && portPin); // Verizon submitPortInDetails needs only these from the dealer
  const deviceOk = compatible && simOk && !imeiDup;
  const custErrs = vzCustErrors(cust, accountPin, lang);
  const custOk = Object.keys(custErrs).length === 0;
  const [custTouched, setCustTouched] = React.useState({});
  const [custTried, setCustTried] = React.useState(false);
  const custVal = (k) => (k === 'pin' ? accountPin : cust[k]) || '';
  const cErr = (k) => (custTried || custTouched[k] || custVal(k).length > 0) ? custErrs[k] : null;
  const cProps = (k, style = {}) => ({ onBlur: () => setCustTouched(t => ({ ...t, [k]: true })), 'aria-invalid': !!cErr(k), 'aria-describedby': cErr(k) ? `vz-err-${k}` : undefined, style: cErr(k) ? { ...style, borderColor: '#B9231D' } : style });
  const pickAddress = (a) => setCust(c => ({ ...c, streetNumber: a.n, streetName: a.st, city: a.city, state: vzStateValue(a), zipCode: c.zipCode })); // ZIP comes from NUMBER → Service ZIP (market), never from the address pick
  const planOk = !!plan && planAck;
  const canNext = { 1: deviceOk, 2: numberOk, 3: custOk, 4: planOk }[step];
  // Once the customer is on the order, extra lines skip straight from Device to Plan.
  const custDone = lines.length > 0 && custOk;

  const pickPlan = (id) => {
    if (id !== planId) { setPlanAck(false); setAddons([]); }
    const p = VZ_ACTIVATION_PLANS.find(x => x.planId === id);
    setPlanId(id); setContractId(p.contracts[0].id);
  };

  // A device picked from stock drives the SIM type (same as AT&T): eSIM-capable
  // handsets get an eSIM (no ICCID); otherwise the cashier enters a physical ICCID.
  React.useEffect(() => {
    if (!deviceUnit) return;
    if (deviceUnit.esim) { setSimType('esim'); setIccid(''); }
    else setSimType('physical');
  }, [deviceUnit]);

  const resetLineFields = () => {
    setDeviceId(''); setDeviceUnit(null); setSimType('physical'); setIccid('');
    setNumberMode('new'); setPortNum(''); setPortAccount(''); setPortPin('');
    setPlanId(null); setContractId('CNT=0:CNTID=0020'); setAutoPay(true); setAddons([]); setPlanAck(false);
  };
  const commitCurrentLine = () => {
    const prev = editIdx != null ? lines[editIdx] : null;
    const mdn = prev ? prev.mdn : String(Math.floor(2000000000 + Math.random() * 7999999999));
    const l = { id: prev ? prev.id : 'VZL' + Date.now(), mdn, deviceId, deviceUnit, iccid: simType === 'esim' ? '' : iccid, simType,
      numberMode, port: numberMode === 'port' ? { number: portNum, account: portAccount, pin: portPin } : null, planId, contractId, autoPay, addons: [...addons] };
    if (prev) setLines(arr => arr.map((x, i) => (i === editIdx ? l : x)));
    else setLines(arr => [...arr, l]);
    setEditIdx(null);
    resetLineFields();
  };
  const addAdditionalLine = () => {
    if (lines.length >= maxLines) { setToast(L(`Sorry! You already have the maximum amount of lines (${maxLines}).`, `¡Lo siento! Ya tiene el máximo de líneas (${maxLines}).`)); return; }
    resetLineFields(); setEditIdx(null); setReviewAck(false); setStep(1);
  };
  const editLine = (idx, toStep = 1) => {
    const l = lines[idx];
    if (!l) return;
    setDeviceId(l.deviceId); setDeviceUnit(l.deviceUnit); setSimType(l.simType); setIccid(l.iccid);
    const pt = l.port || {}; setNumberMode(l.numberMode || 'new'); setPortNum(pt.number || ''); setPortAccount(pt.account || ''); setPortPin(pt.pin || '');
    setPlanId(l.planId); setContractId(l.contractId); setAutoPay(l.autoPay); setAddons(l.addons || []); setPlanAck(true);
    setEditIdx(idx); setReviewAck(false); setStep(toStep);
  };
  const removeLine = (idx) => {
    if (lines.length === 1) { setRemoveConfirmIdx(idx); return; }
    if (editIdx != null) setEditIdx(null);
    setLines(arr => arr.filter((_, i) => i !== idx));
  };
  const confirmRemoveLast = () => {
    setLines([]); resetLineFields(); setEditIdx(null); setReviewAck(false); setRemoveConfirmIdx(null); setStep(1);
  };

  const steps = [
    { n: 1, label: L('DEVICE', 'EQUIPO') }, { n: 2, label: L('NUMBER', 'NÚMERO') }, { n: 3, label: L('CUSTOMER', 'CLIENTE') },
    { n: 4, label: 'PLAN' }, { n: 5, label: L('REVIEW', 'REVISAR') },
  ];

  const submitOrder = () => {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      // Account rows (informational) — same pattern as AT&T / Cricket.
      const addr = [`${cust.streetNumber.trim()} ${cust.streetName.trim()}`.trim(), cust.addressLine2.trim(), cust.city, cust.state, cust.zipCode].filter(Boolean).join(', ');
      [[L('First name', 'Nombre'), cust.first], [L('Last name', 'Apellido'), cust.last], ['Email', cust.email], [L('Phone', 'Teléfono'), vzFmtPhone(cust.phone)], [L('Address', 'Dirección'), addr]]
        .forEach(([label, value]) => onAdd({ cat: 'account', title: value || '—', sub: label, info: true, icon: Icon.users }));
      lines.forEach((l, i) => {
        const c = lineCalcs[i];
        const group = L(`Line ${i + 1}`, `Línea ${i + 1}`);
        onAdd({ cat: 'activation', group, title: `${carrier.name} · ${c.plan.description}`, sub: 'Plan', price: c.base, asField: true, icon: Icon.plan,
          meta: { carrier, plan: c.plan, cust, accountPin, addons: c.ads, deviceId: l.deviceId, iccid: l.iccid, simType: l.simType, numberMode: l.numberMode || 'new', port: l.port,
          // localNumberPortability / submitPortInDetails: userInfo (name + address), OSPAccountNum, authorizedSigner, CBRPhone, passwordPin, portInItem.
          portInDetails: l.numberMode === 'port' ? { OSPAccountNum: l.port.account, passwordPin: l.port.pin, authorizedSigner: `${cust.first} ${cust.last}`.trim(), CBRPhone: cust.phone, portInItem: { portInNumber: l.port.number, phoneUserName: `${cust.first} ${cust.last}`.trim(), wirelessPortInd: 'Y' } } : null,
          contract: c.contract, autoPay: l.autoPay, lineNum: i + 1 } });
        c.ads.forEach(a => onAdd({ cat: 'activation', group, title: a.name, sub: L('Add-on', 'Complemento'), price: a.price, icon: Icon.plan }));
        onAdd({ cat: 'activation', group, title: l.simType === 'esim' ? 'eSIM' : vzFmtIccid(l.iccid), sub: l.simType === 'esim' ? 'SIM · eSIM QR will be printed/emailed at checkout' : 'SIM', info: true, icon: Icon.sim });
        onAdd({ cat: 'activation', group, title: l.deviceId, sub: l.deviceUnit ? `IMEI · from stock (${l.deviceUnit.skuId})` : 'IMEI', info: true });
        onAdd(l.numberMode === 'port'
          ? { cat: 'activation', group, title: vzFmtPhone(l.port.number), sub: `Port-in · ZIP ${cust.zipCode}`, info: true, meta: { port: l.port } }
          : { cat: 'activation', group, title: L('Assigned at activation', 'Asignado al activar'), sub: `${L('New number', 'Número nuevo')} · ZIP ${cust.zipCode}`, info: true });
        if (inv && l.deviceUnit) inv.assignUnit(l.deviceUnit.skuId, l.deviceUnit.serial, `VZ ${cust.last || ''}`.trim());
      });
      setTimeout(onCancel, 900);
    }, 1200);
  };

  // eSIM pill — same badge Cricket shows when the line is on eSIM.
  const esimPill = <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-sage bg-qp-sage/10 border border-qp-sage/25 rounded-full px-1.5 py-0.5 leading-none">eSIM</span>;
  const lineChip = lines.length > 0 && <LineChip count={editIdx != null ? editIdx : lines.length} editing={editIdx != null} max={maxLines} lang={lang} />;

  const backBtn = (to) => <BtnGhost onClick={to}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>;

  return (
    <div>
      <FlowHead onBack={onCancel} title={tr.activationTitle} sub={tr.activationDesc} step={step} steps={steps}
        carrierId="verizon" onChangeCarrier={onChangeCarrier} tr={tr} />

      <window.SmartPayActivation approval={spApproval} setApproval={setSpApproval} />

      <FlowCard>
        {step === 1 && (
          <div className="anim-in">
            {lineChip}
            <FlowGrid>
              <FlowSection num={1} title="Device IMEI" sub="Scan, type, or pick from stock · dial *#06#">
                <window.SerialField kind="device" carrierId="verizon" value={deviceId} unit={deviceUnit} maxLength={15}
                  label="IMEI" placeholder="Search by IMEI, SKU, or device name"
                  onChange={(d, u) => { setDeviceId(d); setDeviceUnit(u); }} />
                {imeiDup && <div className="mt-2 text-[11.5px] text-qp-red font-semibold">{L('IMEI is already in use on another line.', 'Este IMEI ya está en uso en otra línea.')}</div>}
                {imeiFull && !imeiDup && (compatible
                  ? <div className="mt-3 flex items-center gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-lg p-3 anim-in">
                      <div className="w-7 h-7 rounded-full bg-qp-sage text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.check}</span></div>
                      <div>
                        <div className="text-[13px] font-semibold text-text-1">Compatible with {carrier?.name}</div>
                        <div className="text-[11px] text-text-2 mt-0.5">{deviceUnit ? `${deviceUnit.name}${deviceUnit.color && deviceUnit.color !== '—' ? ' · ' + deviceUnit.color : ''} · Unlocked · 5G Ready` : 'Unlocked · 5G Ready'}</div>
                      </div>
                    </div>
                  : <VZStatusCard title={L('Device not compatible with Verizon', 'Equipo no compatible con Verizon')} sub={L('Check the IMEI or use a Verizon-compatible device.', 'Verifique el IMEI o use un equipo compatible con Verizon.')} />)}
              </FlowSection>
              <FlowSection num={2} title="SIM" sub="Detected from the device, or chosen manually">
                {deviceUnit ? (
                  deviceUnit.esim ? (
                    <div className="flex items-start gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-xl p-3.5 anim-in">
                      <div className="w-10 h-10 rounded-lg bg-qp-sage text-white grid place-items-center flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.check}</span></div>
                      <div>
                        <div className="text-[13px] font-semibold text-text-1">eSIM detected on {deviceUnit.name}</div>
                        <div className="text-[11px] text-text-2 mt-0.5">No physical SIM needed — the eSIM QR is printed at checkout and provisioned to this device.</div>
                      </div>
                    </div>
                  ) : (
                    <div className="anim-in">
                      <FieldLabel>ICCID (19–20 digits)</FieldLabel>
                        <FieldWithScan
                          value={vzFmtIccid(iccid)}
                          onChange={e => setIccid(e.target.value.replace(/\D/g, '').slice(0, 20))}
                          placeholder="8901 4104 •••• •••• ••"
                          mono
                          scan={false}
                        />
                      <div className="mt-3 flex items-start gap-2.5 bg-surface-2 border border-border-soft rounded-xl p-3">
                        <div className="w-7 h-7 rounded-lg bg-surface text-text-2 border border-border-soft grid place-items-center flex-shrink-0 mt-0.5"><span className="w-[15px] h-[15px] inline-flex">{Icon.sim}</span></div>
                        <div>
                          <div className="text-[13px] font-semibold text-text-1">{deviceUnit.name} uses a physical SIM</div>
                          <div className="text-[11px] text-text-2 mt-0.5">This device has no eSIM — enter the SIM's ICCID above.</div>
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="anim-in">
                    <Seg options={[{ value: 'physical', label: 'Physical SIM' }, { value: 'esim', label: 'eSIM' }]}
                      value={simType} onChange={setSimType} />
                    <FieldHint>Pick the device from stock above to auto-detect eSIM, or choose the SIM type here.</FieldHint>
                    {simType === 'physical' ? (
                      <div className="mt-3">
                        <FieldLabel>ICCID (19–20 digits)</FieldLabel>
                          <FieldWithScan
                            value={vzFmtIccid(iccid)}
                            onChange={e => setIccid(e.target.value.replace(/\D/g, '').slice(0, 20))}
                            placeholder="8901 4104 •••• •••• ••"
                            mono
                            scan={false}
                          />
                        {iccidDup ? <div className="mt-2 text-[11.5px] text-qp-red font-semibold">{L('ICCID is already in use on another line.', 'Este ICCID ya está en uso en otra línea.')}</div> : <FieldHint>Scan the barcode on the SIM pack or enter manually.</FieldHint>}
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center gap-2.5 bg-surface border border-border-soft rounded-xl p-3">
                        <div className="w-11 h-11 bg-qp-black rounded-lg grid place-items-center text-qp-yellow flex-shrink-0"><span className="w-5 h-5 inline-flex">{Icon.qr}</span></div>
                        <div>
                          <div className="text-[13px] font-semibold text-text-1">eSIM QR will be printed at checkout</div>
                          <div className="text-[11px] text-text-2">Customer scans with device during setup.</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </FlowSection>
            </FlowGrid>
          </div>
        )}

        {step === 2 && (
          <div className="anim-in">
            {lineChip}
            {/* NUMBER step — Number Source + Port-in: same cards, labels and checks as the AT&T activation's Number step. */}
            <FlowGrid>
                <FlowSection num={1} title="Number Source" sub="New line or porting an existing number.">
                  <Seg
                    options={[{ value: 'new', label: 'New number' }, { value: 'port', label: 'Port-in' }]}
                    value={numberMode}
                    onChange={(v) => {
                      setNumberMode(v);
                    }}
                  />
                </FlowSection>
                <FlowSection num={2} title="Service ZIP" sub="Sets E911, taxes, and market.">
                  {/* One market per order: set on line 1, locked for the next lines (same rule as the CUSTOMER ZIP before). */}
                  <FieldInput mono placeholder="33135" value={zip} disabled={lines.length > 0} onChange={e => {
                    const v = e.target.value.replace(/\D/g, '').slice(0, 5);
                    setCust(c => ({ ...c, zipCode: v }));
                  }} />
                  {lines.length > 0 && <FieldHint>{L('ZIP is locked — it sets the market for the lines on this order.', 'El código postal está bloqueado — define el mercado de las líneas de este pedido.')}</FieldHint>}
                </FlowSection>
              </FlowGrid>
            {numberMode === 'port' && (
              <div className="mt-5 anim-in">
                <FlowGrid>
                  <FlowSection num={3} title="Current Number" sub="The number being ported in.">
                    <FieldLabel>Number to port</FieldLabel>
                    <FieldInput mono placeholder="(305) 555-0198" value={vzFmtPhone(portNum)} onChange={e => setPortNum(e.target.value.replace(/\D/g, '').slice(0, 10))} />
                  </FlowSection>
                  <FlowSection num={4} title="Account Credentials" sub="Required by the losing carrier to release the number.">
                    <FieldLabel>Account number</FieldLabel>
                    <FieldInput mono placeholder="12345678" value={portAccount} onChange={e => setPortAccount(e.target.value.replace(/\D/g, ''))} />
                    <FieldLabel className="mt-3">Transfer PIN</FieldLabel>
                    <FieldInput mono placeholder="••••••" value={portPin} onChange={e => setPortPin(e.target.value.replace(/\D/g, '').slice(0, 8))} />
                  </FlowSection>
                </FlowGrid>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="anim-in">
            <FlowGrid>
              <FlowSection num={1} title={L('Customer Details', 'Datos del Cliente')} sub={L("Used for the order's primaryUserInfo.", 'Se usa para primaryUserInfo del pedido.')}>
                <div className="grid grid-cols-2 gap-2.5">
                  <div><FieldLabel>{L('First name', 'Nombre')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><FieldInput autoComplete="given-name" value={cust.first} onChange={e => setCust({ ...cust, first: e.target.value })} {...cProps('first')} /><VZErr id="vz-err-first" msg={cErr('first')} /></div>
                  <div><FieldLabel>{L('Last name', 'Apellido')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><FieldInput autoComplete="family-name" value={cust.last} onChange={e => setCust({ ...cust, last: e.target.value })} {...cProps('last')} /><VZErr id="vz-err-last" msg={cErr('last')} /></div>
                </div>
                <FieldLabel className="mt-3">{L('Email', 'Correo electrónico')}</FieldLabel>
                <FieldInput type="email" autoComplete="email" placeholder="name@example.com" value={cust.email} onChange={e => setCust({ ...cust, email: e.target.value })} {...cProps('email')} />
                <VZErr id="vz-err-email" msg={cErr('email')} />
                <div className="grid grid-cols-2 gap-2.5 mt-3">
                  <div className="min-w-0"><FieldLabel>{L('Phone', 'Teléfono')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><FieldInput mono autoComplete="tel" placeholder="(305) 555-0198" value={vzFmtPhone(cust.phone)} onChange={e => setCust({ ...cust, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} {...cProps('phone')} /><VZErr id="vz-err-phone" msg={cErr('phone')} /></div>
                  <div className="min-w-0"><FieldLabel>{L('Account PIN', 'PIN de la cuenta')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><div className="relative"><FieldInput mono type={showPin ? 'text' : 'password'} inputMode="numeric" autoComplete="new-password" placeholder="••••" value={accountPin} onChange={e => setAccountPin(e.target.value.replace(/\D/g, '').slice(0, 4))} {...cProps('pin', { paddingRight: 44 })} />
                    <button type="button" onClick={() => setShowPin(v => !v)} aria-label={showPin ? L('Hide PIN', 'Ocultar PIN') : L('Show PIN', 'Mostrar PIN')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-md text-text-3 hover:text-text-1 hover:bg-surface-2 transition-colors"><i className={'pi ' + (showPin ? 'pi-eye-slash' : 'pi-eye')} style={{ fontSize: 16 }} /></button></div><VZErr id="vz-err-pin" msg={cErr('pin')} /></div>
                </div>
              </FlowSection>
              <FlowSection num={2} title={L('Service Address', 'Dirección de Servicio')} sub={L('Maps to primaryUserInfo.address.', 'Corresponde a primaryUserInfo.address.')}>
                <div className="grid gap-2.5" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)' }}>
                  <div className="min-w-0"><FieldLabel>{L('Street number', 'Número')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><FieldInput mono inputMode="numeric" autoComplete="off" placeholder="6500" value={cust.streetNumber} onChange={e => setCust({ ...cust, streetNumber: e.target.value.slice(0, 10) })} {...cProps('streetNumber')} /><VZErr id="vz-err-streetNumber" msg={cErr('streetNumber')} /></div>
                  <div className="min-w-0"><FieldLabel>{L('Street name', 'Nombre de la calle')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><VZAddressInput field="streetName" cust={cust} lang={lang} onPick={pickAddress} inputProps={{ autoComplete: 'off', placeholder: 'Emerald St', value: cust.streetName, onChange: e => setCust({ ...cust, streetName: e.target.value }), ...cProps('streetName') }} /><VZErr id="vz-err-streetName" msg={cErr('streetName')} /></div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 mt-3">
                  <div className="min-w-0"><FieldLabel>{L('Address line 2', 'Línea de dirección 2')} <span className="text-text-3 font-normal normal-case tracking-normal">({L('optional', 'opcional')})</span></FieldLabel><FieldInput autoComplete="address-line2" placeholder={L('Building, floor, etc.', 'Edificio, piso, etc.')} value={cust.addressLine2} onChange={e => setCust({ ...cust, addressLine2: e.target.value })} /></div>
                  <div className="min-w-0"><FieldLabel>{L('City', 'Ciudad')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><VZAddressInput field="city" cust={cust} lang={lang} onPick={pickAddress} inputProps={{ autoComplete: 'off', placeholder: 'Dublin', value: cust.city, onChange: e => setCust({ ...cust, city: e.target.value }), ...cProps('city') }} /><VZErr id="vz-err-city" msg={cErr('city')} /></div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 mt-3">
                  <div className="min-w-0">
                    <FieldLabel>{L('State', 'Estado')}<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel>
                    <GenSelect value={cust.state} onChange={e => setCust({ ...cust, state: e.target.value })} placeholder={L('Select…', 'Seleccionar…')}
                      options={US_STATES.map(s => ({ value: s, label: s }))} />
                    <VZErr id="vz-err-state" msg={cErr('state')} />
                  </div>
                  <div className="min-w-0"><FieldLabel>ZIP<span className="text-qp-red" aria-hidden="true"> *</span></FieldLabel><FieldInput mono disabled value={cust.zipCode} aria-describedby="vz-zip-from-number" /><div id="vz-zip-from-number" className="mt-1.5 text-[11px] text-text-3">{L('From Service ZIP (Number step).', 'Del código postal de servicio (paso Número).')}</div></div>
                </div>
              </FlowSection>
            </FlowGrid>
          </div>
        )}

        {step === 4 && (
          <div className="anim-in">
            {lineChip}
            <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 mb-1">
                  <h3 className="text-[16px] font-bold tracking-tight-2 text-text-1 m-0">{L('Select Verizon Plan', 'Seleccionar Plan Verizon')}</h3>
                  {simType === 'esim' && esimPill}
                </div>
                <div className="text-[12px] text-text-2">{L('Plans and pricing from retrievePricePlans for this device/line.', 'Planes y precios de retrievePricePlans para este equipo/línea.')}</div>
              </div>
            </div>
            <div className="mb-4">
              <div className="rounded-xl border border-border-soft bg-surface-2 px-4 py-3 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-qp-yellow/15 text-[#8A6A00] grid place-items-center flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{Icon.card}</span></span>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-bold uppercase tracking-[0.06em] text-text-1">{L('Enroll in AutoPay?', '¿Inscribirse en AutoPay?')}</div>
                  <div className="text-[12px] text-text-2 mt-0.5">{L(`Save up to $${maxAutoPay}/mo on every plan below.`, `Ahorre hasta $${maxAutoPay}/mes en cada plan.`)}</div>
                </div>
                <span className="flex-shrink-0 inline-flex">{React.createElement(window.QpayDesignSystem_d083ea.VToggleSwitch, { modelValue: autoPay, onChange: setAutoPay, ariaLabel: L('Enroll in AutoPay', 'Inscribirse en AutoPay') })}</span>
              </div>

            </div>
            <div className="grid grid-cols-3 gap-3 items-stretch">
              {VZ_ACTIVATION_PLANS.map(p => (
                <VZPlanCard key={p.planId} p={p} autoPay={autoPay} lang={lang} selected={planId === p.planId} onSelect={() => pickPlan(p.planId)} onDetails={() => setDetailsPlanId(p.planId)} />
              ))}
            </div>
            {plan && plan.contracts.length > 1 && (
              <div className="mt-4">
                <FieldLabel>{L('Contract term', 'Plazo del contrato')}</FieldLabel>
                <Seg options={plan.contracts.map(c => ({ value: c.id, label: c.description }))} value={contractId} onChange={setContractId} />
              </div>
            )}
            {plan && <VZAddonsPanel key={plan.planId} lang={lang} addons={addons} setAddons={setAddons} />}
            {plan && <Disclosure className="mt-5" body={dataDisclaimer(carrier.name)} acked={planAck} onAck={setPlanAck} />}
          </div>
        )}

        {step === 5 && (() => {
          const contractLabel = (c) => (!c || /^0\s*Month/i.test(c.description) ? L('No contract', 'Sin contrato') : c.description);
          const planCard = (l, c, idx) => (
            <button type="button" onClick={() => setPlanDetailsLineIdx(idx)} aria-label={L(`Plan details for line ${idx + 1}`, `Detalles del plan de la línea ${idx + 1}`)}
              className="text-left w-full h-full bg-surface-2 border border-border-soft rounded-xl p-4 hover:border-border-strong transition-colors relative">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">Plan</div>
              <div className="text-[15px] font-semibold text-text-1 pr-6">{c.plan.description}</div>
              <div className="text-[11px] text-text-2 mt-1">{[c.plan.planType, c.plan.planId, contractLabel(c.contract), l.autoPay ? 'AutoPay' : null].filter(Boolean).join(' · ')}</div>
              {c.ads.length > 0 && <div className="text-[11px] text-text-2 mt-0.5">+ {c.ads.map(a => a.name).join(', ')}</div>}
              <span className="absolute top-4 right-4 w-4 h-4 inline-flex text-text-2" aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>{Icon.chevronDown}</span>
            </button>
          );
          const numberCard = (l) => (
            l.numberMode === 'port'
              ? <ReviewCard label={L('Number', 'Número')} sub={`Port-in · ZIP ${cust.zipCode}`}><span className="font-mono tabular-nums">{vzFmtPhone(l.port.number)}</span></ReviewCard>
              : <ReviewCard label={L('Number', 'Número')} sub={`New · ZIP ${cust.zipCode}`}>{L('Assigned at activation', 'Asignado al activar')}</ReviewCard>
          );
          const deviceCard = (l) => (
            <div className="bg-surface-2 border border-border-soft rounded-xl p-4 h-full">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{L('Device', 'Equipo')}</span>
                {l.simType === 'esim' && esimPill}
              </div>
              <div className="text-[15px] font-semibold text-text-1 font-mono tabular-nums">{l.deviceId}</div>
              <div className="text-[11px] text-text-2 mt-1 uppercase">{l.deviceUnit ? l.deviceUnit.name : L('Customer device', 'Equipo del cliente')}</div>
              <div className="text-[11px] text-text-2 mt-0.5 font-mono">{l.simType === 'esim' ? L('eSIM · QR printed at checkout', 'eSIM · QR impreso al pagar') : `SIM ${vzFmtIccid(l.iccid)}`}</div>
            </div>
          );
          const editBtn = (onClick, label) => (
            <button type="button" onClick={onClick} aria-label={label} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-surface hover:text-text-1"><span className="w-4 h-4 inline-flex">{Icon.edit}</span></button>
          );
          const customerCard = (
            <div className="bg-surface-2 border border-border-soft rounded-xl p-4 relative">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5">{L('Customer', 'Cliente')}</div>
              <div className="text-[15px] font-semibold text-text-1">{cust.first} {cust.last}</div>
              <div className="text-[11px] text-text-2 mt-1">{[cust.email, vzFmtPhone(cust.phone), `${cust.streetNumber.trim()} ${cust.streetName.trim()}${cust.addressLine2.trim() ? ', ' + cust.addressLine2.trim() : ''}, ${cust.city}, ${cust.state} ${cust.zipCode}`].filter(Boolean).join(' · ')}</div>
              <div className="absolute top-3 right-3">{editBtn(() => setEditCustOpen(true), L('Edit customer info', 'Editar datos del cliente'))}</div>
            </div>
          );
          const carrierCard = <ReviewCard label={L('Carrier', 'Operador')}><CarrierLogo id="verizon" size={40} bare /></ReviewCard>;
          const single = lines.length === 1;
          return (
          <div className="anim-in">
            {single ? (
              <>
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-3">{L('Lines Information', 'Información de Líneas')} (1/{maxLines})</div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-border-soft px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-text-3" aria-hidden="true" />{L('Line', 'Línea')} 1</span>
                {lines[0].simType === 'esim' && esimPill}
                <span className="flex-1" />
                {editBtn(() => editLine(0), L('Edit line 1', 'Editar línea 1'))}
                <button type="button" onClick={() => removeLine(0)} aria-label={L('Remove line 1', 'Eliminar línea 1')} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red"><span className="w-4 h-4 inline-flex">{Icon.trash}</span></button>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                {carrierCard}
                {planCard(lines[0], lineCalcs[0], 0)}
                {numberCard(lines[0])}
                {deviceCard(lines[0])}
              </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 mb-3">{carrierCard}{customerCard}</div>
                <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mt-5 mb-3">{L('Lines Information', 'Información de Líneas')} ({lines.length}/{maxLines})</div>
                <div className="space-y-3 mb-5">
                  {lines.map((l, idx) => (
                    <div key={l.id} className="border border-border-soft rounded-xl p-3 bg-surface">
                      <div className="flex items-center gap-2 px-1 pb-2.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-border-soft px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-text-3" aria-hidden="true" />{L('Line', 'Línea')} {idx + 1}</span>
                        {l.simType === 'esim' && esimPill}
                        <span className="flex-1" />
                        <span className="text-[12px] font-mono tabular-nums text-text-2 mr-1">${lineCalcs[idx].price.toFixed(2)}</span>
                        {editBtn(() => editLine(idx), L(`Edit line ${idx + 1}`, `Editar línea ${idx + 1}`))}
                        <button type="button" onClick={() => removeLine(idx)} aria-label={L(`Remove line ${idx + 1}`, `Eliminar línea ${idx + 1}`)} className="w-8 h-8 grid place-items-center rounded-lg text-text-2 hover:bg-qp-red/10 hover:text-qp-red"><span className="w-4 h-4 inline-flex">{Icon.trash}</span></button>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {planCard(l, lineCalcs[idx], idx)}
                        {numberCard(l)}
                        {deviceCard(l)}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {single && <div className="mb-3">{customerCard}</div>}

            <div className="bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5 mt-3">
              {lines.map((l, idx) => { const c = lineCalcs[idx]; return (
                <React.Fragment key={l.id}>
                  <Row label={`${single ? '' : L(`Line ${idx + 1} · `, `Línea ${idx + 1} · `)}${c.plan.description}`} value={`$${c.base.toFixed(2)}`} />
                  {c.ads.map(a => <Row key={a.id} label={`${single ? '' : L(`Line ${idx + 1} · `, `Línea ${idx + 1} · `)}${a.name}`} value={`$${a.price.toFixed(2)}`} />)}
                </React.Fragment>
              ); })}
              <Row label={`${L('Carrier fees', 'Cargos del operador')}${lines.length > 1 ? ` (${lines.length} × $${carrierFee.toFixed(2)})` : ''}`} value={`$${feesTotal.toFixed(2)}`} />
              <Row label={L('Tax', 'Impuesto')} value={`$${tax.toFixed(2)}`} />
              <div className="pt-2.5 mt-1 border-t border-border-soft"><Row label={L('Due today', 'A pagar hoy')} value={`$${total.toFixed(2)}`} big /></div>
            </div>
            <Disclosure review acked={reviewAck} onAck={setReviewAck} terms onTerms={() => setTermsOpen(true)} className="mt-3" />
          </div>
          );
        })()}

        <FlowFooter>
          {step === 1 && backBtn(lines.length > 0 ? () => { resetLineFields(); setEditIdx(null); setStep(5); } : onCancel)}
          {step === 2 && backBtn(() => setStep(1))}
          {step === 3 && backBtn(lines.length > 0 ? () => setStep(5) : () => setStep(2))}
          {step === 4 && backBtn(() => setStep(custDone ? 2 : 3))}
          {step === 5 && backBtn(() => editLine(lines.length - 1, 4))}
          <div className="flex-1" />
          {step === 1 && <BtnPrimary disabled={!canNext} onClick={() => setStep(2)}>{tr.continue}</BtnPrimary>}
          {step === 2 && <BtnPrimary disabled={!canNext} onClick={() => setStep(custDone ? 4 : 3)}>{tr.continue}</BtnPrimary>}
          {step === 3 && <BtnPrimary disabled={!canNext} onClick={() => setStep(lines.length > 0 ? 5 : 4)}>{lines.length > 0 ? L('Save & return to Review', 'Guardar y volver a Revisar') : tr.continue}</BtnPrimary>}
          {step === 4 && <BtnPrimary disabled={!canNext} onClick={() => { commitCurrentLine(); setStep(5); }}>{L('Review', 'Revisar')}</BtnPrimary>}
          {step === 5 && (
            <ALNeg onClick={() => setAddLineAsk(true)}><span className="w-4 h-4 inline-flex">{Icon.plus}</span>{L('Add Additional Line', 'Agregar Línea Adicional')}</ALNeg>
          )}
          {step === 5 && (
            <BtnPrimary disabled={!reviewAck || submitting || lines.length === 0} onClick={submitOrder}>
              {submitting ? L('Submitting order…', 'Enviando pedido…') : `${L('Submit order', 'Enviar pedido')} · $${total.toFixed(2)}`}
            </BtnPrimary>
          )}
        </FlowFooter>
      </FlowCard>

      {addLineAsk && (
        <div className="absolute inset-0 z-50 grid place-items-center anim-in">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAddLineAsk(false)} />
          <div role="alertdialog" aria-modal="true" aria-labelledby="vz-al-ask" className="relative w-[440px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
            <div className="flex items-center gap-3 px-6 h-14 border-b border-border-soft">
              <span className="w-8 h-8 rounded-lg grid place-items-center text-qp-moss flex-shrink-0 bg-qp-moss/10"><span className="w-[18px] h-[18px] inline-flex">{Icon.plus}</span></span>
              <h3 id="vz-al-ask" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{L('Add another line?', '¿Agregar otra línea?')}</h3>
              <button type="button" onClick={() => setAddLineAsk(false)} aria-label={L('Close', 'Cerrar')} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0 -mr-1.5"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
            </div>
            <div className="px-6 py-5">
              <p className="text-[13px] text-text-2 m-0" style={{ textWrap: 'pretty' }}>{L('Continue to add another line to this order, or submit the order with the lines you’ve already added.', 'Continúe para agregar otra línea a este pedido, o envíe el pedido con las líneas que ya agregó.')}</p>
              <div className="mt-3 text-[11.5px] text-text-3">{L(`${lines.length} of ${maxLines} lines added · all lines share this customer and account PIN.`, `${lines.length} de ${maxLines} líneas agregadas · todas comparten este cliente y PIN.`)}</div>
            </div>
            <div className="px-6 pb-5 flex justify-end gap-2.5">
              <ALNeg onClick={() => { setAddLineAsk(false); addAdditionalLine(); }}>{L('Continue adding line', 'Continuar agregando línea')}</ALNeg>
              <BtnPrimary autoFocus disabled={!reviewAck || submitting} onClick={() => { setAddLineAsk(false); submitOrder(); }}>{L('Submit order', 'Enviar pedido')}</BtnPrimary>
            </div>
          </div>
        </div>
      )}

      {removeConfirmIdx !== null && (
        <div className="absolute inset-0 z-50 grid place-items-center anim-in">
          <div className="absolute inset-0 bg-black/40" onClick={() => setRemoveConfirmIdx(null)} />
          <div role="alertdialog" aria-modal="true" aria-labelledby="vz-rm-last" className="relative w-[420px] max-w-[90%] bg-surface border border-border-soft rounded-2xl shadow-qp-lg overflow-hidden">
            <div className="px-6 pt-5">
              <h3 id="vz-rm-last" className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">{L('Remove last line', 'Eliminar la última línea')}</h3>
              <p className="text-[13px] text-text-2 mt-2 mb-0">{L('This will remove the only line on this order and start the device step again. Continue?', 'Esto eliminará la única línea de este pedido y volverá al paso del equipo. ¿Continuar?')}</p>
            </div>
            <div className="px-6 py-5 flex justify-end gap-2.5">
              <BtnGhost onClick={() => setRemoveConfirmIdx(null)} className="border border-border-strong">{L('Cancel', 'Cancelar')}</BtnGhost>
              <BtnPrimary onClick={confirmRemoveLast}>{L('Remove line', 'Eliminar línea')}</BtnPrimary>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="absolute top-5 right-5 z-[70] anim-toast">
          {React.createElement(window.QpayDesignSystem_d083ea.VToast, { severity: 'danger', summary: toast, onClose: () => setToast(null) })}
        </div>
      )}

      {termsOpen && <VZTermsDrawer lang={lang} onClose={() => setTermsOpen(false)}
        onAgree={() => { setReviewAck(true); setTermsOpen(false); }} onDecline={() => { setReviewAck(false); setTermsOpen(false); }} />}
      {editCustOpen && <VZEditCustomerModal lang={lang} cust={cust} onClose={() => setEditCustOpen(false)} onSave={(d) => { setCust(d); setEditCustOpen(false); }} />}
      {planDetailsLineIdx !== null && lines[planDetailsLineIdx] && (() => { const l = lines[planDetailsLineIdx]; const dp = VZ_ACTIVATION_PLANS.find(p => p.planId === l.planId); return (
        <VZPlanDrawer p={dp} autoPay={l.autoPay} lang={lang} isSelected onClose={() => setPlanDetailsLineIdx(null)} onSelect={() => setPlanDetailsLineIdx(null)} />
      ); })()}

      {detailsPlanId && (() => { const dp = VZ_ACTIVATION_PLANS.find(p => p.planId === detailsPlanId); return (
        <VZPlanDrawer p={dp} autoPay={autoPay} lang={lang} isSelected={planId === detailsPlanId}
          onClose={() => setDetailsPlanId(null)} onSelect={() => { pickPlan(dp.planId); setDetailsPlanId(null); }} />
      ); })()}

      <VZTwPanel lang={lang} title={L('Verizon demo', 'Demo Verizon')}>
        <GenTwRow title={L('Device check', 'Verificación del equipo')} hint={L('Result shown once the 15-digit IMEI is entered.', 'Resultado al ingresar el IMEI de 15 dígitos.')}>
          <Seg fullWidth value={tw.deviceCompat} onChange={v => setTw('deviceCompat', v)} options={[{ value: 'compatible', label: L('Compatible', 'Compatible') }, { value: 'incompatible', label: L('Not compatible', 'No compatible') }]} />
        </GenTwRow>
      </VZTwPanel>
    </div>
  );
}

window.VerizonActivation = VerizonActivation;
