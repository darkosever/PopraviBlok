# Spec — Nadzorna plošča upravnika (US-12 / F11)

## 1. Namen

Upravniku omogočiti osrednji pregled prijav v svojih blokih z razvrščanjem po prioriteti in starosti, kombiniranimi filtri in števci po statusih. Namen je, da upravnik najprej vidi najnujnejše prijave in hitro navigira do podrobnosti.

## 2. Obseg

**V obsegu:**
- Nova route-level stran `/dashboard` (ime poti dokončno v plan.md), dostopna samo upravniku.
- Izbira bloka (če jih upravnik upravlja več).
- Sortiranje aktivnih prijav po prioriteti (`URGENT` → `NORMAL` → `LOW`), nato po starosti (najstarejša prva).
- Kombinirani filtri: status, kategorija, prioriteta.
- Prikaz starosti prijave v dnevih.
- Števci prijav po statusih na vrhu.
- Navigacija na obstoječ `IssueDetail` ob kliku.
- Vitest testi za ključno logiko (sortiranje, filtriranje, štetje, starost v dnevih).

**Izven obsega:**
- Spreminjanje statusov in triaža s te strani (že pokrito v `IssueDetail` / `TriagePanel`).
- Nove funkcionalnosti nad prijavami (komentarji, obvestila, izvoz) — ločene uporabniške zgodbe.
- Spremembe DB sheme ali RLS politik. Stran bere obstoječo tabelo `issues` preko istega klienta.
- Serviserjev pogled (že pokrit z `TechnicianIssues`).
- Zaščitene poti (CI, migracije, build toolchain).

## 3. Vloge

- **MANAGER (upravnik)** — edini uporabnik, ki vidi nadzorno ploščo. Dostop se preveri enako kot v obstoječem `ManagerPanel` (`memberships.role === 'MANAGER' && status === 'APPROVED'`).
- Drugi uporabniki, ki dostopajo do poti, se preusmerijo na `/` (ali vidijo sporočilo o nedostopnosti — natančno v plan.md).

## 4. Sprejemni kriteriji

**AC-01 — Dostop in izbira bloka**
1. Pot `/dashboard` je zaščitena: nepoverjen uporabnik se preusmeri v `/login`, poverjen ne-upravnik pa na `/`.
2. Če upravnik upravlja en blok, je ta privzeto izbran brez dodatne izbire.
3. Če upravnik upravlja več blokov, je na vrhu prikazan izbirnik blokov; ob menjavi se podatki osvežijo in prikažejo samo za izbrani blok.

**AC-02 — Privzeti vrstni red**
1. Privzeti prikaz vsebuje aktivne prijave izbranega bloka (statusi: vse razen `CLOSED`, `REJECTED`, `MERGED`).
2. Prijave so razvrščene po prioriteti `URGENT` → `NORMAL` → `LOW`; znotraj iste prioritete po `created_at` naraščajoče (najstarejše prve).

**AC-03 — Števci po statusih**
1. Na vrhu je prikazan vrstni niz števcev po statusih, ki odraža trenutno izbrani blok.
2. Števci vsebujejo vse statuse, ki jih obstoječi domenski model pozna (`NEW`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `REOPENED`, `CLOSED`, `REJECTED`); status `MERGED` se ne šteje, dokler ustrezna funkcionalnost ni vpeljana.
3. Števci so izračunani iz podatkov izbranega bloka in se osvežijo ob menjavi bloka ali ob osveževanju strani.

**AC-04 — Filtri**
1. Upravnik lahko filtrira po:
   - statusu (multi-select; privzeto so izbrani vsi aktivni),
   - kategoriji (single ali multi — natančno v plan.md; brez filtra = vse kategorije),
   - prioriteti (multi-select; brez izbire = vse prioritete).
2. Filtri so kombinirani (logični AND med skupinami, OR znotraj skupine).
3. Spreminjanje filtrov takoj posodobi seznam brez ponovnega nalaganja strani.
4. Obstaja gumb "Počisti filtre", ki vrne privzeto stanje.

**AC-05 — Starost prijave**
1. Pri vsaki prijavi na seznamu je prikazano število dni od `created_at` do danes (zaokroženo navzdol, min. 0).
2. Starost se posodablja ob ponovnem izračunu seznama; realnočasovno osveževanje ni zahtevano.

**AC-06 — Odpiranje prijave**
1. Klik na vrstico/kartico prijave navigira na obstoječ `IssueDetail` (`/issues/:id`), kjer upravnik izvede dejanske akcije.
2. Nazaj v `/dashboard` pridemo s standardno navigacijo (brez novih zgodovinskih entitet).

**AC-07 — Prazno stanje in napake**
1. Če po uporabljenih filtrih ni prijav, se prikaže sporočilo "V izbranem obsegu ni prijav.".
2. Ob napaki pri branju se prikaže napis z vzrokom in gumb "Poskusi znova".

**AC-08 — Dostopnost in UI jezik**
1. Celoten UI je v slovenščini, skladen z obstoječim slogom (`issues.css`, `admin.css` — izbira stila v plan.md).
2. Interaktivni elementi imajo dostopne nazive (aria-label, label za `select`).

## 5. Ne-funkcionalne zahteve

- **Performance:** paginacija ni obvezna za MVP (seznam je omejen z obstoječim obsegom bloka). Če iz plan.md izhaja, da se pričakuje > 100 aktivnih prijav na blok, se doda paginacija v stilu obstoječega `Pagination` komponenta.
- **TypeScript strict:** brez `any`, tipi izpeljani iz `database.types.ts`.
- **Testi:** Vitest (`write-test` skill). Testira se čista logika (sort, filter, starost) in osnovni render kriterijev.
- **Konvencije:** skladno z AGENTS.md — route registracija v `main.tsx`, Supabase izključno preko `lib/supabase.ts`, protekcija prek obstoječih route-guard komponent.

## 6. Odvisnosti in predpostavke

- Tabela `issues` in enum-i (`issue_status`, `issue_priority`) že obstajajo in so ustrezni.
- Obstajajo `memberships` z vlogo `MANAGER` in RLS politikami, ki upravniku dovolijo branje prijav lastnih blokov.
- Obstaja komponenta za zaščito poti (`ProtectedRoute`) in pattern za ne-admin role (podoben `AdminRoute`). V plan.md se odloči, ali se uvede nova `ManagerRoute` ali obstoječa dovolj pokrije.

## 7. Izven obsega / odloženo

- Izvoz nadzorne plošče (pokrije US-09).
- Realnočasovno osveževanje preko Supabase Realtime.
- Spreminjanje statusov in akcije na prijavi iz dashboarda (ostanejo v `IssueDetail`).
- Vizualni grafi/diagrami; ta spec pokriva samo števce in seznam.

## 8. Odprta vprašanja za plan.md

1. Multi-select ali single-select za kategorijo in prioriteto? (Priporočilo: multi-select z chip-UI.)
2. Ali uvedemo ločeno `ManagerRoute` komponento, ali razširimo obstoječo logiko?
3. Ali se izračun števcev dela v DB-ju (en RPC z `count` po statusih) ali v klientu po branju aktivnih in pasivnih prijav? (Priporočilo: en izbor + grupiranje v klientu, da ohranimo enostavnost.)
4. Paginacija: da/ne za MVP?
