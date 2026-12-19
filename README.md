# VORVIX Workforce

Interná aplikácia spoločnosti VORVIX, s. r. o. na evidenciu montérov, pracovných hodín,
Stundenzettelov pre nemeckých klientov, zrážok, faktúr montérov, fotodokumentácie a náradia.

## Technológie

- **Frontend:** webová aplikácia (PWA), inštalovateľná do telefónu ako appka
- **Databáza, prihlasovanie, súbory:** Supabase (región Central EU – Frankfurt)
- **Hosting:** Cloudflare Pages – napojené na tento repozitár, priečinok `web/` (bez build kroku). Každý push do `main` sa nasadí automaticky.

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

E-mailom s jednorazovým kódom (bez hesla). V Supabase musia e-mailové šablóny
„Magic Link“ a „Confirm signup“ obsahovať `{{ .Token }}`. Pre ostrú prevádzku
je nastavený vlastný SMTP server (Websupport), lebo zabudovaný má nízky limit e-mailov za hodinu.
