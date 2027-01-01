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

-- ───── 오소리 AI 하루 상한 (specs/05) ─────
-- 익명 id별 한 달·전체 하루 호출 수만 센다. 질문 본문은 저장하지 않는다.
create table if not exists ggb_ai_usage (
  day   date not null,
  anon  text not null,
  n     int  not null default 0,
  primary key (day, anon)
);
alter table ggb_ai_usage enable row level security;
revoke all on ggb_ai_usage from anon, authenticated;

create or replace function ggb_ai_take(p_anon text, p_user_max int, p_total_max int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; u int; t int;
begin
  select coalesce(sum(n), 0) into t from ggb_ai_usage where day = d;
  select coalesce(sum(n), 0) into u from ggb_ai_usage where day >= date_trunc('month', d)::date and anon = left(p_anon, 64);
  if coalesce(u, 0) >= least(p_user_max, 300) then return 'user'; end if;
  if t >= least(p_total_max, 100000) then return 'total'; end if;
  insert into ggb_ai_usage (day, anon, n) values (d, left(p_anon, 64), 1)
    on conflict (day, anon) do update set n = ggb_ai_usage.n + 1;
  delete from ggb_ai_usage where day < (date_trunc('month', d) - interval '1 month')::date;
  return 'ok';
end; $$;

-- ───── 의견 (specs/05): 익명 id, 화면, 본문, 공감 수, 상태만. 거래 데이터·이메일·이름 없음 ─────
create table if not exists ggb_feedback (
  id      bigserial primary key,
  anon    text not null,
  screen  text not null default 'etc',
  body    text not null,
  likes   int  not null default 0,
  status  text not null default 'received' check (status in ('received', 'review', 'done', 'hold')),
  reason  text not null default '',
  created timestamptz not null default now()
);
create table if not exists ggb_feedback_likes (
  id   bigint not null references ggb_feedback(id) on delete cascade,
  anon text   not null,
  primary key (id, anon)
);
alter table ggb_feedback enable row level security;
alter table ggb_feedback_likes enable row level security;
revoke all on ggb_feedback, ggb_feedback_likes from anon, authenticated;

create or replace function ggb_fb_send(p_anon text, p_screen text, p_body text)
returns bigint language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  if length(trim(p_body)) = 0 then raise exception 'empty'; end if;
  if (select count(*) from ggb_feedback where anon = p_anon and created > now() - interval '1 day') >= 20 then raise exception 'too many'; end if;
  insert into ggb_feedback (anon, screen, body) values (left(p_anon, 64), left(p_screen, 16), left(p_body, 500)) returning id into i;
  return i;
end; $$;

-- 이번 달 후보: 공감 많은 순. 다른 사람의 익명 id는 돌려주지 않는다.
create or replace function ggb_fb_list(p_anon text)
returns table (id bigint, body text, likes int, liked boolean, status text)
language sql security definer set search_path = public stable as $$
  select f.id, f.body, f.likes, exists (select 1 from ggb_feedback_likes l where l.id = f.id and l.anon = p_anon), f.status
  from ggb_feedback f
  where f.created >= date_trunc('month', now() at time zone 'Asia/Seoul') and f.status in ('received', 'review')
  order by f.likes desc, f.id desc limit 30;
$$;

create or replace function ggb_fb_like(p_anon text, p_id bigint)
returns int language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from ggb_feedback_likes where id = p_id and anon = p_anon) then
    delete from ggb_feedback_likes where id = p_id and anon = p_anon;
    update ggb_feedback set likes = greatest(0, likes - 1) where id = p_id;
  else
    insert into ggb_feedback_likes (id, anon) values (p_id, left(p_anon, 64));
    update ggb_feedback set likes = likes + 1 where id = p_id;
  end if;
  return (select likes from ggb_feedback where id = p_id);
end; $$;

-- ───── 전부 지우기: 내 암호문(내가 쓴 행) + 내 의견·공감 + AI 사용 카운트 ─────
create or replace function ggb_wipe(p_hh uuid, p_author text, p_anon text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_hh is not null then delete from ggb_items where hh = p_hh and author = p_author; end if;
  if p_anon is not null and length(p_anon) > 0 then
    delete from ggb_feedback_likes where anon = p_anon;
    delete from ggb_feedback where anon = p_anon;
    delete from ggb_ai_usage where anon = p_anon;
  end if;
end; $$;

revoke all on function ggb_ai_take(text, int, int), ggb_fb_send(text, text, text), ggb_fb_list(text), ggb_fb_like(text, bigint), ggb_wipe(uuid, text, text) from public;
grant execute on function ggb_fb_send(text, text, text), ggb_fb_list(text), ggb_fb_like(text, bigint), ggb_wipe(uuid, text, text) to anon, authenticated;
grant execute on function ggb_ai_take(text, int, int) to anon;

-- ───── 아이폰 단축어 받은함 (api/inbox.js). 폰의 공개키로 잠근 문자만 잠깐 둔다 ─────
-- code: 폰이 만든 비밀 코드(16~40자). 공개키는 처음 등록한 것만 유효(덮어쓰기 불가).
-- ggb_drops: 앱이 가져가면 바로 지우고, 안 가져가도 7일 뒤 지운다. 코드당 최대 200개.
create table if not exists ggb_drop_keys (code text primary key, pub jsonb not null, created timestamptz default now());
create table if not exists ggb_drops (id bigserial primary key, code text not null references ggb_drop_keys(code) on delete cascade, wk text not null, iv text not null, ct text not null, at timestamptz default now());
create index if not exists ggb_drops_code on ggb_drops(code);
alter table ggb_drop_keys enable row level security;
alter table ggb_drops enable row level security;

create or replace function ggb_drop_key_set(p_code text, p_pub jsonb) returns void language sql security definer set search_path = public as $$
  insert into ggb_drop_keys(code, pub) select p_code, p_pub where p_code ~ '^[A-Za-z0-9_-]{16,40}$' on conflict (code) do nothing;
$$;
create or replace function ggb_drop_key_get(p_code text) returns jsonb language sql security definer set search_path = public as $$
  select pub from ggb_drop_keys where code = p_code;
$$;
create or replace function ggb_drop_put(p_code text, p_wk text, p_iv text, p_ct text) returns void language plpgsql security definer set search_path = public as $$
begin
  delete from ggb_drops where at < now() - interval '7 days';
  if (select count(*) from ggb_drops where code = p_code) >= 200 then return; end if;
  insert into ggb_drops(code, wk, iv, ct) values (p_code, left(p_wk, 1000), left(p_iv, 40), left(p_ct, 6000));
end $$;
create or replace function ggb_drop_take(p_code text) returns setof ggb_drops language sql security definer set search_path = public as $$
  delete from ggb_drops where code = p_code returning *;
$$;
revoke all on function ggb_drop_key_set(text, jsonb), ggb_drop_key_get(text), ggb_drop_put(text, text, text, text), ggb_drop_take(text) from public;
grant execute on function ggb_drop_key_set(text, jsonb), ggb_drop_key_get(text), ggb_drop_put(text, text, text, text), ggb_drop_take(text) to anon;

-- 로그인 계정 지우기(v152): 방금 구글로 로그인한 본인 계정(이메일·이름)만 지운다. 기록 암호문은 앱이 ggb_wipe로 따로 지운다.
create or replace function ggb_account_delete() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function ggb_account_delete() from public, anon;
grant execute on function ggb_account_delete() to authenticated;
