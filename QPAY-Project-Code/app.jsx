// App root — wires everything together (Tailwind)

function App() {
  const saved = (() => { try { return JSON.parse(localStorage.getItem('qpay-state') || '{}'); } catch { return {}; } })();
  const [lang, setLang] = React.useState(saved.lang || 'en');
  const [theme, setTheme] = React.useState(saved.theme || 'light');
  const [accent, setAccent] = React.useState(saved.accent || 'red');
  // Dealer-level feature flags. Some dealers have bulk-activation enabled.
  const [dealer, setDealer] = React.useState(saved.dealer || { bulkActivation: true });
  const [screen, setScreen] = React.useState(saved.screen === 'carrierHub' && !saved.hubCarrierId ? 'home' : (saved.screen || 'home'));
  const [carrierPre, setCarrierPre] = React.useState(null);
  const [planPre, setPlanPre] = React.useState(null);
  const [hubCarrierId, setHubCarrierId] = React.useState(saved.hubCarrierId || null);
  const [changePlan, setChangePlan] = React.useState(false);
  const [items, setItems] = React.useState([]);
  const [showAddInv, setShowAddInv] = React.useState(false);
  const [spApproval, setSpApproval] = React.useState(null);
  const [showPay, setShowPay] = React.useState(false);
  const [showTweaks, setShowTweaks] = React.useState(false);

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
    const map = { red: '#B9231D', yellow: '#FAAE42', sage: '#168B6A', moss: '#0F3D35', orange: '#E45526' };
    document.documentElement.style.setProperty('--qp-red', map[accent]);
  }, [accent]);

  const tr = t[lang];

  const onPickService = (id, carrierId, planId) => {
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
      setScreen('accountLookup');
    } else if (id === 'plan') {
      setCarrierPre(carrierId || null);
      setChangePlan(true);
      setScreen('accountLookup');
    } else if (id === 'activation') {
      setCarrierPre(carrierId || null);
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

  const total = (() => {
    const billable = items.filter(i => !i.info && typeof i.price === 'number');
    const sub = billable.reduce((s,i)=>s+i.price,0);
    return +(sub + billable.length * 0.99 + sub * 0.07).toFixed(2);
  })();

  return (
    <div className="w-full h-full grid grid-cols-[72px_1fr] grid-rows-[56px_1fr]" style={{background: 'var(--bg)'}}>
      <Rail
        active={['billpay','inventory','orders','invoices','transactions','preferences'].includes(screen) ? screen : 'home'}
        onNav={(id) => setScreen(['billpay','inventory','orders','invoices','transactions','preferences'].includes(id) ? id : 'home')}
      />
      <Topbar lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} tr={tr} />
      <main className="col-start-2 row-start-2 flex min-w-0 overflow-hidden relative">
        <section className="flex-1 overflow-y-auto scroll-thin px-7 py-6 min-w-0">
          {screen === 'home' && <Home tr={tr} onPickService={onPickService} />}
          {screen === 'carrierHub' && (
            <CarrierHub tr={tr} carrierId={hubCarrierId} dealer={dealer}
              onBack={() => { setScreen('home'); setHubCarrierId(null); }}
              onPickService={(svcId, cid, planId) => onPickService(svcId, cid, planId)} />
          )}
          {screen === 'quickpay' && (carrierPre === 'cricket' ? (
            <CricketQuickPay tr={tr} lang={lang}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId('cricket'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={addItem} />
          ) : (
            <ServicePay tr={tr} carrierId={carrierPre}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); } : null}
              onCricket={() => setCarrierPre('cricket')}
              onAdd={addItem} />
          ))}
          {screen === 'refill' && (
            <Refill tr={tr} carrierId={carrierPre} planId={planPre}
              onCancel={() => { setScreen('home'); setCarrierPre(null); setPlanPre(null); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); setPlanPre(null); } : null}
              onAdd={addItem} />
          )}
          {screen === 'accountLookup' && (carrierPre === 'cricket' ? (
            <CricketAccountLookup key={changePlan ? 'ck-cp' : 'ck-al'} tr={tr} lang={lang} mode={changePlan ? 'changePlan' : 'lookup'}
              onCancel={() => { setScreen('home'); setCarrierPre(null); setChangePlan(false); }}
              onChangeCarrier={() => { setHubCarrierId('cricket'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={addItem} />
          ) : (
            <AccountLookup tr={tr} carrierId={carrierPre} mode={changePlan ? 'changePlan' : 'lookup'}
              onCancel={() => { setScreen('home'); setCarrierPre(null); setChangePlan(false); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); } : null}
              onCricket={() => setCarrierPre('cricket')}
              onAdd={addItem} />
          ))}
          {screen === 'activation' && (carrierPre === 'cricket' ? (
            <CricketActivation tr={tr} lang={lang} dealer={dealer}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={() => { setHubCarrierId('cricket'); setScreen('carrierHub'); setCarrierPre(null); }}
              onAdd={(it) => setItems(arr => [...arr, it])} />
          ) : (
            <Activation tr={tr} carrierPre={carrierPre} spApproval={spApproval} setSpApproval={setSpApproval}
              onCancel={() => { setScreen('home'); setCarrierPre(null); }}
              onChangeCarrier={carrierPre ? () => { setHubCarrierId(carrierPre); setScreen('carrierHub'); setCarrierPre(null); } : null}
              onCricket={() => setCarrierPre('cricket')}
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
            <SpifdToastHost><SpifdInventory theme={theme} setTheme={setTheme} onAddToCart={(it) => setItems(arr => [...arr, it])} /></SpifdToastHost>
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
  const W = window.innerWidth, H = window.innerHeight;
  const scale = Math.min(W / 1280, H / 800) * 0.98;
  s.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
requestAnimationFrame(fitStage);
setTimeout(fitStage, 60);

ReactDOM.createRoot(document.getElementById('root')).render(
  <InventoryProvider><App /></InventoryProvider>
);
