# VORVIX Workforce

Interná aplikácia spoločnosti VORVIX, s. r. o. na evidenciu montérov, pracovných hodín,
Stundenzettelov pre nemeckých klientov, zrážok, faktúr montérov, fotodokumentácie a náradia.

## Technológie

- **Frontend:** webová aplikácia (PWA), inštalovateľná do telefónu ako appka
- **Databáza, prihlasovanie, súbory:** Supabase (región Central EU – Frankfurt)
- **Hosting:** Cloudflare Workers (statické súbory z `web/`, nastavenie vo `wrangler.jsonc`). Každý push do `main` sa nasadí automaticky.

## Roly

| Rola | Kto | Prístup |
|---|---|---|
| `admin` | konatelia | všetko |
| `admin` + `can_approve` | konateľ a zároveň Vorarbeiter | všetko + schvaľovanie výkazov |
| `monter` | montéri | vlastné hodiny, podpis, zrážky (čítanie), faktúra, doklady, fotky |

Prístupové práva sú vynútené priamo v databáze (Row Level Security), nie iba v aplikácii.

## Postup výkazu

1. Montér zapíše hodiny za týždeň (KW).
2. Montér podpíše výkaz prstom → výkaz sa uzamkne.
3. Vedúci partie výkaz skontroluje a schváli.
4. Z výkazov sa vygeneruje Stundenzettel (individuálny / súhrnný) v PDF.
5. Klient podpíše vytlačený dokument, podpísaný sken sa nahrá späť.

## Nastavenie databázy

Migrácie v `supabase/migrations` sa spúšťajú v poradí (0001, 0002, …). Projekt: `vorvix-app` (eu-central-1, Frankfurt).

## Štruktúra

```
supabase/migrations/   schéma databázy a prístupové práva
web/                   samotná aplikácia (statické súbory, bez build kroku)
  js/                  logika: util, i18n (SK/CS), data (Supabase), week, admin, sheets, monter, main
  vendor/              knižnice (supabase-js, jsPDF, html2canvas)
```

## Prihlasovanie

Prihlasovacím menom (alebo e-mailom) a heslom. Účty nezakladá nikto sám – konateľ v appke
(Montéri → montér → „Prihlásenie do appky“) nastaví meno a heslo. Robí to Edge funkcia
`supabase/functions/set-login` (overí, že volajúci je konateľ). Meno sa interne mapuje na
fiktívny e-mail `<meno>@login.vorvix.app`, na ktorý sa nič neposiela. Registrácia nových
účtov z internetu je v Supabase vypnutá. Montér si heslo vie zmeniť v Profile.
