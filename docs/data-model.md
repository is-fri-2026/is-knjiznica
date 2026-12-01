# Podatkovni model

Uporabljava PostgreSQL na Neonu in Drizzle ORM. Shema je v `src/web/server/db/schema.ts`, povezave med tabelami v `relations.ts`, migracije pa v `server/db/migrations/`. Datume hraniva kot `timestamptz`. V TypeScriptu uporabljava imena kot `loanDays`, v bazi pa `loan_days`. Več o bazi je v [ADR 0002](decisions/0002-postgresql.md), o vlogah pa v [permissions.md](permissions.md).

```mermaid
erDiagram
    USER ||--o{ MEMBERSHIP : "je član"
    LIBRARY ||--o{ MEMBERSHIP : "ima člane"
    LIBRARY ||--o{ BOOK : "vsebuje"
    BOOK ||--o{ COPY : "ima izvode"
    COPY ||--o{ LOAN : "je izposojen v"
    USER ||--o{ LOAN : "si izposodi"
    BOOK ||--o{ RESERVATION : "je rezervirana v"
    USER ||--o{ RESERVATION : "rezervira"
    COPY |o--o{ RESERVATION : "zgodovina rezervacij"
    USER ||--o{ MEMBERSHIP_REQUEST : "zaprosi"
    LIBRARY ||--o{ MEMBERSHIP_REQUEST : "prejme prošnjo"
    USER ||--o{ LIBRARY_REQUEST : "predlaga"
    LIBRARY |o--o{ LIBRARY_REQUEST : "nastane po odobritvi"

    USER {
        int id PK
        text email UK
        text name
        text passwordHash
        boolean isSiteAdmin
        timestamptz createdAt
    }
    LIBRARY {
        int id PK
        text name
        text slug UK
        int loanDays "trajanje izposoje"
        int maxLoans "največ hkratnih izposoj"
        int maxRenewals "največ podaljšanj"
        int holdDays "rok za prevzem rezervacije"
    }
    MEMBERSHIP {
        int userId PK, FK
        int libraryId PK, FK
        text role "member | curator | admin"
        text status "active | blocked"
        timestamptz joinedAt
    }
    MEMBERSHIP_REQUEST {
        int userId PK, FK
        int libraryId PK, FK
        timestamptz requestedAt
    }
    LIBRARY_REQUEST {
        int id PK
        int userId FK
        int libraryId FK "NULL do odobritve"
        int reviewedBy FK
        text name
        text status "pending | approved | rejected"
        timestamptz createdAt
    }
    BOOK {
        int id PK
        int libraryId FK
        text isbn "UK skupaj z libraryId"
        text title
        text authors
        text genre
        text language
        text description
    }
    COPY {
        int id PK
        int bookId FK
        int libraryId FK
        text label "unikatna znotraj knjižnice"
        text status "available | on_loan | on_hold | lost | withdrawn"
        timestamptz addedAt
    }
    LOAN {
        int id PK
        int copyId FK
        int userId FK
        int checkedOutBy FK "skrbnik"
        timestamptz checkedOutAt
        timestamptz dueAt
        timestamptz returnedAt "NULL = aktivna"
        int renewCount
    }
    RESERVATION {
        int id PK
        int bookId FK
        int userId FK
        int copyId FK "NULL dokler ni izvoda"
        text status "waiting | ready | fulfilled | cancelled | expired"
        timestamptz createdAt
        timestamptz readyUntil
    }
```

## Relacije

- **M:N** `USER` ↔ `LIBRARY` prek povezovalne entitete **`MEMBERSHIP`**, ki ima lastne podatke (vloga, status, datum včlanitve). Vloga velja za posamezno knjižnico.
- **1:N** `LIBRARY` → `BOOK`, `BOOK` → `COPY`, `COPY` → `LOAN`, `BOOK` → `RESERVATION`.
- `LOAN` in `RESERVATION` sta tudi zgodovinski povezavi med uporabnikom in izvodom/knjigo z lastnimi podatki (roki, število podaljšanj, stanje).

## Entitete

| Entiteta           | Opis                                                          | Pomembna pravila / omejitve                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| USER               | Uporabniški račun                                             | `email` je unikaten. `isSiteAdmin` označi skrbnika Shelfieja.                                                                                                                          |
| LIBRARY            | Ena knjižnica (dom, društvo, klub) s svojimi pravili izposoje | `slug` unikaten, `maxRenewals` lahko 0, ostale omejitve so pozitivne                                                                                                                   |
| MEMBERSHIP         | Članstvo uporabnika v knjižnici z vlogo                       | PK (`userId`, `libraryId`); `role` ∈ {member, curator, admin}; `status` ∈ {active, blocked}, `blockedAt` nastavljen natanko ob blokadi; vsaj en aktiven admin na knjižnico (sprožilec) |
| MEMBERSHIP_REQUEST | Čakajoča prošnja za članstvo                                  | PK (`userId`, `libraryId`). Ob odobritvi nastane članstvo.                                                                                                                             |
| LIBRARY_REQUEST    | Predlog za novo knjižnico                                     | Vsak uporabnik ima lahko en čakajoči predlog. Ob odločitvi shranimo čas pregleda in morebitno opombo.                                                                                  |
| BOOK               | Naslov v katalogu knjižnice                                   | (`libraryId`, `isbn`) unikatno                                                                                                                                                         |
| COPY               | Fizični izvod knjige                                          | Oznaka je unikatna znotraj knjižnice. Skrbnik lahko primeren izvod označi kot `available`, `lost` ali `withdrawn`.                                                                     |
| LOAN               | Izposoja izvoda članu                                         | največ ena aktivna izposoja (`returnedAt` NULL) na izvod                                                                                                                               |
| RESERVATION        | Mesto člana v čakalni vrsti za knjigo                         | največ ena aktivna rezervacija (`waiting`/`ready`) na člana in knjigo; vrstni red po `createdAt`                                                                                       |

V bazi že imava tabele `notifications`, `push_subscriptions` in `agent_steps` za obvestila in agenta.

## Poslovna pravila

1. Član si lahko izposodi izvod le, če ima manj kot `maxLoans` aktivnih izposoj, nima nobene izposoje z zamudo in njegovo članstvo ni `blocked`.
2. Rok vračila je trenutek izposoje plus `loanDays`. Podaljšanje doda še `loanDays`.
3. Podaljšanje je dovoljeno le, če `renewCount < maxRenewals`, izposoja ni v zamudi in za knjigo nihče ne čaka (`waiting`).
4. Aktivni član lahko rezervira knjigo z izvodom za izposojo, če knjige nima izposojene ali rezervirane. Prost izvod je takoj pripravljen za prevzem po vrstnem redu čakajočih. Ko prostih izvodov ni, gre rezervacija na konec vrste.
5. Ko je izvod na voljo in nekdo čaka, izvod dobi stanje `on_hold`, najstarejša rezervacija postane `ready` z `readyUntil = zdaj + holdDays`. Izvod `on_hold` lahko prevzame samo ta član.
6. Če član izvoda ne prevzame do `readyUntil`, rezervacija preide v `expired`. Izvod dobi naslednji v vrsti ali postane `available`.
7. Izvoda s statusom `on_loan` ali `on_hold` ni mogoče izbrisati ali umakniti. Izvod z zgodovino izposoj ali rezervacij lahko skrbnik označi kot `withdrawn`.
8. Vsaka knjižnica mora imeti vsaj enega aktivnega administratorja. Vlogo lahko prenesemo v isti transakciji.
9. Blokiran član še vedno vidi katalog, svoje izposoje in rezervacije ter lahko prekliče svojo rezervacijo. Za izposojo, novo rezervacijo, podaljšanje ali izstop iz knjižnice potrebuje aktivno članstvo.

## Kje se pravila preverjajo

Pravila izposoje in čakalne vrste preveriva v storitvah, da uporabnik dobi razumljivo napako. Pomembne omejitve imava tudi v bazi, v `schema.ts` in v migraciji `server/db/migrations/*_rules/migration.sql`.

| Sprožilec / omejitev                                            | Pravilo                                |
| --------------------------------------------------------------- | -------------------------------------- |
| `library_has_admin` (odložen do COMMIT)                         | 8                                      |
| `copy_in_circulation`                                           | 7                                      |
| `loan_borrower_active_member`, `loan_copy_available`            | 1, 5                                   |
| `reservation_member_active`, `reservations_one_open_per_member` | 4                                      |
| `loans_one_active_per_copy`, `reservations_one_ready_per_copy`  | ena aktivna izposoja / hramba na izvod |

`rethrowDbError` (`server/utils/db-errors.ts`) kršitve pretvori v 409 Problem Details.

## Demo podatki

Za lokalni demo v `src/web` zaženi `bun run db:seed` na prazni bazi. Dobiš dve knjižnici in 90 knjig. Vsi spodnji demo računi imajo geslo `shelfie-demo`.

| Uporabnik                              | Dom Ivana Cankarja                  | ŠK Trdnjava |
| -------------------------------------- | ----------------------------------- | ----------- |
| ana@shelfie.test (skrbnica Shelfieja)  | admin                               | —           |
| bojan@shelfie.test                     | curator                             | —           |
| cene@shelfie.test                      | member (2 izposoji, hranjen izvod)  | —           |
| dasa@shelfie.test                      | member, blocked                     | —           |
| eva@shelfie.test                       | member (izposoja z zamudo, v vrsti) | admin       |
| filip@shelfie.test                     | —                                   | —           |
| gaja@shelfie.test (skrbnica Shelfieja) | —                                   | —           |

## Pokritost Must zgodb

| Zgodba                       | Entitete                                                         |
| ---------------------------- | ---------------------------------------------------------------- |
| 1 iskanje                    | BOOK, COPY (štetje razpoložljivih)                               |
| 2 upravljanje zbirke         | BOOK, COPY, MEMBERSHIP (vloga)                                   |
| 3 izposoja/vračilo           | LOAN, COPY, MEMBERSHIP (blokada), LIBRARY (pravila), RESERVATION |
| 4 moje izposoje              | LOAN, USER                                                       |
| 5 rezervacije                | RESERVATION, COPY, LIBRARY (`holdDays`)                          |
| 9 iskanje knjige na telefonu | BOOK (`isbn`, `title`, `coverUrl`), COPY                         |
| 10 iskanje v naravnem jeziku | BOOK (`genre`, `language`, `description`)                        |
| 11 agent                     | BOOK, COPY, LOAN, RESERVATION (prek API-ja)                      |
