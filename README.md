# PopraviBlok

[![CI/CD](https://github.com/darkosever/PopraviBlok/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/darkosever/PopraviBlok/actions/workflows/ci-cd.yml)

**Nameščena aplikacija:** https://darksoever-blok.netlify.app

## CI/CD cevovod

| Faza | Opis |
|------|------|
| `lint` | ESLint preveri kakovost TypeScript/React kode |
| `build` | TypeScript + Vite zgradi frontend, `dist/` shranjen kot artefakt |
| `test` | Vitest zažene 20 unit testov, poročilo o pokritosti shranjeno kot artefakt |
| `deploy` | Artefakt nameščen na Netlify — samo ob pushu na `main`, po uspešnih lint+build+test |

Spletna aplikacija za prijavo, obravnavo in sledenje težavam v večstanovanjskih blokih (pokvarjena luč, puščanje, okvara dvigala ...). Stanovalci težave prijavijo, upravnik jim določi prioriteto in jih dodeli serviserju, serviser jih odpravi, stanovalec pa odpravo potrdi. Vsaka sprememba se zapiše v zgodovino, zato je vedno jasno, kdo je kaj naredil in kdaj.

Projekt je nastal kot naloga pri predmetu na fakulteti.

## Uporabniške vloge
Stanovalec, upravnik, serviser in administrator. Vloge so vezane na članstvo v bloku.

## Tehnologije
| Področje | Tehnologija |
|---|---|
| Frontend | React, Vite, TypeScript, React Router, supabase-js |
| Backend | Supabase (REST API, Postgres funkcije, RLS politike) |
| Podatkovna baza | PostgreSQL (Supabase) |
| Avtentikacija | Supabase Auth |
| E-poštna obvestila | Resend (Supabase Edge Function) |
| Lokalni razvoj | Docker, Supabase CLI |

## Dokumentacija
| Dokument | Vsebina |
|---|---|
| [01 – Zasnova rešitve](docs/01-zasnova-resitve.md) | Ideja, problem, uporabniki, delovanje |
| [02 – Funkcionalnosti in obseg](docs/02-funkcionalnosti-in-obseg.md) | Vloge, funkcionalnosti, nadgradnje, out of scope |
| [03 – Podatkovni model](docs/03-podatkovni-model.md) | Entitete, povezave, polja |
| [04 – Arhitektura in tehnološki sklad](docs/04-arhitektura-in-tehnoloski-sklad.md) | Arhitektura, lokalni zagon, sklad |
| [05 – Uporabniške zgodbe](docs/05-uporabniske-zgodbe.md) | Zgodbe z acceptance criteria |
| [05 – Wireframes](docs/05-wireframes.md) | Osnutki zaslonov |
| [Arhitekturne odločitve (ADR)](docs/adr/) | Utemeljitve ključnih odločitev |


## Lokalni zagon
```bash
npm install
npx supabase start
npx supabase db reset
cp frontend/.env.example frontend/.env.local   # vnesi VITE_SUPABASE_URL in ANON_KEY iz `npx supabase status`
cd frontend && npm install && npm run dev      # http://localhost:5173
```
### Zahteve
- Node.js 20+
- Docker (zagnan)
- Git

### Administrator
Registriraj se v aplikaciji, v Supabase Studiu (http://localhost:54323) nastavi `profiles.is_admin = true`.

### Struktura
`/frontend`, `/supabase` (migracije, seed, config), `/docs`

### Delovni proces
GitHub Project (Board): To Do → Doing → Done: <povezava>

## Agentno programiranje

Projekt je pripravljen za delo s kodirnim agentom **[Claude Code](https://claude.com/claude-code)** (CLI).

### Zagon agenta
```bash
# iz korena repozitorija
claude            # zažene interaktivno sejo
# ali single prompt:
claude -p "pregled strukture"
```
Agent samodejno prebere `CLAUDE.md` (ki kaže na `AGENTS.md`), uporabi `.claude/settings.json` (permissions + hooks) in registrira MCP strežnike iz `.mcp.json`. Za GitHub MCP nastavi okoljsko spremenljivko `GITHUB_TOKEN` (osebni access token).

### Pregled datotek za agenta

| Datoteka / mapa | Vsebina |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Glavna navodila — ukazi, struktura, konvencije, zaščitene poti |
| [`CLAUDE.md`](CLAUDE.md) | Kazalec na `AGENTS.md` za Claude Code |
| [`.claude/settings.json`](.claude/settings.json) | Varnostne omejitve (deny/allow) + PostToolUse hook za ESLint |
| [`.claude/skills/add-page/`](.claude/skills/add-page/SKILL.md) | Skill: dodajanje nove strani |
| [`.claude/skills/write-test/`](.claude/skills/write-test/SKILL.md) | Skill: pisanje Vitest testov |
| [`.mcp.json`](.mcp.json) | MCP: GitHub strežnik (token iz `$GITHUB_TOKEN`) |
| [`docs/specs/`](docs/specs/) | Spec-flow za nove funkcionalnosti (spec → plan → tasks) |
