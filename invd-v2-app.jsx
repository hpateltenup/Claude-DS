// Invoice Detail V2 — root: state, actions, toasts, drawers, tweaks (design review only). Same behaviour as Invoice Detail;
// only the layout differs (invd-v2-page.jsx).
const { VToast: V2Toast } = window.QpayDesignSystem_d083ea;

const V2_TW_DEFAULT = { page: 'loaded', status: 'draft', spFlag: true, lease: 'none', mix: 'retail', drawer: 'none', doc: 'ok' };
const V2_TW_KEY = 'invd-v2-tweaks-v1';
const V2_MIXES = [['retail', 'Retail device + accessory'], ['sm-port-pending', 'SimpleMobile port-in · pending'], ['sm-port-failed', 'SimpleMobile port-in · failed with errors'], ['sm-port-done', 'SimpleMobile port-in · completed'],
  ['sm-hotspot', 'SimpleMobile hotspot'], ['cricket-esim', 'Cricket eSIM order (multi-line + QR)'], ['att', 'AT&T activation'], ['attpp', 'AT&T PostPaid (BYOD)'], ['genmobile', 'GenMobile phone-refresh'], ['spectrum', 'Spectrum'], ['tracfone', 'Tracfone eSIM']];
const V2_DRAWERS = [['none', 'None'], ['remove', 'Remove item'], ['addInv', 'Add Inventory'], ['receipt', 'Receipt'], ['pay-select', 'Payment · select'], ['pay-processing', 'Payment · processing'],
  ['pay-success', 'Payment · success'], ['pay-unknown', 'Payment · timed out'], ['pay-finalization-pending', 'Payment · finalization pending'], ['lease', 'Lease'], ['port', 'Port correction'], ['esim', 'eSIM email']];
const V2_DOCS = [['ok', 'OK'], ['pdfBlocked', 'Invoice PDF blocked'], ['pdfFailed', 'PDF failed'], ['receiptFailed', 'Receipt failed'], ['printBlocked', 'Print window blocked']];
const V2_LOCAL_DEFAULT = { title: 'Maria Gonzalez', notes: 'Customer will return Friday to pick up the case.', removed: [], added: [], financedKeys: null, payments: null };
const V2_TOAST_LIFE = { success: 3000, caution: 4000, warning: 4000, danger: 6000 };

function V2Select({ value, onChange, options }) {
  return (
    <div className="relative">
      <select value={value} onChange={e => onChange(e.target.value)} className="w-full h-10 pl-3 pr-8 appearance-none rounded-lg bg-surface-2 border border-border-soft text-[12.5px] font-semibold text-text-1 outline-none focus:border-qp-red">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <i className="pi pi-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-text-3 pointer-events-none"></i>
    </div>
  );
}

function V2Tweaks({ tw, set, onReset, onClose }) {
  const Sec = ({ title, children, first }) => <div className={first ? '' : 'border-t border-border-soft mt-2.5 pt-2.5'}><div className="text-[12.5px] font-semibold text-text-1 mb-1.5">{title}</div>{children}</div>;
  const [pos, setPos] = React.useState(() => { try { return JSON.parse(localStorage.getItem('invd-v2.twPos')) || null; } catch (e) { return null; } });
  const boxRef = React.useRef(null);
  const startDrag = (e) => {
    e.preventDefault();
    const r = boxRef.current.getBoundingClientRect();
    const ox = e.clientX - r.left, oy = e.clientY - r.top;
    let last = null;
    const move = (ev) => {
      const x = Math.min(Math.max(8, ev.clientX - ox), window.innerWidth - r.width - 8);
      const y = Math.min(Math.max(8, ev.clientY - oy), window.innerHeight - 60);
      last = { x, y }; setPos(last);
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); if (last) localStorage.setItem('invd-v2.twPos', JSON.stringify(last)); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  return (
    <div ref={boxRef} style={pos ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' } : undefined} className="fixed bottom-[76px] right-4 z-[1100] w-[320px] max-h-[calc(100vh-100px)] overflow-y-auto scroll-thin bg-surface border border-border-soft rounded-2xl shadow-qp-lg p-4 anim-in">
      <div className="flex items-center justify-between mb-3">
        <h5 className="text-[12px] font-bold uppercase tracking-wider text-text-3 m-0">Invoice Detail V2</h5>
        <div className="flex items-center gap-1">
        <button type="button" onClick={() => { onReset(); setPos(null); localStorage.removeItem('invd-v2.twPos'); }} aria-label="Reset tweaks" title="Reset to defaults" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded"><i className="pi pi-refresh text-[12px]"></i></button>
        <button type="button" onPointerDown={startDrag} aria-label="Drag panel" title="Drag" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded cursor-grab active:cursor-grabbing touch-none"><i className="pi pi-arrows-alt text-[12px]"></i></button>
        <button onClick={onClose} aria-label="Close" className="w-6 h-6 grid place-items-center text-text-3 hover:text-text-1 rounded"><i className="pi pi-times text-[12px]"></i></button>
        </div>
      </div>
      <Sec first title="Page state"><V2Select value={tw.page} onChange={v => set({ page: v })} options={[['loading', 'Loading'], ['notFound', 'Not found'], ['error', 'Error'], ['loaded', 'Loaded']]} /></Sec>
      <Sec title="Invoice status"><V2Select value={tw.status} onChange={v => set({ status: v })} options={[['draft', 'Draft'], ['pending', 'Pending'], ['partial', 'Partially paid'], ['paid', 'Paid'], ['voided', 'Voided'], ['refunded', 'Refunded'], ['none', '(none)']]} /></Sec>
      <Sec title="SmartPay flag">
        <div className="flex items-start justify-between gap-3">
          <div className="text-[11px] text-text-2 leading-snug">{tw.spFlag ? 'On' : 'Off → full order total due, no SmartPay UI'}</div>
          <button onClick={() => set({ spFlag: !tw.spFlag })} aria-label="SmartPay flag" className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ' + (tw.spFlag ? 'bg-qp-red' : 'bg-border-strong')}>
            <div className={'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-qp-sm transition-transform ' + (tw.spFlag ? 'translate-x-[22px]' : 'translate-x-0.5')}></div>
          </button>
        </div>
      </Sec>
      <Sec title="Lease scenario"><V2Select value={tw.lease} onChange={v => set({ lease: v })} options={INVD_LEASE_SCENARIOS} /></Sec>
      <Sec title="Line-type mix"><V2Select value={tw.mix} onChange={v => set({ mix: v })} options={V2_MIXES} /></Sec>
      <Sec title="Open drawer"><V2Select value={tw.drawer} onChange={v => set({ drawer: v })} options={V2_DRAWERS} /></Sec>
      <Sec title="Document result"><V2Select value={tw.doc} onChange={v => set({ doc: v })} options={V2_DOCS} /></Sec>
    </div>
  );
}

function InvoiceDetailV2App() {
  const [tw, setTw] = React.useState(() => { try { return { ...V2_TW_DEFAULT, ...JSON.parse(localStorage.getItem(V2_TW_KEY) || '{}') }; } catch (e) { return V2_TW_DEFAULT; } });
  const [local, setLocal] = React.useState(V2_LOCAL_DEFAULT);
  const [editMode, setEditMode] = React.useState(false);
  const [twOpen, setTwOpen] = React.useState(false);
  const [reloading, setReloading] = React.useState(false);
  const [loader, setLoader] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [pdfLink, setPdfLink] = React.useState(false);
  const [docBusy, setDocBusy] = React.useState(null);
  const [finalizing, setFinalizing] = React.useState(false);
  const [leaseBusy, setLeaseBusy] = React.useState(false);
  const [removeTarget, setRemoveTarget] = React.useState(null);
  const [portLine, setPortLine] = React.useState(null);
  const [firstLoad, setFirstLoad] = React.useState(true);

  React.useEffect(() => { localStorage.setItem(V2_TW_KEY, JSON.stringify(tw)); }, [tw]);
  React.useEffect(() => {
    const onMsg = (e) => { if (e.data?.type === '__activate_edit_mode') setEditMode(true); if (e.data?.type === '__deactivate_edit_mode') { setEditMode(false); setTwOpen(false); } };
    window.addEventListener('message', onMsg);
    window.parent.postMessage({ type: '__edit_mode_available' }, '*');
    return () => window.removeEventListener('message', onMsg);
  }, []);
  React.useEffect(() => { const t = setTimeout(() => setFirstLoad(false), 700); return () => clearTimeout(t); }, []);
  React.useEffect(() => { if (!toast || !toast.life) return; const t = setTimeout(() => setToast(null), toast.life); return () => clearTimeout(t); }, [toast]);

  const set = (patch) => {
    if (patch.mix && patch.mix !== tw.mix) setLocal(l => ({ ...l, removed: [], added: [], financedKeys: null }));
    if (patch.lease && patch.lease !== tw.lease) setLocal(l => ({ ...l, financedKeys: null }));
    // "Closed invoice with lease" needs a closed status (not Draft / Pending / Partially paid).
    if (patch.lease === 'closedLease' && ['draft', 'pending', 'partial'].includes(patch.status || tw.status)) patch = { ...patch, status: 'paid' };
    if (patch.status && patch.status !== tw.status) setLocal(l => ({ ...l, payments: null }));
    setTw(t => ({ ...t, ...patch }));
  };
  const notify = (severity, detail, life) => setToast({ severity, detail, life: life === 0 ? 0 : (life || V2_TOAST_LIFE[severity]), k: Date.now() });
  const withLoader = (text, ms, fn) => { setLoader(text); setTimeout(() => { setLoader(null); fn(); }, ms); };
  const refreshCurrent = () => { setReloading(true); setTimeout(() => setReloading(false), 1300); };

  const inv = invdBuildInvoice(tw, local);
  const smartPayOn = inv.smartPay && tw.spFlag;
  const totals = invdTotals(inv, smartPayOn, local.payments);
  const isDraft = inv.invoiceStatusID === 1;
  const paid = [4, 6].includes(inv.invoiceStatusID);
  const canPrint = invdCanPrint(inv);
  const drawer = tw.drawer;
  const openDrawer = (d) => set({ drawer: d });
  const closeDrawer = () => set({ drawer: 'none' });

  // Actions
  const saveName = (v) => withLoader('Saving invoice…', 500, () => { setLocal(l => ({ ...l, title: v })); notify('success', 'Invoice name updated.'); });
  const saveNotes = (v) => withLoader('Saving notes…', 500, () => { setLocal(l => ({ ...l, notes: v })); notify('success', 'Notes saved.'); });
  const printReceipt = () => { setDocBusy('receipt'); withLoader('Preparing receipt…', 600, () => { setDocBusy(null); if (tw.doc === 'receiptFailed') notify('danger', 'The receipt couldn’t be generated.'); else openDrawer('receipt'); }); };
  const printInvoice = () => {
    setDocBusy('invoice'); setPdfLink(false);
    withLoader('Preparing invoice…', 700, () => {
      setDocBusy(null);
      if (tw.doc === 'pdfBlocked') { setPdfLink(true); notify('caution', 'Your browser blocked the invoice PDF. Use the link to open it.'); }
      else if (tw.doc === 'pdfFailed') notify('danger', 'The invoice PDF couldn’t be opened.');
    });
  };
  const askRemove = (item) => {
    const block = invdRemovalBlock(inv, item, smartPayOn);
    if (block) { notify('warning', block); return; }
    setRemoveTarget(item); openDrawer('remove');
  };
  const confirmRemove = (cancelAtCricket) => {
    const target = removeTarget || inv.items[0];
    const group = invdRemovalGroup(inv, target);
    closeDrawer();
    withLoader('Saving invoice…', 600, () => {
      setLocal(l => ({ ...l, removed: [...l.removed, ...group.map(g => g.invoiceItemID)], added: l.added.filter(a => !group.includes(a)) }));
      notify('success', target.skuDesc + ' removed from the invoice.');
      refreshCurrent();
      if (cancelAtCricket) withLoader('Cancelling order…', 700, () => notify('success', 'Order ' + target.orderId + ' was cancelled at Cricket.'));
    });
  };
  const addItem = (p, qty) => {
    if (p.serialized && inv.items.some(i => i.serialNumber === p.serial)) { notify('warning', 'That serial is already on this invoice.'); return; }
    // A repeat pick of a non-serialized SKU merges into the line already on the invoice (STO:681-711).
    const mergeInto = !p.serialized ? inv.items.find(i => i.skuCode === p.skuCode) : null;
    const ld = smartPayOn ? inv.smartPayData : null;
    if (mergeInto && ld && ld.financedKeys.includes(String(mergeInto.invoiceItemID))) {
      if (ld.originated) { notify('warning', 'This lease is funded, so its items can no longer change.'); return; }
      if (p.cost * qty > inv.smartPayAvailable) { notify('warning', 'This line is more than the remaining SmartPay approval. Collect it at the counter instead.'); return; }
    }
    closeDrawer();
    if (mergeInto) {
      withLoader('Reserving inventory…', 700, () => {
        const extraTax = +(p.cost * qty * 0.0825).toFixed(2);
        const id = mergeInto.invoiceItemID;
        setLocal(l => {
          const fromAdded = l.added.some(a => a.invoiceItemID === id);
          const merged = { ...mergeInto, quantity: mergeInto.quantity + qty, tax: +((mergeInto.tax || 0) + extraTax).toFixed(2) };
          return fromAdded ? { ...l, added: l.added.map(a => a.invoiceItemID === id ? merged : a) }
            : { ...l, removed: [...l.removed, id], added: [...l.added, merged] };
        });
        // Re-adding a leased item reprices the lease (re-sign if the agreement was sent); the outcome isn't shown.
        if (ld && ld.financedKeys.includes(String(id)) && ld.agreementSent && !ld.requiresResign) setTw(t => ({ ...t, lease: 'resign' }));
        notify('success', p.skuDesc + ' added to the invoice.');
        refreshCurrent();
      });
      return;
    }
    withLoader('Reserving inventory…', 700, () => {
      const id = 2000 + local.added.length;
      const item = { invoiceItemID: id, skuCode: p.skuCode, skuDesc: p.skuDesc, kind: p.kind, quantity: qty, unitPrice: p.cost, discount: 0, tax: +(p.cost * qty * 0.0825).toFixed(2), serialNumber: p.serial, financeable: 'eligible', carrier: null, carrierExt: 'unbundled',
        lines: [{ badges: [], groups: [{ title: 'Device', rows: [p.serialized ? ['Serial / IMEI', p.serial] : ['Qty', String(qty)]] }] }] };
      setLocal(l => ({ ...l, added: [...l.added, item] }));
      notify('success', p.skuDesc + ' added to the invoice.');
      refreshCurrent();
    });
  };
  const finalize = () => {
    setFinalizing(true);
    withLoader('Processing payment…', 1400, () => { setFinalizing(false); set({ status: 'paid' }); notify('success', 'Payment complete.'); refreshCurrent(); });
  };
  const takePayment = () => { setFinalizing(true); withLoader('Processing payment…', 600, () => { setFinalizing(false); openDrawer('pay-select'); }); };
  const viewReceipt = () => { setDocBusy('view'); withLoader('Preparing receipt…', 600, () => { setDocBusy(null); if (tw.doc === 'receiptFailed') notify('danger', 'The receipt couldn’t be generated.'); else openDrawer('receipt'); }); };

  // Lease actions
  const leaseFinanced = inv.smartPayData ? inv.smartPayData.financedKeys : [];
  const toggleLease = (key) => {
    const d = inv.smartPayData;
    if (d.originated) { notify('danger', 'This lease is funded, so its items can no longer change.'); return; }
    const include = !leaseFinanced.includes(key);
    const item = inv.items.find(i => String(i.invoiceItemID) === key);
    const devicesOn = inv.items.filter(i => i.kind === 'device' && leaseFinanced.includes(String(i.invoiceItemID)));
    if (!include && item.kind === 'device' && devicesOn.length === 1 && leaseFinanced.length > 1) { notify('danger', 'This device anchors the lease. Remove the other leased items first, or remove the activation to end the lease.'); return; }
    if (include && item.kind === 'accessory' && devicesOn.length === 0) { notify('danger', 'SmartPay won’t finance an accessory on its own. This lease needs a leased device first.'); return; }
    setLeaseBusy(true);
    setTimeout(() => {
      setLeaseBusy(false);
      setLocal(l => ({ ...l, financedKeys: include ? [...leaseFinanced, key] : leaseFinanced.filter(k => k !== key) }));
      if (d.agreementSent && !d.requiresResign) setTw(t => ({ ...t, lease: 'resign' }));
    }, 500);
  };
  const sendAgreement = (resend) => {
    setLeaseBusy(true);
    withLoader(resend ? 'Sending agreement…' : 'Creating SmartPay cart…', 900, () => {
      setLeaseBusy(false);
      setTw(t => ({ ...t, lease: 'awaitingSig' }));
      notify('success', resend ? 'Agreement resent for signature.' : 'Agreement sent for signature.');
      refreshCurrent();
    });
  };
  const refreshLease = () => {
    setLeaseBusy(true);
    withLoader('Refreshing status…', 900, () => {
      setLeaseBusy(false);
      const next = { agreementPending: 'awaitingSig', awaitingSig: 'awaitingFunding', awaitingFunding: 'fraud', fraud: 'ready' }[tw.lease];
      if (next) setTw(t => ({ ...t, lease: next }));
    });
  };

  const back = () => openProjectPage('Invoices.html');
  const payPhase = drawer.startsWith('pay-') ? drawer.slice(4) : null;
  const firstPort = inv.items.flatMap(i => i.lines).find(l => l.port && l.port.errors.length);
  const removeItem = removeTarget && inv.items.includes(removeTarget) ? removeTarget : (inv.items.find(i => i.invoiceItemID === (removeTarget && removeTarget.invoiceItemID)) || inv.items[0]);

  let content;
  if (tw.page === 'loading' || firstLoad) content = <V2Skeleton />;
  else if (tw.page === 'notFound') content = <InvdStateCard icon="pi pi-search" title="Invoice not found" body={`No invoice #${inv.invoiceID} exists at this branch.`} btn="Back to invoices" onBtn={back} />;
  else if (tw.page === 'error') content = <InvdStateCard tone="error" icon="pi pi-exclamation-triangle" title="Couldn't load this invoice" body="The invoice service didn’t respond. Please try again." btn="Try again" onBtn={() => { setFirstLoad(true); setTimeout(() => { setFirstLoad(false); set({ page: 'loaded' }); }, 700); }} />;
  else content = (
    <div className="flex flex-col">
      <div className="v2-flowhead"><V2FlowHead title={'Invoice #' + inv.invoiceID} showBack onBack={back} /></div>
      <div className="h-[3px] -mt-3 mb-3" aria-hidden={!reloading}>{reloading && <V2Progress mode="indeterminate" customClass="invd-thin-bar" />}</div>
      <div className="grid gap-5 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_378px] items-stretch">
        <article aria-label={'Invoice #' + inv.invoiceID} className="min-w-0 bg-surface border border-border-soft rounded-2xl shadow-qp-sm self-start w-full">
          <V2InvoiceHead inv={inv} canPrint={canPrint} reloading={reloading} docBusy={docBusy} pdfLink={pdfLink}
            onSaveName={saveName} onSaveNotes={saveNotes} onPrintReceipt={printReceipt} onPrintInvoice={printInvoice} />
          <div className="mx-5 md:mx-7 h-px bg-border-soft" aria-hidden="true"></div>
          <V2Items inv={inv} isDraft={isDraft} smartPayOn={smartPayOn} paid={paid} reloading={reloading}
            onAdd={() => openDrawer('addInv')} onRemove={askRemove} onPortCorrect={(l) => { setPortLine(l); openDrawer('port'); }} />
        </article>
        <div className="min-w-0">
          <div className="lg:sticky lg:top-0">
            <V2Panel inv={inv} totals={totals} smartPayOn={smartPayOn} reloading={reloading} finalizing={finalizing} loadingReceipt={docBusy === 'view'}
              onManageLease={() => openDrawer('lease')} onTakePayment={takePayment} onFinalize={finalize} onViewReceipt={viewReceipt} />
          </div>
        </div>
      </div>
    </div>
  );
  const loaded = tw.page === 'loaded' && !firstLoad;

  return (
    <>
      {content}
      {loaded && drawer === 'remove' && removeItem && <RemoveItemDrawer key={removeItem.invoiceItemID} item={removeItem} group={invdRemovalGroup(inv, removeItem)} onCancel={closeDrawer} onConfirm={confirmRemove} />}
      {loaded && drawer === 'addInv' && <AddInventoryDrawerInv onClose={closeDrawer} onAdd={addItem} />}
      {loaded && drawer === 'receipt' && <ReceiptDrawer inv={inv} totals={totals} smartPayOn={smartPayOn} onClose={closeDrawer} onPrint={() => { if (tw.doc === 'printBlocked') notify('caution', 'Your browser blocked the print window. Allow pop-ups, then press Print again.'); }} />}
      {loaded && payPhase && <PaymentDrawer key={'pay'} total={totals.payments.length ? totals.balanceDue : totals.dueToday} phase={payPhase} setPhase={(p) => set({ drawer: 'pay-' + p })} items={inv.items}
        onClose={closeDrawer} onSettled={(rows) => setLocal(l => ({ ...l, payments: rows.filter(r => parseFloat(r.amount) > 0).map(r => ({ method: r.method === 'card' ? 'Credit card' : 'Cash', amount: parseFloat(r.amount) })) }))}
        onNewSale={() => { setTw(t => ({ ...t, drawer: 'none', status: 'paid' })); refreshCurrent(); }} />}
      {loaded && drawer === 'lease' && inv.smartPayData && smartPayOn && (
        <InvoiceLeaseDrawer invoice={inv} locked={invdLeaseActionBlock(inv) !== null} visible onVisible={(v) => { if (!v) closeDrawer(); }} busy={leaseBusy || reloading}
          onToggle={toggleLease} onSend={() => sendAgreement(false)} onResend={() => sendAgreement(true)} onRefresh={refreshLease} />
      )}
      {loaded && drawer === 'port' && <PortCorrectionDrawer errors={(portLine || firstPort || { port: V2_PORT_FALLBACK }).port.errors} onCancel={closeDrawer} onSubmitted={() => { closeDrawer(); refreshCurrent(); }} />}
      {loaded && drawer === 'esim' && <EsimEmailDrawer onCancel={closeDrawer} onSent={(em) => { closeDrawer(); notify('success', 'QR code sent to ' + em + '.'); }} />}

      {loader && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[1200] h-10 px-4 rounded-full bg-[#181812] text-white text-[12.5px] font-semibold flex items-center gap-2.5 shadow-qp-lg anim-in" role="status">
          <i className="pi pi-spinner pi-spin text-[13px]"></i>{loader}
        </div>
      )}
      {toast && (
        <div className="fixed top-4 right-4 z-[1250] anim-in" key={toast.k}>
          <V2Toast severity={toast.severity} detail={toast.detail} onClose={() => setToast(null)} />
        </div>
      )}
      {editMode && (
        <button onClick={() => setTwOpen(v => !v)} title="Invoice Detail V2 tweaks" aria-label="Invoice Detail V2 tweaks"
          className="fixed bottom-4 right-4 z-[1100] w-11 h-11 rounded-full bg-[#181812] text-qp-yellow shadow-qp-lg grid place-items-center hover:brightness-110 transition-all">
          <span className="w-5 h-5 inline-flex">{Icon.settings}</span>
        </button>
      )}
      {editMode && twOpen && <V2Tweaks tw={tw} set={set} onReset={() => { setTw(V2_TW_DEFAULT); setLocal(V2_LOCAL_DEFAULT); try { localStorage.setItem(V2_TW_KEY, JSON.stringify(V2_TW_DEFAULT)); } catch (e) {} }} onClose={() => setTwOpen(false)} />}
    </>
  );
}
const V2_PORT_FALLBACK = { errors: [{ code: '2010' }, { code: '2012' }, { code: '2016' }, { code: '2017' }] };

Object.assign(window, { InvoiceDetailV2App });
