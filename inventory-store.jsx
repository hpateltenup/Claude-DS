// Shared inventory store — single source of truth for SKUs, per-unit serials,
// and stock moves. Consumed by BOTH the Inventory module and the Activation
// flow, so picking a SIM/device from stock during activation actually
// decrements on-hand counts and writes a stock move.

const InventoryStoreCtx = React.createContext(null);

// ─── Serial generators ──────────────────────────────────────
// ICCID: 19 digits, '8901 410' issuer prefix + sequence.
function genIccid() {
  let s = '8901410';
  for (let i = 0; i < 12; i++) s += Math.floor(Math.random() * 10);
  return s;
}
// IMEI: 15 digits, '35' TAC-ish prefix + sequence.
function genImei() {
  let s = '35';
  for (let i = 0; i < 13; i++) s += Math.floor(Math.random() * 10);
  return s;
}
function genSerial(sku) {
  return sku.cat === 'sim' ? genIccid() : genImei();
}
function genUnitsFor(sku, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ serial: genSerial(sku), status: 'available', recvRef: 'OPEN-STOCK' });
  return out;
}

function InventoryProvider({ children }) {
  const [rawSkus, setRawSkus] = React.useState(SKUS);
  // Per-unit serials for serialized SKUs only. { [skuId]: [{serial,status,...}] }
  const [unitsBySku, setUnitsBySku] = React.useState(() => {
    const map = {};
    SKUS.forEach(s => { if (s.serialized) map[s.id] = genUnitsFor(s, s.onHand || 0); });
    return map;
  });
  const [moves, setMoves] = React.useState(STOCK_MOVES);

  // Derived SKU list — for serialized SKUs, onHand = count of available units
  // so the Inventory tables and KPIs stay accurate as units are assigned.
  const skus = React.useMemo(() => rawSkus.map(s => {
    if (!s.serialized) return s;
    const units = unitsBySku[s.id] || [];
    return { ...s, onHand: units.filter(u => u.status === 'available').length };
  }), [rawSkus, unitsBySku]);

  const logMove = (m) => setMoves(arr => [{
    id: 'm' + Date.now() + Math.random().toString(36).slice(2, 5),
    ts: new Date().toISOString().slice(0, 16).replace('T', ' '),
    user: 'M. Alvarez', ...m,
  }, ...arr]);

  const upsertSku = (sku) => {
    setRawSkus(arr => {
      const i = arr.findIndex(x => x.id === sku.id);
      if (i === -1) return [sku, ...arr];
      const copy = arr.slice(); copy[i] = sku; return copy;
    });
    // Seed units for a brand-new serialized SKU to match its starting qty.
    setUnitsBySku(m => {
      if (!sku.serialized || m[sku.id]) return m;
      return { ...m, [sku.id]: genUnitsFor(sku, sku.onHand || 0) };
    });
  };

  const adjustQty = (skuId, delta, reason) => {
    const sku = rawSkus.find(s => s.id === skuId);
    if (sku?.serialized) {
      setUnitsBySku(m => {
        const units = (m[skuId] || []).slice();
        if (delta > 0) {
          for (let i = 0; i < delta; i++) units.unshift({ serial: genSerial(sku), status: 'available', recvRef: reason || 'adjust' });
        } else {
          let rem = -delta;
          for (let i = 0; i < units.length && rem > 0; i++) {
            if (units[i].status === 'available') { units[i] = { ...units[i], status: 'removed' }; rem--; }
          }
        }
        return { ...m, [skuId]: units };
      });
    } else {
      setRawSkus(arr => arr.map(s => s.id === skuId ? { ...s, onHand: Math.max(0, s.onHand + delta) } : s));
    }
    logMove({ sku: skuId, delta, kind: 'adjust', ref: reason || 'manual' });
  };

  const receive = (skuId, qty, ref, supplier, unitCost, serials) => {
    const sku = rawSkus.find(s => s.id === skuId);
    if (sku?.serialized) {
      setUnitsBySku(m => {
        const units = (m[skuId] || []).slice();
        const list = (serials && serials.length) ? serials : Array.from({ length: qty }, () => genSerial(sku));
        list.forEach(serial => units.unshift({ serial, status: 'available', recvRef: ref || 'PO' }));
        return { ...m, [skuId]: units };
      });
    } else {
      setRawSkus(arr => arr.map(s => s.id === skuId ? { ...s, onHand: s.onHand + qty } : s));
    }
    if (unitCost) setRawSkus(arr => arr.map(s => s.id === skuId ? { ...s, cost: unitCost } : s));
    logMove({ sku: skuId, delta: +qty, kind: 'receive', ref: ref || 'PO' });
  };

  // Assign a specific unit (by serial) to an activation — flips it to
  // 'assigned' and logs a move, which decrements the derived onHand.
  const assignUnit = (skuId, serial, ref) => {
    setUnitsBySku(m => ({
      ...m,
      [skuId]: (m[skuId] || []).map(u => u.serial === serial ? { ...u, status: 'assigned', ref } : u),
    }));
    logMove({ sku: skuId, delta: -1, kind: 'activation', ref: ref || 'activation' });
  };

  const availableUnits = (skuId) => (unitsBySku[skuId] || []).filter(u => u.status === 'available');

  const ctx = { skus, rawSkus, moves, unitsBySku, upsertSku, adjustQty, receive, assignUnit, availableUnits };
  return <InventoryStoreCtx.Provider value={ctx}>{children}</InventoryStoreCtx.Provider>;
}

function useInventory() {
  return React.useContext(InventoryStoreCtx);
}

Object.assign(window, { InventoryProvider, useInventory });
