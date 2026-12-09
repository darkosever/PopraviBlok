-- Fix: nova tabela comments ni dobila default SELECT privilegija za anon/authenticated,
-- kar je povzročilo "permission denied for table comments" pred RLS preverjanjem.
-- RLS politika "komentarji: branje" iz 20261209165226_comments.sql je pravilna,
-- manjkal pa je samo table-level grant. INSERT/UPDATE/DELETE ostanejo revoked
-- (pisanje gre izključno prek SECURITY DEFINER funkcije create_comment).

grant select on public.comments to anon, authenticated;
