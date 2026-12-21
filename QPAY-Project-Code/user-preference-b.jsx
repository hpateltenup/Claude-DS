// User Preference — ALTERNATIVE (Option B).
// Same theme, tokens, and section content — different information architecture:
// a single-scroll settings page with a sticky section index on the left and a
// full-width unlock banner at the top (instead of master-detail nav that shows
// one section at a time). Reuses the section cards from user-preference.jsx /
// user-preference-advanced.jsx so behaviour and validation stay identical.

const { useState: useStateB, useRef: useRefB } = React;

// Locked overlay wrapper for advanced sections in the stacked layout.
function LockedOverlay({ onUnlock, children }) {
  return (
    <div className="relative">
      <div className="pointer-events-none select-none blur-[3px] opacity-55">{children}</div>
      <div className="absolute inset-0 grid place-items-center p-6">
        <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-md px-6 py-5 text-center max-w-[360px] anim-in">
          <div className="w-11 h-11 rounded-xl grid place-items-center mx-auto mb-3" style={{ background: 'rgba(250,174,66,0.18)', color: '#8A6A00' }}>
            <span className="w-6 h-6 inline-flex">{UPI.lock}</span>
          </div>
          <div className="text-[14px] font-bold tracking-tight-2 text-text-1">Locked</div>
          <div className="text-[12px] text-text-2 mt-1 leading-snug">Unlock advanced settings to view and edit this section.</div>
          <BtnPrimary className="mt-4 w-full" onClick={onUnlock}><span className="w-4 h-4 inline-flex mr-1.5 align-[-3px]">{Icon.unlock}</span>Unlock</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

// Full-width unlock banner shown at the very top while advanced is locked.
function UnlockBanner({ onUnlock }) {
  const [pw, setPw] = useStateB('');
  return (
    <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden mb-5">
      <div className="flex flex-col gap-4 px-6 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl grid place-items-center flex-shrink-0" style={{ background: 'rgba(250,174,66,0.18)', color: '#8A6A00' }}>
            <span className="w-5 h-5 inline-flex">{UPI.lock}</span>
          </span>
          <div className="min-w-0">
            <div className="text-[13.5px] font-bold tracking-tight-2 text-text-1">Advanced settings are locked</div>
            <div className="text-[12px] text-text-2 leading-snug">Re-enter your password to edit Security, Receipts, and Clover for this session.</div>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full">
          <div className="flex-1"><PwInput value={pw} onChange={e => setPw(e.target.value)} placeholder="Password" /></div>
          <BtnPrimary disabled={!pw} onClick={onUnlock}><span className="w-4 h-4 inline-flex mr-1.5 align-[-3px]">{Icon.unlock}</span>Unlock</BtnPrimary>
        </div>
      </div>
    </div>
  );
}

const UPB_SECTIONS = [
  { id: 'stores', label: 'My Stores', icon: Icon.store, advanced: false },
  { id: 'profile', label: 'User Profile', icon: UPI.userCircle, advanced: false },
  { id: 'password', label: 'Change Password', icon: UPI.key, advanced: false },
  { id: 'security', label: 'Security Settings', icon: Icon.shield, advanced: true },
  { id: 'receipts', label: 'Customized Receipts', icon: Icon.receipt, advanced: true },
  { id: 'clover', label: 'Clover Connect', icon: UPI.terminal, advanced: true },
];
const UPB_SHORTCUTS = [
  { id: 'users', label: 'Manage Users', icon: Icon.users },
  { id: 'devices', label: 'Manage Devices', icon: UPI.device },
  { id: 'hours', label: 'Store Hours', icon: UPI.clock },
];

function UserPreferenceB() {
  const [unlocked, setUnlocked] = useStateB(false);
  const [active, setActive] = useStateB('stores');
  const [toast, setToast] = useStateB(null);
  const scroller = useRefB(null);
  const refs = useRefB({});
  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__upbToast); window.__upbToast = setTimeout(() => setToast(null), 2600); };

  const jump = (id) => {
    setActive(id);
    const el = refs.current[id], sc = scroller.current;
    if (el && sc) sc.scrollTo({ top: el.offsetTop - 12, behavior: 'smooth' });
  };
  const onScroll = () => {
    const sc = scroller.current; if (!sc) return;
    let cur = active;
    for (const s of UPB_SECTIONS) {
      const el = refs.current[s.id];
      if (el && el.offsetTop - 80 <= sc.scrollTop) cur = s.id;
    }
    if (cur !== active) setActive(cur);
  };

  const cardFor = (id) => {
    switch (id) {
      case 'stores': return <StoresSection />;
      case 'profile': return <ProfileSection notify={notify} />;
      case 'password': return <PasswordSection notify={notify} />;
      case 'security': return <SecuritySection notify={notify} />;
      case 'receipts': return <ReceiptsSection notify={notify} />;
      case 'clover': return <CloverSection notify={notify} />;
      default: return null;
    }
  };

  return (
    <div className="grid grid-cols-[220px_1fr] gap-6 h-full items-start">
      {/* Sticky section index */}
      <nav className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm p-2.5 sticky top-0">
        <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">On this page</div>
        {UPB_SECTIONS.map((s) => {
          const on = active === s.id;
          return (
            <button key={s.id} onClick={() => jump(s.id)}
              className={'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors mb-0.5 ' +
                (on ? 'bg-[rgba(185,35,29,0.08)] text-qp-red' : 'text-text-2 hover:bg-surface-2 hover:text-text-1')}>
              <span className={'w-[18px] h-[18px] inline-flex flex-shrink-0 ' + (on ? 'text-qp-red' : 'text-text-3')}>{s.icon}</span>
              <span className="text-[13px] font-semibold flex-1 truncate">{s.label}</span>
              {s.advanced && <span className={'w-3.5 h-3.5 inline-flex ' + (unlocked ? 'text-qp-sage' : 'text-text-3')}>{unlocked ? Icon.unlock : UPI.lock}</span>}
            </button>
          );
        })}
        <div className="border-t border-border-soft mt-2 pt-2">
          <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">Shortcuts</div>
          {UPB_SHORTCUTS.map((s) => (
            <button key={s.id} onClick={() => notify('Opens in a new tab (external).', 'warn')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors mb-0.5">
              <span className="w-[18px] h-[18px] inline-flex flex-shrink-0 text-text-3">{s.icon}</span>
              <span className="text-[13px] font-semibold flex-1 truncate">{s.label}</span>
              <span className="w-3.5 h-3.5 inline-flex text-text-3">{UPI.external}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Single-scroll stack */}
      <div ref={scroller} onScroll={onScroll} className="min-w-0 h-full overflow-y-auto scroll-thin pr-1 pb-10">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight-3 text-text-1 m-0">Settings</h1>
            <p className="text-[13px] text-text-2 mt-1.5 mb-0">Manage your account, security, receipts, and payment terminals.</p>
          </div>
          {unlocked && (
            <button onClick={() => setUnlocked(false)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-qp-sage bg-qp-sage/10 hover:bg-qp-sage/16 px-3 py-1.5 rounded-full transition-colors">
              <span className="w-3.5 h-3.5 inline-flex">{Icon.unlock}</span>Advanced unlocked · Lock
            </button>
          )}
        </div>

        {!unlocked && <UnlockBanner onUnlock={() => { setUnlocked(true); notify('Advanced settings unlocked.'); }} />}

        <div className="space-y-5">
          {UPB_SECTIONS.map((s) => (
            <div key={s.id} ref={(el) => (refs.current[s.id] = el)} className="scroll-mt-3">
              {s.advanced && !unlocked
                ? <LockedOverlay onUnlock={() => { setUnlocked(true); notify('Advanced settings unlocked.'); }}>{cardFor(s.id)}</LockedOverlay>
                : cardFor(s.id)}
            </div>
          ))}
        </div>
      </div>

      <Toast msg={toast?.msg} tone={toast?.tone} />
    </div>
  );
}

Object.assign(window, { UserPreferenceB, LockedOverlay, UnlockBanner });
