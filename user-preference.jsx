// User Preference — merchant settings hub (redesign of UserPreferenceView).
// Left settings nav + section cards on a consistent Read → Make changes →
// Save/Cancel rhythm. Advanced sections are double-gated: permission (assumed
// granted here) AND password re-auth, made visually explicit with lock badges
// and one obvious unlock action. Business rules/validation/copy preserved.
// Standalone + mergeable: reuses QPAY primitives (Field*, Btn*, Seg, FlowHead).

const { useState, useMemo } = React;

// ── local iconography (closed lock, key, eye, external, terminal…) ────
const UPI = {
  lock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>,
  key: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3M17 6l2 2M14 9l2 2"/></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17.9 17.9A10.5 10.5 0 0112 20c-7 0-11-8-11-8a19 19 0 015.1-6M9.9 4.2A10.5 10.5 0 0112 4c7 0 11 8 11 8a19 19 0 01-3 4.2M1 1l22 22M9.9 9.9a3 3 0 004.2 4.2"/></svg>,
  external: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><path d="M15 3h6v6M10 14L21 3"/></svg>,
  terminal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 6h6M9 18h6"/><rect x="9" y="9" width="6" height="5" rx="1"/></svg>,
  userCircle: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3.2"/><path d="M5.5 19a7 7 0 0113 0"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
  device: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M10 18h4"/></svg>,
};

// ── small building blocks ─────────────────────────────────────────────
function Toast({ msg, tone = 'ok' }) {
  if (!msg) return null;
  const ok = tone === 'ok';
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 anim-toast">
      <div className="flex items-center gap-2.5 bg-text-1 text-bg rounded-xl px-4 py-3 shadow-qp-lg">
        <span className={'w-4 h-4 inline-flex ' + (ok ? 'text-qp-sage' : 'text-qp-yellow')}>{ok ? Icon.check : Icon.warning}</span>
        <span className="text-[12.5px] font-semibold">{msg}</span>
      </div>
    </div>
  );
}

// When a host screen already shows a title/desc in its own page header (e.g.
// Option C's drill-in view), it provides the duplicated title here and the
// matching card renders header-free — actions collapse into a slim right-aligned bar.
const SettingsCardCtx = React.createContext(null);

// Card shell — title, description, right-aligned actions, body.
function SettingsCard({ icon, iconTint, title, desc, actions, children }) {
  const dedupe = React.useContext(SettingsCardCtx);
  const bare = !!dedupe && dedupe === title;
  return (
    <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
      {bare ? (actions && (
        <div className="flex items-center justify-end gap-2 px-6 pt-5 -mb-1">{actions}</div>
      )) : (
      <div className="flex items-start gap-3.5 px-6 py-5 border-b border-border-soft">
        {icon && (iconTint
          ? <span className={'w-12 h-12 rounded-full grid place-items-center flex-shrink-0 ' + iconTint}><span className="w-[22px] h-[22px] inline-flex">{icon}</span></span>
          : <span className="w-9 h-9 rounded-lg bg-surface-2 border border-border-soft grid place-items-center text-text-2 flex-shrink-0"><span className="w-[18px] h-[18px] inline-flex">{icon}</span></span>)}
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-bold tracking-tight-3 text-text-1 m-0">{title}</h2>
          {desc && <p className="text-[12.5px] text-text-2 mt-1 mb-0 leading-snug">{desc}</p>}
        </div>
        {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
      </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );
}

// Lead block for an EditStrip: tinted icon + heading + one line of context.
function StripLead({ icon, tint = 'bg-surface-2 text-text-2', title, sub }) {
  return (
    <div className="flex items-center gap-3.5">
      <span className={'w-12 h-12 rounded-full grid place-items-center flex-shrink-0 ' + tint}><span className="w-[22px] h-[22px] inline-flex">{icon}</span></span>
      <div className="min-w-0">
        <div className="text-[15px] font-bold tracking-tight-3 text-text-1">{title}</div>
        <div className="text-[12.5px] text-text-2">{sub}</div>
      </div>
    </div>
  );
}

// Top strip for an editable section: current-state summary left, Edit control right.
function EditStrip({ children, edit, onEdit, label = 'Edit', right }) {
  return (
    <div className="flex items-center gap-4 pb-5 mb-5 border-b border-border-soft">
      <div className="flex-1 min-w-0">{children}</div>
      {right}
      {edit
        ? <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-qp-orange bg-qp-orange/10 px-2.5 py-1 rounded-full flex-shrink-0">Editing</span>
        : onEdit ? <BtnGhost onClick={onEdit} className="border border-border-soft flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.edit}</span>{label}</BtnGhost> : null}
    </div>
  );
}

// Confirmation drawer — DS pattern: 460px right panel over a 40% scrim.
function ConfirmModal({ open, title, sub, body, details, confirmLabel, danger, cancelLabel = 'Keep editing', onConfirm, onClose }) {
  React.useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className="absolute inset-0 anim-in" style={{ background: 'rgba(0,0,0,0.4)' }} onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title}
        className="absolute right-0 top-0 bottom-0 w-full max-w-[460px] bg-surface border-l border-border-soft shadow-qp-lg flex flex-col anim-drawer">
        <div className="flex items-center justify-between gap-4 px-5 h-14 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 m-0 truncate">{title}</h3>
            {sub && <div className="text-[11px] text-text-3 mt-0.5 truncate">{sub}</div>}
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <p className="text-[13.5px] text-text-1 leading-relaxed m-0">{body}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 px-5 py-4 border-t border-border-soft flex-shrink-0">
          <BtnGhost onClick={onClose} className="border border-border-soft w-full justify-center">{cancelLabel}</BtnGhost>
          <BtnPrimary onClick={onConfirm} className={'w-full justify-center ' + (danger ? '!bg-qp-red' : '')}>{confirmLabel}</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

// Bottom action bar for an editable section — both actions confirm in a modal.
function EditFooter({ onCancel, onUpdate, disabled, cancelDisabled, cancelCopy, updateCopy }) {
  const [ask, setAsk] = React.useState(null);
  const copy = ask === 'cancel' ? cancelCopy : updateCopy;
  return (
    <div className="flex items-center gap-3 mt-6 pt-5 border-t border-border-soft">
      <div className="flex-1" />
      <BtnGhost disabled={cancelDisabled} onClick={() => setAsk('cancel')}>Cancel</BtnGhost>
      <BtnPrimary disabled={disabled} onClick={() => setAsk('update')}>Update</BtnPrimary>
      <ConfirmModal open={!!ask} title={copy?.title} sub={copy?.sub} body={copy?.body} details={copy?.details}
        confirmLabel={copy?.confirm} danger={ask === 'cancel'}
        onClose={() => setAsk(null)}
        onConfirm={() => { setAsk(null); (ask === 'cancel' ? onCancel : onUpdate)(); }} />
    </div>
  );
}

// Read-only display field (locked style optional)
function ReadField({ label, value, locked, full }) {
  return (
    <div className={full ? 'col-span-2' : ''}>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5 flex items-center gap-1.5">
        {label}{locked && <span className="w-3 h-3 inline-flex text-text-3">{UPI.lock}</span>}
      </div>
      <div className={'text-[13.5px] rounded-lg px-3 py-2.5 border ' +
        (locked ? 'bg-surface-2 border-border-soft text-text-2' : 'bg-surface-2/60 border-transparent text-text-1 font-medium')}>
        {value || <span className="text-text-3">—</span>}
      </div>
    </div>
  );
}

// Labeled edit field with inline error
function EditField({ label, error, hint, full, children }) {
  return (
    <div className={full ? 'col-span-2' : ''}>
      <FieldLabel>{label}</FieldLabel>
      {children}
      {error ? <div className="text-[11px] text-qp-red mt-1.5 font-medium">{error}</div> : hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  );
}

function Radio({ checked, onChange, label, sub }) {
  return (
    <button onClick={onChange} className={'w-full flex items-start gap-3 text-left rounded-xl border px-4 py-3 transition-colors ' +
      (checked ? 'border-qp-red bg-[rgba(185,35,29,0.04)]' : 'border-border-soft hover:border-border-strong bg-surface')}>
      <span className={'mt-0.5 w-4 h-4 rounded-full border-2 grid place-items-center flex-shrink-0 transition-colors ' +
        (checked ? 'border-qp-red' : 'border-border-strong')}>
        {checked && <span className="w-2 h-2 rounded-full bg-qp-red" />}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-text-1">{label}</span>
        {sub && <span className="block text-[11.5px] text-text-2 mt-0.5 leading-snug">{sub}</span>}
      </span>
    </button>
  );
}

function CheckRow({ checked, onChange, label, sub }) {
  return (
    <button onClick={onChange} className="w-full flex items-start gap-3 text-left">
      <span className={'mt-0.5 w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' +
        (checked ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}>
        <span className="w-3 h-3 inline-flex">{Icon.check}</span>
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-text-1">{label}</span>
        {sub && <span className="block text-[11.5px] text-text-2 mt-0.5 leading-snug">{sub}</span>}
      </span>
    </button>
  );
}

function PwInput({ value, onChange, placeholder, onBlur }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <FieldInput type={show ? 'text' : 'password'} value={value} onChange={onChange} onBlur={onBlur} placeholder={placeholder} className="pr-11" />
      <button onClick={() => setShow(s => !s)} type="button" aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-md text-text-3 hover:text-text-1 hover:bg-surface-2 transition-colors">
        <span className="w-[18px] h-[18px] inline-flex">{show ? UPI.eyeOff : UPI.eye}</span>
      </button>
    </div>
  );
}

// Toggle switch (design-system pattern)
function ToggleSwitch({ checked, onChange, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={'relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ' +
        (checked ? 'bg-qp-red' : 'bg-border-strong') + (disabled ? ' opacity-50 cursor-not-allowed' : '')}>
      <span className={'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ' + (checked ? 'translate-x-5' : '')} />
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Section: My Stores
// ═══════════════════════════════════════════════════════════════════════
const STORE_PERMS = ['Access Device Management', 'Access Retailer AOA', 'Access User Management', 'Add Certificate', 'Add User', 'BranchHours.Modify', 'BranchHours.View', 'CancelPayment', 'CustomizeReceipt', 'Edit User', 'InventoryManagement.Access', 'MakePayment', 'PrintOptions', 'PrintReceipt', 'Retail Add Funding', 'SecuritySettings', 'SystemDefaults', 'Unlock use', 'View Payment Pin Number', 'ViewDetailedEarnings', 'ViewEODReport', 'ViewPrepayBalance', 'ViewTransaction'];
const STORES = [
  { branch: 'Janier 74002222', address: '11900 Biscayne Blvd\nSan Juan PR', role: 'Master', perms: STORE_PERMS },
  { branch: 'Brickell 74005108', address: '900 S Miami Ave\nMiami, FL 33130', role: 'Cashier', perms: ['Access Device Management', 'CancelPayment', 'MakePayment', 'PrintReceipt', 'PrintOptions', 'ViewTransaction', 'ViewEODReport', 'ViewPrepayBalance'] },
];

function PermissionsDrawer({ store, onClose }) {
  if (!store) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40 anim-in" />
      <div className="absolute right-0 top-0 bottom-0 w-[460px] bg-surface border-l border-border-soft z-50 flex flex-col anim-drawer">
        {/* Header */}
        <div className="flex items-center justify-between px-5 h-14 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">Store details</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">{store.branch}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          {/* Store hero */}
          <div className="bg-surface-2 border border-border-soft rounded-2xl p-5 text-center">
            <span className="w-11 h-11 rounded-xl bg-qp-moss/10 text-qp-moss grid place-items-center mx-auto mb-3"><span className="w-6 h-6 inline-flex">{Icon.store}</span></span>
            <div className="text-[16px] font-bold tracking-tight-2 text-text-1">{store.branch}</div>
            <div className="text-[12px] text-text-2 mt-1.5 leading-snug whitespace-pre-line">{store.address}</div>
            <div className="flex items-center justify-center gap-2 mt-3">
              <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-qp-red bg-qp-red/10 border border-qp-red/25 rounded-full px-1.5 py-0.5 leading-none">Role · {store.role}</span>
            </div>
          </div>

          {/* Permissions */}
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-2.5">Permissions ({store.perms.length})</div>
            <div className="bg-surface border border-border-soft rounded-xl divide-y divide-border-soft">
              {store.perms.map((p, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3">
                  <span className="w-4 h-4 inline-flex text-qp-sage flex-shrink-0 mt-0.5">{Icon.check}</span>
                  <span className="text-[12px] text-text-1 leading-snug">{p}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-border-soft flex items-center gap-2.5 flex-shrink-0">
          <BtnGhost onClick={onClose} className="flex-1 justify-center">Close</BtnGhost>
        </div>
      </div>
    </div>
  );
}

function StoreCardItem({ s, onOpen }) {
  return (
    <button onClick={onOpen} className="group relative text-left w-full rounded-2xl border border-border-soft bg-surface overflow-hidden flex flex-col transition-all hover:border-border-strong hover:shadow-qp-md hover:-translate-y-0.5">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border-soft bg-surface-2">
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-lg grid place-items-center text-qp-red flex-shrink-0" style={{ background: 'color-mix(in srgb, var(--qp-red) 10%, var(--surface))' }}><span className="w-[18px] h-[18px] inline-flex">{Icon.store}</span></span>
          <span className="text-[14px] font-bold tracking-tight-2 text-text-1 truncate">{s.branch}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-text-2 bg-surface border border-border-strong px-2 py-1 rounded-md flex-shrink-0">
          <span className={'w-1.5 h-1.5 rounded-full ' + (s.role === 'Master' ? 'bg-qp-red' : 'bg-text-3')} />{s.role}
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="text-[12.5px] text-text-2 leading-relaxed whitespace-pre-line">{s.address}</div>
        <div className="mt-auto pt-3.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[20px] font-extrabold tracking-tight-3 text-text-1 leading-none tabular-nums">{s.perms.length}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-3">permissions</span>
          </span>
          <span className="text-[12px] font-bold text-qp-red inline-flex items-center gap-1">View<span className="w-3.5 h-3.5 inline-flex transition-transform group-hover:translate-x-0.5"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6"/></svg></span></span>
        </div>
      </div>
    </button>
  );
}

// Store Preference Settings — its own card under My Stores, built like the other editable settings on this page.
// SmartPay return value = the number of days a customer can return a SmartPay leased device. 1–30 days.
const SP_RETURN_MAX = 30;
function StorePreferenceSection() {
  const [days, setDays] = useState(SP_RETURN_MAX);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const n = Number(draft);
  const err = draft === '' ? 'Enter the number of days' : n < 1 ? 'Must be at least 1 day' : n > SP_RETURN_MAX ? 'Should not be more than 30 days' : null;
  const start = () => { setDraft(String(days)); setOpen(true); };
  const save = () => { if (err) return; setDays(n); setOpen(false); };
  return (
    <SettingsCard icon={Icon.store} iconTint="bg-qp-moss/10 text-qp-moss" title="Store Preference Settings" desc="Store-level settings used at checkout. Open a configuration to review or change its options.">
      {/* Setting card — same card as the My Stores cards (stat + action at the bottom); Edit opens a drawer. */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3 items-stretch">
        <div className="relative text-left w-full rounded-2xl border border-border-soft bg-surface overflow-hidden flex flex-col">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border-soft bg-surface-2">
            <span className="w-12 h-12 rounded-full grid place-items-center text-qp-sage flex-shrink-0 bg-qp-sage/10"><span className="w-[22px] h-[22px] inline-flex">{Icon.shield}</span></span>
            <span className="text-[14px] font-bold tracking-tight-2 text-text-1 truncate">SmartPay Configuration</span>
          </div>
          <div className="p-4 flex-1 flex flex-col">
            <div className="text-[12.5px] text-text-2 leading-relaxed">SmartPay options for this store, such as the return value for leased devices.</div>
            <div className="mt-auto pt-4">
              <BtnGhost onClick={start} aria-label="Edit SmartPay configuration" className="border border-border-soft w-full justify-center"><span className="w-4 h-4 inline-flex">{Icon.edit}</span>Edit</BtnGhost>
            </div>
          </div>
        </div>
      </div>
      {open && <ReturnDaysDrawer draft={draft} setDraft={setDraft} err={err} onSave={save} onClose={() => setOpen(false)} />}
    </SettingsCard>
  );
}

// Edit drawer — same 460px right panel as Store details / confirm drawers.
function ReturnDaysDrawer({ draft, setDraft, err, onSave, onClose }) {
  React.useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 z-40 anim-in" />
      <div role="dialog" aria-modal="true" aria-label="SmartPay Configuration" className="absolute right-0 top-0 bottom-0 w-full max-w-[460px] bg-surface border-l border-border-soft shadow-qp-lg z-50 flex flex-col anim-drawer">
        <div className="flex items-center justify-between gap-4 px-5 h-14 border-b border-border-soft flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight-2 text-text-1 truncate m-0">SmartPay Configuration</h3>
            <div className="text-[11px] text-text-3 mt-0.5 truncate">Store Preference Settings</div>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors flex-shrink-0">
            <span className="w-[18px] h-[18px] inline-flex">{Icon.close}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
          {/* One option per block — more SmartPay options stack here. */}
          <div className="text-[13px] font-bold tracking-tight-2 text-text-1">SmartPay return value</div>
          <div className="text-[12px] text-text-2 leading-snug mt-0.5 mb-3">Number of days a customer can return a SmartPay leased device.</div>
          <FieldLabel>Days to return</FieldLabel>
          <div className="relative">
            <FieldInput mono inputMode="numeric" autoFocus value={draft} className="pr-12" aria-label="Days to return" aria-invalid={!!err || undefined}
              onChange={e => setDraft(e.target.value.replace(/\D/g, '').slice(0, 2))} onKeyDown={e => { if (e.key === 'Enter') onSave(); }} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-text-3 pointer-events-none">days</span>
          </div>
          {err ? <div className="text-[11px] font-semibold text-qp-red mt-1.5">{err}</div> : <FieldHint>Should not be more than 30 days.</FieldHint>}
        </div>
        <div className="grid grid-cols-2 gap-2 px-5 py-4 border-t border-border-soft flex-shrink-0">
          <BtnGhost onClick={onClose} className="border border-border-soft w-full justify-center">Cancel</BtnGhost>
          <BtnPrimary disabled={!!err} onClick={onSave} className="w-full justify-center">Save</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

function StoresSection({ onAddStore }) {
  const [sel, setSel] = React.useState(null);
  return (
    <div className="flex flex-col gap-5">
    <SettingsCard icon={Icon.store} title="My Stores" desc="Stores you have access to, your role, and granted permissions at each. Contact RTPay to change store assignments.">
      <EditStrip right={onAddStore && <BtnPrimary onClick={onAddStore} className="flex-shrink-0 inline-flex items-center gap-1.5"><span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add store</BtnPrimary>}>
        <StripLead icon={Icon.store} tint="bg-qp-moss/10 text-qp-moss"
          title="Assigned by RTPay"
          sub="Roles and permissions are set centrally — open a store to review what you can do there." />
      </EditStrip>
      {STORES.length === 0 ? (
        <EmptyState icon={Icon.store} title="No stores assigned" sub="You don't have access to any stores yet." />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3 items-stretch">
          {STORES.map((s, i) => <StoreCardItem key={i} s={s} onOpen={() => setSel(s)} />)}
        </div>
      )}
      <PermissionsDrawer store={sel} onClose={() => setSel(null)} />
    </SettingsCard>
    <StorePreferenceSection />
    </div>
  );
}

function EmptyState({ icon, title, sub }) {
  return (
    <div className="border border-dashed border-border-strong rounded-xl grid place-items-center text-center py-12 px-6">
      <div className="w-11 h-11 rounded-xl bg-surface-2 text-text-3 grid place-items-center mb-3"><span className="w-6 h-6 inline-flex">{icon}</span></div>
      <div className="text-[13px] font-semibold text-text-2">{title}</div>
      <div className="text-[12px] text-text-3 mt-1">{sub}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Section: User Profile
// ═══════════════════════════════════════════════════════════════════════
const LANGS = { en: 'English', fr: 'French', es: 'Spanish' };
const PROFILE_LABELS = { first: 'First name', last: 'Last name', phone: 'Phone', email: 'Email', addl: 'Additional phone', lang: 'Language' };
const fmtPhone = (d) => { d = (d || '').replace(/\D/g, '').slice(0, 10); const p = []; if (d.length > 0) p.push('(' + d.slice(0, 3)); if (d.length >= 4) p[0] += ') ' + d.slice(3, 6); if (d.length >= 7) p.push(d.slice(6, 10)); return p.join('-').replace(') -', ') '); };

// Identity strip — avatar + who you are, shown in both modes.
function ProfileIdentity({ f, role }) {
  const initials = (f.first[0] || '') + (f.last[0] || '');
  return (
    <div className="flex items-center gap-3.5">
      <span className="w-12 h-12 rounded-full bg-[rgba(185,35,29,0.10)] text-qp-red grid place-items-center text-[15px] font-bold tracking-tight-3 flex-shrink-0">{initials.toUpperCase()}</span>
      <div className="min-w-0">
        <div className="text-[15px] font-bold tracking-tight-3 text-text-1 truncate">{f.first} {f.last}</div>
        <div className="text-[12.5px] text-text-2 truncate">{role}</div>
      </div>
    </div>
  );
}

// Read-mode row: label left, value right — a record, not a dead input.
function ProfileRow({ label, value, mono, muted }) {
  return (
    <div className="flex items-baseline gap-4 py-3 border-b border-border-soft last:border-0">
      <div className="w-[150px] flex-shrink-0 text-[12px] font-semibold text-text-3">{label}</div>
      <div className={'text-[13.5px] min-w-0 flex-1 ' + (muted ? 'text-text-3' : 'text-text-1 font-medium ') + (mono ? ' font-mono tracking-tight' : '')}>{value}</div>
    </div>
  );
}

// Field cell in the activation-flow style: caps label, input, hint/error below.
function FieldCell({ label, error, hint, full, children }) {
  return (
    <div className={full ? 'col-span-2' : ''}>
      <FieldLabel>{label}</FieldLabel>
      {children}
      {error ? <div className="text-[11px] font-semibold text-qp-red mt-1.5">{error}</div> : hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  );
}

function ProfileSection({ notify }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ first: 'Maria', last: 'Alvarez', email: 'm.alvarez@store024.com', phone: '3055551824', addl: '', lang: 'en' });
  const [d, setD] = useState(f);
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState({});
  const set = (k, v) => setD(o => ({ ...o, [k]: v }));
  const blur = (k) => setTouched(o => ({ ...o, [k]: true }));

  const emailChanged = d.email.trim().toLowerCase() !== f.email.trim().toLowerCase();
  const errs = {};
  if (!d.first.trim()) errs.first = 'First name is required';
  if (!d.last.trim()) errs.last = 'Last name is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) errs.email = 'Enter a valid email';
  if (emailChanged && confirm.trim().toLowerCase() !== d.email.trim().toLowerCase()) errs.confirm = 'Emails must match';
  if (!/^\d{10}$/.test(d.phone.replace(/\D/g, ''))) errs.phone = 'Phone must be exactly 10 digits';
  if (d.addl && !/^\d{10}$/.test(d.addl.replace(/\D/g, ''))) errs.addl = 'Additional phone must be 10 digits';
  const valid = Object.keys(errs).length === 0;
  const err = (k) => (touched[k] ? errs[k] : null);

  const changed = Object.keys(f).filter(k => (d[k] || '') !== (f[k] || ''));
  const dirty = changed.length > 0;

  const start = () => { setD(f); setConfirm(''); setTouched({}); setEdit(true); };
  const save = () => { setTouched({ first: 1, last: 1, email: 1, confirm: 1, phone: 1, addl: 1 }); if (!valid) return; setF(d); setEdit(false); notify('Profile successfully updated!'); };
  const cancel = () => { setD(f); setConfirm(''); setEdit(false); };

  const role = STORES[0].role + ' · ' + STORES[0].branch;

  return (
    <SettingsCard icon={UPI.userCircle} title="User Profile" desc="Your name, contact details, and preferred language.">
      {!edit ? (
        <div>
          <div className="flex items-center gap-4 pb-5 mb-1 border-b border-border-soft">
            <div className="flex-1 min-w-0"><ProfileIdentity f={f} role={role} /></div>
            <BtnGhost onClick={start} className="border border-border-soft flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.edit}</span>Edit profile</BtnGhost>
          </div>          <ProfileRow label="First name" value={f.first} />
          <ProfileRow label="Last name" value={f.last} />
          <ProfileRow label="Phone" value={fmtPhone(f.phone)} mono />
          <ProfileRow label="Email" value={f.email} />
          <ProfileRow label="Additional phone" value={f.addl ? fmtPhone(f.addl) : 'Not added'} mono={!!f.addl} muted={!f.addl} />
          <ProfileRow label="Language" value={LANGS[f.lang]} />
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-4 pb-5 mb-5 border-b border-border-soft">
            <div className="flex-1 min-w-0"><ProfileIdentity f={d.first || d.last ? d : f} role={role} /></div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-qp-orange bg-qp-orange/10 px-2.5 py-1 rounded-full flex-shrink-0">Editing</span>
          </div>
          <FlowSection title="Sign-in &amp; contact details" sub="Your email is also your sign-in ID — changing it needs confirmation. Phone numbers are used for account recovery.">

            <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
              <FieldCell label="First name" error={err('first')}><FieldInput value={d.first} onBlur={() => blur('first')} onChange={e => set('first', e.target.value)} /></FieldCell>
              <FieldCell label="Last name" error={err('last')}><FieldInput value={d.last} onBlur={() => blur('last')} onChange={e => set('last', e.target.value)} /></FieldCell>
              <FieldCell label="Phone" error={err('phone')}><FieldInput mono value={fmtPhone(d.phone)} onBlur={() => blur('phone')} onChange={e => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="(305) 555-0000" /></FieldCell>
              <FieldCell label="Email" error={err('email')}><FieldInput value={d.email} onBlur={() => blur('email')} onChange={e => set('email', e.target.value)} placeholder="name@example.com" /></FieldCell>
              {emailChanged
                ? <FieldCell label="Confirm new email" error={err('confirm')}><FieldInput value={confirm} onBlur={() => blur('confirm')} onChange={e => setConfirm(e.target.value)} placeholder="Re-enter new email" /></FieldCell>
                : <FieldCell label="Additional phone" error={err('addl')} hint="Optional"><FieldInput mono value={fmtPhone(d.addl)} onBlur={() => blur('addl')} onChange={e => set('addl', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="(305) 555-0000" /></FieldCell>}
              {emailChanged && <FieldCell label="Additional phone" error={err('addl')} hint="Optional"><FieldInput mono value={fmtPhone(d.addl)} onBlur={() => blur('addl')} onChange={e => set('addl', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="(305) 555-0000" /></FieldCell>}
              <FieldCell label="Language" hint="Switches the app language when saved."><Seg fullWidth options={Object.entries(LANGS).map(([value, label]) => ({ value, label }))} value={d.lang} onChange={v => set('lang', v)} /></FieldCell>
            </div>
          </FlowSection>
          <EditFooter onCancel={cancel} onUpdate={save} disabled={!dirty || !valid} cancelDisabled={!dirty}
            cancelCopy={{ title: 'Cancel profile changes?', sub: `${changed.length} field${changed.length === 1 ? '' : 's'} edited`, confirm: 'Cancel changes',
              details: changed.map(k => ({ label: PROFILE_LABELS[k] || k, from: k === 'lang' ? LANGS[d[k]] : (k === 'phone' || k === 'addl') ? fmtPhone(d[k]) : d[k], to: k === 'lang' ? LANGS[f[k]] : (k === 'phone' || k === 'addl') ? fmtPhone(f[k]) : f[k] })),
              body: 'These edits are discarded and the fields go back to what is saved now.' }}
            updateCopy={{ title: 'Update your profile?', sub: `${changed.length} field${changed.length === 1 ? '' : 's'} edited`, confirm: 'Update profile',
              details: changed.map(k => ({ label: PROFILE_LABELS[k] || k, from: k === 'lang' ? LANGS[f[k]] : (k === 'phone' || k === 'addl') ? fmtPhone(f[k]) : f[k], to: k === 'lang' ? LANGS[d[k]] : (k === 'phone' || k === 'addl') ? fmtPhone(d[k]) : d[k] })),
              body: emailChanged ? 'Saving replaces the details shown below. Because the email changed, the new address becomes the ID you sign in with.' : 'Saving replaces the details shown below. These appear on receipts and account notices.' }} />
        </div>
      )}
    </SettingsCard>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Section: Change Password
// ═══════════════════════════════════════════════════════════════════════
function PasswordSection({ notify }) {
  const [p, setP] = useState({ cur: '', next: '', confirm: '' });
  const set = (k, v) => setP(o => ({ ...o, [k]: v }));
  const errs = {};
  if (p.next && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(p.next)) errs.next = 'Must be at least 8 characters with 1 lowercase, 1 uppercase, and 1 digit';
  if (p.confirm && p.confirm !== p.next) errs.confirm = 'Passwords must match';
  const valid = p.cur && p.next && p.confirm && Object.keys(errs).length === 0;
  const save = () => { setP({ cur: '', next: '', confirm: '' }); notify('Password successfully updated!'); };
  return (
    <SettingsCard icon={UPI.key} title="Change Password" desc="Use a strong password you don't use elsewhere.">
      <EditStrip>
        <StripLead icon={UPI.key} tint="bg-[rgba(185,35,29,0.10)] text-qp-red"
          title="Signs you out elsewhere"
          sub="Other devices and terminals using this account will ask for the new password." />
      </EditStrip>
      <FlowSection title="Sign-in password" sub="Confirm the password you use today, then choose a new one — at least 8 characters, with 1 lowercase, 1 uppercase, and 1 digit.">
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
          <FieldCell label="Current password"><PwInput value={p.cur} onChange={e => set('cur', e.target.value)} placeholder="Enter current password" /></FieldCell>
          <div />
          <FieldCell label="New password" error={errs.next}><PwInput value={p.next} onChange={e => set('next', e.target.value)} placeholder="Enter new password" /></FieldCell>
          <FieldCell label="Confirm new password" error={errs.confirm}><PwInput value={p.confirm} onChange={e => set('confirm', e.target.value)} placeholder="Re-enter new password" /></FieldCell>
        </div>
      </FlowSection>
      <EditFooter onCancel={() => setP({ cur: '', next: '', confirm: '' })} onUpdate={save} disabled={!valid}
        cancelDisabled={!p.cur && !p.next && !p.confirm}
        cancelCopy={{ title: 'Cancel password change?', confirm: 'Cancel change', body: 'The fields will be cleared and your current password stays in place.' }}
        updateCopy={{ title: 'Update your password?', confirm: 'Update password', body: 'Your password changes immediately. Other devices and terminals signed in with this account will ask for the new one.' }} />
    </SettingsCard>
  );
}

Object.assign(window, { UPI, Toast, SettingsCard, SettingsCardCtx, ReadField, EditField, Radio, CheckRow, ToggleSwitch, PwInput, EmptyState, EditStrip, EditFooter, ConfirmModal, StripLead, FieldCell, StoresSection, StorePreferenceSection, ProfileSection, ProfileIdentity, ProfileRow, PasswordSection, LANGS, fmtPhone });
