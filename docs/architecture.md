# Arhitektura

Spletni del in REST API imava v enem Nuxt projektu. Vue prikazuje strani, Nitro sprejema zahteve, podatke pa hraniva v PostgreSQL z Drizzlom.

## Komponente

```mermaid
flowchart LR
    Web["Brskalnik / Vue"] -->|Sejni piškotek| API["REST API / Nitro"]
    Mobile["Mobilni odjemalec (načrt)"] -.->|JWT| API
    API --> Services["Katalog, članstva in izposoja"]
    Services --> DB[("PostgreSQL")]
```

## Sloji (strežnik)

- `server/api/` sprejme zahtevo, preveri vhod z Zod in pokliče ustrezno storitev. [OpenAPI](api/openapi.yaml) je v repozitoriju, v aplikaciji ga prikaže `/docs`.
- `server/services/` vsebuje pravila za izposojo, rezervacije, članstva in katalog. Vračilo in premik čakalne vrste sta v isti transakciji, ker se pri tem spremeni več zapisov.
- `server/db/` vsebuje shemo, relacije, migracije in demo podatke. Pri testih iste migracije zaženeva v PGlite.
- Strani in komponente Vue so v `app/`. Za klice API-ja uporabljajo `useApi()`.

## Avtentikacija in avtorizacija

Na spletu se uporabnik prijavi z e-pošto in geslom. `nuxt-auth-utils` shrani sejo v piškotek HTTP-only. Za mobilni odjemalec in druge odjemalce API-ja `POST /api/auth/token` izda JWT.

Za vsako knjižnico posebej pogledava, ali je uporabnik član in kakšno vlogo ima. Ko član podaljša izposojo, strežnik preveri tudi, čigava je. Skrbnik Shelfieja ima svojo pravico za pregled predlogov novih knjižnic. Katalog, strani knjig in imenik so odprti tudi gostom. Kdo lahko kliče posamezno pot, je opisano v [permissions.md](permissions.md).

## Postavitev (deployment)

```mermaid
flowchart LR
    Browser["Javni HTTPS"] --> LiteSpeed["LiteSpeed / DirectAdmin"]
    LiteSpeed --> Node["Node.js 24 / Nuxt"]
    Node -->|Pooled povezava| DB[("Neon PostgreSQL")]
    Drizzle["Migracije Drizzle"] -->|Neposredna povezava| DB
```

- Splet in API sta na [shelfie.tems-us.si](https://shelfie.tems-us.si/). LiteSpeed posreduje zahteve procesu Node, ki zažene `.output/server/index.mjs`.
- Aplikacija uporablja pooled povezavo do Neona. Pred zagonom nove verzije migracije izvedeva prek neposredne povezave.
- `/health` preveri, ali aplikacija odgovarja, `/health/ready` pa še povezavo z bazo. V dnevniku zahtevo poiščeva po `X-Request-Id`.
- GitHub Actions trenutno izvede lint, preverjanje tipov, teste, build in lint OpenAPI. Samodejna postavitev iz `main` je še za final.
- Za lokalni prikaz imava [Docker Compose](run-docker.md). Odločitev o produkcijskem gostovanju je v [ADR 0003](decisions/0003-directadmin-deployment.md).
