/* VORVIX – prihlásenie, navigácia a spustenie aplikácie */

const ICONS = {
  prehlad: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  hodiny: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  moje: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  stundenzettel: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h6"/>',
  financie: '<path d="M18 6a7 7 0 1 0 0 12M4 10h10M4 14h10"/>',
  peniaze: '<path d="M18 6a7 7 0 1 0 0 12M4 10h10M4 14h10"/>',
  monteri: '<path d="M4 15a8 8 0 0 1 16 0z"/><path d="M12 7v4M3 15h18v3H3z"/>',
  stavby: '<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/>',
  fotky: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l2-3h4l2 3"/>',
  ja: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
function navItems() {
  if (S.isAdmin) return [['prehlad', 'Prehľad'], ['hodiny', 'Hodiny'], ['stundenzettel', 'Stundenz.'], ['financie', 'Financie'], ['monteri', 'Montéri'], ['stavby', 'Stavby']];
  if (S.canApprove) return [['moje', t('nav_hours')], ['hodiny', 'Partia'], ['stundenzettel', 'Stundenz.'], ['fotky', t('nav_photos')], ['ja', t('nav_me')]];
  return [['moje', t('nav_hours')], ['peniaze', t('nav_money')], ['fotky', t('nav_photos')], ['ja', t('nav_me')]];
}
const allowedViews = () => { const v = navItems().map(x => x[0]); if (S.isAdmin) v.push('naradie', 'ja', 'fotky'); return v; };
function drawNav() {
  const items = navItems(), nav = $('#nav');
  nav.style.gridTemplateColumns = `repeat(${items.length},minmax(0,1fr))`;
  nav.innerHTML = items.map(([v, l]) => `<a href="#${v}" data-v="${v}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${ICONS[v]}</svg>${esc(l)}</a>`).join('');
  nav.hidden = false;
  $('#who').innerHTML = `<button class="btn ghost sm" data-go="ja" aria-label="Profil">${esc(ini(S.me.full_name))}</button>`;
}

const main = () => $('#main');
function render() {
  if (!S.me) return;
  const ok = allowedViews(); let v = S.ui.view;
  if (!ok.includes(v)) v = S.ui.view = ok[0];
  const navV = v === 'naradie' ? 'monteri' : v;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === navV));
  const y = scrollY; main().innerHTML = V[v](); scrollTo(0, y);
  if (v === 'stundenzettel') { const sw = $('#sw'); if (sw) { swRO.disconnect(); swRO.observe(sw); requestAnimationFrame(scaleSheets); } }
  if (v === 'fotky') { const b = $('#phbox'); renderPhotos(b, b.dataset.pid); }
}
let _rf = 0;
async function refresh() {
  const n = ++_rf;
  try { await loadAll(); setLive(true); } catch (e) { setLive(false); throw e; }
  if (n === _rf && ov().hidden) render();
}
function setLive(on) { const l = $('#live'); l.hidden = false; l.classList.toggle('on', on); l.querySelector('span').textContent = on ? 'Online' : 'Offline'; }

/* ---------- prihlásenie ---------- */
function showLogin(msg) {
  $('#nav').hidden = true; $('#who').innerHTML = '';
  let login = '';
  try { login = localStorage.getItem('vx_login') || ''; } catch { }
  main().innerHTML = `<div class="login"><img class="lg" src="img/logo-light.png" alt="VORVIX Stahlmontagen">
   <h1>${esc(t('login_title'))}</h1>
   <div class="seg" style="margin:10px 0 18px"><button data-lang="sk" class="${LANG === 'sk' ? 'on' : ''}">SK</button><button data-lang="cs" class="${LANG === 'cs' ? 'on' : ''}">CZ</button></div>
   ${msg ? `<div class="note">${esc(msg)}</div>` : ''}
   <form id="lf"><label class="f">${esc(t('login_name'))}<input id="ln" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required value="${esc(login)}"></label>
   <label class="f" style="margin-top:10px">${esc(t('login_pass'))}<input id="lp" type="password" autocomplete="current-password" required></label>
   <button class="btn pri" style="width:100%;margin-top:14px">${esc(t('login_go'))}</button>
   <p class="muted small" style="margin-top:12px">${esc(t('login_help'))}</p></form>
  </div>`;
  const f = $('#lf');
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('button'); b.disabled = true;
    login = $('#ln').value.trim().toLowerCase();
    try { localStorage.setItem('vx_login', login); } catch { }
    const r = await sb.auth.signInWithPassword({ email: loginEmail(login), password: $('#lp').value });
    b.disabled = false;
    if (r.error) { toast(/rate|too many/i.test(r.error.message) ? t('login_wait') : t('login_bad')); return; }
    await start();
  };
}
const loginEmail = l => l.includes('@') ? l : l + '@login.vorvix.app';

async function start() {
  const { data } = await sb.auth.getSession();
  const user = data?.session?.user;
  if (!user) return showLogin();
  main().innerHTML = `<div class="empty">${esc(t('loading'))}</div>`;
  let me;
  try { me = check(await sb.from('workers').select('*').eq('user_id', user.id).maybeSingle()); }
  catch { setLive(false); main().innerHTML = `<div class="empty">${esc(t('offline'))}</div>`; return; }
  if (!me || !me.active) { await sb.auth.signOut(); return showLogin(t('login_unknown')); }
  S.me = me; S.isAdmin = me.role === 'admin'; S.canApprove = S.isAdmin || me.can_approve;
  let pv = false; try { pv = localStorage.getItem('vx_preview') === '1'; } catch { }
  S.preview = S.isAdmin && pv; if (S.preview) { S.isAdmin = false; S.canApprove = false; if (!['moje', 'peniaze', 'fotky', 'ja'].includes(location.hash.slice(1))) location.hash = 'moje'; }
  $('#pvbar')?.remove();
  if (S.preview) document.body.insertAdjacentHTML('afterbegin', `<div id="pvbar" style="position:sticky;top:0;z-index:60;background:#fd6100;color:#fff;font-weight:600;padding:8px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:14px">Náhľad ako montér<button class="btn sm" data-a="preview-off" style="background:#fff;color:#0b1622">Ukončiť náhľad</button></div>`);
  let stored = null; try { stored = localStorage.getItem('vx_lang'); } catch { }
  setLang(stored || me.lang || 'sk');
  const h = location.hash.slice(1); if (V[h]) S.ui.view = h;
  drawNav();
  try { await refresh(); } catch { main().innerHTML = `<div class="empty">${esc(t('offline'))}</div>`; }
}
function setPreview(on) { try { localStorage.setItem('vx_preview', on ? '1' : '0'); } catch { } location.hash = on ? 'moje' : 'prehlad'; S.ui.view = on ? 'moje' : 'prehlad'; start(); }
async function logout() { await sb.auth.signOut(); S.me = null; Object.assign(S, { workers: [], ts: [], deds: [], invoices: [], certs: [], photos: [], tools: [], signoffs: [] }); showLogin(); }

/* ---------- udalosti ---------- */
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (V[h] && S.me) { if (S.ui.view !== h) scrollTo(0, 0); S.ui.view = h; render(); } });
document.addEventListener('click', e => {
  const close = e.target.closest('[data-close]'); if (close && mod().contains(close)) { closeM(); return; }
  if (e.target === ov()) { closeM(); return; }
  const of = e.target.closest('[data-of]'); if (of) { openFile(of.dataset.of, of.dataset.path); return; }
  const lg = e.target.closest('[data-lang]'); if (lg) { setLang(lg.dataset.lang); if (S.me) { drawNav(); render(); } else showLogin(); return; }
  const go = e.target.closest('[data-go]'); if (go && !mod().contains(go)) { location.hash = go.dataset.go; return; }
  const b = e.target.closest('[data-a]'); if (!b || mod().contains(b)) return;
  const a = b.dataset.a, id = b.dataset.id;
  ({
    'wk': () => { S.ui.wk = shiftW(S.ui.wk, +b.dataset.n); render(); },
    'ym': () => { S.ui.ym = shiftYm(S.ui.ym, +b.dataset.n); render(); },
    'edit-wk': () => editWeek(id),
    'my-wk': () => editWeek(S.me.id, { y: +b.dataset.y, w: +b.dataset.w }),
    'fill-all': () => fillAll(b),
    'szt': () => { S.ui.szT = b.dataset.t; render(); },
    'pdf': () => makePDF(b),
    'sign-v': () => signSheet('v'), 'sign-c': () => signSheet('c'),
    'scan-up': () => scanUpload(b), 'scan-del': () => scanDelete(),
    'fin-w': () => finWorker(id), 'csv': () => exportCSV(),
    'new-w': () => editWorker(null), 'edit-w': () => editWorker(id),
    'new-t': () => editTool(null), 'edit-t': () => editTool(id),
    'new-p': () => editProject(null), 'edit-p': () => editProject(id), 'photos': () => photosModal(id),
    'my-inv': () => myInvoice(b), 'my-cert': () => myCert(b), 'my-pw': () => myPassword(b), 'preview-on': () => setPreview(true), 'preview-off': () => setPreview(false), 'bulk-login': () => bulkLogin(), 'logout': () => logout()
  })[a]?.();
});
document.addEventListener('change', e => { if (e.target.id === 'szp') { S.ui.szP = e.target.value; render(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && !ov().hidden) closeM(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) refresh().catch(() => { }); });
setInterval(() => { if (!document.hidden && S.me && ov().hidden) refresh().catch(() => { }); }, 120000);
sb.auth.onAuthStateChange(ev => {
  if (ev === 'SIGNED_OUT' && S.me) { S.me = null; showLogin(); }
});

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
start();
