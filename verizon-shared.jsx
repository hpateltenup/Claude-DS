// Verizon — shared demo-tweak store, tweaks panel and OTP boxes for the Verizon flows.
const VZ_TW_KEY = 'qpay-verizon-tweaks';
const VZ_TW_DEFAULTS = { deviceCompat: 'compatible', numbers: 'available', lookup: 'found', deviceType: 'auto', linkSend: 'ok', otpResult: 'correct', codeResult: 'correct' };
const vzTwListeners = new Set();
function vzReadTw() {
  try { return { ...VZ_TW_DEFAULTS, ...JSON.parse(localStorage.getItem(VZ_TW_KEY) || '{}') }; } catch (e) { return { ...VZ_TW_DEFAULTS }; }
}
function vzWriteTw(next) {
  try { localStorage.setItem(VZ_TW_KEY, JSON.stringify(next)); } catch (e) {}
  vzTwListeners.forEach(fn => fn(next));
}
function useVzTw() {
  const [tw, setTwState] = React.useState(vzReadTw);
  React.useEffect(() => { vzTwListeners.add(setTwState); return () => vzTwListeners.delete(setTwState); }, []);
  const setTw = (k, v) => vzWriteTw({ ...vzReadTw(), [k]: v });
  return [tw, setTw];
}
const vzMmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Demo controls — a section of the Tweaks panel (editor's Tweaks toggle).
function VZTwPanel({ lang, title, children }) {
  return <TwSection title={title} onReset={() => vzWriteTw({ ...VZ_TW_DEFAULTS })} resetLabel={lang === 'es' ? 'Restablecer ajustes' : 'Reset tweaks'}>{children}</TwSection>;
}

// Masked code boxes — design-system VInputOtp (Cricket / GenMobile PIN pattern).
// Backspace walks back box by box; clicking any box focuses the next empty one.
function VZOtp({ length, resetKey, invalid, autoFocus = true, onChange, onEnter }) {
  const cells = (root) => Array.from(root.querySelectorAll('.qp-otp input'));
  const setCell = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const nextSlot = (list) => { const i = list.findIndex(c => !c.value); return i < 0 ? list.length - 1 : i; };
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && onEnter) { onEnter(); return; }
    const list = cells(e.currentTarget), i = list.indexOf(e.target);
    if (i < 0) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (list[i].value) setCell(list[i], '');
      else if (i > 0) { setCell(list[i - 1], ''); list[i - 1].focus(); }
    } else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); list[i - 1].focus(); }
    else if (e.key === 'ArrowRight' && i < nextSlot(list)) { e.preventDefault(); list[i + 1].focus(); }
  };
  const onMouseDown = (e) => {
    const list = cells(e.currentTarget);
    if (list.indexOf(e.target) < 0) return;
    e.preventDefault(); list[nextSlot(list)].focus();
  };
  return (
    <div onChange={(e) => onChange(cells(e.currentTarget).map(i => i.value).join(''))} onKeyDown={onKeyDown} onMouseDown={onMouseDown}>
      {React.createElement(window.QpayDesignSystem_d083ea.VInputOtp, { key: resetKey, length, integerOnly: true, mask: true, size: 'large', invalid, autoFocus })}
    </div>
  );
}

// Inline status card (AT&T "Compatible with …" pattern).
function VZStatusCard({ ok, title, sub }) {
  return ok ? (
    <div className="mt-3 flex items-center gap-2.5 bg-qp-sage/10 border border-qp-sage/30 rounded-lg p-3 anim-in">
      <div className="w-7 h-7 rounded-full bg-qp-sage text-white grid place-items-center flex-shrink-0"><span className="w-4 h-4 inline-flex">{Icon.check}</span></div>
      <div><div className="text-[13px] font-semibold text-text-1">{title}</div>{sub && <div className="text-[11px] text-text-2 mt-0.5">{sub}</div>}</div>
    </div>
  ) : (
    <div className="mt-3 flex items-start gap-2.5 rounded-lg border p-3 anim-in" style={{ background: 'rgba(185,35,29,0.06)', borderColor: 'rgba(185,35,29,0.30)' }}>
      <span className="w-5 h-5 inline-flex text-qp-red flex-shrink-0 mt-px">{Icon.warning}</span>
      <div><div className="text-[13px] font-semibold text-text-1">{title}</div>{sub && <div className="text-[11px] text-text-2 mt-0.5">{sub}</div>}</div>
    </div>
  );
}

Object.assign(window, { useVzTw, vzMmss, VZTwPanel, VZOtp, VZStatusCard });
