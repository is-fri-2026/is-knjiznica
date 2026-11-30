# AI Usage Log

Log every **meaningful** use of AI tools (not tab completions or one-line fixes).
The rules are in `AI-POLICY.md` in the course materials repository.

| Date | Who | Tool | What we asked / delegated | Result: kept / changed / rejected, and why |
|------|-----|------|---------------------------|--------------------------------------------|
| 2026-11-06 | @simonjerina | Claude | Brainstorming tem, osnutek predloga projekta, podatkovnega modela, arhitekture in ADR 0001 | Spremenjeno: problem preusmerjen na neformalne knjižnice (zaradi COBISS), zamudnine zamenjane z blokado, mobilni odjemalec kot PWA, sklad izbrali sami (Nuxt, SQLite, Drizzle); vse pregledano |
| 2026-11-30 | @JRsuhi | Claude Code | Postavitev Nuxt projekta v `src/web`, prehod s SQLite na PostgreSQL (Drizzle 1.0 RC), pomožne funkcije (Problem Details, validacija, paginacija, avtentikacija s piškotkom in JWT, dnevniki), Docker, CI, ADR 0002 | Pregledamo; PWA odstranjena (ni odobrena), mobilni odjemalec še ni izbran |
| 2026-11-30 | @simonjerina | Claude Code | En katalog in en seznam izposoj čez vse moje knjižnice (`/api/books`, `/api/genres`, `/api/me/loans`, `/api/me/reservations`), nova navigacija, stran »AI iskanje« namesto skeniranja ISBN, umirjene animacije, 13 dodatnih demo knjig | Obdržano po pregledu v brskalniku; skeniranje ISBN zamenjano z AI iskanjem (zgodba 9), animirana scena v katalogu odstranjena, ker je motila |
| 2026-11-30 | @simonjerina | Claude Code | Javni katalog: neprijavljeni obiskovalci brskajo katalog in strani knjig vseh knjižnic, prijava je potrebna za izposojo in rezervacijo; testi, OpenAPI, `permissions.md` | Obdržano; obseg (vse knjižnice, prijavljeni še naprej vidijo samo svoje) izbrali sami; dodano, da neveljaven žeton vrne 401 namesto javnega pogleda; preverjeno s testi in v brskalniku |

## Lessons learned
<!-- Where did AI help most? Where did it mislead you? Fill in before each milestone. -->
