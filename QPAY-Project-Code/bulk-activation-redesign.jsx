// Bulk Activation — redesigned in the QPAY design system.
// Flow mirrors the legacy spec: Upload (download template → attach → submit)
// → Review parsed devices table → Process (confirmation).
// Standalone, mergeable: same FlowHead / FlowCard / Btn* primitives as the app.

const DL_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" /><path d="M7 11l5 5 5-5" /><path d="M4 19h16" />
  </svg>
);
const TRASH_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M6 7l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13M10 11v6M14 11v6" />
  </svg>
);
const FILE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" /><path d="M14 3v5h5" />
  </svg>
);

// Sample batch produced by parsing the uploaded sheet. One failed row exercises
// the error state (legacy footer always exposes a "Failed Devices" count).
const SAMPLE_DEVICES = [
  { imei: '353915110045821', sim: '8901410400000001', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Sarpanch', last: 'Sahab', email: 'sampleemail@gmail.com', status: 'pass' },
  { imei: '353915110045822', sim: '8901410400000002', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Thakur', last: 'Sahab', email: 'sampleemail01@gmail.com', status: 'pass' },
  { imei: '353915110045823', sim: '8901410400000003', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Rana', last: 'Sahab', email: 'sampleemail02@gmail.com', status: 'pass' },
  { imei: '353915110045824', sim: '8901410400000004', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Singh', last: 'Sahab', email: 'sampleemail03@gmail.com', status: 'fail', reason: 'SIM already active on another line' },
  { imei: '353915110045825', sim: '8901410400000005', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Bhatti', last: 'Sahab', email: 'sampleemail04@gmail.com', status: 'pass' },
  { imei: '353915110045826', sim: '8901410400000006', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Gill', last: 'Sahab', email: 'sampleemail05@gmail.com', status: 'pass' },
];

function StatusBadge({ status }) {
  const pass = status === 'pass';
  return (
    <span className={
      'inline-flex items-center gap-1.5 text-[11px] font-bold rounded-full pl-1.5 pr-2.5 py-1 ' +
      (pass ? 'bg-qp-sage/12 text-qp-sage' : 'bg-qp-red/10 text-qp-red')
    }>
      <span className={'w-4 h-4 inline-flex rounded-full items-center justify-center text-white ' + (pass ? 'bg-qp-sage' : 'bg-qp-red')}>
        <span className="w-2.5 h-2.5 inline-flex">{pass ? Icon.check : Icon.close}</span>
      </span>
      {pass ? 'Pass' : 'Fail'}
    </span>
  );
}

function DeviceTable({ devices, onRemove }) {
  return (
    <div className="border border-border-soft rounded-xl overflow-hidden bg-surface">
      <div className="overflow-x-auto scroll-thin">
        <table className="w-full border-collapse text-left min-w-[860px]">
          <thead>
            <tr className="bg-surface-2 border-b border-border-soft">
              {['IMEI', 'SIM / ICCID', 'Plan', 'Customer', 'Email', 'Status', ''].map((h, i) => (
                <th key={i} className="text-[10px] font-bold uppercase tracking-[0.07em] text-text-3 px-4 py-3 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {devices.map((d, i) => {
              const fail = d.status === 'fail';
              return (
                <tr key={i} className={
                  'border-b border-border-soft last:border-0 align-top transition-colors ' +
                  (fail ? 'bg-qp-red/[0.035]' : 'hover:bg-surface-2')
                }>
                  <td className="px-4 py-3 text-[12.5px] font-mono tabular-nums text-text-1 whitespace-nowrap">{d.imei}</td>
                  <td className="px-4 py-3 text-[12.5px] font-mono tabular-nums text-text-2 whitespace-nowrap">{d.sim}</td>
                  <td className="px-4 py-3 text-[12.5px] text-text-1 max-w-[220px]">{d.plan}</td>
                  <td className="px-4 py-3 text-[12.5px] text-text-1 whitespace-nowrap">{d.first} {d.last}</td>
                  <td className="px-4 py-3 text-[12.5px] text-text-2 whitespace-nowrap">{d.email}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.status} />
                    {fail && d.reason && (
                      <div className="text-[11px] text-qp-red/90 mt-1.5 leading-snug max-w-[180px]">{d.reason}</div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button
                      onClick={() => onRemove(i)}
                      title="Remove device"
                      className="w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-qp-red hover:bg-qp-red/8 transition-colors">
                      <span className="w-[16px] h-[16px] inline-flex">{TRASH_ICON}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProcessDrawer({ count, total, onClose, contained }) {
  return (
    <div className={(contained ? 'absolute' : 'fixed') + ' inset-0 z-50 anim-in'} style={{ background: 'rgba(24,24,18,0.45)' }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-0 right-0 h-full w-full max-w-[440px] bg-surface shadow-qp-lg border-l border-border-soft flex flex-col anim-drawer">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-soft">
          <h3 className="text-[16px] font-bold tracking-tight-3 text-text-1 m-0">Order submitted</h3>
          <button onClick={onClose} title="Close"
            className="w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2 transition-colors">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin px-6 py-7">
          <div className="flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-qp-sage/12 text-qp-sage grid place-items-center mb-4">
              <span className="w-7 h-7 inline-flex spin-slow">{Icon.refill}</span>
            </div>
            <h4 className="text-[19px] font-bold tracking-tight-3 text-text-1 m-0">Your order is being processed</h4>
            <p className="text-[13px] text-text-2 leading-snug mt-2 mb-0 max-w-[320px]">
              We appreciate your patience as we are processing your order.
            </p>
            <p className="text-[13px] text-text-2 leading-snug mt-3 mb-0">
              Thank you for choosing IAS!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-6 py-4 border-t border-border-soft bg-surface-2">
          <BtnGhost onClick={onClose}>Close</BtnGhost>
          <div className="flex-1" />
          <BtnPrimary onClick={onClose}>Check order status</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

function BulkActivationRedesign({ onCancel, onAdd, tr, initialStage = 'upload', initialFile = null, startModal = false }) {
  const [stage, setStage] = React.useState(initialStage); // upload | review
  const [file, setFile] = React.useState(initialFile);
  const [devices, setDevices] = React.useState(initialStage === 'review' ? SAMPLE_DEVICES : []);
  const [dragOver, setDragOver] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [modal, setModal] = React.useState(startModal);

  const fileRef = React.useRef(null);

  const failed = devices.filter(d => d.status === 'fail').length;
  const passed = devices.length - failed;
  const total = devices.filter(d => d.status === 'pass').reduce((s, d) => s + d.price, 0);

  const fire = (msg) => { setToast(msg); clearTimeout(window.__bulkToast); window.__bulkToast = setTimeout(() => setToast(null), 2600); };

  const pickFile = (f) => {
    if (!f) f = { name: 'AttBulkSample (1).xlsx', size: 18234 };
    setFile(f);
  };

  const submit = () => {
    setDevices(SAMPLE_DEVICES);
    setStage('review');
  };

  const process = () => {
    if (onAdd) {
      onAdd({
        title: 'AT&T · Bulk Activation',
        sub: `${passed} ${passed === 1 ? 'line' : 'lines'} · batch upload`,
        price: total,
        icon: Icon.bulk,
        meta: { bulk: true, count: passed, devices: devices.filter(d => d.status === 'pass') },
      });
    }
    setModal(true);
  };

  const steps = [
    { n: 1, label: 'UPLOAD' },
    { n: 2, label: 'REVIEW' },
  ];
  const step = stage === 'upload' ? 1 : 2;

  return (
    <div className="max-w-[1040px] mx-auto relative">
      <FlowHead
        onBack={onCancel}
        title="Bulk Activation"
        sub="Activate multiple AT&T lines in one batch — upload a device sheet, review, and process."
        step={step}
        steps={steps}
      />

      <FlowCard>
        {/* ── STEP 1 — File upload ─────────────────────────── */}
        {stage === 'upload' && (
          <div className="anim-in">
            <FlowSection num={1} title="Upload device file" sub="Fill in the QPAY bulk template, then upload it here.">
              {/* Template download */}
              <div className="flex items-center gap-3 bg-surface border border-border-soft rounded-xl p-3.5 mb-4">
                <div className="w-10 h-10 rounded-lg bg-qp-yellow/15 text-[#8A6A00] grid place-items-center flex-shrink-0">
                  <span className="w-[20px] h-[20px] inline-flex">{FILE_ICON}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-text-1">Bulk activation template</div>
                  <div className="text-[11px] text-text-2">.xlsx · columns: IMEI, SIM, Plan, First name, Last name, Email</div>
                </div>
                <BtnGhost
                  onClick={() => fire('Template downloaded — QPAY_Bulk_Template.xlsx')}
                  className="border border-border-soft">
                  <span className="w-4 h-4 inline-flex">{DL_ICON}</span><span>Download</span>
                </BtnGhost>
              </div>

              {/* Dropzone / file chip */}
              {!file ? (
                <div
                  onClick={() => fileRef.current && fileRef.current.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setDragOver(false); pickFile(); }}
                  className={
                    'cursor-pointer rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center px-6 py-10 transition-colors ' +
                    (dragOver ? 'border-qp-red bg-qp-red/[0.04]' : 'border-border-strong hover:border-qp-red hover:bg-surface-2')
                  }>
                  <div className="w-12 h-12 rounded-xl bg-surface-2 border border-border-soft text-text-2 grid place-items-center mb-3">
                    <span className="w-6 h-6 inline-flex">{Icon.upload}</span>
                  </div>
                  <div className="text-[14px] font-semibold text-text-1">Choose a file or drag &amp; drop</div>
                  <div className="text-[12px] text-text-2 mt-1">Accepts .xlsx or .csv · up to 500 lines per batch</div>
                  <input ref={fileRef} type="file" accept=".xlsx,.csv" className="hidden"
                    onChange={(e) => pickFile(e.target.files[0] || null)} />
                </div>
              ) : (
                <div className="flex items-center gap-3 bg-surface border border-border-soft rounded-xl p-3.5">
                  <div className="w-10 h-10 rounded-lg bg-qp-sage/12 text-qp-sage grid place-items-center flex-shrink-0">
                    <span className="w-[20px] h-[20px] inline-flex">{FILE_ICON}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-text-1 truncate">{file.name}</div>
                    <div className="text-[11px] text-text-2">{file.size ? (file.size / 1024).toFixed(1) + ' KB' : ''} · ready to submit</div>
                  </div>
                  <button
                    onClick={() => setFile(null)}
                    title="Remove file"
                    className="w-9 h-9 grid place-items-center rounded-lg text-text-3 hover:text-qp-red hover:bg-qp-red/8 transition-colors">
                    <span className="w-[18px] h-[18px] inline-flex">{TRASH_ICON}</span>
                  </button>
                </div>
              )}
            </FlowSection>

            <FlowFooter>
              <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Cancel</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!file} onClick={submit}>
                <span>Next</span>
                <span className="w-4 h-4 inline-flex" style={{transform:'rotate(180deg)'}}>{Icon.back}</span>
              </BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ── STEP 2 — Review ───────────────────────────────── */}
        {stage === 'review' && (
          <div className="anim-in">
            <div className="mb-4">
              <h2 className="text-[17px] font-bold tracking-tight-3 text-text-1 m-0">Uploaded devices</h2>
              <p className="text-[12.5px] text-text-2 mt-1 mb-0">Parsed from {file?.name || 'your file'} — review before processing.</p>
            </div>
            <DeviceTable devices={devices} onRemove={(i) => setDevices(arr => arr.filter((_, j) => j !== i))} />

            {/* Counts */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-text-2">Total devices</span>
                  <span className="text-[13px] font-bold text-text-1 font-mono tabular-nums">{devices.length}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-text-2">Passed</span>
                  <span className="text-[13px] font-bold text-qp-sage font-mono tabular-nums">{passed}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-text-2">Failed</span>
                  <span className={'text-[13px] font-bold font-mono tabular-nums ' + (failed ? 'text-qp-red' : 'text-text-3')}>{failed}</span>
                </div>
                <div className="flex-1" />
                <BtnGhost onClick={() => { setStage('upload'); setDevices([]); setFile(null); }}>
                  <span className="w-4 h-4 inline-flex">{TRASH_ICON}</span><span>Clear all</span>
                </BtnGhost>
              </div>

              {failed > 0 && (
                <div className="mt-4 flex items-start gap-3 p-3.5 bg-qp-red/[0.05] border border-qp-red/20 rounded-xl">
                  <div className="w-6 h-6 grid place-items-center text-qp-red flex-shrink-0 mt-0.5">
                    <span className="w-5 h-5 inline-flex">{Icon.warning}</span>
                  </div>
                  <div className="text-[12px] text-text-1 leading-snug">
                    <strong className="font-bold">{failed} device {failed === 1 ? 'failed' : 'failed'} validation.</strong> Failed lines are skipped during processing — fix the source row and re-upload, or remove it from the batch.
                  </div>
                </div>
              )}

            <FlowFooter>
              <BtnGhost onClick={() => setStage('upload')}>
                <span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span>
              </BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={passed === 0} onClick={process}>
                Process {passed} {passed === 1 ? 'device' : 'devices'} · ${total.toFixed(2)}
              </BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 anim-toast">
          <div className="flex items-center gap-2.5 bg-text-1 text-bg rounded-xl px-4 py-3 shadow-qp-lg">
            <span className="w-4 h-4 inline-flex text-qp-sage">{Icon.check}</span>
            <span className="text-[12.5px] font-semibold">{toast}</span>
          </div>
        </div>
      )}

      {modal && <ProcessDrawer count={passed} total={total} contained={startModal} onClose={() => { setModal(false); if (!startModal) onCancel && onCancel(); }} />}
    </div>
  );
}

Object.assign(window, { BulkActivationRedesign });
