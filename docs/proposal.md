# Predlog projekta — Shelfie

**Shelfie** je informacijski sistem za upravljanje manjših, neformalnih knjižnic v študentskih domovih, društvih in klubih. Člani prek spleta ali telefona iščejo po katalogu ter si izposojajo, rezervirajo in podaljšujejo knjige. Skrbniki (običajno prostovoljci) v njem vodijo zbirko in izposojo.

## Problem

Študentski domovi, društva in klubi imajo pogosto svoje manjše knjižnice, ki jih vodijo prostovoljci v preglednicah ali pa sploh ne, zato knjige izginjajo in nihče ne ve, kdo ima kaj. Skrbnik ni stalno prisoten, zato člani ne vedo, ali je knjiga na voljo, rezervacije pa potekajo »na besedo«.

**Zakaj obstoječa orodja tega ne rešijo:** COBISS je namenjen pravim knjižnicam z zaposlenimi knjižničarji in je za takšne zbirke predrag in prezapleten. Preglednice nimajo vlog, rokov, čakalnih vrst ali opomnikov, aplikacije za osebne knjižne police (npr. Goodreads) pa ne podpirajo izposoje med člani. Shelfie zapolni to vrzel: enostavno vodenje izposoje, rezervacij in rokov vračila, člani pa do knjig dostopajo tudi s telefonom.

## Uporabniki in vloge

En uporabnik je lahko član več knjižnic (npr. doma in društva), **vloga pa velja za posamezno knjižnico**.

| Vloga         | Opis                                           | Kaj lahko počne                                                                                                                                      |
| ------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Član          | Stanovalec doma ali član društva/kluba         | Išče po katalogu, vidi razpoložljivost, rezervira knjige, pregleduje in podaljšuje **svoje** izposoje, uporablja mobilno aplikacijo in AI asistenta  |
| Skrbnik       | Prostovoljec, ki skrbi za knjižnico            | Vse kot član + upravlja knjige in izvode, izposoja in sprejema vrnjene izvode, upravlja rezervacije, vidi izposoje z zamudo, blokira/odblokira člane |
| Administrator | Upravitelj knjižnice (npr. predsednik društva) | Vse kot skrbnik + upravlja članstva in vloge, nastavlja pravila izposoje (trajanje, največ izposoj, največ podaljšanj, rok prevzema rezervacije)     |

### Pravila avtorizacije (preverja strežnik)

| Dejanje                                               | Član | Skrbnik | Admin |
| ----------------------------------------------------- | :--: | :-----: | :---: |
| Iskanje po katalogu svoje knjižnice                   | ✓    | ✓       | ✓     |
| Rezervacija, ogled in podaljšanje **lastnih** izposoj | ✓    | ✓       | ✓     |
| Ogled izposoj drugih članov                           | ✗    | ✓       | ✓     |
| Dodajanje/urejanje knjig in izvodov                   | ✗    | ✓       | ✓     |
| Izposoja in vračilo izvoda                            | ✗    | ✓       | ✓     |
| Blokiranje člana                                      | ✗    | ✓       | ✓     |
| Upravljanje članstev, vlog in pravil                  | ✗    | ✗       | ✓     |

Katalog in imenik sta javna. Ko se uporabnik prijavi, lahko zaprosi za članstvo ali uporablja pravice, ki jih že ima v knjižnici. Skrbnik Shelfieja odloča o predlogih za nove knjižnice. Vlogo in lastništvo pri izposoji preverimo na strežniku. Več je v [permissions.md](permissions.md).

## Uporabniške zgodbe

Oblika: _Kot <vloga> želim <cilj>, da <korist>._ Prioriteta (MoSCoW): **M** — must, **S** — should, **C** — could, **W** — won't (ne v tej različici).

| #   | Zgodba                                                                                                                                                        | Prioriteta | Mejnik  | Issue |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------- | ----- |
| 1   | Kot **član** želim iskati po katalogu po naslovu, avtorju, ISBN ali žanru in videti, koliko izvodov je na voljo, da vem, ali si knjigo lahko izposodim takoj. | M          | midterm | #2    |
| 2   | Kot **skrbnik** želim dodajati, urejati in odstranjevati knjige ter njihove izvode, da se katalog ujema s stanjem na polici.                                  | M          | midterm | #3    |
| 3   | Kot **skrbnik** želim izvod izposoditi članu in ga ob vrnitvi sprejeti nazaj, da je vsaka izposoja zabeležena z rokom vračila.                                | M          | midterm | #4    |
| 4   | Kot **član** želim videti svoje trenutne izposoje in njihove roke vračila, da knjige vrnem pravočasno.                                                        | M          | midterm | #5    |
| 5   | Kot **član** želim rezervirati prost izvod za prevzem ali se pridružiti čakalni vrsti, ko so izvodi zasedeni.                                                 | M          | midterm | #6    |
| 6   | Kot **član** želim izposojo podaljšati prek spleta, da lahko knjigo obdržim dlje, ne da bi iskal skrbnika.                                                    | S          | midterm | #7    |
| 7   | Kot **skrbnik** želim videti seznam izposoj z zamudo, da lahko opomnim člane in dobim knjige nazaj.                                                           | S          | midterm | #8    |
| 8   | Kot **administrator** želim upravljati članstva, vloge in pravila izposoje, da knjižnico prilagodimo svojim pravilom.                                         | S          | midterm | #9    |
| 9   | Kot **član** želim na telefonu opisati ali fotografirati knjigo, da jo najdem v katalogu, preverim razpoložljivost in jo rezerviram.                          | M          | final   | #10   |
| 10  | Kot **član** želim z naravnim jezikom opisati, kaj iščem (npr. »nekaj o grafih za začetnike«), da najdem ustrezne knjige, tudi če ne poznam točnih naslovov.  | M          | final   | #11   |
| 11  | Kot **član** želim AI asistenta, ki po moji potrditvi poišče knjigo, jo rezervira in podaljša moje izposoje, da lahko vse opravim v enem pogovoru.            | M          | final   | #12   |
| 12  | Kot **član** želim prejeti obvestilo, ko je moja rezervirana knjiga pripravljena ali ko se izteka rok izposoje, da ne zamudim prevzema ali roka vračila.      | C          | final   | #13   |
| 13  | Kot **skrbnik** želim zbirko uvoziti iz preglednice (CSV), da mi obstoječih knjig ni treba vnašati ročno.                                                     | C          | final   | #14   |

Zgodbi 9 in 10 bova združila v AI iskanje. Uporabnik bo lahko knjigo opisal, prilepil sliko ali jo poslikal s telefonom. Iz zadetka bo lahko odprl katalog, preveril razpoložljivost in oddal rezervacijo.

**Won't (zavestno izven obsega):**

- Povezava s COBISS — ciljamo zbirke, ki niso v COBISS.
- Zamudnine in spletna plačila — prostovoljne knjižnice ne pobirajo denarja; namesto tega blokada izposoje ob zamudi.
- Medknjižnična izposoja (knjiga iz ene knjižnice v drugo).

### Kriteriji sprejemljivosti (Must)

**1 — iskanje po katalogu**

- **Če** katalog vsebuje »Uvod v algoritme« s 3 izvodi, od katerih je 1 izposojen, **ko** član išče »algoritmi«, **potem** se knjiga prikaže z oznako _na voljo 2 od 3_.
- _Neuspešna pot:_ **če** ni zadetkov, **potem** sistem to jasno sporoči.

**2 — upravljanje zbirke**

- **Če** je uporabnik skrbnik, **ko** doda knjigo z ISBN in 2 izvodoma, **potem** je knjiga v katalogu s 2 razpoložljivima izvodoma.
- _Neuspešna pot:_ izvoda, ki je izposojen, ni mogoče odstraniti; član, ki pokliče ta endpoint, dobi 403.

**3 — izposoja in vračilo**

- **Če** ima član manj kot največ dovoljenih izposoj in nobene zamude, **ko** mu skrbnik izposodi razpoložljiv izvod, **potem** se ustvari izposoja z rokom _danes + trajanje izposoje_ in izvod je označen kot izposojen.
- **Ko** je izvod vrnjen in nekdo čaka v vrsti, **potem** izvod preide v stanje _na prevzemu_ za prvega v vrsti.
- _Neuspešna pot:_ **če** ima član izposojo z zamudo, je blokiran ali je dosegel omejitev, **potem** se izposoja zavrne z razlogom.

**4 — moje izposoje**

- **Če** ima član 2 aktivni izposoji, **ko** odpre »Moje izposoje«, **potem** vidi obe z rokom vračila, zamujene so označene.
- _Neuspešna pot:_ zahteva za izposoje drugega člana vrne 403.

**5 — rezervacija in čakalna vrsta**

- **Če** so vsi izvodi izposojeni, **ko** član rezervira knjigo, **potem** je dodan na konec vrste in vidi svoje mesto.
- **Če** je izvod prost in je član na vrsti, je izvod takoj pripravljen za prevzem. Član vidi oznako izvoda in rok prevzema.
- **Ko** je izvod vrnjen, se hrani za prvega v vrsti _N_ dni (pravilo knjižnice); če ga ne prevzame, rezervacija poteče in izvod gre naslednjemu.
- _Neuspešna pot:_ rezervacija se zavrne, če knjiga nima izvoda za izposojo ali če jo član že ima izposojeno ali rezervirano.

**9 — iskanje knjige na telefonu (načrtovano)**

- **Če** je knjiga v katalogu, **ko** član pošlje opis ali sliko knjige, **potem** lahko odpre zadetek, preveri razpoložljivost in rezervira knjigo.
- _Neuspešna pot:_ **če** knjige ni mogoče prepoznati ali je ni v katalogu, sistem to sporoči in ponudi iskanje po naslovu ali ISBN.

**10 — iskanje v naravnem jeziku**

- **Ko** član vpiše »lahek uvod v strojno učenje v slovenščini«, **potem** LLM vrne strukturiran filter (JSON po shemi), iskanje se izvede na našem API-ju, vsak zadetek ima kratko razlago.
- _Neuspešna pot:_ **če** je odgovor LLM neveljaven ali storitev ni dosegljiva, sistem preklopi na navadno iskanje po ključnih besedah.

**11 — AI agent**

- **Ko** član reče »Poišči razpoložljivo knjigo o podatkovnih bazah, jo rezerviraj in podaljšaj moje izposoje«, **potem** agent prek API-ja zbere podatke in prikaže načrt (katera rezervacija, katera podaljšanja) ter **ne izvede ničesar pred potrditvijo**.
- _Neuspešna pot:_ **če** član zavrne, se nič ne spremeni; **če** pravila podaljšanje prepovedujejo, API to zavrne, agent pa razlog pojasni.

## Uporaba mobilne aplikacije

Za final bova naredila ločeno mobilno aplikacijo. Tehnologije še nisva izbrala. Prijava bo šla prek `/api/auth/token`, žeton pa bova shranila v varno shrambo naprave. Prek javnega API-ja bo mogoče prikazati, dodati in urediti vsaj eno entiteto. Na telefonu bova pokrila tudi nalaganje, napake in primer brez povezave. Članu bosta prišla prav iskanje ob polici in pregled rokov vračila.

## AI funkcionalnosti

- **Iskanje v naravnem jeziku.** Uporabnik opiše, kaj išče. Model vrne JSON s ključnimi besedami in filtri. Naš strežnik ga preveri in uporabi za iskanje po katalogu. Če model ne odgovori ali vrne napačen format, uporabimo navadno iskanje.
- **Agent.** Agent poišče knjigo in izposoje, ki jih je mogoče podaljšati. Uporabniku pokaže, kaj predlaga. API pokliče v imenu uporabnika in šele po potrditvi izvede rezervacijo in podaljšanja. Podrobnosti so v [agent.md](agent.md).

## Načrt in tveganja

**Midterm (30. 11. – 4. 12. 2026).** Pokaževa splet in bazo, zgodbe 1–5 (Must) in 6–8 (Should), prijavo in vloge. Za lokalni zagon imava Docker. V repozitoriju so še testi, CI in navodila za zagon.

**Final (11. – 15. 1. 2027).** Dokončava mobilno aplikacijo, AI iskanje (9–10) in agenta (11). Če ostane čas, pridejo na vrsto še zgodbe 12–13. Aplikacija je že na [shelfie.tems-us.si](https://shelfie.tems-us.si/). Za final morava postavitev še povezati z `main` in pripraviti prikaz dnevnikov. Glej [ADR 0003](decisions/0003-directadmin-deployment.md).

| Tveganje                                                          | Načrt                                                                                               |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Obseg mobilnega odjemalca                                         | Najprej izvedemo prijavo, varno hrambo žetona in zahtevane operacije nad eno entiteto.              |
| Samodejna postavitev                                              | Pred finalom poveževa postavitev z `main` in preveriva migracije, oba health endpointa in dnevnike. |
| Nezanesljiv izhod LLM                                             | Validacija sheme, rezervno navadno iskanje, potrditev pred vsakim pisanjem.                         |
| Logika čakalne vrste je zahtevna (sočasne vrnitve in rezervacije) | Logika v servisnem sloju, transakcije, testi za robne primere pred midtermom.                       |
| Obseg za 2 osebi v 9 tednih                                       | Must zgodbe najprej; Could (12–13) samo, če ostane čas.                                             |
