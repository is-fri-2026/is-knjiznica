# Pravice

Imava dva nivoja pravic. **Skrbnik Shelfieja** (`users.is_site_admin`) odloča o novih knjižnicah na ravni aplikacije. **Administrator knjižnice** (`memberships.role = admin`) ureja člane, vloge in pravila svoje knjižnice. Isti uporabnik lahko ima obe pravici. Za vsako knjižnico pogledamo njegovo članstvo posebej.

## Pravice na ravni Shelfieja

| Dejanje                                             | Prijavljen uporabnik brez pravice skrbnika Shelfieja | Skrbnik Shelfieja |
| --------------------------------------------------- | :--------------------------------------------------: | :---------------: |
| Predlaga novo knjižnico (`requestLibrary`)          | ✓                                                    | ✓                 |
| Vidi svoje predloge in umakne svoj čakajoči predlog | ✓                                                    | ✓                 |
| Vidi predloge vseh uporabnikov                      | ✗                                                    | ✓                 |
| Odobri ali zavrne predlog (`reviewLibraryRequests`) | ✗                                                    | ✓                 |
| Neposredno ustvari knjižnico (`createLibrary`)      | ✗                                                    | ✓                 |

Prijavljen uporabnik lahko pošlje en čakajoči predlog. Če ga skrbnik Shelfieja odobri, nastane knjižnica in predlagatelj postane njen administrator. Če skrbnik Shelfieja knjižnico ustvari neposredno, je prvi administrator sam. Ob zavrnitvi lahko doda opombo, ki jo vidi predlagatelj. Poti so v [OpenAPI](api/openapi.yaml).

## Pravice v posamezni knjižnici

V knjižnici je uporabnik lahko član (`member`), skrbnik (`curator`) ali administrator (`admin`). Pravila so v `src/web/shared/utils/abilities.ts`. V UI jih uporabljava prek `<Can>`, strežnik pa pravico znova preveri pri zahtevi.

| Pravica (ability)                                                | Član  | Blokiran član | Skrbnik | Administrator knjižnice  |
| ---------------------------------------------------------------- | :---: | :-----------: | :-----: | :----------------------: |
| `viewLibrary`, `viewCatalog`                                     | ✓     | ✓             | ✓       | ✓                        |
| `viewMemberLoans` — lastne                                       | ✓     | ✓             | ✓       | ✓                        |
| `viewMemberLoans` — tuje                                         | ✗     | ✗             | ✓       | ✓                        |
| `cancelReservation` — lastne / tuje                              | ✓ / ✗ | ✓ / ✗         | ✓ / ✓   | ✓ / ✓                    |
| `reserveBook`                                                    | ✓     | ✗             | ✓       | ✓                        |
| `renewLoan` — lastne / tuje                                      | ✓ / ✗ | ✗ / ✗         | ✓ / ✓   | ✓ / ✓                    |
| `leaveLibrary`                                                   | ✓     | ✗             | ✓       | ✓ (če ostane drug admin) |
| `manageCollection` (knjige in izvodi)                            | ✗     | ✗             | ✓       | ✓                        |
| `manageLoans` (izposoja, vračilo, zamude, vrste)                 | ✗     | ✗             | ✓       | ✓                        |
| `viewMembers`                                                    | ✗     | ✗             | ✓       | ✓                        |
| `reviewMembershipRequests` (sprejmi, zavrni prošnjo za članstvo) | ✗     | ✗             | ✓       | ✓                        |
| `blockMember` — člana                                            | ✗     | ✗             | ✓       | ✓                        |
| `blockMember` — skrbnika/admina                                  | ✗     | ✗             | ✗       | ✓                        |
| `manageLibrary` (ime, pravila izposoje)                          | ✗     | ✗             | ✗       | ✓                        |
| `manageMembers` (dodaj, vloge, odstrani)                         | ✗     | ✗             | ✗       | ✓                        |
| `deleteLibrary`                                                  | ✗     | ✗             | ✗       | ✓                        |

- **Katalog** in strani knjig so odprti tudi gostom. Na zaščitenih poteh knjižnice nečlan praviloma dobi `404`, član brez pravice pa `403`. Pri poskusu rezervacije dobi nečlan `403` z razlogom.
- **Imenik knjižnic** na `GET /api/library-directory` je javen. Prijavljen uporabnik vidi še svoje članstvo in čakajočo prošnjo.
- **Prošnjo za članstvo** lahko pošlje vsak prijavljen nečlan. Skrbnik ali administrator knjižnice jo sprejme ali zavrne. Uporabnik lahko svojo prošnjo umakne.
- Blokiran skrbnik ali administrator začasno izgubi pravice v tej knjižnici. Vsaj en administrator v knjižnici mora ostati aktiven. Nihče ne more blokirati sebe.
- `GET /api/books` in `/api/genres` iščeta čez vse knjižnice. `/api/me/loans` in `/api/me/reservations` vrneta samo uporabnikove podatke iz njegovih knjižnic. Filter `?library=` za knjižnico brez članstva vrne `404`.
- Imena izposojevalcev in ljudi v vrsti vidi osebje knjižnice. Ostali vidijo svoje podatke. Zaščitene poti brez prijave vrnejo `401`. Tudi javne poti s prilagojenim odgovorom ob napačnem bearer žetonu vrnejo `401`.

## Uporaba na strežniku

```ts
export default defineEventHandler(async (event) => {
  const { libraryId, user, access } = await libraryContext(event);
  await authorize(event, manageLoans, access);
  const input = await readValid(event, body);
  return checkOut(useDb(), user.id, libraryId, input).catch(rethrowDbError);
});
```

## Uporaba v UI

```vue
<Can :ability="manageCollection" :args="[access]">
  <UButton>Dodaj knjigo</UButton>
</Can>
```

`access` (`{ role, status }`) naj API vrne skupaj s knjižnico (npr. `GET /api/libraries/:id` → `myMembership`).

Za neposreden prikaz `401` in `403` glej [API smoke checks](../api-tests/README.md).
