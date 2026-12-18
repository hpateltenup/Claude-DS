// SmartPay lease drawer — 1:1 port of packages/shared/smart-pay/src/components/smart-pay-lease-drawer.vue,
// driven as apps/wq7/invoices/src/components/invoice-lease-drawer.vue drives it. Markup, classes, order and
// states follow the source; only Vue → React syntax changes.

const { VButton, VCheckbox, VDrawer, VMessage } = window.QpayDesignSystem_d083ea;

// VButton doesn't forward DOM props, so clicks are caught on a display:contents wrapper.
function DsBtn(props) {
  // No rest-destructuring here: Babel's shared `_excluded` helper is a global that later scripts overwrite,
  // which leaked onClick/describedBy into VButton (double clicks, unknown-prop warnings).
  const { onClick, describedBy } = props;
  const p = Object.assign({}, props); delete p.onClick; delete p.describedBy;
  const ref = React.useRef(null);
  React.useEffect(() => {
    const b = ref.current && ref.current.querySelector('button');
    if (!b) return;
    if (describedBy) b.setAttribute('aria-describedby', describedBy); else b.removeAttribute('aria-describedby');
    if (p['aria-label']) b.setAttribute('aria-label', p['aria-label']);
  });
  return (
    <span ref={ref} style={{ display: 'contents' }} onClick={() => { if (!p.disabled && !p.loading && onClick) onClick(); }}>
      <VButton {...p} />
    </span>
  );
}

// en-US `smartpay.lease.*`. Keys whose text is not in the spec are left as their key until smartpay.json is supplied.
const LEASE_T = {
  'title': 'SmartPay lease',
  'status-reversed': 'Reversed', 'status-resign': 'Re-sign required', 'status-active': 'Lease active',
  'status-ready': 'Ready to finalize', 'status-pending': 'Pending signature', 'status-approved': 'Approved',
  'standing': 'Customer standing', 'approved-limit': 'Approved limit', 'used': 'Used this sale', 'available': 'Available',
  'pass-through': 'Plan (not from approval)',
  'select-items': 'Select items to lease', 'financed-items': 'Financed items', 'selected-count': '{count} selected',
  'needs-device': 'Requires a leased device', 'unit-breakdown': '{count} \u00d7 {unit} each', 'pre-tax': 'pre-tax',
  'group-pass-through': 'Collected, not leased', 'group-not-eligible': 'Not eligible', 'group-not-eligible-why': 'Paid on the sale, not leased',
  'resign-title': 'Re-signature required', 'resend': 'Re-send',
  'reversed': 'Lease reversed', 'lease-funded': 'Lease funded', 'agreement-signed': 'Agreement signed', 'agreement-sent': 'Agreement sent to customer email / SMS',
  'terms': 'Lease terms', 'payment-schedule': 'Payment schedule', 'collects-today': 'SmartPay due today', 'collects-split': 'First installment {amount} + plan {plan}',
  'send': 'Send lease agreement', 'refresh': 'Check for updates', 'refreshing': 'Checking\u2026',
};
function leaseT(key, params) {
  const k = key.replace('smartpay.lease.', '');
  let s = LEASE_T[k];
  if (s === undefined) return 'smartpay.lease.' + k + (params ? ' ' + JSON.stringify(params) : '');
  if (params) Object.keys(params).forEach(p => { s = s.replace('{' + p + '}', params[p]); });
  return s;
}

const SMART_PAY_ICON = (
  <svg viewBox="-20 -20 552 552" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path fill="#168b6a" d="M256 0c4.6 0 9.2 1 13.4 2.9L457.7 82.8c22 9.3 38.4 31 38.3 57.2c-.5 99.2-41.3 280.7-213.6 363.2c-16.7 8-36.1 8-52.8 0C57.3 420.7 16.5 239.2 16 140c-.1-26.2 16.3-47.9 38.3-57.2L242.7 2.9C246.8 1 251.4 0 256 0z"></path>
    <path fill="#fff" d="M369 209c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0l-111 111-47-47c-9.4-9.4-24.6-9.4-33.9 0s-9.4 24.6 0 33.9l64 64c9.4 9.4 24.6 9.4 33.9 0L369 209z"></path>
  </svg>
);

const spLineUnits = (item) => item.quantity || 1;
const spLineTotal = (item) => +(item.retailPrice * spLineUnits(item)).toFixed(2);

function SmartPayLeaseDrawer(props) {
  const { visible, approvalAmount, available, used, financedTotal, exceeds, eligibleItems, nonEligibleItems, planPassThrough,
    financedKeys, anchored, missingSerial, leaseOriginated, leaseReversed, selectionLocked, lockedKeys, quote, stepIndex,
    agreementSent, requiresResign, busy, errored, errorMessage, onVisible, onToggle, onSend, onRefresh, onResend, onRetry } = props;
  const t = leaseT;
  const fc = invdFmt;

  const editable = stepIndex === 0;
  const selectable = !leaseOriginated && !selectionLocked;
  const financedCount = financedKeys.length;
  const canSend = financedTotal > 0 && !exceeds && !missingSerial && !busy;
  const usedPct = approvalAmount > 0 ? Math.min(100, Math.round((used / approvalAmount) * 100)) : 0;
  const passThrough = Math.max(+(financedTotal - used).toFixed(2), 0);

  const status = leaseReversed ? { key: 'status-reversed', cls: 'bg-red-500/20 text-red-700' }
    : requiresResign ? { key: 'status-resign', cls: 'bg-orange-500/20 text-orange-700' }
    : leaseOriginated ? { key: 'status-active', cls: 'bg-sage-500/12 text-sage-500' }
    : stepIndex >= 2 ? { key: 'status-ready', cls: 'bg-sage-500/12 text-sage-500' }
    : stepIndex === 1 ? { key: 'status-pending', cls: 'bg-yellow-500/20 text-yellow-700' }
    : { key: 'status-approved', cls: 'bg-sage-500/12 text-sage-500' };

  const agreementPanel = leaseReversed ? { icon: 'pi pi-times-circle text-red-500', brand: false, title: 'reversed', desc: 'reversed-desc' }
    : leaseOriginated ? { icon: '', brand: true, title: 'lease-funded', desc: 'lease-funded-desc' }
    : stepIndex >= 2 ? { icon: '', brand: true, title: 'agreement-signed', desc: 'agreement-signed-desc' }
    : { icon: 'pi pi-file text-sage-500', brand: false, title: 'agreement-sent', desc: 'agreement-sent-desc' };

  const isSelected = (key) => financedKeys.includes(key);
  const needsAnchor = (item) => item.itemType === 'accessory' && !anchored && !isSelected(item.key);
  const isLocked = (item) => !selectable || (lockedKeys || []).includes(item.key) || needsAnchor(item);
  const unitBreakdown = (item) => { const u = spLineUnits(item); return u > 1 ? t('unit-breakdown', { count: u, unit: fc(item.retailPrice) }) : null; };

  const quoteStale = (() => {
    if (!quote || leaseOriginated || leaseReversed) return false;
    const priced = new Set(Object.keys(quote.lines));
    const covered = [...eligibleItems.filter(i => financedKeys.includes(i.key)), ...planPassThrough];
    return covered.length !== priced.size || covered.some(i => !priced.has(i.key));
  })();
  const liveQuote = quoteStale ? null : quote;
  const rowTotal = (item) => { const q = liveQuote && liveQuote.lines[item.key]; return fc(q && q.priceWithTax > 0 ? q.priceWithTax : spLineTotal(item)); };
  const rowPreTax = (item) => { const q = liveQuote && liveQuote.lines[item.key]; if (!q || q.priceWithTax <= 0 || q.priceWithTax === q.retailPrice) return null; return fc(q.retailPrice); };

  const terms = (() => {
    const q = liveQuote;
    if (!q) return null;
    const installment = fc(q.installment);
    const schedule = q.term > 0 && q.installment > 0 ? t(q.frequency === 'ThirtyDay' ? 'term-schedule-thirty-day' : 'term-schedule', { term: q.term, amount: installment }) : null;
    const collects = q.collectsToday > 0 ? fc(q.collectsToday) : null;
    const split = collects && q.installment > 0 && q.passThrough > 0 ? t('collects-split', { amount: installment, plan: fc(q.passThrough) }) : null;
    return schedule || collects ? { schedule, collects, split } : null;
  })();

  const header = (
    <div className="flex flex-1 items-center gap-2.5">
      <span className="bg-sage-500/12 text-sage-500 grid h-8 w-8 place-items-center rounded-lg"><i className="pi pi-credit-card text-base"></i></span>
      <span className="text-qp-black flex-1 text-base font-bold">{t('title')}</span>
      <span className={'text-10 rounded-full px-2.5 py-1 font-bold tracking-wide uppercase ' + status.cls}>{t(status.key)}</span>
    </div>
  );

  const footer = (
    <div className="flex flex-col">
      {editable ? <DsBtn label={t('send')} fluid disabled={!canSend} loading={busy} onClick={onSend} />
        : stepIndex === 1 ? <DsBtn label={busy ? t('refreshing') : t('refresh')} fluid icon={<i className="pi pi-refresh"></i>} loading={busy} onClick={onRefresh} /> : null}
    </div>
  );

  return (
    <VDrawer visible={visible} position="right" modal customClass="invd-lease-drawer" header={header} footer={footer} onClose={() => onVisible(false)}>
      <div className="flex flex-col gap-4 py-1">
        <div>
          <p className="text-10 text-surface-500 dark:text-qp-color-gray mb-2 font-bold tracking-wide uppercase">{t('standing')}</p>
          <div className="flex gap-2.5">
            <div className="bg-surface-50 dark:bg-surface-800 flex-1 rounded-xl px-3 py-2.5">
              <p className="text-11 text-surface-500 dark:text-qp-color-gray">{t('approved-limit')}</p>
              <p className="text-qp-black text-15 mt-0.5 font-mono font-bold tabular-nums">{fc(approvalAmount)}</p>
            </div>
            <div className="bg-surface-50 dark:bg-surface-800 flex-1 rounded-xl px-3 py-2.5">
              <p className="text-11 text-surface-500 dark:text-qp-color-gray">{t('used')}</p>
              <p className="text-qp-black text-15 mt-0.5 font-mono font-bold tabular-nums">{fc(used)}</p>
            </div>
            <div className="bg-surface-50 dark:bg-surface-800 flex-1 rounded-xl px-3 py-2.5">
              <p className="text-11 text-surface-500 dark:text-qp-color-gray">{t('available')}</p>
              <p className="text-sage-500 text-15 mt-0.5 font-mono font-bold tabular-nums">{fc(available)}</p>
            </div>
          </div>
          {passThrough > 0 && (
            <div className="text-11 text-surface-500 dark:text-qp-color-gray mt-2 flex items-center justify-between">
              <span>{t('pass-through')}</span>
              <span className="text-qp-black font-mono font-bold tabular-nums">{fc(passThrough)}</span>
            </div>
          )}
          <div className="bg-surface-100 dark:bg-surface-800 mt-3 h-1.5 overflow-hidden rounded-full">
            <div className="bg-sage-500 h-full rounded-full transition-all" style={{ width: usedPct + '%' }}></div>
          </div>
        </div>

        <div>
          <p className="text-10 text-surface-500 dark:text-qp-color-gray mb-1 font-bold tracking-wide uppercase">
            {selectable ? t('select-items') : t('financed-items')}
            {financedCount > 0 && <span className="font-normal"> · {t('selected-count', { count: financedCount })}</span>}
          </p>
          {eligibleItems.map(item => {
            const locked = isLocked(item), sel = isSelected(item.key), ub = unitBreakdown(item), pt = rowPreTax(item);
            return (
              <label key={item.key} className={'border-surface-200 dark:border-surface-700 flex w-full items-start gap-3 border-b py-2.5 text-left ' + (locked ? '' : 'cursor-pointer ') + (locked && !sel ? 'opacity-55' : '')}>
                <VCheckbox severity="success" customClass="mt-0.5 shrink-0" checked={sel} disabled={locked} onChange={() => onToggle(item.key)} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-3">
                    <span className={'text-13 min-w-0 flex-1 truncate font-semibold ' + (sel ? 'text-qp-black' : 'text-surface-500 dark:text-qp-color-gray')}>{item.description}</span>
                    <span className="text-13 text-qp-black shrink-0 font-mono tabular-nums">{rowTotal(item)}</span>
                  </span>
                  {((selectable && needsAnchor(item)) || ub || pt) && (
                    <span className="text-11 text-surface-500 dark:text-qp-color-gray mt-0.5 flex items-baseline gap-3">
                      <span className="min-w-0 flex-1 truncate">{selectable && needsAnchor(item) ? t('needs-device') : ub ? ub : null}</span>
                      {pt && <span className="shrink-0 font-mono tabular-nums">{pt} <span className="font-sans">{t('pre-tax')}</span></span>}
                    </span>
                  )}
                </span>
              </label>
            );
          })}

          {planPassThrough.length > 0 && (
            <>
              <p className="text-10 text-surface-500 dark:text-qp-color-gray mt-4 mb-1 font-bold tracking-wide uppercase">{t('group-pass-through')}</p>
              {planPassThrough.map(item => {
                const pt = rowPreTax(item);
                return (
                  <div key={'pass-' + item.key} className="border-surface-200 dark:border-surface-700 flex items-start gap-3 border-b py-2.5">
                    <i className="pi pi-check-circle text-sage-500 mt-0.5 shrink-0 text-sm"></i>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-3">
                        <span className="text-13 text-qp-black min-w-0 flex-1 truncate font-semibold">{item.description}</span>
                        <span className="text-13 text-qp-black shrink-0 font-mono tabular-nums">{rowTotal(item)}</span>
                      </span>
                      {pt && <span className="text-11 text-surface-500 dark:text-qp-color-gray mt-0.5 flex justify-end font-mono tabular-nums">{pt}<span className="ml-1 font-sans">{t('pre-tax')}</span></span>}
                    </span>
                  </div>
                );
              })}
            </>
          )}

          {nonEligibleItems.length > 0 && (
            <>
              <div className="mt-4 mb-1 flex items-baseline gap-2">
                <span className="text-10 text-surface-500 dark:text-qp-color-gray font-bold tracking-wide uppercase">{t('group-not-eligible')}</span>
                <span className="text-11 text-surface-500 dark:text-qp-color-gray min-w-0 truncate">{t('group-not-eligible-why')}</span>
              </div>
              {nonEligibleItems.map(item => (
                <div key={item.key} className="border-surface-200 dark:border-surface-700 flex items-center gap-3 border-b py-2.5 opacity-55">
                  <VCheckbox disabled customClass="shrink-0" checked={false} />
                  <span className="text-13 text-qp-black min-w-0 flex-1 truncate font-semibold">{item.description}</span>
                  <span className="text-13 text-qp-black shrink-0 font-mono tabular-nums">{fc(spLineTotal(item))}</span>
                </div>
              ))}
            </>
          )}
        </div>

        {exceeds && <VMessage severity="warn" size="small">{t('exceeds')}</VMessage>}
        {missingSerial && <VMessage severity="warn" size="small">{t('missing-serial')}</VMessage>}

        {requiresResign && !leaseReversed ? (
          <div className="flex items-start gap-3 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3.5 py-3">
            <i className="pi pi-exclamation-triangle mt-0.5 text-orange-500"></i>
            <div className="min-w-0 flex-1">
              <p className="text-12 text-qp-black font-bold">{t('resign-title')}</p>
              <p className="text-11 text-surface-500 dark:text-qp-color-gray mt-0.5 leading-relaxed">{t('resign-desc')}</p>
            </div>
            <DsBtn label={t('resend')} severity="orange" size="small" loading={busy} onClick={onResend} />
          </div>
        ) : agreementSent ? (
          <div className="border-surface-300 dark:border-surface-600 rounded-xl border border-dashed px-3.5 py-3">
            <p className="text-13 text-qp-black flex items-center gap-2 font-semibold">
              {agreementPanel.brand ? SMART_PAY_ICON : <i className={agreementPanel.icon}></i>}
              {t(agreementPanel.title)}
            </p>
            <p className="text-11 text-surface-500 dark:text-qp-color-gray mt-1">{t(agreementPanel.desc)}</p>
          </div>
        ) : null}

        {terms && (
          <div className="bg-sage-500/8 border-sage-500/25 rounded-xl border px-3.5 py-3">
            <p className="text-10 text-sage-500 mb-2 font-bold tracking-wide uppercase">{t('terms')}</p>
            {terms.schedule && (
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-12 text-qp-black shrink-0 font-semibold">{t('payment-schedule')}</span>
                <span className="text-12 text-qp-black text-right tabular-nums">{terms.schedule}</span>
              </div>
            )}
            {terms.collects && (
              <div className="border-sage-500/25 mt-2 flex items-baseline justify-between gap-3 border-t pt-2.5">
                <span className="text-13 text-sage-500 font-bold">{t('collects-today')}</span>
                <span className="text-13 text-sage-500 shrink-0 font-mono font-bold tabular-nums">{terms.collects}</span>
              </div>
            )}
            {terms.split && <p className="text-12 text-surface-600 dark:text-qp-color-gray mt-1 text-right font-bold tabular-nums">{terms.split}</p>}
          </div>
        )}

        {errored && (
          <VMessage severity="error" size="small">
            <div className="flex items-center gap-3">
              <span className="flex-1">{t('error')}{errorMessage && <span className="mt-1 block font-normal opacity-90">{errorMessage}</span>}</span>
              <DsBtn label={t('retry')} severity="danger" variant="outlined" size="small" onClick={onRetry} />
            </div>
          </VMessage>
        )}
      </div>
    </VDrawer>
  );
}

// invoice-lease-drawer.vue — maps invoice state onto the presentational drawer's props.
function InvoiceLeaseDrawer({ invoice, locked, visible, onVisible, busy, onToggle, onSend, onResend, onRefresh }) {
  const lease = invoice.smartPayData;
  if (!lease) return null;
  const toRow = (i) => ({ key: String(i.invoiceItemID), description: i.skuDesc, retailPrice: i.unitPrice, quantity: i.quantity, itemType: i.kind });
  const eligibleItems = invoice.items.filter(i => i.financeable === 'eligible').map(toRow);
  const planPassThrough = lease.financedKeys.length ? invoice.items.filter(i => i.financeable === 'pass').map(toRow) : [];
  const nonEligibleItems = invoice.items.filter(i => i.financeable === 'none').map(toRow);
  const anchored = invoice.items.some(i => i.kind === 'device' && lease.financedKeys.includes(String(i.invoiceItemID)));
  const originated = lease.originated, reversed = lease.reversed;
  const stepIndex = originated ? 2 : !lease.agreementSent ? 0 : lease.workflow === 'ready' ? 2 : 1;
  // Mock vendor quote: present once /cart has run (agreement sent).
  let quote = null;
  if (lease.quoted && lease.agreementSent) {
    const lines = {};
    [...eligibleItems.filter(i => lease.financedKeys.includes(i.key)), ...planPassThrough].forEach(i => {
      const r = spLineTotal(i); lines[i.key] = { retailPrice: r, priceWithTax: +(r * 1.0825).toFixed(2) };
    });
    const pass = planPassThrough.reduce((s, i) => s + lines[i.key].priceWithTax, 0);
    const installment = +((invoice.smartPayUsed * 1.6) / 12).toFixed(2);
    quote = { lines, term: 12, frequency: 'ThirtyDay', installment, passThrough: +pass.toFixed(2), collectsToday: +(installment + pass).toFixed(2) };
  }
  return (
    <SmartPayLeaseDrawer visible={visible} onVisible={onVisible}
      approvalAmount={invoice.smartPayApproved} available={invoice.smartPayAvailable} used={invoice.smartPayUsed} financedTotal={invoice.smartPayCovered}
      exceeds={false} eligibleItems={eligibleItems} nonEligibleItems={nonEligibleItems} planPassThrough={planPassThrough} quote={quote}
      financedKeys={lease.financedKeys} lockedKeys={lease.lockedKeys} anchored={anchored} missingSerial={false}
      leaseOriginated={originated} leaseReversed={reversed} selectionLocked={locked || originated}
      stepIndex={stepIndex} agreementSent={lease.agreementSent} requiresResign={lease.requiresResign} busy={busy} errored={false}
      onToggle={onToggle} onSend={onSend} onResend={onResend} onRetry={lease.agreementSent ? onResend : onSend} onRefresh={onRefresh} />
  );
}

Object.assign(window, { DsBtn, SmartPayLeaseDrawer, InvoiceLeaseDrawer, SMART_PAY_ICON });
