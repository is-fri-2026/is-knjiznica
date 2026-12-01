# 0002. PostgreSQL namesto SQLite, gostovanje na Neon

- **Status:** accepted
- **Date:** 2026-11-30
- **Deciders:** Simon Jerina, Matej Suhadolc
- **Nadomešča:** izbiro baze iz [ADR 0001](0001-stack.md)

## Context

Najprej sva vzela SQLite, ker je bil lokalni zagon preprost. Za final potrebujeva upravljano bazo. Pri izposoji in čakalni vrsti se lahko tudi zgodi, da dva uporabnika hkrati želita isti izvod.

## Options considered

1. **Neon PostgreSQL.** Upravljana baza z ločenimi vejami za razvoj, če jih potrebujeva. Aplikacijo lahko imava pri drugem ponudniku.
2. **Railway PostgreSQL.** Smiselna možnost, če bi na Railwayu gostovala tudi aplikacijo.
3. **Azure Database for PostgreSQL.** Druga možnost za upravljano bazo, za katero bi morala urediti še okolje na Azure.
4. **SQLite ali libSQL.** Manj sprememb na začetku, pri lokalni SQLite datoteki pa bi morala sama urediti trajno shrambo za produkcijo.

## Decision

Prešla sva na PostgreSQL in obdržala Drizzle. V produkciji uporabljava Neon. Aplikacija uporablja pooled povezavo, migracije pa zaženeva prek neposredne povezave.

## Consequences

- Lokalno lahko uporabiva svoj PostgreSQL ali storitev `db` iz Docker Compose. Testi v PGlite zaženejo iste migracije.
- Delni unikatni indeksi in transakcije nama pomagajo pri pravilih, kot je ena aktivna izposoja na izvod.
- Povezovalna niza do baze hraniva v okolju. Gostovanje aplikacije je opisano v [ADR 0003](0003-directadmin-deployment.md).
