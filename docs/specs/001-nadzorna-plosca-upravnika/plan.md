# Plan — Nadzorna plošča upravnika (US-12 / F11)

Referenca: `spec.md` v isti mapi.

## 1. Odločitve o odprtih vprašanjih iz speca

| Vprašanje | Odločitev |
|---|---|
| Filtri (status / kategorija / prioriteta) | **Multi-select s chip UI** za vse tri. Prazna izbira pomeni "vse". |
| Zaščita poti | **Nova komponenta `ManagerRoute`** po vzoru `AdminRoute` — enostavno za test in razumevanje. |
| Števci po statusih | **Client-side grupiranje** preko čiste funkcije `countByStatus(rows)`. Brez novega RPC, brez DB migracije. |
| Paginacija | **Ni je za MVP.** Če bo blok > ~100 aktivnih prijav, se odpre nova iteracija. |
| Pot | `/dashboard` |

## 2. Arhitekturni pregled

```
   /dashboard
       │
       ▼
   ProtectedRoute ── ManagerRoute ── <ManagerDashboard page>
                                           │
                                           ├─ useManagerBuildings()    (hook: pridobi blok-e z MANAGER vlogo)
                                           ├─ listDashboardIssues()    (api: en SELECT brez filtra statusa)
                                           ├─ countByStatus()          (pure fn)
                                           ├─ sortByPriorityAndAge()   (pure fn)
                                           ├─ filterIssues()           (pure fn)
                                           └─ ageInDays()              (pure fn)
```

Vsa logika razvrščanja, filtriranja in štetja je **čista** → enostaven unit test. Komponenta ostane tanka in testirana le za osnovni render in interakcijo filtrov.

## 3. File tree

### Nove datoteke

| Pot | Namen |
|---|---|
| `frontend/src/pages/ManagerDashboard.tsx` | Route-level stran `/dashboard`. Orkestracija: izbira bloka, status filtri, chip UI, prikaz števcev in seznama, prazno stanje in napake. |
| `frontend/src/pages/manager-dashboard.css` | Stilska pravila za chip UI, status-counter vrstico, grid kartic. Loči iz `issues.css`/`admin.css`, ker je komponent pattern specifičen. |
| `frontend/src/components/ManagerRoute.tsx` | Zaščita poti: pokaže Outlet samo, če ima uporabnik vsaj eno aktivno `MANAGER` članstvo. Vzporedno z `AdminRoute`. |
| `frontend/src/hooks/useIsManager.ts` | Hook: bere `memberships` prijavljenega uporabnika in vrne `{ loading: boolean, isManager: boolean, managedBuildings: { id: string; name: string }[] }`. Vzporeden z `useIsAdmin`. Edini vir resnice za "kdo je upravnik česa" na dashboardu in v `ManagerRoute`. |
| `frontend/src/hooks/useIsManager.test.ts` | Unit test hooka: mock `supabase.from('memberships')` → prazne, vse `PENDING`, ena `APPROVED` MANAGER, dve `APPROVED` MANAGER (seznam blokov). |
| `frontend/src/components/StatusCounters.tsx` | Mala predstavitvena komponenta: vrstica števcev po statusih (ikona + število + label). |
| `frontend/src/components/FilterChips.tsx` | Generična chip multi-select komponenta (`options[]`, `selected[]`, `onToggle`, `onClear`). Uporabljena za status, kategorija in prioriteta. |
| `frontend/src/lib/dashboard/sort.ts` | Čista funkcija `sortByPriorityAndAge(rows)`. |
| `frontend/src/lib/dashboard/filter.ts` | Čista funkcija `filterIssues(rows, { statuses, categories, priorities })`. |
| `frontend/src/lib/dashboard/count.ts` | Čista funkcija `countByStatus(rows)` → `Record<IssueStatus, number>`. |
| `frontend/src/lib/dashboard/age.ts` | Čista funkcija `ageInDays(createdAt, now)` → `number`. |
| `frontend/src/lib/dashboard/sort.test.ts` | Unit test za `sortByPriorityAndAge`. |
| `frontend/src/lib/dashboard/filter.test.ts` | Unit test za `filterIssues` (prazne skupine, kombinacije). |
| `frontend/src/lib/dashboard/count.test.ts` | Unit test za `countByStatus` (prazen seznam, vse statuse, ignorira `MERGED`). |
| `frontend/src/lib/dashboard/age.test.ts` | Unit test za `ageInDays` (danes = 0, včeraj = 1, UTC-robni primeri). |
| `frontend/src/pages/ManagerDashboard.test.tsx` | React Testing Library smoke test: render, prikaz praznega stanja, uporaba chip-a vpliva na seznam. |
| `frontend/src/components/ManagerRoute.test.tsx` | Render test: ne-upravnik dobi `Navigate to="/"`, upravnik vidi `Outlet`. |

### Spremenjene datoteke

| Pot | Sprememba |
|---|---|
| `frontend/src/main.tsx` | Registracija nove poti `/dashboard` znotraj `ProtectedRoute` → `ManagerRoute` → `ManagerDashboard`. |
| `frontend/src/components/AppHeader.tsx` | Dodati povezavo "Nadzorna plošča" (vidna samo upravniku). Preveriti obstoječi vzorec; če je navigacija že pogojna, dodamo nov vnos; drugače minimalna razširitev. |
| `frontend/src/lib/api/issues.ts` | Nov export `listDashboardIssues(buildingId)` — vrne vse prijave bloka razen `CLOSED`, `REJECTED`, `MERGED`, z istim `ISSUE_SELECT` oz. prilagojenim (brez `description`, da prihranimo prepustnost). Brez paginacije. |

### Brane kot referenca (nespremenjene)

| Pot | Zakaj referenca |
|---|---|
| `frontend/src/components/AdminRoute.tsx` | Vzorec za `ManagerRoute`. |
| `frontend/src/hooks/useIsAdmin.ts` | Vzorec za hook, ki bere vlogo iz `memberships`. |
| `frontend/src/hooks/useMyBuildingState.ts` | Kako prebrati `memberships` z MANAGER vlogo. |
| `frontend/src/components/ManagerPanel.tsx` | Vzorec za izbirnik bloka (kadar jih je več). |
| `frontend/src/components/BuildingIssues.tsx` | Vzorec za listing prijav in klic `IssueCard`. |
| `frontend/src/components/IssueCard.tsx` | Prikaz posamezne prijave (navigacija na `/issues/:id`). |
| `frontend/src/lib/database.types.ts` | Enum `issue_status` in `issue_priority`, Tables tipi. |
| `frontend/src/pages/admin/BuildingRequests.tsx` | Vzorec za route-level stran z izbiro bloka in filtri. |
| `.claude/skills/add-page/SKILL.md` | Konvencije za novo stran. |
| `.claude/skills/write-test/SKILL.md` | Konvencije za Vitest teste. |

## 4. API in tipi

### `listDashboardIssues(buildingId: string)`

```ts
// Nova funkcija v frontend/src/lib/api/issues.ts
export async function listDashboardIssues(buildingId: string) {
  const { data, error } = await supabase
    .from('issues')
    .select('id, title, status, priority, location, created_at, category_id, categories(name)')
    .eq('building_id', buildingId)
    .not('status', 'in', '(CLOSED,REJECTED,MERGED)');
  if (error) throw error;
  return data ?? [];
}
```

Opombe:
- Brez `description`, da zmanjšamo payload (dashboard je pregled, ne detail).
- Brez `order()` na DB strani — razvrščanje delamo v klientu, ker ima prioriteto custom vrstni red (`URGENT` > `NORMAL` > `LOW`) in to je bolje izraziti v TS.
- Brez paginacije (MVP).

### Čista logika

```ts
// sort.ts
export const PRIORITY_RANK: Record<IssuePriority, number> = { URGENT: 0, NORMAL: 1, LOW: 2 };
export function sortByPriorityAndAge<T extends { priority: IssuePriority; created_at: string }>(rows: T[]): T[];

// filter.ts
export type FilterState = {
  statuses: IssueStatus[];   // prazen = vsi
  categories: string[];      // prazen = vse, vrednost = category_id
  priorities: IssuePriority[]; // prazen = vse
};
export function filterIssues<T extends { status: IssueStatus; priority: IssuePriority; category_id: string }>(
  rows: T[], f: FilterState
): T[];

// count.ts
export const COUNTED_STATUSES: IssueStatus[] = [
  'NEW','ASSIGNED','IN_PROGRESS','RESOLVED','REOPENED','CLOSED','REJECTED'
];
export function countByStatus<T extends { status: IssueStatus }>(rows: T[]): Record<IssueStatus, number>;

// age.ts
export function ageInDays(createdAt: string, now: Date = new Date()): number;
```

## 4a. Vir opcij za chip filtre

Trije chip filtri črpajo opcije iz različnih virov — to je zavestna odločitev:

### Status in prioriteta — hardcoded iz enum-a
- **Vir:** `Enums<'issue_status'>` in `Enums<'issue_priority'>` iz `database.types.ts`, zoženi s konstantama:
  - `COUNTED_STATUSES` (iz `count.ts`) — enako kot v števcih na vrhu.
  - `PRIORITIES = ['URGENT', 'NORMAL', 'LOW']` (ohrani vrstni red iz UI, ne abecedno).
- **Vedenje:** chip je **vedno viden**, tudi če ni nobene prijave tega statusa/prioritete. Ob chip-u je število `(n)`, ki pride iz `countByStatus` oz. izpeljano iz naloženih vrstic. Chip z `n=0` je prikazan v "disabled" videzu (siva, `aria-disabled="true"`), klik je še vedno dovoljen (da uporabnik lahko vnaprej nastavi filter, čeprav trenutno nič ne ustreza).
- **Zakaj:** enumi so stabilni domenski pojmi, upravnik pričakuje konsistenten nabor chip-ov med sejami in med bloki.

### Kategorija — derivirana iz naloženih prijav
- **Vir:** `distinct(category_id)` nad trenutnim rezultatom `listDashboardIssues(buildingId)`, poimenovanje iz joina `categories(name)`.
- **Vedenje:** chip-i za kategorije se izračunajo iz **neizfiltriranega** seznama prijav (pred uporabo filtra kategorije), tako da izbira ene kategorije ne pobriše ostalih chip-ov. Vendar **če v bloku trenutno ni nobene prijave določene kategorije, chip za to kategorijo ne obstaja**, dokler ne nastane nova prijava v tej kategoriji.
- **Znan compromise:** za dashboard sta dve smiselni semantiki:
  1. **"Kategorije v mojih prijavah"** (izbrano) — pokaže samo tisto, kar je relevantno; manjši, manj zasičen UI.
  2. **"Vse kategorije bloka"** (zavrnjeno) — zahtevalo bi dodaten SELECT nad tabelo `categories` (ali vsaj distinct nad vsemi prijavami bloka, vključno z neaktivnimi), stran bi imela mrtve chip-e, upravnika zanima samo, kar dejansko mora obravnavati.
- **Posledica, ki jo je treba poznati:** če je chip "Elektrika" edini izbrani filter in ta kategorija naenkrat izgine (zadnja prijava preide v `CLOSED`), chip po naslednjem re-fetchu izgine iz UI. Trenutno izbrana vrednost filtra se v tem primeru resetira (filter stanja držimo samo za category_id, ki so še v seznamu opcij). To je dokumentirano kot sprejet compromise MVP-ja. Alternativa (ločen fetch bloku lastnih kategorij) je možna nadgradnja, če se pokaže kot UX problem.

Posledica za `FilterChips` komponento: je povsem generična (`options: {id, label, count}[]`, `selected: string[]`, `onToggle`, `disabled?`). Logika "od kod pridejo opcije" živi v `ManagerDashboard.tsx` (ne v `FilterChips.tsx`).

## 5. UI/UX

- **Postavitev strani (zgoraj navzdol):**
  1. Naslov "Nadzorna plošča" + izbirnik bloka (če > 1 managed blok).
  2. Vrstica `StatusCounters`.
  3. Vrstica `FilterChips` × 3 (status / kategorija / prioriteta) + gumb "Počisti filtre".
  4. Seznam `IssueCard` (ali minimalna lokalna vrstica, če `IssueCard` zahteva props, ki jih nimamo brez description — odločitev v tasks.md: prilagodimo `IssueCard` ali uporabimo preprost row).
- **Prazno stanje:** sporočilo iz AC-07.
- **Napaka:** sporočilo + gumb "Poskusi znova" (re-fetch).
- **Starost v dnevih:** desni rob kartice ("2 dni").
- **Stil:** skladno z obstoječim admin/dashboard patternom; nova CSS datoteka za chip + counter vrstico.

## 6. Testing strategy

### Unit testi (čiste funkcije — visoka pokritost z malo kode)

| Datoteka | Kaj testira |
|---|---|
| `sort.test.ts` | Vrstni red treh prioritet; stabilnost znotraj enake prioritete (najstarejše prvo); prazen seznam. |
| `filter.test.ts` | Prazne skupine = vse; posamičen filter; kombinacija vseh treh; neznani category_id izloči vrstice. |
| `count.test.ts` | Prazen seznam = 0 za vse znane statuse; pravilno šteje mešanico; `MERGED` ignorira. |
| `age.test.ts` | Enak dan = 0; včeraj = 1; čez mesec = ~30; robni primer čez polnoč UTC (`now` injektiran za deterministične teste). |

### Komponentni / integracijski testi (React Testing Library)

| Datoteka | Kaj testira |
|---|---|
| `ManagerRoute.test.tsx` | Mock `useIsManager` hook: `isManager=false` → render `Navigate` z "/"; `isManager=true` → render otrok. |
| `ManagerDashboard.test.tsx` | Mock `supabase` (po vzoru iz `write-test` skilla). Smoke: po `await findBy...` se prikažejo prijave; chip za `URGENT` zoži seznam; prazen rezultat prikaže AC-07 sporočilo. |

Vsi testi uporabijo konvencije iz `.claude/skills/write-test/SKILL.md`: datoteka ob modulu, Supabase mocks na modularni ravni.

## 7. Risks

| Tveganje | Verjetnost | Mitigacija |
|---|---|---|
| RLS politike blokirajo `issues.select` upravniku za lastne bloke. | Nizko (po `07-pregled-projekta.md` deluje v `BuildingIssues`), vendar možno. | Prvi smoke test ročno v brskalniku; če pade, raziskati `supabase/migrations/20261107135238_issues.sql` namesto popravka strani. |
| Status enum se razlikuje od seznama v `COUNTED_STATUSES`. | Nizko. | Izpeljati statuse iz `database.types.ts` (`Enums<'issue_status'>`) in v `count.ts` gledati samo tiste iz `COUNTED_STATUSES`; neznani se preprosto ne štejejo (test). |
| `IssueCard` zahteva polja (`description`, `reporter`), ki jih v dashboardu ne prenašamo. | Srednje. | V tasks.md: ali razširimo tip vhoda `IssueCard` na `Partial`, ali uporabimo lokalno `DashboardIssueRow` komponento. **Privzeto:** lokalna lahka vrstica, da se izognemo spreminjanju `IssueCard` in regresijam drugod. |
| Chip UI ni dostopen (npr. samo barva signalizira stanje). | Srednje. | `aria-pressed` na chip-ih, kontrast v CSS, test z RTL `getByRole('button', { pressed: true })`. |
| Dodana povezava "Nadzorna plošča" v `AppHeader` zlomi obstoječe komponentne teste glave. | Nizko-srednje. | Pred pisanjem kode `npm test -- AppHeader` (če obstaja), v tasks.md eksplicitno preveri. Povezavo pokaži pogojno na `isManager`. |
| Seznam velikega bloka (> ~100 prijav) upočasni render brez paginacije. | Nizko za MVP. | Dokumentirano kot izven obsega (spec §5, §7). Nadaljnja iteracija ob pritožbi. |

## 8. Nalogen red (visok nivo za tasks.md)

1. Čiste funkcije + unit testi (TDD prijazno, ne odvisno od Supabase).
2. `listDashboardIssues` v `lib/api/issues.ts`.
3. `ManagerRoute` + hook `useIsManager` + test.
4. UI: `FilterChips`, `StatusCounters`.
5. Stran `ManagerDashboard` + CSS.
6. Registracija poti v `main.tsx` + povezava v `AppHeader`.
7. Komponentni test strani.
8. Lint + test + build lokalno.

Natančne naloge in vrstni red: `tasks.md`.

## 9. Zaščitene poti

Nobena sprememba `.github/workflows/**`, `supabase/migrations/**`, `.env*`, `eslint.config.js`, `vite.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `package-lock.json`. Vse spremembe so v `frontend/src/**` in `docs/specs/**`.

## 10. Uporabljeni skilli

- **`add-page`** — za strukturo `ManagerDashboard.tsx` in registracijo poti.
- **`write-test`** — za vse `.test.ts(x)` datoteke in Supabase mock pattern.

Oba skilla se eksplicitno navedeta v PR opisu.
