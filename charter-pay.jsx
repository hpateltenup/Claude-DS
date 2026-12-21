// Spectrum — Quick Pay (bill payment for a Spectrum home account). Same shape as Ultra Quick Pay:
// 1 CARRIER · 2 ACCOUNT (account ×2 + name + ZIP → Look up) · 3 PAY · 4 REVIEW → Add to cart.
// Only the account goes to the lookup API; ZIP + name ride along in the payment request.
// Checkout (payment type, submit, receipt) runs in the shared PayDrawer.

const CHR_DEFAULTS = { lookup: 'range', fee: '4.00', payment: 'success', receipt: 'success' };
const CHR_KEY = 'charter-demo';
const chrRead = () => { try { return { ...CHR_DEFAULTS, ...JSON.parse(localStorage.getItem(CHR_KEY) || '{}') }; } catch { return { ...CHR_DEFAULTS }; } };
function useChrDemo() {
  const [d, setD] = React.useState(chrRead);
  React.useEffect(() => { const f = () => setD(chrRead()); window.addEventListener('chr-demo', f); return () => window.removeEventListener('chr-demo', f); }, []);
  const set = (k, v) => { const n = { ...chrRead(), [k]: v }; localStorage.setItem(CHR_KEY, JSON.stringify(n)); window.dispatchEvent(new Event('chr-demo')); };
  return [d, set];
}
// Brand setup (GET brand/…). brandId / countryId / serviceName from the client reference; op ids are demo.
const CHR_BRAND = { brandId: 879, countryId: 1, lookupOpId: 8791, makePaymentOpId: 8792, serviceName: 'Spectrum Bill Payment' };
// Range product = real response (name arrives with a leading space; trimmed on display).
const chrProduct = (kind, fee) => kind === 'fixed'
  ? { productCode: 'SPEC-FX-7999', carrierProductCode: 'SPECFX', productID: 9102, name: 'Spectrum Payment $79.99', minValue: 79.99, maxValue: 79.99, fee, countryID: 1 }
  : { productCode: 'SPEC-IV', carrierProductCode: 'SPECIV', productID: 9101, name: ' Spectrum Internet Video', minValue: 0, maxValue: 1000, fee, countryID: 1 };
const CHR_ACCOUNTS = {
  '2222222222222222': { lookup: 'range' },
  '3333444455556666': { lookup: 'fixed' },
  '9999000011112222': { lookup: 'none' },
  '0000000000000000': { lookup: 'errDetail' },
};
const CHR_DEMO_ACCOUNTS = [
  ['2222222222222222|33186|Elias|Chamoun', 'Real data · Spectrum Internet Video · Elias Chamoun', 'Datos reales · Spectrum Internet Video · Elias Chamoun'],
  ['3333444455556666|10001|John|Park', 'Fixed · Spectrum Payment $79.99 · John Park', 'Fijo · Spectrum Payment $79.99 · John Park'],
  ['9999000011112222|90210|Lena|Vargas', 'No payment options · Lena Vargas', 'Sin opciones de pago · Lena Vargas'],
  ['0000000000000000|00000|Test|Error', 'Account not found · Test Error', 'Cuenta no encontrada · Test Error'],
];
// Demo of GET order/{brandId}/{LookupOpId}/{countryId}/lookup/{account}. Listed demo accounts have a fixed result; others follow the tweak.
function chrLookupDemo(account, demo) {
  const mode = (CHR_ACCOUNTS[account] || {}).lookup || demo.lookup;
  const fee = Number(demo.fee);
  if (mode === 'errDetail') return { ok: false, detail: 'Account not found' };
  if (mode === 'errNone') return { ok: false, detail: '' };
  if (mode === 'network') return { ok: false, network: true };
  if (mode === 'denied') return { ok: false, status: 403 };
  if (mode === 'setup') return { ok: false, setup: true };
  const products = mode === 'none' ? [] : mode === 'fixed' ? [chrProduct('fixed', fee)] : mode === 'two' ? [chrProduct('range', fee), chrProduct('fixed', fee)] : [chrProduct('range', fee)];
  return { ok: true, data: { accountId: account, eligibleProducts: products.filter(p => p.countryID === CHR_BRAND.countryId).map(p => ({ ...p, name: p.name.trim() })) } };
}
const chrMoney = (n) => '$' + Number(n || 0).toFixed(2);
const chrFmt = (v) => v.replace(/(\d{4})(?=\d)/g, '$1 ');
const CHR_NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/;

function CharterPay({ tr, lang, setLang, items = [], onCancel, onChangeCarrier, onAdd, onOpenCart }) {
  const L = (en, es) => (lang === 'es' ? es : en);
  const [demo, setDemo] = useChrDemo();
  const { VToast, VLoader } = window.QpayDesignSystem_d083ea || {};
  const [toast, setToast] = React.useState(null);
  const showToast = (t) => { setToast(t); clearTimeout(window.__chrToast); window.__chrToast = setTimeout(() => setToast(null), 5000); };
  const [busy, setBusy] = React.useState(null);
  const [stage, setStage] = React.useState('account');
  const [acct, setAcct] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [f, setF] = React.useState({ zip: '', first: '', last: '' });
  const [touched, setTouched] = React.useState({});
  const [result, setResult] = React.useState(null); // { account, found | noProducts | error | network | setup }
  const [denied, setDenied] = React.useState(false);
  const [productIdx, setProductIdx] = React.useState(null);
  const [amount, setAmount] = React.useState('');
  const [amountMode, setAmountMode] = React.useState('custom');
  const [ack, setAck] = React.useState(false);
  const otherRef = React.useRef(null);

  const bothComplete = acct.length === 16 && confirm.length === 16;
  const match = bothComplete && acct === confirm;
  const mismatch = bothComplete && acct !== confirm;
  const res = match && result && result.account === acct ? result : null;
  const found = res && res.found ? res.found : null;
  const step = denied ? 1 : stage === 'review' ? 4 : stage === 'pay' ? 3 : 2;

  const nameErr = (v, which) => {
    const F = which === 'first' ? L('First Name', 'Nombre') : L('Last Name', 'Apellido');
    if (!v) return L(`${F} is required`, `${F} es obligatorio`);
    if (!v.trim()) return L(`${F} cannot be empty or contain only spaces`, `${F} no puede estar vacío ni contener solo espacios`);
    if (v.trim().length < 2) return L(`${F} must be at least 2 characters long`, `${F} debe tener al menos 2 caracteres`);
    if (!CHR_NAME_RE.test(v.trim())) return L(`${F} can only contain letters, spaces, hyphens, and apostrophes`, `${F} solo puede contener letras, espacios, guiones y apóstrofes`);
    return '';
  };
  const errs = {
    zip: !f.zip ? L('ZIP Code is required', 'El código postal es obligatorio') : f.zip.length !== 5 ? L('ZIP Code must be exactly 5 digits', 'El código postal debe tener exactamente 5 dígitos') : !/^\d+$/.test(f.zip) ? L('ZIP Code must contain only numbers', 'El código postal solo debe contener números') : '',
    first: nameErr(f.first, 'first'),
    last: nameErr(f.last, 'last'),
  };
  const showErr = (k) => (touched[k] || f[k]) && errs[k];
  const acctErr = !acct ? L('Account Number is required', 'El número de cuenta es obligatorio') : acct.length !== 16 ? L('Account number needs to be 16 digits long', 'El número de cuenta debe tener 16 dígitos') : '';
  const formOk = match && !acctErr && Object.values(errs).every(e => !e);
  const canContinue = !!found && found.products.length > 0 && formOk;

  const resetPay = () => { setProductIdx(null); setAmount(''); setAmountMode('custom'); setAck(false); };
  const resetAll = () => { setAcct(''); setConfirm(''); setF({ zip: '', first: '', last: '' }); setTouched({}); setResult(null); setDenied(false); resetPay(); setStage('account'); };
  const pickProduct = (i, list) => {
    const p = list[i];
    setProductIdx(i); setAck(false);
    if (p.minValue === p.maxValue) { setAmount(p.minValue.toFixed(2)); setAmountMode('fixed'); }
    else { setAmount(''); setAmountMode('custom'); }
  };
  const applyLookup = (account, keepStage) => {
    const r = chrLookupDemo(account, demo);
    resetPay(); setDenied(false);
    if (!r.ok) {
      setStage('account');
      if (r.status === 403) { setDenied(true); setResult({ account }); return; }
      setResult({ account, setup: !!r.setup, network: !!r.network, error: !r.setup && !r.network ? (r.detail || L('An unknown error occurred', 'Ocurrió un error desconocido')) : null });
      return;
    }
    const products = r.data.eligibleProducts;
    if (!products.length) { setStage('account'); setResult({ account, noProducts: true }); return; }
    setResult({ account, found: { accountId: r.data.accountId, products } });
    if (products.length === 1) pickProduct(0, products);
    if (!keepStage) setStage('account');
  };
  const lookup = () => {
    if (!formOk || busy) return;
    setBusy(L('Looking up account...Please wait', 'Buscando cuenta...Por favor espere'));
    setTimeout(() => { setBusy(null); applyLookup(acct); }, 800);
  };
  React.useEffect(() => {
    setBusy(L('Getting Brand info...Please wait', 'Obteniendo información de la marca...Por favor espere'));
    const t0 = setTimeout(() => setBusy(null), 700);
    return () => clearTimeout(t0);
  }, []);
  // Tweaks apply instantly to an account that was already looked up.
  const firstTw = React.useRef(true);
  React.useEffect(() => {
    if (firstTw.current) { firstTw.current = false; return; }
    if (match && result && result.account === acct) applyLookup(acct, true);
  }, [demo.lookup, demo.fee]);

  // Any edit clears the lookup and everything after it (legacy).
  const setField = (k, v) => {
    const clean = k === 'acct' || k === 'confirm' ? v.replace(/\D/g, '').slice(0, 16) : k === 'zip' ? v.replace(/\D/g, '').slice(0, 5) : v;
    if (k === 'acct') setAcct(clean); else if (k === 'confirm') setConfirm(clean); else setF(x => ({ ...x, [k]: clean }));
    setResult(null); setDenied(false); resetPay();
  };
  const goPay = () => { if (!canContinue) return; setStage('pay'); setAck(false); if (found.products.length === 1 && productIdx == null) pickProduct(0, found.products); };
  const onAccountKey = (e) => {
    if (e.key !== 'Enter') return;
    if (found) { goPay(); e.preventDefault(); } else if (formOk) { lookup(); e.preventDefault(); }
  };
  // Range product: legacy starts empty — focus "Other amount" when PAY opens or the product changes.
  React.useEffect(() => { if (step === 3 && amountMode === 'custom' && otherRef.current) otherRef.current.focus(); }, [step, productIdx]);

  const product = found && productIdx != null ? found.products[productIdx] : null;
  const fixed = product && product.minValue === product.maxValue;
  const amtNum = parseFloat(amount);
  const amtErr = product && !fixed && amount !== '' && (isNaN(amtNum) || amtNum <= 0 || amtNum < product.minValue || amtNum > product.maxValue)
    ? L(`Value must be between ${product.minValue} and ${product.maxValue}.`, `El valor debe estar entre ${product.minValue} y ${product.maxValue}.`) : '';
  const amtOk = !!product && amount !== '' && !amtErr && amtNum > 0;
  const fee = product ? Number(product.fee) : 0;
  const total = amtOk ? +(amtNum + fee).toFixed(2) : 0;

  const add = () => {
    if (!ack || !(total > 0)) return;
    if (items.some(it => it.meta && it.meta.charter && it.meta.charter.account === found.accountId && it.meta.charter.product.productCode === product.productCode)) {
      showToast({ severity: 'error', summary: L(`The item '${product.name}' is already in your shopping cart. Please complete the current transaction or remove the item before adding it again.`, `El artículo '${product.name}' ya está en su carrito. Complete la transacción actual o elimine el artículo antes de agregarlo de nuevo.`) });
      onOpenCart && onOpenCart();
      return;
    }
    const acct = found.accountId, first = f.first.trim(), last = f.last.trim();
    onAdd({
      title: product.name, sub: `Spectrum · ${L('Account', 'Cuenta')} ••${acct.slice(-4)}`, price: total, icon: Icon.refill,
      meta: { carrier: CARRIERS.find(c => c.id === 'charter'), servicePayment: true, skuCode: 'spifd-transaction', carrierSKUTypeID: 3,
        noTax: true, noCarrierFee: true,
        charter: { endpoint: 'order/payment', saleType: 'Service Payment', account: acct, zip: f.zip, amount: amtNum, fee,
          product: { code: product.productCode, productCode: product.productCode, name: product.name, carrierProductCode: product.carrierProductCode, productID: product.productID, min: product.minValue, max: product.maxValue, fee },
          request: {
            BrandInformation: { brandId: CHR_BRAND.brandId, serviceMethodId: CHR_BRAND.makePaymentOpId, brandName: CHR_BRAND.serviceName, countryId: CHR_BRAND.countryId },
            PaymentType: null, ProductCode: product.productCode, ProductName: product.name, Amount: amtNum, ConvenienceFee: fee,
            PhoneNumber: acct, AccountNumber: acct, FirstName: first, LastName: last, ZipCode: f.zip, CarrierProductCode: product.carrierProductCode,
          } } },
    });
    onAdd({ title: `••${acct.slice(-4)}`, sub: L('Account', 'Cuenta'), info: true });
    onAdd({ title: f.zip, sub: L('ZIP Code', 'Código postal'), info: true });
    onAdd({ title: chrMoney(amtNum), sub: L('Payment', 'Pago'), info: true });
    if (fee > 0) onAdd({ title: chrMoney(fee), sub: L('Fee', 'Cargo'), info: true });
  };


  const sub = step === 4 ? L('Read the policy, then add to cart', 'Lea la política y agregue al carrito')
    : step === 3 ? L('Pick the payment option and amount', 'Elija la opción de pago y el monto') : L('Pay an existing Spectrum account', 'Pague una cuenta Spectrum existente');
  const fmtAcct = (v) => v.replace(/(\d{4})(?=\d)/g, '$1 ');
  const lbl = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3';
  const tile = (on) => 'relative p-4 rounded-xl border text-left transition-all ' + (on ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm');
  const redCard = (text) => (
    <div role="alert" className="flex items-start gap-3 rounded-xl border p-3.5 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
      <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
      <p className="text-[13px] font-semibold text-text-1 m-0">{text}</p>
    </div>
  );
  const lookupMsg = res ? (res.error || (res.network ? L('We are having a problem reaching Spectrum. Please try again.', 'Tenemos un problema para comunicarnos con Spectrum. Intente de nuevo.') : res.setup ? L('Spectrum bill pay is not set up for this store.', 'El pago de facturas Spectrum no está configurado para esta tienda.') : null)) : null;
  const policy = [
    L('Payment may take up to 24 hours to post. (This is based on business days, may be more than 24 hours if a weekend or holiday.)', 'El pago puede tardar hasta 24 horas en aplicarse. (Se basa en días hábiles; puede tardar más de 24 horas si es fin de semana o feriado.)'),
    L('If your account is disconnected or suspended, please note payment posting guidelines to the Spectrum Biller which can delay restoral. You may call Spectrum direct or visit a full service Spectrum Store to make payment to avoid delays.', 'Si su cuenta está desconectada o suspendida, tenga en cuenta las normas de aplicación de pagos de Spectrum, que pueden retrasar el restablecimiento. Puede llamar directamente a Spectrum o visitar una tienda Spectrum de servicio completo para pagar y evitar demoras.'),
    <b key="b">{L('Payment is final – it cannot be cancelled or reversed.', 'El pago es definitivo: no se puede cancelar ni revertir.')}</b>,
    L('If any questions or issues with this payment after completes, please visit the store in which it was made.', 'Si tiene preguntas o problemas con este pago después de completarse, visite la tienda donde se realizó.'),
  ];

  return (
    <div>
      <FlowHead onBack={onCancel} title={L('Quick Pay', 'Pago Rápido')} sub={denied ? '' : sub}
        step={step}
        steps={[{ n: 1, label: L('CARRIER', 'OPERADOR') }, { n: 2, label: L('ACCOUNT', 'CUENTA') }, { n: 3, label: L('PAY', 'PAGAR') }, { n: 4, label: L('REVIEW', 'REVISAR') }]}
        carrierId="charter" onChangeCarrier={() => { resetAll(); onChangeCarrier(); }} tr={tr} />

      <FlowCard>
        {denied && (
          <div className="py-12 text-center anim-in">
            <span className="w-16 h-16 mx-auto mb-4 inline-flex text-qp-red">{Icon.warning}</span>
            <div className="text-[22px] font-extrabold tracking-[0.04em] text-qp-red">{L('ACCESS DENIED', 'ACCESO DENEGADO')}</div>
            <p className="text-[14px] text-text-1 font-semibold mt-2 mb-1">{L('You do not have permissions to access this application.', 'No tiene permisos para acceder a esta aplicación.')}</p>
            <p className="text-[13px] text-text-2 m-0">{L('Please contact customer care at 1-866-236-7733 to request permission to the application', 'Comuníquese con atención al cliente al 1-866-236-7733 para solicitar permiso a la aplicación')}</p>
          </div>
        )}

        {!denied && step === 2 && (
          <div className="anim-in" onKeyDown={onAccountKey}>
            <FlowGrid>
              <FlowSection num={1} title={L('Spectrum account', 'Cuenta Spectrum')} sub={L("The 16-digit account number is on the customer's Spectrum bill.", 'El número de cuenta de 16 dígitos está en la factura Spectrum del cliente.')}>
                <div className="flex flex-col gap-3">
                  <div>
                    <FieldLabel>{L('Account number', 'Número de cuenta')}</FieldLabel>
                    <FieldInput mono autoFocus inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012 3456" value={fmtAcct(acct)} aria-invalid={!!((touched.acct || acct) && acctErr) || undefined}
                      onBlur={() => setTouched(t => ({ ...t, acct: true }))} onChange={ev => setField('acct', ev.target.value)} />
                    {(touched.acct || acct) && acctErr && <GenErr>{acctErr}</GenErr>}
                  </div>
                  <div>
                    <FieldLabel>{L('Confirm account number', 'Confirme el número de cuenta')}</FieldLabel>
                    <FieldInput mono inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012 3456" value={fmtAcct(confirm)} aria-invalid={mismatch || undefined}
                      onPaste={ev => ev.preventDefault()} onChange={ev => setField('confirm', ev.target.value)} />
                    {mismatch ? <GenErr>{L("Account numbers don't match", 'Los números de cuenta no coinciden')}</GenErr>
                      : <FieldHint>{L('Re-enter the number to confirm it.', 'Vuelva a ingresar el número para confirmarlo.')}</FieldHint>}
                  </div>
                </div>
              </FlowSection>
              <FlowSection num={2} title={L('Account holder', 'Titular')} sub={L('Name and ZIP on the Spectrum account.', 'Nombre y código postal de la cuenta Spectrum.')}>
                <div className="grid grid-cols-2 gap-2.5">
                  {['first', 'last'].map(k => (
                    <div key={k} className="min-w-0">
                      <FieldLabel>{k === 'first' ? L('First name', 'Nombre') : L('Last name', 'Apellido')}</FieldLabel>
                      <FieldInput autoComplete="off" value={f[k]} aria-invalid={!!showErr(k) || undefined} onBlur={() => setTouched(t => ({ ...t, [k]: true }))} onChange={ev => setField(k, ev.target.value)} />
                      {showErr(k) && <GenErr>{errs[k]}</GenErr>}
                    </div>
                  ))}
                </div>
                <FieldLabel className="mt-3">{L('ZIP code', 'Código postal')}</FieldLabel>
                <FieldInput mono inputMode="numeric" autoComplete="off" placeholder="33186" value={f.zip} aria-invalid={!!showErr('zip') || undefined} onBlur={() => setTouched(t => ({ ...t, zip: true }))} onChange={ev => setField('zip', ev.target.value)} />
                {showErr('zip') && <GenErr>{errs.zip}</GenErr>}
              </FlowSection>
            </FlowGrid>
            {lookupMsg && <div className="mt-5">{redCard(lookupMsg)}</div>}
            {found && (
              <div className="mt-6 anim-in">
                <div className={lbl + ' mb-2.5'}>{L('Matched account', 'Cuenta encontrada')}</div>
                <ChrMatchedCard f={f} acct={found.accountId} L={L} />
              </div>
            )}
            {res && res.noProducts && (
              <div role="status" className="mt-6 rounded-xl border border-dashed border-border-strong bg-surface-2 px-5 py-4 text-center text-[13px] font-semibold text-text-2 anim-in">
                {L('No payment options are available for this account.', 'No hay opciones de pago para esta cuenta.')}
              </div>
            )}
            <FlowFooter>
              <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              {res && res.noProducts
                ? <BtnPrimary onClick={resetAll}>{L('Start again', 'Empezar de nuevo')}</BtnPrimary>
                : found
                  ? <BtnPrimary onClick={goPay}>{L('Continue to payment', 'Continuar al pago')}</BtnPrimary>
                  : <BtnPrimary disabled={!formOk || !!busy} onClick={lookup}><span className="inline-flex items-center gap-2"><span className="w-4 h-4 inline-flex">{Icon.search}</span>{L('Look up account', 'Buscar cuenta')}</span></BtnPrimary>}
            </FlowFooter>
          </div>
        )}

        {!denied && step === 3 && found && (
          <div className="anim-in">
            <div className={lbl + ' mb-2.5'}>{L('Matched account', 'Cuenta encontrada')}</div>
            <ChrMatchedCard f={f} acct={found.accountId} L={L} />

            <div className={lbl + ' mt-6 mb-2.5'}>{L('Product Selection', 'Selección de producto')}</div>
            <div role="radiogroup" aria-label={L('Product Selection', 'Selección de producto')} className="grid grid-cols-3 gap-3 items-stretch max-[900px]:grid-cols-2 max-[520px]:grid-cols-1">
              {found.products.map((p, i) => {
                const sel = productIdx === i, fx = p.minValue === p.maxValue;
                const stats = fx ? [[L('Price', 'Precio'), chrMoney(p.minValue)], [L('Fee', 'Cargo'), chrMoney(p.fee)], [L('Total', 'Total'), chrMoney(p.minValue + Number(p.fee))]] : [[L('Min', 'Mín'), chrMoney(p.minValue)], [L('Max', 'Máx'), chrMoney(p.maxValue)], [L('Fee', 'Cargo'), chrMoney(p.fee)]];
                return (
                  <div key={p.productCode} role="radio" aria-checked={sel} tabIndex={0}
                    onClick={() => pickProduct(i, found.products)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickProduct(i, found.products); } }}
                    className={'relative rounded-2xl border bg-surface overflow-hidden transition-all h-full flex flex-col outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-qp-red ' +
                      (sel ? 'border-qp-red shadow-qp-md ring-1 ring-[rgba(185,35,29,0.40)]' : 'border-border-soft hover:border-border-strong hover:shadow-qp-sm')}>
                    <div className={'flex items-center justify-between gap-2 px-4 py-3 border-b ' + (sel ? 'bg-highlight border-qp-red/30' : 'bg-surface-2 border-border-soft')}>
                      <span className="text-[14px] font-bold tracking-tight-2 text-text-1 min-w-0 leading-snug">{p.name}</span>
                      {fx && (
                        <span className="flex items-baseline gap-0.5 flex-shrink-0">
                          <span className="text-[11px] font-bold text-text-2">$</span>
                          <span className="text-[22px] font-extrabold tracking-tight-3 text-text-1 leading-none tabular-nums">{p.minValue.toFixed(2)}</span>
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex flex-col gap-2 mb-3">
                        <CPFeat>{fx ? L('Fixed price', 'Precio fijo') : L(`Enter any amount up to ${chrMoney(p.maxValue)}`, `Ingrese un monto de hasta ${chrMoney(p.maxValue)}`)}</CPFeat>
                        <CPFeat>{L(`${chrMoney(p.fee)} fee added at checkout`, `Cargo de ${chrMoney(p.fee)} al pagar`)}</CPFeat>
                      </div>
                      <div className="mt-auto pt-3 border-t border-border-soft flex items-center justify-between">
                        {stats.map(([k, v]) => <CPStat key={k} label={k} value={v} />)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {product && !fixed && (
              <div className="anim-in">
                <div className={lbl + ' mt-6 mb-2.5'}>{L('Amount to pay', 'Monto a pagar')}</div>
                <div className="grid grid-cols-4 gap-3 max-[720px]:grid-cols-2">
                  {[product.minValue > 0 && { id: 'min', label: L('Minimum', 'Mínimo'), amt: product.minValue }, { id: 'max', label: L('Maximum', 'Máximo'), amt: product.maxValue }].filter(Boolean).map(o => {
                    const on = amountMode === o.id;
                    return (
                      <button key={o.id} type="button" onClick={() => { setAmount(o.amt.toFixed(2)); setAmountMode(o.id); setAck(false); }} aria-pressed={on} className={tile(on)}>
                        <div className={lbl + ' mb-1'}>{o.label}</div>
                        <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{chrMoney(o.amt)}</div>
                      </button>
                    );
                  })}
                  <label className={'block p-4 rounded-xl border text-left transition-all cursor-text ' + (amountMode === 'custom' ? (amtErr ? 'bg-surface border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'bg-highlight border-qp-red shadow-qp-md') : 'bg-surface border-border-soft hover:border-border-strong')}>
                    <div className={lbl + ' mb-1'}>{L('Other amount', 'Otro monto')}</div>
                    <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                      <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
                      <input ref={otherRef} inputMode="decimal" placeholder="0.00" value={amountMode === 'custom' ? amount : ''} aria-label={L('Other amount', 'Otro monto')} aria-invalid={!!amtErr || undefined}
                        onFocus={() => { if (amountMode !== 'custom') { setAmountMode('custom'); setAmount(''); setAck(false); } }}
                        onBlur={() => { if (amount && !amtErr) setAmount(amtNum.toFixed(2)); }}
                        onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); if (/^\d*(\.\d{0,2})?$/.test(v)) { setAmount(v); setAmountMode('custom'); setAck(false); } }}
                        className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3" />
                    </div>
                  </label>
                </div>
                {amtErr ? <GenErr>{amtErr}</GenErr>
                  : <FieldHint>{(product.minValue > 0 ? `${L('Min amount', 'Monto mínimo')} ${chrMoney(product.minValue)} · ` : '') + `${L('Max amount', 'Monto máximo')} ${chrMoney(product.maxValue)}`}</FieldHint>}
              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={() => setStage('account')}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!amtOk} onClick={() => { setAck(false); setStage('review'); }}>{L('Continue', 'Continuar')}</BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {!denied && step === 4 && found && product && (
          <div className="anim-in">
            <Disclosure
              headLabel={L('Must read out loud to the customer', 'Debe leerse en voz alta al cliente')}
              body={<ul className="m-0 pl-4 list-disc space-y-1">{policy.map((x, i) => <li key={i}>{x}</li>)}</ul>}
              acked={ack} onAck={setAck}
              label={L('Customer agrees and accepts the cancellation policy', 'El cliente acepta la política de cancelación')} />
            <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
              <SPRow label={L('Sale Type', 'Tipo de venta')} value={L('Service Payment', 'Pago de servicio')} />
              <SPRow label={L('Plan Name', 'Nombre del plan')} value={product.name} />
              <SPRow label={L('Payment', 'Pago')} value={chrMoney(amtNum)} />
              <SPRow label={L('Fee', 'Cargo')} value={chrMoney(fee)} />
              <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label={L('Due today', 'Total hoy')} value={chrMoney(total)} big /></div>
            </div>
            <FlowFooter>
              <BtnGhost onClick={() => { setAck(false); setStage('pay'); }}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>{tr.back}</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!ack || !(total > 0)} onClick={add}>{L('Add to cart', 'Agregar al carrito')} · {chrMoney(total)}</BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {busy && VLoader && <VLoader visible message={busy} />}
      {toast && VToast && ReactDOM.createPortal(
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[60] anim-in"><VToast severity={toast.severity} summary={toast.summary} detail={toast.detail} closable onClose={() => setToast(null)} /></div>,
        document.getElementById('stage') || document.body)}

      <GenTwPanel resetLabel={lang === 'es' ? 'Restablecer ajustes' : 'Reset tweaks'} show title={L('Spectrum demo accounts', 'Cuentas demo de Spectrum')} closeLabel={L('Close', 'Cerrar')}>
        <GenTwRow title={L('Demo account', 'Cuenta demo')} hint={L('Fills both account boxes, ZIP and name.', 'Llena ambas cuentas, el código postal y el nombre.')}>
          <GenTwSelect value={CHR_DEMO_ACCOUNTS.some(([v]) => v.startsWith(acct + '|')) && acct === confirm ? CHR_DEMO_ACCOUNTS.find(([v]) => v.startsWith(acct + '|'))[0] : ''}
            onChange={v => { if (!v) { resetAll(); return; } const [a, z, fi, la] = v.split('|'); resetAll(); setAcct(a); setConfirm(a); setF({ zip: z, first: fi, last: la }); }}
            options={[['', L('— Choose —', '— Elija —')], ...CHR_DEMO_ACCOUNTS.map(([v, en, es]) => [v, `${chrFmt(v.split('|')[0])} · ${L(en, es)}`])]} />
        </GenTwRow>
        <GenTwRow title={L('Lookup result (other accounts)', 'Resultado de búsqueda (otras cuentas)')}>
          <GenTwSelect value={demo.lookup} onChange={v => setDemo('lookup', v)} options={[
            ['range', L('Found · 1 range option', 'Encontrada · 1 opción con rango')], ['fixed', L('Found · 1 fixed option', 'Encontrada · 1 opción fija')],
            ['two', L('Found · 2 options', 'Encontrada · 2 opciones')], ['none', L('Found · 0 options', 'Encontrada · 0 opciones')],
            ['errDetail', L('Error with message', 'Error con mensaje')], ['errNone', L('Error without message', 'Error sin mensaje')],
            ['network', L('Network error', 'Error de red')], ['denied', L('Access denied (403)', 'Acceso denegado (403)')], ['setup', L('Store not set up', 'Tienda sin configurar')]]} />
        </GenTwRow>
        <GenTwRow title={L('Fee', 'Cargo')}>
          <Seg fullWidth options={[{ value: '4.00', label: '$4.00' }, { value: '0', label: '$0.00' }]} value={demo.fee} onChange={v => setDemo('fee', v)} />
        </GenTwRow>
        <GenTwRow title="order/payment">
          <GenTwSelect value={demo.payment} onChange={v => setDemo('payment', v)} options={[
            ['success', L('Success', 'Éxito')], ['noCarrier', L('Success without carrier id', 'Éxito sin id del operador')],
            ['errDetail', L('Error with detail', 'Error con detalle')], ['errNone', L('Error without detail', 'Error sin detalle')], ['timeout', L('Timeout (unknown)', 'Tiempo agotado (desconocido)')]]} />
        </GenTwRow>
        <GenTwRow title="order/receipt">
          <Seg fullWidth options={[{ value: 'success', label: L('Success', 'Éxito') }, { value: 'error', label: 'Error' }]} value={demo.receipt} onChange={v => setDemo('receipt', v)} />
        </GenTwRow>
        {setLang && (
          <GenTwRow title={L('Language', 'Idioma')}>
            <Seg fullWidth options={[{ value: 'en', label: 'English' }, { value: 'es', label: 'Español' }]} value={lang} onChange={setLang} />
          </GenTwRow>
        )}
      </GenTwPanel>
    </div>
  );
}
// Matched account — same sage card as Ultra / AT&T Quick Pay. Lookup returns only the account; holder + ZIP are what the agent types.
function ChrMatchedCard({ f, acct, L }) {
  const name = `${f.first.trim()} ${f.last.trim()}`.trim();
  return (
    <div className="rounded-xl border p-5" style={{ background: 'rgba(22,139,106,0.06)', borderColor: 'rgba(22,139,106,0.25)' }}>
      <div className="flex items-center gap-6 flex-wrap">
        <div className={name || f.zip ? 'pr-6 border-r border-qp-sage/20' : ''}>
          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{L('Account', 'Cuenta')}</div>
          <div className="text-[30px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums leading-none whitespace-nowrap">{'••••' + acct.slice(-4)}</div>
        </div>
        {name && <LineCol label={L('Account holder', 'Titular')}>{name.toUpperCase()}</LineCol>}
        {f.zip && <LineCol label={L('ZIP Code', 'Código postal')} mono>{f.zip}</LineCol>}
      </div>
    </div>
  );
}

Object.assign(window, { CharterPay, useChrDemo, chrRead, chrMoney, CHR_BRAND });
