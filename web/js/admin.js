/* VORVIX – obrazovky pre konateľov a vedúceho */

const V = {};
const DTYPES = ['Pracovné oblečenie', 'Pracovná obuv', 'Náradie', 'Zverené vybavenie', 'Záloha', 'Ubytovanie', 'Iné'];
const INVST = ['prijatá', 'skontrolovaná', 'uhradená'];
const TSTATES = ['v poriadku', 'na oprave', 'stratené / poškodené'];
const suggestLogin = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(st|ml)\b\.?/g, m => m.replace('.', '')).replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
const genPassword = () => { const w = ['Ocel', 'Most', 'Hala', 'Skrutka', 'Nosnik', 'Zvar', 'Plech', 'Stlp', 'Rampa', 'Kladivo']; const a = new Uint32Array(2); crypto.getRandomValues(a); return w[a[0] % w.length] + (1000 + a[1] % 9000); };
const busyBtn = async (btn, fn) => { if (btn) btn.disabled = true; try { await fn(); } catch (e) { toast(errText(e)); if (btn) btn.disabled = false; } };

const wkSwitch = () => `<div class="sw"><button data-a="wk" data-n="-1" aria-label="Predchádzajúci týždeň">‹</button><span>KW ${S.ui.wk.w} / ${S.ui.wk.y}<small>${wRange(S.ui.wk)}</small></span><button data-a="wk" data-n="1" aria-label="Nasledujúci týždeň">›</button></div>`;
const ymSwitch = sub => `<div class="sw"><button data-a="ym" data-n="-1" aria-label="Predchádzajúci mesiac">‹</button><span>${ymLabel(S.ui.ym)}<small>${sub || ''}</small></span><button data-a="ym" data-n="1" aria-label="Nasledujúci mesiac">›</button></div>`;

/* ================= Prehľad ================= */
V.prehlad = () => {
  const cw = isoWeek(today()), aw = actW(), ap = actP();
  const thisW = S.ts.filter(d => d.iso_year === cw.y && d.iso_week === cw.w);
  const hrs = thisW.reduce((s, d) => s + wkH(d), 0);
  const open = S.ts.filter(d => !d.signed_at && wkH(d) > 0), toAp = S.ts.filter(d => d.signed_at && !d.approved_at);
  const mdc = monthData(thisYm());
  const perP = {}; thisW.forEach(d => { const k = d.project_id || '_'; perP[k] = (perP[k] || 0) + wkH(d); });
  const mx = Math.max(1, ...Object.values(perP));
  const alerts = [];
  S.certs.forEach(c => { const w = W(c.worker_id); if (!w || !w.active) return; const s = certState(c);
    if (s === 'exp') alerts.push(['acc', `${w.full_name}: ${c.name} – platnosť skončila ${fdate(c.valid_until)}`]);
    else if (s === 'soon') alerts.push(['warn', `${w.full_name}: ${c.name} – platí do ${fdate(c.valid_until)}`]); });
  toAp.forEach(d => { const w = W(d.worker_id); if (w) alerts.push(['acc', `${w.full_name}: výkaz KW ${d.iso_week}/${d.iso_year} čaká na schválenie`]); });
  open.forEach(d => { const w = W(d.worker_id); if (w) alerts.push(['warn', `${w.full_name}: nepodpísaný výkaz KW ${d.iso_week}/${d.iso_year} (${fh(wkH(d))} h)`]); });
  const inv0 = S.invoices.filter(i => i.status === 'prijatá');
  if (inv0.length) alerts.push(['warn', `${pl(inv0.length, 'nová faktúra montéra čaká', 'nové faktúry montérov čakajú', 'nových faktúr montérov čaká')} na kontrolu`]);
  const pend = S.deds.filter(x => !x.approved); if (pend.length) alerts.push(['warn', `${pl(pend.length, 'zrážka čaká', 'zrážky čakajú', 'zrážok čaká')} na odsúhlasenie`]);
  const noLogin = aw.filter(w => !w.user_id); if (noLogin.length) alerts.push(['warn', `Bez prihlásenia do appky: ${noLogin.map(w => w.full_name).join(', ')} – nastav im meno a heslo v sekcii Montéri`]);
  const groups = [...ap.map(p => ({ p, ws: aw.filter(w => w.project_id === p.id) })), { p: null, ws: aw.filter(w => !w.project_id || !P(w.project_id)?.active) }].filter(g => g.p || g.ws.length);
  return `
  <div class="bar"><div><h1>Prehľad</h1><div class="sub">KW ${cw.w} · ${wRange(cw)}</div></div><div class="tools"><button class="btn sm" data-a="preview-on">Pozrieť ako montér</button></div></div>
  <div class="kpis">
   <div class="kpi"><span class="lab">Aktívni montéri</span><span class="num">${aw.length}</span></div>
   <div class="kpi"><span class="lab">Aktívne stavby</span><span class="num">${ap.length}</span></div>
   <div class="kpi hot"><span class="lab">Hodiny tento týždeň</span><span class="num">${fh(hrs)} h</span></div>
   <div class="kpi"><span class="lab">Na podpis / schválenie</span><span class="num">${open.length} / ${toAp.length}</span></div>
   <div class="kpi"><span class="lab">Fakturácia ${MSK[today().getMonth()]}</span><span class="num">${eur(mdc.rev)}</span></div>
   <div class="kpi"><span class="lab">Marža ${MSK[today().getMonth()]}</span><span class="num">${eur(mdc.rev - mdc.cost)}</span></div>
  </div>
  <div class="grid">
   <div class="card"><h3>Hodiny tento týždeň podľa stavby</h3>
    ${Object.keys(perP).length ? Object.entries(perP).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="hbar"><span class="small">${esc(P(k)?.name || 'Bez stavby')}</span><span class="tr"><i style="width:${v / mx * 100}%"></i></span><b class="num">${fh(v)} h</b></div>`).join('') : '<p class="muted">Tento týždeň zatiaľ nie sú zapísané hodiny.</p>'}
   </div>
   <div class="card"><h3>Kto kde pracuje</h3>
    ${groups.map(g => `<div style="margin-top:12px"><div class="row"><b>${esc(g.p ? g.p.name : 'Nepridelení')}</b></div><div class="row" style="margin-top:6px;gap:6px">${g.ws.map(w => `<span class="chip">${esc(w.full_name)}</span>`).join('') || '<span class="muted small">nikto</span>'}</div></div>`).join('') || '<p class="muted">Pridaj montérov a stavby.</p>'}
   </div>
  </div>
  <div class="sec"><h2>Upozornenia</h2>
   ${alerts.length ? `<div class="list">${alerts.slice(0, 15).map(a => `<div class="item"><span class="chip ${a[0]}">${a[0] === 'acc' ? 'Pozor' : 'Skontrolovať'}</span><span class="mid">${esc(a[1])}</span></div>`).join('')}</div>` : '<div class="empty">Všetko je v poriadku – žiadne upozornenia.</div>'}
  </div>`;
};

/* ================= Hodiny ================= */
V.hodiny = () => {
  const k = S.ui.wk, aw = actW(); let tot = 0;
  const rows = aw.map(w => { const ts = tsOf(w.id, k), h = wkH(ts); tot += h;
    return `<button class="item" data-a="edit-wk" data-id="${esc(w.id)}"><span class="av">${esc(ini(w.full_name))}</span><span class="mid"><b>${esc(w.full_name)}</b><span class="muted small">${esc(P(ts?.project_id || w.project_id)?.name || 'Bez stavby')}</span><br>${stChip(ts, h, w.id === S.me.id)}</span><span class="end"><span class="num">${fh(h)}</span><div class="muted small">hodín</div></span></button>`; }).join('');
  return `
  <div class="bar"><div><h1>Evidencia hodín</h1><div class="sub">Spolu ${fh(tot)} h · ${pl(aw.length, 'montér', 'montéri', 'montérov')}</div></div><div class="tools">${wkSwitch()}</div></div>
  ${S.isAdmin ? '<div class="row" style="margin-bottom:14px"><button class="btn" data-a="fill-all">Vyplniť štandard všetkým (Po–Pi 10 h, So 6 h)</button></div>' : ''}
  ${aw.length ? `<div class="list">${rows}</div>` : '<div class="empty">Najprv pridaj montérov.</div>'}
  <p class="muted small" style="margin-top:14px">Postup: montér zapíše hodiny a podpíše výkaz prstom (výkaz sa uzamkne) → vedúci ho skontroluje a schváli → výkaz ide do Stundenzettelu pre klienta.</p>`;
};
async function fillAll(btn) {
  await busyBtn(btn, async () => {
    const k = S.ui.wk; let n = 0;
    for (const w of actW()) {
      const ts = tsOf(w.id, k); if (ts?.signed_at) continue;
      const d = tsDays(ts); let ch = false;
      STD.forEach((s, i) => { if (s && !d[i]?.from) { d[i] = { from: s[0], to: s[1], pause: s[2] }; ch = true; } });
      if (ch) { await saveWeek(w.id, k, ts ? ts.project_id : w.project_id, ts?.note || '', d); n++; }
    }
    await refresh(); toast(n ? `Vyplnené: ${pl(n, 'výkaz', 'výkazy', 'výkazov')}` : 'Nie je čo vyplniť');
    if (btn) btn.disabled = false;
  });
}

/* ================= Financie ================= */
V.financie = () => {
  const ym = S.ui.ym, md = monthData(ym);
  const ids = [...new Set([...Object.keys(md.wh), ...actW().map(w => w.id)])].filter(id => W(id));
  const rows = ids.map(id => finRow(id, ym, md)).sort((a, b) => a.w.full_name.localeCompare(b.w.full_name, 'sk'));
  const marg = md.rev - md.cost, pr = Object.entries(md.ph).map(([k, v]) => ({ p: P(k), ...v, m: v.rev - v.cost })).sort((a, b) => b.rev - a.rev);
  const mx = Math.max(1, ...pr.map(x => x.rev));
  const invChip = (inv, net) => !inv ? '<span class="chip">Faktúra chýba</span>' : invDiff(inv, net) ? `<span class="chip acc">Faktúra ${eur2(inv.amount)} ≠ výpočet</span>` : `<span class="chip ${inv.status === 'prijatá' ? 'warn' : 'ok'}">Faktúra ${esc(inv.status)}</span>`;
  return `
  <div class="bar"><div><h1>Financie</h1><div class="sub">Podklady k faktúram montérov a marža stavieb</div></div><div class="tools">${ymSwitch(fh(md.hrs) + ' h spolu')}</div></div>
  <div class="kpis">
   <div class="kpi"><span class="lab">Fakturácia klientom</span><span class="num">${eur(md.rev)}</span></div>
   <div class="kpi"><span class="lab">Náklady na montérov</span><span class="num">${eur(md.cost)}</span></div>
   <div class="kpi hot"><span class="lab">Marža ${md.rev ? Math.round(marg / md.rev * 100) + ' %' : ''}</span><span class="num">${eur(marg)}</span></div>
  </div>
  <div class="sec"><div class="row" style="margin-bottom:10px"><h2 style="flex:1">Montéri – suma na faktúru</h2><button class="btn sm" data-a="csv">Export CSV</button></div>
   ${rows.length ? `<div class="list">${rows.map(r => `<button class="item" data-a="fin-w" data-id="${esc(r.w.id)}"><span class="av">${esc(ini(r.w.full_name))}</span><span class="mid"><b>${esc(r.w.full_name)}</b><span class="muted small">${fh(r.h)} h × ${eur2(r.rate)} = ${eur2(r.gross)}${r.ap ? ` · zrážky −${eur2(r.ap)}` : ''}</span><br>${invChip(invOf(r.w.id, ym), r.net)}${r.pe ? ` <span class="chip warn">${eur2(r.pe)} zrážky čakajú</span>` : ''}</span><span class="end"><span class="num">${eur(r.net)}</span><div class="muted small">na faktúru</div></span></button>`).join('')}</div>` : '<div class="empty">Žiadni montéri.</div>'}
   <div class="note">Do sumy na faktúru sa započítajú iba odsúhlasené zrážky. Výpočet zrážky ešte neznamená oprávnenie na ňu – musí vychádzať zo zmluvy alebo písomnej dohody s montérom.</div>
  </div>
  <div class="sec"><h2>Marža stavieb</h2>
   ${pr.length ? `<div class="card">${pr.map(x => `<div style="margin:10px 0 16px"><div class="row"><b style="flex:1">${esc(x.p?.name || 'Bez stavby')}</b><span class="num" style="font-size:22px">${eur(x.m)}</span><span class="chip ${x.m > 0 ? 'ok' : 'acc'}">${x.rev ? Math.round(x.m / x.rev * 100) : 0} %</span></div>
    <div class="hbar" style="grid-template-columns:5.5em minmax(0,1fr) 6.5em"><span class="small muted">Výnos</span><span class="tr"><i style="width:${x.rev / mx * 100}%"></i></span><span class="small">${eur(x.rev)}</span></div>
    <div class="hbar" style="grid-template-columns:5.5em minmax(0,1fr) 6.5em;margin-top:0"><span class="small muted">Náklady</span><span class="tr"><i style="width:${x.cost / mx * 100}%;background:var(--steel)"></i></span><span class="small">${eur(x.cost)}</span></div>
    <div class="muted small">${fh(x.h)} h · predaj ${eur2(x.p?.sell_rate)}/h</div></div>`).join('')}</div>` : '<div class="empty">V tomto mesiaci nie sú zapísané hodiny.</div>'}
  </div>`;
};

function finWorker(id) {
  const ym = S.ui.ym, r = finRow(id, ym, monthData(ym)); if (!r.w) return;
  const inv = invOf(id, ym);
  openM(`${mh(esc(r.w.full_name), 'Finančný prehľad · ' + ymLabel(ym))}
   <table class="tbl"><tbody>
    <tr><td>Odpracované hodiny</td><td class="r">${fh(r.h)} h</td></tr>
    <tr><td>Hodinová sadzba</td><td class="r">${eur2(r.rate)}</td></tr>
    <tr><td><b>Fakturácia</b></td><td class="r"><b>${eur2(r.gross)}</b></td></tr>
    ${r.ds.map(x => `<tr><td><label class="chk" style="min-height:0"><input type="checkbox" data-ap="${esc(x.id)}" ${x.approved ? 'checked' : ''} aria-label="Odsúhlasené"><span><b>${esc(x.type)}</b> · ${esc(fdate(x.ded_date))}${x.description ? `<br><span class="muted small">${esc(x.description)}</span>` : ''}${x.basis ? `<br><span class="muted small">Na základe: ${esc(x.basis)}</span>` : ''}${x.approved ? '' : '<br><span class="chip warn">neodsúhlasené</span>'}</span></label></td><td class="r">−${eur2(x.amount)}<br><button class="btn ghost sm danger" data-dd="${esc(x.id)}">Zmazať</button></td></tr>`).join('')}
   </tbody><tfoot><tr><td>Suma na faktúru</td><td class="r num" style="font-size:28px">${eur2(r.net)}</td></tr></tfoot></table>
   <div class="sec"><h3 style="margin-bottom:8px">Faktúra montéra</h3>
    ${inv ? `<div class="item"><span class="av">${/\.pdf$/i.test(inv.file_path) ? 'PDF' : 'IMG'}</span><span class="mid"><b>${esc(inv.file_path.split('/').pop())}</b><span class="muted small">Nahraná ${esc(fdt(inv.uploaded_at))}</span></span><button class="btn sm" data-of="invoices" data-path="${esc(inv.file_path)}">Otvoriť</button></div>
     <p>${invDiff(inv, r.net) ? `<span class="chip acc">Suma na faktúre ${eur2(inv.amount)} sa líši od výpočtu ${eur2(r.net)}</span>` : inv.amount ? '<span class="chip ok">Suma sedí s výpočtom</span>' : '<span class="chip">Suma na faktúre nie je zadaná</span>'}</p>
     <div class="fg"><label class="f">Suma na faktúre (€)<input id="iamt" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(inv.amount ?? '')}"></label>
     <label class="f">Stav<select id="ist">${INVST.map(s => `<option ${s === inv.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
     <div class="acts"><button class="btn sm ghost danger" id="idel">Odstrániť faktúru</button><span class="sp"></span><button class="btn" id="isave">Uložiť</button></div>`
      : `<p class="muted small">Montér nahrá faktúru vo svojej appke. Ak ti ju poslal inak, nahraj ju sem.</p>
     <div class="fg"><label class="f">Súbor (PDF alebo fotka)<input id="ifile" type="file" accept="application/pdf,image/jpeg,image/png,image/webp"></label>
     <label class="f">Suma na faktúre (€)<input id="iamt" type="number" min="0" step="0.01" inputmode="decimal" placeholder="${esc(r.net.toFixed(2))}"></label></div>
     <div class="acts"><span class="sp"></span><button class="btn pri" id="iup">Nahrať faktúru</button></div>`}
   </div>
   <div class="sec"><h3 style="margin-bottom:10px">Pridať zrážku</h3>
    <div class="fg"><label class="f">Typ<select id="dt">${DTYPES.map(x => `<option>${x}</option>`).join('')}</select></label>
    <label class="f">Suma (€)<input id="da" type="number" min="0" step="0.01" inputmode="decimal"></label>
    <label class="f">Dátum<input id="dd" type="date" value="${ym === thisYm() ? ymd(today()) : ym + '-01'}"></label></div>
    <label class="f" style="margin-bottom:12px">Popis<input id="dx" placeholder="napr. 2× pracovná bunda"></label>
    <label class="f" style="margin-bottom:6px">Na základe čoho (zmluva, preberací protokol, dohoda)<input id="db"></label>
    <label class="chk"><input type="checkbox" id="dap"> Montér zrážku odsúhlasil</label>
    <div class="acts"><span class="sp"></span><button class="btn pri" id="dadd">Pridať zrážku</button></div>
   </div>`, m => {
    m.querySelectorAll('[data-ap]').forEach(c => c.onchange = () => busyBtn(null, async () => { await upd('deductions', c.dataset.ap, { approved: c.checked }); await refresh(); finWorker(id); }));
    m.querySelectorAll('[data-dd]').forEach(b => b.onclick = () => ask('Zmazať túto zrážku?', () => busyBtn(null, async () => { await del('deductions', b.dataset.dd); await refresh(); finWorker(id); })));
    m.querySelector('#dadd').onclick = e => busyBtn(e.currentTarget, async () => {
      const a = Number(m.querySelector('#da').value); if (!(a > 0)) throw new Error('Zadaj sumu.');
      const date = m.querySelector('#dd').value || ymd(today());
      await ins('deductions', { worker_id: id, type: m.querySelector('#dt').value, amount: Math.round(a * 100) / 100, ded_date: date, description: m.querySelector('#dx').value.trim(), basis: m.querySelector('#db').value.trim(), approved: m.querySelector('#dap').checked });
      if (date.slice(0, 7) !== ym) S.ui.ym = date.slice(0, 7);
      await refresh(); toast('Zrážka pridaná'); finWorker(id);
    });
    m.querySelector('#iup')?.addEventListener('click', e => busyBtn(e.currentTarget, async () => {
      const f = m.querySelector('#ifile').files[0]; if (!f) throw new Error('Vyber súbor.'); if (!ALLOWED.test(f.type)) throw new Error('Nahraj PDF, JPG alebo PNG.');
      const b = await shrinkImage(f), path = `${id}/faktura-${ym}-${Date.now()}.${extOf(f, b)}`;
      await uploadTo('invoices', path, b);
      await upsert('invoices', { worker_id: id, period: ym, file_path: path, amount: Number(m.querySelector('#iamt').value) || null, status: 'prijatá', uploaded_at: new Date().toISOString() }, 'worker_id,period');
      await refresh(); toast('Faktúra nahraná'); finWorker(id);
    }));
    m.querySelector('#isave')?.addEventListener('click', e => busyBtn(e.currentTarget, async () => { await upd('invoices', inv.id, { amount: Number(m.querySelector('#iamt').value) || null, status: m.querySelector('#ist').value }); await refresh(); toast('Uložené'); finWorker(id); }));
    m.querySelector('#idel')?.addEventListener('click', () => ask('Odstrániť faktúru? Súbor sa natrvalo zmaže.', () => busyBtn(null, async () => { await del('invoices', inv.id); await removeFile('invoices', inv.file_path); await refresh(); finWorker(id); })));
  });
}
async function exportCSV() {
  const ym = S.ui.ym, md = monthData(ym), q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"', n = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const rows = [...new Set([...Object.keys(md.wh), ...actW().map(w => w.id)])].filter(id => W(id)).map(id => finRow(id, ym, md));
  const lines = [['Montér', 'Hodiny', 'Sadzba €/h', 'Fakturácia €', 'Odsúhlasené zrážky €', 'Neodsúhlasené zrážky €', 'Suma na faktúru €', 'Faktúra'].map(q).join(';'),
    ...rows.map(r => [q(r.w.full_name), n(r.h), n(r.rate), n(r.gross), n(r.ap), n(r.pe), n(r.net), q(invOf(r.w.id, ym)?.status || 'chýba')].join(';')), '',
    ['Stavba', 'Hodiny', 'Výnos €', 'Náklady €', 'Marža €'].map(q).join(';'),
    ...Object.entries(md.ph).map(([k, v]) => [q(P(k)?.name || 'Bez stavby'), n(v.h), n(v.rev), n(v.cost), n(v.rev - v.cost)].join(';'))];
  await saveFile(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }), `VORVIX_financie_${ym}.csv`);
}

/* ================= Montéri a náradie ================= */
const teamSeg = on => `<div class="seg" role="group" aria-label="Sekcia" style="margin-bottom:16px"><button data-go="monteri" class="${on === 'm' ? 'on' : ''}">Montéri</button><button data-go="naradie" class="${on === 't' ? 'on' : ''}">Náradie a vybavenie</button></div>`;
V.monteri = () => {
  const all = [...S.workers].sort((a, b) => (b.active - a.active) || a.full_name.localeCompare(b.full_name, 'sk'));
  const tot = {}; S.ts.forEach(d => tot[d.worker_id] = (tot[d.worker_id] || 0) + wkH(d));
  return `${teamSeg('m')}
  <div class="bar"><div><h1>Montéri</h1><div class="sub">${actW().length} aktívnych</div></div><div class="tools"><button class="btn pri" data-a="new-w">+ Pridať montéra</button></div></div>
  ${(() => { const n = needLogin().length; return n ? `<div class="card" style="margin-bottom:14px"><b>${pl(n, 'človek nemá', 'ľudia nemajú', 'ľudí nemá')} prihlásenie do appky</b><div class="muted small" style="margin:4px 0 10px">Jedným ťuknutím vytvorím mená a heslá všetkým naraz a ukážem ti zoznam, ktorý im pošleš SMS-kou.</div><button class="btn pri" data-a="bulk-login">Nastaviť prihlásenie všetkým</button></div>` : ''; })()}
  ${all.length ? `<div class="list">${all.map(w => { const cs = S.certs.filter(c => c.worker_id === w.id).map(certState), bad = cs.filter(s => s === 'exp').length, soon = cs.filter(s => s === 'soon').length;
    return `<button class="item" data-a="edit-w" data-id="${esc(w.id)}" ${w.active ? '' : 'style="opacity:.55"'}><span class="av">${esc(ini(w.full_name))}</span><span class="mid"><b>${esc(w.full_name)}</b><span class="muted small">${esc(w.position || 'Montér')} · ${esc(P(w.project_id)?.name || 'nepridelený')}</span><br>
    ${w.role === 'admin' ? '<span class="chip acc">konateľ</span> ' : ''}${w.can_approve && w.role !== 'admin' ? '<span class="chip acc">schvaľuje</span> ' : ''}${w.user_id ? `<span class="chip ok">prihlásenie: ${esc(w.login || w.email || 'áno')}</span> ` : '<span class="chip warn">bez prihlásenia</span> '}${bad ? `<span class="chip acc">${bad} neplatný doklad</span> ` : ''}${soon ? `<span class="chip warn">${soon} končí čoskoro</span> ` : ''}${w.active ? '' : '<span class="chip">neaktívny</span>'}</span>
    <span class="end"><span class="num">${eur2(w.rate)}</span><div class="muted small">/h · ${fh(tot[w.id] || 0)} h</div></span></button>`; }).join('')}</div>` : '<div class="empty">Zatiaľ žiadni montéri.</div>'}`;
};
async function expired(r) {
  if (r.error?.context?.status !== 401) return false;
  closeM(); await sb.auth.signOut(); showLogin('Prihlásenie vypršalo – prihlás sa znova menom a heslom.'); return true;
}
const needLogin = () => S.workers.filter(w => w.active && (!w.user_id || !w.login));
function bulkLogin() {
  const list = needLogin().sort((a, b) => (a.id === S.me.id) - (b.id === S.me.id));
  ask(`Vytvoriť prihlásenie pre ${pl(list.length, 'človeka', 'ľudí', 'ľudí')}? Heslá uvidíš iba teraz – hneď ich rozpošli alebo si zoznam ulož.`, async () => {
    const out = [], used = new Set(S.workers.map(w => w.login).filter(Boolean));
    toast('Nastavujem prihlásenia…');
    for (const w of list) {
      let login = w.login || suggestLogin(w.full_name), i = 2; const base = login;
      while (used.has(login) && login !== w.login) login = base + i++;
      used.add(login);
      const password = genPassword();
      const r = await sb.functions.invoke('set-login', { body: { worker_id: w.id, login, password } });
      if (await expired(r)) return;
      const err = r.error ? (await r.error.context?.json?.().catch(() => null))?.error || r.error.message : r.data?.error;
      out.push({ w, login, password: err ? '' : password, err });
    }
    try { await refresh(); } catch { } showLogins(out);
  }, 'Vytvoriť');
}
function showLogins(out) {
  const url = location.origin + '/';
  const msg = o => `VORVIX appka: ${url}\nMeno: ${o.login}\nHeslo: ${o.password}\nHeslo si môžeš zmeniť v appke v Profile.`;
  const all = out.filter(o => !o.err).map(o => `${o.w.full_name}\n${msg(o)}`).join('\n\n');
  openM(`${mh('Prihlasovacie údaje', 'Ulož si ich alebo rozpošli hneď – po zatvorení sa už nezobrazia (dajú sa nastaviť nové).')}
   <div class="list">${out.map((o, i) => `<div class="item" style="cursor:default"><span class="av">${esc(ini(o.w.full_name))}</span><span class="mid"><b>${esc(o.w.full_name)}</b><br>
    ${o.err ? `<span class="chip acc">chyba: ${esc(o.err)}</span>` : `<span class="small">Meno: <b>${esc(o.login)}</b><br>Heslo: <b>${esc(o.password)}</b></span>`}</span>
    ${!o.err && o.w.phone ? `<span class="end"><a class="btn sm" href="sms:${esc(o.w.phone.replace(/\s+/g, ''))}?&body=${encodeURIComponent(msg(o))}">SMS</a></span>` : ''}</div>`).join('')}</div>
   <div class="acts"><button class="btn" id="lcopy">Skopírovať všetko</button><span class="sp"></span><button class="btn pri" data-close>Hotovo</button></div>`, m => {
    m.querySelector('#lcopy').onclick = async () => { try { await navigator.clipboard.writeText(all); toast('Skopírované'); } catch { toast('Kopírovanie nefunguje – prepíš si to.'); } };
  });
}
function editWorker(id) {
  const w = id ? { ...W(id) } : { full_name: '', position: 'Montér', phone: '', email: '', rate: '', start_date: ymd(today()), project_id: '', active: true, role: 'monter', can_approve: false, lang: 'sk' };
  const certs = id ? S.certs.filter(c => c.worker_id === id) : [];
  const tools = id ? S.tools.filter(x => x.holder_id === id) : [];
  openM(`${mh(id ? 'Upraviť montéra' : 'Nový montér')}
   <div class="fg"><label class="f">Meno a priezvisko<input id="wn" value="${esc(w.full_name)}" autocomplete="off"></label>
   <label class="f">Pozícia<input id="wr" list="roles" value="${esc(w.position || '')}"></label></div>
   <datalist id="roles"><option>Montér</option><option>Montér / zvárač</option><option>Vorarbeiter</option><option>Zvárač</option><option>Pomocný montér</option></datalist>
   <div class="fg"><label class="f">E-mail (kontakt, nepovinné)<input id="we" type="email" autocomplete="off" value="${esc(w.email || '')}"></label>
   <label class="f">Telefón<input id="wp" type="tel" value="${esc(w.phone || '')}"></label></div>
   <div class="fg"><label class="f">Hodinová sadzba montéra (€/h)<input id="wrt" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(w.rate ?? '')}"></label>
   <label class="f">Začiatok spolupráce<input id="ws" type="date" value="${esc(w.start_date || '')}"></label></div>
   <div class="fg"><label class="f">Aktuálna stavba<select id="wpr"><option value="">— nepridelený —</option>${S.projects.map(p => `<option value="${esc(p.id)}" ${p.id === w.project_id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
   <label class="f">Jazyk appky<select id="wl"><option value="sk" ${w.lang === 'sk' ? 'selected' : ''}>slovenčina</option><option value="cs" ${w.lang === 'cs' ? 'selected' : ''}>čeština</option></select></label></div>
   <div class="fg"><label class="f">Prístup<select id="wro"><option value="monter" ${w.role === 'monter' ? 'selected' : ''}>Montér (iba svoje údaje)</option><option value="admin" ${w.role === 'admin' ? 'selected' : ''}>Konateľ (plný prístup)</option></select></label>
   <label class="chk" style="align-self:end"><input type="checkbox" id="wca" ${w.can_approve ? 'checked' : ''}> Schvaľuje výkazy (Vorarbeiter)</label></div>
   <label class="chk"><input type="checkbox" id="wa" ${w.active ? 'checked' : ''}> Aktívny montér</label>
   ${id ? `<div class="sec"><h3 style="margin-bottom:8px">Prihlásenie do appky</h3>
    <p class="muted small">${w.user_id ? `Prihlasovanie je nastavené${w.login ? ' – meno <b>' + esc(w.login) + '</b>' : ''}. Nové heslo zadaj, iba ak ho chceš zmeniť.` : 'Montér sa zatiaľ nemôže prihlásiť. Nastav mu meno a heslo a povedz mu ich.'}</p>
    <div class="fg"><label class="f">Prihlasovacie meno<input id="wlg" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(w.login || suggestLogin(w.full_name))}"></label>
    <label class="f">${w.user_id ? 'Nové heslo (nepovinné)' : 'Heslo'}<input id="wpw" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="aspoň 6 znakov"></label></div>
    <div class="acts" style="margin-top:0"><button class="btn sm ghost" id="wgen">Vymyslieť heslo</button><span class="sp"></span><button class="btn" id="wlsave">Uložiť prihlásenie</button></div></div>
    <div class="sec"><h3 style="margin-bottom:8px">Doklady a certifikáty</h3>
    ${certs.map(c => `<div class="item" style="margin-bottom:8px"><span class="mid"><b>${esc(c.name)}</b><span class="muted small">${c.valid_until ? 'platí do ' + esc(fdate(c.valid_until)) : 'bez dátumu'}</span>${certState(c) === 'exp' ? ' <span class="chip acc">neplatný</span>' : certState(c) === 'soon' ? ' <span class="chip warn">končí čoskoro</span>' : ''}</span>${c.file_path ? `<button class="btn sm" data-of="documents" data-path="${esc(c.file_path)}">Otvoriť</button>` : ''}<button class="btn ghost sm danger" data-cdel="${esc(c.id)}" aria-label="Zmazať doklad">✕</button></div>`).join('') || '<p class="muted small">Žiadne doklady.</p>'}
    <div class="fg" style="margin-top:8px"><label class="f">Názov<input id="cn" placeholder="napr. A1, VZV, práca vo výškach"></label><label class="f">Platné do<input id="cu" type="date"></label><label class="f">Súbor (nepovinné)<input id="cf" type="file" accept="application/pdf,image/jpeg,image/png,image/webp"></label></div>
    <button class="btn sm" id="cadd">+ Pridať doklad</button>
    <p class="muted small">Appka upozorní 60 dní pred koncom platnosti.</p></div>
    <div class="sec"><h3 style="margin-bottom:8px">Zverené náradie</h3>${tools.map(x => `<div class="row small" style="margin:4px 0"><span style="flex:1">${esc(x.name)}${x.inv_no ? ' · ' + esc(x.inv_no) : ''}</span><span class="muted">${esc(fdate(x.handed_at))}</span></div>`).join('') || '<p class="muted small">Nemá pridelené žiadne náradie.</p>'}</div>` : '<p class="muted small">Doklady pridáš po uložení montéra.</p>'}
   <div class="acts">${id ? '<button class="btn ghost danger" id="wdel">Zmazať</button>' : ''}<span class="sp"></span><button class="btn ghost" data-close>Zrušiť</button><button class="btn pri" id="wsave">Uložiť</button></div>`, m => {
    m.querySelector('#wsave').onclick = e => busyBtn(e.currentTarget, async () => {
      const name = m.querySelector('#wn').value.trim(); if (!name) throw new Error('Zadaj meno.');
      const email = m.querySelector('#we').value.trim().toLowerCase() || null;
      if (id === S.me.id && m.querySelector('#wro').value !== 'admin') throw new Error('Sám sebe nemôžeš odobrať prístup konateľa.');
      const o = { full_name: name, position: m.querySelector('#wr').value.trim(), email, phone: m.querySelector('#wp').value.trim(), rate: Number(m.querySelector('#wrt').value) || 0, start_date: m.querySelector('#ws').value || null, project_id: m.querySelector('#wpr').value || null, lang: m.querySelector('#wl').value, role: m.querySelector('#wro').value, can_approve: m.querySelector('#wca').checked, active: m.querySelector('#wa').checked };
      if (id) await upd('workers', id, o); else await ins('workers', o);
      await refresh(); toast('Montér uložený'); closeM();
    });
    m.querySelector('#wgen')?.addEventListener('click', () => { m.querySelector('#wpw').value = genPassword(); });
    m.querySelector('#wlsave')?.addEventListener('click', e => busyBtn(e.currentTarget, async () => {
      const login = m.querySelector('#wlg').value.trim().toLowerCase(), password = m.querySelector('#wpw').value.trim();
      const r = await sb.functions.invoke('set-login', { body: { worker_id: id, login, password } });
      if (await expired(r)) return;
      let err = r.error ? (await r.error.context?.json?.().catch(() => null))?.error || r.error.message : r.data?.error;
      if (err) throw new Error(err);
      if (id === S.me.id && password) { closeM(); await sb.auth.signOut(); showLogin(`Tvoje heslo je zmenené. Prihlás sa menom ${login} a novým heslom.`); return; }
      await refresh(); toast(password ? `Uložené: ${login} / ${password}` : 'Prihlasovacie meno uložené'); editWorker(id);
    }));
    m.querySelector('#cadd')?.addEventListener('click', e => busyBtn(e.currentTarget, async () => {
      const name = m.querySelector('#cn').value.trim(); if (!name) throw new Error('Zadaj názov dokladu.');
      const f = m.querySelector('#cf').files[0]; let file_path = null;
      if (f) { if (!ALLOWED.test(f.type)) throw new Error('Nahraj PDF, JPG alebo PNG.'); const b = await shrinkImage(f); file_path = await uploadTo('documents', `${id}/${safeName(name)}-${Date.now()}.${extOf(f, b)}`, b); }
      await ins('certificates', { worker_id: id, name, valid_until: m.querySelector('#cu').value || null, file_path });
      await refresh(); editWorker(id);
    }));
    m.querySelectorAll('[data-cdel]').forEach(b => b.onclick = () => ask('Zmazať tento doklad?', () => busyBtn(null, async () => { const c = S.certs.find(x => x.id === b.dataset.cdel); await del('certificates', c.id); if (c.file_path) await removeFile('documents', c.file_path); await refresh(); editWorker(id); })));
    m.querySelector('#wdel')?.addEventListener('click', () => {
      if (id === S.me.id) return toast('Sám seba zmazať nemôžeš.');
      ask(`Zmazať montéra ${w.full_name} aj s jeho výkazmi? Ak už nepracuje, stačí odškrtnúť „Aktívny“.`, () => busyBtn(null, async () => { await del('workers', id); await refresh(); toast('Montér zmazaný'); }));
    });
  });
}

V.naradie = () => {
  const ts = [...S.tools], bad = ts.filter(x => x.state !== 'v poriadku').length;
  const groups = [...actW().map(w => ({ t: w.full_name, ts: ts.filter(x => x.holder_id === w.id) })), { t: 'Sklad / nepridelené', ts: ts.filter(x => !x.holder_id || !W(x.holder_id)) }].filter(g => g.ts.length);
  return `${teamSeg('t')}
  <div class="bar"><div><h1>Náradie a vybavenie</h1><div class="sub">${pl(ts.length, 'položka', 'položky', 'položiek')}${bad ? ` · ${bad} mimo prevádzky` : ''}</div></div><div class="tools"><button class="btn pri" data-a="new-t">+ Pridať náradie</button></div></div>
  ${groups.length ? groups.map(g => `<div class="sec" style="margin-top:18px"><h3 style="margin-bottom:8px">${esc(g.t)} <span class="muted small">· ${g.ts.length}</span></h3><div class="list">${g.ts.map(x => `<button class="item" data-a="edit-t" data-id="${esc(x.id)}"><span class="mid"><b>${esc(x.name)}</b><span class="muted small">${x.inv_no ? 'Inv. č. ' + esc(x.inv_no) : ''}${x.serial ? ' · SN ' + esc(x.serial) : ''}${x.handed_at ? ' · odovzdané ' + esc(fdate(x.handed_at)) : ''}</span></span><span class="chip ${x.state !== 'v poriadku' ? 'acc' : 'ok'}">${esc(x.state)}</span></button>`).join('')}</div></div>`).join('')
    : '<div class="empty">Zatiaľ žiadne náradie.</div>'}`;
};
function editTool(id) {
  const x = id ? { ...S.tools.find(y => y.id === id) } : { name: '', inv_no: '', serial: '', holder_id: '', state: 'v poriadku', handed_at: ymd(today()), note: '' };
  openM(`${mh(id ? 'Upraviť náradie' : 'Nové náradie')}
   <div class="fg"><label class="f">Názov<input id="tn" value="${esc(x.name)}" autocomplete="off"></label><label class="f">Inventárne číslo<input id="ti" value="${esc(x.inv_no || '')}"></label></div>
   <div class="fg"><label class="f">Sériové číslo<input id="tsn" value="${esc(x.serial || '')}"></label><label class="f">Stav<select id="tst">${TSTATES.map(s => `<option ${s === x.state ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
   <div class="fg"><label class="f">Má pridelené<select id="th"><option value="">— sklad —</option>${actW().map(w => `<option value="${esc(w.id)}" ${w.id === x.holder_id ? 'selected' : ''}>${esc(w.full_name)}</option>`).join('')}</select></label><label class="f">Dátum odovzdania<input id="td" type="date" value="${esc(x.handed_at || '')}"></label></div>
   <label class="f">Poznámka<textarea id="tno">${esc(x.note || '')}</textarea></label>
   <div class="acts">${id ? '<button class="btn ghost danger" id="tdel">Zmazať</button>' : ''}<span class="sp"></span><button class="btn ghost" data-close>Zrušiť</button><button class="btn pri" id="tsave">Uložiť</button></div>`, m => {
    m.querySelector('#tsave').onclick = e => busyBtn(e.currentTarget, async () => {
      const name = m.querySelector('#tn').value.trim(); if (!name) throw new Error('Zadaj názov.');
      const holder = m.querySelector('#th').value || null; let handed = m.querySelector('#td').value || null;
      if (holder !== (x.holder_id || null) && handed === (x.handed_at || null)) handed = ymd(today());
      const o = { name, inv_no: m.querySelector('#ti').value.trim(), serial: m.querySelector('#tsn').value.trim(), state: m.querySelector('#tst').value, holder_id: holder, handed_at: handed, note: m.querySelector('#tno').value.trim() };
      if (id) await upd('tools', id, o); else await ins('tools', o);
      await refresh(); toast('Uložené'); closeM();
    });
    m.querySelector('#tdel')?.addEventListener('click', () => ask(`Zmazať ${x.name} z evidencie?`, () => busyBtn(null, async () => { await del('tools', id); await refresh(); })));
  });
}

/* ================= Stavby ================= */
V.stavby = () => {
  const tot = {}; S.ts.forEach(d => tot[d.project_id] = (tot[d.project_id] || 0) + wkH(d));
  const all = [...S.projects].sort((a, b) => (b.active - a.active) || a.name.localeCompare(b.name, 'sk'));
  return `
  <div class="bar"><div><h1>Stavby a projekty</h1><div class="sub">${actP().length} aktívnych</div></div><div class="tools"><button class="btn pri" data-a="new-p">+ Nová stavba</button></div></div>
  ${all.length ? `<div class="grid">${all.map(p => { const ws = actW().filter(w => w.project_id === p.id), ph = S.photos.filter(x => x.project_id === p.id), pr = ph.filter(x => x.kind === 'Problém / vada').length;
    return `<div class="card" style="${p.active ? '' : 'opacity:.55'}">
    <div class="row"><h3 style="flex:1">${esc(p.name)}</h3>${p.active ? '<span class="chip ok">beží</span>' : '<span class="chip">ukončená</span>'}</div>
    <div class="muted small" style="margin:4px 0 10px">${esc(p.client || '')}${p.place ? ' · ' + esc(p.place) : ''}</div>
    <div class="row" style="justify-content:space-between"><span><span class="num" style="font-size:28px">${ws.length}</span> <span class="muted small">montérov</span></span><span><span class="num" style="font-size:28px">${fh(tot[p.id] || 0)}</span> <span class="muted small">h</span></span><span><span class="num" style="font-size:28px">${eur2(p.sell_rate)}</span> <span class="muted small">/h</span></span></div>
    <div class="muted small" style="margin-top:8px">${p.start_date ? fdate(p.start_date) : '?'} – ${p.end_date ? fdate(p.end_date) : 'otvorené'}${p.manager ? ' · Bauleiter ' + esc(p.manager) : ''}</div>
    <div class="acts"><button class="btn sm" data-a="edit-p" data-id="${esc(p.id)}">Upraviť</button><button class="btn sm" data-a="photos" data-id="${esc(p.id)}">Fotky (${ph.length})</button>${pr ? `<span class="chip acc" style="align-self:center">${pr} problém</span>` : ''}</div></div>`; }).join('')}</div>` : '<div class="empty">Zatiaľ žiadne stavby.</div>'}`;
};
function editProject(id) {
  const p = id ? { ...P(id) } : { name: '', client: '', place: '', contact: '', manager: '', start_date: ymd(today()), end_date: '', sell_rate: '', active: true };
  const assigned = new Set(S.workers.filter(w => id && w.project_id === id).map(w => w.id));
  openM(`${mh(id ? 'Upraviť stavbu' : 'Nová stavba')}
   <label class="f" style="margin-bottom:12px">Názov projektu<input id="pn" value="${esc(p.name)}" autocomplete="off"></label>
   <div class="fg"><label class="f">Klient (Auftraggeber)<input id="pc" value="${esc(p.client || '')}"></label><label class="f">Miesto realizácie<input id="pl" value="${esc(p.place || '')}"></label></div>
   <div class="fg"><label class="f">Kontaktná osoba<input id="pk" value="${esc(p.contact || '')}"></label><label class="f">Bauleiter<input id="pm" value="${esc(p.manager || '')}"></label></div>
   <div class="fg"><label class="f">Začiatok<input id="ps" type="date" value="${esc(p.start_date || '')}"></label><label class="f">Koniec<input id="pe" type="date" value="${esc(p.end_date || '')}"></label><label class="f">Predajná sadzba (€/h)<input id="pr" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(p.sell_rate ?? '')}"></label></div>
   <label class="chk"><input type="checkbox" id="pa" ${p.active ? 'checked' : ''}> Stavba beží</label>
   <div class="sec"><h3 style="margin-bottom:6px">Pridelení montéri</h3>${actW().map(w => `<label class="chk"><input type="checkbox" data-w="${esc(w.id)}" ${assigned.has(w.id) ? 'checked' : ''}> ${esc(w.full_name)} <span class="muted small">${w.project_id && w.project_id !== id ? '· teraz ' + esc(P(w.project_id)?.name || '') : ''}</span></label>`).join('')}</div>
   <div class="acts">${id ? '<button class="btn ghost danger" id="pdel">Zmazať</button>' : ''}<span class="sp"></span><button class="btn ghost" data-close>Zrušiť</button><button class="btn pri" id="psave">Uložiť</button></div>`, m => {
    m.querySelector('#psave').onclick = e => busyBtn(e.currentTarget, async () => {
      const name = m.querySelector('#pn').value.trim(); if (!name) throw new Error('Zadaj názov stavby.');
      const o = { name, client: m.querySelector('#pc').value.trim(), place: m.querySelector('#pl').value.trim(), contact: m.querySelector('#pk').value.trim(), manager: m.querySelector('#pm').value.trim(), start_date: m.querySelector('#ps').value || null, end_date: m.querySelector('#pe').value || null, sell_rate: Number(m.querySelector('#pr').value) || 0, active: m.querySelector('#pa').checked };
      const pid = id ? (await upd('projects', id, o), id) : (await ins('projects', o)).id;
      for (const c of m.querySelectorAll('[data-w]')) { const w = W(c.dataset.w), on = c.checked, has = w.project_id === pid; if (on !== has) await upd('workers', w.id, { project_id: on ? pid : null }); }
      await refresh(); toast('Stavba uložená'); closeM();
    });
    m.querySelector('#pdel')?.addEventListener('click', () => ask(`Zmazať stavbu ${p.name}? Zmažú sa aj jej fotky. Ak je hotová, stačí odškrtnúť „Stavba beží“.`, () => busyBtn(null, async () => { await del('projects', id); await refresh(); })));
  });
}
