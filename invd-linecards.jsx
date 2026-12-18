// Invoice Detail — line cards (Items purchased). One card per invoice item; multi-line items nest their lines;
// items sharing a carrier order are wrapped in an order group (removal acts on the whole group).
const { VBadge: LcBadge, VMessage: LcMessage } = window.QpayDesignSystem_d083ea;
// Pseudo QR for the mock (a real QR image comes from the carrier).
function MockQr({ size = 80 }) {
  const cells = React.useMemo(() => Array.from({ length: 21 * 21 }, (_, i) => { const x = i % 21, y = (i / 21) | 0; const f = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); if (f) { const a = x > 13 ? x - 14 : x, b = y > 13 ? y - 14 : y; return a === 0 || a === 6 || b === 0 || b === 6 || (a > 1 && a < 5 && b > 1 && b < 5); } return ((x * 7 + y * 13 + x * y) % 5) < 2; }), []);
  return (
    <div role="img" aria-label="eSIM activation QR code" className={(size < 60 ? 'p-1' : 'p-1.5') + ' bg-white rounded-md border border-border-soft grid flex-shrink-0'} style={{ width: size, height: size, gridTemplateColumns: 'repeat(21,1fr)' }}>
      {cells.map((on, i) => <span key={i} style={{ background: on ? '#181812' : 'transparent' }}></span>)}
    </div>
  );
}

// Meta row: parts separated by a thin vertical rule with even spacing.
function InvdMeta({ parts }) {
  const xs = parts.filter(Boolean);
  return (
    <div className="mt-1 flex items-center gap-y-0.5 flex-wrap text-[12px] leading-[18px] text-text-3">
      {xs.map((x, i) => <React.Fragment key={i}>{i > 0 && <span aria-hidden="true" className="w-px h-3 bg-border-strong mx-2 flex-shrink-0"></span>}<span className="whitespace-nowrap min-w-0 max-w-full truncate">{x}</span></React.Fragment>)}
    </div>
  );
}

const LC_MSG_SEV = { wait: 'warn', err: 'error', idle: 'info' };

const LC_KIND_ICON = { activation: 'pi-wifi', device: 'pi-mobile', accessory: 'pi-box', service_plan: 'pi-file', merchandise: 'pi-tag' };
const LC_MONO = /ESN|SIM$|ICCID|IMEI|ID$|number$|code$|Serial/i;
const LC_TONE = {
  ok: { box: 'bg-[rgba(22,139,106,0.07)] border-[rgba(22,139,106,0.25)]', ic: 'text-qp-sage' },
  wait: { box: 'bg-highlight border-[rgba(250,174,66,0.35)]', ic: 'text-[#8A6A00]' },
};

// One status row per carrier line — the thing staff scan for first.
function lcLineStatus(item, line, paid) {
  if (item.kind !== 'activation') return null;
  const receipt = line.groups.find(g => g.title === 'Activation receipt');
  const phone = receipt && (receipt.rows.find(r => r[0] === 'Phone') || [])[1];
  const conf = receipt && (receipt.rows.find(r => r[0] === 'Confirmation ID') || [])[1];
  const p = line.port;
  if (p && p.errors.length) return { tone: 'err', icon: 'pi-times-circle', title: 'Port-in failed', body: p.errors[0].message, action: 'correct' };
  if (p && p.status === 'Pending') return { tone: 'wait', icon: 'pi-clock', title: 'Port-in pending', body: 'Moving the number from the previous carrier. This can take up to 24 hours.', action: 'refresh' };
  if (!paid) return { tone: 'idle', icon: 'pi-hourglass', title: 'Activates after payment', body: 'The carrier activates this line once the invoice is paid.' };
  if (!phone) return { tone: 'wait', icon: 'pi-clock', title: 'Waiting for the carrier to assign a number', body: null, action: 'refresh' };
  return { tone: 'ok', icon: 'pi-check-circle', title: (p ? 'Ported to ' : 'Active on ') + phone, body: conf ? 'Confirmation ' + conf : null };
}

function LcStatus({ s, onAction }) {
  const [busy, setBusy] = React.useState(false);
  const action = s.action === 'correct' ? <DsBtn label="Correct port details" severity="danger" size="small" onClick={onAction} />
    : s.action === 'refresh' ? <PgIconBtn icon="pi pi-refresh" label="Check status" spin={busy} disabled={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 900); }} /> : null;
  // Port-in pending / failed and Activates after payment → DS VMessage; Active / Waiting-for-number → tinted row.
  if (/^Port-in/.test(s.title) || s.tone === 'idle') return (
    <LcMessage severity={LC_MSG_SEV[s.tone]} subtitle={s.body || undefined} action={action}
      icon={s.tone === 'err' || s.tone === 'idle' ? undefined : <i className={'pi ' + s.icon} aria-hidden="true"></i>}>{s.title}</LcMessage>
  );
  const t = LC_TONE[s.tone];
  return (
    <div className={'flex items-start gap-2.5 rounded-lg border px-3 py-2.5 ' + t.box}>
      <i className={'pi ' + s.icon + ' text-[14px] mt-[2px] ' + t.ic} aria-hidden="true"></i>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold text-text-1 tabular-nums">{s.title}</div>
        {s.body && <div className="text-[12px] text-text-2 mt-0.5 leading-relaxed">{s.body}</div>}
      </div>
      {action}
    </div>
  );
}

// Detail groups — each section (Device, Rate plan, Activation, Port in, Order) is a card with a tinted header band;
// up to 3 per row (1 on mobile, 2 on tablet). Phone/confirmation live in the status row.
const LC_GROUP_ICON = { 'Device': 'pi-mobile', 'Rate plan': 'pi-file', 'Activation': 'pi-bolt', 'Port in': 'pi-arrow-right-arrow-left', 'Order': 'pi-shopping-bag' };

function LcDetails({ groups, hideReceiptHeadline }) {
  const gs = groups.map(g => g.title === 'Activation receipt' && hideReceiptHeadline ? { ...g, rows: g.rows.filter(r => !['Phone', 'Confirmation ID'].includes(r[0])) } : g)
    .filter(g => g.rows.length).map(g => ({ ...g, title: g.title === 'Activation receipt' ? 'Activation' : g.title }));
  if (!gs.length) return null;
  return (
    <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      {gs.map(g => (
        <div key={g.title} className="min-w-0 rounded-lg border border-border-soft bg-surface overflow-hidden flex flex-col">
          <div className="px-3 py-2 bg-surface-2 border-b border-border-soft flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-text-3">
            <i className={'pi ' + (LC_GROUP_ICON[g.title] || 'pi-list') + ' text-[11px]'} aria-hidden="true"></i>{g.title}
          </div>
          <dl className="m-0 px-3 py-2.5 flex flex-col gap-1.5 min-w-0">
            {g.rows.map(([l, val]) => (
              <div key={l} className="flex items-baseline gap-1.5 text-[12.5px] min-w-0">
                <dt className="text-text-3 whitespace-nowrap">{l}</dt>
                <dd className={'m-0 min-w-0 text-text-1 font-medium break-all ' + (LC_MONO.test(l) ? 'font-mono text-[12px]' : '')}>{val}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

// eSIM QR — slim row: 48px thumbnail (click to enlarge in a dialog), one-line hint, icon actions on the right.
const LC_ESIM_HINT = 'Scan on the device to install the profile. Keep it on Wi-Fi until activation completes.';

function LcQrDialog({ open, onClose, email, onEmail }) {
  const { VDialog } = window.QpayDesignSystem_d083ea;
  if (!open) return null;
  return (
    <VDialog visible modal header="eSIM QR code" onClose={onClose}
      footer={<>{email && <DsBtn label="Email QR" severity="secondary" size="small" icon={<i className="pi pi-envelope"></i>} onClick={onEmail} />}<div className="flex-1"></div><DsBtn label="Done" size="small" onClick={onClose} /></>}>
      <div className="flex flex-col items-center gap-3 text-center">
        <MockQr size={200} />
        <p className="text-[12.5px] text-text-2 m-0 max-w-[300px] leading-relaxed">{LC_ESIM_HINT}</p>
      </div>
    </VDialog>
  );
}

function LcEsim({ email }) {
  const [open, setOpen] = React.useState(false);
  const [mailOpen, setMailOpen] = React.useState(false);
  const [sentTo, setSentTo] = React.useState(null);
  const Mail = window.EsimEmailDrawer;
  const openMail = () => { setOpen(false); setMailOpen(true); };
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border-soft bg-surface px-2.5 py-2">
      <button type="button" onClick={() => setOpen(true)} aria-label="Enlarge eSIM QR code" className="rounded-md focus-visible:ring-2 focus-visible:ring-qp-red hover:opacity-80 transition-opacity"><MockQr size={48} /></button>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold text-text-1">eSIM QR code</div>
        {sentTo
          ? <div className="text-[12px] text-qp-sage font-medium truncate flex items-center gap-1" role="status"><i className="pi pi-check-circle text-[11px]" aria-hidden="true"></i><span className="truncate">Sent to {sentTo}</span></div>
          : <div className="text-[12px] text-text-3 truncate" title={LC_ESIM_HINT}>{LC_ESIM_HINT}</div>}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <PgIconBtn icon="pi pi-qrcode" label="Show QR code" onClick={() => setOpen(true)} />
        {email && <PgIconBtn icon="pi pi-envelope" label={sentTo ? 'Resend QR code by email' : 'Email QR code'} onClick={openMail} />}
      </div>
      <LcQrDialog open={open} onClose={() => setOpen(false)} email={email} onEmail={openMail} />
      {mailOpen && Mail && <Mail defaultEmail={sentTo || ''} onCancel={() => setMailOpen(false)} onSent={(em) => { setMailOpen(false); setSentTo(em); }} />}
    </div>
  );
}

function LcLineBody({ item, line, paid, onCorrect }) {
  const st = lcLineStatus(item, line, paid);
  return (
    <div className="flex flex-col gap-3">
      {st && <LcStatus s={st} onAction={onCorrect} />}
      <LcDetails groups={line.groups} hideReceiptHeadline={!!st && st.tone === 'ok'} />
      {line.qr && <LcEsim email={line.esimEmail} />}
    </div>
  );
}

function LineCard({ item, isDraft, smartPayOn, financed, paid, reloading, inGroup, linkedName, onRemove, onPortCorrect }) {
  const multi = item.lines.length > 1;
  const breakdown = [`${item.quantity} × ${invdFmt(item.unitPrice)}`, item.discount ? `− ${invdFmt(item.discount)} discount` : null, item.tax ? `+ ${invdFmt(item.tax)} tax` : null].filter(Boolean).join(' ');
  const hasBody = item.lines.some(l => l.groups.length || l.port || l.qr) || item.kind === 'activation';
  const badges = [...new Set(item.lines.flatMap(l => l.badges))];
  return (
    <article className="bg-surface overflow-hidden rounded-xl border border-border-soft">
      <div className="px-4 py-3.5 flex items-start gap-3">
        <span className="w-10 h-10 flex-shrink-0 rounded-lg grid place-items-center bg-surface-2 border border-border-soft text-text-2" aria-hidden="true"><i className={'pi ' + LC_KIND_ICON[item.kind] + ' text-[15px]'}></i></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[14px] font-semibold text-text-1 m-0">{item.skuDesc}</h3>
            {badges.map(b => <LcBadge key={b} severity={INVD_BADGE[b].sev}>{INVD_BADGE[b].label}</LcBadge>)}
            {smartPayOn && financed && <LcBadge severity="info">SmartPay</LcBadge>}
          </div>
          <InvdMeta parts={[item.carrier && INVD_CARRIER_LABEL[item.carrier], INVD_CATEGORY[item.kind], <span className="font-mono">{item.skuCode}</span>, multi && <span className="text-text-2 font-semibold">{item.lines.length} lines</span>,
            linkedName && <span className="inline-flex items-center gap-1.5 text-text-2" title={'Paired with ' + linkedName}><i className="pi pi-link text-[11px] text-text-3" aria-hidden="true"></i>Paired with {linkedName}</span>]} />
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-[15px] font-bold tabular-nums text-text-1">{invdFmt(invdLineTotal(item))}</div>
          <div className="text-[11.5px] text-text-3 tabular-nums mt-0.5">{breakdown}</div>
        </div>
        {isDraft && !inGroup && <PgIconBtn icon="pi pi-trash" danger label={'Remove ' + item.skuDesc} disabled={reloading} onClick={() => onRemove(item)} />}
      </div>
      {hasBody && (
        <div className="border-t border-border-soft px-4 py-3.5 flex flex-col gap-4">
          {multi ? item.lines.map((l, i) => (
            <section key={i} className={'flex flex-col gap-2.5 ' + (i ? 'border-t border-border-strong pt-4' : '')}>
              <PgLabel>Line {i + 1} of {item.lines.length}</PgLabel>
              <LcLineBody item={item} line={l} paid={paid} onCorrect={() => onPortCorrect(l)} />
            </section>
          )) : <LcLineBody item={item} line={item.lines[0]} paid={paid} onCorrect={() => onPortCorrect(item.lines[0])} />}
        </div>
      )}
    </article>
  );
}

// Groups items by orderId; everything else renders standalone.
function LineList({ items, isDraft, paid, smartPayOn, financedKeys = [], reloading, onRemove, onPortCorrect }) {
  const byId = Object.fromEntries(items.map(i => [i.invoiceItemID, i]));
  const blocks = []; const seen = new Set();
  items.forEach(it => {
    if (it.orderId) { if (seen.has(it.orderId)) return; seen.add(it.orderId); blocks.push({ order: it.orderId, items: items.filter(x => x.orderId === it.orderId) }); }
    else blocks.push({ item: it });
  });
  const card = (it, inGroup) => <LineCard key={it.invoiceItemID} item={it} inGroup={inGroup} isDraft={isDraft} paid={paid} smartPayOn={smartPayOn} reloading={reloading} onRemove={onRemove} onPortCorrect={onPortCorrect}
    financed={financedKeys.includes(String(it.invoiceItemID))} linkedName={it.linkedTo && byId[it.linkedTo] ? byId[it.linkedTo].skuDesc : null} />;
  return (
    <div className="flex flex-col gap-3">
      {blocks.map(b => b.item ? card(b.item, false) : (
        <section key={b.order} aria-label={'Carrier order ' + b.order} className="rounded-xl border border-border-soft bg-surface overflow-hidden">
          <div className="px-4 py-3.5 flex items-start gap-3">
            <span className="w-10 h-10 flex-shrink-0 rounded-lg grid place-items-center bg-surface-2 border border-border-soft text-text-2" aria-hidden="true"><i className="pi pi-objects-column text-[15px]"></i></span>
            <div className="min-w-0 flex-1">
              <h3 className="text-[14px] font-semibold text-text-1 m-0">{(b.items[0].carrier ? INVD_CARRIER_LABEL[b.items[0].carrier] + ' ' : '') + 'carrier order'}</h3>
              <InvdMeta parts={[<span className="font-mono">{b.order}</span>, b.items.length + ' items', isDraft && 'Removed together']} />
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-[15px] font-bold tabular-nums text-text-1">{invdFmt(b.items.reduce((s, it) => s + invdLineTotal(it), 0))}</div>
              <div className="text-[11.5px] text-text-3 mt-0.5">Order total</div>
            </div>
            {isDraft && <PgIconBtn icon="pi pi-trash" danger label={'Remove order ' + b.order} disabled={reloading} onClick={() => onRemove(b.items[0])} />}
          </div>
          <div className="border-t border-border-soft bg-surface-2 p-3 flex flex-col gap-3">{b.items.map(it => card(it, true))}</div>
        </section>
      ))}
    </div>
  );
}

Object.assign(window, { LineList, MockQr, InvdMeta });
