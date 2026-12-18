// Disclaimer UI explorations — one consistent "read aloud to customer"
// disclosure pattern to replace the three divergent treatments currently in
// the Plan step, Review step, and Quick Pay. Three DS-grounded directions,
// each shown interactive (un-acked → acked) and read-only (review recap).

const { useState } = React;

// Speaker / read-aloud glyph (stroked, matches icon set weight).
const SpeakerGlyph = (
  <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
    <path d="M4 9 H7 L12 5 V19 L7 15 H4 Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M16 9 a4 4 0 0 1 0 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M18.6 6.4 a8 8 0 0 1 0 11.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

// Sample disclosure copy — proves each pattern flexes across contexts.
const COPY = {
  data: 'AT&T may slow data speeds when the network is busy. Data usage will allow 30 GB high speed, then 1.5 Mbps for the remainder of the monthly plan cycle.',
  refund: 'All sales are final. No cancellation or refunds will be accepted after the payment is processed.',
};

// ── Shared acknowledgement control ───────────────────────────────────
// Sage-tinted when checked — "confirmed/done" semantic. 44px+ touch target.
function AckRow({ acked, onToggle, label, terms, border = 'border-border-soft' }) {
  return (
    <button
      onClick={onToggle}
      className={'w-full flex items-center gap-3 px-4 py-3 border-t text-left transition-colors min-h-[52px] ' +
        (acked ? 'border-qp-sage/30' : border + ' hover:bg-black/[0.02]')}
      style={acked ? { background: 'rgba(22,139,106,0.07)' } : {}}>
      <span className={'w-5 h-5 rounded-md grid place-items-center flex-shrink-0 border-2 transition-all ' +
        (acked ? 'bg-qp-sage border-qp-sage text-white' : 'border-border-strong text-transparent')}>
        <span className="w-3 h-3 inline-flex">{Icon.check}</span>
      </span>
      <span className="text-[12.5px] font-semibold text-text-1">{label}</span>
      <span className="flex-1" />
      {terms && <span className="text-[12px] font-semibold text-qp-red whitespace-nowrap">{typeof terms === 'string' ? terms : 'Terms & Conditions ›'}</span>}
    </button>
  );
}

const KICKER = 'text-[10.5px] font-bold uppercase tracking-[0.09em]';
const REVIEW_LABEL = 'I have read the following information to the customer.';
const REVIEW_TERMS = 'Terms and Conditions ›';

// ═══════════════════════════════════════════════════════════════════
// OPTION A — Amber Notice. Warning-forward: yellow tint + border signals
// "mandatory read-aloud". Icon tile, kicker, body, ack bar in footer.
// ═══════════════════════════════════════════════════════════════════
function OptionA({ body, terms, review, label = 'I read this disclosure to the customer.' }) {
  const [acked, setAcked] = useState(false);
  if (review) {
    return (
      <div className="rounded-xl border border-qp-yellow/45 bg-highlight overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 text-[#8A6A00]" style={{ background: 'rgba(250,174,66,0.20)' }}>
            <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
          </span>
          <div className={KICKER + ' text-[#8A6A00]'}>Review Terms &amp; Conditions</div>
        </div>
        <AckRow acked={acked} onToggle={() => setAcked(a => !a)} label={REVIEW_LABEL} terms={REVIEW_TERMS} border="border-qp-yellow/35" />
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-qp-yellow/45 bg-highlight overflow-hidden">
      <div className="flex items-start gap-3 p-4">
        <span className="w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 text-[#8A6A00]" style={{ background: 'rgba(250,174,66,0.20)' }}>
          <span className="w-[18px] h-[18px] inline-flex">{SpeakerGlyph}</span>
        </span>
        <div className="min-w-0">
          <div className={KICKER + ' text-[#8A6A00] mb-1'}>Read aloud to customer</div>
          <p className="text-[12.5px] text-text-2 leading-snug m-0">{body}</p>
        </div>
      </div>
      <AckRow acked={acked} onToggle={() => setAcked(a => !a)} label={label} terms={terms} border="border-qp-yellow/35" />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// OPTION B — Neutral Card. Quieter surface-2 card; the only color is the
// amber icon tile + sage check. Blends into dense flows; warning is
// carried by the icon, not the whole container.
// ═══════════════════════════════════════════════════════════════════
function OptionB({ body, terms, review, label = 'I read this disclosure to the customer.' }) {
  const [acked, setAcked] = useState(false);
  if (review) {
    return (
      <div className="rounded-xl border border-border-soft bg-surface-2 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 text-qp-sage" style={{ background: 'rgba(22,139,106,0.10)' }}>
            <span className="w-[18px] h-[18px] inline-flex">{Icon.shield}</span>
          </span>
          <div className={KICKER + ' text-text-3'}>Review Terms &amp; Conditions</div>
        </div>
        <AckRow acked={acked} onToggle={() => setAcked(a => !a)} label={REVIEW_LABEL} terms={REVIEW_TERMS} />
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-border-soft bg-surface-2 overflow-hidden">
      <div className="flex items-start gap-3 p-4">
        <span className="w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 text-qp-yellow" style={{ background: 'rgba(250,174,66,0.16)' }}>
          <span className="w-[18px] h-[18px] inline-flex">{Icon.warning}</span>
        </span>
        <div className="min-w-0">
          <div className={KICKER + ' text-text-3 mb-1'}>Read aloud to customer</div>
          <p className="text-[12.5px] text-text-2 leading-snug m-0">{body}</p>
        </div>
      </div>
      <AckRow acked={acked} onToggle={() => setAcked(a => !a)} label={label} terms={terms} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// OPTION C — Banded. A solid amber header band gives the strongest
// hierarchy for longer legal text; surface body reads like a document.
// ═══════════════════════════════════════════════════════════════════
function OptionC({ body, terms, review, label = 'I read this disclosure to the customer.' }) {
  const [acked, setAcked] = useState(false);
  if (review) {
    return (
      <div className="rounded-xl border border-border-soft bg-surface overflow-hidden shadow-qp-sm">
        <div className="flex items-center gap-2.5 px-4 py-2.5" style={{ background: 'rgba(250,174,66,0.20)' }}>
          <span className="w-[18px] h-[18px] inline-flex text-[#8A6A00] flex-shrink-0">{Icon.shield}</span>
          <span className={KICKER + ' text-[#8A6A00]'}>Review Terms &amp; Conditions</span>
        </div>
        <AckRow acked={acked} onToggle={() => setAcked(a => !a)} label={REVIEW_LABEL} terms={REVIEW_TERMS} />
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-border-soft bg-surface overflow-hidden shadow-qp-sm">
      <div className="flex items-center gap-2.5 px-4 py-2.5" style={{ background: 'rgba(250,174,66,0.20)' }}>
        <span className="w-[18px] h-[18px] inline-flex text-[#8A6A00] flex-shrink-0">{SpeakerGlyph}</span>
        <span className={KICKER + ' text-[#8A6A00]'}>Read aloud to customer</span>
      </div>
      <p className="text-[12.5px] text-text-2 leading-snug m-0 px-4 py-3.5">{body}</p>
      <AckRow acked={acked} onToggle={() => setAcked(a => !a)} label={label} terms={terms} />
    </div>
  );
}

// ── State-stack wrapper: shows each option's states inside one artboard ──
function StateBlock({ caption, children }) {
  return (
    <div>
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-text-3 mb-2">{caption}</div>
      {children}
    </div>
  );
}

function OptionFrame({ Comp }) {
  return (
    <div className="w-[480px] bg-bg p-5 flex flex-col gap-5">
      <StateBlock caption="Plan step · awaiting acknowledgement">
        <Comp body={COPY.data} />
      </StateBlock>
      <StateBlock caption="Quick Pay · with Terms link">
        <Comp body={COPY.refund} terms label="I read this disclosure to the customer." />
      </StateBlock>
      <StateBlock caption="Review step · Terms & Conditions acceptance">
        <Comp review />
      </StateBlock>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  COMPACT FAMILY — minimal real-estate, built strictly on the DS
//  Alert + Checkbox primitives: rounded-xl, bg-qp-yellow/10 +
//  border-qp-yellow/30 (warning intent), circular filled badge, and a
//  qp-red checkbox. ~1–2 lines tall.
// ════════════════════════════════════════════════════════════════════
// DS checkbox look (Selection section): w-4 h-4, rounded, qp-red when on.
const cbBox = (acked) =>
  'w-4 h-4 rounded grid place-items-center flex-shrink-0 border-2 transition-all mt-[1px] ' +
  (acked ? 'bg-qp-red border-qp-red text-white' : 'border-border-strong bg-surface text-transparent');

// DS circular alert badge.
function AlertBadge({ tone }) {
  const map = { warn: 'bg-qp-yellow', info: 'bg-qp-moss', ok: 'bg-qp-sage' };
  const icon = tone === 'info' ? Icon.shield : tone === 'ok' ? Icon.check : Icon.warning;
  return (
    <span className={'w-7 h-7 rounded-full grid place-items-center flex-shrink-0 text-white ' + map[tone]}>
      <span className="w-4 h-4 inline-flex">{icon}</span>
    </span>
  );
}

const TermsLink = ({ review }) => (
  <span className="font-semibold text-qp-red whitespace-nowrap ml-1">{review ? 'Terms and Conditions ›' : 'Terms ›'}</span>
);

// COMPACT 1 — Checkbox-led alert. No badge; the qp-red checkbox is the
// only adornment. Warning tint for read-aloud, neutral for review.
function Compact1({ body, terms, review }) {
  const [acked, setAcked] = useState(false);
  return (
    <button onClick={() => setAcked(a => !a)}
      className={'w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition-colors ' +
        (review ? 'bg-surface border-border-soft hover:border-border-strong' : 'bg-qp-yellow/10 border-qp-yellow/30')}>
      <span className={cbBox(acked)}><span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span></span>
      <span className="flex-1 min-w-0 text-[12px] leading-snug text-text-2">
        <span className="font-semibold text-text-1">{review ? 'Review Terms & Conditions — ' : 'Read aloud — '}</span>
        {review ? REVIEW_LABEL : body}
        {(terms || review) && <TermsLink review={review} />}
      </span>
    </button>
  );
}

// COMPACT 2 — DS alert banner + trailing checkbox. Circular badge leads,
// title + body stack, qp-red checkbox sits in the action slot.
function Compact2({ body, terms, review }) {
  const [acked, setAcked] = useState(false);
  return (
    <button onClick={() => setAcked(a => !a)}
      className={'w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition-colors ' +
        (review ? 'bg-surface border-border-soft hover:border-border-strong' : 'bg-qp-yellow/10 border-qp-yellow/30')}>
      <AlertBadge tone={review ? 'info' : 'warn'} />
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-semibold text-text-1 leading-tight">{review ? 'Review Terms & Conditions' : 'Read aloud to customer'}</div>
        <div className="text-[12px] text-text-2 leading-snug mt-0.5">
          {review ? REVIEW_LABEL : body}
          {(terms || review) && <TermsLink review={review} />}
        </div>
      </div>
      <span className={cbBox(acked)}><span className="w-2.5 h-2.5 inline-flex">{Icon.check}</span></span>
    </button>
  );
}

// COMPACT 3 — DS alert banner + text action. The whole banner flips to a
// sage success tint when the cashier taps "Mark read" (sage = success).
function Compact3({ body, terms, review }) {
  const [acked, setAcked] = useState(false);
  const tone = acked ? 'ok' : review ? 'info' : 'warn';
  return (
    <div className={'w-full rounded-xl border px-4 py-3 flex items-center gap-3 transition-colors ' +
      (acked ? 'bg-qp-sage/10 border-qp-sage/30' : review ? 'bg-surface border-border-soft' : 'bg-qp-yellow/10 border-qp-yellow/30')}>
      <AlertBadge tone={tone} />
      <span className="flex-1 min-w-0 text-[12px] leading-snug text-text-2">
        <span className="font-semibold text-text-1">{review ? 'Review Terms & Conditions — ' : 'Read aloud — '}</span>
        {review ? REVIEW_LABEL : body}
        {(terms || review) && <TermsLink review={review} />}
      </span>
      <button onClick={() => setAcked(a => !a)}
        className={'flex-shrink-0 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors ' +
          (acked ? 'text-qp-sage' : 'text-text-2 hover:text-text-1')}>
        {acked ? 'Read ✓' : 'Mark read'}
      </button>
    </div>
  );
}

function CompactFrame({ Comp }) {
  return (
    <div className="w-[440px] bg-bg p-5 flex flex-col gap-5">
      <StateBlock caption="Plan step · awaiting acknowledgement">
        <Comp body={COPY.data} />
      </StateBlock>
      <StateBlock caption="Quick Pay · with Terms link">
        <Comp body={COPY.refund} terms />
      </StateBlock>
      <StateBlock caption="Review step · Terms & Conditions acceptance">
        <Comp review />
      </StateBlock>
    </div>
  );
}

function App() {
  return (
    <DesignCanvas>
      <DCSection
        id="disc"
        title="Disclaimer — one pattern, every surface"
        subtitle="Today the read-aloud disclosure looks different in the Plan step, the Review step, and Quick Pay. Three unified directions below — each handles the read-aloud acknowledgement (tap the bar to toggle), the optional Terms link Quick Pay needs, and the Review-step Terms &amp; Conditions acceptance. All built from QPAY tokens.">
        <DCArtboard id="a" label="A · Amber Notice — warning-forward" width={520} height={620}><OptionFrame Comp={OptionA} /></DCArtboard>
        <DCArtboard id="b" label="B · Neutral Card — quiet, dense-flow friendly" width={520} height={620}><OptionFrame Comp={OptionB} /></DCArtboard>
        <DCArtboard id="c" label="C · Banded — strongest hierarchy" width={520} height={620}><OptionFrame Comp={OptionC} /></DCArtboard>
      </DCSection>

      <DCSection
        id="compact"
        title="Disclaimer — compact directions"
        subtitle="Same three surfaces, minimal real-estate. The whole card is the tap target — no icon tile, no header, no separate footer bar. A tiny inline kicker carries the read-aloud signal; the checkbox (or right-side pill) is the acknowledgement. Each is ~2 lines tall vs. the ~5 of the full cards.">
        <DCArtboard id="k1" label="1 · Amber inline — checkbox-led" width={480} height={360}><CompactFrame Comp={Compact1} /></DCArtboard>
        <DCArtboard id="k2" label="2 · Neutral inline — quietest" width={480} height={360}><CompactFrame Comp={Compact2} /></DCArtboard>
        <DCArtboard id="k3" label="3 · Body + right toggle" width={480} height={360}><CompactFrame Comp={Compact3} /></DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
