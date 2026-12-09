# AGENTS.md — Navodila za kodirnega agenta

Projekt: **PopraviBlok** — React + TypeScript + Vite frontend, Supabase backend (Postgres, Auth, Edge Functions).

## Ukazi

Vse frontend ukaze poganjaj iz `frontend/`.

| Namen | Ukaz |
|---|---|
| Namestitev odvisnosti | `cd frontend && npm install` |
| Dev server | `cd frontend && npm run dev` |
| Lint | `cd frontend && npm run lint` |
| Build | `cd frontend && npm run build` |
| Testi | `cd frontend && npm test` |
| Pokritost | `cd frontend && npm run test:coverage` |

Backend je Supabase (ni lokalnega build-a). Migracije so v `supabase/migrations/`, edge funkcije v `supabase/functions/`.

## Struktura projekta

```
PopraviBlok/
├── AGENTS.md                 # ta datoteka
├── CLAUDE.md                 # pointer na AGENTS.md
├── .mcp.json                 # MCP serverji (GitHub)
├── .claude/
│   ├── settings.json         # permissions + hooks
│   └── skills/
│       ├── add-page/         # kako dodati novo stran
│       └── write-test/       # konvencije za Vitest
├── .github/workflows/        # CI/CD (NE spreminjaj brez potrditve)
├── docs/                     # dokumentacija (glej spodaj)
├── supabase/                 # migracije, funkcije (NE spreminjaj migracij brez potrditve)
└── frontend/
    ├── src/
    │   ├── pages/            # route-level komponente
    │   ├── components/       # deljene komponente
    │   ├── context/          # React context providers
    │   ├── hooks/            # custom hooks
    │   ├── lib/              # pomožne funkcije, supabase client
    │   └── main.tsx          # entry point + router
    ├── eslint.config.js      # ESLint konfiguracija
    ├── vite.config.ts
    └── vitest.config.ts
```

## Dokumentacija

Preberi relevantno dokumentacijo pred delom:

| Datoteka | Kdaj prebrati |
|---|---|
| `docs/01-zasnova-resitve.md` | pred prvim delom na projektu |
| `docs/02-funkcionalnosti-in-obseg.md` | pri razumevanju obsega |
| `docs/03-podatkovni-model.md` | pri delu z DB, tipi, RLS |
| `docs/04-arhitektura-in-tehnoloski-sklad.md` | pri arhitekturnih odločitvah |
| `docs/05-uporabniske-zgodbe.md` | pri izbiri/implementaciji nove funkcionalnosti |
| `docs/06-wireframes.md` | pri UI spremembah |
| `docs/07-pregled-projekta.md` | pregled MVP stanja |
| `docs/adr/` | arhitekturne odločitve — preberi obstoječe pred spreminjanjem arhitekture |
| `docs/specs/001-*/` | specifikacije nove funkcionalnosti (spec.md, plan.md, tasks.md) |

## Konvencije kodiranja

- **TypeScript strict**. Brez `any`, uporabi natančne tipe iz `frontend/src/lib/` oz. iz Supabase shem.
- **React 19** + funkcijske komponente + hooks.
- **Datoteke**: PascalCase za komponente (`UserCard.tsx`), camelCase za utils/hooks (`useAuth.ts`).
- **Importi**: relativni znotraj `src/`.
- **State**: React Context za globalno stanje (`context/`), lokalni `useState` drugod.
- **Supabase klici**: izključno preko klienta v `frontend/src/lib/supabase.ts`. Ne ustvarjaj novih klientov.
- **Routing**: react-router-dom v7, vse rute registriraj v `main.tsx`.
- **Testi**: Vitest, datoteke v `__tests__/<ime>.test.ts(x)` subdir poleg modula, ki ga testiraš (npr. `lib/dashboard/__tests__/sort.test.ts`). Konvencije: skill `write-test`.
- **Jezik UI**: slovenščina. Komentarji in docs so lahko v slovenščini.

## Pravila pred PR

Pred `git commit` / odpiranjem PR agent **mora**:

1. Pognati `cd frontend && npm run lint` — brez napak.
2. Pognati `cd frontend && npm test` — vsi testi zeleni.
3. Pognati `cd frontend && npm run build` — gradnja uspe.
4. Preveriti da ni spremenjena nobena zaščitena pot brez izrecne potrditve.

CI cevovod (`.github/workflows/ci-cd.yml`) te preverjave izvede še enkrat. PR ne more v `main`, če cevovod pade.

## Zaščitene poti (brez spreminjanja brez izrecne potrditve uporabnika)

Agent **ne sme** spreminjati naslednjih poti brez eksplicitnega "da" od uporabnika:

- `.github/workflows/**` — CI/CD konfiguracija.
- `supabase/migrations/**` — DB migracije (produkcijska shema).
- `.env*`, `**/.env*` — secrets, API ključi.
- `frontend/eslint.config.js` — lint pravila (vplivajo na ves repo).
- `frontend/vite.config.ts`, `frontend/vitest.config.ts`, `frontend/tsconfig*.json` — build/test toolchain.
- `package-lock.json` — odvisnosti (razen kot posledica `npm install`).

Branje teh datotek je dovoljeno (razen `.env*`, ki so v `permissions.deny`).

## Varnostne omejitve (`.claude/settings.json`)

Agent ima dodatno omejeno:

- **Deny**: branje `.env*`, zapis v zaščitene poti zgoraj, destruktivni ukazi (`rm -rf`, `git push --force`, `git reset --hard origin/*`).
- **Hook `PostToolUse`** na Edit/Write za `frontend/src/**` zažene `npx eslint --fix` za spremenjeno datoteko.

## Delovni tok za novo funkcionalnost

1. Nova veja iz `main`: `feat/<kratko-ime>`.
2. Spec v `docs/specs/001-<ime>/spec.md` (zahteve + sprejemni kriteriji).
3. Plan v `docs/specs/001-<ime>/plan.md`.
4. Naloge v `docs/specs/001-<ime>/tasks.md`.
5. Implementacija + testi (uporabi skille `add-page` / `write-test`).
6. Lint + test + build lokalno.
7. PR v `main`, počakaj da je CI zelen.

## MCP

`.mcp.json` registrira dva strežnika:

- **`github`** — uradni GitHub MCP za pregled PR-jev in issues. Bere `$GITHUB_TOKEN`.
- **`popraviblok`** — lastni strežnik v `mcp-server/` (TS, uradni MCP SDK) z orodji za branje in pisanje proti Supabase backendu. Bere `$SUPABASE_URL`, `$SUPABASE_ANON_KEY`, `$POPRAVIBLOK_AGENT_EMAIL`, `$POPRAVIBLOK_AGENT_PASSWORD`. Pred prvim zagonom: `cd mcp-server && npm install && npm run build`. Podrobnosti v [`mcp-server/README.md`](mcp-server/README.md).

Nikoli ne commitaj poverilnic v konfiguracijo — vse gre prek env.
