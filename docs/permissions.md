# Pravice

Vloga velja **za posamezno knjižnico** (`MEMBERSHIP.role`): `member` ⊂ `curator` ⊂ `admin`. Pravila so v `src/web/shared/utils/abilities.ts` in jih uporabljata strežnik (`authorize`) in UI (`<Can>`). Strežnik vedno preveri vlogo **in** lastništvo.

| Pravica (ability) | Član | Blokiran član | Skrbnik | Admin |
|---|:-:|:-:|:-:|:-:|
| `createLibrary` (postane admin) | ✓ | ✓ | ✓ | ✓ |
| `viewLibrary`, `viewCatalog` | ✓ | ✓ | ✓ | ✓ |
| `viewMemberLoans` — lastne | ✓ | ✓ | ✓ | ✓ |
| `viewMemberLoans` — tuje | ✗ | ✗ | ✓ | ✓ |
| `cancelReservation` — lastne / tuje | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ | ✓ / ✓ |
| `reserveBook` | ✓ | ✗ | ✓ | ✓ |
| `renewLoan` — lastne / tuje | ✓ / ✗ | ✗ / ✗ | ✓ / ✓ | ✓ / ✓ |
| `leaveLibrary` | ✓ | ✗ | ✓ | ✓ (če ostane drug admin) |
| `manageCollection` (knjige, izvodi, CSV) | ✗ | ✗ | ✓ | ✓ |
| `manageLoans` (izposoja, vračilo, zamude, vrste) | ✗ | ✗ | ✓ | ✓ |
| `viewMembers` | ✗ | ✗ | ✓ | ✓ |
| `blockMember` — člana | ✗ | ✗ | ✓ | ✓ |
| `blockMember` — skrbnika/admina | ✗ | ✗ | ✗ | ✓ |
| `manageLibrary` (ime, pravila izposoje) | ✗ | ✗ | ✗ | ✓ |
| `manageMembers` (dodaj, vloge, odstrani) | ✗ | ✗ | ✗ | ✓ |
| `deleteLibrary` | ✗ | ✗ | ✗ | ✓ |

- **Nečlan** dobi pri vseh pravicah knjižnice **404** (knjižnica ostane skrita), član brez vloge **403**.
- Blokiran skrbnik/admin izgubi vse pravice skrbnika, dokler ni odblokiran. Nihče ne more blokirati sebe.
- Zadnjega aktivnega admina ni mogoče odstraniti, degradirati ali blokirati (sprožilec `library_has_admin`).
- **Pogledi čez vse knjižnice** (`GET /api/books`, `/api/genres`, `/api/me/loans`, `/api/me/reservations`) zajemajo samo knjižnice, katerih član je klicatelj (tudi blokiran, ker obdrži pravico branja), in samo njegove lastne izposoje in rezervacije. Filter `?library=` na knjižnico, katere član ni, vrne **404**. Pravilo je v `server/services/my-libraries.ts`.
- **Neprijavljen obiskovalec** vidi javni katalog: `GET /api/books`, `/api/genres` in stran knjige (`GET /api/libraries/:id/books/:bookId`) čez **vse** knjižnice, samo za branje, brez imen izposojevalcev in čakajočih. Izposoja, rezervacija in vse ostalo zahtevajo prijavo (401) in članstvo. Prijavljen uporabnik še naprej vidi samo svoje knjižnice. Neveljaven bearer žeton vrne 401, ne javnega pogleda.

## Uporaba na strežniku
```ts
export default defineEventHandler(async (event) => {
  const { libraryId } = await paramsValid(event, z.object({ libraryId: z.coerce.number().int() }))
  const { user, access } = await requireLibraryAccess(event, libraryId) // 401, če ni prijave
  await authorize(event, manageLoans, access)                           // 404 / 403
  return checkOut(user, libraryId, body).catch(rethrowDbError)          // 409 ob kršitvi pravil
})
```

## Uporaba v UI
```vue
<Can :ability="manageCollection" :args="[access]"><UButton>Dodaj knjigo</UButton></Can>
```
`access` (`{ role, status }`) naj API vrne skupaj s knjižnico (npr. `GET /api/libraries/:id` → `myMembership`).
