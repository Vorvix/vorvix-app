# VORVIX Workforce

Interná aplikácia spoločnosti VORVIX, s. r. o. na evidenciu montérov, pracovných hodín,
Stundenzettelov pre nemeckých klientov, zrážok, faktúr montérov, fotodokumentácie a náradia.

## Technológie

- **Frontend:** webová aplikácia (PWA), inštalovateľná do telefónu ako appka
- **Databáza, prihlasovanie, súbory:** Supabase (región Central EU – Frankfurt)
- **Hosting:** Cloudflare Pages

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

V Supabase: **SQL Editor → New query**, vložiť obsah `supabase/migrations/0001_init.sql` a spustiť (**Run**).

## Štruktúra

```
supabase/migrations/   schéma databázy a prístupové práva
```
