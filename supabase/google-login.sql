-- 구글 로그인 + 새 폰 이어 쓰기(암호화 백업). Supabase SQL 편집기에서 한 번 실행.
-- 서버에는 암호문만 있다. 여는 열쇠는 사용자 구글 드라이브의 앱 전용 폴더에만 있다(auth.js).
-- 테이블 직접 접근은 막고, 로그인한 사람(authenticated)이 '자기 것'만 다루는 함수 넷만 연다.

create table if not exists ggb_vault (
  uid      uuid primary key references auth.users(id) on delete cascade,
  dev      text not null,             -- 마지막으로 올린 폰(앱 설치마다 무작위 id). 두 폰이 서로 덮어쓰지 않게
  data     text not null,             -- 'BV1z.' + iv + 암호문 (gzip 후 AES-GCM)
  size     int  not null default 0,
  updated  timestamptz not null default now()
);
alter table ggb_vault enable row level security;
revoke all on ggb_vault from anon, authenticated;

-- 다른 폰이 이어 쓰는 중이면 'other'를 돌려주고 덮어쓰지 않는다(p_force면 덮어씀)
create or replace function ggb_vault_put(p_dev text, p_data text, p_force boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); d text;
begin
  if u is null then raise exception 'login required'; end if;
  if length(p_data) > 30000000 then raise exception 'too big'; end if;
  select dev into d from ggb_vault where uid = u;
  if found and d <> p_dev and not p_force then return 'other'; end if;
  insert into ggb_vault (uid, dev, data, size, updated) values (u, p_dev, p_data, length(p_data), now())
  on conflict (uid) do update set dev = excluded.dev, data = excluded.data, size = excluded.size, updated = now();
  return 'ok';
end $$;

create or replace function ggb_vault_meta()
returns table (dev text, size int, updated timestamptz) language sql security definer set search_path = public as $$
  select dev, size, updated from ggb_vault where uid = auth.uid();
$$;
create or replace function ggb_vault_get()
returns table (dev text, data text, updated timestamptz) language sql security definer set search_path = public as $$
  select dev, data, updated from ggb_vault where uid = auth.uid();
$$;
create or replace function ggb_vault_del()
returns void language sql security definer set search_path = public as $$
  delete from ggb_vault where uid = auth.uid();
$$;

revoke all on function ggb_vault_put(text, text, boolean), ggb_vault_meta(), ggb_vault_get(), ggb_vault_del() from public, anon;
grant execute on function ggb_vault_put(text, text, boolean), ggb_vault_meta(), ggb_vault_get(), ggb_vault_del() to authenticated;
