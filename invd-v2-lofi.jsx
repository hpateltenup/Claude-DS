// Invoice Detail V2 — lo-fi wireframes (grayscale, no design tokens yet).
// Three directions for "the left block reads as an invoice". Same mock invoice, same spec copy only.
// Responsive by container width (each artboard is its own container), so POS and phone frames are real.

const LF = {
  id: '1042', name: 'Maria Gonzalez', status: 'Pending', store: 'QPAY Main St', branch: '0451', date: 'Nov 18, 2026 · 2:14 PM',
  updated: 'QPAY Main St · Last updated by J. Rivera on Nov 18, 2026', notes: 'Customer will return Friday to pick up the case.',
  saleType: 'Simple Mobile · SmartPay', count: 3, units: 4,
  items: [
    { desc: 'Simple Mobile $40 Unlimited', meta: ['Carrier service', 'Simple Mobile'], sku: 'SM40UNL', badges: ['Port in'], total: '$43.30', calc: '1 × $40.00 + $3.30 tax',
      groups: [['Device', [['ESN', '356789104523871'], ['SIM', '8901260882310456789'], ['ZIP', '30303']]],
        ['Rate plan', [['Plan name', 'Unlimited $40'], ['Plan code', 'SM40UNL'], ['Plan amount', '$40.00']]],
        ['Port in', [['Account number', '88213945'], ['Status', 'Pending']]]] },
    { desc: 'Samsung Galaxy A15 5G', meta: ['Device'], sku: 'SM-A156U', badges: ['SmartPay'], total: '$216.49', calc: '1 × $199.99 + $16.50 tax',
      groups: [['Device', [['Serial / IMEI', '356789104523871']]]] },
    { desc: 'USB-C Fast Charger 25W', meta: ['Accessory'], sku: 'ACC-CHG25', badges: [], total: '$48.69', calc: '2 × $24.99 − $5.00 + $3.71 tax',
      groups: [['Device', [['Qty', '2']]]] },
  ],
  totals: [['Tax & fees', '$23.51'], ['Order total', '$308.48', 'strong'], ['SmartPay lease', '−$216.49', 'credit'], ['Plan paid through SmartPay', '−$43.30', 'credit']],
  due: '$48.69', block: 'Waiting for the customer to sign the SmartPay agreement.',
};

const LF_CSS = `
.lf { container-type: inline-size; font-family: Geist, system-ui, sans-serif; color: #222; background: #EDEDEB; min-height: 100%; letter-spacing: -0.005em; }
.lf * { box-sizing: border-box; }
.lf-pad { padding: 20px 24px 28px; }
.lf-mono { font-family: 'Geist Mono', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.lf-num { font-variant-numeric: tabular-nums; }
.lf-muted { color: #6B6B66; } .lf-faint { color: #9A9A94; }
.lf-cap { font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: #8A8A84; }
.lf-btn { height: 44px; padding: 0 16px; border: 1px solid #BDBDB7; background: #fff; border-radius: 10px; font: 600 13px Geist, sans-serif; color: #333; display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.lf-btn.primary { background: #4A4A46; border-color: #4A4A46; color: #fff; }
.lf-btn.primary[disabled] { background: #C9C9C4; border-color: #C9C9C4; color: #777; }
.lf-btn.block { width: 100%; justify-content: center; }
.lf-ico { width: 14px; height: 14px; border-radius: 3px; background: #B5B5AF; flex: none; display: inline-block; }
.lf-iconbtn { width: 44px; height: 44px; border: 1px solid #C9C9C4; border-radius: 10px; background: #fff; display: grid; place-items: center; flex: none; }
.lf-pill { font-size: 11px; font-weight: 600; border: 1px solid #BDBDB7; border-radius: 999px; padding: 2px 9px; color: #555; background: #F4F4F2; white-space: nowrap; }
.lf-warn { border: 1px dashed #9A9A94; background: #F2F2EF; border-radius: 10px; padding: 10px 12px; font-size: 12.5px; color: #444; display: flex; gap: 8px; }
.lf-edit { font-size: 12px; font-weight: 600; color: #666; display: inline-flex; align-items: center; gap: 6px; border: 1px solid transparent; min-height: 32px; padding: 0 6px; border-radius: 8px; }

/* page title row (same for every option) */
.lf-head { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; flex-wrap: wrap; }
.lf-head h1 { font-size: 22px; font-weight: 700; letter-spacing: -0.03em; margin: 0; flex: 1; min-width: 0; }
.lf-head .acts { display: flex; gap: 8px; }
@container (max-width: 640px) { .lf-head .acts { order: 3; width: 100%; } .lf-head .acts .lf-btn { flex: 1; justify-content: center; } }

/* page grid */
.lf-grid { display: grid; grid-template-columns: minmax(0,1fr) 340px; gap: 20px; align-items: start; }
@container (max-width: 900px) { .lf-grid { grid-template-columns: 1fr; } }

/* the invoice sheet */
.lf-sheet { background: #fff; border: 1px solid #D5D5D0; border-radius: 6px; box-shadow: 0 1px 0 #D5D5D0, 0 10px 24px -14px rgba(0,0,0,.25); }
.lf-letter { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding: 26px 30px 18px; }
.lf-logo { width: 92px; height: 26px; border-radius: 4px; background: #CFCFCA; }
.lf-stamp { border: 2px solid #6B6B66; color: #5A5A55; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; font-size: 13px; padding: 5px 12px; border-radius: 6px; transform: rotate(-4deg); white-space: nowrap; }
.lf-name { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.lf-name b { font-size: 24px; font-weight: 700; letter-spacing: -0.03em; }
.lf-meta { display: grid; grid-template-columns: repeat(3, minmax(0, max-content)); gap: 6px 36px; }
.lf-meta div > .v { font-size: 13.5px; font-weight: 600; margin-top: 3px; }
@container (max-width: 520px) { .lf-meta { grid-template-columns: 1fr 1fr; } .lf-letter { padding: 20px 18px 14px; } }
.lf-rule { height: 1px; background: #E3E3DF; margin: 0 30px; }
.lf-rule.thick { height: 2px; background: #4A4A46; }
@container (max-width: 520px) { .lf-rule { margin: 0 18px; } }
.lf-sec { padding: 18px 30px; }
@container (max-width: 520px) { .lf-sec { padding: 16px 18px; } }

/* an item line: description left, amount right — a grid, not a table */
.lf-line { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 4px 20px; padding: 16px 0; border-top: 1px solid #EDEDEA; }
.lf-line:first-child { border-top: 0; }
.lf-line .d { font-size: 14.5px; font-weight: 600; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.lf-line .amt { font-size: 15px; font-weight: 700; text-align: right; }
.lf-line .sub { font-size: 12px; color: #77776F; }
.lf-line .calc { font-size: 11.5px; color: #8A8A84; text-align: right; }
.lf-details { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 12px 24px; margin-top: 10px; padding: 12px 14px; background: #F6F6F4; border-radius: 6px; }
.lf-details .g .gt { font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: #8A8A84; margin-bottom: 6px; }
.lf-details .g .r { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; line-height: 1.7; }
.lf-details .g .r span:first-child { color: #7A7A74; }
@container (max-width: 640px) { .lf-details { grid-template-columns: 1fr; } .lf-line .calc { grid-column: 1 / -1; text-align: left; } }

/* dotted-leader ledger (option B) */
.lf-led { display: flex; align-items: baseline; gap: 8px; }
.lf-led .fill { flex: 1; border-bottom: 2px dotted #C9C9C4; transform: translateY(-4px); min-width: 24px; }
.lf-led .d { font-size: 14.5px; font-weight: 600; }
.lf-led .amt { font-size: 15px; font-weight: 700; }
.lf-kv { display: flex; flex-wrap: wrap; gap: 2px 16px; font-size: 11.5px; color: #6B6B66; margin-top: 6px; }
.lf-kv span b { font-weight: 500; color: #333; }

/* totals block */
.lf-tot { display: grid; gap: 7px; margin-left: auto; width: min(100%, 320px); font-size: 13px; }
.lf-tot .t { display: flex; justify-content: space-between; gap: 16px; }
.lf-tot .t.strong { font-weight: 700; }
.lf-tot .t.credit { color: #4D6B5E; font-weight: 600; }
.lf-due { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; }
.lf-due .l { font-size: 14px; font-weight: 700; }
.lf-due .v { font-size: 30px; font-weight: 800; letter-spacing: -0.04em; }

/* side panel */
.lf-side { background: #fff; border: 1px solid #D5D5D0; border-radius: 14px; }
.lf-side > div { padding: 16px 18px; }
.lf-side > div + div { border-top: 1px solid #EDEDEA; }
.lf-sp { border: 1px dashed #A9A9A3; border-radius: 10px; padding: 12px; display: grid; gap: 10px; }

/* tear-off stub (option C) */
.lf-joined { display: grid; grid-template-columns: minmax(0,1fr) 330px; align-items: stretch; background: #fff; border: 1px solid #D5D5D0; border-radius: 6px; box-shadow: 0 10px 24px -14px rgba(0,0,0,.25); }
.lf-joined .stub { border-left: 2px dashed #B5B5AF; background: #FAFAF8; position: relative; display: flex; flex-direction: column; }
.lf-joined .stub::before, .lf-joined .stub::after { content: ''; position: absolute; left: -11px; width: 20px; height: 20px; border-radius: 50%; background: #EDEDEB; border: 1px solid #D5D5D0; }
.lf-joined .stub::before { top: -11px; } .lf-joined .stub::after { bottom: -11px; }
.lf-joined .stub .in { position: sticky; top: 0; padding: 22px 22px; display: grid; gap: 14px; }
@container (max-width: 900px) {
  .lf-joined { grid-template-columns: 1fr; }
  .lf-joined .stub { border-left: 0; border-top: 2px dashed #B5B5AF; }
  .lf-joined .stub::before { top: -11px; left: -11px; } .lf-joined .stub::after { top: -11px; bottom: auto; left: auto; right: -11px; }
}

/* fold marker: what a 1280×800 POS shows without scrolling */
.lf-fold { position: absolute; left: 0; right: 0; height: 0; border-top: 2px dashed #D9534F; pointer-events: none; z-index: 5; }
.lf-fold span { position: absolute; right: 8px; top: -20px; font: 600 10.5px Geist, sans-serif; color: #D9534F; background: #EDEDEB; padding: 1px 6px; border-radius: 4px; }
`;

const LfIco = () => <span className="lf-ico" aria-hidden="true"></span>;
const LfEdit = () => <span className="lf-edit"><LfIco />Edit</span>;

const LfPrints = () => <><span className="lf-btn"><LfIco />Print receipt</span><span className="lf-btn"><LfIco />Print invoice</span></>;
function LfHead({ prints = true }) {
  return (
    <div className="lf-head">
      <span className="lf-iconbtn" aria-label="Back"><LfIco /></span>
      <h1>Invoice #{LF.id}</h1>
      {prints && <div className="acts"><LfPrints /></div>}
    </div>
  );
}

function LfLetterhead() {
  return (
    <>
      <div className="lf-letter">
        <div style={{ display: 'grid', gap: 14, minWidth: 0 }}>
          <div className="lf-logo" />
          <div className="lf-name"><b>{LF.name}</b><LfEdit /></div>
          <div className="lf-meta">
            <div><div className="lf-cap">Invoice</div><div className="v lf-mono">#{LF.id}</div></div>
            <div><div className="lf-cap">Date &amp; time</div><div className="v">{LF.date}</div></div>
            <div><div className="lf-cap">Branch</div><div className="v lf-mono">{LF.branch}</div></div>
          </div>
          <div className="lf-muted" style={{ fontSize: 12.5 }}>{LF.updated}</div>
        </div>
        <span className="lf-stamp">{LF.status}</span>
      </div>
    </>
  );
}

function LfLines({ compactDetails }) {
  return (
    <div>
      {LF.items.map((it, i) => (
        <div className="lf-line" key={i}>
          <div className="d">{it.desc}{it.badges.map(b => <span key={b} className="lf-pill">{b}</span>)}</div>
          <div className="amt lf-num">{it.total}</div>
          <div className="sub">{it.meta.join(' · ')} · <span className="lf-mono">{it.sku}</span></div>
          <div className="calc lf-num">{it.calc}</div>
          {compactDetails
            ? <div style={{ gridColumn: '1 / -1' }}>{it.groups.map(([t, rows]) => <div className="lf-kv" key={t}><span className="lf-cap" style={{ fontSize: 9.5 }}>{t}</span>{rows.map(([k, v]) => <span key={k}>{k} <b className="lf-mono">{v}</b></span>)}</div>)}</div>
            : <div className="lf-details">{it.groups.map(([t, rows]) => (
                <div className="g" key={t}><div className="gt">{t}</div>{rows.map(([k, v]) => <div className="r" key={k}><span>{k}</span><span className="lf-mono">{v}</span></div>)}</div>
              ))}</div>}
        </div>
      ))}
    </div>
  );
}

function LfItemsHead() {
  return <div className="lf-cap" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Items purchased ({LF.count})</span><span>{LF.units} units</span></div>;
}

function LfTotals() {
  return <div className="lf-tot">{LF.totals.map(([l, v, k]) => <div key={l} className={'t ' + (k || '')}><span>{l}</span><span className="lf-num">{v}</span></div>)}</div>;
}

function LfSmartPay() {
  return (
    <div className="lf-sp">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}><LfIco /><span style={{ flex: 1, minWidth: 0 }}><b>SmartPay lease</b> <span className="lf-muted">· pending signature</span></span><b className="lf-num">$216.49</b></div>
      <span className="lf-btn block">Manage lease</span>
    </div>
  );
}

function LfPay({ label = 'Due today' }) {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="lf-due"><span className="l">{label}</span><span className="v lf-num">{LF.due}</span></div>
      <div className="lf-warn" id="lf-block"><LfIco />{LF.block}</div>
      <button className="lf-btn primary block" disabled aria-describedby="lf-block">Take payment · {LF.due}</button>
    </div>
  );
}

function LfNotes() {
  return (
    <div className="lf-sec">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span className="lf-cap">Notes</span><LfEdit /></div>
      <p style={{ margin: '6px 0 0', fontSize: 13, color: '#555', fontStyle: 'italic' }}>{LF.notes}</p>
    </div>
  );
}

// ── A · Paper invoice: totals live on the sheet; the side card is only for paying ──
function LofiA() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead />
      <div className="lf-grid">
        <article className="lf-sheet" aria-label="Invoice">
          <LfLetterhead />
          <div className="lf-rule thick" />
          <div className="lf-sec"><LfItemsHead /><LfLines /></div>
          <div className="lf-rule" />
          <div className="lf-sec"><LfTotals /></div>
          <div className="lf-rule" />
          <LfNotes />
        </article>
        <aside className="lf-side">
          <div><div className="lf-cap">Sale type</div><div style={{ fontWeight: 600, marginTop: 4 }}>{LF.saleType}</div></div>
          <div><LfSmartPay /></div>
          <div><LfPay /></div>
        </aside>
      </div>
    </div></div>
  );
}

// ── B · Ledger: classic dotted-leader invoice lines; the summary keeps every spec row ──
function LofiB() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead />
      <div className="lf-grid">
        <article className="lf-sheet" aria-label="Invoice">
          <LfLetterhead />
          <div className="lf-rule thick" />
          <div className="lf-sec">
            <LfItemsHead />
            {LF.items.map((it, i) => (
              <div key={i} style={{ padding: '14px 0', borderTop: i ? '1px solid #EDEDEA' : 0 }}>
                <div className="lf-led"><span className="d">{it.desc}</span>{it.badges.map(b => <span key={b} className="lf-pill">{b}</span>)}<span className="fill" /><span className="amt lf-num">{it.total}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 12, color: '#77776F', marginTop: 3 }}>
                  <span>{it.meta.join(' · ')} · <span className="lf-mono">{it.sku}</span></span><span className="lf-num">{it.calc}</span>
                </div>
                {it.groups.map(([t, rows]) => <div className="lf-kv" key={t}><span className="lf-cap" style={{ fontSize: 9.5 }}>{t}</span>{rows.map(([k, v]) => <span key={k}>{k} <b className="lf-mono">{v}</b></span>)}</div>)}
              </div>
            ))}
          </div>
          <div className="lf-rule" />
          <LfNotes />
        </article>
        <aside className="lf-side">
          <div><div className="lf-cap">Sale type</div><div style={{ fontWeight: 600, marginTop: 4 }}>{LF.saleType}</div></div>
          <div><div className="lf-cap" style={{ marginBottom: 8 }}>Purchase details</div>
            <div style={{ display: 'grid', gap: 5, fontSize: 12.5 }}>{LF.items.map((it, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span className="lf-muted">{it.desc}</span><span className="lf-num">{it.total}</span></div>)}</div>
          </div>
          <div><LfSmartPay /></div>
          <div><LfTotals /></div>
          <div><LfPay /></div>
        </aside>
      </div>
    </div></div>
  );
}

// ── C · Invoice + tear-off payment stub: one piece of paper, the stub is where you pay ──
function LofiC() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead />
      <article className="lf-joined" aria-label="Invoice">
        <div style={{ minWidth: 0 }}>
          <LfLetterhead />
          <div className="lf-rule thick" />
          <div className="lf-sec"><LfItemsHead /><LfLines compactDetails /></div>
          <div className="lf-rule" />
          <LfNotes />
        </div>
        <aside className="stub">
          <div className="in">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <div><div className="lf-cap">Invoice</div><div className="lf-mono" style={{ fontWeight: 600, marginTop: 3 }}>#{LF.id}</div></div>
              <div style={{ textAlign: 'right' }}><div className="lf-cap">Sale type</div><div style={{ fontWeight: 600, marginTop: 3, fontSize: 13 }}>{LF.saleType}</div></div>
            </div>
            <LfTotals />
            <LfSmartPay />
            <div style={{ height: 1, background: '#E3E3DF' }} />
            <LfPay />
          </div>
        </aside>
      </article>
    </div></div>
  );
}

function LfFold({ at = 800 }) { return <div className="lf-fold" style={{ top: at }}><span>POS fold · 800px</span></div>; }

Object.assign(window, { LofiA, LofiB, LofiC, LfFold, LF_CSS });

// ═══ Round 2 · Option A variants — notes move into the letterhead, totals live in the right panel ═══

const LF2_CSS = `
.lf-memo { border-left: 3px solid #BDBDB7; padding: 4px 0 4px 12px; display: grid; gap: 2px; max-width: 560px; }
.lf-memo p { margin: 0; font-size: 13px; color: #555; font-style: italic; }
.lf-billto { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 24px; padding: 26px 30px 20px; align-items: start; }
.lf-metabox { border: 1px solid #DADAD5; border-radius: 6px; min-width: 250px; }
.lf-metabox > div { display: flex; justify-content: space-between; gap: 20px; padding: 8px 12px; font-size: 13px; }
.lf-metabox > div + div { border-top: 1px solid #EDEDEA; }
@container (max-width: 640px) { .lf-billto { grid-template-columns: 1fr; padding: 20px 18px 16px; } .lf-metabox { min-width: 0; } }
.lf-wide { display: grid; grid-template-columns: minmax(0,260px) minmax(0,1fr) 170px; gap: 6px 24px; padding: 16px 0; border-top: 1px solid #EDEDEA; align-items: start; }
.lf-wide:first-child { border-top: 0; }
.lf-wide .spec { display: grid; gap: 3px; font-size: 12px; }
.lf-wide .spec .r { display: flex; gap: 8px; } .lf-wide .spec .r span:first-child { color: #8A8A84; min-width: 92px; }
.lf-wide .money { text-align: right; } .lf-wide .money .amt { font-size: 15px; font-weight: 700; } .lf-wide .money .calc { font-size: 11.5px; color: #8A8A84; margin-top: 3px; white-space: nowrap; }
@container (max-width: 760px) { .lf-wide { grid-template-columns: minmax(0,1fr) auto; } .lf-wide .spec { grid-column: 1 / -1; grid-row: 2; } }
.lf-tape { background: #FAFAF8; border: 1px solid #D5D5D0; border-radius: 14px; overflow: hidden; }
.lf-tape .top { padding: 16px 18px; }
.lf-tape .rows { padding: 12px 18px; font-family: 'Geist Mono', ui-monospace, monospace; font-size: 12.5px; display: grid; gap: 6px; border-top: 2px dashed #CFCFCA; border-bottom: 2px dashed #CFCFCA; background: #fff; }
.lf-tape .rows .t { display: flex; justify-content: space-between; gap: 12px; } .lf-tape .rows .strong { font-weight: 700; } .lf-tape .rows .credit { color: #4D6B5E; }
.lf-tape .bottom { padding: 16px 18px; display: grid; gap: 12px; }
`;

function Lf2Memo() {
  return (
    <div className="lf-memo">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="lf-cap">Notes</span><LfEdit /></div>
      <p>{LF.notes}</p>
    </div>
  );
}

function Lf2Letterhead() {
  return (
    <div className="lf-letter">
      <div style={{ display: 'grid', gap: 14, minWidth: 0 }}>
        <div className="lf-logo" />
        <div className="lf-name"><b>{LF.name}</b><LfEdit /></div>
        <div className="lf-meta">
          <div><div className="lf-cap">Invoice</div><div className="v lf-mono">#{LF.id}</div></div>
          <div><div className="lf-cap">Date &amp; time</div><div className="v">{LF.date}</div></div>
          <div><div className="lf-cap">Branch</div><div className="v lf-mono">{LF.branch}</div></div>
        </div>
        <div className="lf-muted" style={{ fontSize: 12.5 }}>{LF.updated}</div>
        <Lf2Memo />
      </div>
      <span className="lf-stamp">{LF.status}</span>
    </div>
  );
}

// Right panel, card version: Sale type → SmartPay → totals → Due → reason → button (spec row order).
function Lf2Side() {
  return (
    <aside className="lf-side">
      <div><div className="lf-cap">Sale type</div><div style={{ fontWeight: 600, marginTop: 4 }}>{LF.saleType}</div></div>
      <div><LfSmartPay /></div>
      <div><div className="lf-tot" style={{ width: '100%' }}>{LF.totals.map(([l, v, k]) => <div key={l} className={'t ' + (k || '')}><span>{l}</span><span className="lf-num">{v}</span></div>)}</div></div>
      <div><LfPay /></div>
    </aside>
  );
}

// Right panel, till-receipt version: the money reads like a printed tape between two tear lines.
function Lf2Tape() {
  return (
    <aside className="lf-tape">
      <div className="top" style={{ display: 'grid', gap: 12 }}>
        <div><div className="lf-cap">Sale type</div><div style={{ fontWeight: 600, marginTop: 4 }}>{LF.saleType}</div></div>
        <LfSmartPay />
      </div>
      <div className="rows">{LF.totals.map(([l, v, k]) => <div key={l} className={'t ' + (k || '')}><span>{l}</span><span>{v}</span></div>)}</div>
      <div className="bottom"><LfPay /></div>
    </aside>
  );
}

// A1 · Letterhead memo: Option A with notes under the store line and totals moved to the right card.
function LofiA1() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead />
      <div className="lf-grid">
        <article className="lf-sheet" aria-label="Invoice">
          <Lf2Letterhead />
          <div className="lf-rule thick" />
          <div className="lf-sec"><LfItemsHead /><LfLines /></div>
        </article>
        <Lf2Side />
      </div>
    </div></div>
  );
}

// A2 · Bill-to header: name + notes on the left, a boxed Invoice / Date & time / Branch block top-right
// (where a printed invoice puts it); item details as compact lines so more fits on the POS screen.
function LofiA2() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead />
      <div className="lf-grid">
        <article className="lf-sheet" aria-label="Invoice">
          <div className="lf-billto">
            <div style={{ display: 'grid', gap: 12, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}><div className="lf-logo" /><span className="lf-stamp">{LF.status}</span></div>
              <div className="lf-name"><b>{LF.name}</b><LfEdit /></div>
              <div className="lf-muted" style={{ fontSize: 12.5 }}>{LF.updated}</div>
              <Lf2Memo />
            </div>
            <div className="lf-metabox">
              <div><span className="lf-cap">Invoice</span><b className="lf-mono">#{LF.id}</b></div>
              <div><span className="lf-cap">Date &amp; time</span><b>{LF.date}</b></div>
              <div><span className="lf-cap">Branch</span><b className="lf-mono">{LF.branch}</b></div>
            </div>
          </div>
          <div className="lf-rule thick" />
          <div className="lf-sec"><LfItemsHead /><LfLines compactDetails /></div>
        </article>
        <Lf2Side />
      </div>
    </div></div>
  );
}

// A3 · Three-zone lines + receipt tape: each line uses the full sheet width — what it is | its details | what it costs —
// and the right panel prints the totals like a till receipt.
function LofiA3() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead />
      <div className="lf-grid">
        <article className="lf-sheet" aria-label="Invoice">
          <Lf2Letterhead />
          <div className="lf-rule thick" />
          <div className="lf-sec">
            <LfItemsHead />
            {LF.items.map((it, i) => (
              <div className="lf-wide" key={i}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>{it.desc}{it.badges.map(b => <span key={b} className="lf-pill">{b}</span>)}</div>
                  <div style={{ fontSize: 12, color: '#77776F', marginTop: 3 }}>{it.meta.join(' · ')} · <span className="lf-mono">{it.sku}</span></div>
                </div>
                <div className="spec">{it.groups.map(([t, rows]) => (
                  <div key={t} style={{ display: 'grid', gap: 3 }}><div className="lf-cap" style={{ fontSize: 9.5 }}>{t}</div>{rows.map(([k, v]) => <div className="r" key={k}><span>{k}</span><span className="lf-mono">{v}</span></div>)}</div>
                ))}</div>
                <div className="money"><div className="amt lf-num">{it.total}</div><div className="calc lf-num">{it.calc}</div></div>
              </div>
            ))}
          </div>
        </article>
        <Lf2Tape />
      </div>
    </div></div>
  );
}

Object.assign(window, { LofiA1, LofiA2, LofiA3, LF2_CSS });

// ═══ Round 3 · A1 compact — tighter header, right panel fills its column (pay block pinned to the bottom) ═══

const LF3_CSS = `
.lf3-grid { display: grid; grid-template-columns: minmax(0,1fr) 340px; gap: 20px; align-items: stretch; }
@container (max-width: 900px) { .lf3-grid { grid-template-columns: 1fr; } }
.lf3-side { background: #fff; border: 1px solid #D5D5D0; border-radius: 14px; display: flex; flex-direction: column; min-height: 0; }
.lf3-side .sec { padding: 14px 18px; }
.lf3-side .sec + .sec { border-top: 1px solid #EDEDEA; }
.lf3-side .pay { margin-top: auto; padding: 16px 18px 18px; border-top: 1px solid #E3E3DF; background: #F8F8F6; border-radius: 0 0 14px 14px; position: sticky; bottom: 0; }
@container (max-width: 900px) { .lf3-side .pay { position: static; } }
.lf3-tight .lf-tot { gap: 5px; }
/* header 1: two columns — who/notes left, stamp + meta right */
.lf3-h1 { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 8px 28px; padding: 18px 24px 16px; align-items: start; }
.lf3-h1 .right { display: grid; justify-items: end; gap: 10px; }
.lf3-h1 .lf-meta { gap: 4px 24px; }
.lf3-h1 .lf-meta > div { text-align: right; }
@container (max-width: 640px) { .lf3-h1 { grid-template-columns: 1fr; padding: 16px 18px; } .lf3-h1 .right { justify-items: start; } .lf3-h1 .lf-meta > div { text-align: left; } }
/* header 2: one band */
.lf3-h2 { padding: 16px 24px 14px; display: grid; gap: 8px; }
.lf3-h2 .row1 { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lf3-h2 .row2 { display: flex; align-items: baseline; justify-content: space-between; gap: 6px 20px; flex-wrap: wrap; font-size: 12.5px; }
.lf3-h2 .inl { display: flex; gap: 4px 18px; flex-wrap: wrap; }
.lf3-h2 .inl span b { font-weight: 600; color: #333; }
.lf3-prints { display: flex; gap: 8px; }
/* narrow: the two print buttons get their own full-width row under the meta line (spec §26) */
@container (max-width: 640px) { .lf3-h2 .row1 { display: contents; } .lf3-h2 { grid-template-columns: auto auto 1fr; align-items: center; }
  .lf3-h2 .row2, .lf3-h2 .lf3-note, .lf3-h2 .lf3-prints { grid-column: 1 / -1; } .lf3-h2 .lf-stamp { grid-column: 1 / -1; justify-self: start; } .lf3-h2 .row1 > span[style] { display: none; }
  .lf3-h2 .lf3-prints { order: 5; } .lf3-h2 .lf3-prints .lf-btn { flex: 1; justify-content: center; } .lf3-h2 .row2 { order: 3; } .lf3-h2 .lf3-note { order: 6; } }
.lf3-note { display: flex; align-items: baseline; gap: 8px; font-size: 12.5px; color: #555; background: #F6F6F4; border-radius: 6px; padding: 6px 4px 6px 10px; }
.lf3-note i { flex: 1; min-width: 0; }
.lf-stamp.sm { font-size: 11px; padding: 3px 9px; border-width: 1.5px; transform: rotate(-3deg); }
.lf-logo.sm { width: 28px; height: 28px; border-radius: 8px; flex: none; }
.lf3-sheet .lf-sec { padding: 14px 24px; }
.lf3-sheet .lf-rule { margin: 0 24px; }
@container (max-width: 520px) { .lf3-sheet .lf-sec { padding: 14px 18px; } .lf3-sheet .lf-rule { margin: 0 18px; } .lf3-h2 { padding: 14px 18px; } }
`;

// pinned = the money block (totals + Due today + reason + button) sits at the bottom of a full-height panel;
// otherwise the panel is only as tall as its content and sticks to the top while the invoice scrolls.
function Lf3Side({ pinned }) {
  const totals = <div className="lf-tot" style={{ width: '100%' }}>{LF.totals.map(([l, v, k]) => <div key={l} className={'t ' + (k || '')}><span>{l}</span><span className="lf-num">{v}</span></div>)}</div>;
  const sale = <div className="sec" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}><span className="lf-cap">Sale type</span><b style={{ fontSize: 13.5 }}>{LF.saleType}</b></div>;
  if (pinned) return (
    <aside className="lf3-side lf3-tight">
      {sale}
      <div className="sec"><LfSmartPay /></div>
      <div className="pay" style={{ display: 'grid', gap: 14 }}>{totals}<div style={{ height: 1, background: '#E3E3DF' }} /><LfPay /></div>
    </aside>
  );
  return (
    <aside className="lf3-side lf3-tight" style={{ alignSelf: 'start', position: 'sticky', top: 0 }}>
      {sale}
      <div className="sec"><LfSmartPay /></div>
      <div className="sec">{totals}</div>
      <div className="pay" style={{ marginTop: 0 }}><LfPay /></div>
    </aside>
  );
}

const Lf3Note = () => <div className="lf3-note"><span className="lf-cap">Notes</span><i>{LF.notes}</i><LfEdit /></div>;

// A1·1 · Two-column letterhead: who + notes on the left, the stamp and the Invoice / Date & time / Branch grid on the right.
function LofiA1a() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead />
      <div className="lf3-grid">
        <article className="lf-sheet lf3-sheet" aria-label="Invoice">
          <div className="lf3-h1">
            <div style={{ display: 'grid', gap: 8, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="lf-logo sm" /><div className="lf-name"><b style={{ fontSize: 22 }}>{LF.name}</b><LfEdit /></div></div>
              <div className="lf-muted" style={{ fontSize: 12.5 }}>{LF.updated}</div>
              <Lf3Note />
            </div>
            <div className="right">
              <span className="lf-stamp sm">{LF.status}</span>
              <div className="lf-meta">
                <div><div className="lf-cap">Invoice</div><div className="v lf-mono">#{LF.id}</div></div>
                <div><div className="lf-cap">Date &amp; time</div><div className="v">{LF.date}</div></div>
                <div><div className="lf-cap">Branch</div><div className="v lf-mono">{LF.branch}</div></div>
              </div>
            </div>
          </div>
          <div className="lf-rule thick" />
          <div className="lf-sec"><LfItemsHead /><LfLines /></div>
        </article>
        <Lf3Side />
      </div>
    </div></div>
  );
}

// A1·2 · One band: name, stamp and Edit on one line; the meta as one inline line; notes as a single strip.
function LofiA1b() {
  return (
    <div className="lf"><div className="lf-pad">
      <LfHead prints={false} />
      <div className="lf3-grid">
        <article className="lf-sheet lf3-sheet" aria-label="Invoice">
          <div className="lf3-h2">
            <div className="row1"><div className="lf-logo sm" /><b style={{ fontSize: 22, letterSpacing: '-0.03em' }}>{LF.name}</b><LfEdit /><span className="lf-stamp sm">{LF.status}</span><span style={{ flex: 1 }} /><div className="lf3-prints"><LfPrints /></div></div>
            <div className="row2">
              <div className="inl">
                <span><span className="lf-cap">Invoice</span> <b className="lf-mono">#{LF.id}</b></span>
                <span><span className="lf-cap">Date &amp; time</span> <b>{LF.date}</b></span>
                <span><span className="lf-cap">Branch</span> <b className="lf-mono">{LF.branch}</b></span>
              </div>
              <span className="lf-muted">{LF.updated}</span>
            </div>
            <Lf3Note />
          </div>
          <div className="lf-rule thick" />
          <div className="lf-sec"><LfItemsHead /><LfLines /></div>
        </article>
        <Lf3Side pinned />
      </div>
    </div></div>
  );
}

Object.assign(window, { LofiA1a, LofiA1b, LF3_CSS });
