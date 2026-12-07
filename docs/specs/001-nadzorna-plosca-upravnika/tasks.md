# Tasks — Nadzorna plošča upravnika (US-12 / F11)

Referenca: `spec.md`, `plan.md` v isti mapi.

Veja: `feat/nadzorna-plosca-upravnika` (že ustvarjena).

Vrstni red izvedbe izhaja iz plana §8: **čiste funkcije in njihovi testi gredo v zeleno pred pisanjem komponent.** Noben task ne šteje kot "done", dokler kriteriji v "Definition of done" niso izpolnjeni.

---

## T01 — Pure fn: sort

- **Kaj:** Implementiraj `sortByPriorityAndAge` in konstanto `PRIORITY_RANK` skladno s plan.md §4. Stabilno sortiranje: prioriteta `URGENT` → `NORMAL` → `LOW`, znotraj iste prioritete `created_at` naraščajoče.
- **Datoteke:**
  - `frontend/src/lib/dashboard/sort.ts`
  - `frontend/src/lib/dashboard/sort.test.ts`
- **Odvisnosti:** /
- **Definition of done:**
  - Test file pokriva: pravilen prioritetni vrstni red, pravilen starostni vrstni red znotraj iste prioritete, prazen vhod, enovelikostni vhod, mešanica treh prioritet.
  - `cd frontend && npm test -- sort` zelen.
  - `cd frontend && npm run lint` zelen za oba file-a.

---

## T02 — Pure fn: filter

- **Kaj:** Implementiraj `filterIssues` in tip `FilterState` skladno s plan.md §4. Semantika: prazna skupina = "vse"; med skupinami AND, znotraj skupine OR.
- **Datoteke:**
  - `frontend/src/lib/dashboard/filter.ts`
  - `frontend/src/lib/dashboard/filter.test.ts`
- **Odvisnosti:** /
- **Definition of done:**
  - Testi pokrivajo: vsi filtri prazni (vrne vse), samo status, samo prioriteta, samo kategorija, kombinacija vseh treh, neznani `category_id` (vrstico izloči).
  - `cd frontend && npm test -- filter` zelen.
  - `cd frontend && npm run lint` zelen za oba file-a.

---

## T03 — Pure fn: count

- **Kaj:** Implementiraj `countByStatus` in `COUNTED_STATUSES` skladno s plan.md §4. `MERGED` se ne šteje. Rezultat vsebuje vse ključe iz `COUNTED_STATUSES`, tudi tiste z vrednostjo 0.
- **Datoteke:**
  - `frontend/src/lib/dashboard/count.ts`
  - `frontend/src/lib/dashboard/count.test.ts`
- **Odvisnosti:** /
- **Definition of done:**
  - Testi: prazen vhod → vsi 0; mešanica statusov; `MERGED` ignoriran; vrnjeni objekt vsebuje točno `COUNTED_STATUSES` ključe.
  - `cd frontend && npm test -- count` zelen.
  - `cd frontend && npm run lint` zelen.

---

## T04 — Pure fn: age

- **Kaj:** Implementiraj `ageInDays(createdAt, now?)`. Rezultat je `Math.max(0, floor((now - createdAt) / dan))`. `now` je injektabilen za determinističen test.
- **Datoteke:**
  - `frontend/src/lib/dashboard/age.ts`
  - `frontend/src/lib/dashboard/age.test.ts`
- **Odvisnosti:** /
- **Definition of done:**
  - Testi: enak dan = 0, včeraj = 1, čez 30 dni = 30, prihodnost (clock skew) = 0, UTC-robni primer tik pred polnočjo.
  - `cd frontend && npm test -- age` zelen.
  - `cd frontend && npm run lint` zelen.

---

## T05 — API: listDashboardIssues

- **Kaj:** Dodaj funkcijo `listDashboardIssues(buildingId)` v obstoječi file. SELECT skladno s plan.md §4: `id, title, status, priority, location, created_at, category_id, categories(name)`; filter `building_id = ?` in `status NOT IN (CLOSED,REJECTED,MERGED)`; brez `order()` in brez paginacije.
- **Datoteke:**
  - `frontend/src/lib/api/issues.ts` (sprememba — nov export, brez posegov v obstoječe)
- **Odvisnosti:** /
- **Definition of done:**
  - Nov export ne lomi obstoječih exportov (`listIssues`, `getIssue`, `triageIssue`, `createIssue`, `listCategories`).
  - `cd frontend && npm run lint` zelen.
  - `cd frontend && npx tsc --noEmit` brez napak (preverimo tipizacijo).

---

## T06 — Hook: useIsManager

- **Kaj:** Implementiraj hook po vzoru `useIsAdmin`. Bere `memberships` prijavljenega uporabnika, vrne `{ loading, isManager, managedBuildings: { id, name }[] }`. Samo `role='MANAGER' AND status='APPROVED'` šteje.
- **Datoteke:**
  - `frontend/src/hooks/useIsManager.ts`
  - `frontend/src/hooks/useIsManager.test.ts`
- **Odvisnosti:** /
- **Definition of done:**
  - Testi (po vzoru `write-test` skilla): mock `supabase.from('memberships')` → štirje scenariji iz plana (prazno, PENDING, 1 APPROVED, več APPROVED).
  - `cd frontend && npm test -- useIsManager` zelen.
  - `cd frontend && npm run lint` zelen.

---

## T07 — ManagerRoute

- **Kaj:** Komponenta po vzoru `AdminRoute`. Uporabi `useIsManager`. Med nalaganjem prikaže `<p>Nalaganje…</p>` (enako kot AdminRoute), nato `Outlet` ali `Navigate to="/"`.
- **Datoteke:**
  - `frontend/src/components/ManagerRoute.tsx`
  - `frontend/src/components/ManagerRoute.test.tsx`
- **Odvisnosti:** T06
- **Definition of done:**
  - Test: `isManager=false` → renderira `Navigate` z `to="/"`; `isManager=true` → renderira otrok (`MemoryRouter` + testni child).
  - `cd frontend && npm test -- ManagerRoute` zelen.
  - `cd frontend && npm run lint` zelen.

---

## T08 — Komponenta: FilterChips

- **Kaj:** Generična chip multi-select komponenta skladno s plan.md §4a. Props: `options: { id: string; label: string; count?: number }[]`, `selected: string[]`, `onToggle(id)`, `label` (naziv skupine). Chip z `count === 0` dobi `aria-disabled="true"` in sivi vizual (klik je vseeno dovoljen).
- **Datoteke:**
  - `frontend/src/components/FilterChips.tsx`
- **Odvisnosti:** /
- **Definition of done:**
  - Komponenta je čisto predstavitvena (brez Supabase, brez useEffect).
  - Dostopnost: vsak chip je `<button aria-pressed>`; `aria-disabled` kadar `count === 0`.
  - `cd frontend && npm run lint` zelen.
  - (Unit test ni obvezen — pokrit posredno prek `ManagerDashboard.test.tsx` v T12.)

---

## T09 — Komponenta: StatusCounters

- **Kaj:** Predstavitvena vrstica števcev po statusih. Props: `counts: Record<IssueStatus, number>`. Uporabi `COUNTED_STATUSES` za vrstni red in slovenske labele (mapa znotraj file-a).
- **Datoteke:**
  - `frontend/src/components/StatusCounters.tsx`
- **Odvisnosti:** T03 (uvoz `COUNTED_STATUSES`)
- **Definition of done:**
  - Komponenta čisto predstavitvena.
  - Vsi statusi iz `COUNTED_STATUSES` prikazani, tudi z vrednostjo 0.
  - `cd frontend && npm run lint` zelen.

---

## T10 — CSS: manager-dashboard.css

- **Kaj:** Stilske definicije za dashboard layout: naslov, izbirnik bloka, vrstica števcev, chip filtri (aktiven / neaktiven / disabled), seznam kartic, prazno stanje. Stil skladen z obstoječim `issues.css` in `admin.css`.
- **Datoteke:**
  - `frontend/src/pages/manager-dashboard.css`
- **Odvisnosti:** T08, T09 (razredi dogovorjeni skupaj s komponentami)
- **Definition of done:**
  - CSS ne poseže v obstoječe stile (ne globalni selektorji, vse pod lastnim prefix-om `.mgr-dashboard`).
  - `cd frontend && npm run lint` zelen.

---

## T11 — Stran: ManagerDashboard

- **Kaj:** Orkestracija vseh delov: `useIsManager` za seznam blokov, izbirnik bloka (ko > 1), fetch prek `listDashboardIssues`, `countByStatus` → `StatusCounters`, trije `FilterChips` (status + prioriteta iz enumov; kategorija distinct iz prijav skladno s §4a), `filterIssues` + `sortByPriorityAndAge`, prikaz seznama z `ageInDays`, prazno stanje in napaka z "Poskusi znova".
- **Datoteke:**
  - `frontend/src/pages/ManagerDashboard.tsx`
- **Odvisnosti:** T01, T02, T03, T04, T05, T06, T08, T09, T10
- **Definition of done:**
  - Vsi AC iz spec.md §4 pokriti (AC-01 do AC-08).
  - Klik na vrstico navigira na `/issues/:id` (uporabi `react-router-dom`).
  - `cd frontend && npm run lint` zelen.
  - `cd frontend && npx tsc --noEmit` brez napak.

---

## T12 — Komponentni test: ManagerDashboard

- **Kaj:** React Testing Library test po vzoru `write-test` skilla. Mock `supabase` modul in `useIsManager`. Pokrij: smoke render (prikaz naslovov prijav); chip `URGENT` zoži seznam; prazen rezultat prikaže AC-07 sporočilo.
- **Datoteke:**
  - `frontend/src/pages/ManagerDashboard.test.tsx`
- **Odvisnosti:** T11
- **Definition of done:**
  - `cd frontend && npm test -- ManagerDashboard` zelen.
  - Test ne hiti (`findBy...` za async render), brez `waitFor` brez asertacije.
  - `cd frontend && npm run lint` zelen.

---

## T13 — Routing: registracija poti

- **Kaj:** V `main.tsx` dodati pot `/dashboard` znotraj `ProtectedRoute` → `ManagerRoute` → `ManagerDashboard`.
- **Datoteke:**
  - `frontend/src/main.tsx` (sprememba)
- **Odvisnosti:** T07, T11
- **Definition of done:**
  - Obstoječe poti nedotaknjene (admin, issues, auth).
  - `cd frontend && npm run lint` in `cd frontend && npx tsc --noEmit` zelena.

---

## T14 — Navigacija: povezava v AppHeader

- **Kaj:** V `AppHeader.tsx` dodati povezavo "Nadzorna plošča" vidno **samo upravniku**. Uporabi `useIsManager` (že obstaja po T06).
- **Datoteke:**
  - `frontend/src/components/AppHeader.tsx` (sprememba)
- **Odvisnosti:** T06, T13
- **Definition of done:**
  - Ne-upravnik povezave ne vidi.
  - Obstoječi header-testi (če obstajajo) ostanejo zeleni: `cd frontend && npm test -- AppHeader` (če test ne obstaja, se korak preskoči z zapisom v commit opombi).
  - `cd frontend && npm run lint` zelen.

---

## T15 — Gate: lint + test + build + smoke + commit + push + PR

- **Kaj:** Dokončno preverjanje in izdaja PR-ja.
- **Datoteke:** /
- **Odvisnosti:** T01–T14
- **Definition of done — izvedi v tem vrstnem redu:**
  1. `cd frontend && npm run lint` — brez napak. (Pri napaki glej "Postopek pri napakah".)
  2. `cd frontend && npm test` — vsi testi zeleni.
  3. `cd frontend && npm run build` — gradnja uspe.
  4. **Ročni smoke v brskalniku:** `cd frontend && npm run dev`, prijava kot upravnik, obisk `/dashboard`:
     - Vidim števce, chip filtre, seznam prijav.
     - Chip `URGENT` filtrira seznam.
     - Klik na prijavo vodi na `/issues/:id`.
     - Ne-upravnik (ali odjava) na `/dashboard` → preusmeritev.
  5. **Zaščitene poti preveri:** `git diff --name-only main...HEAD` ne sme vsebovati `.github/workflows/`, `supabase/migrations/`, `.env*`, `eslint.config.js`, `vite.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `package-lock.json`.
  6. **Commit:** en logičen commit z opisnim sporočilom v stilu obstoječih (`feat(dashboard): ...`), Co-Authored-By trailer.
  7. **Push:** `git push -u origin feat/nadzorna-plosca-upravnika`.
  8. **PR v `main`** z opisom (šablona v spodnjem razdelku).
  9. **CI zelen** — počakaj in preveri `gh pr checks`.

---

## PR opis — šablona

```
## Summary
- Nova nadzorna plošča upravnika na /dashboard (US-12 / F11).
- Multi-select chip filtri (status, kategorija, prioriteta), števci po statusih, sortiranje po prioriteti in starosti.
- Čiste funkcije `sortByPriorityAndAge`, `filterIssues`, `countByStatus`, `ageInDays` + unit testi.
- `ManagerRoute` + `useIsManager` hook po vzoru `AdminRoute` / `useIsAdmin`.

## Meta
- Orodje: Claude Code
- Model: Claude Opus 4.7
- Število ročnih posegov: <IZPOLNI PRED PUSH-EM>
- Uporabljeni skilli:
  - `add-page` — struktura strani `ManagerDashboard.tsx` in registracija poti v `main.tsx`.
  - `write-test` — Vitest pattern za pure fn teste, hook test, komponentni test.
- Spremembe AGENTS.md ali skillov: <DA/NE + kaj in zakaj>

## Test plan
- [x] cd frontend && npm run lint
- [x] cd frontend && npm test
- [x] cd frontend && npm run build
- [x] Ročni smoke: prijava kot upravnik, /dashboard, filter URGENT, klik na prijavo, obisk kot ne-upravnik (preusmeritev).
- [x] git diff ne vsebuje zaščitenih poti.
```

---

## Postopek pri napakah

1. **Test pade.**
   Ne nadaljuj na naslednji task. Preberi sporočilo napake, popravi, ponovi test. Če je napaka v testu (napačen pričakovan rezultat), popravi test; če je v implementaciji, popravi implementacijo. Ne spreminjaj spec.md ali plan.md da bi obšel napako — namesto tega se vrni z vprašanjem.

2. **Lint zjoka.**
   Najprej `cd frontend && npx eslint --fix <datoteka>` (hook v `.claude/settings.json` to dela samodejno za `frontend/src/**` po Edit/Write, ampak ročno preverjanje je vseeno koristno pri CI-gate-u). Nato **ročno preglej diff** — autofix lahko spremeni pomen (npr. odstrani navidezno "neuporabljen" import, ki je bil namensko tam zaradi side-effecta). Če autofix ne reši, popravi ročno in ponovi `npm run lint`.

3. **TypeScript napaka (`tsc --noEmit`).**
   Ne uporabi `any` in ne `// @ts-expect-error`. Najdi pravilen tip iz `database.types.ts` ali iz obstoječih komponent (reference iz plan.md §3). Če je tip res manjkajoč, dokumentiraj v commit opombi.

4. **Build pade, lint in testi pa so zeleni.**
   Običajno gre za Vite/TS razliko (npr. dynamic import, path case). Zaženi `npm run build 2>&1 | head -40`, popravi, ponovi.

5. **Ročni smoke odkrije regresijo.**
   Ne push-aj. Dokumentiraj v notes, popravi, ponovi smoke in `npm test`. Če popravek zahteva spremembo zaščitene poti, STOP in vprašaj uporabnika.

6. **CI na GitHub pade po push-u.**
   Ne force-push. Preberi log (`gh run view <id> --log-failed`), popravi lokalno, push nov commit.
