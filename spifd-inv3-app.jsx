// SPIFD Inventory — layout: tabs, shared state, intake submission

function SpifdInventory({ theme, setTheme, onAddToCart }) {
  const toast = useToast();
  const [tab, setTab] = React.useState('list'); // list | import | skus
  const [units, setUnits] = React.useState(SPIFD_INVENTORY);
  const [skus, setSkus] = React.useState(SPIFD_SKUS);
  const [staged, setStaged] = React.useState({ serialized: [], nonSerialized: [] });
  const [intakeError, setIntakeError] = React.useState('');
  const [retiring, setRetiring] = React.useState(null);
  const tabsRef = React.useRef(null);
  // Prototype flow controls — driven from the floating Tweaks bar only.
  const [tw, setTw] = React.useState({
    screen: 'list', list: 'data', retire: false, listView: 'serial', scan: false,
    importStage: 'lookup', staging: 'empty', upload: 'closed', confirm: false, intake: 'fail',
    sku: 'closed', intakeLayout: 'separate',
  });
  const setTweak = (patch) => setTw(p => ({ ...p, ...patch }));
  const demo = tw.list;
  // 'fail' = first attempt 503s, the retry goes through (both paths in one run).
  // 'failAlways' = sustained outage. 'ok' = succeeds straight away.
  // Mode is stored with the counter so nothing else can reset it mid-run.
  const intakeTry = React.useRef({ mode: null, n: 0 });

  React.useEffect(() => { setTab(tw.screen); }, [tw.screen]);
  React.useEffect(() => {
    if (tw.staging === 'sample') {
      const ser = SPIFD_SKUS.find(s => s.carrierSKUTypeID === 1) || {};
      const non = SPIFD_SKUS.find(s => s.carrierSKUTypeID === 2) || {};
      setStaged({
        serialized: ['353915110045821', '353915110045822'].map(sn => ({ skuCode: ser.skuCode, skuDesc: ser.skuDesc, cost: ser.cost, serialNumber: sn })),
        nonSerialized: [{ skuCode: non.skuCode, skuDesc: non.skuDesc, cost: non.cost, qty: 4 }],
      });
    } else setStaged({ serialized: [], nonSerialized: [] });
  }, [tw.staging]);
  React.useEffect(() => { setRetiring(tw.retire ? (SPIFD_INVENTORY[0] || null) : null); }, [tw.retire]);

  const TABS = [
    { id: 'list',   label: 'My inventory', icon: Icon.box },
    { id: 'skus',   label: 'SKUs', icon: Icon.barcode },
  ];

  // While adding inventory the tab bar is replaced by a task header (see taskHeader).
  const VIEW_TABS = TABS;
  const activeTab = tab === 'import' ? null : tab;

  const onTabKey = (e) => {
    const TABS_ = VIEW_TABS;
    const i = Math.max(0, TABS_.findIndex(t => t.id === activeTab));
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % TABS_.length;
    if (e.key === 'ArrowLeft') n = (i - 1 + TABS_.length) % TABS_.length;
    if (e.key === 'Home') n = 0;
    if (e.key === 'End') n = TABS_.length - 1;
    if (n == null) return;
    e.preventDefault(); setTweak({ screen: TABS_[n].id });
    setTimeout(() => tabsRef.current?.querySelector('[aria-selected="true"]')?.focus(), 0);
  };

  const upsertSku = (sku) => setSkus(list => {
    const i = list.findIndex(s => s.carrierSKUID === sku.carrierSKUID);
    if (i === -1) return [sku, ...list];
    const copy = list.slice(); copy[i] = sku; return copy;
  });

  // POST inventories/inventory — staged lists are only cleared after a
  // confirmed success; a failure keeps them and surfaces a retryable error.
  const submitIntake = ({ serialized, nonSerialized }) => new Promise(resolve => {
    setTimeout(() => {
      const mode = tw.intake;
      if (intakeTry.current.mode !== mode) intakeTry.current = { mode, n: 0 };
      intakeTry.current.n += 1;
      const willFail = mode === 'failAlways' || (mode === 'fail' && intakeTry.current.n === 1);
      if (willFail) {
        setIntakeError('The inventory service returned 503 Service Unavailable.');
        toast('error', 'Intake failed — staged items were kept.');
        resolve(false);
        return;
      }
      let id = Math.max(0, ...units.map(u => u.inventoryID)) + 1;
      const now = new Date().toISOString();
      const added = [
        ...serialized.map(r => ({ inventoryID: id++, skuCode: r.skuCode, skuDesc: r.skuDesc, serialNumber: r.serialNumber, availableQuantity: 1, cost: r.cost, createDate: now })),
        ...nonSerialized.map(r => ({ inventoryID: id++, skuCode: r.skuCode, skuDesc: r.skuDesc, serialNumber: null, availableQuantity: r.qty, cost: r.cost, createDate: now })),
      ];
      const count = serialized.length + nonSerialized.reduce((a, b) => a + b.qty, 0);
      setUnits(u => [...added, ...u]);
      setStaged({ serialized: [], nonSerialized: [] });
      setIntakeError(''); intakeTry.current = { mode: tw.intake, n: 0 };
      toast('success', `${count} unit(s) taken into stock.`);
      resolve(true);
    }, 900);
  });

  const doRetire = (row, reasonID, comment) => {
    setUnits(u => u.filter(x => x.inventoryID !== row.inventoryID));
    setRetiring(null);
    toast('success', `${row.skuCode} retired — ${(SPIFD_RETIRE_REASONS.find(r => r.id === reasonID) || {}).label}.`);
  };

  // Option 6 — tabs + the view's primary actions form the header of each view's main card.
  const tabHeader = (right) => (
    <div className="px-3 py-2.5 border-b border-border-soft flex items-center gap-3 flex-wrap">
        <div ref={tabsRef} role="tablist" aria-label="Inventory sections" onKeyDown={onTabKey}
          className="vtablist sm max-w-full overflow-x-auto inv-noscroll">
          {VIEW_TABS.map(tb => {
            const on = activeTab === tb.id;
            return (
              <button key={tb.id} role="tab" id={'tab-' + tb.id} aria-selected={on} aria-controls={'panel-' + tb.id} tabIndex={on || (!activeTab && tb.id === 'list') ? 0 : -1}
                onClick={() => setTweak({ screen: tb.id })}
                className={'vtab' + (on ? ' is-active' : '')}>
                {tb.label}
              </button>
            );
          })}
        </div>
      {right && <div className="ml-auto flex items-center gap-2 flex-shrink-0">{right}</div>}
    </div>
  );
  // v3: Add inventory is a task, not a section — while it's open the tabs give way to a task header
  // (back to My inventory · title · actions) instead of posing as a third tab.
  const taskHeader = (right) => (
    <div className="pl-2 pr-3 py-2.5 border-b border-border-soft flex items-center gap-2 flex-wrap">
      <button type="button" onClick={() => setTweak({ screen: 'list' })} aria-label="Back to My inventory" title="Back to My inventory"
        className="w-10 h-10 grid place-items-center rounded-lg text-text-2 hover:text-text-1 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-qp-red transition-colors flex-shrink-0">
        <span className="w-[18px] h-[18px] inline-flex">{Icon.back}</span>
      </button>
      <h2 className="m-0 text-[16px] font-semibold tracking-tight-2 text-text-1" aria-current="page">Add inventory</h2>
      {right && <div className="ml-auto flex items-center gap-2 flex-shrink-0">{right}</div>}
    </div>
  );

  // v3: identical header actions on both tabs — secondary Add SKU + primary Add inventory, same 40px height.
  const headerActions = (
    <>
      <button type="button" onClick={() => setTweak({ screen: 'skus', sku: 'add' })} className="inv-btn-sec !h-10">
        <span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add SKU
      </button>
      <BtnPrimary onClick={() => setTweak({ screen: 'import' })} className="!h-10 !px-4 inline-flex items-center">
        <span className="w-4 h-4 inline-flex mr-1.5">{Icon.truck}</span>Add inventory
      </BtnPrimary>
    </>
  );

  const stagedTotal = staged.serialized.length + staged.nonSerialized.reduce((a, b) => a + b.qty, 0);

  return (
    <div className="flex flex-col gap-5">
      {/* While adding inventory the task header (back + Inventory) replaces the page header. */}
      {tab !== 'import' && <header className="flex items-end gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight-3 text-text-1 m-0 leading-tight">Inventory</h1>
          <p className="text-[13px] text-text-2 m-0 mt-1.5">Look up on-hand stock, intake new devices, and maintain the SKU catalog for this branch.</p>
        </div>
      </header>}

      <div role="tabpanel" id="panel-list" aria-labelledby="tab-list" hidden={tab !== 'list'} tabIndex={-1}>
        {tab === 'list' && (
          <InventoryListView key={'list-' + demo + tw.listView + tw.scan} units={units} demo={demo} tabHeader={tabHeader(headerActions)}
            presetView={tw.listView} presetScan={tw.scan}
            onRetire={setRetiring}
            cartQty={() => 0}
            onCart={(r) => { onAddToCart({ title: r.skuDesc, sub: r.skuCode + (r.serialNumber ? ' · S/N ' + r.serialNumber : ''), price: r.cost || 0, icon: Icon.box, cat: 'accessory' }); toast('success', `${r.skuCode} added to cart.`); }}
            onActivate={(r) => toast('alert', `Opening Cricket activation for ${r.serialNumber || r.skuCode}…`)} />
        )}
      </div>
      <div role="tabpanel" id="panel-import" aria-labelledby="tab-import" hidden={tab !== 'import'} tabIndex={-1}>
        {tab === 'import' && (
          <ManualImportView key={'imp-' + tw.importStage + tw.upload + tw.confirm} tabHeader={taskHeader}
            preset={{ stage: tw.importStage, upload: tw.upload, confirm: tw.confirm, intakeLayout: tw.intakeLayout, changeSkuPos: tw.changeSkuPos || 'card' }}
            onCloseUpload={() => setTweak({ upload: 'closed' })} onCloseConfirm={() => setTweak({ confirm: false })}
            onCancel={() => setTweak({ screen: 'list' })}
            staged={staged} setStaged={setStaged} onIntake={submitIntake}
            intakeError={intakeError} clearIntakeError={() => setIntakeError('')} />
        )}
      </div>
      <div role="tabpanel" id="panel-skus" aria-labelledby="tab-skus" hidden={tab !== 'skus'} tabIndex={-1}>
        {tab === 'skus' && <SkuManagementView key={'skus-' + tw.sku} tabHeader={tabHeader} addInvBtn={headerActions} preset={tw.sku} onCloseForm={() => setTweak({ sku: 'closed' })} skus={skus} upsertSku={upsertSku} demo={demo} />}
      </div>

      {retiring && <RetireDialog row={retiring} onClose={() => { setTweak({ retire: false }); setRetiring(null); }} onConfirm={doRetire} />}
      <SpifdTweakBar tw={tw} set={setTweak} theme={theme} setTheme={setTheme} />
    </div>
  );
}

Object.assign(window, { SpifdInventory });
