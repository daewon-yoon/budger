-- 둘이 가계부: 종단간 암호화 공유 저장소
-- 서버에는 암호문(data)만 저장된다. 테이블 직접 접근은 막고, 두 함수만 anon에 공개한다.

create sequence if not exists ggb_seq;

create table if not exists ggb_items (
  hh       uuid    not null,
  id       text    not null,
  author   text    not null,
  kind     text    not null,
  updated  bigint  not null,
  deleted  boolean not null default false,
  data     text    not null default '',
  seq      bigint  not null default nextval('ggb_seq'),
  primary key (hh, id)
);
create index if not exists ggb_items_hh_seq on ggb_items (hh, seq);

alter table ggb_items enable row level security;
revoke all on ggb_items from anon, authenticated;

create or replace function ggb_push(p_hh uuid, p_author text, p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r jsonb;
  n integer := 0;
begin
  if jsonb_array_length(p_rows) > 500 then
    raise exception 'too many rows';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if length(coalesce(r->>'data', '')) > 32000 or length(r->>'id') > 80 then
      continue;
    end if;
    insert into ggb_items as t (hh, id, author, kind, updated, deleted, data, seq)
    values (p_hh, r->>'id', left(p_author, 64), left(r->>'kind', 16), (r->>'updated')::bigint,
            coalesce((r->>'deleted')::boolean, false), coalesce(r->>'data', ''), nextval('ggb_seq'))
    on conflict (hh, id) do update
      set author = excluded.author, kind = excluded.kind, updated = excluded.updated,
          deleted = excluded.deleted, data = excluded.data, seq = nextval('ggb_seq')
      where t.updated <= excluded.updated;
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function ggb_pull(p_hh uuid, p_since bigint)
returns table (id text, author text, kind text, updated bigint, deleted boolean, data text, seq bigint)
language sql
security definer
set search_path = public
stable
as $$
  select id, author, kind, updated, deleted, data, seq
  from ggb_items
  where hh = p_hh and seq > coalesce(p_since, 0)
  order by seq
  limit 3000;
$$;

revoke all on function ggb_push(uuid, text, jsonb) from public;
revoke all on function ggb_pull(uuid, bigint) from public;
grant execute on function ggb_push(uuid, text, jsonb) to anon, authenticated;
grant execute on function ggb_pull(uuid, bigint) to anon, authenticated;
