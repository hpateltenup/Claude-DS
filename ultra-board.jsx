// Ultra Mobile design board — frames J1–J14.
function UbS1({ w = 1440, lang = 'en', found, product, amount = '20.00', amtNum = 20, acked, pd = 'empty', method, methodsOpen, cashOnly, recError, received = 25,
  histOpen, lookupValue = '', lookupErr, canSubmit, locked, sub = UB_SUB_REAL, toast, overlay, amtErr, openList, emptyList }) {
  const t = UB_T[lang];
  const main = <>
    <UbHeaderCard title={t.lookupTitle} />
    <UbLookupCard t={t} value={lookupValue} error={lookupErr} canSubmit={canSubmit} />
    {found && <UbSubscriberDetails t={t} sub={sub} />}
    {found && <UbProductSelection t={t} product={product ? UB_PRODUCT : null} amount={amtErr ? '' : amount} error={amtErr} locked={locked} openList={openList} empty={emptyList} />}
    {found && <UbPolicy t={t} acked={acked} />}
  </>;
  const tail = <>{histOpen && <UbHistory t={t} />}<UbBottomActions t={t} found={found} histOpen={histOpen} /></>;
  const side = <><UbPurchaseDetails t={t} state={pd} amount={amtNum} method={method} methodsOpen={methodsOpen} cashOnly={cashOnly} recError={recError} received={received} /><UbBanner /></>;
  return <UbPage w={w} main={main} side={side} tail={tail} overlay={<>
    {toast && <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 w-max">{toast}</div>}
    {overlay}
  </>} />;
}
function UbS2({ w = 1440, lang = 'en', sub = UB_SUB_REAL }) {
  const t = UB_T[lang];
  const main = <>
    <UbHeaderCard title={t.confTitle} />
    <UbSubscriberDetails t={t} sub={sub} />
    <UbPanel title={t.confTitle}>
      <div className="flex flex-col gap-4">
        <UbKV label={t.carrierConf} mono>UM-8F2K4L9Q-20261009-7Q4XK2M1</UbKV>
        <div className="grid grid-cols-2 gap-4"><UbKV label={t.rt2} mono>987654321</UbKV><UbKV label={t.payAmt} mono>{ubM(21)}</UbKV></div>
      </div>
      <div className="mt-5 pt-4 border-t border-border-soft flex items-center gap-2.5 flex-wrap">
        <BtnGhost>{t.newPay}</BtnGhost>
        <div className="flex-1" />
        <button type="button" className="h-11 px-4 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-1 inline-flex items-center gap-2"><UbI i="print" />{t.printEs}</button>
        <button type="button" className="h-11 px-4 rounded-xl border border-border-soft bg-surface text-[13px] font-semibold text-text-1 inline-flex items-center gap-2"><UbI i="print" />{t.printEn}</button>
      </div>
    </UbPanel>
  </>;
  return <UbPage w={w} main={main} side={<><UbPurchaseDetailsRO t={t} /><UbBanner /></>} tail={null} />;
}
function UbPopup() {
  return (
    <div className="absolute inset-0 bg-black/40 z-30 grid place-items-center">
      <div className="bg-surface rounded-2xl border border-border-soft shadow-qp-lg w-[440px] overflow-hidden">
        <div className="px-6 h-14 flex items-center border-b border-border-soft text-[15px] font-bold text-text-1">Confirm Payment</div>
        <div className="px-6 py-5 text-[13px] text-text-2 leading-relaxed">Are you sure you want to make this payment of <b className="text-text-1 font-mono">$21.00</b>?
          <div className="mt-3 text-[11px] text-text-3">Placeholder — shared component; title, text, buttons and any extra security step not confirmed.</div></div>
        <div className="px-6 py-4 border-t border-border-soft flex justify-end gap-2.5"><BtnGhost>Cancel</BtnGhost><button type="button" className="h-11 px-5 rounded-xl text-white text-[13px] font-bold" style={{ background: UB_GREEN }}>Confirm</button></div>
      </div>
    </div>
  );
}
function UbDenied() {
  return (
    <div className="bg-bg" style={{ width: 1440 }}>
      <div className="h-12 bg-[#17245B] text-white/70 text-[11px] font-semibold flex items-center px-5">Existing portal header — not redesigned</div>
      <div className="p-6"><UbCard className="py-20 text-center">
        <span className="w-20 h-20 mx-auto mb-5 inline-flex text-[#990000]">{Icon.warning}</span>
        <div className="text-[26px] font-extrabold tracking-[0.04em] text-[#990000]">ACCESS DENIED</div>
        <p className="text-[15px] text-text-1 font-semibold mt-3 mb-1.5">You do not have permissions to access this application.</p>
        <p className="text-[13.5px] text-text-2 m-0">Please contact customer care at 1-866-236-7733 to request permission to the application</p>
      </UbCard></div>
    </div>
  );
}
function UbFrame({ id, title, note, children }) {
  return (
    <div className="flex flex-col gap-3" data-screen-label={id}>
      <div className="flex items-baseline gap-3"><span className="px-2 h-6 rounded-md bg-text-1 text-white text-[12px] font-bold inline-flex items-center">{id}</span><span className="text-[18px] font-bold text-text-1">{title}</span>{note && <span className="text-[13px] text-text-2">{note}</span>}</div>
      <div className="rounded-xl overflow-hidden shadow-qp-lg ring-1 ring-black/5 self-start bg-bg">{children}</div>
    </div>
  );
}
const ubSubBal = { ...UB_SUB_REAL, balance: 12.5, active: 'true' };
const ubCash = { found: true, product: true, acked: true, pd: 'cash', method: 'Cash', lookupValue: '(657) 342-9615', canSubmit: true };
function UbBoard() {
  const t = UB_T.en;
  const sw = (sub, label) => <div className="w-[640px] flex flex-col gap-2"><div className="text-[12px] font-semibold text-text-2">{label}</div><UbSubscriberDetails t={t} sub={sub} /></div>;
  return (
    <div className="p-16 flex flex-col gap-24" style={{ width: 'max-content' }}>
      <div><div className={ubLbl}>Ultra Mobile · design board</div><h1 className="text-[40px] font-bold tracking-tight-3 text-text-1 m-0">Subscriber Lookup → Payment</h1><p className="text-[15px] text-text-2 mt-1">Behaviour, labels and data follow UltraMobile-Design-Brief + Checklist. Main mockups use the real lookup data: (657) 342-9615, no balance, product “Ultra Wallet $2.50-$100”.</p></div>

      <div className="flex gap-16 items-start">
        <UbFrame id="J1" title="Empty"><UbS1 /></UbFrame>
        <UbFrame id="J2" title="Subscriber found · product picked · policy not ticked" note="Real data, no balance"><UbS1 found product amount="2.50" amtNum={2.5} pd="summary" lookupValue="(657) 342-9615" canSubmit /></UbFrame>
      </div>

      <div className="flex flex-col gap-3" data-screen-label="J2a">
        <div className="flex items-baseline gap-3"><span className="px-2 h-6 rounded-md bg-text-1 text-white text-[12px] font-bold inline-flex items-center">J2a</span><span className="text-[18px] font-bold text-text-1">Subscriber Details — one layout, every field combination</span></div>
        <div className="grid grid-cols-3 gap-8">
          {sw(UB_SUB_REAL, 'A · Without balance (today’s real data, 5 items)')}
          {sw(ubSubBal, 'B · With Account Balance + Account Status (future)')}
          {sw({ ...UB_SUB_REAL, balance: 12.5 }, 'Balance only')}
          {sw({ ...UB_SUB_REAL, active: 'false' }, 'Account Status only (Inactive)')}
          {sw({ phone: '(949) 875-8155', notices: [] }, 'Minimum: Phone + No Notices')}
          {sw({ phone: '(949) 875-7683', plan: 'MultiLine | Primary - Ultra Unlimited | 1 Month', userState: 'Active', paid: 'Unpaid', balance: 0, notices: ['This line is part of a multi-line account.', 'Plan renews on 11/01/2026.', 'Auto-pay is not enabled.', 'Customer has a pending port request.'] }, 'Long plan name · 4 notices collapsed · $0 balance hidden')}
        </div>
      </div>

      <div className="flex gap-16 items-start">
        <UbFrame id="J3" title="Ready to pay — Cash"><UbS1 {...ubCash} /></UbFrame>
        <UbFrame id="J4" title="Ready to pay — Card + Terminal"><UbS1 {...ubCash} pd="card" method="Debit Card" /></UbFrame>
      </div>
      <div className="flex gap-16 items-start">
        <UbFrame id="J5" title="Invoice checkout"><UbS1 {...ubCash} pd="invoice" /></UbFrame>
        <UbFrame id="J6" title="Partner entry — locked product" note="Phone field stays empty · warning toast (wording not confirmed)"><UbS1 found product locked acked pd="cash" method="Cash" amount="100.00" amtNum={100} received={110}
          toast={<UbToast kind="warning" text="Amount adjusted to the product's maximum." />} /></UbFrame>
      </div>
      <div className="flex gap-16 items-start">
        <UbFrame id="J7" title="Payment History open"><UbS1 {...ubCash} pd="summary" acked={false} histOpen /></UbFrame>
        <UbFrame id="J8" title="Lookup error" note="Red toast with backend message"><UbS1 lookupValue="(949) 875-0000" canSubmit toast={<UbToast kind="error" text="[Backend error message]" />} /></UbFrame>
      </div>
      <div className="flex gap-16 items-start">
        <UbFrame id="J8b" title="Failed after a success (B10.2)" note="Previous details stay; only Clear empties the page"><UbS1 {...ubCash} pd="summary" acked={false} lookupValue="(949) 875-0000" toast={<UbToast kind="error" text="[Backend error message]" />} /></UbFrame>
        <UbFrame id="J9" title="Payment confirmation popup"><UbS1 {...ubCash} overlay={<UbPopup />} /></UbFrame>
      </div>
      <div className="flex gap-16 items-start">
        <UbFrame id="J10" title="Purchase Confirmation"><UbS2 /></UbFrame>
        <UbFrame id="J11" title="Access Denied"><UbDenied /></UbFrame>
      </div>

      <div className="flex flex-col gap-3" data-screen-label="J12">
        <div className="flex items-baseline gap-3"><span className="px-2 h-6 rounded-md bg-text-1 text-white text-[12px] font-bold inline-flex items-center">J12</span><span className="text-[18px] font-bold text-text-1">Loading overlay, toasts & field states</span></div>
        <div className="grid grid-cols-3 gap-8 w-[1960px]">
          <div className="flex flex-col gap-3">{['Logging in into our system...', 'Getting Brand info...Please wait', 'Looking up customer...Please wait', 'Performing Order Payment.', 'Receipt Retrieval.'].map(m => <UbLoading key={m} msg={m} />)}</div>
          <div className="flex flex-col gap-3">
            <UbToast kind="success" text="SUCCESS!! You have successfully made a payment." />
            <UbToast kind="error" text="[Backend error message]" />
            <UbToast kind="error" text="Product not found in eligible products" />
            <UbToast kind="error" text="Receipt Retrieval failed. Error: …" />
            <UbToast kind="error" text="Failed to fetch brand information" />
            <UbToast kind="error" text="Product Fee failed. Error: …" />
            <UbToast kind="error" text="error fetching language preference" />
            <UbToast kind="error" text="Error fetching the user" />
            <UbToast kind="warning" text="Amount adjusted to the product's minimum. (wording not confirmed)" />
          </div>
          <div className="flex flex-col gap-4">
            <UbLookupCard t={t} value="" error={t.errReq} />
            <UbLookupCard t={t} value="(949) 875-81__" error={t.errValid} />
            <UbProductSelection t={t} product={UB_PRODUCT} amtErr amount="" error={t.amtErr(2.5, 100)} />
            <UbProductSelection t={t} openList emptyList />
            <div className="grid grid-cols-3 gap-3">
              {[t.errRecReq, t.errRecMin('$21.00'), t.errRecMax].map(e => <UbField key={e} label={t.received} error={e}><span className="text-[15px] font-bold font-mono text-text-3">$</span></UbField>)}
            </div>
            <div className="grid grid-cols-2 gap-3 items-start">
              <UbPurchaseDetails t={t} state="none" />
              <div className="pb-24"><UbPurchaseDetails t={t} state="cash" method="Cash" methodsOpen cashOnly /></div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-16 items-start">
        <UbFrame id="J13" title="Tablet 900 — Cash"><UbS1 w={900} {...ubCash} /></UbFrame>
        <UbFrame id="J13" title="Narrow 400 — Cash" note="Purchase Details right after Policy"><UbS1 w={400} {...ubCash} /></UbFrame>
        <UbFrame id="J13" title="Tablet 900 — Confirmation"><UbS2 w={900} /></UbFrame>
        <UbFrame id="J13" title="Narrow 400 — Confirmation"><UbS2 w={400} /></UbFrame>
      </div>
      <div className="flex gap-16 items-start">
        <UbFrame id="J14" title="Spanish — Ready to pay (Cash)"><UbS1 lang="es" {...ubCash} method="Efectivo" /></UbFrame>
      </div>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<UbBoard />);
