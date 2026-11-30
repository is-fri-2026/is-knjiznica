# 0002. PostgreSQL namesto SQLite, gostovanje na Neon

- **Status:** proposed
- **Date:** 2026-11-30
- **Deciders:** Simon Jerina, Matej Suhadolc
- **Nadomešča:** del odločitve [0001](0001-stack.md) o bazi (SQLite)

## Context
V [0001](0001-stack.md) smo izbrali SQLite. Predmet zahteva **upravljano (oblačno) bazo** v produkciji, avtomatsko postavitev iz `main` in integracijske teste proti pravi bazi. SQLite potrebuje trajni disk na strežniku aplikacije, ima enega zapisovalca in ga ponudniki ne ponujajo kot upravljane storitve (razen libSQL/Turso).

## Options considered
1. **PostgreSQL na Neon** — upravljan serverless Postgres, brezplačni paket brez kreditne kartice, ustavi se ob neaktivnosti, *branching* (ločena baza za vsak PR ali teste). *Slabosti:* hladni zagon po neaktivnosti (~0,5 s), omejitve brezplačnega paketa (prostor, računske ure).
2. **PostgreSQL na Railway** — priporočen pri predmetu, baza in aplikacija pri istem ponudniku. *Slabosti:* po preizkusu plačljivo (Hobby 5 $/mesec), brezplačni paket zaspi.
3. **Azure Database for PostgreSQL** — isti ponudnik kot Azure for Students. *Slabosti:* ni v brezplačnem paketu, porablja kredit.
4. **Ostati pri SQLite / libSQL (Turso)** — brez menjave. *Slabosti:* lokalni razvoj in testi delajo nad drugim pogonom kot produkcija (libSQL), manj podpore v orodjih (Testcontainers).

## Decision
**PostgreSQL**, lokalno v Dockerju (`docker compose up -d db`), v produkciji na **Neon**. Drizzle ostane (dialekt `postgresql`, gonilnik `node-postgres`), zato se koda poizvedb ne spremeni. Migracije izvede ločen korak v CD (`bun run db:migrate`) pred zagonom nove različice, lokalno pa storitev `migrate` v `docker-compose.yml`.

## Consequences
- Lažje: isti pogon lokalno, v testih (Testcontainers / Postgres v CI) in v produkciji; pravi sočasni zapisovalci in transakcije za čakalno vrsto; `timestamptz`, enumi in delni unikatni indeksi (npr. ena aktivna izposoja na izvod).
- Težje: za lokalni razvoj je potreben Docker; povezovalni niz za Neon je skrivnost (GitHub Secrets in nastavitve ponudnika aplikacije).
- Aplikacija (Docker kontejner) teče ločeno od baze; ponudnik za aplikacijo bo določen v ADR za postavitev.
