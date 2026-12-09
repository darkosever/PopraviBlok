-- US-10 (F9): Komentarji k prijavi.
-- Branje za člane bloka prijave (uveljavi se prek RLS na issues).
-- Pisanje izključno prek funkcije create_comment.

create table comments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references issues(id) on delete cascade,
  author_id uuid not null references profiles(id),
  body text not null check (length(btrim(body)) > 0 and length(body) <= 1000),
  created_at timestamptz not null default now()
);
create index on comments (issue_id, created_at);

alter table comments enable row level security;

-- Branje: kdor vidi prijavo, vidi tudi komentarje.
-- RLS na issues zagotovi, da serviser vidi samo svoje prijave, stanovalci/upravnik pa svojega bloka.
create policy "komentarji: branje" on comments for select to authenticated using (
  exists (select 1 from issues i where i.id = comments.issue_id)
);

-- AC-04: direktni insert/update/delete niso dovoljeni; pisanje gre skozi SECURITY DEFINER funkcijo.
revoke insert, update, delete on comments from anon, authenticated;

-- US-10 AC-01, AC-02, AC-04: oddaja komentarja z validacijo in authorizacijo.
create function create_comment(p_issue uuid, p_body text)
returns comments language plpgsql security definer set search_path = public as $$
declare
  v issues;
  v_body text := btrim(coalesce(p_body, ''));
  v_can_write boolean;
  c comments;
begin
  if auth.uid() is null then
    raise exception 'Niste prijavljeni' using errcode = '42501';
  end if;

  if v_body = '' then
    raise exception 'Komentar ne sme biti prazen' using errcode = '23502';
  end if;
  if length(v_body) > 1000 then
    raise exception 'Komentar ima lahko največ 1000 znakov' using errcode = '22001';
  end if;

  select * into v from issues where id = p_issue;
  if not found then
    raise exception 'Prijava ne obstaja' using errcode = 'P0002';
  end if;

  -- MANAGER bloka, RESIDENT APPROVED bloka ali TECHNICIAN, ki je assignee.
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
