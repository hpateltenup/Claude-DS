// Add Store — shared field parts: label, error, select, date picker, info popover, upload cards, documents section.

function ASLabel({ children, req, info }) {
  return (
    <FieldLabel className="flex items-center gap-1">
      {children}{req && <span className="text-qp-red">*</span>}
      {info && <span title={info} className="w-3.5 h-3.5 inline-flex text-text-3 cursor-help normal-case">{Icon.info}</span>}
    </FieldLabel>
  );
}

function ASErr({ show, children }) {
  return show ? <div className="text-[11px] font-semibold text-qp-red mt-1.5">{children}</div> : null;
}

const asBad = (bad) => bad ? ' !border-qp-red' : '';

function ASSelect({ value, onChange, placeholder, options, disabled, invalid }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}
        className={'w-full appearance-none bg-surface border border-border-soft rounded-lg outline-none text-[13px] py-3 pl-3 pr-9 transition-colors focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] disabled:bg-surface-2 disabled:cursor-not-allowed ' + (value ? 'text-text-1' : 'text-text-3') + asBad(invalid)}>
        <option value="">{placeholder}</option>
        {options.map((o) => { const v = typeof o === 'string' ? o : o.value, l = typeof o === 'string' ? o : o.label; return <option key={v} value={v} className="text-text-1">{l}</option>; })}
      </select>
      <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 inline-flex text-text-3 pointer-events-none">{Icon.chevronDown}</span>
    </div>
  );
}

const ASCalIco = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>;
const AS_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const asPad = (n) => String(n).padStart(2, '0');

function ASDatePicker({ value, onChange, invalid }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const ty = today.getFullYear(), tm = today.getMonth();
  const parsed = /^(\d{2})\/(\d{2})\/(\d{4})$/.test(value) ? new Date(+value.slice(6), +value.slice(0, 2) - 1, +value.slice(3, 5)) : null;
  const [open, setOpen] = React.useState(false);
  const [view, setView] = React.useState(() => parsed ? { y: parsed.getFullYear(), m: parsed.getMonth() } : { y: ty - 30, m: tm });
  const wrap = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const h = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  const go = (y, m) => { if (m < 0) { y--; m = 11; } if (m > 11) { y++; m = 0; } if (y > ty || (y === ty && m > tm)) { y = ty; m = tm; } setView({ y, m }); };
  const first = new Date(view.y, view.m, 1).getDay(), dim = new Date(view.y, view.m + 1, 0).getDate();
  const cells = Array.from({ length: first }, () => null).concat(Array.from({ length: dim }, (_, i) => i + 1));
  const atMax = view.y === ty && view.m === tm;
  const sel = 'appearance-none bg-surface-2 border border-border-soft rounded-md text-[12.5px] font-semibold text-text-1 py-1.5 px-2 outline-none focus:border-qp-red cursor-pointer';
  return (
    <div ref={wrap} className="relative">
      <div className="relative">
        <FieldInput readOnly value={value} placeholder="MM/DD/YYYY" onClick={() => setOpen((o) => !o)} mono className={'cursor-pointer pr-10' + asBad(invalid)} />
        <button type="button" onClick={() => setOpen((o) => !o)} className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 grid place-items-center text-text-3 hover:text-text-1"><span className="w-4 h-4 inline-flex">{ASCalIco}</span></button>
      </div>
      {open && (
        <div className="absolute left-0 top-full mt-2 w-[296px] z-40 bg-surface border border-border-soft rounded-xl shadow-qp-lg p-3 anim-in">
          <div className="flex items-center gap-1.5 mb-2.5">
            <button type="button" onClick={() => go(view.y, view.m - 1)} className="w-8 h-8 grid place-items-center rounded-md text-text-2 hover:bg-surface-2"><span className="w-4 h-4 inline-flex">{Icon.back}</span></button>
            <select value={view.m} onChange={(e) => go(view.y, +e.target.value)} className={sel + ' flex-1'}>
              {AS_MONTHS.map((m, i) => <option key={m} value={i} disabled={view.y === ty && i > tm}>{m}</option>)}
            </select>
            <select value={view.y} onChange={(e) => go(+e.target.value, view.m)} className={sel}>
              {Array.from({ length: 101 }, (_, i) => ty - i).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button type="button" disabled={atMax} onClick={() => go(view.y, view.m + 1)} className="w-8 h-8 grid place-items-center rounded-md text-text-2 hover:bg-surface-2 disabled:opacity-30 disabled:hover:bg-transparent"><span className="w-4 h-4 inline-flex rotate-180">{Icon.back}</span></button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {['Su','Mo','Tu','We','Th','Fr','Sa'].map((d) => <div key={d} className="text-[10.5px] font-bold text-text-3 py-1">{d}</div>)}
            {cells.map((d, i) => {
              if (!d) return <div key={'b' + i} />;
              const date = new Date(view.y, view.m, d), future = date > today;
              const isSel = parsed && date.getTime() === parsed.getTime();
              return (
                <button type="button" key={d} disabled={future} onClick={() => { onChange(asPad(view.m + 1) + '/' + asPad(d) + '/' + view.y); setOpen(false); }}
                  className={'h-8 rounded-md text-[12.5px] tabular-nums transition-colors ' + (isSel ? 'bg-qp-red text-white font-bold' : future ? 'text-text-3 opacity-40 cursor-not-allowed' : 'text-text-1 hover:bg-surface-2') + (date.getTime() === today.getTime() && !isSel ? ' ring-1 ring-border-strong' : '')}>{d}</button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ASInfoPop({ title, children }) {
  const [open, setOpen] = React.useState(false);
  return (
    <span className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <span tabIndex={0} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} className="w-3.5 h-3.5 inline-flex text-text-3 hover:text-text-1 cursor-help">{Icon.info}</span>
      {open && (
        <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-[300px] z-30 bg-surface border border-border-soft rounded-xl shadow-qp-lg p-4 text-left normal-case tracking-normal anim-in">
          <span className="block text-[13px] font-bold text-text-1 mb-1">{title}</span>
          <span className="block text-[12px] font-normal text-text-2 leading-relaxed">{children}</span>
        </span>
      )}
    </span>
  );
}

const ASFileIco = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/></svg>;

function ASUploadCard({ label, req, info, doc, err, onPick, footer }) {
  const ref = React.useRef(null);
  const [over, setOver] = React.useState(false);
  const remove = () => { onPick(null); if (ref.current) ref.current.value = ''; };
  const drop = (e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) onPick(f); };
  return (
    <div className="min-w-0">
      <FieldLabel className="flex items-center gap-1">{label}{req && <span className="text-qp-red">*</span>}{info}</FieldLabel>
      <div className={'bg-surface border rounded-xl p-3 ' + (err ? 'border-qp-red' : 'border-border-soft')}>
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
          className={'relative h-[200px] rounded-lg overflow-hidden bg-surface-2 border transition-colors ' + (over ? 'border-qp-red border-dashed border-2' : 'border-border-soft')}>
          {doc && doc.url
            ? <img src={doc.url} alt={doc.name} className="w-full h-full object-contain" />
            : <div className="w-full h-full grid place-items-center" style={{ backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 10px, var(--border-soft) 10px 11px)' }}>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-text-3 bg-surface-2 px-2 py-1 rounded text-center">{doc ? 'No preview' : over ? 'Drop image' : 'Drop image here'}</span>
              </div>}
          {doc && <button type="button" onClick={remove} title="Remove file" aria-label="Remove file" className="absolute top-2 right-2 w-8 h-8 grid place-items-center rounded-full shadow-qp-md hover:opacity-90" style={{ background: 'rgba(24,24,18,0.78)', color: '#fff' }}><span className="w-4 h-4 inline-flex">{Icon.close}</span></button>}
        </div>
        <input ref={ref} type="file" accept=".jpg,.jpeg,.gif,.png,image/jpeg,image/gif,image/png" className="hidden" onChange={(e) => onPick(e.target.files[0] || null)} />
        <div className="flex items-center gap-2.5 mt-3 min-w-0">
          <BtnGhost onClick={() => ref.current && ref.current.click()} className="border border-border-soft flex-shrink-0"><span className="w-4 h-4 inline-flex">{ASFileIco}</span>Select file</BtnGhost>
          <span className={'text-[12px] truncate flex-1 min-w-0 ' + (doc ? 'text-text-1 font-semibold' : 'text-text-3')} title={doc ? doc.name : ''}>{doc ? doc.name : 'No file chosen'}</span>
          {doc && <button type="button" onClick={remove} className="text-[12px] font-bold text-qp-red hover:underline flex-shrink-0">Remove</button>}
        </div>
      </div>
      {footer}
      <ASErr show={!!err}>{err}</ASErr>
    </div>
  );
}

function ASResaleFormDialog({ code, onClose }) {
  const f = (window.AS_RESALE_FORMS || {})[code];
  React.useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (!f) return null;
  const th = 'text-left px-5 py-3 text-[10.5px] font-bold uppercase tracking-[0.08em] text-text-3';
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-6">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 anim-in" />
      <div role="dialog" aria-modal="true" aria-label="State Resale Certificate Form" className="relative w-full max-w-[560px] bg-surface border border-border-soft rounded-2xl shadow-qp-lg anim-in">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft">
          <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0">State Resale Certificate Form</h3>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1"><span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span></button>
        </div>
        <div className="p-5">
          <div className="border border-border-soft rounded-xl overflow-hidden">
            <table className="w-full text-[13px] border-collapse">
              <thead><tr className="bg-surface-2 border-b border-border-soft"><th className={th}>State</th><th className={th}>Form Name</th></tr></thead>
              <tbody><tr>
                <td className="px-5 py-3.5 font-semibold text-text-1">{f.state}</td>
                <td className="px-5 py-3.5"><a href={f.url} target="_blank" rel="noopener noreferrer" className="font-bold text-qp-red hover:underline">{f.name}</a></td>
              </tr></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// Resale cards show for US resale states; the Voided Check card shows whenever the new bank panel is open (any country/state).
function ASDocuments({ st, errs, onPick }) {
  const resale = asNeedsDocs(st);
  const [formOpen, setFormOpen] = React.useState(false);
  if (!resale && !st.newBank) return null;
  return (
    <div className="space-y-4">
      <div className="flex gap-3 rounded-xl border px-4 py-3.5" style={{ background: 'color-mix(in srgb, var(--qp-yellow) 12%, var(--surface))', borderColor: 'color-mix(in srgb, var(--qp-yellow) 55%, transparent)' }}>
        <span className="w-[18px] h-[18px] inline-flex text-qp-orange flex-shrink-0 mt-0.5">{Icon.warning}</span>
        <div className="text-[12.5px] text-text-1 leading-relaxed">
          <div className="font-bold mb-1">Attention!</div>
          <ul className="m-0 pl-4 list-disc space-y-0.5">
            <li>Clear and easily read images are required.</li>
            <li>Acceptable file formats (jpg/jpeg, gif, and png)</li>
            <li>Maximum file size is 5MB</li>
          </ul>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-5 items-start">
        {resale && <ASUploadCard label="Resale Certificate" req doc={st.docs.resale1} err={errs.resale1} onPick={(f) => onPick('resale1', f)}
          info={<ASInfoPop title="Resale Certificate">Please complete, sign, and upload the Resale Certificate as required by your state. Click on the link to obtain the correct form. Please note the Resale Certificate is not your Business License or Registration, your Sales Tax License, Articles of Incorporation, SS4 or W-7 forms, etc.</ASInfoPop>}
          footer={<button type="button" onClick={() => setFormOpen(true)} className="block text-left text-[12px] font-bold text-qp-red hover:underline mt-2 leading-snug">Click here to get Resale Certificate form for your state.</button>} />}
        {st.newBank && <ASUploadCard label="Voided Check" req doc={st.docs.check} err={errs.check} onPick={(f) => onPick('check', f)} />}
      </div>
      {formOpen && resale && <ASResaleFormDialog code={st.state} onClose={() => setFormOpen(false)} />}
    </div>
  );
}

Object.assign(window, { ASLabel, ASErr, asBad, ASSelect, ASDatePicker, ASInfoPop, ASFileIco, ASUploadCard, ASDocuments });
