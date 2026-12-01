# AI Agent

## Task

Za final imava v načrtu agenta, ki poišče knjigo na opisano temo, preveri, ali je prosta, in pogleda, katere uporabnikove izposoje lahko podaljša. Najprej pokaže, kaj namerava narediti. Rezervacijo in podaljšanja pošlje na API, ko uporabnik potrdi predlog.

## Where it runs

Pogovor bo v spletni aplikaciji. Klici modela bodo na strežniku. Za LLM imava v načrtu OpenAI, model bova izbrala med izvedbo.

## Tools

| Tool             | Description (as given to the model)            | Parameters               | API endpoint                                                  | Write? (needs confirmation) |
| ---------------- | ---------------------------------------------- | ------------------------ | ------------------------------------------------------------- | :-------------------------: |
| `search_catalog` | Poišči knjige po besedilu in filtrih.          | Besedilo in filtri       | `GET /api/books`                                              | —                           |
| `get_book`       | Preveri izvode in razpoložljivost knjige.      | ID knjižnice in knjige   | `GET /api/libraries/{libraryId}/books/{bookId}`               | —                           |
| `list_my_loans`  | Prikaži moje izposoje in možnosti podaljšanja. | Filter izposoj           | `GET /api/me/loans`                                           | —                           |
| `reserve_book`   | Rezerviraj izbrano knjigo.                     | ID knjižnice in knjige   | `POST /api/libraries/{libraryId}/books/{bookId}/reservations` | ✓                           |
| `renew_loan`     | Podaljšaj izbrano izposojo.                    | ID knjižnice in izposoje | `POST /api/libraries/{libraryId}/loans/{loanId}/renew`        | ✓                           |

## Guardrails

- [ ] Orodja kličejo API v imenu prijavljenega uporabnika. API preveri članstvo, vlogo in lastništvo.
- [ ] Strežnik pred rezervacijo ali podaljšanjem preveri, ali je uporabnik potrdil prav ta predlog.
- [ ] Omejitev števila korakov določiva med izvedbo.
- [ ] Strežnik preveri strukturiran izhod modela in argumente orodij.
- [ ] V dnevnik zapiševa orodje, rezultat in ID zahteve. Ključ LLM in uporabniški žetoni ostanejo zunaj dnevnika.

## Evaluation scenarios

| Scenario                                           | Expected outcome                                               | Result        |
| -------------------------------------------------- | -------------------------------------------------------------- | ------------- |
| Knjiga je prosta in izposojo je mogoče podaljšati. | Agent pokaže obe dejanji in po potrditvi izpiše njun rezultat. | Za testiranje |
| Uporabnik zavrne predlog.                          | Rezervacija in podaljšanje se ne izvedeta.                     | Za testiranje |
| Knjiga ali izposoja med pogovorom spremeni stanje. | Agent pokaže razlog, ki ga vrne API.                           | Za testiranje |
| Model vrne napačen format ali se ne odzove.        | Uporabnik lahko nadaljuje z običajnim iskanjem.                | Za testiranje |
