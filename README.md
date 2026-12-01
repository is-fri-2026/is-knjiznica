# Shelfie

> Shelfie je informacijski sistem za manjše knjižnice v študentskih domovih, društvih in klubih. Člani lahko poiščejo knjigo, preverijo, ali je prosta, jo rezervirajo in spremljajo svoje izposoje. Skrbniki urejajo katalog ter beležijo izposoje in vračila.

## Authors

| Name           | GitHub       | Main responsibilities                |
| -------------- | ------------ | ------------------------------------ |
| Simon Jerina   | @simonjerina | Frontend, testiranje, AI integracija |
| Matej Suhadolc | @JRsuhi      | Backend, podatkovna baza, frontend   |

## Live system

| Part         | URL                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| Web app      | [shelfie.tems-us.si](https://shelfie.tems-us.si/)                                                        |
| API (+ docs) | [API dokumentacija](https://shelfie.tems-us.si/docs), [OpenAPI](https://shelfie.tems-us.si/openapi.yaml) |
| Health check | [Health](https://shelfie.tems-us.si/health), [povezava z bazo](https://shelfie.tems-us.si/health/ready)  |
| Mobile app   | Načrtovana za final                                                                                      |

## Architecture

Splet in API sta v isti aplikaciji Nuxt. Vue kliče Nitro, ta pa prek Drizzla dostopa do PostgreSQL. Produkcija teče na DirectAdminu z LiteSpeedom, baza je na Neonu.

```mermaid
flowchart LR
    Web["Vue"] --> API["Nitro REST API"]
    API --> Services["Katalog, članstva, izposoja"]
    Services --> DB[("PostgreSQL")]
```

Več je v [docs/architecture.md](docs/architecture.md).

## Stack

| Part          | Technology                                 |
| ------------- | ------------------------------------------ |
| Backend       | Nuxt 4, Nitro, TypeScript, Zod             |
| Web front end | Vue 3, Nuxt UI 4                           |
| Database      | PostgreSQL, Drizzle ORM                    |
| Mobile        | Tehnologije še nisva izbrala               |
| Cloud         | DirectAdmin, LiteSpeed, Node.js 24 in Neon |
| LLM provider  | OpenAI je v načrtu za final                |

Zakaj sva izbrala ta sklad in gostovanje, je zapisano v [docs/decisions/](docs/decisions/).

## Running locally

### Prerequisites

- Node.js 24 in Bun 1.x za razvoj
- Lokalni PostgreSQL ali ločena razvojna baza na Neonu
- Docker za kontejnerski prikaz. Če želiš samo lokalno bazo, iz korena projekta zaženi `docker compose up -d db`.

### Configuration (secrets)

V `src/web` kopiraj `.env.example` v `.env` in nastavi spodnje vrednosti. Za oba ključa uporabi ločeni naključni vrednosti z vsaj 32 znaki. Datoteka `.env` ostane lokalna.

| Spremenljivka           | Za kaj jo uporabljamo                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Povezava aplikacije z bazo. Na Neonu uporabimo pooled povezavo.                             |
| `DATABASE_URL_UNPOOLED` | Neposredna povezava za migracije in demo podatke. Lokalno je lahko ista kot `DATABASE_URL`. |
| `NUXT_APP_SECRET`       | Ključ za sejni piškotek.                                                                    |
| `NUXT_JWT_SECRET`       | Ključ za podpis žetonov API-ja.                                                             |

### Start

```sh
cd src/web
bun install --frozen-lockfile
bun run db:migrate
bun run db:seed
bun run dev
```

Odpri [localhost:3000](http://localhost:3000). `db:seed` zaženi enkrat na prazni demo bazi. Demo računi so v [podatkovnem modelu](docs/data-model.md#demo-podatki).

Za celoten lokalni zagon v kontejnerjih glej [zagon z Dockerjem](docs/run-docker.md).

### Tests

```sh
cd src/web
bun run lint
bun run typecheck
bun run test
bun run build
```

Testi za bazo uporabljajo PGlite. OpenAPI preveriš iz korena projekta z `npx --yes @redocly/cli@latest lint docs/api/openapi.yaml`. Navodila za ročni prikaz `401` in `403` so v [api-tests/README.md](api-tests/README.md).

### Mobile app

Mobilni odjemalec je še v načrtu. Uporabil bo isti REST API, prijavo pa že podpira `POST /api/auth/token`.

## Documentation

| Document                                       | Content                                      |
| ---------------------------------------------- | -------------------------------------------- |
| [docs/proposal.md](docs/proposal.md)           | Problem, uporabniki in uporabniške zgodbe    |
| [docs/data-model.md](docs/data-model.md)       | Diagram baze, pravila in demo računi         |
| [docs/architecture.md](docs/architecture.md)   | Aplikacija in postavitev                     |
| [docs/permissions.md](docs/permissions.md)     | Pravice v Shelfieju in v posamezni knjižnici |
| [docs/api/openapi.yaml](docs/api/openapi.yaml) | REST API                                     |
| [docs/run-docker.md](docs/run-docker.md)       | Lokalni kontejnerski demo                    |
| [docs/agent.md](docs/agent.md)                 | Načrt za agenta in njegova orodja            |
| [docs/decisions/](docs/decisions/)             | Odločitve o skladu, bazi in gostovanju       |
| [docs/ai-usage-log.md](docs/ai-usage-log.md)   | Kje sva uporabljala AI                       |
