// Bulk Activation — OPTION B. Same flow (Upload → Review → Process drawer),
// same QPAY tokens, different visual treatment:
//  • Upload: guided two-column layout (steps rail + upload panel)
//  • Review: stat tiles + device row-cards with status accent edge
// Self-contained so it can be compared on the canvas alongside Option A.

const DL_ICON_B = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" /><path d="M7 11l5 5 5-5" /><path d="M4 19h16" />
  </svg>
);
const TRASH_ICON_B = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M6 7l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13M10 11v6M14 11v6" />
  </svg>
);
const FILE_ICON_B = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" /><path d="M14 3v5h5" />
  </svg>
);

const SAMPLE_DEVICES_B = [
  { imei: '353915110045821', sim: '8901410400000001', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Sarpanch', last: 'Sahab', email: 'sampleemail@gmail.com', status: 'pass' },
  { imei: '353915110045822', sim: '8901410400000002', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Thakur', last: 'Sahab', email: 'sampleemail01@gmail.com', status: 'pass' },
  { imei: '353915110045823', sim: '8901410400000003', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Rana', last: 'Sahab', email: 'sampleemail02@gmail.com', status: 'pass' },
  { imei: '353915110045824', sim: '8901410400000004', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Singh', last: 'Sahab', email: 'sampleemail03@gmail.com', status: 'fail', reason: 'SIM already active on another line' },
  { imei: '353915110045825', sim: '8901410400000005', plan: '$65 Unlimited MAX Extra w/ Level Up', price: 65, first: 'Bhatti', last: 'Sahab', email: 'sampleemail04@gmail.com', status: 'pass' },
  { imei: '353915110045826', sim: '8901410400000006', plan: '$45 Unlimited Enhanced Select', price: 45, first: 'Gill', last: 'Sahab', email: 'sampleemail05@gmail.com', status: 'pass' },
];

// Stat tile — big number with a tinted accent.
function StatTile({ label, value, tone }) {
  const tones = {
    neutral: 'border-border-soft bg-surface text-text-1',
    sage: 'border-qp-sage/25 bg-qp-sage/[0.06] text-qp-sage',
    red: 'border-qp-red/25 bg-qp-red/[0.05] text-qp-red',
  };
  return (
    <div className={'flex-1 rounded-xl border px-4 py-3.5 ' + tones[tone]}>
      <div className="text-[26px] font-extrabold tracking-tight-3 font-mono tabular-nums leading-none">{value}</div>
      <div className="text-[11px] font-semibold uppercase tracking-[0.06em] mt-1.5 opacity-80">{label}</div>
    </div>
  );
}

// Device as a row-card with a colored accent edge.
function DeviceCardRow({ d, onRemove }) {
  const fail = d.status === 'fail';
  return (
    <div className={
      'relative flex items-center gap-4 rounded-xl border bg-surface pl-5 pr-3 py-3 transition-colors ' +
      (fail ? 'border-qp-red/30' : 'border-border-soft hover:border-border-strong')
    }>
      <span className={'absolute left-0 top-2 bottom-2 w-1 rounded-full ' + (fail ? 'bg-qp-red' : 'bg-qp-sage')} />
      <div className={'w-9 h-9 rounded-full grid place-items-center flex-shrink-0 text-white ' + (fail ? 'bg-qp-red' : 'bg-qp-sage')}>
        <span className="w-4 h-4 inline-flex">{fail ? Icon.close : Icon.check}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[13.5px] font-bold text-text-1 truncate">{d.first} {d.last}</span>
          <span className="text-[11px] text-text-3">·</span>
          <span className="text-[12px] text-text-2 truncate">{d.email}</span>
        </div>
        <div className="text-[12px] text-text-2 mt-0.5 truncate">{d.plan}</div>
        {fail && d.reason && <div className="text-[11px] text-qp-red/90 mt-1 leading-snug">{d.reason}</div>}
      </div>
      <div className="hidden md:flex flex-col items-end gap-0.5 flex-shrink-0 pr-1">
        <span className="text-[11px] font-mono tabular-nums text-text-2">IMEI {d.imei}</span>
        <span className="text-[11px] font-mono tabular-nums text-text-3">SIM {d.sim}</span>
      </div>
      <div className="text-[14px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums flex-shrink-0 w-14 text-right">
        {fail ? '—' : '$' + d.price}
      </div>
      <button onClick={onRemove} title="Remove device"
        className="w-8 h-8 grid place-items-center rounded-lg text-text-3 hover:text-qp-red hover:bg-qp-red/8 transition-colors flex-shrink-0">
        <span className="w-[16px] h-[16px] inline-flex">{TRASH_ICON_B}</span>
      </button>
    </div>
  );
}

function ProcessDrawerB({ onClose, contained }) {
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

const HOW_STEPS = [
  { t: 'Download the template', d: 'Grab the QPAY .xlsx sheet with the required columns.' },
  { t: 'Fill in your devices', d: 'One row per line — IMEI, SIM, plan, name, and email.' },
  { t: 'Upload & review', d: 'Drop the file here, then check pass/fail before processing.' },
];

function BulkActivationRedesignB({ onCancel, onAdd, initialStage = 'upload', initialFile = null, startModal = false }) {
  const [stage, setStage] = React.useState(initialStage);
  const [file, setFile] = React.useState(initialFile);
  const [devices, setDevices] = React.useState(initialStage === 'review' ? SAMPLE_DEVICES_B : []);
  const [dragOver, setDragOver] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [modal, setModal] = React.useState(startModal);
  const fileRef = React.useRef(null);

  const failed = devices.filter(d => d.status === 'fail').length;
  const passed = devices.length - failed;
  const total = devices.filter(d => d.status === 'pass').reduce((s, d) => s + d.price, 0);

  const fire = (msg) => { setToast(msg); clearTimeout(window.__bulkToastB); window.__bulkToastB = setTimeout(() => setToast(null), 2600); };
  const pickFile = (f) => { if (!f) f = { name: 'AttBulkSample (1).xlsx', size: 18234 }; setFile(f); };
  const submit = () => { setDevices(SAMPLE_DEVICES_B); setStage('review'); };
  const process = () => {
    if (onAdd) onAdd({
      title: 'AT&T · Bulk Activation',
      sub: `${passed} ${passed === 1 ? 'line' : 'lines'} · batch upload`,
      price: total, icon: Icon.bulk,
      meta: { bulk: true, count: passed, devices: devices.filter(d => d.status === 'pass') },
    });
    setModal(true);
  };

  const steps = [{ n: 1, label: 'UPLOAD' }, { n: 2, label: 'REVIEW' }];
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
        {/* ── STEP 1 — Upload (guided two-column) ───────────── */}
        {stage === 'upload' && (
          <div className="anim-in grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-7">
            {/* Steps rail */}
            <div>
              <h3 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">How it works</h3>
              <div className="flex flex-col gap-4 mt-4">
                {HOW_STEPS.map((s, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-qp-red/10 text-qp-red grid place-items-center text-[12px] font-bold flex-shrink-0">{i + 1}</div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-1">{s.t}</div>
                      <div className="text-[12px] text-text-2 leading-snug mt-0.5">{s.d}</div>
                    </div>
                  </div>
                ))}
              </div>
              <BtnGhost
                onClick={() => fire('Template downloaded — QPAY_Bulk_Template.xlsx')}
                className="border border-border-soft mt-5 w-full justify-center">
                <span className="w-4 h-4 inline-flex">{DL_ICON_B}</span><span>Download template</span>
              </BtnGhost>
            </div>

            {/* Upload panel */}
            <div className="flex flex-col">
              {!file ? (
                <div
                  onClick={() => fileRef.current && fileRef.current.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setDragOver(false); pickFile(); }}
                  className={
                    'flex-1 cursor-pointer rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center px-6 py-16 transition-colors ' +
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
                <div className="flex-1 rounded-2xl border border-qp-sage/30 bg-qp-sage/[0.05] flex flex-col items-center justify-center text-center px-6 py-16">
                  <div className="w-16 h-16 rounded-2xl bg-qp-sage/12 text-qp-sage grid place-items-center mb-4">
                    <span className="w-8 h-8 inline-flex">{FILE_ICON_B}</span>
                  </div>
                  <div className="text-[15px] font-bold tracking-tight-2 text-text-1">{file.name}</div>
                  <div className="text-[12px] text-text-2 mt-1">{file.size ? (file.size / 1024).toFixed(1) + ' KB' : ''} · ready to submit</div>
                  <button onClick={() => setFile(null)}
                    className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-2 hover:text-qp-red transition-colors">
                    <span className="w-4 h-4 inline-flex">{TRASH_ICON_B}</span>Remove file
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 2 — Review (stat tiles + row-cards) ──────── */}
        {stage === 'review' && (
          <div className="anim-in">
            <div className="flex items-center gap-3 mb-4">
              <StatTile label="Total devices" value={devices.length} tone="neutral" />
              <StatTile label="Passed" value={passed} tone="sage" />
              <StatTile label="Failed" value={failed} tone="red" />
            </div>

            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0">Uploaded devices</h2>
                <p className="text-[12px] text-text-2 mt-0.5 mb-0">Parsed from {file?.name || 'your file'} — review before processing.</p>
              </div>
              <BtnGhost onClick={() => { setStage('upload'); setDevices([]); setFile(null); }}>
                <span className="w-4 h-4 inline-flex">{TRASH_ICON_B}</span><span>Clear all</span>
              </BtnGhost>
            </div>

            <div className="flex flex-col gap-2.5">
              {devices.map((d, i) => (
                <DeviceCardRow key={i} d={d} onRemove={() => setDevices(arr => arr.filter((_, j) => j !== i))} />
              ))}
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
              <BtnPrimary disabled={passed === 0} onClick={process}>
                Process {passed} {passed === 1 ? 'device' : 'devices'} · ${total.toFixed(2)}
              </BtnPrimary>
            </FlowFooter>
          </div>
        )}
      </FlowCard>

      {/* Upload-stage footer (outside the grid so it spans full width) */}
      {stage === 'upload' && (
        <div className="max-w-[1040px] mx-auto mt-4 flex items-center">
          <BtnGhost onClick={onCancel}><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Cancel</span></BtnGhost>
          <div className="flex-1" />
          <BtnPrimary disabled={!file} onClick={submit}>
            <span>Next</span>
            <span className="w-4 h-4 inline-flex" style={{ transform: 'rotate(180deg)' }}>{Icon.back}</span>
          </BtnPrimary>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 anim-toast">
          <div className="flex items-center gap-2.5 bg-text-1 text-bg rounded-xl px-4 py-3 shadow-qp-lg">
            <span className="w-4 h-4 inline-flex text-qp-sage">{Icon.check}</span>
            <span className="text-[12.5px] font-semibold">{toast}</span>
          </div>
        </div>
      )}

      {modal && <ProcessDrawerB contained={startModal} onClose={() => { setModal(false); if (!startModal) onCancel && onCancel(); }} />}
    </div>
  );
}

Object.assign(window, { BulkActivationRedesignB });
