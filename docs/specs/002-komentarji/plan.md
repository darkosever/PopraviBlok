# Plan — Komentarji k prijavi (US-10)

## 1. Pregled

Dodamo tabelo `comments`, RLS politike po vzorcu `issues`/`issue_events`, SECURITY DEFINER funkcijo `create_comment`, API modul `lib/api/comments.ts` in komponento `CommentsSection`, ki se vključi na `IssueDetail`.

Odgovori na odprta vprašanja iz spec.md:
1. **Vrstni red**: najstarejši zgoraj — konsistentno z `IssueTimeline` in logično branje poteka.
2. **Lokacija komponente**: ločena `frontend/src/components/CommentsSection.tsx` (konsistentno s `IssueTimeline`).
3. **Osveževanje po oddaji**: funkcija vrne nov zapis, prilepi se v stanje brez round-tripa (optimistično, a s potrditvijo iz DB).
4. **Realtime**: NE za MVP.

## 2. DB sprememba

**Nova migracija**: `supabase/migrations/<timestamp>_comments.sql` (zaščitena pot — zahteva izrecno potrditev uporabnika pred `git add`).

### 2.1 Tabela

```sql
create table comments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references issues(id) on delete cascade,
  author_id uuid not null references profiles(id),
  body text not null check (length(btrim(body)) > 0 and length(body) <= 1000),
  created_at timestamptz not null default now()
);
create index on comments (issue_id, created_at);
```

### 2.2 RLS — branje

Isti model kot `issue_events` (branje je dovoljeno tistim, ki vidijo prijavo). RLS na `issues` že prisili filter po članstvu + assignee. Politika:

```sql
alter table comments enable row level security;

create policy "komentarji: branje" on comments for select to authenticated using (
  exists (select 1 from issues i where i.id = comments.issue_id)
);
```

Zakaj `exists` deluje: ker `select` na `issues` najprej uveljavi RLS politiko `can_read_issues(building_id) or assignee_id = auth.uid()` (iz migracije `20261107201104_technicians_and_triage.sql`). Serviser s `assignee_id` vidi tudi komentarje svojih prijav, stanovalec/upravnik svoje zgradbe.

### 2.3 RLS — pisanje: samo prek funkcije

```sql
-- Pisanje izključno prek create_comment; direktni INSERT blokiran.
revoke insert, update, delete on comments from anon, authenticated;
```

### 2.4 Funkcija `create_comment`

```sql
create function create_comment(p_issue uuid, p_body text)
returns comments language plpgsql security definer set search_path = public as $$
declare
  v issues;
  v_body text := btrim(coalesce(p_body, ''));
  v_can_write boolean;
  c comments;
begin
  if auth.uid() is null then raise exception 'Niste prijavljeni' using errcode = '42501'; end if;

  if v_body = '' then raise exception 'Komentar ne sme biti prazen' using errcode = '23502'; end if;
  if length(v_body) > 1000 then raise exception 'Komentar ima lahko največ 1000 znakov' using errcode = '22001'; end if;

  select * into v from issues where id = p_issue;
  if not found then raise exception 'Prijava ne obstaja' using errcode = 'P0002'; end if;

  -- Stanovalec/Upravnik: član bloka APPROVED. Serviser: assignee na tej prijavi.
  select
    is_manager_of(v.building_id)
    or exists (
      select 1 from memberships
      where building_id = v.building_id
        and user_id = auth.uid()
        and role = 'RESIDENT'
        and status = 'APPROVED'
    )
    or (v.assignee_id = auth.uid())
  into v_can_write;

  if not v_can_write then
    raise exception 'Nimate pravice za komentiranje te prijave' using errcode = '42501';
  end if;

  insert into comments (issue_id, author_id, body)
  values (p_issue, auth.uid(), v_body)
  returning * into c;
  return c;
end $$;

revoke execute on function create_comment(uuid, text) from public, anon;
grant  execute on function create_comment(uuid, text) to authenticated;
```

**Opomba**: funkcija NE zapisuje v `issue_events` — komentar ni dogodek statusa (po spec). Časovnica ostane nespremenjena.

## 3. Frontend

### 3.1 API modul — `frontend/src/lib/api/comments.ts`

```ts
import { supabase } from '../supabase';

export type Comment = {
  id: string;
  issue_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: { full_name: string | null } | null;
};

export async function listComments(issueId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('comments')
    .select('*, author:profiles!comments_author_id_fkey(full_name)')
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Comment[];
}

export async function createComment(issueId: string, body: string): Promise<Comment> {
  const { data, error } = await supabase.rpc('create_comment', {
    p_issue: issueId,
    p_body: body,
  });
  if (error) throw error;
  return data as Comment;
}
```

Tip `Comment` je lokalno definiran, dokler `database.types.ts` ne regeneriramo (produkcijski workflow ni del obsega te vaje). Če/ko se regenerira, tip zamenjamo z `Tables<'comments'>`.

### 3.2 Validacija — razširi `frontend/src/lib/validation.ts`

```ts
export const MAX_COMMENT_CHARS = 1000;

export function validateComment(body: string): string | undefined {
  const t = body.trim();
  if (!t) return 'Komentar ne sme biti prazen.';
  if (t.length > MAX_COMMENT_CHARS) return `Komentar ima lahko največ ${MAX_COMMENT_CHARS} znakov.`;
  return undefined;
}
```

### 3.3 Komponenta — `frontend/src/components/CommentsSection.tsx`

- Props: `{ issueId: string; canComment: boolean }`.
- State: `comments: Comment[]`, `loading`, `error`, `body`, `submitting`, `formError`.
- Mount: `listComments(issueId)` → set state.
- Oddaja:
  - Lokalni `validateComment(body)` → če napaka, set `formError`.
  - `createComment(issueId, body.trim())` → prilepi v `comments` (sort ascending po `created_at`), počisti polje.
  - Napaka iz DB: razumljivo sporočilo (`e.message` oz. fallback »Napaka pri oddaji komentarja.«).
- Render:
  - `<section class="comments-section">` z `<h2>Komentarji</h2>`.
  - Seznam `<article class="comment">` (datum kot `<time dateTime={iso}>`).
  - Obrazec s `<label htmlFor>`, `<textarea>`, števec `{len}/1000`, gumb `Objavi`.
- Prazen seznam: `<p class="empty">Še ni komentarjev.</p>`.
- Dostopnost: `aria-describedby` za `formError`, `role="alert"` za napake.

### 3.4 Integracija v `IssueDetail`

V `frontend/src/pages/IssueDetail.tsx`:

```tsx
// nad TriagePanel / timeline razdelkom (odvisno od UX)
<CommentsSection
  issueId={issue.id}
  canComment={
    isManager
    || issue.assignee_id === uid
    || /* stanovalec bloka */ hasResidentMembership
  }
/>
```

`hasResidentMembership` dodamo kot nov `useState` in ga nastavimo v obstoječem `load()` ob branju `memberships` (razširimo obstoječ query, da vrne `role`). Če ga ne dobimo, ostane `false`.

Postavitev: komentarji **pod** `IssueTimeline` v `article.issue-main`, pred `aside.issue-side`. Alternativa: pod `aside`. Odločitev: pod `IssueTimeline`, da je potek statusov → diskusija naraven vrstni red.

### 3.5 Stili — razširitev `frontend/src/pages/issue.css`

- `.comments-section` — container (margin, border-top).
- `.comment` — kartica z avtorjem, datumom, telesom.
- `.comment-form` — textarea, števec, napaka, gumb.
- Brez novih CSS datotek (konsistentnost + manj bundla).

## 4. Testi

Po skillu `write-test`:

| Pot | Kaj testira |
|---|---|
| `frontend/src/lib/__tests__/validation.comment.test.ts` | `validateComment`: prazen, whitespace-only, max+1, ok |
| `frontend/src/components/__tests__/CommentsSection.test.tsx` | Render prazen seznam, render z nekaj komentarji (mock `listComments`), submit scenarij (mock `createComment` vrne nov zapis → pojavi se na seznamu), obrazec skrit kadar `canComment=false` |

Supabase se mockira prek `vi.mock('../supabase')` kot v obstoječih testih. Server-side RLS/DB logike ne testiramo z Vitest-om; preverimo jo ročno pred PR-jem.

## 5. Zaporedje nalog

Natančno v `tasks.md`. Visok nivo:

1. Dopolni `validation.ts` + test.
2. Napiši migracijo (brez `git add`), prosi uporabnika za potrditev, nato commit.
3. Lokalno `npx supabase db reset` (če user želi preveriti) ali le pogledati DDL.
4. Dodaj `lib/api/comments.ts`.
5. Dodaj `components/CommentsSection.tsx` + stili.
6. Integriraj v `IssueDetail` (dodaj `role` v `memberships` fetch).
7. Komponentni test.
8. `npm run lint && npm test && npm run build` iz `frontend/`.
9. Commit po smislenih chunkih (migration, api+validation, komponenta+testi, integracija).
10. Push + PR #6 proti `main`.

## 6. Tveganja in blažitve

| Tveganje | Blažitev |
|---|---|
| Migracija spremeni produkcijsko shemo | Zaščitena pot — eksplicitna potrditev. Produkcija se ne migrira dokler PR ni mergen. |
| `database.types.ts` ne vsebuje tipa `comments`; TS napake | Lokalni tip `Comment` v `lib/api/comments.ts` + regeneracija tipov ni del PR-ja (odloženo). |
| RLS politika dovoli preveč | Enak vzorec kot `issue_events` (znan + pokrit s politikami `issues`). Serviser dodatno pokrit prek `assignee_id`. |
| XSS iz telesa komentarja | React escape-a tekstovne otroke avtomatično; `body` prikažemo kot plain text, brez `dangerouslySetInnerHTML`. |
| Agent spremeni zaščiteno pot brez potrditve | Hook `PostToolUse` + `.claude/settings.json` deny-list; ročna potrditev pred `git add` migracije. |

## 7. Izven obsega / odloženo

- Fotografije (`photo_path` + Supabase Storage + upload UI) — prihodnja iteracija `US-10.1`. Trenutno polje `photo_path` v tabeli NE dodajamo; doda se, ko funkcionalnost pride.
- Urejanje in brisanje komentarjev.
- Realtime / live push posodobitve.
- Regeneracija `database.types.ts` (zunaj obsega vaje).
