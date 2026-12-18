// Transactions — branch transaction log (view / filter / print / cancel).
// Spec: uploads/recent-transactions-design-spec.md. Single screen: filter bar +
// table + cancel dialog + error dialog + toast layer. Business rules preserved:
// server-driven print/cancel eligibility (canPrint/canCancel/wasCancelled),
// re-auth required before cancel, in-place update after cancel (no reload).

const { useState: useTx, useMemo: useMemoTx, useEffect: useEffectTx } = React;

const TX_BRANDS = ['Cricket', 'AT&T', 'AT&T PostPaid', 'Gen Mobile', 'Lyca Mobile', 'Simple Mobile'];
const TX_METHODS = ['Card', 'Cash', 'Tap to Pay', 'QR Pay'];
const TX_TYPES = ['New Activation', 'Refill', 'Bill Pay', 'Upgrade', 'Accessory Sale', 'SmartPay Payment'];
const TX_REASONS = ['Wrong Phone Number', 'Wrong Amount', 'Duplicate Transaction', 'Customer Did Not Pay', 'Free Text'];

const TX_FMT = (n) => {
  // Guard: total may arrive non-string/number/null from the API — never throw.
  const v = typeof n === 'string' ? parseFloat(n) : n;
  const safe = (typeof v === 'number' && !isNaN(v)) ? v : 0;
  return (safe < 0 ? '-$' : '$') + Math.abs(safe).toFixed(2);
};
const TX_IS_NEG = (n) => { const v = typeof n === 'string' ? parseFloat(n) : n; return (typeof v === 'number' && !isNaN(v)) ? v < 0 : false; };
const TX_ISODAY = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const TX_DATE_PARTS = (iso) => {
  const d = new Date(iso);
  return { date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + ' EST' };
};

const TX_TODAY = new Date(2026, 8, 1);

// ── Mock data — field names match the live payload (branch/transactions) ──
const TX_RAW = [
  [90142, 0, '17:12', 'Cricket', 'Unlimited · 55', 'New Activation', 55.0, '772041', 'RT-90142', 'CR-551029', 'M. Alvarez', 'Card', true, true, false],
  [90141, 0, '16:58', 'AT&T', 'Prepaid Unlimited · 50', 'Refill', 50.0, '448820', 'RT-90141', 'ATT-220981', 'J. Park', 'Cash', true, true, false],
  [90140, 0, '16:40', 'Gen Mobile', 'Talk & Text · 25', 'New Activation', 25.0, 'N/A', 'RT-90140', 'GM-330217', 'D. Okafor', 'Tap to Pay', true, false, false],
  [90139, 0, '16:22', 'Simple Mobile', 'Unlimited · 40', 'SmartPay Payment', 49.5, '552310', 'RT-90139', 'SM-119042', 'M. Alvarez', 'Card', false, false, true],
  [90138, 0, '15:59', 'Lyca Mobile', 'Talk & Text · 30', 'Bill Pay', 30.0, '661408', 'RT-90138', 'LY-778120', 'J. Park', 'QR Pay', true, true, false],
  [90137, 0, '15:31', 'AT&T PostPaid', 'Device Financing', 'Upgrade', 89.99, '330927', 'RT-90137', 'ATP-556231', 'D. Okafor', 'Card', true, true, false],
  [90136, 0, '15:02', 'Cricket', 'Accessory · Case', 'Accessory Sale', 24.99, 'N/A', 'RT-90136', 'CR-551030', 'M. Alvarez', 'Cash', true, false, false],
  [90135, 0, '14:40', 'AT&T', 'Refund adjustment', 'Refill', -12.5, '448821', 'RT-90135', 'ATT-220982', 'J. Park', 'Card', false, false, false],
  [90134, 0, '14:11', 'Gen Mobile', 'Unlimited · 45', 'New Activation', 45.0, '774920', 'RT-90134', 'GM-330218', 'D. Okafor', 'Tap to Pay', true, true, false],
  [90133, 0, '13:47', 'Simple Mobile', 'Unlimited · 40', 'Refill', 40.0, '552311', 'RT-90133', 'SM-119043', 'M. Alvarez', 'Card', true, true, false],
  [90132, 0, '13:20', 'AT&T', 'Prepaid Unlimited · 50', 'New Activation', 50.0, '448822', 'RT-90132', 'ATT-220983', 'J. Park', 'Cash', true, true, true],
  [90131, 0, '12:55', 'Lyca Mobile', 'Talk & Text · 30', 'New Activation', 30.0, '661409', 'RT-90131', 'LY-778121', 'D. Okafor', 'Card', true, true, false],
  [90130, 0, '12:10', 'Cricket', 'Unlimited · 55', 'Refill', 55.0, '772042', 'RT-90130', 'CR-551031', 'M. Alvarez', 'QR Pay', true, true, false],
  [90129, 0, '11:44', 'AT&T PostPaid', 'MDN Change', 'Upgrade', 0.0, '330928', 'RT-90129', 'ATP-556232', 'J. Park', 'Card', true, false, false],
  [90128, 0, '10:58', 'Gen Mobile', 'Accessory · Charger', 'Accessory Sale', 14.99, 'N/A', 'RT-90128', 'GM-330219', 'D. Okafor', 'Cash', true, true, false],
  [90127, 0, '09:30', 'Simple Mobile', 'Unlimited · 40', 'Bill Pay', 40.0, '552312', 'RT-90127', 'SM-119044', 'M. Alvarez', 'Tap to Pay', true, true, false],
  [90126, 1, '17:20', 'AT&T', 'Prepaid Unlimited · 50', 'Refill', 50.0, '448823', 'RT-90126', 'ATT-220984', 'J. Park', 'Card', true, true, false],
  [90125, 1, '16:05', 'Cricket', 'Unlimited · 55', 'New Activation', 55.0, '772043', 'RT-90125', 'CR-551032', 'D. Okafor', 'Cash', true, true, false],
  [90124, 1, '14:48', 'Lyca Mobile', 'Talk & Text · 30', 'Refill', 30.0, '661410', 'RT-90124', 'LY-778122', 'M. Alvarez', 'Card', true, true, true],
  [90123, 1, '11:33', 'Gen Mobile', 'Unlimited · 45', 'New Activation', 45.0, '774921', 'RT-90123', 'GM-330220', 'J. Park', 'QR Pay', true, false, false],
  [90122, 2, '15:10', 'AT&T PostPaid', 'Device Financing', 'SmartPay Payment', 62.75, '330929', 'RT-90122', 'ATP-556233', 'D. Okafor', 'Card', true, true, false],
  [90121, 2, '12:22', 'Simple Mobile', 'Unlimited · 40', 'New Activation', 40.0, '552313', 'RT-90121', 'SM-119045', 'M. Alvarez', 'Cash', true, true, false],
  [90120, 3, '16:47', 'Cricket', 'Accessory · Screen protector', 'Accessory Sale', 9.99, 'N/A', 'RT-90120', 'CR-551033', 'J. Park', 'Tap to Pay', true, false, false],
  [90119, 3, '10:15', 'AT&T', 'Prepaid Unlimited · 50', 'Bill Pay', 50.0, '448824', 'RT-90119', 'ATT-220985', 'D. Okafor', 'Card', true, true, false],
  // ── Last month ──
  [90118, 5, '17:02', 'Simple Mobile', 'Unlimited · 40', 'Refill', 40.0, '552314', 'RT-90118', 'SM-119046', 'M. Alvarez', 'Card', true, true, false],
  [90117, 5, '11:40', 'Gen Mobile', 'Accessory · Case', 'Accessory Sale', 19.99, 'N/A', 'RT-90117', 'GM-330221', 'J. Park', 'Cash', true, false, false],
  [90116, 7, '16:15', 'Cricket', 'Unlimited · 55', 'New Activation', 55.0, '772044', 'RT-90116', 'CR-551034', 'D. Okafor', 'Tap to Pay', true, true, false],
  [90115, 7, '09:52', 'AT&T PostPaid', 'Device Financing', 'SmartPay Payment', 71.25, '330930', 'RT-90115', 'ATP-556234', 'M. Alvarez', 'Card', true, true, true],
  [90114, 9, '14:28', 'Lyca Mobile', 'Talk & Text · 30', 'Refill', 30.0, '661411', 'RT-90114', 'LY-778123', 'J. Park', 'QR Pay', true, true, false],
  [90113, 9, '08:44', 'AT&T', 'Prepaid Unlimited · 50', 'New Activation', 50.0, '448825', 'RT-90113', 'ATT-220986', 'D. Okafor', 'Cash', true, false, false],
  [90112, 11, '17:33', 'Simple Mobile', 'Unlimited · 40', 'Bill Pay', 40.0, '552315', 'RT-90112', 'SM-119047', 'M. Alvarez', 'Card', true, true, false],
  [90111, 11, '10:05', 'Cricket', 'Refund adjustment', 'Refill', -8.25, '772045', 'RT-90111', 'CR-551035', 'J. Park', 'Card', false, false, false],
  [90110, 14, '15:47', 'Gen Mobile', 'Unlimited · 45', 'New Activation', 45.0, '774922', 'RT-90110', 'GM-330222', 'D. Okafor', 'Tap to Pay', true, true, false],
  [90109, 14, '09:12', 'AT&T', 'Accessory · Charger', 'Accessory Sale', 17.99, 'N/A', 'RT-90109', 'ATT-220987', 'M. Alvarez', 'Cash', true, false, false],
  [90108, 16, '16:38', 'AT&T PostPaid', 'MDN Change', 'Upgrade', 0.0, '330931', 'RT-90108', 'ATP-556235', 'J. Park', 'Card', true, false, false],
  [90107, 16, '11:20', 'Lyca Mobile', 'Talk & Text · 30', 'New Activation', 30.0, '661412', 'RT-90107', 'LY-778124', 'D. Okafor', 'Cash', true, true, false],
  [90106, 19, '17:55', 'Simple Mobile', 'Unlimited · 40', 'SmartPay Payment', 49.5, '552316', 'RT-90106', 'SM-119048', 'M. Alvarez', 'Card', true, true, false],
  [90105, 19, '08:30', 'Cricket', 'Unlimited · 55', 'Refill', 55.0, '772046', 'RT-90105', 'CR-551036', 'J. Park', 'QR Pay', true, true, false],
  [90104, 22, '14:02', 'AT&T', 'Prepaid Unlimited · 50', 'Bill Pay', 50.0, '448826', 'RT-90104', 'ATT-220988', 'D. Okafor', 'Card', true, true, true],
  [90103, 22, '09:47', 'Gen Mobile', 'Talk & Text · 25', 'New Activation', 25.0, 'N/A', 'RT-90103', 'GM-330223', 'M. Alvarez', 'Tap to Pay', true, false, false],
  [90102, 24, '16:10', 'AT&T PostPaid', 'Device Financing', 'Upgrade', 94.5, '330932', 'RT-90102', 'ATP-556236', 'J. Park', 'Card', true, true, false],
  [90101, 24, '10:36', 'Lyca Mobile', 'Accessory · SIM kit', 'Accessory Sale', 4.99, 'N/A', 'RT-90101', 'LY-778125', 'D. Okafor', 'Cash', true, false, false],
  [90100, 26, '15:18', 'Simple Mobile', 'Unlimited · 40', 'Refill', 40.0, '552317', 'RT-90100', 'SM-119049', 'M. Alvarez', 'Card', true, true, false],
  [90099, 26, '09:02', 'Cricket', 'Unlimited · 55', 'New Activation', 55.0, '772047', 'RT-90099', 'CR-551037', 'J. Park', 'Tap to Pay', true, true, false],
  [90098, 28, '17:41', 'AT&T', 'Prepaid Unlimited · 50', 'New Activation', 50.0, '448827', 'RT-90098', 'ATT-220989', 'D. Okafor', 'Cash', true, true, false],
  [90097, 28, '12:15', 'Gen Mobile', 'Unlimited · 45', 'Refill', 45.0, '774923', 'RT-90097', 'GM-330224', 'M. Alvarez', 'Card', true, true, false],
  [90096, 29, '16:52', 'AT&T PostPaid', 'Device Financing', 'SmartPay Payment', 58.4, '330933', 'RT-90096', 'ATP-556237', 'J. Park', 'Card', true, true, false],
  [90095, 29, '08:20', 'Lyca Mobile', 'Talk & Text · 30', 'New Activation', 30.0, '661413', 'RT-90095', 'LY-778126', 'D. Okafor', 'QR Pay', true, false, false],
];
const TX_MAKE = ([id, off, hm, brand, product, type, total, accountId, txId, remoteId, user, method, canPrint, canCancel, wasCancelled]) => {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date(TX_TODAY); d.setDate(d.getDate() - off); d.setHours(h, m, 0, 0);
  return { traxHeaderId: id, traxDate: d.toISOString(), brandName: brand, productName: product, paymentType: type, total, accountId, transactionId: txId, remoteTransactionId: remoteId, userName: user, paymentMethodDescription: method, canPrint, canCancel: canCancel && !wasCancelled, wasCancelled };
};
const TX_DATA = TX_RAW.map(TX_MAKE);

// ── Shared bits ─────────────────────────────────────────────────────
function TxToast({ msg, tone = 'ok' }) {
  if (!msg) return null;
  const cls = tone === 'err' ? 'bg-qp-red text-white border-qp-red' : 'bg-qp-sage text-white border-qp-sage';
  return (
    <div role="alert" aria-live="assertive" className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[80] anim-toast">
      <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-qp-lg border text-[12.5px] font-semibold ${cls}`}>
        <span className="w-4 h-4 inline-flex">{tone === 'err' ? Icon.warning : Icon.check}</span>{msg}
      </div>
    </div>
  );
}

function TxCancelledFlag() {
  return <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded text-qp-red tint-red">Cancelled</span>;
}

function TxModal({ title, sub, children, onClose, footer, wide, danger }) {
  useEffectTx(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div onClick={onClose} className="fixed inset-0 z-[70]" style={{ background: 'rgba(24,24,18,0.45)' }} />
      <div role="dialog" aria-modal="true" aria-labelledby="tx-modal-title" className={`fixed z-[71] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-border-soft rounded-2xl shadow-qp-lg flex flex-col anim-in w-[92vw] ${wide ? 'max-w-[560px]' : 'max-w-[440px]'} max-h-[88vh]`}>
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 id="tx-modal-title" className={`text-[15px] font-bold tracking-tight-2 m-0 ${danger ? 'text-qp-red' : 'text-text-1'}`}>{title}</h3>
            {sub && <div className="text-[11.5px] text-text-3 mt-1">{sub}</div>}
          </div>
          <button onClick={onClose} aria-label="Close dialog" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">{children}</div>
        {footer && <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft bg-surface-2 rounded-b-2xl flex-shrink-0">{footer}</div>}
      </div>
    </>
  );
}

// ── Right slide-in drawer chrome (matches the Retire Inventory drawer) ──
function TxDrawer({ title, sub, onClose, children, footer, width = 460, danger }) {
  const panel = React.useRef(null);
  const titleId = useMemoTx(() => 'txdrw' + Math.random().toString(36).slice(2, 8), []);
  useEffectTx(() => {
    const prev = document.activeElement;
    const node = panel.current;
    const first = node && node.querySelector('input,select,textarea,button,[href],[tabindex]:not([tabindex="-1"])');
    (first || node)?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab' || !node) return;
      const f = [...node.querySelectorAll('input,select,textarea,button,[href],[tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled && el.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('keydown', onKey, true); if (prev && prev.focus) prev.focus(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70]" style={{ background: 'rgba(24,24,18,0.45)' }} onClick={onClose}>
      <div ref={panel} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className="absolute top-0 right-0 h-full w-full bg-surface border-l border-border-soft shadow-qp-lg flex flex-col anim-drawer" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 id={titleId} className="text-[16px] font-bold tracking-tight-3 text-text-1 m-0">{title}</h3>
            {sub && <div className="text-[11.5px] text-text-3 mt-1 break-words">{sub}</div>}
          </div>
          <button onClick={onClose} aria-label="Close drawer"
            className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-5">{children}</div>
        {footer && <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft bg-surface-2 flex-shrink-0 flex-wrap">{footer}</div>}
      </div>
    </div>
  );
}

// ── Cancel Transaction drawer (re-auth required, unchanged security control) ──
function TxCancelDialog({ tx, onClose, onConfirm, forceOutcome = 'normal' }) {
  const [reason, setReason] = useTx('');
  const [freeText, setFreeText] = useTx('');
  const [username, setUsername] = useTx('');
  const [password, setPassword] = useTx('');
  const [touched, setTouched] = useTx(false);
  const [phase, setPhase] = useTx('form'); // form | processing

  const needsFreeText = reason === 'Free Text';
  const canSubmit = !!username && !!password && !!reason && (!needsFreeText || !!freeText);

  const submit = () => {
    setTouched(true);
    if (!canSubmit) return;
    setPhase('processing');
    clearTimeout(window.__txCancel);
    window.__txCancel = setTimeout(() => {
      const lowerPass = password.trim().toLowerCase();
      const lowerFree = freeText.trim().toLowerCase();
      if (forceOutcome === 'reauthFail' || lowerPass === 'invalid') {
        onConfirm({ ok: false, stage: 'reauth', error: 'The username or password you entered is incorrect.' });
      } else if (forceOutcome === 'settled' || (needsFreeText && lowerFree.includes('fail'))) {
        onConfirm({ ok: false, stage: 'cancel', error: 'This transaction cannot be cancelled — it has already settled with the processor.' });
      } else {
        onConfirm({ ok: true, reason: needsFreeText ? freeText : reason });
      }
    }, 1100);
  };

  const fieldErr = (cond, msg) => touched && cond ? <div className="text-[11px] text-qp-red mt-1">{msg}</div> : null;
  const selCls = "w-full h-11 px-3 bg-surface border border-border-soft rounded-lg text-[13px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors";

  return (
    <TxDrawer onClose={onClose} title="Cancel transaction" sub={`#${tx.transactionId} · ${tx.brandName} · ${TX_FMT(tx.total)}`} width={480} danger
      footer={phase === 'processing' ? (
        <BtnGhost disabled className="w-full justify-center">Cancelling…</BtnGhost>
      ) : (
        <>
          <BtnGhost onClick={onClose}>Do not cancel</BtnGhost>
          <div className="flex-1" />
          <button onClick={submit} disabled={touched && !canSubmit}
            className="h-11 px-5 rounded-xl bg-qp-red text-white text-[13px] font-bold hover:brightness-110 active:translate-y-px disabled:opacity-40 disabled:pointer-events-none transition-all inline-flex items-center gap-1.5">
            <span className="w-4 h-4 inline-flex">{Icon.close}</span>Cancel transaction
          </button>
        </>
      )}>
      {phase === 'processing' ? (
        <div className="flex flex-col items-center text-center py-8">
          <div className="w-12 h-12 mb-4 rounded-full border-[3px] border-border-soft border-t-qp-red animate-spin" />
          <div className="text-[13px] font-semibold text-text-1">Verifying and cancelling…</div>
          <div className="text-[11.5px] text-text-2 mt-1">Please keep this open.</div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 px-4 py-3.5 rounded-xl border bg-qp-red/10 border-qp-red/30">
            <span className="w-7 h-7 rounded-full bg-qp-red text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.warning}</span></span>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-semibold text-text-1">This action cannot be undone</div>
              <div className="text-[11px] text-text-2 mt-0.5">Cancelling permanently voids this transaction. Re-authentication is required to confirm.</div>
            </div>
          </div>
          <div>
            <label htmlFor="tx-cancel-reason"><FieldLabel>Cancel reason</FieldLabel></label>
            <select id="tx-cancel-reason" value={reason} onChange={e => setReason(e.target.value)} className={selCls} aria-required="true">
              <option value="">Select a reason…</option>
              {TX_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            {fieldErr(!reason, 'A cancel reason is required.')}
          </div>
          {needsFreeText && (
            <div>
              <label htmlFor="tx-cancel-freetext"><FieldLabel>Reason details</FieldLabel></label>
              <FieldInput id="tx-cancel-freetext" value={freeText} onChange={e => setFreeText(e.target.value)} placeholder="Describe the reason" aria-required="true" />
              {fieldErr(!freeText, 'Please describe the reason.')}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-border-soft mt-1">
            <div className="col-span-2 pt-3">
              <SectionLabel>Re-authenticate to confirm</SectionLabel>
            </div>
            <div>
              <label htmlFor="tx-cancel-user"><FieldLabel>Username</FieldLabel></label>
              <FieldInput id="tx-cancel-user" value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" autoComplete="username" aria-required="true" />
              {fieldErr(!username, 'Username is required.')}
            </div>
            <div>
              <label htmlFor="tx-cancel-pass"><FieldLabel>Password</FieldLabel></label>
              <FieldInput id="tx-cancel-pass" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" aria-required="true" />
              {fieldErr(!password, 'Password is required.')}
            </div>
          </div>
        </div>
      )}
    </TxDrawer>
  );
}

// ── Error dialog — shown on cancel/re-auth failure, real API message when available ──
function TxErrorDialog({ message, onClose }) {
  return (
    <TxModal onClose={onClose} title="Unable to cancel" danger
      footer={<><div className="flex-1" /><BtnPrimary onClick={onClose}>Close</BtnPrimary></>}>
      <div className="flex items-start gap-3">
        <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-0.5">{Icon.warning}</span>
        <p role="alert" className="text-[13px] text-text-1 m-0 leading-relaxed">{message}</p>
      </div>
    </TxModal>
  );
}

// ── Row ───────────────────────────────────────────────────────────────
function TxRow({ tx, printBusy, onPrint, onCancel }) {
  const d = TX_DATE_PARTS(tx.traxDate);
  const neg = TX_IS_NEG(tx.total);
  return (
    <tr className={`border-t border-border-soft transition-colors align-middle ${tx.wasCancelled ? 'opacity-60' : 'hover:bg-surface-2'}`}>
      <td className="px-3 pl-4 py-2.5 align-middle whitespace-nowrap">
        <div className="text-[12px] text-text-1 tabular-nums leading-tight">{d.date}</div>
        <div className="text-[11px] text-text-3 tabular-nums mt-0.5 leading-tight">{d.time}</div>
      </td>
      <td className="px-3 py-2.5 align-middle text-[12px] font-semibold text-text-1 whitespace-nowrap">{tx.userName}</td>
      <td className="px-3 py-2.5 align-middle text-[12px] text-text-2 whitespace-nowrap">{tx.brandName}</td>
      <td className="px-3 py-2.5 align-middle text-[12px] text-text-1">{tx.productName}</td>
      <td className="px-3 py-2.5 align-middle text-[12px] text-text-2 whitespace-nowrap">{tx.paymentType}</td>
      <td className="px-3 py-2.5 align-middle text-[12px] text-text-2 whitespace-nowrap">{tx.paymentMethodDescription}</td>
      <td className={`px-3 py-2.5 align-middle text-[12.5px] font-bold font-mono tabular-nums whitespace-nowrap ${neg ? 'text-qp-red' : 'text-text-1'}`}>{TX_FMT(tx.total)}</td>
      <td className="px-3 py-2.5 align-middle text-[12px] text-text-2 font-mono tabular-nums whitespace-nowrap">{tx.accountId || 'N/A'}</td>
      <td className="px-3 py-2.5 align-middle text-[11.5px] text-text-2 font-mono whitespace-nowrap">{tx.transactionId}</td>
      <td className="px-3 py-2.5 align-middle text-[11.5px] text-text-2 font-mono whitespace-nowrap">{tx.remoteTransactionId}</td>
      <td className="px-3 pr-4 py-2.5 align-middle text-right whitespace-nowrap">
        {tx.wasCancelled ? <TxCancelledFlag /> : (
          <div className="inline-flex items-center gap-1.5">
            <button onClick={() => onPrint(tx)} disabled={!tx.canPrint || printBusy} title="Print receipt" aria-label={`Print receipt for transaction ${tx.transactionId}`}
              className={`w-9 h-9 grid place-items-center rounded-lg transition-colors active:translate-y-px ${(!tx.canPrint || printBusy) ? 'bg-border-strong text-text-3 cursor-not-allowed' : 'border border-border-soft bg-surface text-text-2 hover:border-qp-red hover:text-qp-red'}`}>
              {printBusy ? <span className="w-4 h-4 rounded-full border-2 border-border-soft border-t-qp-red q-spin inline-block" /> : <span className="w-4 h-4 inline-flex">{Icon.print}</span>}
            </button>
            <button onClick={() => onCancel(tx)} disabled={!tx.canCancel} title="Cancel transaction" aria-label={`Cancel transaction ${tx.transactionId}`}
              className={`w-9 h-9 grid place-items-center rounded-lg transition-colors active:translate-y-px ${!tx.canCancel ? 'bg-border-strong text-text-3 cursor-not-allowed' : 'border border-border-soft bg-surface text-text-2 hover:border-qp-red hover:text-qp-red'}`}>
              <span className="w-4 h-4 inline-flex">{Icon.close}</span>
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}

function TxCard({ tx, printBusy, onPrint, onCancel }) {
  const d = TX_DATE_PARTS(tx.traxDate);
  const neg = TX_IS_NEG(tx.total);
  return (
    <div className={`bg-surface border border-border-soft rounded-xl p-4 ${tx.wasCancelled ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13.5px] font-bold text-text-1 truncate">{tx.brandName} · {tx.productName}</div>
          <div className="text-[11px] text-text-3 mt-1 tabular-nums">{tx.transactionId} · {d.date} · {d.time}</div>
        </div>
        {tx.wasCancelled ? <TxCancelledFlag /> : <span className={`text-[13px] font-bold font-mono tabular-nums flex-shrink-0 ${neg ? 'text-qp-red' : 'text-text-1'}`}>{TX_FMT(tx.total)}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3 pt-3 border-t border-border-soft text-[11px] text-text-2">
        <span>{tx.paymentType}</span><span className="text-border-strong">|</span>
        <span>{tx.paymentMethodDescription}</span><span className="text-border-strong">|</span>
        <span>{tx.userName}</span><span className="text-border-strong">|</span>
        <span>Acct {tx.accountId || 'N/A'}</span>
        {tx.wasCancelled && <><span className="text-border-strong">|</span><span className="font-mono">{TX_FMT(tx.total)}</span></>}
      </div>
      {!tx.wasCancelled && (
        <div className="flex items-center gap-2 mt-3">
          <button onClick={() => onPrint(tx)} disabled={!tx.canPrint || printBusy} aria-label={`Print receipt for transaction ${tx.transactionId}`}
            className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-soft bg-surface-2 text-text-2 text-[12px] font-bold disabled:opacity-35 disabled:pointer-events-none">
            {printBusy ? <span className="w-4 h-4 rounded-full border-2 border-border-soft border-t-qp-red q-spin inline-block" /> : <span className="w-4 h-4 inline-flex">{Icon.print}</span>}Print
          </button>
          <button onClick={() => onCancel(tx)} disabled={!tx.canCancel} aria-label={`Cancel transaction ${tx.transactionId}`}
            className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-soft bg-surface-2 text-text-2 text-[12px] font-bold disabled:opacity-35 disabled:pointer-events-none">
            <span className="w-4 h-4 inline-flex">{Icon.close}</span>Cancel
          </button>
        </div>
      )}
    </div>
  );
}

// ── Root ────────────────────────────────────────────────────────────
function Transactions({ tr, demoScenario, demoScenarioToken, demoQuickDate, demoCancelOutcome = 'normal', onDialogOpenChange, onCancel }) {
  const todayIso = TX_ISODAY(TX_TODAY);
  const [form, setForm] = useTx({ date: todayIso, confirmationId: '', accountId: '', total: '' });
  const [applied, setApplied] = useTx({ date: todayIso, confirmationId: '', accountId: '', total: '' });
  const [rows, setRows] = useTx([]);
  const [loading, setLoading] = useTx(true);
  const [loadError, setLoadError] = useTx(false);
  const [page, setPage] = useTx(0);
  const [printBusyId, setPrintBusyId] = useTx(null);
  const [cancelTarget, setCancelTarget] = useTx(null);
  const [errorMsg, setErrorMsg] = useTx(null);
  const [toast, setToast] = useTx(null);
  const PER = 10;

  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__txToast); window.__txToast = setTimeout(() => setToast(null), 3000); };

  useEffectTx(() => { onDialogOpenChange && onDialogOpenChange(!!cancelTarget || !!errorMsg); }, [cancelTarget, errorMsg]);

  const fetchTransactions = (filters) => {
    setLoading(true); setLoadError(false);
    clearTimeout(window.__txFetch);
    window.__txFetch = setTimeout(() => {
      try {
        let arr = TX_DATA.filter(t => {
          if (filters.date && TX_ISODAY(new Date(t.traxDate)) !== filters.date) return false;
          if (filters.confirmationId && !t.transactionId.toLowerCase().includes(filters.confirmationId.trim().toLowerCase())) return false;
          if (filters.accountId && !(t.accountId || '').toLowerCase().includes(filters.accountId.trim().toLowerCase())) return false;
          if (filters.total) { const f = parseFloat(filters.total); if (!isNaN(f) && Math.abs((typeof t.total === 'number' ? t.total : parseFloat(t.total) || 0) - f) > 0.001) return false; }
          return true;
        });
        setRows(arr); setLoading(false); setPage(0);
      } catch (e) { setLoadError(true); setLoading(false); notify('Could not load transactions. Please try again.', 'err'); }
    }, 500);
  };

  useEffectTx(() => { fetchTransactions(applied); }, []);

  // Demo scenarios (Tweaks panel) — fires on every button press via the token.
  useEffectTx(() => {
    if (!demoScenarioToken) return;
    if (demoScenario === 'loading') {
      setLoadError(false); setLoading(true);
      clearTimeout(window.__txDemo);
      window.__txDemo = setTimeout(() => fetchTransactions(applied), 3200);
    } else if (demoScenario === 'error') {
      setLoading(false); setLoadError(true);
    } else if (demoScenario === 'empty') {
      setLoading(false); setLoadError(false); setRows([]); setPage(0);
    } else if (demoScenario === 'cancelled') {
      setLoading(false); setLoadError(false); setRows(TX_DATA.filter(t => t.wasCancelled)); setPage(0);
    } else if (demoScenario === 'disabled') {
      setLoading(false); setLoadError(false); setRows(TX_DATA.filter(t => !t.wasCancelled && (!t.canPrint || !t.canCancel))); setPage(0);
    } else if (demoScenario === 'cancelFlow') {
      const target = TX_DATA.find(t => t.canCancel && !t.wasCancelled);
      if (target) { setLoading(false); setLoadError(false); setRows(prev => prev.some(t => t.traxHeaderId === target.traxHeaderId) ? prev : [target, ...prev]); setCancelTarget(target); }
    } else {
      fetchTransactions(applied);
    }
  }, [demoScenarioToken]);

  const didMountQuickDate = React.useRef(false);
  useEffectTx(() => {
    if (!didMountQuickDate.current) { didMountQuickDate.current = true; return; }
    const offsets = { today: 0, lastWeek: 7, twoWeeksAgo: 14, lastMonth: 29 };
    const off = offsets[demoQuickDate] ?? 0;
    const d = new Date(TX_TODAY); d.setDate(d.getDate() - off);
    const iso = TX_ISODAY(d);
    const next = { ...form, date: iso };
    setForm(next); setApplied(next); fetchTransactions(next);
  }, [demoQuickDate]);

  const runFilter = () => { setApplied(form); fetchTransactions(form); };
  const resetFilters = () => { const def = { date: todayIso, confirmationId: '', accountId: '', total: '' }; setForm(def); setApplied(def); fetchTransactions(def); };

  const filtered = rows;
  const [sort, setSort] = useTx({ key: 'traxDate', dir: 'desc' });
  const SORT_ACCESSORS = {
    date: t => new Date(t.traxDate).getTime(),
    user: t => (t.userName || '').toLowerCase(),
    brand: t => (t.brandName || '').toLowerCase(),
    product: t => (t.productName || '').toLowerCase(),
    type: t => (t.paymentType || '').toLowerCase(),
    method: t => (t.paymentMethodDescription || '').toLowerCase(),
    total: t => typeof t.total === 'number' ? t.total : parseFloat(t.total) || 0,
    accountId: t => (t.accountId || '').toLowerCase(),
    txId: t => (t.transactionId || '').toLowerCase(),
    remoteId: t => (t.remoteTransactionId || '').toLowerCase(),
  };
  const sorted = useMemoTx(() => {
    const acc = SORT_ACCESSORS[sort.key];
    if (!acc) return filtered;
    const arr = [...filtered].sort((a, b) => {
      const av = acc(a), bv = acc(b);
      return av < bv ? -1 : av > bv ? 1 : 0;
    });
    if (sort.dir === 'desc') arr.reverse();
    return arr;
  }, [filtered, sort]);
  const toggleSort = (key) => setSort(s => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
  const SortTh = ({ sortKey, children, className = '' }) => {
    const on = sort.key === sortKey;
    return (
      <th scope="col" className={className}>
        <button type="button" onClick={() => toggleSort(sortKey)}
          className={`group inline-flex items-center gap-1 uppercase tracking-wider font-bold transition-colors ${on ? 'text-text-1' : 'text-text-3 hover:text-text-2'}`}>
          {children}
          <span className="inline-flex flex-col leading-none -space-y-1">
            <span className={`text-[7px] ${on && sort.dir === 'asc' ? 'text-qp-red' : 'text-border-strong group-hover:text-text-3'}`}>▲</span>
            <span className={`text-[7px] ${on && sort.dir === 'desc' ? 'text-qp-red' : 'text-border-strong group-hover:text-text-3'}`}>▼</span>
          </span>
        </button>
      </th>
    );
  };
  const pages = Math.max(1, Math.ceil(sorted.length / PER));
  const safePage = Math.min(page, pages - 1);
  const slice = sorted.slice(safePage * PER, safePage * PER + PER);
  const filtersOn = !!applied.confirmationId || !!applied.accountId || !!applied.total || applied.date !== todayIso;

  const doPrint = (tx) => {
    setPrintBusyId(tx.traxHeaderId);
    clearTimeout(window.__txPrint);
    window.__txPrint = setTimeout(() => { setPrintBusyId(null); notify(`Receipt for ${tx.transactionId} downloaded.`); }, 900);
  };

  const openCancel = (tx) => setCancelTarget(tx);
  const onCancelResult = (result) => {
    setCancelTarget(null);
    if (result.ok) {
      setRows(arr => arr.map(t => t.traxHeaderId === cancelTarget.traxHeaderId ? { ...t, wasCancelled: true, canPrint: false, canCancel: false } : t));
      notify('Transaction cancelled. Downloading cancellation receipt…');
    } else {
      setErrorMsg(result.error || 'Access is Denied.');
    }
  };

  const dateCls = "h-10 px-3 bg-surface-2 border border-border-soft rounded-lg text-[12px] text-text-1 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-colors";

  return (
    <div className="w-full">
      <FlowHead onBack={onCancel} title="Transactions" sub="View, filter, print receipts for, and cancel transactions processed at your location." />
      <SalesTabs value="transactions" />

      <FlowCard padding={false}>
        {/* Filter bar + search — single row */}
        <form onSubmit={e => { e.preventDefault(); runFilter(); }} className="px-4 py-3.5 border-b border-border-soft flex flex-wrap items-end gap-x-2.5 gap-y-3">
          <div className="flex-1 min-w-[140px]">
            <label htmlFor="tx-f-date" className="sr-only">Date</label>
            <input id="tx-f-date" type="date" max={todayIso} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} placeholder="Date" className={dateCls + ' w-full'} />
          </div>
          <div className="flex-1 min-w-[160px] relative">
            <label htmlFor="tx-f-conf" className="sr-only">Confirmation ID</label>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
            <input id="tx-f-conf" value={form.confirmationId} onChange={e => setForm(f => ({ ...f, confirmationId: e.target.value }))} placeholder="Search Confirmation ID" className={dateCls + ' w-full pl-9'} />
          </div>
          <div className="flex-1 min-w-[160px] relative">
            <label htmlFor="tx-f-acct" className="sr-only">Account ID</label>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
            <input id="tx-f-acct" value={form.accountId} onChange={e => setForm(f => ({ ...f, accountId: e.target.value }))} placeholder="Search Account ID" className={dateCls + ' w-full pl-9'} />
          </div>
          <div className="flex-1 min-w-[110px] relative">
            <label htmlFor="tx-f-total" className="sr-only">Total</label>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
            <input id="tx-f-total" inputMode="decimal" value={form.total} onChange={e => setForm(f => ({ ...f, total: e.target.value.replace(/[^0-9.\-]/g, '') }))} placeholder="Search Total" className={dateCls + ' w-full pl-9 font-mono'} />
          </div>
          <BtnPrimary type="submit" className="!h-10 !px-4 inline-flex items-center flex-shrink-0">
            <span className="w-4 h-4 inline-flex mr-1.5">{Icon.filter}</span>Filter Results
          </BtnPrimary>
          <button type="button" onClick={resetFilters}
            className="h-10 px-4 inline-flex items-center rounded-lg border border-border-soft bg-surface text-text-2 text-[13px] font-semibold hover:border-border-strong hover:text-text-1 active:translate-y-px transition-colors flex-shrink-0">
            Reset Filters
          </button>
        </form>


        {/* Results */}
        {loading ? (
          <div className="py-16 text-center">
            <div className="w-10 h-10 mx-auto mb-3 rounded-full border-[3px] border-border-soft border-t-qp-red animate-spin" />
            <div className="text-[12.5px] text-text-2">Loading transactions…</div>
          </div>
        ) : loadError ? (
          <div className="text-center py-16 px-6">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full tint-red grid place-items-center text-qp-red"><span className="w-6 h-6 inline-flex">{Icon.warning}</span></div>
            <div className="text-[13px] font-semibold text-text-1">Couldn't load transactions</div>
            <div className="text-[11.5px] text-text-3 mt-1 mb-4">The transaction service didn't respond. Your filters are unchanged.</div>
            <BtnPrimary onClick={() => fetchTransactions(applied)}>Try again</BtnPrimary>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto scroll-thin">
              <table className="w-full border-collapse min-w-[1040px]">
                <thead>
                  <tr className="text-text-3 text-[9.5px] uppercase tracking-wider font-bold border-b border-border-soft bg-surface-2/40">
                    <SortTh sortKey="date" className="text-left px-3 pl-4 py-2.5">Date &amp; Time EST</SortTh>
                    <SortTh sortKey="user" className="text-left px-3 py-2.5">User</SortTh>
                    <SortTh sortKey="brand" className="text-left px-3 py-2.5">Brand</SortTh>
                    <SortTh sortKey="product" className="text-left px-3 py-2.5">Product</SortTh>
                    <SortTh sortKey="type" className="text-left px-3 py-2.5">Payment Type</SortTh>
                    <SortTh sortKey="method" className="text-left px-3 py-2.5">Method</SortTh>
                    <SortTh sortKey="total" className="text-left px-3 py-2.5">Total Amount</SortTh>
                    <SortTh sortKey="accountId" className="text-left px-3 py-2.5">Account ID</SortTh>
                    <SortTh sortKey="txId" className="text-left px-3 py-2.5">RTPay Conf. ID</SortTh>
                    <SortTh sortKey="remoteId" className="text-left px-3 py-2.5">Carrier Conf. ID</SortTh>
                    <th scope="col" className="text-right px-3 pr-4 py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map(t => (
                    <TxRow key={t.traxHeaderId} tx={t} printBusy={printBusyId === t.traxHeaderId} onPrint={doPrint} onCancel={openCancel} />
                  ))}
                </tbody>
              </table>
            </div>

            {filtered.length > 0 && (
              <div className="md:hidden p-4 grid gap-2.5">
                {slice.map(t => (
                  <TxCard key={t.traxHeaderId} tx={t} printBusy={printBusyId === t.traxHeaderId} onPrint={doPrint} onCancel={openCancel} />
                ))}
              </div>
            )}

            {filtered.length === 0 && (
              <div className="text-center py-16 px-6">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-surface-2 grid place-items-center text-text-3"><span className="w-6 h-6 inline-flex">{Icon.search}</span></div>
                <div className="text-[13px] font-semibold text-text-2">{filtersOn ? 'No transactions match your filters' : 'No transactions for this date'}</div>
                <div className="text-[11.5px] text-text-3 mt-1 mb-4">{filtersOn ? 'Try clearing your filters.' : 'Transactions processed at this store will appear here.'}</div>
                {filtersOn && <BtnGhost onClick={resetFilters}>Reset filters</BtnGhost>}
              </div>
            )}

            <div className="px-4 py-3 border-t border-border-soft flex items-center justify-between gap-3 text-[11px] text-text-3">
              <span className="tabular-nums">{filtered.length === 0 ? 'No transactions' : `${safePage * PER + 1}–${Math.min((safePage + 1) * PER, filtered.length)} of ${filtered.length}`}</span>
              <div className="flex items-center gap-1.5">
                <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} aria-label="Previous page" className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Prev</button>
                <span className="px-1 tabular-nums">{safePage + 1}/{pages}</span>
                <button disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} aria-label="Next page" className="h-8 px-3 rounded-lg border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong disabled:opacity-40 disabled:pointer-events-none transition-colors">Next</button>
              </div>
            </div>
          </>
        )}
      </FlowCard>

      {cancelTarget && <TxCancelDialog tx={cancelTarget} onClose={() => setCancelTarget(null)} onConfirm={onCancelResult} forceOutcome={demoCancelOutcome} />}
      {errorMsg && <TxErrorDialog message={errorMsg} onClose={() => setErrorMsg(null)} />}
      <TxToast msg={toast?.msg} tone={toast?.tone} />
    </div>
  );
}

Object.assign(window, { Transactions });
