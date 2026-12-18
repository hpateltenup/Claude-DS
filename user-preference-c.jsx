// User Preference — Option C: card hub + drill-in screens.
// Instead of a persistent left nav, the landing view is a grid of QPAY
// service-style cards (mirrors the Home screen tiles). Clicking a card
// navigates into a dedicated section screen with a back control.
// Reuses every section + primitive from user-preference.jsx and
// user-preference-advanced.jsx — this file adds only the hub + router.

const { useState: useStateC } = React;

// Accent map — same vocabulary as the Home service tiles.
const UPC_ACCENTS = {
  red:    { bg: 'bg-[color-mix(in_srgb,var(--qp-red)_12%,var(--surface))]',    fg: 'text-qp-red',    ring: 'group-hover:ring-[rgba(185,35,29,0.30)]' },
  yellow: { bg: 'bg-[color-mix(in_srgb,#FAAE42_16%,var(--surface))]', fg: 'text-[#8A6A00] dark:text-[#FAAE42]', ring: 'group-hover:ring-qp-yellow/40' },
  sage:   { bg: 'bg-[color-mix(in_srgb,#168B6A_14%,var(--surface))]', fg: 'text-qp-sage',   ring: 'group-hover:ring-qp-sage/30' },
  moss:   { bg: 'bg-[color-mix(in_srgb,#0F3D35_14%,var(--surface))]', fg: 'text-qp-moss dark:text-[#5FCFB4]', ring: 'group-hover:ring-qp-moss/30' },
  orange: { bg: 'bg-[color-mix(in_srgb,#E45526_14%,var(--surface))]', fg: 'text-qp-orange', ring: 'group-hover:ring-qp-orange/30' },
  black:  { bg: 'bg-surface-2 border border-border-soft', fg: 'text-text-2', ring: 'group-hover:ring-border-strong' },
};

const UPC_SECTIONS = [
  { group: 'Account', items: [
    { id: 'stores',   label: 'My Stores',        desc: 'Stores you can access, your role, and granted permissions.', icon: Icon.store,     accent: 'red' },
    { id: 'profile',  label: 'User Profile',     desc: 'Your name, contact details, and preferred language.',        icon: UPI.userCircle, accent: 'red' },
    { id: 'password', label: 'Change Password',  desc: "Update the password you use to sign in.",                    icon: UPI.key,        accent: 'red' },
  ]},
  { group: 'Advanced settings', advanced: true, items: [
    { id: 'security', label: 'Security Settings',   desc: 'Auto-logoff and transaction authorization policy.', icon: Icon.shield,   accent: 'red' },
    { id: 'receipts', label: 'Customized Receipts', desc: 'Header and footer messages printed on receipts.',   icon: Icon.receipt,  accent: 'red' },
    { id: 'clover',   label: 'Clover Connect',      desc: 'Connect Clover to manage your payment terminals.',  icon: UPI.terminal,  accent: 'red' },
  ]},
  { group: 'Shortcuts', items: [
    { id: 'users',   label: 'Manage Users',   desc: 'Add, edit, and remove users for your stores.', icon: Icon.users,  accent: 'black',  external: true },
    { id: 'devices', label: 'Manage Devices', desc: 'Review and manage registered POS devices.',    icon: UPI.device,  accent: 'black',  external: true },
    { id: 'hours',   label: 'Store Hours',    desc: 'Set opening hours for each store branch.',      icon: UPI.clock,   accent: 'black',  external: true },
  ]},
];

// Section title lookup for the detail header.
const UPC_META = UPC_SECTIONS.flatMap(s => s.items).reduce((m, it) => (m[it.id] = it, m), {});

// ── One hub card (Home-tile styling) ─────────────────────────────────
function HubCard({ it, locked, onOpen }) {
  const a = UPC_ACCENTS[it.accent];
  return (
    <button onClick={onOpen}
      className="group relative bg-surface border border-border-soft rounded-2xl p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-qp-md hover:border-border-strong">
      <div className={`w-11 h-11 rounded-xl grid place-items-center mb-3.5 ${a.bg} ${a.fg} ring-2 ring-transparent transition-all ${a.ring}`}>
        <span className="w-[22px] h-[22px] inline-flex">{it.icon}</span>
      </div>
      <h4 className="text-[15px] font-bold tracking-tight-2 text-text-1 m-0 pr-6">{it.label}</h4>
      <p className="text-[12px] text-text-2 mt-1 mb-0 leading-snug">{it.desc}</p>
      <div className="absolute top-4 right-4">
        {it.external
          ? <span className="w-4 h-4 inline-flex text-text-3">{UPI.external}</span>
          : locked
            ? <span className="w-4 h-4 inline-flex text-text-3">{UPI.lock}</span>
            : null}
      </div>
    </button>
  );
}

// ── Hub landing view ─────────────────────────────────────────────────
function UPCHub({ unlocked, onOpen, onShortcut, onLock }) {
  return (
    <div className="space-y-8">
      {UPC_SECTIONS.map(sec => (
        <div key={sec.group}>
          <div className="flex items-center gap-1.5 mb-2.5 h-6">
            <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3">{sec.group}</span>
            {sec.advanced && (unlocked
              ? <>
                  <span className="w-3 h-3 inline-flex text-qp-sage">{Icon.unlock}</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-qp-sage">Unlocked</span>
                  <button onClick={onLock}
                    className="ml-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-text-3 hover:text-text-1 border border-border-soft hover:border-border-strong bg-surface px-2 h-6 rounded-full transition-colors">
                    <span className="w-3 h-3 inline-flex">{UPI.lock}</span>Lock again
                  </button>
                </>
              : <span className="w-3 h-3 inline-flex text-text-3">{UPI.lock}</span>)}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {sec.items.map(it => (
              <HubCard key={it.id} it={it} locked={sec.advanced && !unlocked}
                onOpen={() => it.external ? onShortcut() : onOpen(it.id)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Detail screen wrapper: back control + section body ───────────────
function UPCDetail({ id, unlocked, onUnlock, onBack, notify, onAddStore }) {
  const meta = UPC_META[id];
  const isAdvanced = ['security', 'receipts', 'clover'].includes(id);
  const showGate = isAdvanced && !unlocked;
  const body = () => {
    if (showGate) return <UnlockGate onUnlock={onUnlock} />;
    switch (id) {
      case 'stores':   return <StoresSection onAddStore={onAddStore} />;
      case 'profile':  return <ProfileSection notify={notify} />;
      case 'password': return <PasswordSection notify={notify} />;
      case 'security': return <SecuritySection notify={notify} />;
      case 'receipts': return <ReceiptsSection notify={notify} />;
      case 'clover':   return <CloverSection notify={notify} />;
      default: return null;
    }
  };
  return <div className="anim-in"><SettingsCardCtx.Provider value={showGate ? null : (meta && meta.label)}>{body()}</SettingsCardCtx.Provider></div>;
}

// ═══════════════════════════════════════════════════════════════════════
// Router
// ═══════════════════════════════════════════════════════════════════════
function UserPreferenceC({ onCancel }) {
  const [active, setActive] = useStateC(null); // null = hub
  const [unlocked, setUnlocked] = useStateC(false);
  const [toast, setToast] = useStateC(null);
  const notify = (msg, tone = 'ok') => { setToast({ msg, tone }); clearTimeout(window.__upcToast); window.__upcToast = setTimeout(() => setToast(null), 2600); };

  const meta = active ? UPC_META[active] : null;

  if (active === 'addStore') return (
    <div>
      <AddStoreFlow onBack={() => setActive('stores')} />
      <Toast msg={toast?.msg} tone={toast?.tone} />
    </div>
  );

  return (
    <div>
      <FlowHead onBack={active ? () => setActive(null) : (onCancel || null)}
        title={meta ? meta.label : 'User Preferences'}
        sub={meta ? meta.desc : 'Choose a category to manage your account, security, receipts, and payment terminals.'} />

      {active
        ? <UPCDetail id={active} unlocked={unlocked} onBack={() => setActive(null)} onAddStore={() => setActive('addStore')}
            onUnlock={() => { setUnlocked(true); notify('Advanced settings unlocked.'); }} notify={notify} />
        : <UPCHub unlocked={unlocked}
            onOpen={(id) => setActive(id)}
            onLock={() => { setUnlocked(false); notify('Advanced settings locked.'); }}
            onShortcut={() => notify('Opens in a new tab (external).', 'warn')} />}

      <Toast msg={toast?.msg} tone={toast?.tone} />
    </div>
  );
}

Object.assign(window, { UserPreferenceC, UPC_SECTIONS, UPC_META, HubCard });
