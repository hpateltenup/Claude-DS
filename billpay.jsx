// Bill Pay flow — search/categories/recent → account lookup → amount → review (Tailwind)

const FEE = 1.99;

function catIcon(catId) {
  return ({
    electric: Icon.bolt,
    water: Icon.drop,
    cable: Icon.wifi,
    wireless: Icon.phone,
    insurance: Icon.shield,
    credit: Icon.card,
    loans: Icon.card,
    gov: Icon.receipt,
    intl: Icon.globe,
  }[catId] || Icon.bill);
}

function BillerLogo({ biller, size = 44 }) {
  const cat = BILLER_CATEGORIES.find(c => c.id === biller.cat);
  const color = cat ? cat.color : '#475569';
  const initials = biller.name
    .replace(/[^A-Za-z ]/g, '')
    .split(' ').filter(Boolean).slice(0, 2)
    .map(w => w[0]).join('').toUpperCase();
  const r = Math.round(size * 0.22);
  return (
    <div
      className="grid place-items-center font-extrabold tracking-tight-2 flex-shrink-0 relative"
      style={{
        width: size, height: size,
        borderRadius: r,
        background: color + '14',
        border: '1px solid ' + color + '33',
        color,
        fontSize: Math.round(size * 0.34),
      }}>
      <span>{initials}</span>
      <span
        className="absolute grid place-items-center text-white"
        style={{
          right: -4, bottom: -4,
          width: Math.round(size * 0.42),
          height: Math.round(size * 0.42),
          borderRadius: '50%',
          background: color,
          boxShadow: '0 0 0 2px var(--surface)',
        }}>
        <span className="inline-flex" style={{width: Math.round(size * 0.22), height: Math.round(size * 0.22)}}>
          {catIcon(biller.cat)}
        </span>
      </span>
    </div>
  );
}

function fmtMoney(n) { return '$' + n.toFixed(2); }
function fmtDueDate(iso) {
  if (!iso || iso === '—') return '—';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function daysFromNow(iso) {
  if (!iso || iso === '—') return null;
  const d = new Date(iso + 'T00:00:00');
  const now = new Date('2026-05-06');
  return Math.round((d - now) / 86400000);
}

function BillPay({ tr, onCancel, onAdd, onCharter }) {
  const [query, setQuery] = React.useState('');
  const [cat, setCat] = React.useState('all');
  const [biller, setBiller] = React.useState(null);
  const [account, setAccount] = React.useState('');
  const [looked, setLooked] = React.useState(false);
  const [amount, setAmount] = React.useState('');
  const [amtMode, setAmtMode] = React.useState('full');

  const recent = BILLERS.slice(0, 4);

  const filtered = BILLERS.filter(b => {
    if (cat !== 'all' && b.cat !== cat) return false;
    if (query && !b.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const reset = () => { setBiller(null); setAccount(''); setLooked(false); setAmount(''); setAmtMode('full'); };
  // Spectrum bills are paid through the Charter Communications flow (one entry point).
  const pickBiller = (b) => { if (b.id === 'spectrum' && onCharter) { onCharter(); return; } setBiller(b); setAccount(''); setLooked(false); setAmount(''); setAmtMode('full'); };

  const step = !biller ? 1 : (!looked ? 2 : 3);
  const steps = [{ n: 1, label: 'BILLER' }, { n: 2, label: 'ACCOUNT' }, { n: 3, label: 'AMOUNT' }];

  const fullBal = biller ? biller.balance : 0;
  const minBal = biller ? +(fullBal * 0.1).toFixed(2) : 0;
  const customAmt = parseFloat(amount) || 0;
  const finalAmt = amtMode === 'full' ? fullBal : amtMode === 'min' ? minBal : customAmt;
  const dDays = biller ? daysFromNow(biller.due) : null;

  const canAdd = looked && finalAmt > 0;

  const commit = () => {
    if (!canAdd) return;
    onAdd({
      title: `${biller.name} · Bill Pay`,
      sub: `Account ••${account.slice(-4)} · ${fmtMoney(finalAmt)}`,
      price: +(finalAmt + FEE).toFixed(2),
      icon: Icon.bill,
      meta: { biller, account, amount: finalAmt, fee: FEE },
    });
  };

  const duePill = (() => {
    if (dDays == null) return null;
    const cls = dDays < 3 ? 'bg-qp-red/12 text-qp-red border-qp-red/25'
      : dDays < 7 ? 'bg-qp-yellow/20 text-[#8A6A00] border-qp-yellow/40'
      : 'bg-qp-sage/12 text-qp-sage border-qp-sage/30';
    const label = dDays < 0 ? `${Math.abs(dDays)}d overdue` : `in ${dDays}d`;
    return <span className={`ml-2 inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${cls}`}>{label}</span>;
  })();

  return (
    <div>
      <FlowHead onBack={onCancel} title={tr.billPayTitle} sub={tr.billPayDesc} step={step} steps={steps} />

      <div className="bg-surface border border-border-soft rounded-2xl shadow-qp-sm overflow-hidden">
        <div className="p-6">

          {/* STEP 1 — pick biller */}
          {!biller && (
            <div className="anim-in">
              {/* Search */}
              <div className="relative mb-4">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] inline-flex text-text-3 pointer-events-none">{Icon.search}</span>
                <input
                  className="w-full h-12 pl-11 pr-10 bg-surface-2 border border-border-soft rounded-xl text-[14px] text-text-1 placeholder:text-text-3 outline-none focus:border-qp-red focus:ring-2 focus:ring-[rgba(185,35,29,0.12)] transition-all"
                  placeholder={tr.billPaySearchPh}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center rounded-full text-text-3 hover:text-text-1 hover:bg-surface">
                    <span className="w-4 h-4 inline-flex">{Icon.close}</span>
                  </button>
                )}
              </div>

              {/* Categories */}
              <div className="flex flex-wrap gap-1.5 mb-5">
                <button
                  onClick={() => setCat('all')}
                  className={
                    'inline-flex items-center gap-2 px-3 h-9 rounded-full border text-[12px] font-semibold transition-all whitespace-nowrap ' +
                    (cat === 'all'
                      ? 'bg-text-1 text-bg border-text-1'
                      : 'bg-surface text-text-2 border-border-soft hover:border-border-strong hover:text-text-1')
                  }>
                  <span>{tr.billPayCategoryAll}</span>
                  <span className={'text-[10px] font-bold px-1.5 rounded ' + (cat === 'all' ? 'bg-bg/20' : 'bg-surface-2 text-text-3')}>{BILLERS.length}</span>
                </button>
                {BILLER_CATEGORIES.map(c => {
                  const n = BILLERS.filter(b => b.cat === c.id).length;
                  if (!n) return null;
                  const on = cat === c.id;
                  return (
                    <button key={c.id}
                      onClick={() => setCat(c.id)}
                      className="inline-flex items-center gap-2 px-3 h-9 rounded-full border text-[12px] font-semibold transition-all whitespace-nowrap"
                      style={on
                        ? { borderColor: c.color, background: c.color + '14', color: c.color }
                        : { borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-2)' }}>
                      <span>{c.label}</span>
                      <span className="text-[10px] font-bold px-1.5 rounded" style={{ background: on ? c.color + '22' : 'var(--surface-2)', color: on ? c.color : 'var(--text-3)' }}>{n}</span>
                    </button>
                  );
                })}
              </div>

              {/* Recents */}
              {!query && cat === 'all' && (
                <>
                  <SectionLabel className="mb-2.5">{tr.billPayRecent}</SectionLabel>
                  <div className="grid grid-cols-4 gap-3 mb-5">
                    {recent.map(b => (
                      <button key={b.id}
                        onClick={() => pickBiller(b)}
                        className="flex items-center gap-3 p-3 bg-surface border border-border-soft rounded-xl text-left hover:border-border-strong hover:-translate-y-0.5 hover:shadow-qp-sm transition-all">
                        <BillerLogo biller={b} size={40} />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-text-1 truncate">{b.name}</div>
                          <div className="text-[11px] text-text-2 truncate">{(BILLER_CATEGORIES.find(c => c.id === b.cat) || {}).label}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* All / filtered list */}
              <SectionLabel className="mb-2.5">
                {query || cat !== 'all'
                  ? `${filtered.length} result${filtered.length === 1 ? '' : 's'}`
                  : tr.billPayAll}
              </SectionLabel>
              <div className="border border-border-soft rounded-xl overflow-hidden divide-y divide-border-soft max-h-[280px] overflow-y-auto scroll-thin">
                {filtered.map(b => {
                  const c = BILLER_CATEGORIES.find(x => x.id === b.cat);
                  return (
                    <button key={b.id}
                      onClick={() => pickBiller(b)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 bg-surface text-left hover:bg-surface-2 transition-colors group">
                      <BillerLogo biller={b} size={36} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-semibold text-text-1 truncate">{b.name}</div>
                        <div className="text-[11px] text-text-3 flex items-center gap-1.5 whitespace-nowrap">
                          <span className="truncate">{b.region}</span>
                          <span>·</span>
                          <span className="font-mono">{b.mode}</span>
                        </div>
                      </div>
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded whitespace-nowrap flex-shrink-0"
                        style={{ color: c?.color, background: (c?.color || '#000') + '14' }}>
                        {c?.label}
                      </span>
                      <span className="text-text-3 text-xl group-hover:text-text-1 group-hover:translate-x-0.5 transition-all">›</span>
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <div className="px-6 py-10 text-center text-[13px] text-text-3 bg-surface-2">No billers match your search.</div>
                )}
              </div>
            </div>
          )}

          {/* STEPS 2 & 3 — biller selected */}
          {biller && (
            <div className="anim-in">
              {/* Biller header */}
              <div className="flex items-center gap-3 pb-4 mb-5 border-b border-border-soft">
                <BillerLogo biller={biller} size={52} />
                <div className="flex-1 min-w-0">
                  <div className="text-[16px] font-bold tracking-tight-2 text-text-1 truncate">{biller.name}</div>
                  <div className="text-[12px] text-text-2 mt-0.5">
                    {(BILLER_CATEGORIES.find(c => c.id === biller.cat) || {}).label} · {biller.region} · {biller.mode}
                  </div>
                </div>
                <button
                  onClick={reset}
                  className="px-3.5 h-9 rounded-lg text-[12px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text-1 transition-colors">
                  Change
                </button>
              </div>

              {/* STEP 2 — account lookup */}
              {!looked && (
                <div>
                  <FieldLabel>{tr.billPayAccountLabel}</FieldLabel>
                  <div className="flex gap-2.5">
                    <FieldInput
                      mono
                      placeholder={tr.billPayAccountPh}
                      value={account}
                      onChange={e => setAccount(e.target.value.replace(/[^0-9-]/g,'').slice(0,16))}
                      autoFocus
                    />
                    <BtnPrimary
                      disabled={account.replace(/\D/g,'').length < 6}
                      onClick={() => setLooked(true)}>
                      {tr.billPayLookup}
                    </BtnPrimary>
                  </div>
                  <FieldHint>Account number can be found on the customer's most recent bill from {biller.name}.</FieldHint>
                </div>
              )}

              {/* STEP 3 — found + amount */}
              {looked && (
                <div className="anim-in">
                  {/* Found card */}
                  <div className="bg-qp-sage/8 border border-qp-sage/25 rounded-xl p-5 mb-5" style={{background: 'rgba(22,139,106,0.06)'}}>
                    <div className="inline-flex items-center gap-2 mb-3 text-[11px] font-bold uppercase tracking-wider text-qp-sage">
                      <span className="w-2 h-2 rounded-full bg-qp-sage shadow-[0_0_0_3px_rgba(22,139,106,0.18)]" />
                      {tr.billPayAccountFound}
                    </div>
                    <div className="grid grid-cols-4 gap-4">
                      <FoundField label={tr.billPayCustomerName}>M. ALVAREZ</FoundField>
                      <FoundField label="Account" mono>••{account.slice(-4)}</FoundField>
                      <FoundField label={tr.billPayBalanceDue} big>{fmtMoney(biller.balance)}</FoundField>
                      <FoundField label={tr.billPayDueDate}>
                        <span className="inline-flex items-center">
                          {fmtDueDate(biller.due)}
                          {duePill}
                        </span>
                      </FoundField>
                    </div>
                  </div>

                  {/* Amount */}
                  <FlowSection title={tr.billPayAmount}>
                    <div className="grid grid-cols-3 gap-3">
                      <button
                        onClick={() => setAmtMode('full')}
                        className={
                          'p-4 rounded-xl border text-left transition-all ' +
                          (amtMode === 'full' ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong')
                        }>
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{tr.billPayPayFull}</div>
                        <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{fmtMoney(fullBal)}</div>
                      </button>
                      <button
                        onClick={() => setAmtMode('min')}
                        className={
                          'p-4 rounded-xl border text-left transition-all ' +
                          (amtMode === 'min' ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong')
                        }>
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{tr.billPayPayMin}</div>
                        <div className="text-[20px] font-extrabold tracking-tight-3 text-text-1 font-mono tabular-nums">{fmtMoney(minBal)}</div>
                      </button>
                      <button
                        onClick={() => setAmtMode('custom')}
                        className={
                          'p-4 rounded-xl border text-left transition-all ' +
                          (amtMode === 'custom' ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong')
                        }>
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{tr.billPayPayCustom}</div>
                        <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
                          <span className="text-[20px] font-extrabold tracking-tight-3 text-text-3">$</span>
                          <input
                            inputMode="decimal"
                            placeholder="0.00"
                            value={amount}
                            onChange={e => { setAmount(e.target.value.replace(/[^0-9.]/g,'')); setAmtMode('custom'); }}
                            className="flex-1 min-w-0 bg-transparent border-none outline-none text-[20px] font-extrabold tracking-tight-3 text-text-1 placeholder:text-text-3"
                          />
                        </div>
                      </button>
                    </div>
                  </FlowSection>

                  {/* Summary */}
                  <div className="mt-5 bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5">
                    <Row label="Payment" value={fmtMoney(finalAmt)} />
                    <Row label={tr.billPayConvenienceFee} value={fmtMoney(FEE)} />
                    <div className="pt-2.5 mt-1 border-t border-border-soft">
                      <Row label={tr.total} value={fmtMoney(finalAmt + FEE)} big />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {biller && looked && (
          <div className="flex items-center gap-2.5 px-6 py-5 border-t border-border-soft bg-surface-2">
            <BtnGhost onClick={onCancel}>Cancel</BtnGhost>
            <div className="flex-1" />
            <BtnPrimary disabled={!canAdd} onClick={commit}>
              {tr.billPayAddToCart} · {fmtMoney(finalAmt + FEE)}
            </BtnPrimary>
          </div>
        )}
      </div>
    </div>
  );
}

function FoundField({ label, children, big, mono }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{label}</div>
      <div className={
        (big ? 'text-[22px] font-extrabold tracking-tight-3 ' : 'text-[14px] font-semibold ') +
        (mono ? 'font-mono tabular-nums ' : '') +
        'text-text-1'
      }>{children}</div>
    </div>
  );
}

window.BillPay = BillPay;
