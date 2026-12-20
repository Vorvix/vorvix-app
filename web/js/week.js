/* VORVIX – týždenný výkaz (spoločný pre montéra aj vedenie) */

function stChip(ts, h, own = true) {
  if (ts?.approved_at) return `<span class="chip ok">✓ ${esc(t('st_approved'))}</span>`;
  if (ts?.signed_at) return `<span class="chip acc">${esc(t('st_signed'))}</span>`;
  if (h) return `<span class="chip warn">${esc(own ? t('st_tosign') : 'Čaká na podpis montéra')}</span>`;
  return `<span class="chip">${esc(t('st_empty'))}</span>`;
}

function editWeek(workerId, k0) {
  const k = { ...(k0 || S.ui.wk) }, w = W(workerId); if (!w) return;
  const ts = tsOf(workerId, k), days = tsDays(ts);
  let projectId = ts ? ts.project_id : w.project_id, note = ts?.note || '';
  const own = workerId === S.me.id, lk = !!ts?.signed_at;
  const canEdit = !lk && (S.isAdmin || own);
  const mon = weekMon(k.y, k.w), DN = dayNames();
  const dis = canEdit ? '' : 'disabled';
  const dayRow = i => {
    const d = days[i] || {}, dt = addD(mon, i);
    return `<div class="day${i > 4 ? ' we' : ''}"><span class="dl">${DN[i]}<small>${dm(dt)}</small></span>
    <input type="time" data-i="${i}" data-f="from" value="${esc(d.from || '')}" aria-label="${DN[i]} ${esc(t('from'))}" ${dis}>
    <input type="time" data-i="${i}" data-f="to" value="${esc(d.to || '')}" aria-label="${DN[i]} ${esc(t('to'))}" ${dis}>
    <input type="number" min="0" step="5" inputmode="numeric" data-i="${i}" data-f="pause" value="${esc(d.pause ?? '')}" aria-label="${DN[i]} ${esc(t('pause'))}" ${dis}>
    <span class="h" id="h${i}">${fh(dh(d))}</span></div>`;
  };
  const approver = ts?.approved_by ? W(ts.approved_by) : null;
  const canApprove = lk && !ts.approved_at && S.canApprove;
  openM(`${mh(esc(w.full_name), `KW ${k.w}/${k.y} · ${wRange(k)}`)}
    <label class="f">${esc(t('project'))}<select id="ep" ${dis}><option value="">${esc(t('no_project'))}</option>${S.projects.map(p => `<option value="${esc(p.id)}" ${p.id === projectId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <div class="dhead" style="margin-top:12px"><span>${esc(t('day'))}</span><span>${esc(t('from'))}</span><span>${esc(t('to'))}</span><span>${esc(t('pause'))}</span><span>${esc(t('hrs'))}</span></div>
    <div class="days">${[0, 1, 2, 3, 4, 5, 6].map(dayRow).join('')}</div>
    <div class="tot"><span class="muted">${esc(t('week_total'))}</span><span class="num" id="wt">${fh(wkH(ts))} ${esc(t('h'))}</span></div>
    <label class="f" style="margin-top:12px">${esc(t('note'))}<textarea id="en" ${dis}>${esc(note)}</textarea></label>
    ${canEdit ? `<div class="acts"><button class="btn sm" id="estd">${esc(t('std_week'))}</button><button class="btn sm ghost" id="eclr">${esc(t('clear_week'))}</button><span class="sp"></span><button class="btn pri" id="esave">${esc(t('save'))}</button></div>` : ''}
    <div class="sec"><h3 style="margin-bottom:8px">${esc(t('sign_title'))}</h3>
     ${lk ? `${ts.signature ? `<div class="sigimg"><img src="${esc(ts.signature)}" alt=""></div>` : `<p class="muted small">${esc(ts.note || 'Uzavreté bez podpisu v appke')}</p>`}<p class="muted small">${esc(t('signed_at'))} ${esc(fdt(ts.signed_at))} · ${esc(t('locked'))}</p>`
      : canEdit ? `${padHTML('esig', t('sign_here'))}<div class="acts"><button class="btn sm ghost" id="eclrs">${esc(t('sign_clear'))}</button><span class="sp"></span><button class="btn pri" id="esign">${esc(t('sign_lock'))}</button></div>` : ''}
    </div>
    ${lk ? `<div class="sec"><h3 style="margin-bottom:8px">Schválenie vedúcim</h3>
      ${ts.approved_at ? `<p><span class="chip ok">✓ ${esc(approver?.full_name || '')}</span> <span class="muted small">${esc(fdt(ts.approved_at))}</span></p>${S.canApprove ? '<div class="acts"><button class="btn sm ghost" id="eunap">Zrušiť schválenie</button></div>' : ''}`
        : canApprove ? `<p class="muted small">Skontroluj hodiny a výkaz schváľ. Až potom ide do Stundenzettelu pre klienta.</p><div class="acts"><span class="sp"></span><button class="btn pri" id="eap">Schváliť výkaz</button></div>`
          : `<p class="muted small">${esc(t('st_signed'))}</p>`}
      ${S.isAdmin ? '<div class="acts"><button class="btn sm" id="eunl">Odomknúť na úpravu</button></div>' : ''}</div>` : ''}`, m => {
    const read = () => {
      const out = {};
      m.querySelectorAll('[data-i]').forEach(x => { const i = x.dataset.i; out[i] = out[i] || {}; out[i][x.dataset.f] = x.value; });
      return out;
    };
    const upd8 = () => { const d = read(); let s = 0; for (let i = 0; i < 7; i++) { const h = dh(d[i]); s += h; m.querySelector('#h' + i).textContent = fh(h); } m.querySelector('#wt').textContent = fh(s) + ' ' + t('h'); };
    const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { toast(errText(e)); btn.disabled = false; } };
    const persist = async () => {
      const d = read(); return saveWeek(workerId, k, m.querySelector('#ep').value, m.querySelector('#en').value.trim(), d);
    };
    if (canEdit) {
      m.addEventListener('input', e => { if (e.target.dataset.i != null) upd8(); });
      m.querySelector('#estd').onclick = () => { STD.forEach((s, i) => { if (!s) return; const q = f => m.querySelector(`[data-i="${i}"][data-f="${f}"]`); q('from').value = s[0]; q('to').value = s[1]; q('pause').value = s[2]; }); upd8(); };
      m.querySelector('#eclr').onclick = () => { m.querySelectorAll('[data-i]').forEach(x => x.value = ''); upd8(); };
      const sp = sigPad(m.querySelector('#esig'));
      m.querySelector('#eclrs').onclick = () => sp.clear();
      m.querySelector('#esave').onclick = e => busy(e.currentTarget, async () => { await persist(); await refresh(); toast(t('saved')); closeM(); });
      m.querySelector('#esign').onclick = e => busy(e.currentTarget, async () => {
        const d = read(); let s = 0; for (let i = 0; i < 7; i++) s += dh(d[i]);
        if (!s) throw new Error(t('no_hours')); if (sp.empty()) throw new Error(t('sign_first'));
        const id = await persist(); await signWeek(id, sp.png()); await refresh(); toast(t('signed_ok')); closeM();
      });
    }
    m.querySelector('#eap')?.addEventListener('click', e => busy(e.currentTarget, async () => { await approveWeek(ts.id); await refresh(); toast('Výkaz schválený'); closeM(); }));
    m.querySelector('#eunap')?.addEventListener('click', e => busy(e.currentTarget, async () => { await unapproveWeek(ts.id); await refresh(); editWeek(workerId, k); }));
    m.querySelector('#eunl')?.addEventListener('click', () => ask('Odomknúť výkaz? Podpis montéra aj schválenie sa zmažú.', async () => { try { await unlockWeek(ts.id); await refresh(); editWeek(workerId, k); } catch (e) { toast(errText(e)); } }, 'Odomknúť'));
  });
}

function errText(e) {
  const m = String(e?.message || e || '');
  if (/Failed to fetch|NetworkError|network/i.test(m)) return t('offline');
  if (/row-level security|permission/i.test(m)) return 'Na túto akciu nemáš oprávnenie.';
  return m.length < 140 && m ? m : t('err');
}
