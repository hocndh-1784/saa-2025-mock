-- Two read paths the Kudos screens need and the earlier migrations left closed.
-- Both are for signed-in users only. The anonymous role gets nothing, and no
-- client role gets a write privilege.
--
-- 1. The department list. public.departments holds a code and a sort order
--    and nothing about a person, and the department filter of the Kudos board
--    has to list it. Until now only the service role could read it.
--
-- 2. Sunner search without regard to case or diacritics. search_sunners runs
--    with the rights of its caller and reads only public.profile_public, which
--    every signed-in user may already read in full, so it opens no new data;
--    it only does the folding and the comparison in the database.

grant select on table public.departments to authenticated;

create policy departments_read on public.departments for select to authenticated using (true);

-- Names that contain the term, at most ten, by name and then id, without the
-- caller. Both sides are folded the same way: decomposed, combining marks
-- U+0300 to U+036F removed, the letter d with stroke mapped to d, then lower
-- case. The marks go before lower() so the result does not depend on the
-- locale. No extension is used. The range is built with chr(768) and chr(879),
-- the two code points, so no invisible combining character sits in this file.
--
-- The term is compared with strpos, so %, _ and * are plain characters and no
-- LIKE or regular expression pattern is ever built from what a user typed. A
-- term that is empty after trimming, longer than 50 characters, or empty after
-- folding gives no row; the last check matters because strpos finds an empty
-- text in every name. A caller without auth.uid() gets no row either.
create function public.search_sunners(term text)
returns table (id uuid, full_name text, avatar_path text)
language sql
stable
security invoker
set search_path = ''
as $$
  with needle as (
    select
      char_length(btrim(search_sunners.term)) as typed_length,
      lower(
        translate(
          regexp_replace(normalize(btrim(search_sunners.term), NFD), '[' || chr(768) || '-' || chr(879) || ']', '', 'g'),
          'đĐ',
          'dD'
        )
      ) as folded
  )
  select p.id, p.full_name, p.avatar_path
    from public.profile_public p
    cross join needle n
   where n.typed_length between 1 and 50
     and n.folded <> ''
     and p.id <> (select auth.uid())
     and strpos(
           lower(
             translate(
               regexp_replace(normalize(p.full_name, NFD), '[' || chr(768) || '-' || chr(879) || ']', '', 'g'),
               'đĐ',
               'dD'
             )
           ),
           n.folded
         ) > 0
   order by p.full_name, p.id
   limit 10;
$$;

-- New functions are executable by everyone by default, so every privilege is
-- removed first and only the intended one is given back.
revoke all on function public.search_sunners(text) from public, anon, authenticated, service_role;
grant execute on function public.search_sunners(text) to authenticated;
