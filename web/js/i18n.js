/* VORVIX – texty pre montérov v slovenčine a češtine */

const DICT = {
  sk: {
    cancel: 'Zrušiť', all: 'Všetky', save: 'Uložiť', close: 'Zavrieť', delete: 'Zmazať', open: 'Otvoriť', upload: 'Nahrať', uploading: 'Nahrávam…',
    nav_hours: 'Hodiny', nav_money: 'Financie', nav_photos: 'Fotky', nav_me: 'Profil',
    login_title: 'Prihlásenie', login_email: 'E-mail', login_send: 'Poslať prihlasovací e-mail',
    login_sent: 'Poslali sme ti e-mail. Otvor ho v tomto telefóne a ťukni na odkaz „Sign in“ – appka sa otvorí prihlásená. Ak ti prišiel číselný kód, zadaj ho sem.', login_code: 'Kód z e-mailu (ak prišiel)', login_verify: 'Prihlásiť sa',
    login_other: 'Iný e-mail', login_bad: 'Kód nesedí alebo už vypršal.', login_unknown: 'Tento e-mail nie je v systéme VORVIX. Ozvi sa konateľovi.',
    login_wait: 'Príliš veľa pokusov, skús to o chvíľu znova.', logout: 'Odhlásiť sa',
    my_hours: 'Moje hodiny', week_total: 'Spolu za týždeň', hours: 'hodín', h: 'h',
    st_empty: 'Prázdne', st_tosign: 'Čaká na tvoj podpis', st_signed: 'Podpísané · čaká na schválenie', st_approved: 'Schválené vedúcim',
    project: 'Stavba', no_project: '— bez stavby —', day: 'Deň', from: 'Od', to: 'Do', pause: 'Pauza min', hrs: 'Hod.',
    note: 'Poznámka k vykonanej práci', std_week: 'Štandardný týždeň', clear_week: 'Vymazať týždeň',
    sign_title: 'Podpis', sign_here: 'Podpis prstom', sign_clear: 'Vymazať podpis', sign_lock: 'Podpísať a uzamknúť',
    signed_at: 'Podpísané', locked: 'výkaz je uzamknutý', no_hours: 'Výkaz nemá žiadne hodiny.', sign_first: 'Najprv sa podpíš prstom.',
    saved: 'Uložené', signed_ok: 'Podpísané a uzamknuté', err: 'Niečo sa nepodarilo',
    flow: 'Zapíš hodiny, ulož a na konci týždňa podpíš. Potom ich vedúci schváli.',
    money_title: 'Moje financie', worked: 'Odpracované hodiny', rate: 'Hodinová sadzba', gross: 'Fakturácia', deductions: 'Zrážky',
    to_invoice: 'Suma na faktúru', pending_ded: 'neodsúhlasené – zatiaľ sa neodpočítava', no_ded: 'Žiadne zrážky v tomto mesiaci.',
    invoice: 'Moja faktúra', inv_file: 'Súbor (PDF alebo fotka)', inv_amount: 'Suma na faktúre (€)', inv_upload: 'Nahrať faktúru',
    inv_uploaded: 'Faktúra nahraná', inv_status: 'Stav', inv_diff: 'Suma sa líši od výpočtu', inv_ok: 'Suma sedí s výpočtom',
    inv_replace: 'Nahradiť faktúru', choose_file: 'Vyber súbor.', bad_type: 'Nahraj PDF, JPG alebo PNG.',
    photos_title: 'Fotodokumentácia', photos_add: 'Pridať fotky', photos_kind: 'Typ', photos_desc: 'Popis', photos_none: 'Zatiaľ žiadne fotky.',
    photos_done: 'Nahraté fotky', k_done: 'Hotová práca', k_progress: 'Priebeh prác', k_problem: 'Problém / vada', k_material: 'Materiál',
    me_title: 'Môj profil', phone: 'Telefón', position: 'Pozícia', since: 'Spolupráca od', lang: 'Jazyk aplikácie',
    certs: 'Moje doklady a certifikáty', cert_name: 'Názov dokladu', cert_until: 'Platné do', cert_file: 'Súbor', cert_add: 'Pridať doklad',
    cert_none: 'Zatiaľ žiadne doklady.', valid: 'platný', expires: 'končí', expired: 'neplatný',
    tools: 'Zverené náradie', tools_none: 'Nemáš pridelené žiadne náradie.', no_worker: 'Tvoj účet ešte nie je spárovaný s montérom.',
    loading: 'Načítavam…', offline: 'Bez pripojenia – údaje sa nedajú načítať.'
  },
  cs: {
    cancel: 'Zrušit', all: 'Všechny', save: 'Uložit', close: 'Zavřít', delete: 'Smazat', open: 'Otevřít', upload: 'Nahrát', uploading: 'Nahrávám…',
    nav_hours: 'Hodiny', nav_money: 'Finance', nav_photos: 'Fotky', nav_me: 'Profil',
    login_title: 'Přihlášení', login_email: 'E-mail', login_send: 'Poslat přihlašovací e-mail',
    login_sent: 'Poslali jsme ti e-mail. Otevři ho v tomto telefonu a ťukni na odkaz „Sign in“ – aplikace se otevře přihlášená. Pokud ti přišel číselný kód, zadej ho sem.', login_code: 'Kód z e-mailu (pokud přišel)', login_verify: 'Přihlásit se',
    login_other: 'Jiný e-mail', login_bad: 'Kód nesedí nebo už vypršel.', login_unknown: 'Tento e-mail není v systému VORVIX. Ozvi se jednateli.',
    login_wait: 'Příliš mnoho pokusů, zkus to za chvíli znovu.', logout: 'Odhlásit se',
    my_hours: 'Moje hodiny', week_total: 'Celkem za týden', hours: 'hodin', h: 'h',
    st_empty: 'Prázdné', st_tosign: 'Čeká na tvůj podpis', st_signed: 'Podepsáno · čeká na schválení', st_approved: 'Schváleno vedoucím',
    project: 'Stavba', no_project: '— bez stavby —', day: 'Den', from: 'Od', to: 'Do', pause: 'Pauza min', hrs: 'Hod.',
    note: 'Poznámka k vykonané práci', std_week: 'Standardní týden', clear_week: 'Vymazat týden',
    sign_title: 'Podpis', sign_here: 'Podpis prstem', sign_clear: 'Smazat podpis', sign_lock: 'Podepsat a uzamknout',
    signed_at: 'Podepsáno', locked: 'výkaz je uzamčen', no_hours: 'Výkaz nemá žádné hodiny.', sign_first: 'Nejdřív se podepiš prstem.',
    saved: 'Uloženo', signed_ok: 'Podepsáno a uzamčeno', err: 'Něco se nepovedlo',
    flow: 'Zapiš hodiny, ulož a na konci týdne podepiš. Potom je vedoucí schválí.',
    money_title: 'Moje finance', worked: 'Odpracované hodiny', rate: 'Hodinová sazba', gross: 'Fakturace', deductions: 'Srážky',
    to_invoice: 'Částka na fakturu', pending_ded: 'neodsouhlaseno – zatím se neodečítá', no_ded: 'Žádné srážky v tomto měsíci.',
    invoice: 'Moje faktura', inv_file: 'Soubor (PDF nebo fotka)', inv_amount: 'Částka na faktuře (€)', inv_upload: 'Nahrát fakturu',
    inv_uploaded: 'Faktura nahrána', inv_status: 'Stav', inv_diff: 'Částka se liší od výpočtu', inv_ok: 'Částka sedí s výpočtem',
    inv_replace: 'Nahradit fakturu', choose_file: 'Vyber soubor.', bad_type: 'Nahraj PDF, JPG nebo PNG.',
    photos_title: 'Fotodokumentace', photos_add: 'Přidat fotky', photos_kind: 'Typ', photos_desc: 'Popis', photos_none: 'Zatím žádné fotky.',
    photos_done: 'Nahrané fotky', k_done: 'Hotová práce', k_progress: 'Průběh prací', k_problem: 'Problém / vada', k_material: 'Materiál',
    me_title: 'Můj profil', phone: 'Telefon', position: 'Pozice', since: 'Spolupráce od', lang: 'Jazyk aplikace',
    certs: 'Moje doklady a certifikáty', cert_name: 'Název dokladu', cert_until: 'Platné do', cert_file: 'Soubor', cert_add: 'Přidat doklad',
    cert_none: 'Zatím žádné doklady.', valid: 'platný', expires: 'končí', expired: 'neplatný',
    tools: 'Svěřené nářadí', tools_none: 'Nemáš přidělené žádné nářadí.', no_worker: 'Tvůj účet ještě není spárován s montérem.',
    loading: 'Načítám…', offline: 'Bez připojení – data nelze načíst.'
  }
};
/* typy fotiek sa ukladajú po slovensky, zobrazujú sa v jazyku montéra */
const PKINDS = [['Hotová práca', 'k_done'], ['Priebeh prác', 'k_progress'], ['Problém / vada', 'k_problem'], ['Materiál', 'k_material']];
let LANG = 'sk';
try { LANG = localStorage.getItem('vx_lang') || 'sk'; } catch { }
const t = k => (DICT[LANG] && DICT[LANG][k]) || DICT.sk[k] || k;
const dayNames = () => LANG === 'cs' ? DCS : DSK;
const monthNames = () => LANG === 'cs' ? MCS : MSK;
const ymLabel = ym => { const [y, m] = ym.split('-').map(Number); return monthNames()[m - 1] + ' ' + y; };
function setLang(l) { LANG = l === 'cs' ? 'cs' : 'sk'; try { localStorage.setItem('vx_lang', LANG); } catch { } document.documentElement.lang = LANG; }
