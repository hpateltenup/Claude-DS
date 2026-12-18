// App root — wires everything together (Tailwind)

function App() {
  const saved = (() => { try { return JSON.parse(localStorage.getItem('qpay-state') || '{}'); } catch { return {}; } })();
  const [lang, setLang] = React.useState(saved.lang || 'en');
  const [theme, setTheme] = React.useState(saved.theme || 'light');
  const [accent, setAccent] = React.useState(saved.accent || 'red');
  // Dealer-level feature flags. Some dealers have bulk-activation enabled.
  const [dealer, setDealer] = React.useState(saved.dealer || { bulkActivation: true });
  const [fluidStage, setFluidStage] = React.useState(true);
  const [screen, setScreen] = React.useState(saved.screen === 'carrierHub' && !saved.hubCarrierId ? 'home' : (saved.screen === 'genmobile' || saved.screen === 'smService' || saved.screen === 'topups') ? 'home' : (saved.screen || 'home'));
  const [carrierPre, setCarrierPre] = React.useState(null);
  const [planPre, setPlanPre] = React.useState(null);
  const [hubCarrierId, setHubCarrierId] = React.useState(saved.hubCarrierId || null);
  const [changePlan, setChangePlan] = React.useState(false);
  const [addonsPre, setAddonsPre] = React.useState(false);
  const [addLinePre, setAddLinePre] = React.useState(false);
  const [addLineAccount, setAddLineAccount] = React.useState(null);
  const [items, setItems] = React.useState([]);
  const [showAddInv, setShowAddInv] = React.useState(false);
  const [spApproval, setSpApproval] = React.useState(null);
  const [showPay, setShowPay] = React.useState(false);
  const [showTweaks, setShowTweaks] = React.useState(false);
  const [gmService, setGmService] = React.useState('accountLookup');
  const [smMode, setSmMode] = React.useState('new');
  const [smSvc, setSmSvc] = React.useState(null);
  const [smAcct, setSmAcct] = React.useState(null);
  const [smKey, setSmKey] = React.useState(0);
  // Add Line (Add Line spec §2): how the current Simple Mobile screen was reached — 'tile' (Add Line tile → LOOKUP →
  // VERIFY), 'footer' (Account Lookup → account page footer), 'new' / 'hotspot' (activation tiles). Tweaks · Entry point.
  const [smEntry, setSmEntry] = React.useState(null);
  const [smStart, setSmStart] = React.useState(null); // open the lookup flow straight on 04 (account page)
  const smHub = () => { setHubCarrierId('simple'); setScreen('carrierHub'); setCarrierPre(null); };
  const smGo = (e) => {
    setCarrierPre('simple'); setSmEntry(e); setSmKey(k => k + 1);
    if (e === 'new' || e === 'hotspot') { setSmMode(e); setSmAcct(null); setScreen('activation'); return; }
    setSmSvc(e === 'tile' ? 'addLine' : 'accountLookup'); setSmStart(e === 'footer' ? 'after' : null); setScreen('smService');
  };
  // 5 active lines while the Add Line flow is open → the account page, as the Add Line tile does at 5 (spec §6).
  const smAccountPage = () => { setCarrierPre('simple'); setSmSvc('accountLookup'); setSmStart('after'); setSmKey(k => k + 1); setScreen('smService'); };
  const [smFlash, setSmFlash] = React.useState(null);
  React.useEffect(() => { if (!smFlash) return; const t = setTimeout(() => setSmFlash(null), 4200); return () => clearTimeout(t); }, [smFlash]);
  // Every Simple Mobile add-to-cart (activation, Quick Pay, Refill, Reactivation, Change Plan, Device Upgrade) ends on the
  // Simple Mobile service tiles, not the all-carriers home (reference + legacy).
  const smDone = (its) => { setItems(arr => [...arr, ...its]); smHub(); };

  React.useEffect(() => {
    const onMsg = (e) => {
      if (e.data?.type === '__activate_edit_mode') setShowTweaks(true);
      if (e.data?.type === '__deactivate_edit_mode') setShowTweaks(false);
    };
    window.addEventListener('message', onMsg);
    window.parent.postMessage({type:'__edit_mode_available'}, '*');
    return () => window.removeEventListener('message', onMsg);
  }, []);

  React.useEffect(() => {
    window.LANG = lang;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('qpay-state', JSON.stringify({ lang, theme, accent, screen, dealer, hubCarrierId }));
  }, [lang, theme, accent, screen, dealer, hubCarrierId]);

  React.useEffect(() => {
    const stage = document.getElementById('stage');
    if (!stage) return;
    stage.style.width = fluidStage ? '100%' : '1280px';
    stage.style.height = fluidStage ? '100%' : '800px';
    stage.dataset.fluid = fluidStage ? 'true' : 'false';
    stage.style.borderRadius = fluidStage ? '0' : '';
    if (typeof fitStage === 'function') fitStage();
  }, [fluidStage]);

  React.useEffect(() => {
    const map = { red: '#B9231D', yellow: '#FAAE42', sage: '#168B6A', moss: '#0F3D35', orange: '#E45526' };
    document.documentElement.style.setProperty('--qp-red', map[accent]);
  }, [accent]);

  const tr = t[lang];
  window.LANG = lang; // set during render too, so Simple Mobile screens switch on the same render as the EN / ES toggle

  const onPickService = (id, carrierId, planId) => {
    if (id === 'topups') { setScreen('topups'); return; }
    if (carrierId === 'simple' && (id === 'activation' || id === 'hotspot')) { setCarrierPre('simple'); setSmMode(id === 'hotspot' ? 'hotspot' : 'new'); setSmAcct(null); setSmEntry(id === 'hotspot' ? 'hotspot' : 'new'); setSmKey(k => k + 1); setScreen('activation'); return; }
    if (carrierId === 'simple') { setCarrierPre('simple'); setSmSvc(id === 'plan' ? 'changePlan' : id); setSmEntry(id === 'addLine' ? 'tile' : id === 'accountLookup' ? 'footer' : null); setSmStart(null); setSmKey(k => k + 1); setScreen('smService'); return; }
    if (carrierId === 'genmobile' && ['accountLookup','plan','simSwap','numberChange','addons'].includes(id)) {
      setCarrierPre('genmobile'); setGmService(id); setScreen('genmobile');
      return;
    }
    if (id.startsWith('hub:')) {
      setHubCarrierId(id.split(':')[1]);
      setScreen('carrierHub');
      return;
    }
    if (id.startsWith('refill:')) {
      setCarrierPre(id.split(':')[1]);
      setPlanPre(null);
      setScreen('refill');
    } else if (id === 'refill') {
      setCarrierPre(carrierId || null);
      setPlanPre(planId || null);
      setScreen('refill');
    } else if (id === 'accountLookup') {
      setCarrierPre(carrierId || null);
      setChangePlan(false);
      setAddonsPre(false);
      setScreen('accountLookup');
    } else if (id === 'addons') {
      setCarrierPre(carrierId || null);
      setChangePlan(false);
      setAddonsPre(true);
      setScreen('accountLookup');
    } else if (id === 'addLine') {
      setCarrierPre(carrierId || null);
      setAddLinePre(true);
      setAddLineAccount(null);
      setScreen('accountLookup');
    } else if (id === 'plan') {
      setCarrierPre(carrierId || null);
      setChangePlan(true);
      setScreen('accountLookup');
    } else if (id === 'activation') {
      setCarrierPre(carrierId || null);
      setAddLinePre(false);
      setScreen('activation');
    } else if (id === 'bulkActivation') {
      setCarrierPre(carrierId || null);
      setScreen('bulkActivation');
    } else if (id === 'orders') {
      setScreen('orders');
    } else if (id === 'invoices') {
      setScreen('invoices');
    } else if (id === 'billpay') {
      setScreen('billpay');
    } else if (id === 'quickpay') {
      setCarrierPre(carrierId || null);
      setScreen('quickpay');
    } else {
      const svc = {
        pin:    { title: lang === 'es' ? 'PIN de recarga' : 'Refill PIN', sub: 'AT&T · $40', price: 40.00, icon: Icon.pin },
        sim:    { title: lang === 'es' ? 'Tarjeta SIM' : 'SIM Card', sub: 'Blank triple-cut', price: 4.99, icon: Icon.sim },
        unlock: { title: lang === 'es' ? 'Desbloqueo' : 'Device Unlock', sub: 'Service fee', price: 19.99, icon: Icon.unlock },
      }[id];
      if (svc) setItems(arr => [...arr, svc]);
    }
  };

  const addItem = (it) => {
    setItems(arr => [...arr, it]);
    setScreen('home');
    setCarrierPre(null);
  };

  const total = cartTotals(items).total;

  window.__qpNav = setScreen;

  return (
    <div className="w-full h-full grid grid-cols-[72px_1fr] grid-rows-[56px_1fr]" style={{background: 'var(--bg)'}}>
      <Rail
        active={['orders','transactions'].includes(screen) ? 'invoices' : ['billpay','inventory','invoices','preferences'].includes(screen) ? screen : 'home'}
        onNav={(id) => setScreen(['billpay','inventory','orders','invoices','transactions','preferences'].includes(id) ? id : 'home')}
      />
      <Topbar lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} tr={tr} />
      <main className="col-start-2 row-start-2 flex min-w-0 overflow-hidden relative">
        <section className="flex-1 overflow-y-auto scroll-thin px-7 py-6 min-w-0">
          {screen === 'home' && <Home tr={tr} onPickService={onPickService} />}
          {screen === 'carrierHub' && (
            <CarrierHub tr={tr} carrierId={hubCarrierId} dealer={dealer} items={items} onSmEntry={smGo}
              onBack={() => { setScreen('home'); setHubCarrierId(null); }}
              onPickService={(svcId, cid, planId) => onPickService(svcId, cid, planId)} />
          )}
          {screen === 'quickpay' && (carrierPre === 'spectrum' ? (
            <SpectrumServicePayment key="sp" tr={tr} showTweaksBtn={showTweaks} cartItems={items}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId('spectrum'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={addItem} />
          ) : carrierPre === 'ultra' ? (
            <UltraQuickPay tr={tr} lang={lang} showTweaksBtn={showTweaks}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId('ultra'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={addItem} />
          ) : (carrierPre === 'cricket' || carrierPre === 'genmobile') ? (
            <CricketQuickPay key={carrierPre} tr={tr} lang={lang} carrierId={carrierPre}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={addItem} />
          ) : (
            <ServicePay tr={tr} carrierId={carrierPre}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); } : null}
              onCricket={() => setCarrierPre('cricket')}
              onUltra={() => setCarrierPre('ultra')}
              onSpectrum={() => setCarrierPre('spectrum')}
              onAdd={addItem} />
          ))}
          {screen === 'genmobile' && (
            <GenMobileFlow key={gmService} tr={tr} service={gmService} showTweaksBtn={showTweaks}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId('genmobile'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={addItem}
              onAddStay={(it) => setItems(arr => [...arr, it])} />
          )}
          {screen === 'topups' && (
            <TopUps tr={tr} lang={lang} showTweaksBtn={showTweaks} onCancel={() => setScreen('home')} onAdd={addItem} />
          )}
          {screen === 'smService' && smSvc && (
            <SmService key={'sms-' + smSvc + smKey} kind={smSvc} tr={tr} showTweaksBtn={showTweaks} startAt={smStart}
              onCancel={smHub} onChangeCarrier={smHub} onDone={smDone} onEntry={smGo}
              onAddLine={(acct, via) => { setSmAcct(acct); setSmMode('addLine'); setSmEntry(via || 'footer'); setSmKey(k => k + 1); setScreen('activation'); }}
              cartItems={items} onDoneHub={(its) => { setItems(arr => [...arr, ...its]); smHub(); }} onSuccessHome={(msg) => { setSmFlash({ id: Date.now(), msg }); smHub(); }} />
          )}
          {smFlash && window.SmToast && <SmToast toasts={[{ id: smFlash.id, severity: 'success', summary: smFlash.msg }]} onClose={() => setSmFlash(null)} />}
          {screen === 'refill' && (
            <Refill tr={tr} carrierId={carrierPre} planId={planPre}
              onCancel={() => { setScreen('home'); setCarrierPre(null); setPlanPre(null); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); setPlanPre(null); } : null}
              onAdd={addItem} />
          )}
          {screen === 'accountLookup' && (carrierPre === 'cricket' ? (
            <CricketAccountLookup key={changePlan ? 'ck-cp' : addonsPre ? 'ck-ao' : addLinePre ? 'ck-alx' : 'ck-al'} tr={tr} lang={lang} mode={changePlan ? 'changePlan' : addonsPre ? 'addons' : addLinePre ? 'addLine' : 'lookup'} showTweaksBtn={showTweaks}
              onCancel={() => { setScreen('home'); setCarrierPre(null); setChangePlan(false); setAddonsPre(false); setAddLinePre(false); }}
              onChangeCarrier={() => { setHubCarrierId('cricket'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAddLine={(acct) => { setAddLineAccount(acct); setScreen('activation'); }}
              onAdd={addItem} />
          ) : (
            <AccountLookup tr={tr} carrierId={carrierPre} mode={changePlan ? 'changePlan' : 'lookup'}
              onCancel={() => { setScreen('home'); setCarrierPre(null); setChangePlan(false); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); } : null}
              onCricket={() => setCarrierPre('cricket')}
              onGenMobile={() => { setCarrierPre('genmobile'); setGmService(changePlan ? 'plan' : 'accountLookup'); setChangePlan(false); setScreen('genmobile'); }}
              onAdd={addItem} />
          ))}
          {screen === 'activation' && (carrierPre === 'simple' ? (
            <SimpleActivation key={'sm-' + smMode + smKey} tr={tr} mode={smMode} account={smAcct} showTweaksBtn={showTweaks} spApproval={spApproval} setSpApproval={setSpApproval}
              onCancel={smHub} onChangeCarrier={smHub} onDone={smDone} onAddStay={(its) => setItems(arr => [...arr, ...its])}
              entry={smEntry} onEntry={smGo} onAtMax={smAccountPage} />
          ) : carrierPre === 'tracfone' ? (
            <TracfoneActivation key="tf" tr={tr} showTweaksBtn={showTweaks}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId('tracfone'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={(it) => setItems(arr => [...arr, it])}
              onDone={() => { setScreen('home'); setCarrierPre(null); }} />
          ) : carrierPre === 'genmobile' ? (
            <GenMobileActivation key="ga" tr={tr} showTweaksBtn={showTweaks}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId('genmobile'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={(it) => setItems(arr => [...arr, it])}
              onDone={() => { setScreen('home'); setCarrierPre(null); }} />
          ) : carrierPre === 'cricket' ? (
            <CricketActivation tr={tr} lang={lang} dealer={dealer} mode={addLinePre ? 'existing' : 'new'} prefillAccount={addLineAccount} showTweaksBtn={showTweaks}
              onCancel={() => { setScreen('home'); setCarrierPre(null); setAddLinePre(false); setAddLineAccount(null); }}
              onChangeCarrier={() => { setHubCarrierId('cricket'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={(it) => setItems(arr => [...arr, it])} />
          ) : (
            <Activation tr={tr} carrierPre={carrierPre} spApproval={spApproval} setSpApproval={setSpApproval}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); } : null}
              onCricket={() => setCarrierPre('cricket')}
              onGenMobile={() => setCarrierPre('genmobile')}
              onTracfone={() => setCarrierPre('tracfone')}
              onSimple={() => { setSmMode('new'); setSmEntry('new'); setCarrierPre('simple'); }}
              onAdd={(it) => setItems(arr => [...arr, it])} />
          ))}
          {screen === 'bulkActivation' && (
            <BulkActivationRedesignC tr={tr} allPass={true}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onAdd={(it) => setItems(arr => [...arr, it])} />
          )}
          {screen === 'billpay' && (
            <BillPay tr={tr}
              onCancel={() => setScreen('home')}
              onAdd={addItem} />
          )}
          {screen === 'inventory' && (
            <SpifdToastHost><SpifdInventory theme={theme} setTheme={setTheme} onAddToCart={(it) => setItems(arr => [...arr, it])} onCancel={() => setScreen('home')} /></SpifdToastHost>
          )}
          {screen === 'orders' && (
            <PendingOrders tr={tr} fullFlow={true} onCancel={() => setScreen('home')} />
          )}
          {screen === 'invoices' && <Invoices tr={tr} onCancel={() => setScreen('home')} />}
          {screen === 'transactions' && <Transactions tr={tr} onCancel={() => setScreen('home')} />}
          {screen === 'preferences' && <UserPreferenceC onCancel={() => setScreen('home')} />}
        </section>
        {!['orders','invoices','transactions','preferences'].includes(screen) && (
          <Cart
            items={items} tr={tr} spApproval={spApproval} onSpApproval={setSpApproval}
            onCharge={() => setShowPay(true)}
            onRemove={(i) => setItems(a => a.filter((_, idx) => idx !== i))}
            onClear={() => { setItems([]); setSpApproval(null); }}
            onAddInventory={() => setShowAddInv(true)}
          />
        )}
        {showAddInv && (
          <AddInventoryDrawer
            onClose={() => setShowAddInv(false)}
            onAdd={(it) => setItems(arr => [...arr, it])}
          />
        )}
      </main>

      {showPay && (
        <PayDrawer
          tr={tr} total={total} items={items}
          onClose={() => setShowPay(false)}
          onComplete={() => { setShowPay(false); setItems([]); setSpApproval(null); setScreen('home'); }}
        />
      )}

      {showTweaks && (
        <Tweaks
          theme={theme} setTheme={setTheme}
          accent={accent} setAccent={setAccent}
          dealer={dealer} setDealer={setDealer}
          fluidStage={fluidStage} setFluidStage={setFluidStage}
          onClose={() => {
            setShowTweaks(false);
            window.parent.postMessage({type:'__edit_mode_dismissed'}, '*');
          }}
        />
      )}
    </div>
  );
}

// Scale stage to viewport
function fitStage() {
  const s = document.getElementById('stage');
  if (!s) return;
  if (s.dataset.fluid === 'true') {
    s.style.transform = 'none'; s.style.zoom = '';
    return;
  }
  const W = window.innerWidth, H = window.innerHeight;
  const scale = Math.min(W / 1280, H / 800) * 0.98;
  // zoom (not transform: scale) so the UI re-lays out at real size — scaled
  // composited layers left rasterization notches on rounded corners.
  s.style.transform = 'none';
  s.style.zoom = String(scale);
}
window.addEventListener('resize', fitStage);
requestAnimationFrame(fitStage);
setTimeout(fitStage, 60);

ReactDOM.createRoot(document.getElementById('root')).render(
  <InventoryProvider><App /></InventoryProvider>
);
