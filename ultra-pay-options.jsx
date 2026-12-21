// Ultra Quick Pay — Pay step layout options (A–D). Same content in each; only layout,
// hierarchy and spacing change. Uses POS tokens/components (FlowCard rhythm, SPRow, Disclosure).

const UO_PHONE = '6573429615';
const UO_SUB = UM_SUBS[UO_PHONE];
const UO_PRODUCTS = UO_SUB.products.map(id => UM_PRODUCTS[id]);
const uoLabel = 'text-[10px] font-bold uppercase tracking-[0.08em] text-text-3';

function useUOState() {
  const [pid, setPid] = React.useState('wal');
  const [amount, setAmount] = React.useState('20.00');
  const [ack, setAck] = React.useState(false);
  const p = UM_PRODUCTS[pid];
  const pick = (id) => { setPid(id); const q = UM_PRODUCTS[id]; setAmount((q.type === 'fixed' ? q.price : q.min).toFixed(2)); };
  const amt = parseFloat(amount) || 0;
  const err = p.type === 'range' && (amt < p.min || amt > p.max) ? `Value must be between ${umMoney(p.min)} and ${umMoney(p.max)}.` : null;
  const total = err ? 0 : +(amt + p.fee).toFixed(2);
  return { pid, p, pick, amount, setAmount, amt, err, total, ack, setAck };
}

function UORadio({ on }) {
  return (
    <span className={'w-[18px] h-[18px] rounded-full border-2 grid place-items-center flex-shrink-0 transition-colors ' + (on ? 'border-qp-red bg-qp-red' : 'border-border-strong bg-surface')}>
      {on && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
    </span>
  );
}

function UOAmountInput({ s, big }) {
  if (s.p.type === 'fixed') return (
    <div className={'flex items-center rounded-xl border border-border-soft bg-surface-2 px-3.5 gap-1 ' + (big ? 'h-12' : 'h-11')}>
      <span className="font-mono font-bold text-text-3">$</span>
      <span className="flex-1 font-mono font-bold tabular-nums text-text-1 text-[16px]">{s.amount}</span>
      <span className="text-[11px] font-semibold text-text-3">Fixed price</span>
    </div>
  );
  return (
    <div className={'flex items-center rounded-xl border px-3.5 gap-1 bg-surface ' + (big ? 'h-12 ' : 'h-11 ') + (s.err ? 'border-qp-red ring-2 ring-[rgba(185,35,29,0.12)]' : 'border-border-strong focus-within:border-qp-red focus-within:ring-2 focus-within:ring-[rgba(185,35,29,0.12)]')}>
      <span className="font-mono font-bold text-text-3">$</span>
      <input value={s.amount} inputMode="decimal" aria-label="Amount" onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); if (/^\d*(\.\d{0,2})?$/.test(v)) s.setAmount(v); }}
        className="flex-1 min-w-0 bg-transparent border-none outline-none font-mono font-bold tabular-nums text-text-1 text-[16px]" />
    </div>
  );
}

function UOQuick({ s }) {
  if (s.p.type !== 'range') return null;
  return (
    <div className="flex gap-1.5 flex-wrap">
      {[s.p.min, 10, 20, 50, s.p.max].map(v => (
        <button key={v} type="button" onClick={() => s.setAmount(v.toFixed(2))}
          className={'h-8 px-3 rounded-lg border text-[12px] font-semibold font-mono tabular-nums transition-colors ' + (s.amt === v ? 'bg-highlight border-qp-red text-text-1' : 'bg-surface border-border-soft text-text-2 hover:border-border-strong hover:text-text-1')}>
          {umMoney(v).replace('.00', '')}
        </button>
      ))}
    </div>
  );
}

function UOSummary({ s, className = '' }) {
  return (
    <div className={'bg-surface-2 border border-border-soft rounded-xl p-4 space-y-1.5 ' + className}>
      <SPRow label={s.p.name} value={umMoney(s.err ? 0 : s.amt)} />
      <SPRow label="Fee" value={umMoney(s.p.fee)} />
      <div className="pt-2.5 mt-1 border-t border-border-soft"><SPRow label="Due today" value={umMoney(s.total)} big /></div>
    </div>
  );
}

function UOPolicy({ s, className = '' }) {
  return (
    <Disclosure className={className} headLabel="Must read out loud to the customer"
      body="All sales are final. No cancellation or refunds will be accepted after processing payment."
      acked={s.ack} onAck={s.setAck} label="Customer agrees and Accept the cancellation policy" />
  );
}

function UOFooter({ s }) {
  return (
    <div className="flex items-center gap-2.5 mt-6 pt-5 border-t border-border-soft -mx-6 px-6">
      <BtnGhost><span className="w-4 h-4 inline-flex">{Icon.back}</span><span>Back</span></BtnGhost>
      <div className="flex-1" />
      <button type="button" className="h-11 px-4 rounded-xl border border-qp-red/30 text-qp-red bg-surface text-[13px] font-semibold hover:bg-qp-red/5">Cancel Order</button>
      <BtnPrimary disabled={!s.ack || !s.total}>Add to cart{s.total ? ' · ' + umMoney(s.total) : ''}</BtnPrimary>
    </div>
  );
}

function UOHistoryLink() {
  return <button type="button" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-qp-red hover:underline"><span className="w-3.5 h-3.5 inline-flex">{Icon.history}</span>Payment History</button>;
}

function UONotices({ tone = 'plain' }) {
  const n = UO_SUB.notices;
  if (tone === 'banner') return (
    <div className="flex items-start gap-3 rounded-xl px-4 py-3 border" style={{ background: 'rgba(250,174,66,0.10)', borderColor: 'rgba(250,174,66,0.35)' }}>
      <span className="w-4 h-4 inline-flex text-[#8A6A00] flex-shrink-0 mt-0.5">{Icon.info}</span>
      <div className="min-w-0 flex-1 text-[12.5px] text-text-1 leading-snug">{n[0]}</div>
    </div>
  );
  return (
    <ul className="m-0 pl-4 list-disc space-y-1 text-[12.5px] text-text-1 leading-snug marker:text-text-3">{n.map((x, i) => <li key={i}>{x}</li>)}</ul>
  );
}

// ── A · Refined single column ─────────────────────────────────────────────
function UOSection({ n, title, aside, children }) {
  return (
    <section className="pt-6 mt-6 border-t border-border-soft first:mt-0 first:pt-0 first:border-t-0">
      <div className="flex items-center gap-2.5 mb-3">
        <span className="w-5 h-5 rounded-full bg-surface-2 border border-border-soft text-[10.5px] font-bold text-text-2 grid place-items-center">{n}</span>
        <h4 className="text-[14px] font-bold tracking-tight-2 text-text-1 m-0 flex-1">{title}</h4>
        {aside}
      </div>
      {children}
    </section>
  );
}
function UOOptionA() {
  const s = useUOState();
  return (
    <FlowCard>
      <UOSection n="1" title="Account details" aside={<UOHistoryLink />}>
        <UMSubscriberCard sub={UO_SUB} phone={UO_PHONE} L={(e) => e} />
      </UOSection>
      <UOSection n="2" title="Product" aside={<span className="text-[12px] text-text-3">{UO_PRODUCTS.length} available</span>}>
        <div className="grid grid-cols-3 gap-3">
          {UO_PRODUCTS.map(p => (
            <button key={p.id} type="button" onClick={() => s.pick(p.id)} aria-pressed={s.pid === p.id}
              className={'p-4 rounded-xl border text-left transition-all flex flex-col gap-3 ' + (s.pid === p.id ? 'bg-highlight border-qp-red shadow-qp-md' : 'bg-surface border-border-soft hover:border-border-strong')}>
              <div className="flex items-start gap-3"><UORadio on={s.pid === p.id} />
                <div className="min-w-0"><div className="text-[13px] font-bold text-text-1">{p.name}</div><div className="text-[11.5px] text-text-2 mt-0.5">{p.meta}</div></div></div>
              <div className="pl-[30px] text-[15px] font-extrabold font-mono tabular-nums text-text-1">{p.type === 'fixed' ? umMoney(p.price) : `$${p.min}–$${p.max}`}</div>
            </button>
          ))}
        </div>
      </UOSection>
      <UOSection n="3" title="Amount" aside={s.p.type === 'range' && <span className="text-[12px] text-text-3">Min {umMoney(s.p.min)} · Max {umMoney(s.p.max)}</span>}>
        <div className="grid grid-cols-[minmax(0,1fr)_300px] gap-5 items-start">
          <div className="flex flex-col gap-2.5"><UOAmountInput s={s} big /><UOQuick s={s} />{s.err && <div className="text-[11.5px] text-qp-red font-semibold">{s.err}</div>}</div>
          <UOSummary s={s} />
        </div>
      </UOSection>
      <UOSection n="4" title="Cancellation policy"><UOPolicy s={s} /></UOSection>
      <UOFooter s={s} />
    </FlowCard>
  );
}

// ── B · Account sidebar ───────────────────────────────────────────────────
function UOOptionB() {
  const s = useUOState();
  const rows = [['Account Balance', <span className="font-mono tabular-nums">{umMoney(UO_SUB.balance)}</span>], ['Account Status', <UMStatus value={UO_SUB.account} />], ['Subscriber Status', <UMStatus value={UO_SUB.status} />], ['Next Month Renewal', <UMStatus value={UO_SUB.renewal} />]];
  return (
    <FlowCard>
      <div className="grid grid-cols-[272px_minmax(0,1fr)] gap-6 items-start">
        <aside className="rounded-xl border border-border-soft bg-surface-2/60 overflow-hidden">
          <div className="px-4 pt-4 pb-3.5">
            <div className={uoLabel + ' mb-2'}>Account</div>
            <div className="text-[18px] font-bold font-mono tabular-nums text-text-1 leading-tight">{umFmt(UO_PHONE)}</div>
            <div className="text-[12.5px] text-text-2 mt-1 leading-snug">{UO_SUB.plan}</div>
          </div>
          <dl className="m-0 border-t border-border-soft divide-y divide-border-soft">
            {rows.map(([k, v]) => <div key={k} className="flex items-center justify-between gap-3 px-4 h-11"><dt className="text-[12px] text-text-2">{k}</dt><dd className="m-0 text-[13px] font-semibold text-text-1">{v}</dd></div>)}
          </dl>
          <div className="px-4 py-3.5 border-t border-border-soft">
            <div className={uoLabel + ' mb-1.5'}>Notices</div><UONotices />
          </div>
          <div className="px-4 py-3 border-t border-border-soft"><UOHistoryLink /></div>
        </aside>
        <div className="min-w-0 flex flex-col gap-6">
          <div>
            <div className={uoLabel + ' mb-2.5'}>Product</div>
            <div className="rounded-xl border border-border-soft divide-y divide-border-soft overflow-hidden">
              {UO_PRODUCTS.map(p => (
                <button key={p.id} type="button" onClick={() => s.pick(p.id)} aria-pressed={s.pid === p.id}
                  className={'w-full flex items-center gap-3.5 px-4 py-3.5 text-left transition-colors ' + (s.pid === p.id ? 'bg-highlight' : 'bg-surface hover:bg-surface-2')}>
                  <UORadio on={s.pid === p.id} />
                  <div className="min-w-0 flex-1"><div className="text-[13px] font-bold text-text-1">{p.name}</div><div className="text-[11.5px] text-text-2">{p.meta}</div></div>
                  <div className="text-[14px] font-extrabold font-mono tabular-nums text-text-1 whitespace-nowrap">{p.type === 'fixed' ? umMoney(p.price) : `$${p.min}–$${p.max}`}</div>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2.5"><span className={uoLabel}>Amount</span>{s.p.type === 'range' && <span className="text-[11.5px] text-text-3">Min {umMoney(s.p.min)} · Max {umMoney(s.p.max)}</span>}</div>
            <div className="flex flex-col gap-2.5"><UOAmountInput s={s} /><UOQuick s={s} />{s.err && <div className="text-[11.5px] text-qp-red font-semibold">{s.err}</div>}</div>
          </div>
          <UOSummary s={s} />
          <UOPolicy s={s} />
        </div>
      </div>
      <UOFooter s={s} />
    </FlowCard>
  );
}

// ── C · Slim header + list ────────────────────────────────────────────────
function UOOptionC() {
  const s = useUOState();
  return (
    <FlowCard>
      <div className="rounded-xl border border-border-soft bg-surface">
        <div className="flex items-center gap-4 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[16px] font-bold font-mono tabular-nums text-text-1">{umFmt(UO_PHONE)}</span>
              <UMStatus value={UO_SUB.account} />
            </div>
            <div className="text-[12.5px] text-text-2 mt-0.5 truncate">{UO_SUB.plan}</div>
          </div>
          <div className="flex items-stretch divide-x divide-border-soft text-right">
            {[['Balance', <span className="font-mono tabular-nums">{umMoney(UO_SUB.balance)}</span>], ['Subscriber', UO_SUB.status], ['Renewal', UO_SUB.renewal]].map(([k, v]) => (
              <div key={k} className="px-4 last:pr-0"><div className={uoLabel + ' mb-1'}>{k}</div><div className="text-[13px] font-semibold text-text-1">{v}</div></div>
            ))}
          </div>
        </div>
        <div className="px-5 pb-4 flex items-center gap-3"><div className="flex-1 min-w-0"><UONotices tone="banner" /></div><UOHistoryLink /></div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="flex flex-col gap-5 min-w-0">
          <div>
            <div className={uoLabel + ' mb-2.5'}>Product</div>
            <div className="flex flex-col gap-2">
              {UO_PRODUCTS.map(p => (
                <button key={p.id} type="button" onClick={() => s.pick(p.id)} aria-pressed={s.pid === p.id}
                  className={'flex items-center gap-3.5 px-4 h-[60px] rounded-xl border text-left transition-all ' + (s.pid === p.id ? 'bg-highlight border-qp-red' : 'bg-surface border-border-soft hover:border-border-strong')}>
                  <UORadio on={s.pid === p.id} />
                  <div className="min-w-0 flex-1"><div className="text-[13px] font-bold text-text-1">{p.name}</div><div className="text-[11.5px] text-text-2">{p.meta}</div></div>
                  <span className="text-[14px] font-extrabold font-mono tabular-nums text-text-1 whitespace-nowrap">{p.type === 'fixed' ? umMoney(p.price) : `$${p.min}–$${p.max}`}</span>
                </button>
              ))}
            </div>
          </div>
          <UOPolicy s={s} />
        </div>
        <div className="rounded-xl border border-border-soft bg-surface-2 p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between"><span className={uoLabel}>Amount</span>{s.p.type === 'range' && <span className="text-[11px] text-text-3">{umMoney(s.p.min)} – {umMoney(s.p.max)}</span>}</div>
          <UOAmountInput s={s} big />
          <UOQuick s={s} />
          {s.err && <div className="text-[11.5px] text-qp-red font-semibold -mt-1.5">{s.err}</div>}
          <div className="pt-3 border-t border-border-soft space-y-1.5">
            <SPRow label="Payment" value={umMoney(s.err ? 0 : s.amt)} />
            <SPRow label="Fee" value={umMoney(s.p.fee)} />
            <div className="pt-2 mt-1 border-t border-border-soft"><SPRow label="Due today" value={umMoney(s.total)} big /></div>
          </div>
        </div>
      </div>
      <UOFooter s={s} />
    </FlowCard>
  );
}

// ── D · Guided steps with summary bar ─────────────────────────────────────
function UOOptionD() {
  const s = useUOState();
  const [open, setOpen] = React.useState('amount');
  const Step = ({ id, n, title, done, summary, children }) => {
    const isOpen = open === id;
    return (
      <div className={'rounded-xl border transition-colors ' + (isOpen ? 'border-border-strong bg-surface shadow-qp-sm' : 'border-border-soft bg-surface')}>
        <button type="button" onClick={() => setOpen(id)} className="w-full flex items-center gap-3 px-4 h-14 text-left">
          <span className={'w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold flex-shrink-0 ' + (done && !isOpen ? 'bg-qp-sage text-white' : isOpen ? 'bg-qp-red text-white' : 'bg-surface-2 border border-border-soft text-text-2')}>
            {done && !isOpen ? <span className="w-3 h-3 inline-flex">{Icon.check}</span> : n}
          </span>
          <span className="text-[14px] font-bold text-text-1 flex-1">{title}</span>
          {!isOpen && summary && <span className="text-[12.5px] text-text-2 truncate max-w-[50%]">{summary}</span>}
          {!isOpen && <span className="text-[12px] font-semibold text-qp-red">Change</span>}
        </button>
        {isOpen && <div className="px-4 pb-4 pt-0.5 anim-in">{children}</div>}
      </div>
    );
  };
  return (
    <FlowCard>
      <div className="flex items-center gap-4 pb-5 mb-5 border-b border-border-soft">
        <span className="w-10 h-10 rounded-xl bg-surface-2 border border-border-soft grid place-items-center text-text-2"><span className="w-5 h-5 inline-flex">{Icon.phone}</span></span>
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-bold font-mono tabular-nums text-text-1 leading-tight">{umFmt(UO_PHONE)}</div>
          <div className="text-[12.5px] text-text-2 mt-0.5 truncate">{UO_SUB.plan}</div>
        </div>
        <div className="flex items-center gap-2"><UMStatus value={UO_SUB.account} /><UMStatus value={UO_SUB.renewal} /></div>
        <span className="w-px h-8 bg-border-soft" />
        <UOHistoryLink />
      </div>
      <div className="flex flex-col gap-2.5">
        <Step id="account" n="1" title="Account details" done summary={`Balance ${umMoney(UO_SUB.balance)} · 1 notice`}>
          <UMSubscriberCard sub={UO_SUB} phone={UO_PHONE} L={(e) => e} />
        </Step>
        <Step id="product" n="2" title="Product" done summary={s.p.name}>
          <div className="grid grid-cols-3 gap-2.5">
            {UO_PRODUCTS.map(p => (
              <button key={p.id} type="button" onClick={() => { s.pick(p.id); setOpen('amount'); }} aria-pressed={s.pid === p.id}
                className={'flex items-start gap-3 p-3.5 rounded-xl border text-left ' + (s.pid === p.id ? 'bg-highlight border-qp-red' : 'bg-surface border-border-soft hover:border-border-strong')}>
                <UORadio on={s.pid === p.id} />
                <div className="min-w-0"><div className="text-[13px] font-bold text-text-1">{p.name}</div><div className="text-[12px] font-mono tabular-nums text-text-2 mt-0.5">{p.type === 'fixed' ? umMoney(p.price) : `$${p.min}–$${p.max}`}</div></div>
              </button>
            ))}
          </div>
        </Step>
        <Step id="amount" n="3" title="Amount" done={!s.err} summary={umMoney(s.amt)}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 items-start">
            <div className="flex flex-col gap-2.5"><UOAmountInput s={s} big /><UOQuick s={s} />{s.err && <div className="text-[11.5px] text-qp-red font-semibold">{s.err}</div>}</div>
            <div className="text-[11.5px] text-text-3 pt-3.5 whitespace-nowrap">{s.p.type === 'range' ? `Min ${umMoney(s.p.min)} · Max ${umMoney(s.p.max)}` : 'Fixed price'}</div>
          </div>
          <div className="flex justify-end mt-3.5"><button type="button" onClick={() => setOpen('policy')} className="h-9 px-4 rounded-xl border border-border-soft text-[12.5px] font-semibold text-text-1 hover:bg-surface-2">Next</button></div>
        </Step>
        <Step id="policy" n="4" title="Cancellation policy" done={s.ack} summary={s.ack ? 'Read & accepted' : 'Not accepted yet'}>
          <UOPolicy s={s} />
        </Step>
      </div>
      <div className="mt-6 -mx-6 -mb-6 px-6 py-4 bg-surface-2 border-t border-border-soft flex items-center gap-5">
        <div className="flex items-baseline gap-5 text-[12px] text-text-2">
          <span>{s.p.name} <b className="font-mono tabular-nums text-text-1">{umMoney(s.err ? 0 : s.amt)}</b></span>
          <span>Fee <b className="font-mono tabular-nums text-text-1">{umMoney(s.p.fee)}</b></span>
        </div>
        <div className="flex-1" />
        <div className="text-right"><div className={uoLabel}>Due today</div><div className="text-[20px] font-extrabold font-mono tabular-nums text-text-1 leading-tight">{umMoney(s.total)}</div></div>
        <button type="button" className="h-11 px-4 rounded-xl border border-qp-red/30 text-qp-red bg-surface text-[13px] font-semibold hover:bg-qp-red/5">Cancel Order</button>
        <BtnPrimary disabled={!s.ack || !s.total}>Add to cart</BtnPrimary>
      </div>
    </FlowCard>
  );
}

const UO_OPTIONS = [
  { id: 'A', title: 'Refined single column', C: UOOptionA, note: 'Today’s layout tidied up. Four numbered sections (Account, Product, Amount, Policy), each with a title row and the same spacing. The amount and its total sit side by side.' },
  { id: 'B', title: 'Account sidebar', C: UOOptionB, note: 'Account details move to a left sidebar as a label/value list, with Notices and History. The right column is the work area: product list, amount, total, policy.' },
  { id: 'C', title: 'Slim header + checkout panel', C: UOOptionC, note: 'Account fits in one header row with the notice as a banner. Product rows on the left, with a checkout panel on the right (amount, quick amounts, totals) that keeps the total in view.' },
  { id: 'D', title: 'Guided steps + summary bar', C: UOOptionD, note: 'One step open at a time. Finished steps fold into a summary line with Change. A fixed bar at the bottom always shows the Due today total next to Add to cart.' },
];

function UOApp() {
  return (
    <div className="max-w-[960px] mx-auto px-6 py-10 flex flex-col gap-14">
      <header>
        <div className={uoLabel + ' mb-1.5'}>Ultra Mobile · Quick Pay · Pay step</div>
        <h1 className="text-[26px] font-bold tracking-tight-3 text-text-1 m-0">Layout options</h1>
        <p className="text-[13.5px] text-text-2 mt-1.5 mb-0 max-w-[640px]">Same content and rules in every option — only hierarchy and spacing change. All controls are live: pick a product, change the amount, tick the policy.</p>
      </header>
      {UO_OPTIONS.map(o => (
        <section key={o.id} data-screen-label={'Option ' + o.id} className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="w-8 h-8 rounded-lg bg-qp-red text-white grid place-items-center text-[14px] font-bold flex-shrink-0">{o.id}</span>
            <div><h2 className="text-[17px] font-bold tracking-tight-2 text-text-1 m-0">{o.title}</h2><p className="text-[12.5px] text-text-2 mt-0.5 mb-0 max-w-[720px] leading-snug">{o.note}</p></div>
          </div>
          <o.C />
        </section>
      ))}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<UOApp />);
