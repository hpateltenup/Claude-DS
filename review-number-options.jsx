// Activation Review — "Choose a mobile number" options, built only from design-system parts
// (window.QpayDesignSystem_d083ea). Picking a number updates the Number card above.
const RN_NUMBERS = ['3055550142', '3055550187', '3055550213', '3055550256', '3055550319', '3055550384'];
const RN_SIM = '89014104100012345218', RN_IMEI = '353852110066778', RN_ZIP = '33135';
const rnLbl = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3';
const rnDS = () => window.QpayDesignSystem_d083ea || {};

function RNTop({ num }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <ReviewCard label="Device" subMono={`Device IMEI ${RN_IMEI}`}><span className="font-mono">{RN_SIM.replace(/(\d{4})(?=\d)/g, '$1 ')}</span></ReviewCard>
      <ReviewCard label="Number" sub={`New · ZIP ${RN_ZIP}`}>
        <span key={num} className="font-mono tabular-nums anim-in">{formatPhone(num)}</span>
      </ReviewCard>
      <div className="col-span-2"><CustomerCard /></div>
    </div>
  );
}
function RNShell({ children, num, hint }) {
  return (
    <FlowShell>
      <RNTop num={num} />
      <div className="mt-5 mb-2.5 flex items-baseline justify-between gap-3">
        <div className={rnLbl}>Choose a mobile number</div>
        {hint && <div className="text-[11px] text-text-3">{hint}</div>}
      </div>
      {children}
      <div className="mt-5"><Totals /></div>
      <ConsentCard />
    </FlowShell>
  );
}

// A — VRadioButton tiles: the same selectable-tile pattern as plan / amount tiles in the app.
function NumPickA() {
  const { VRadioButton } = rnDS();
  const [num, setNum] = React.useState(RN_NUMBERS[0]);
  return (
    <RNShell num={num} hint="6 numbers available in ZIP 33135">
      <div role="radiogroup" aria-label="Choose a mobile number" className="grid grid-cols-3 gap-2.5">
        {RN_NUMBERS.map(n => {
          const on = n === num;
          return (
            <label key={n} className={'h-12 px-3.5 rounded-xl border flex items-center gap-3 cursor-pointer transition-colors ' + (on ? 'bg-highlight border-qp-red' : 'bg-surface border-border-soft hover:border-border-strong')}>
              <VRadioButton size="small" checked={on} onChange={() => setNum(n)} />
              <span className={'font-mono tabular-nums text-[14px] ' + (on ? 'font-bold text-text-1' : 'font-semibold text-text-2')}>{formatPhone(n)}</span>
            </label>
          );
        })}
      </div>
    </RNShell>
  );
}

// B — VListbox: one quiet list, like a form field. Scrolls when the carrier returns many numbers.
function NumPickB() {
  const { VListbox } = rnDS();
  const [num, setNum] = React.useState(RN_NUMBERS[0]);
  return (
    <RNShell num={num} hint="Scrolls when more numbers are returned">
      <VListbox fluid scrollHeight="9.5rem" modelValue={num} onSelect={setNum}
        options={RN_NUMBERS.map(n => ({ value: n, label: <span className="font-mono tabular-nums text-[14px] font-semibold">{formatPhone(n)}</span> }))} />
    </RNShell>
  );
}

// C — VChip: the filter-chip pattern. Smallest footprint, wraps on narrow screens.
function NumPickC() {
  const { VChip } = rnDS();
  const [num, setNum] = React.useState(RN_NUMBERS[0]);
  return (
    <RNShell num={num}>
      <div role="radiogroup" aria-label="Choose a mobile number" className="flex flex-wrap gap-2">
        {RN_NUMBERS.map(n => (
          <span key={n} role="radio" aria-checked={n === num} className="font-mono tabular-nums">
            <VChip label={formatPhone(n)} selected={n === num} onToggle={() => setNum(n)} />
          </span>
        ))}
      </div>
    </RNShell>
  );
}

// D — VSelectButton (segmented): same control as the SIM-type / pay-ahead tabs. Two rows of three.
function NumPickD() {
  const { VSelectButton } = rnDS();
  const [num, setNum] = React.useState(RN_NUMBERS[0]);
  const rows = [RN_NUMBERS.slice(0, 3), RN_NUMBERS.slice(3)];
  return (
    <RNShell num={num} hint="Same control as the SIM type tabs">
      <div className="flex flex-col gap-2">
        {rows.map((row, i) => (
          <div key={i} className="[&>.vsb]:flex [&>.vsb]:w-full font-mono tabular-nums">
            <VSelectButton key={row.includes(num) ? num : 'none-' + i} variant="segmented" modelValue={row.includes(num) ? num : null}
              onChange={setNum} options={row.map(n => ({ value: n, label: formatPhone(n) }))} />
          </div>
        ))}
      </div>
    </RNShell>
  );
}

Object.assign(window, { NumPickA, NumPickB, NumPickC, NumPickD });
