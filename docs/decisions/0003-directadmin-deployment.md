# 0003. Gostovanje na DirectAdminu

- **Status:** accepted
- **Date:** 2026-12-01
- **Deciders:** Matej Suhadolc

## Context

Za Shelfie že imava na voljo strežnik z DirectAdminom in LiteSpeedom, baza pa je na Neonu. Za javni dostop potrebujeva HTTPS. Za midterm imava tudi lokalni zagon backenda v kontejnerju.

## Options considered

1. **Node.js na obstoječem strežniku.** Uporabiva domeno in gostovanje, ki ju že imava. Urediti morava še samodejno postavitev.
2. **Upravljana platforma za kontejnerje.** Na njej bi lahko uporabila isti Dockerfile kot lokalno, potrebovala pa bi novo okolje za aplikacijo.

## Decision

Shelfie je na [shelfie.tems-us.si](https://shelfie.tems-us.si/). Na strežniku uporabljava Node.js 24 za LiteSpeedom, baza ostane na Neonu. Za lokalni prikaz uporabiva [Docker Compose](../run-docker.md).

## Consequences

Za novo verzijo v `src/web` narediva `bun run build` in na strežnik preneseva celotno mapo `.output`. Pred ponovnim zagonom iz izvorne mape `src/web` zaženeva `bun run db:migrate` prek neposredne povezave do Neona. Strežnik zažene `node .output/server/index.mjs`, povezave in ključe pa dobi iz okolja.

Po postavitvi preveriva [health](https://shelfie.tems-us.si/health) in [povezavo z bazo](https://shelfie.tems-us.si/health/ready). Za final morava postavitev še povezati z `main` in na zagovoru pokazati dnevnike.
