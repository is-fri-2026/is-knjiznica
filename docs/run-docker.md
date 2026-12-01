# Zagon z Dockerjem

Za lokalni demo imava v Compose spletno aplikacijo in PostgreSQL. Za ta zagon zadostuje Docker.

## Zagon

Na Windows odpri [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) in počakaj, da se zažene. Ukaze poženi iz mape z `docker-compose.yml`.

```sh
docker compose up --build -d
docker compose run --rm migrate bun run db:seed
docker compose ps -a
```

Compose izvede migracije, preden zažene aplikacijo. Demo podatke vstavi enkrat na prazni bazi. Pri naslednjem zagonu lahko preskočiš `db:seed`.

## Preverjanje

- V `docker compose ps -a` mora biti `app` in `db` v stanju `running`. Pri `migrate` pričakuj `Exited (0)`.
- Odpri [aplikacijo](http://localhost:3000), [API dokumentacijo](http://localhost:3000/docs) in [preverjanje baze](http://localhost:3000/health/ready). Preverjanje baze mora vrniti `200` z `{"status":"ok"}`.

Če se kaj ustavi, poglej `docker compose logs app db migrate`. Če sta vrata `3000` ali `5432` zasedena, ustavi lokalni proces, ki uporablja zasedena vrata, in ponovi zagon.

## Demo računi

Vsi imajo geslo `shelfie-demo`.

| Račun                | Vloga                                                                              |
| -------------------- | ---------------------------------------------------------------------------------- |
| `cene@shelfie.test`  | Član Doma Ivana Cankarja.                                                          |
| `bojan@shelfie.test` | Skrbnik Doma Ivana Cankarja.                                                       |
| `eva@shelfie.test`   | Administrator ŠK Trdnjava in članica Doma Ivana Cankarja.                          |
| `gaja@shelfie.test`  | Skrbnica Shelfieja brez članstva v knjižnici. Pregleda predloge za nove knjižnice. |

Ukazi za prikaz `401` in `403` so v [api-tests/README.md](../api-tests/README.md).

## Ustavitev

```sh
docker compose down
```

Baza ostane v Docker volumnu, zato so demo podatki pri naslednjem zagonu še vedno na voljo.
