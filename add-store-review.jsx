// Add Store › step 3 (Review Information) and step 4 (Confirm).

function ASRVal({ label, children, mono, span = 1 }) {
  return (
    <div className={span === 2 ? 'col-span-2' : span === 3 ? 'col-span-3' : span === 4 ? 'col-span-4' : ''}>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1">{label}</div>
      <div className={'text-[13.5px] text-text-1 font-semibold break-words ' + (mono ? 'font-mono tabular-nums' : '')}>{children || <span className="text-text-3 font-normal">—</span>}</div>
    </div>
  );
}

function ASRGroup({ title, children }) {
  return (
    <div className="bg-surface border border-border-soft rounded-xl">
      <div className="px-5 py-3 border-b border-border-soft bg-surface-2 rounded-t-xl text-[13px] font-bold tracking-tight-2 text-text-1">{title}</div>
      <div className="grid grid-cols-4 gap-x-5 gap-y-4 p-5">{children}</div>
    </div>
  );
}

function ASReview({ f, st, addNew }) {
  const resale = asNeedsDocs(st);
  const docs = [resale && ['Resale Certificate', st.docs.resale1], st.newBank && ['Voided Check', st.docs.check]].filter((d) => d && d[1]);
  const bank = AS_BANKS.find((b) => b.id === st.bank);
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-[17px] font-bold tracking-tight-3 text-text-1 m-0">Review information</h3>
        <p className="text-[12.5px] text-text-2 mt-1 mb-0">Check everything before you submit the application.</p>
      </div>
      {!addNew && (
        <ASRGroup title="Owner">
          <ASRVal label="First name">{f.first}</ASRVal>
          <ASRVal label="Last name">{f.last}</ASRVal>
          <ASRVal label="Job title" span={2}>{f.title}</ASRVal>
          <ASRVal label="Email address" span={2}>{f.email}</ASRVal>
          <ASRVal label="Phone number" mono>{f.phone}</ASRVal>
          <ASRVal label="FEIN" mono>{f.fein}</ASRVal>
          <ASRVal label="Date of birth" mono>{f.dob}</ASRVal>
          <ASRVal label="Last 4 digits of SSN" mono>{'*** ** ' + f.ssn}</ASRVal>
        </ASRGroup>
      )}
      <ASRGroup title="Store">
        <ASRVal label="Branch name" span={4}>{st.branch}</ASRVal>
        <ASRVal label="Address" span={3}>{st.address}</ASRVal>
        <ASRVal label="Country">{AS_COUNTRIES[st.country]}</ASRVal>
        <ASRVal label="City">{st.city}</ASRVal>
        <ASRVal label="State">{asStateName(st.country, st.state)}</ASRVal>
        <ASRVal label="Zip code" mono>{st.zip}</ASRVal>
        <ASRVal label="Phone number" mono>{st.phone}</ASRVal>
      </ASRGroup>
      <ASRGroup title="Bank">
        {st.newBank ? <>
          <ASRVal label="Bank name">{st.nbName}</ASRVal>
          <ASRVal label="Account type">{st.nbType}</ASRVal>
          <ASRVal label="Account number" mono>{'**** **** ' + st.nbAcct.slice(-4)}</ASRVal>
          <ASRVal label="Routing number" mono>{st.nbRouting}</ASRVal>
        </> : <ASRVal label="Bank account" span={4} mono>{bank && asBankLabel(bank)}</ASRVal>}
      </ASRGroup>
      {docs.length > 0 && (
        <ASRGroup title="Documents">
          {docs.map(([label, d]) => (
            <div key={label} className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-3 mb-1.5 truncate">{label}</div>
              <div className="h-[140px] rounded-lg overflow-hidden bg-surface-2 border border-border-soft">
                {d.url ? <img src={d.url} alt={d.name} className="w-full h-full object-contain" /> : <div className="w-full h-full grid place-items-center text-text-3"><span className="w-6 h-6 inline-flex">{ASFileIco}</span></div>}
              </div>
              <div className="text-[12px] text-text-2 mt-1.5 truncate" title={d.name}>{d.name}</div>
            </div>
          ))}
        </ASRGroup>
      )}
    </div>
  );
}

function ASSubmitted({ appId, onAddNew }) {
  return (
    <div className="text-center py-10 anim-in">
      <span className="w-16 h-16 rounded-full grid place-items-center mx-auto mb-5 text-qp-sage" style={{ background: 'color-mix(in srgb, var(--qp-sage) 12%, var(--surface))' }}><span className="w-8 h-8 inline-flex">{Icon.check}</span></span>
      <p className="text-[15px] text-text-1 m-0 max-w-[480px] mx-auto leading-relaxed text-pretty">Thank you for submitting your application. Here is your application ID: <span className="font-bold font-mono tabular-nums">{appId}</span></p>
      <p className="text-[13px] text-text-2 mt-3 mb-0 max-w-[480px] mx-auto leading-relaxed text-pretty">If you have any questions on your submitted application, you can contact Customer Support at <span className="font-bold text-text-1 tabular-nums whitespace-nowrap">1-866-236-7733</span></p>
      <div className="flex justify-center mt-7"><BtnPrimary onClick={onAddNew} className="inline-flex items-center gap-1.5"><span className="w-4 h-4 inline-flex">{Icon.plus}</span>Add New</BtnPrimary></div>
    </div>
  );
}

Object.assign(window, { ASReview, ASSubmitted });
