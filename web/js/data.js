/* VORVIX – prepojenie na databázu (Supabase), stav aplikácie a zápisy */

const CFG = window.VORVIX_CONFIG;
const sb = window.__sbMock || window.supabase.createClient(CFG.url, CFG.key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
});

const S = {
  me: null, isAdmin: false, canApprove: false, preview: false,
  workers: [], projects: [], certs: [], ts: [], deds: [], invoices: [], signoffs: [], photos: [], tools: [],
  ui: { view: '', wk: isoWeek(today()), ym: thisYm(), szP: '', szT: 'ind' },
  loaded: false
};
const W = id => S.workers.find(x => x.id === id);
const P = id => S.projects.find(x => x.id === id);
const actW = () => S.workers.filter(x => x.active).sort((a, b) => String(a.full_name).localeCompare(b.full_name, 'sk'));
const actP = () => S.projects.filter(x => x.active);

/* výkaz (timesheet) → dni 0..6 vo forme {from,to,pause} */
function tsDays(ts) {
  const out = {};
  if (!ts) return out;
  const mon = weekMon(ts.iso_year, ts.iso_week);
  for (const e of ts.time_entries || []) {
    const i = Math.round((pd(e.work_date) - mon) / 864e5);
    if (i >= 0 && i < 7) out[i] = { from: (e.start_time || '').slice(0, 5), to: (e.end_time || '').slice(0, 5), pause: e.pause_min ?? 0 };
  }
  return out;
}
const tsOf = (workerId, k) => S.ts.find(x => x.worker_id === workerId && x.iso_year === k.y && x.iso_week === k.w);
const wkH = ts => { const d = tsDays(ts); let s = 0; for (let i = 0; i < 7; i++) s += dh(d[i]); return s; };

function check(r) { if (r.error) { console.error(r.error); throw r.error; } return r.data; }

async function loadAll() {
  const since = today().getFullYear() - 1;
  const q = [
    sb.from('workers').select('*').order('full_name'),
    sb.from('projects').select('*').order('name'),
    sb.from('certificates').select('*').order('valid_until'),
    sb.from('timesheets').select('*, time_entries(*)').gte('iso_year', since).limit(5000),
    sb.from('deductions').select('*').order('ded_date'),
    sb.from('invoices').select('*'),
    S.canApprove ? sb.from('sheet_signoffs').select('*') : Promise.resolve({ data: [] }),
    sb.from('photos').select('*').order('created_at', { ascending: false }).limit(2000),
    sb.from('tools').select('*').order('name')
  ];
  const [w, p, c, ts, d, i, so, ph, to] = (await Promise.all(q)).map(check);
  Object.assign(S, { workers: w, projects: p, certs: c, ts, deds: d, invoices: i, signoffs: so, photos: ph, tools: to, loaded: true });
  if (S.preview) { // náhľad ako montér – rovnaké obmedzenia ako pravidlá databázy pre montéra
    const me = S.me.id, own = x => x.worker_id === me;
    Object.assign(S, { workers: S.workers.filter(x => x.id === me), certs: S.certs.filter(own), ts: S.ts.filter(own), deds: S.deds.filter(own), invoices: S.invoices.filter(own), signoffs: [], tools: S.tools.filter(x => x.holder_id === me) });
  }
  const me = w.find(x => x.id === S.me?.id); if (me) S.me = me;
}

/* ---------- výkazy ---------- */
async function saveWeek(workerId, k, projectId, note, days) {
  let ts = tsOf(workerId, k);
  if (ts) {
    check(await sb.from('timesheets').update({ project_id: projectId || null, note }).eq('id', ts.id));
  } else {
    ts = check(await sb.from('timesheets').insert({ worker_id: workerId, iso_year: k.y, iso_week: k.w, project_id: projectId || null, note }).select().single());
  }
  check(await sb.from('time_entries').delete().eq('timesheet_id', ts.id));
  const mon = weekMon(k.y, k.w), rows = [];
  for (let i = 0; i < 7; i++) {
    const d = days[i]; if (!d || !d.from || !d.to) continue;
    rows.push({ timesheet_id: ts.id, work_date: ymd(addD(mon, i)), start_time: d.from, end_time: d.to, pause_min: Number(d.pause) || 0 });
  }
  if (rows.length) check(await sb.from('time_entries').insert(rows));
  return ts.id;
}
const signWeek = (id, png) => sb.from('timesheets').update({ signature: png, signed_at: new Date().toISOString() }).eq('id', id).then(check);
const approveWeek = id => sb.from('timesheets').update({ approved_by: S.me.id, approved_at: new Date().toISOString() }).eq('id', id).then(check);
const unapproveWeek = id => sb.from('timesheets').update({ approved_by: null, approved_at: null }).eq('id', id).then(check);
const unlockWeek = id => sb.from('timesheets').update({ signature: null, signed_at: null, approved_by: null, approved_at: null }).eq('id', id).then(check);

/* ---------- všeobecné zápisy ---------- */
const ins = (table, row) => sb.from(table).insert(row).select().single().then(check);
const upd = (table, id, row) => sb.from(table).update(row).eq('id', id).then(check);
const del = (table, id) => sb.from(table).delete().eq('id', id).then(check);
const upsert = (table, row, onConflict) => sb.from(table).upsert(row, { onConflict }).select().single().then(check);

/* ---------- súbory ---------- */
async function uploadTo(bucket, path, file) {
  const r = await sb.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type || undefined });
  if (r.error) throw r.error;
  return path;
}
const _urls = {};
async function signedUrl(bucket, path) {
  const key = bucket + '/' + path, c = _urls[key];
  if (c && c.exp > Date.now()) return c.url;
  const r = await sb.storage.from(bucket).createSignedUrl(path, 3600);
  if (r.error) throw r.error;
  _urls[key] = { url: r.data.signedUrl, exp: Date.now() + 50 * 60e3 };
  return r.data.signedUrl;
}
async function signedUrls(bucket, paths) {
  const need = paths.filter(p => !(_urls[bucket + '/' + p]?.exp > Date.now()));
  if (need.length) {
    const r = await sb.storage.from(bucket).createSignedUrls(need, 3600);
    if (!r.error) for (const x of r.data) if (x.signedUrl) _urls[bucket + '/' + x.path] = { url: x.signedUrl, exp: Date.now() + 50 * 60e3 };
  }
  const o = {}; for (const p of paths) o[p] = _urls[bucket + '/' + p]?.url || ''; return o;
}
const removeFile = (bucket, path) => sb.storage.from(bucket).remove([path]);
async function openFile(bucket, path) {
  const w = window.open('', '_blank');
  try { const u = await signedUrl(bucket, path); if (w) w.location = u; else location.href = u; }
  catch { w && w.close(); toast(t('err')); }
}

/* ---------- výpočty ---------- */
function monthData(ym) {
  const r = { wh: {}, ph: {}, rev: 0, cost: 0, hrs: 0 };
  for (const ts of S.ts) {
    const mon = weekMon(ts.iso_year, ts.iso_week), w = W(ts.worker_id), p = P(ts.project_id), days = tsDays(ts);
    for (let i = 0; i < 7; i++) {
      if (ymd(addD(mon, i)).slice(0, 7) !== ym) continue;
      const h = dh(days[i]); if (!h) continue;
      r.wh[ts.worker_id] = (r.wh[ts.worker_id] || 0) + h; r.hrs += h;
      const c = h * (Number(w?.rate) || 0), v = h * (Number(p?.sell_rate) || 0); r.cost += c; r.rev += v;
      const k = ts.project_id || '_'; r.ph[k] = r.ph[k] || { h: 0, rev: 0, cost: 0 }; r.ph[k].h += h; r.ph[k].rev += v; r.ph[k].cost += c;
    }
  }
  return r;
}
const dedsOf = (wid, ym) => S.deds.filter(x => x.worker_id === wid && String(x.ded_date).slice(0, 7) === ym);
const certState = c => { if (!c.valid_until) return 'none'; const d = (pd(c.valid_until) - today()) / 864e5; return d < 0 ? 'exp' : d < 60 ? 'soon' : 'ok'; };
function finRow(wid, ym, md) {
  const w = W(wid), h = md.wh[wid] || 0, rate = Number(w?.rate) || 0, gross = h * rate, ds = dedsOf(wid, ym);
  const ap = ds.filter(x => x.approved).reduce((s, x) => s + Number(x.amount || 0), 0);
  const pe = ds.filter(x => !x.approved).reduce((s, x) => s + Number(x.amount || 0), 0);
  return { w, h, rate, gross, ap, pe, net: gross - ap, ds };
}
const invOf = (wid, ym) => S.invoices.find(x => x.worker_id === wid && x.period === ym);
const invDiff = (inv, net) => inv && Number(inv.amount) > 0 && Math.abs(Number(inv.amount) - net) > 0.5;
