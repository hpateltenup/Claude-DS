// SPIFD Inventory — flow controls, shown as a section of the Tweaks panel (editor's Tweaks toggle).
// Every state the Inventory flow can be in is reachable from here, so the
// production UI carries no demo affordances.

function TwRow({ label, hint, options, value, onChange }) {
  return (
    <div className="py-2.5 border-b border-border-soft last:border-b-0">
      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">{label}</div>
      {hint && <div className="text-[11px] text-text-3 mt-0.5 leading-snug font-normal normal-case tracking-normal">{hint}</div>}
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5 mt-2">
        {options.map(([v, l]) => {
          const on = value === v;
          return (
            <button key={String(v)} role="radio" aria-checked={on} onClick={() => onChange(v)}
              className={'h-9 px-2.5 rounded-lg text-[12px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-qp-red ' +
                (on ? 'bg-qp-red text-white shadow-qp-btn' : 'bg-surface-2 border border-border-soft text-text-2 hover:text-text-1 hover:border-border-strong')}>{l}</button>
          );
        })}
      </div>
    </div>
  );
}

function SpifdTweakBar({ tw, set, theme, setTheme }) {
  const isImport = tw.screen === 'import';
  return (
    <TwSection title="Inventory flow controls">
      <p className="text-[11px] text-text-3 m-0 mb-1.5 leading-snug">Not part of production — a shortcut to every screen and state.</p>
      <details className="mb-1.5 rounded-lg bg-surface-2 border border-border-soft">
        <summary className="px-2.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-text-3 cursor-pointer focus-visible:ring-2 focus-visible:ring-qp-red rounded-lg">Demo data coverage</summary>
        <ul className="m-0 px-4 pb-2.5 pt-0 text-[11px] text-text-3 leading-snug list-disc">
          <li>20 SKUs · 39 inventory rows — pages at 10 per page.</li>
          <li>Serialized (IMEI &amp; ICCID), quantity and service SKUs.</li>
          <li>Single-unit SKU (Pixel 8a) and qty-1 SKU (power bank) — stepper disabled.</li>
          <li>Low stock (earbuds, 5) · inactive SKUs (Moto G Blue, car mount).</li>
          <li>Cricket / AT&amp;T / Unlocked carriers — Activate is Cricket-only.</li>
          <li>Sample .csv includes unknown SKU, bad qty, duplicate serial, missing column and a skipped service row.</li>
        </ul>
      </details>

      <TwRow label="Theme" value={theme} onChange={setTheme} options={[['light', 'Light'], ['dark', 'Dark']]} />

      <TwRow label="Screen" value={tw.screen} onChange={v => set({ screen: v })}
        options={[['list', 'My inventory'], ['import', 'Add inventory'], ['skus', 'SKUs']]} />

      {(tw.screen === 'list' || tw.screen === 'skus') && (
        <TwRow label="Data state" hint={tw.screen === 'list' ? 'Applies to the inventory list.' : 'Applies to the SKU catalog.'} value={tw.list} onChange={v => set({ list: v })}
          options={[['data', 'Populated'], ['empty', 'Empty'], ['error', 'Service error']]} />
      )}

      {tw.screen === 'list' && (
        <>
          <TwRow label="Inventory view" hint="By SKU aggregates on-hand counts and is Active-only." value={tw.listView} onChange={v => set({ listView: v })}
            options={[['serial', 'By serial'], ['sku', 'By SKU']]} />
          <TwRow label="Barcode scanner" hint="Armed: stray keystrokes are captured into the SKU field." value={tw.scan} onChange={v => set({ scan: v })}
            options={[[false, 'Idle'], [true, 'Armed']]} />
          <TwRow label="Retire drawer" hint="Retire a unit — reason required." value={tw.retire} onChange={v => set({ retire: v })}
            options={[[false, 'Closed'], [true, 'Open']]} />
        </>
      )}

      {isImport && (
        <>
          <TwRow label="Manual entry step" value={tw.importStage} onChange={v => set({ importStage: v })}
            options={[['lookup', '01 SKU lookup'], ['serial', 'Serialized'], ['nonserial', 'Quantity'], ['service', 'Service — blocked']]} />
          <TwRow label="Staging" value={tw.staging} onChange={v => set({ staging: v })}
            options={[['empty', 'Empty'], ['sample', 'Items staged']]} />
          <TwRow label="Batch import drawer" value={tw.upload} onChange={v => set({ upload: v })}
            options={[['closed', 'Closed'], ['pick', 'Choose file'], ['filled', 'File chosen'], ['done', 'Parse results']]} />
          <TwRow label="Confirm intake drawer" value={tw.confirm} onChange={v => set({ confirm: v })}
            options={[[false, 'Closed'], [true, 'Open']]} />
          <TwRow label="Next intake result" hint="Fails once: the first submit 503s, the retry succeeds — both paths in one run." value={tw.intake} onChange={v => set({ intake: v })}
            options={[['fail', 'Fails once'], ['failAlways', 'Keeps failing'], ['ok', 'Succeeds']]} />
        </>
      )}

      {tw.screen === 'skus' && (
        <TwRow label="SKU drawer" hint="Deactivate opens the confirm-inactive drawer over the form." value={tw.sku} onChange={v => set({ sku: v })}
          options={[['closed', 'Closed'], ['add', 'Add SKU'], ['edit', 'Edit SKU'], ['inactive', 'Deactivate confirm']]} />
      )}
    </TwSection>
  );
}

Object.assign(window, { SpifdTweakBar, TwRow });
