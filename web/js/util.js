/* VORVIX – pomocné funkcie (dátumy, formáty, okná, podpis, súbory) */

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const [a, b, c] = String(s).split('-').map(Number); return new Date(a, b - 1, c); };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => new Date();
const thisYm = () => { const t = today(); return t.getFullYear() + '-' + pad(t.getMonth() + 1); };

const DSK = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];
const DCS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const DDE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MSK = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
const MCS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];

const isoWeek = d => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dy = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dy);
  const y = t.getUTCFullYear();
  return { y, w: Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7) };
};
const weekMon = (y, w) => { const j = new Date(y, 0, 4); const dy = j.getDay() || 7; return new Date(y, 0, 4 - dy + 1 + (w - 1) * 7); };
const shiftW = (k, n) => isoWeek(addD(weekMon(k.y, k.w), 7 * n));
const dm = d => d.getDate() + '. ' + (d.getMonth() + 1) + '.';
const wRange = k => { const m = weekMon(k.y, k.w); return dm(m) + ' – ' + dm(addD(m, 6)) + ' ' + addD(m, 6).getFullYear(); };
const shiftYm = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };

const toMin = t => { const [a, b] = String(t || '').split(':').map(Number); return a * 60 + (b || 0); };
/* hodiny za deň: {from,to,pause} → zaokrúhlené na štvrťhodiny */
const dh = d => {
  if (!d || !d.from || !d.to) return 0;
  let m = toMin(d.to) - toMin(d.from); if (m < 0) m += 1440;
  m -= Number(d.pause) || 0;
  return Math.max(0, Math.round(m / 15) / 4);
};

const fh = n => Number(n || 0).toLocaleString('sk-SK', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const fhDE = n => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = n => Number(n || 0).toLocaleString('sk-SK', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur2 = n => Number(n || 0).toLocaleString('sk-SK', { style: 'currency', currency: 'EUR' });
const ini = n => String(n || '?').split(/\s+/).filter(x => /\p{L}/u.test(x[0] || '')).map(x => x[0]).join('').slice(0, 2).toUpperCase();
const pl = (n, a, b, c) => n + ' ' + (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const fdate = s => s ? pd(String(s).slice(0, 10)).toLocaleDateString('sk-SK') : '';
const fdt = s => s ? new Date(s).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

/* štandardný týždeň: Po–Pi 7:00–18:00 (pauza 60), So 7:00–13:30 (pauza 30) */
const STD = [['07:00', '18:00', 60], ['07:00', '18:00', 60], ['07:00', '18:00', 60], ['07:00', '18:00', 60], ['07:00', '18:00', 60], ['07:00', '13:30', 30], null];

/* ---------- toast ---------- */
let _tt;
function toast(m) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.append(t);
  clearTimeout(_tt); _tt = setTimeout(() => t.remove(), 2800);
}

/* ---------- modálne okno ---------- */
const ov = () => $('#ov'), mod = () => $('#mod');
function openM(html, mount) {
  mod().innerHTML = html; ov().hidden = false; document.body.style.overflow = 'hidden'; mod().scrollTop = 0;
  mount && mount(mod());
}
function closeM() { ov().hidden = true; mod().innerHTML = ''; document.body.style.overflow = ''; if (typeof render === 'function' && S.me) render(); }
function ask(msg, yes, label = 'Zmazať') {
  openM(`<div class="mh"><h2>${esc(msg)}</h2></div><div class="acts"><span class="sp"></span><button class="btn ghost" id="qn">${esc(t('cancel'))}</button><button class="btn pri" id="qy">${esc(label)}</button></div>`, m => {
    m.querySelector('#qn').onclick = closeM;
    m.querySelector('#qy').onclick = async () => { closeM(); await yes(); };
  });
}
const mh = (title, sub) => `<div class="mh"><div><h2>${title}</h2>${sub ? `<div class="muted small">${sub}</div>` : ''}</div><button class="btn ghost sm x" data-close aria-label="Zavrieť">✕</button></div>`;

/* ---------- podpisová plocha ---------- */
function sigPad(cv) {
  const ctx = cv.getContext('2d'); let drawing = false, dirty = false, last = null;
  const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
  cv.width = r.width * d; cv.height = r.height * d;
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b1a3a';
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { drawing = true; last = pt(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; dirty = true; });
  const up = () => { drawing = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return {
    empty: () => !dirty,
    clear: () => { ctx.clearRect(0, 0, cv.width, cv.height); dirty = false; },
    png: () => {
      const o = document.createElement('canvas'); o.width = 420; o.height = 140;
      const rr = cv.width / cv.height; let w = 420, h = 420 / rr; if (h > 140) { h = 140; w = 140 * rr; }
      o.getContext('2d').drawImage(cv, (420 - w) / 2, (140 - h) / 2, w, h);
      return o.toDataURL('image/png');
    }
  };
}
const padHTML = (id, label) => `<div class="padw"><canvas id="${id}"></canvas><span>${esc(label)}</span></div>`;

/* ---------- súbory ---------- */
async function shrinkImage(f, max = 1600) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return f;
  try {
    const bm = await createImageBitmap(f), k = Math.min(1, max / Math.max(bm.width, bm.height));
    if (k === 1 && f.size < 900000) return f;
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || f), 'image/jpeg', .85));
  } catch { return f; }
}
const extOf = (f, blob) => blob && blob.type === 'image/jpeg' ? 'jpg' : (String(f.name).split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
const ALLOWED = /^(application\/pdf|image\/(jpeg|png|webp))$/;

/* uloženie súboru do zariadenia (PDF, CSV) */
async function saveFile(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
const safeName = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
