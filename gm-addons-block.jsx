// VAddonsBlock — trimmed local port of Qpay-DS components/Panels/VAddonsBlock/VAddonsBlock.tsx
// (the bundled _ds_bundle.js does not export it). Same .qpab markup/CSS and props/slots contract;
// GenMobile use drops the One-Time/Monthly tab, Type/Country filters and Quantity column.
const GMAB_CSS = `
.qpab{font-family:var(--app-font-sans);line-height:1.5;border:1px solid var(--p-surface-200);background:var(--p-surface-50);border-radius:var(--app-radius-lg);overflow:hidden;color:var(--app-qp-color-black)}
[data-theme="dark"] .qpab{border-color:var(--p-surface-700);background:var(--p-surface-800)}
.qpab-hd{display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;background:transparent;border:0;cursor:pointer;text-align:left;color:inherit}
.qpab-hd:focus-visible{outline:2px solid var(--p-primary-color);outline-offset:-2px}
.qpab-hd .tg{margin-left:auto;font-size:var(--app-qp-fontsize-12);font-weight:700;color:var(--p-primary-color);white-space:nowrap}
.qpab-ct{border-top:1px solid var(--p-surface-200);padding:12px 16px 16px}
[data-theme="dark"] .qpab-ct{border-top-color:var(--p-surface-700)}
.qpab-tw{border:1px solid var(--p-surface-200);border-radius:var(--app-radius-md);overflow:hidden}
[data-theme="dark"] .qpab-tw{border-color:var(--p-surface-700)}
.qpab table{width:100%;border-collapse:separate;border-spacing:0}
.qpab th{padding:12px 16px;text-align:start;font-size:var(--app-qp-fontsize-10);font-weight:700;text-transform:uppercase;letter-spacing:var(--app-tracking-qp-tight-5);white-space:nowrap;background:var(--p-surface-50);color:var(--p-surface-400);border-bottom:1px solid var(--p-surface-200)}
[data-theme="dark"] .qpab th{background:var(--p-surface-800);color:var(--app-qp-color-darkgray);border-bottom-color:var(--p-surface-700)}
.qpab th.is-sortable{cursor:pointer;user-select:none}
.qpab th.is-sortable:focus-visible{outline:1px solid var(--p-primary-color);outline-offset:-1px}
.qpab th .hc{display:flex;align-items:center;gap:8px}
.qpab th .si{font-size:14px;color:var(--p-surface-500)}
.qpab td{padding:12px 16px;text-align:start;vertical-align:top;border-bottom:1px solid var(--p-surface-200);background:var(--p-surface-0);color:var(--p-surface-700)}
[data-theme="dark"] .qpab td{border-bottom-color:var(--p-surface-700);background:var(--p-surface-900);color:var(--p-surface-0)}
.qpab tbody tr:last-child td{border-bottom:0}
.qpab .c-sel{width:48px}.qpab .c-rate{width:112px}
.qpab-name{display:block;font-size:var(--app-qp-fontsize-13);font-weight:600;color:var(--app-qp-color-black);cursor:pointer}
.qpab-desc{margin:2px 0 0;font-size:var(--app-qp-fontsize-11);line-height:1.375;color:var(--p-surface-500)}
[data-theme="dark"] .qpab-desc{color:var(--app-qp-color-gray)}
.qpab-link{margin-top:4px;padding:0;border:0;background:transparent;cursor:pointer;font-size:var(--app-qp-fontsize-11);font-weight:700;color:var(--p-primary-color)}
.qpab-link:focus-visible{outline:2px solid var(--p-primary-color);outline-offset:2px}
.qpab-rate{font-family:var(--app-font-mono);font-size:var(--app-qp-fontsize-12);font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--app-qp-color-black)}
.qpab-pg{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;padding:8px 16px;background:var(--p-surface-0)}
[data-theme="dark"] .qpab-pg{background:var(--p-surface-900)}
.qpab-pg button{display:grid;place-items:center;height:32px;width:32px;cursor:pointer;border-radius:var(--app-radius-md);border:0;background:transparent;color:var(--p-surface-500);font-size:var(--app-qp-fontsize-12);font-weight:600}
.qpab-pg button.nav{border:1px solid var(--p-surface-200)}
[data-theme="dark"] .qpab-pg button{color:var(--p-surface-400)}
[data-theme="dark"] .qpab-pg button.nav{border-color:var(--p-surface-700)}
.qpab-pg button:hover:enabled{background:var(--p-surface-50);color:var(--p-surface-800)}
[data-theme="dark"] .qpab-pg button:hover:enabled{background:var(--p-surface-800);color:var(--p-surface-0)}
.qpab-pg button:disabled{pointer-events:none;opacity:.4}
.qpab-pg button.is-cur{background:var(--p-surface-900);color:var(--p-surface-0)}
[data-theme="dark"] .qpab-pg button.is-cur{background:var(--p-surface-100);color:var(--p-surface-900)}
.qpab-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
`;

function GMAddonsBlock({ items, modelValue = [], rows = 5, header, hideText = 'Hide add-ons', showText = 'Show add-ons', addonColumnText = 'Add-on', rateColumnText = 'Rate', detailsText = 'View details', onChange, onDetails, rate }) {
  const DS = window.QpayDesignSystem_d083ea || {};
  const VCheckbox = DS.VCheckbox;
  const uid = React.useId();
  const [open, setOpen] = React.useState(true);
  const [page, setPage] = React.useState(0);
  const [sort, setSort] = React.useState({ field: null, order: 1 });
  const sorted = React.useMemo(() => {
    if (!sort.field) return items;
    return [...items].sort((a, b) => (sort.field === 'name' ? a.name.localeCompare(b.name) : a.rate - b.rate) * sort.order);
  }, [items, sort]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / rows));
  const cur = Math.min(page, pageCount - 1);
  const paginator = items.length > rows;
  const slice = paginator ? sorted.slice(cur * rows, cur * rows + rows) : sorted;
  const sel = new Set(modelValue.map(s => s.id));
  const toggle = (item, v) => { if (v === sel.has(item.id)) return; onChange && onChange({ item, type: v ? 'added' : 'removed' }); };
  const toggleSort = f => setSort(s => s.field === f ? { field: f, order: s.order === 1 ? -1 : 1 } : { field: f, order: 1 });
  const sortIcon = f => sort.field !== f ? 'pi-sort-alt' : sort.order === 1 ? 'pi-sort-amount-up-alt' : 'pi-sort-amount-down';
  const th = (f, label) => (
    <th className="is-sortable" tabIndex={0} aria-sort={sort.field === f ? (sort.order === 1 ? 'ascending' : 'descending') : 'none'} onClick={() => toggleSort(f)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggleSort(f))}>
      <span className="hc"><span>{label}</span><i className={'pi ' + sortIcon(f) + ' si'} aria-hidden="true"></i></span>
    </th>
  );
  return (
    <div role="group" aria-labelledby={uid + '-h'} className="qpab">
      <style>{GMAB_CSS}</style>
      <button type="button" id={uid + '-h'} className="qpab-hd" aria-expanded={open} aria-controls={uid + '-c'} onClick={() => setOpen(o => !o)}>
        {header}<span className="tg">{open ? hideText : showText}</span>
      </button>
      {open && (
        <div id={uid + '-c'} className="qpab-ct">
          <div className="qpab-tw">
            <table>
              <thead><tr><th className="c-sel"><span className="qpab-sr">Select</span></th>{th('name', addonColumnText)}{th('rate', rateColumnText)}</tr></thead>
              <tbody>
                {slice.map(item => (
                  <tr key={item.id}>
                    <td className="c-sel">
                      {VCheckbox
                        ? <VCheckbox binary checked={sel.has(item.id)} inputId={uid + item.id} ariaLabel={item.name} onChange={v => toggle(item, v)} />
                        : <input type="checkbox" id={uid + item.id} checked={sel.has(item.id)} onChange={e => toggle(item, e.target.checked)} />}
                    </td>
                    <td>
                      <label htmlFor={uid + item.id} id={uid + item.id + '-l'} className="qpab-name" onClick={e => { e.preventDefault(); toggle(item, !sel.has(item.id)); }}>{item.name}</label>
                      {item.description && <p className="qpab-desc">{item.description}</p>}
                      <button type="button" className="qpab-link" aria-describedby={uid + item.id + '-l'} onClick={e => onDetails && onDetails(item, e)}>{detailsText}</button>
                    </td>
                    <td className="c-rate">{rate ? rate(item) : <span className="qpab-rate">${item.rate.toFixed(2)}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {paginator && (
              <div className="qpab-pg">
                <button type="button" className="nav" aria-label="First page" disabled={cur === 0} onClick={() => setPage(0)}><i className="pi pi-angle-double-left" aria-hidden="true"></i></button>
                <button type="button" className="nav" aria-label="Previous page" disabled={cur === 0} onClick={() => setPage(cur - 1)}><i className="pi pi-angle-left" aria-hidden="true"></i></button>
                {Array.from({ length: pageCount }, (_, i) => <button key={i} type="button" className={i === cur ? 'is-cur' : ''} aria-current={i === cur ? 'page' : undefined} onClick={() => setPage(i)}>{i + 1}</button>)}
                <button type="button" className="nav" aria-label="Next page" disabled={cur >= pageCount - 1} onClick={() => setPage(cur + 1)}><i className="pi pi-angle-right" aria-hidden="true"></i></button>
                <button type="button" className="nav" aria-label="Last page" disabled={cur >= pageCount - 1} onClick={() => setPage(pageCount - 1)}><i className="pi pi-angle-double-right" aria-hidden="true"></i></button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
Object.assign(window, { GMAddonsBlock });
