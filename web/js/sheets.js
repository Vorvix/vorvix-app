/* VORVIX – Stundenzettel (individuálny a súhrnný), podpisy a PDF */

const COMPANY = {
  name: 'VORVIX, s. r. o.',
  lines: ['VORVIX, s. r. o. · Bitarová 256 · 010 04 Bitarová · Slowakei', 'USt-IdNr.: SK2121269579 · Steuernummer: 214/637/08379', 'Firmenregisternummer: 53090349 · info@vorvix.eu · vorvix.eu'],
  register: 'Handelsregister Bezirksgericht Žilina, Abt. Sro, Nr. 74956/L'
};


function szData() {
  const k = S.ui.wk, pid = S.ui.szP && P(S.ui.szP) ? S.ui.szP : (actP()[0]?.id || S.projects[0]?.id || ''); S.ui.szP = pid;
  const docs = S.ts.filter(d => d.iso_year === k.y && d.iso_week === k.w && d.project_id === pid && wkH(d) > 0)
    .sort((a, b) => String(W(a.worker_id)?.full_name).localeCompare(W(b.worker_id)?.full_name, 'sk'));
  const sh = S.signoffs.find(x => x.project_id === pid && x.iso_year === k.y && x.iso_week === k.w) || {};
  return { k, pid, p: P(pid), docs, sh };
}
function sheetHead(title, k, p) {
  return `<div class="sh"><div class="brand"><div><img src="img/logo-dark.png" alt="VORVIX Stahlmontagen">${COMPANY.lines.map(l => `<small>${esc(l)}</small>`).join('')}</div></div><div class="ttl"><b>${title}</b>KW ${k.w} / ${k.y}</div></div>
  <div class="meta"><div><span>Projekt:</span> <b>${esc(p?.name || '')}</b></div><div><span>Zeitraum:</span> ${wRange(k)}</div><div><span>Auftraggeber:</span> ${esc(p?.client || '')}</div><div><span>Einsatzort:</span> ${esc(p?.place || '')}</div>${p?.manager ? `<div><span>Bauleiter:</span> ${esc(p.manager)}</div>` : ''}</div>`;
}
const sheetFoot = (k, i, n) => `<div class="foot"><span>${esc(COMPANY.name)} · ${esc(COMPANY.register)} · Erstellt am ${today().toLocaleDateString('de-DE')}</span><span>KW ${k.w}/${k.y}${n > 1 ? ` · Seite ${i + 1}/${n}` : ''}</span></div>`;
const deDate = s => s ? new Date(s).toLocaleDateString('de-DE') : '';

function sheetInd(d, z, i, n) {
  const w = W(d.worker_id), mon = weekMon(z.k.y, z.k.w), days = tsDays(d), h = wkH(d), ap = d.approved_by ? W(d.approved_by) : null;
  const rows = [0, 1, 2, 3, 4, 5, 6].map(j => { const x = days[j] || {}, hh = dh(x); return `<tr><td>${DDE[j]}</td><td>${addD(mon, j).toLocaleDateString('de-DE')}</td><td class="c">${hh ? esc(x.from) : ''}</td><td class="c">${hh ? esc(x.to) : ''}</td><td class="c">${hh ? esc(x.pause || 0) : ''}</td><td class="r">${hh ? fhDE(hh) : '–'}</td></tr>`; }).join('');
  return `<div class="sheet">${sheetHead('STUNDENZETTEL', z.k, z.p)}
  <div class="meta"><div><span>Mitarbeiter:</span> <b>${esc(w?.full_name || '')}</b></div><div><span>Tätigkeit:</span> ${esc(w?.position || 'Montage')}</div></div>
  <table><thead><tr><th>Tag</th><th>Datum</th><th class="c">Beginn</th><th class="c">Ende</th><th class="c">Pause (Min.)</th><th class="r">Stunden</th></tr></thead><tbody>${rows}</tbody>
  <tfoot><tr><td colspan="5">Gesamtstunden</td><td class="r">${fhDE(h)}</td></tr></tfoot></table>
  ${d.note ? `<p><b>Bemerkung:</b> ${esc(d.note)}</p>` : ''}
  ${d.approved_at ? `<p style="margin-top:8px"><b>Geprüft und freigegeben (Vorarbeiter):</b> ${esc(ap?.full_name || '')} · ${deDate(d.approved_at)}</p>` : ''}
  <div class="sigs"><div class="sig">${d.signature ? `<img src="${esc(d.signature)}" alt="">` : ''}Unterschrift Mitarbeiter${d.signed_at ? ' · ' + deDate(d.signed_at) : ''}</div>
  <div class="sig">${z.sh.client_signature ? `<img src="${esc(z.sh.client_signature)}" alt="">` : ''}Unterschrift Auftraggeber / Bauleiter${z.sh.client_name ? ' · ' + esc(z.sh.client_name) : ''}</div></div>
  ${sheetFoot(z.k, i, n)}</div>`;
}
function sheetSum(z) {
  const mon = weekMon(z.k.y, z.k.w), col = [0, 0, 0, 0, 0, 0, 0], pcol = [0, 0, 0, 0, 0, 0, 0]; let all = 0, pall = 0;
  const rows = z.docs.map((d, n) => { const w = W(d.worker_id), days = tsDays(d); let s = 0, ps = 0;
    const c = [0, 1, 2, 3, 4, 5, 6].map(j => { const x = days[j] || {}, h = dh(x), pm = h ? Number(x.pause || 0) : 0; col[j] += h; s += h; pcol[j] += pm; ps += pm;
      return `<td class="r">${h ? `${fhDE(h)}<br><small class="pz">${esc(x.from)}–${esc(x.to)} · P ${pm}′</small>` : '–'}</td>`; }).join(''); all += s; pall += ps;
    return `<tr><td>${n + 1}</td><td>${esc(w?.full_name || '')}</td>${c}<td class="r">${fhDE(ps / 60)}</td><td class="r"><b>${fhDE(s)}</b></td><td class="c">${d.signed_at ? '✓' : '–'} / ${d.approved_at ? '✓' : '–'}</td></tr>`; }).join('');
  return `<div class="sheet land">${sheetHead('SAMMEL-STUNDENZETTEL', z.k, z.p)}
  <table><thead><tr><th>Nr.</th><th>Mitarbeiter</th>${DDE.map((x, j) => `<th class="r">${x} ${dm(addD(mon, j))}</th>`).join('')}<th class="r">Pausen (Std.)</th><th class="r">Arbeitszeit (Std.)</th><th class="c">Unterschr. / Geprüft</th></tr></thead><tbody>${rows}</tbody>
  <tfoot><tr><td></td><td>Summe (${z.docs.length} Mitarbeiter)</td>${col.map((h, j) => `<td class="r">${fhDE(h)}${pcol[j] ? `<br><small class="pz">P ${fhDE(pcol[j] / 60)} Std.</small>` : ''}</td>`).join('')}<td class="r">${fhDE(pall / 60)}</td><td class="r">${fhDE(all)}</td><td></td></tr></tfoot></table>
  <p class="pznote">Arbeitszeit = Beginn bis Ende abzüglich Pause. P = Pause in Minuten.</p>
  <div class="sigs"><div class="sig">${z.sh.vorvix_signature ? `<img src="${esc(z.sh.vorvix_signature)}" alt="">` : ''}Auftragnehmer: ${esc(COMPANY.name)}${z.sh.vorvix_signed_at ? ' · ' + deDate(z.sh.vorvix_signed_at) : ''}</div>
  <div class="sig">${z.sh.client_signature ? `<img src="${esc(z.sh.client_signature)}" alt="">` : ''}Auftraggeber / Bauleiter${z.sh.client_name ? ' · ' + esc(z.sh.client_name) : ''}${z.sh.client_signed_at ? ' · ' + deDate(z.sh.client_signed_at) : ''}</div></div>
  ${sheetFoot(z.k, 0, 1)}</div>`;
}

V.stundenzettel = () => {
  const z = szData(), ind = S.ui.szT === 'ind';
  const uns = z.docs.filter(d => !d.signed_at).length, nap = z.docs.filter(d => d.signed_at && !d.approved_at).length;
  const sheets = z.docs.length ? (ind ? z.docs.map((d, i) => sheetInd(d, z, i, z.docs.length)).join('') : sheetSum(z)) : '';
  return `
  <div class="bar"><div><h1>Stundenzettel</h1><div class="sub">Dokument v nemčine na podpis klientovi</div></div><div class="tools">${wkSwitch()}</div></div>
  <div class="row" style="margin-bottom:6px">
   <label class="f" style="flex:1 1 220px">Stavba<select id="szp">${S.projects.map(p => `<option value="${esc(p.id)}" ${p.id === z.pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('') || '<option>Žiadne stavby</option>'}</select></label>
   <div class="seg" role="group" aria-label="Typ dokumentu" style="align-self:flex-end"><button data-a="szt" data-t="ind" class="${ind ? 'on' : ''}">Individuálny</button><button data-a="szt" data-t="sum" class="${ind ? '' : 'on'}">Súhrnný</button></div>
  </div>
  ${z.docs.length ? `
  <div class="row" style="margin-top:10px">
   <span class="chip">${pl(z.docs.length, 'montér', 'montéri', 'montérov')}</span><span class="chip">${fh(z.docs.reduce((s, d) => s + wkH(d), 0))} h</span>
   ${uns ? `<span class="chip warn">${uns} nepodpísaných</span>` : '<span class="chip ok">Všetci montéri podpísali</span>'}
   ${nap ? `<span class="chip acc">${nap} čaká na schválenie</span>` : uns ? '' : '<span class="chip ok">Vedúci schválil</span>'}
   ${z.sh.scan_path ? '<span class="chip ok">Podpísaný originál nahraný</span>' : z.sh.client_signature ? '<span class="chip ok">Klient podpísal v appke</span>' : '<span class="chip">Čaká na podpis klienta</span>'}
  </div>
  <div class="acts"><button class="btn pri" data-a="pdf">Stiahnuť PDF</button>${ind ? '' : '<button class="btn" data-a="sign-v">Podpis VORVIX</button>'}<button class="btn ghost" data-a="sign-c">Podpis klienta v appke</button></div>
  <div class="card" style="margin-top:14px"><h3 style="margin-bottom:6px">Podpísaný originál od klienta</h3>
   ${z.sh.scan_path ? `<div class="item" style="background:var(--pan2)"><span class="av">${/\.pdf$/i.test(z.sh.scan_path) ? 'PDF' : 'IMG'}</span><span class="mid"><b>${esc(z.sh.scan_path.split('/').pop())}</b></span><button class="btn sm" data-of="scans" data-path="${esc(z.sh.scan_path)}">Otvoriť</button></div><div class="acts"><button class="btn sm ghost danger" data-a="scan-del">Odstrániť sken</button></div>`
    : `<p class="muted small">Stiahni PDF, vytlač, daj podpísať Bauleiterovi a nahraj sken alebo fotku späť.</p><div class="row"><input type="file" id="scanf" accept="application/pdf,image/jpeg,image/png,image/webp" style="flex:1 1 200px"><button class="btn" data-a="scan-up">Nahrať podpísaný sken</button></div>`}
  </div>
  <div class="sheetwrap" id="sw"><div class="sheetscale" id="ss">${sheets}</div></div>`
    : `<div class="empty" style="margin-top:14px">Pre túto stavbu nie sú v KW ${z.k.w} zapísané žiadne hodiny.</div>`}`;
};
function scaleSheets() {
  const sw = $('#sw'), ss = $('#ss'); if (!sw || !ss) return; const s = ss.firstElementChild; if (!s) return;
  const k = Math.min(1, (sw.clientWidth - 24) / s.offsetWidth); ss.style.transform = `scale(${k})`; ss.style.height = '0'; sw.style.height = (ss.scrollHeight * k + 24) + 'px';
}
const swRO = new ResizeObserver(() => scaleSheets());

async function saveSignoff(patch) {
  const z = szData();
  const row = { project_id: z.pid, iso_year: z.k.y, iso_week: z.k.w, ...patch };
  await upsert('sheet_signoffs', row, 'project_id,iso_year,iso_week');
}
function signSheet(kind) {
  const z = szData(), has = kind === 'v' ? z.sh.vorvix_signature : z.sh.client_signature;
  openM(`${mh(kind === 'v' ? 'Podpis VORVIX' : 'Podpis klienta', `${esc(z.p?.name || '')} · KW ${z.k.w}/${z.k.y}`)}
   ${kind === 'c' ? `<label class="f" style="margin-bottom:12px">Meno podpisujúceho (Bauleiter)<input id="cn" autocomplete="off" value="${esc(z.sh.client_name || z.p?.manager || '')}"></label>` : ''}
   ${padHTML('sp', kind === 'v' ? 'Podpis zodpovednej osoby VORVIX' : 'Unterschrift Auftraggeber')}
   <div class="acts"><button class="btn sm ghost" id="spc">Vymazať</button>${has ? '<button class="btn sm ghost danger" id="spr">Odstrániť uložený podpis</button>' : ''}<span class="sp"></span><button class="btn pri" id="sps">Uložiť podpis</button></div>`, m => {
    const sp = sigPad(m.querySelector('#sp')); m.querySelector('#spc').onclick = () => sp.clear();
    m.querySelector('#spr')?.addEventListener('click', e => busyBtn(e.currentTarget, async () => { await saveSignoff(kind === 'v' ? { vorvix_signature: null, vorvix_signed_at: null } : { client_signature: null, client_signed_at: null }); await refresh(); closeM(); }));
    m.querySelector('#sps').onclick = e => busyBtn(e.currentTarget, async () => {
      if (sp.empty()) throw new Error('Najprv sa podpíš prstom.');
      const now = new Date().toISOString();
      await saveSignoff(kind === 'v' ? { vorvix_signature: sp.png(), vorvix_signed_at: now } : { client_signature: sp.png(), client_signed_at: now, client_name: m.querySelector('#cn').value.trim() });
      await refresh(); toast('Podpis uložený'); closeM();
    });
  });
}
async function scanUpload(btn) {
  await busyBtn(btn, async () => {
    const f = $('#scanf')?.files[0]; if (!f) throw new Error('Vyber súbor so skenom.'); if (!ALLOWED.test(f.type)) throw new Error('Nahraj PDF, JPG alebo PNG.');
    const z = szData(), b = await shrinkImage(f, 2400), path = `${z.pid}/KW${pad(z.k.w)}-${z.k.y}-${Date.now()}.${extOf(f, b)}`;
    await uploadTo('scans', path, b); await saveSignoff({ scan_path: path }); await refresh(); toast('Podpísaný sken uložený');
  });
}
function scanDelete() {
  const z = szData();
  ask('Odstrániť nahraný sken? Súbor sa natrvalo zmaže.', () => busyBtn(null, async () => { const p = z.sh.scan_path; await saveSignoff({ scan_path: null }); if (p) await removeFile('scans', p); await refresh(); }));
}
async function makePDF(btn) {
  const z = szData(); if (!z.docs.length) return;
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Pripravujem PDF…';
  try {
    const ind = S.ui.szT === 'ind', land = !ind;
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-20000px;top:0';
    box.innerHTML = ind ? z.docs.map((d, i) => sheetInd(d, z, i, z.docs.length)).join('') : sheetSum(z); document.body.append(box);
    const pdf = new window.jspdf.jsPDF({ orientation: land ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
    const pw = land ? 297 : 210, ph = land ? 210 : 297; let first = true;
    for (const el of box.querySelectorAll('.sheet')) {
      el.style.marginTop = '0';
      const c = await window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff' });
      const r = Math.min(pw / c.width, ph / c.height), w = c.width * r, h = c.height * r;
      if (!first) pdf.addPage(); first = false; pdf.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', (pw - w) / 2, 0, w, h);
    }
    box.remove();
    await saveFile(pdf.output('blob'), `Stundenzettel_${ind ? 'Einzel' : 'Sammel'}_KW${pad(z.k.w)}_${z.k.y}_${safeName(z.p?.name || 'Projekt')}.pdf`);
  } catch (e) { console.error(e); toast('PDF sa nepodarilo vytvoriť.'); }
  finally { btn.disabled = false; btn.textContent = old; }
}
