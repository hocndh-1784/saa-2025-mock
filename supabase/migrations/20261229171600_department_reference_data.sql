-- Synthetic department codes DEPT-01 to DEPT-50. They stand in for the list in
-- the spec and are not real department identifiers.

insert into public.departments (code, sort_order)
select 'DEPT-' || lpad(n::text, 2, '0'), n
from generate_series(1, 50) as n;
