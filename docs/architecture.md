# Arhitektura

Shelfie je ena **Nuxt** aplikacija: Vue frontend (spletna aplikacija in PWA) in Nitro strežnik (REST API) v istem repozitoriju. Podatki so v **PostgreSQL** prek **Drizzle ORM**, AI funkcionalnosti uporabljajo **OpenAI**. Odločitve in alternative: [0001-stack.md](decisions/0001-stack.md), [0002-postgresql.md](decisions/0002-postgresql.md).

## Komponente

```mermaid
flowchart LR
    subgraph Odjemalci
        Web["Spletna aplikacija<br/>(Nuxt / Vue)"]
        PWA["Mobilna PWA<br/>(Nuxt + @vite-pwa/nuxt,<br/>kamera za ISBN)"]
        Chat["Agent chat<br/>(v spletni aplikaciji in PWA)"]
    end
    subgraph Oblak["Oblak (Docker kontejner + upravljan PostgreSQL)"]
        API["REST API<br/>Nuxt server routes (Nitro)<br/>/api/..."]
        Svc["Servisni sloj<br/>poslovna logika"]
        Agent["Agent<br/>POST /api/agent/chat<br/>OpenAI tool calling"]
        DB[("PostgreSQL (Neon)<br/>Drizzle ORM + migracije")]
    end
    LLM["OpenAI API<br/>structured outputs<br/>+ tool calling"]

    Web -->|HTTPS + sejni piškotek| API
    PWA -->|HTTPS + sejni piškotek| API
    Chat --> Agent
    Agent -->|orodja = klici našega API-ja<br/>s sejo uporabnika| API
    Agent --> LLM
    API --> Svc
    Svc --> DB
    Svc -->|iskanje v naravnem jeziku| LLM
```

## Sloji (strežnik)
- **Predstavitev:** `server/api/**` — Nitro route handlerji; samo validacija vhoda (Zod), DTO-ji in klic servisa.
- **Poslovna logika:** `server/services/**` — izposoje, rezervacije, čakalna vrsta, pravila podaljševanja, avtorizacija po vlogi in lastništvu. Transakcije za operacije, ki spreminjajo več tabel.
- **Dostop do podatkov:** `server/db/**` — Drizzle shema, poizvedbe, migracije (`drizzle-kit`).
- **AI:** `server/ai/**` — LLM iskanje (shema izhoda + validacija) in agent (definicije orodij, potrditveni korak, omejitev korakov, beleženje).
- **Frontend:** `app/pages`, `app/components` — Vue strani za člane, skrbnike in administratorje; ista koda služi kot PWA.

## Avtentikacija in avtorizacija
- Prijava z e-pošto in geslom; seja v šifriranem piškotku `httpOnly` (npr. `nuxt-auth-utils`). Ker sta spletna aplikacija in PWA na isti domeni, uporabljata isti mehanizem.
- Vloga se določi iz `MEMBERSHIP` za knjižnico v zahtevi (`/api/libraries/:libraryId/...`).
- Preverjanje vloge **in** lastništva v servisnem sloju (npr. član lahko podaljša samo svojo izposojo), nikoli samo na frontendu.
- Agent kliče API z uporabnikovo sejo, zato ima natanko iste pravice kot uporabnik.
- **Javni katalog:** katalog (`GET /api/books`, `/api/genres`) in stran knjige je mogoče brskati tudi brez prijave, čez vse knjižnice in samo za branje (brez imen izposojevalcev in čakajočih). Taki endpointi uporabijo `getOptionalAuthUser` (`server/utils/auth.ts`): brez poverilnic je klicatelj gost, poslan neveljaven žeton pa vseeno vrne 401. Izposoja, rezervacija in vse ostalo zahtevajo prijavo in članstvo. Podrobnosti v [permissions.md](permissions.md).

## Postavitev (deployment)

```mermaid
flowchart LR
    Dev["Push / PR na main"] --> CI["GitHub Actions:<br/>lint, testi (Vitest),<br/>OpenAPI lint"]
    CI --> Img["Docker image<br/>(Nuxt Node server)"]
    Img --> Run["Oblak: kontejner"]
    Run --> DB[("PostgreSQL<br/>(Neon)")]
    Run --> LLM["OpenAI API"]
```

- Aplikacija teče kot Node strežnik (`nuxt build`) v Docker kontejnerju (kandidata: Azure Container Apps, Railway), baza je upravljan PostgreSQL na Neon ([0002](decisions/0002-postgresql.md)). Končna izbira ponudnika za aplikacijo v ADR za postavitev (teden 8).
- Migracije izvede ločen korak v CD (`bun run db:migrate`) pred zagonom nove različice; lokalno storitev `migrate` v `docker-compose.yml`.
- Skrivnosti (`OPENAI_API_KEY`, `DATABASE_URL`, `NUXT_APP_SECRET`, `NUXT_JWT_SECRET`) so v okoljskih spremenljivkah ponudnika in GitHub Secrets, nikoli v repozitoriju.
- Health check: `GET /health` (proces živi) in `GET /health/ready` (baza dosegljiva).
- Dnevniki: strukturiran JSON na stdout, z `requestId` (glava `X-Request-Id`) za vsako zahtevo.
