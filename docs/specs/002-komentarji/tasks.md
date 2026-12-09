# Tasks — Komentarji k prijavi (US-10)

Ime veje: `feat/komentarji`. PR: proti `main`.

Vsaka naloga ima sprejemni kriterij. Pred `git commit`: `npm run lint && npm test && npm run build` iz `frontend/`.

## T-01 — Validacija: `validateComment`
- **Datoteka**: `frontend/src/lib/validation.ts`
- **Dodaj**:
  - konstanta `MAX_COMMENT_CHARS = 1000`
  - funkcija `validateComment(body: string): string | undefined`
- **Acceptance**:
  - [ ] Prazen oz. whitespace-only vhod vrne »Komentar ne sme biti prazen.«
  - [ ] Vhod > 1000 znakov vrne »Komentar ima lahko največ 1000 znakov.«
  - [ ] Veljaven vhod vrne `undefined`

## T-02 — Test za `validateComment`
- **Datoteka**: `frontend/src/lib/__tests__/validation.comment.test.ts`
- **Vsebina**: unit testi za vse tri scenarije iz T-01 (pure funkcija, brez jsdom).
- **Acceptance**:
  - [ ] `npm test` zeleno
  - [ ] Pokrije prazen vhod, whitespace, mejo (1000 OK, 1001 napaka), veljaven

## T-03 — Migracija: tabela `comments` + RLS + funkcija
- **Datoteka**: `supabase/migrations/<timestamp>_comments.sql`  _(zaščitena pot)_
- **Postopek**:
  1. Pripravi vsebino DDL (po plan.md §2).
  2. **Prosi uporabnika za potrditev** pred `git add` (AGENTS.md pravilo).
  3. Po potrditvi `git add` + commit.
- **Vsebina**:
  - [ ] Tabela `comments` z FK na `issues`, `profiles` + CHECK na dolžino telesa
  - [ ] Index `(issue_id, created_at)`
  - [ ] `alter table comments enable row level security`
  - [ ] `policy "komentarji: branje"` (select na podlagi dostopa do pripadajoče prijave)
  - [ ] `revoke insert, update, delete on comments from anon, authenticated`
  - [ ] Funkcija `create_comment(p_issue uuid, p_body text)` SECURITY DEFINER z validacijo in authorizacijo (MANAGER, RESIDENT APPROVED, TECHNICIAN assignee)
  - [ ] `grant execute on function create_comment ... to authenticated` (z `revoke` od `public, anon`)
- **Acceptance**:
  - [ ] DDL se izvede brez napak (preveri lokalno z `npx supabase db reset`, če razvijalec želi)
  - [ ] Agent pridobi explicit "da" od uporabnika pred `git add`

## T-04 — API modul: `comments.ts`
- **Datoteka**: `frontend/src/lib/api/comments.ts`
- **Export**:
  - tip `Comment`
  - `listComments(issueId: string): Promise<Comment[]>` — select s FK join na `profiles` (full_name)
  - `createComment(issueId: string, body: string): Promise<Comment>` — RPC `create_comment`
- **Acceptance**:
  - [ ] Noben import iz zaščitenih poti
  - [ ] Supabase izključno prek `lib/supabase.ts`
  - [ ] TS brez `any`, strict ok

## T-05 — Komponenta: `CommentsSection.tsx`
- **Datoteka**: `frontend/src/components/CommentsSection.tsx`
- **Props**: `{ issueId: string; canComment: boolean }`
- **Vedenje**:
  - Ob mount-u: `listComments(issueId)` → set `comments`.
  - Loading in error stanji.
  - Obrazec viden samo kadar `canComment` je `true`.
  - Obrazec: `<label>` + `<textarea>` (max-length 1000 UX, hard check v `validateComment`), števec `{body.length}/1000`, gumb »Objavi«.
  - Submit: `validateComment` → prikaz `formError` ali `createComment` + `setComments(prev => [...prev, newC])`.
- **Acceptance**:
  - [ ] Semantični HTML (`<section>`, `<article>`, `<time>` z `dateTime`)
  - [ ] Prazen seznam prikaže »Še ni komentarjev.«
  - [ ] Napake prikažemo z `role="alert"`
  - [ ] Dostopnost: `<label htmlFor>` povezan s textarea

## T-06 — Stili: razširitev `issue.css`
- **Datoteka**: `frontend/src/pages/issue.css`
- **Doda**: stili za `.comments-section`, `.comment`, `.comment-form`, števec in napake. Brez nove `.css` datoteke.
- **Acceptance**:
  - [ ] Vizualno konsistentno z obstoječim `IssueDetail`
  - [ ] Noben `!important` razen, če je neizogibno

## T-07 — Integracija v `IssueDetail.tsx`
- **Datoteka**: `frontend/src/pages/IssueDetail.tsx`
- **Spremembe**:
  - Razširi obstoječ `memberships` query, da vrne tudi `role` ter nastavi `hasResidentMembership`.
  - Dodaj `<CommentsSection issueId={issue.id} canComment={isManager || issue.assignee_id === uid || hasResidentMembership} />` pod `IssueTimeline`.
- **Acceptance**:
  - [ ] Stran se naloži brez napak
  - [ ] `canComment` je `false`, dokler se `memberships` query ne dokonča (brez flickanja gumba)
  - [ ] Timeline in Comments se naložita paralelno (no cascading waits)

## T-08 — Test za `CommentsSection`
- **Datoteka**: `frontend/src/components/__tests__/CommentsSection.test.tsx`
- **Scenariji**:
  - Render s praznim seznamom → `»Še ni komentarjev.«`
  - Render z 2 mock komentarjema → oba vidna, pravilen datum
  - Submit → `createComment` klican s pravimi argumenti, nov komentar se prilepi
  - `canComment=false` → obrazec ni v DOM
  - Napaka iz API-ja → `role="alert"` prikaže sporočilo
- **Acceptance**:
  - [ ] Prva vrstica: `// @vitest-environment jsdom`
  - [ ] `afterEach(() => cleanup())`
  - [ ] Mock `../../lib/api/comments` (ne direktno `supabase`), razen če testiramo API klice posebej

## T-09 — Preverjanje in PR
- [ ] `cd frontend && npm run lint` — brez napak
- [ ] `cd frontend && npm test` — vsi testi zeleni (vključno z obstoječimi)
- [ ] `cd frontend && npm run build` — gradnja uspe
- [ ] `git status` — ni zaostalih sprememb
- [ ] Commit sporočila: smiselni chunki (`docs(spec): …`, `feat(db): …`, `feat(api): …`, `feat(ui): …`, `test(ui): …`)
- [ ] Push veje `feat/komentarji`
- [ ] Odpri PR proti `main` s telesom:
  - povzetek uporabniške zgodbe US-10
  - orodje in model (Claude Code, Opus 4.7)
  - kolikokrat je bil agent popravljen oz. ročni posegi
  - kaj je bilo dodano v `AGENTS.md` ali skille (če kaj)
  - uporaba skillov `add-page` (ni uporaben) / `write-test` (uporabljen za T-02, T-08)
  - checklist AC-01…AC-05 iz spec.md

## Izven obsega te iteracije (odloženo)

- **US-10.1 Fotografije pri komentarjih**:
  - Dodati `photo_path` v `comments`
  - Supabase Storage bucket `issue-photos` + RLS po članstvu
  - Upload UI (file input, 5 MB max, JPG/PNG)
  - Ustrezni testi
