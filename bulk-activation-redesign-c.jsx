// Bulk Activation — OPTION C.
// Step 1: Option A's template-download chip + Option B's guided two-column layout.
// Step 2: Option A's table, but IMEI/SIM stacked in one cell and Name/Email stacked
//         in another → fewer columns, and the per-row delete is removed.
// Same flow, same QPAY tokens. Self-contained for canvas comparison.

const DL_ICON_C = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" /><path d="M7 11l5 5 5-5" /><path d="M4 19h16" />
  </svg>
);
const FILE_ICON_C = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" /><path d="M14 3v5h5" />
  </svg>
);

const SAMPLE_DEVICES_C = [
  { imei: '353915110045821', sim: '8901410400000001', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Sarpanch', last: 'Sahab', email: 'sampleemail@gmail.com', status: 'pass' },
  { imei: '353915110045822', sim: '8901410400000002', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Thakur', last: 'Sahab', email: 'sampleemail01@gmail.com', status: 'pass' },
  { imei: '353915110045823', sim: '8901410400000003', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Rana', last: 'Sahab', email: 'sampleemail02@gmail.com', status: 'pass' },
  { imei: '353915110045824', sim: '8901410400000004', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Singh', last: 'Sahab', email: 'sampleemail03@gmail.com', status: 'fail', reason: 'SIM already active on another line' },
  { imei: '353915110045825', sim: '8901410400000005', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Bhatti', last: 'Sahab', email: 'sampleemail04@gmail.com', status: 'pass' },
  { imei: '353915110045826', sim: '8901410400000006', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Gill', last: 'Sahab', email: 'sampleemail05@gmail.com', status: 'pass' },
];

// All-pass variant — every record validates clean (no failures).
const SAMPLE_DEVICES_C_ALLPASS = SAMPLE_DEVICES_C.map(d => ({ ...d, status: 'pass', reason: undefined }));

function StatusBadgeC({ status }) {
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

// Two-line stacked cell: primary label on top, secondary muted below.
function StackCell({ topLabel, top, botLabel, bot, mono }) {
  return (
    <div className="leading-tight">
      <div className={'text-[12.5px] text-text-1 ' + (mono ? 'font-mono tabular-nums' : '')}>
        <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3 mr-1.5">{topLabel}</span>{top}
      </div>
      <div className={'text-[12px] text-text-2 mt-1 ' + (mono ? 'font-mono tabular-nums' : '')}>
        <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3 mr-1.5">{botLabel}</span>{bot}
      </div>
    </div>
  );
}

function DeviceTableC({ devices }) {
  return (
    <div className="border border-border-soft rounded-xl overflow-hidden bg-surface">
      <div className="overflow-x-auto scroll-thin">
        <table className="w-full border-collapse text-left min-w-[720px]">
          <thead>
            <tr className="bg-surface-2 border-b border-border-soft">
              {['Device', 'Plan', 'Customer', 'Status'].map((h, i) => (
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
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <StackCell topLabel="IMEI" top={d.imei} botLabel="SIM" bot={d.sim} mono />
                  </td>
                  <td className="px-4 py-3.5 text-[12.5px] text-text-1 max-w-[220px]">{d.plan}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <StackCell topLabel="Name" top={`${d.first} ${d.last}`} botLabel="Email" bot={d.email} />
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadgeC status={d.status} />
                    {fail && d.reason && (
                      <div className="text-[11px] text-qp-red/90 mt-1.5 leading-snug max-w-[180px]">{d.reason}</div>
                    )}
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

function ProcessDrawerC({ onClose, contained }) {
  return (
    <div className={(contained ? 'absolute' : 'fixed') + ' inset-0 z-50 anim-in'} style={{ background: 'rgba(24,24,18,0.45)' }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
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
            <p className="text-[13px] text-text-2 leading-snug mt-3 mb-0">Thank you for choosing IAS!</p>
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

const HOW_STEPS_C = [
  { t: 'Download the template', d: 'Grab the QPAY .xlsx sheet with the required columns.' },
  { t: 'Fill in your devices', d: 'One row per line — IMEI, SIM, plan, name, and email.' },
  { t: 'Upload & review', d: 'Drop the file here, then check pass/fail before processing.' },
];

function BulkActivationRedesignC({ onCancel, onAdd, initialStage = 'list', initialFile = null, startModal = false, allPass = false }) {
  const baseSet = allPass ? SAMPLE_DEVICES_C_ALLPASS : SAMPLE_DEVICES_C;
  const [stage, setStage] = React.useState(initialStage);
  const [file, setFile] = React.useState(initialFile);
  const [devices, setDevices] = React.useState(initialStage === 'review' ? baseSet : []);
  const [dragOver, setDragOver] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [modal, setModal] = React.useState(startModal);
  const fileRef = React.useRef(null);

  const failed = devices.filter(d => d.status === 'fail').length;
  const passed = devices.length - failed;
  const total = devices.filter(d => d.status === 'pass').reduce((s, d) => s + d.price, 0);

  const fire = (msg) => { setToast(msg); clearTimeout(window.__bulkToastC); window.__bulkToastC = setTimeout(() => setToast(null), 2600); };
  const pickFile = (f) => { if (!f) f = { name: 'AttBulkSample (1).xlsx', size: 18234 }; setFile(f); };
  const submit = () => { setDevices(baseSet); setStage('review'); };
  const process = () => {
    if (onAdd) onAdd({
      title: 'AT&T · Bulk Activation',
      sub: `${passed} ${passed === 1 ? 'line' : 'lines'} · batch upload`,
      price: total, icon: Icon.bulk,
      meta: { bulk: true, count: passed, devices: devices.filter(d => d.status === 'pass') },
    });
    setModal(true);
  };

  const [listToast, setListToast] = React.useState(null);
  if (stage === 'list') return (
    <div className="w-full relative">
      <FlowHead onBack={onCancel} title="Bulk Activation" sub="Activate multiple lines at once by uploading a spreadsheet." carrierId="att" />
      <POBulkView lockCarrier="att" onUpload={() => { setStage('upload'); setFile(null); setDevices([]); }}
        notify={(m) => { setListToast(m); clearTimeout(window.__baToast); window.__baToast = setTimeout(() => setListToast(null), 2200); }} />
      {listToast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-text-1 text-bg text-[12.5px] font-semibold shadow-qp-lg">{listToast}</div>}
    </div>
  );

  const steps = [{ n: 1, label: 'UPLOAD' }, { n: 2, label: 'REVIEW' }];
  const step = stage === 'upload' ? 1 : 2;

  return (
    <div className="w-full relative">
      <FlowHead
        onBack={() => setStage('list')}
        title="Bulk Activation"
        sub="Activate multiple lines at once by uploading a spreadsheet."
        carrierId="att"
        step={step}
        steps={steps}
      />

      <FlowCard>
        {/* ── STEP 1 — Template chip (A) + guided two-column (B) ── */}
        {stage === 'upload' && (
          <div className="anim-in">
            {/* Template download chip — from Option A */}
            <div className="flex items-center gap-3 bg-surface border border-border-soft rounded-xl p-3.5 mb-6">
              <div className="w-10 h-10 rounded-lg bg-qp-yellow/15 text-[#8A6A00] grid place-items-center flex-shrink-0">
                <span className="w-[20px] h-[20px] inline-flex">{FILE_ICON_C}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-text-1">Bulk activation template</div>
                <div className="text-[11px] text-text-2">.xlsx · columns: IMEI, SIM, Plan, First name, Last name, Email</div>
              </div>
              <BtnGhost onClick={() => fire('Template downloaded — QPAY_Bulk_Template.xlsx')} className="border border-border-soft">
                <span className="w-4 h-4 inline-flex">{DL_ICON_C}</span><span>Download sample</span>
              </BtnGhost>
            </div>

            {/* Guided two-column — from Option B */}
            <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-7">
              <div>
                <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">How it works</h3>
                <div className="flex flex-col gap-4 mt-4">
                  {HOW_STEPS_C.map((s, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-qp-red/10 text-qp-red grid place-items-center text-[12px] font-bold flex-shrink-0">{i + 1}</div>
                      <div>
                        <div className="text-[13px] font-semibold text-text-1">{s.t}</div>
                        <div className="text-[12px] text-text-2 leading-snug mt-0.5">{s.d}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col">
                {!file ? (
                  <div
                    onClick={() => fileRef.current && fileRef.current.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => { e.preventDefault(); setDragOver(false); pickFile(); }}
                    className={
                      'flex-1 cursor-pointer rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center px-6 py-14 transition-colors ' +
                      (dragOver ? 'border-qp-red bg-qp-red/[0.04]' : 'border-border-strong hover:border-qp-red hover:bg-surface-2')
                    }>
                    <div className="w-16 h-16 rounded-2xl bg-qp-red/8 text-qp-red grid place-items-center mb-4">
                      <span className="w-8 h-8 inline-flex">{Icon.upload}</span>
                    </div>
                    <div className="text-[16px] font-bold tracking-tight-2 text-text-1">Drop your device sheet here</div>
                    <div className="text-[12.5px] text-text-2 mt-1.5 max-w-[340px]">or click to browse — accepts .xlsx or .csv, up to 500 lines per batch</div>
                    <input ref={fileRef} type="file" accept=".xlsx,.csv" className="hidden" onChange={(e) => pickFile(e.target.files[0] || null)} />
                  </div>
                ) : (
                  <div className="flex-1 rounded-2xl border border-qp-sage/30 bg-qp-sage/[0.05] flex flex-col items-center justify-center text-center px-6 py-14">
                    <div className="w-16 h-16 rounded-2xl bg-qp-sage/12 text-qp-sage grid place-items-center mb-4">
                      <span className="w-8 h-8 inline-flex">{FILE_ICON_C}</span>
                    </div>
                    <div className="text-[15px] font-bold tracking-tight-2 text-text-1">{file.name}</div>
                    <div className="text-[12px] text-text-2 mt-1">{file.size ? (file.size / 1024).toFixed(1) + ' KB' : ''} · ready to submit</div>
                    <button onClick={() => setFile(null)}
                      className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-2 hover:text-qp-red transition-colors">
                      <span className="w-4 h-4 inline-flex">{DL_ICON_C}</span>Remove file
                    </button>
                  </div>
                )}
              </div>
            </div>

            <FlowFooter>
              <BtnGhost onClick={() => setStage('list')}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Cancel</span></BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={!file} onClick={submit}>
                <span>Next</span>
                <span className="w-4 h-4 inline-flex" style={{ transform: 'rotate(180deg)' }}>{Icon.back}</span>
              </BtnPrimary>
            </FlowFooter>
          </div>
        )}

        {/* ── STEP 2 — Table (A) with merged columns, no delete ── */}
        {stage === 'review' && (
          <div className="anim-in">
            <div className="mb-4">
              <h2 className="text-[17px] font-bold tracking-tight-3 text-text-1 m-0">Uploaded devices</h2>
              <p className="text-[12.5px] text-text-2 mt-1 mb-0">Parsed from {file?.name || 'your file'} — review before processing.</p>
            </div>
            <DeviceTableC devices={devices} />

            <div className="flex flex-wrap items-center gap-2 mt-4 bg-surface-2 border border-border-soft rounded-xl px-4 py-3">
              <BtnGhost onClick={() => { setStage('upload'); setDevices([]); setFile(null); }} className="border border-border-soft bg-surface">
                <span className="w-4 h-4 inline-flex">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M15 9l-6 6M9 9l6 6" /></svg>
                </span>
                <span>Clear all</span>
              </BtnGhost>
              <div className="flex-1" />
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-2 bg-surface-2 border border-border-soft px-2.5 py-1 rounded-full">
                Total
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-text-1 text-bg text-[10px] font-bold font-mono tabular-nums">{devices.length}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-qp-sage bg-qp-sage/10 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-qp-sage shadow-[0_0_0_3px_rgba(22,139,106,0.18)]" />
                {passed} Ready
              </span>
              {failed > 0 && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-qp-red bg-qp-red/10 px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-qp-red shadow-[0_0_0_3px_rgba(185,35,29,0.18)]" />
                  {failed} Failed
                </span>
              )}
            </div>

            {failed > 0 && (
              <div className="mt-4 flex items-start gap-3 p-3.5 bg-qp-red/[0.05] border border-qp-red/20 rounded-xl">
                <div className="w-6 h-6 grid place-items-center text-qp-red flex-shrink-0 mt-0.5">
                  <span className="w-5 h-5 inline-flex">{Icon.warning}</span>
                </div>
                <div className="text-[12px] text-text-1 leading-snug">
                  <strong className="font-bold">{failed} device failed validation.</strong> Failed lines are skipped during processing — fix the source row and re-upload, or remove it from the batch.
                </div>
              </div>
            )}

            <FlowFooter>
              <BtnGhost onClick={() => setStage('upload')}>
                <span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span>
              </BtnGhost>
              <div className="flex-1" />
              <BtnPrimary disabled={passed === 0 || failed > 0} onClick={process}>
                Process devices
              </BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 anim-toast">
          <div className="flex items-center gap-2.5 bg-text-1 text-bg rounded-xl px-4 py-3 shadow-qp-lg">
            <span className="w-4 h-4 inline-flex text-qp-sage">{Icon.check}</span>
            <span className="text-[12.5px] font-semibold">{toast}</span>
          </div>
        </div>
      )}

      {modal && <ProcessDrawerC contained={startModal} onClose={() => { setModal(false); if (!startModal) { setStage('list'); setFile(null); setDevices([]); } }} />}
    </div>
  );
}

Object.assign(window, { BulkActivationRedesignC });
