# 0001. Tehnološki sklad: Nuxt + SQLite + Drizzle

- **Status:** accepted. Odločitev o bazi sva kasneje spremenila v [ADR 0002](0002-postgresql.md).
- **Date:** 2026-11-06
- **Deciders:** Simon Jerina, Matej Suhadolc

## Context

Projekt delava v dvoje. Potrebujeva splet, REST API in kasneje še mobilni odjemalec z AI funkcijami. Iskala sva sklad, pri katerem lahko čim več narediva v enem projektu in večkrat uporabiva iste tipe.

## Options considered

1. **Nuxt, SQLite in Drizzle.** Vue in API sta lahko v istem projektu. SQLite je za začetek enostaven, ker je baza ena datoteka.
2. **ASP.NET Core, EF Core in PostgreSQL z ločenim frontendom.** Dobra ločitev spleta in API-ja, za dva projekta pa bi porabila več časa za postavitev.
3. **Express ali NestJS, Prisma in PostgreSQL z ločenim frontendom.** Še vedno bi lahko vse pisala v TypeScriptu. Splet in API bi imela vsak svoj projekt.

Za ORM sva primerjala Prisma in Drizzle. Pri Drizzlu nama je ustrezalo, da je shema v TypeScriptu in da so poizvedbe blizu SQL-u.

## Decision

Izbrala sva Nuxt in Drizzle. Na začetku sva vzela SQLite, da sva lahko delala lokalno takoj. Prvotni predlog za mobilni del je bil PWA. Mobilni odjemalec je zdaj ločena naloga za final.

## Consequences

- Splet in API imava v enem projektu in lahko uporabljava skupne tipe.
- Pravila za izposojo in rezervacije imava v storitvah, da jih lahko uporablja vsak odjemalec API-ja.
- SQLite v produkciji potrebuje trajno datoteko. Za produkcijsko bazo sva zato izbrala PostgreSQL v [ADR 0002](0002-postgresql.md).
