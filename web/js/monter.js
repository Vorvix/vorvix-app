/* VORVIX – obrazovky montéra (SK / CS) a fotodokumentácia */

/* ---------- moje hodiny ---------- */
V.moje = () => {
  const me = S.me, cur = isoWeek(today());
  const weeks = [], st = me.start_date ? pd(me.start_date) : null;
  for (let i = 0; i < 12 && weeks.length < 8; i++) { const k = shiftW(cur, -i); if (st && addD(weekMon(k.y, k.w), 6) < st) break; weeks.push(k); }
  return `
  <div class="bar"><div><h1>${esc(t('my_hours'))}</h1><div class="sub">${esc(P(me.project_id)?.name || '')}</div></div></div>
  <div class="list">${weeks.map((k, i) => { const ts = tsOf(me.id, k), h = wkH(ts);
    return `<button class="item${i === 0 ? ' cur' : ''}" data-a="my-wk" data-y="${k.y}" data-w="${k.w}"><span class="av">${k.w}</span><span class="mid"><b>KW ${k.w}</b><span class="muted small">${wRange(k)}</span><br>${stChip(ts, h)}</span><span class="end"><span class="num">${fh(h)}</span><div class="muted small">${esc(t('hours'))}</div></span></button>`; }).join('')}</div>
  <p class="muted small" style="margin-top:14px">${esc(t('flow'))}</p>
  ${(() => { const ym = S.ui.ym, r = finRow(me.id, ym, monthData(ym)), inv = invOf(me.id, ym);
    return `<div class="sec"><div class="bar" style="margin-bottom:6px"><div><h2>${esc(t('invoice'))}</h2><div class="sub">${esc(t('worked'))}: ${fh(r.h)} h · ${esc(t('to_invoice'))}: ${eur2(r.net)}</div></div><div class="tools"><div class="sw"><button data-a="ym" data-n="-1" aria-label="‹">‹</button><span>${esc(ymLabel(ym))}</span><button data-a="ym" data-n="1" aria-label="›">›</button></div></div></div>
    ${invSection(me, ym, r, inv).replace(/^<div class="sec"><h2[^>]*>[^<]*<\/h2>/, '<div>')}</div>`; })()}`;
};

/* ---------- moje financie ---------- */
V.peniaze = () => {
  const me = S.me, ym = S.ui.ym, r = finRow(me.id, ym, monthData(ym)), inv = invOf(me.id, ym);
  const kindTxt = s => s;
  return `
  <div class="bar"><div><h1>${esc(t('money_title'))}</h1></div><div class="tools"><div class="sw"><button data-a="ym" data-n="-1" aria-label="‹">‹</button><span>${esc(ymLabel(ym))}</span><button data-a="ym" data-n="1" aria-label="›">›</button></div></div></div>
  <div class="card"><table class="tbl"><tbody>
   <tr><td>${esc(t('worked'))}</td><td class="r">${fh(r.h)} h</td></tr>
   <tr><td>${esc(t('rate'))}</td><td class="r">${eur2(r.rate)}</td></tr>
   <tr><td><b>${esc(t('gross'))}</b></td><td class="r"><b>${eur2(r.gross)}</b></td></tr>
   ${r.ds.map(x => `<tr><td><b>${esc(kindTxt(x.type))}</b> · ${esc(fdate(x.ded_date))}${x.description ? `<br><span class="muted small">${esc(x.description)}</span>` : ''}${x.approved ? '' : `<br><span class="chip warn">${esc(t('pending_ded'))}</span>`}</td><td class="r">−${eur2(x.amount)}</td></tr>`).join('') || `<tr><td colspan="2" class="muted small">${esc(t('no_ded'))}</td></tr>`}
  </tbody><tfoot><tr><td>${esc(t('to_invoice'))}</td><td class="r num" style="font-size:30px">${eur2(r.net)}</td></tr></tfoot></table></div>
  ${invSection(me, ym, r, inv)}
`;
};
function invSection(me, ym, r, inv) {
  return `<div class="sec"><h2 style="margin-bottom:10px">${esc(t('invoice'))}</h2>
   ${inv ? `<div class="item"><span class="av">${/\.pdf$/i.test(inv.file_path) ? 'PDF' : 'IMG'}</span><span class="mid"><b>${esc(inv.file_path.split('/').pop())}</b><span class="muted small">${esc(fdt(inv.uploaded_at))}</span></span><button class="btn sm" data-of="invoices" data-path="${esc(inv.file_path)}">${esc(t('open'))}</button></div>
    <p><span class="chip ${inv.status === 'prijatá' ? 'warn' : 'ok'}">${esc(t('inv_status'))}: ${esc(inv.status)}</span> ${invDiff(inv, r.net) ? `<span class="chip acc">${esc(t('inv_diff'))}</span>` : inv.amount ? `<span class="chip ok">${esc(t('inv_ok'))}</span>` : ''}</p>` : ''}
   ${!inv || inv.status === 'prijatá' ? `<div class="card"><div class="fg"><label class="f">${esc(t('inv_file'))}<input id="ifile" type="file" accept="application/pdf,image/jpeg,image/png,image/webp"></label>
    <label class="f">${esc(t('inv_amount'))}<input id="iamt" type="number" min="0" step="0.01" inputmode="decimal" placeholder="${esc(r.net.toFixed(2))}" value="${esc(inv?.amount ?? '')}"></label></div>
    <div class="acts" style="margin-top:0"><span class="sp"></span><button class="btn pri" data-a="my-inv">${esc(inv ? t('inv_replace') : t('inv_upload'))}</button></div></div>` : ''}
  </div>`;
}
async function myInvoice(btn) {
  await busyBtn(btn, async () => {
    const f = $('#ifile').files[0]; if (!f) throw new Error(t('choose_file')); if (!ALLOWED.test(f.type)) throw new Error(t('bad_type'));
    const ym = S.ui.ym, b = await shrinkImage(f), path = `${S.me.id}/faktura-${ym}-${Date.now()}.${extOf(f, b)}`;
    await uploadTo('invoices', path, b);
    const row = { worker_id: S.me.id, period: ym, file_path: path, amount: Number($('#iamt').value) || null, status: 'prijatá', uploaded_at: new Date().toISOString() };
    const old = invOf(S.me.id, ym);
    if (old) await upd('invoices', old.id, row); else await ins('invoices', row);
    await refresh(); toast(t('inv_uploaded'));
  });
}

/* ---------- fotky ---------- */
V.fotky = () => {
  const pid = S.me.project_id || actP()[0]?.id;
  return `<div class="bar"><div><h1>${esc(t('photos_title'))}</h1><div class="sub">${esc(P(pid)?.name || '')}</div></div></div><div id="phbox" data-pid="${esc(pid || '')}"></div>`;
};
async function renderPhotos(box, pid, filter = '') {
  if (!pid) { box.innerHTML = `<div class="empty">${esc(t('photos_none'))}</div>`; return; }
  const all = S.photos.filter(x => x.project_id === pid), list = filter ? all.filter(x => x.kind === filter) : all;
  const kName = k => t((PKINDS.find(x => x[0] === k) || [0, 'k_progress'])[1]);
  box.innerHTML = `<div class="card" style="margin-bottom:14px"><div class="fg"><label class="f">${esc(t('photos_add'))}<input id="phf" type="file" accept="image/jpeg,image/png,image/webp" multiple></label>
    <label class="f">${esc(t('photos_kind'))}<select id="phk">${PKINDS.map(([v, k]) => `<option value="${esc(v)}">${esc(t(k))}</option>`).join('')}</select></label></div>
    <label class="f">${esc(t('photos_desc'))}<input id="phd"></label>
    <div class="acts"><span class="sp"></span><button class="btn pri" id="phup">${esc(t('upload'))}</button></div></div>
   <div class="seg" style="margin-bottom:12px;flex-wrap:wrap"><button data-pf="" class="${filter ? '' : 'on'}">${esc(t('all'))} (${all.length})</button>${PKINDS.map(([v, k]) => `<button data-pf="${esc(v)}" class="${filter === v ? 'on' : ''}">${esc(t(k))} (${all.filter(x => x.kind === v).length})</button>`).join('')}</div>
   ${list.length ? `<div class="phgrid">${list.map(x => `<figure><button class="phimg" data-of="photos" data-path="${esc(x.file_path)}"><img data-src="${esc(x.file_path)}" alt="${esc(x.description || x.kind)}" loading="lazy"></button>
    <figcaption><span class="chip ${x.kind === 'Problém / vada' ? 'acc' : ''}">${esc(kName(x.kind))}</span><b>${esc(x.description || '')}</b><span class="muted small">${esc(fdate(x.created_at))}${x.taken_by && W(x.taken_by) ? ' · ' + esc(W(x.taken_by).full_name) : ''}</span>${S.isAdmin ? `<button class="btn ghost sm danger" data-phd="${esc(x.id)}">${esc(t('delete'))}</button>` : ''}</figcaption></figure>`).join('')}</div>` : `<div class="empty">${esc(t('photos_none'))}</div>`}`;
  box.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => renderPhotos(box, pid, b.dataset.pf));
  box.querySelectorAll('[data-phd]').forEach(b => b.onclick = () => { const x = S.photos.find(y => y.id === b.dataset.phd);
    ask(t('delete') + '?', () => busyBtn(null, async () => { await del('photos', x.id); await removeFile('photos', x.file_path); await refresh(); renderPhotos(box, pid, filter); })); });
  box.querySelector('#phup').onclick = e => busyBtn(e.currentTarget, async () => {
    const fs = [...box.querySelector('#phf').files]; if (!fs.length) throw new Error(t('choose_file'));
    const kind = box.querySelector('#phk').value, desc = box.querySelector('#phd').value.trim(), b = e.currentTarget; let n = 0;
    for (const f of fs) {
      if (!/^image\//.test(f.type)) continue;
      b.textContent = `${t('uploading')} ${n + 1}/${fs.length}`;
      const img = await shrinkImage(f), path = `${S.me.id}/${pid}/${uid()}.jpg`;
      await uploadTo('photos', path, img);
      await ins('photos', { project_id: pid, file_path: path, kind, description: desc, taken_by: S.me.id }); n++;
    }
    await refresh(); toast(`${t('photos_done')}: ${n}`); renderPhotos(box, pid, filter);
  });
  const imgs = [...box.querySelectorAll('img[data-src]')];
  if (imgs.length) { const urls = await signedUrls('photos', imgs.map(i => i.dataset.src)); imgs.forEach(i => { if (urls[i.dataset.src]) i.src = urls[i.dataset.src]; }); }
}
function photosModal(pid) {
  const p = P(pid); if (!p) return;
  openM(`${mh(esc(t('photos_title')), esc(p.name))}<div id="phm"></div>`, m => renderPhotos(m.querySelector('#phm'), pid));
}

/* ---------- profil ---------- */
V.ja = () => {
  const me = S.me, certs = S.certs.filter(c => c.worker_id === me.id), tools = S.tools.filter(x => x.holder_id === me.id);
  const st = c => { const s = certState(c); return s === 'exp' ? `<span class="chip acc">${esc(t('expired'))}</span>` : s === 'soon' ? `<span class="chip warn">${esc(t('expires'))}</span>` : s === 'ok' ? `<span class="chip ok">${esc(t('valid'))}</span>` : ''; };
  return `
  <div class="bar"><div><h1>${esc(me.full_name)}</h1><div class="sub">${esc(me.position || '')}</div></div></div>
  <div class="card"><table class="tbl"><tbody>
   <tr><td>${esc(t('my_login'))}</td><td class="r">${esc(me.login || me.email || '')}</td></tr>
   <tr><td>${esc(t('phone'))}</td><td class="r">${esc(me.phone || '')}</td></tr>
   <tr><td>${esc(t('project'))}</td><td class="r">${esc(P(me.project_id)?.name || '')}</td></tr>
   <tr><td>${esc(t('since'))}</td><td class="r">${esc(fdate(me.start_date))}</td></tr>
  </tbody></table>
  <div class="row" style="margin-top:12px"><span class="muted small" style="flex:1">${esc(t('lang'))}</span><div class="seg"><button data-lang="sk" class="${LANG === 'sk' ? 'on' : ''}">SK</button><button data-lang="cs" class="${LANG === 'cs' ? 'on' : ''}">CZ</button></div></div></div>
  <div class="sec"><h2 style="margin-bottom:10px">${esc(t('certs'))}</h2>
   ${certs.map(c => `<div class="item" style="margin-bottom:8px"><span class="mid"><b>${esc(c.name)}</b><span class="muted small">${c.valid_until ? esc(t('cert_until')) + ' ' + esc(fdate(c.valid_until)) : ''}</span> ${st(c)}</span>${c.file_path ? `<button class="btn sm" data-of="documents" data-path="${esc(c.file_path)}">${esc(t('open'))}</button>` : ''}</div>`).join('') || `<p class="muted small">${esc(t('cert_none'))}</p>`}
   <div class="card" style="margin-top:10px"><div class="fg"><label class="f">${esc(t('cert_name'))}<input id="cn" placeholder="A1, VZV…"></label><label class="f">${esc(t('cert_until'))}<input id="cu" type="date"></label></div>
   <label class="f">${esc(t('cert_file'))}<input id="cf" type="file" accept="application/pdf,image/jpeg,image/png,image/webp"></label>
   <div class="acts"><span class="sp"></span><button class="btn pri" data-a="my-cert">${esc(t('cert_add'))}</button></div></div>
  </div>
  <div class="sec"><h2 style="margin-bottom:10px">${esc(t('tools'))}</h2>
   ${tools.map(x => `<div class="item" style="margin-bottom:8px"><span class="mid"><b>${esc(x.name)}</b><span class="muted small">${x.inv_no ? esc(x.inv_no) + ' · ' : ''}${esc(fdate(x.handed_at))}</span></span></div>`).join('') || `<p class="muted small">${esc(t('tools_none'))}</p>`}
  </div>
  <div class="sec"><h2 style="margin-bottom:10px">${esc(t('pw_title'))}</h2><div class="card"><div class="fg"><label class="f">${esc(t('pw_new'))}<input id="pw1" type="password" autocomplete="new-password"></label><label class="f">${esc(t('pw_again'))}<input id="pw2" type="password" autocomplete="new-password"></label></div>
   <div class="acts" style="margin-top:0"><span class="sp"></span><button class="btn" data-a="my-pw">${esc(t('pw_save'))}</button></div></div></div>
  ${S.me.role === 'admin' && !S.preview ? '<div class="acts" style="margin-top:24px"><button class="btn" data-a="preview-on">Pozrieť appku ako montér</button></div>' : ''}
  <div class="acts" style="margin-top:24px"><button class="btn" data-a="logout">${esc(t('logout'))}</button></div>`;
};
async function myPassword(btn) {
  await busyBtn(btn, async () => {
    const a = $('#pw1').value, b = $('#pw2').value;
    if (a.length < 6) throw new Error(t('pw_short')); if (a !== b) throw new Error(t('pw_mismatch'));
    const r = await sb.auth.updateUser({ password: a }); if (r.error) throw r.error;
    $('#pw1').value = $('#pw2').value = ''; toast(t('pw_ok')); btn.disabled = false;
  });
}
async function myCert(btn) {
  await busyBtn(btn, async () => {
    const name = $('#cn').value.trim(); if (!name) throw new Error(t('cert_name') + '?');
    const f = $('#cf').files[0]; let file_path = null;
    if (f) { if (!ALLOWED.test(f.type)) throw new Error(t('bad_type')); const b = await shrinkImage(f); file_path = await uploadTo('documents', `${S.me.id}/${safeName(name)}-${Date.now()}.${extOf(f, b)}`, b); }
    await ins('certificates', { worker_id: S.me.id, name, valid_until: $('#cu').value || null, file_path });
    await refresh(); toast(t('saved'));
  });
}
