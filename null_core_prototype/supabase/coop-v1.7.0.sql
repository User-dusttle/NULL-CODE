-- NULL//CORE V1.7.0 Zero Field Co-op foundation.
-- Run in Supabase SQL Editor. Uses auth.uid(); never expose service-role keys.
create extension if not exists pgcrypto;

create table if not exists public.coop_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 16),
  avatar text not null default '◈' check (avatar in ('◈','◇','✦','⬡','⌘','✧','⚔','☄')),
  rating_exp integer not null default 0 check (rating_exp >= 0),
  credits integer not null default 0 check (credits >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.coop_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code char(6) not null unique,
  owner_id uuid not null references auth.users(id) on delete cascade,
  capacity smallint not null default 4 check (capacity between 2 and 4),
  status text not null default 'waiting' check (status in ('waiting','voting','banning','picking','battle','finished','cancelled')),
  phase_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coop_room_members (
  room_id uuid not null references public.coop_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null,
  avatar text not null default '◈',
  is_ready boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key(room_id,user_id)
);

create index if not exists coop_rooms_waiting_idx on public.coop_rooms(status,created_at desc);
create index if not exists coop_room_members_user_idx on public.coop_room_members(user_id);

alter table public.coop_profiles enable row level security;
alter table public.coop_rooms enable row level security;
alter table public.coop_room_members enable row level security;

drop policy if exists "coop profiles readable by authenticated" on public.coop_profiles;
create policy "coop profiles readable by authenticated" on public.coop_profiles for select to authenticated using (true);
drop policy if exists "coop profiles update own" on public.coop_profiles;
create policy "coop profiles update own" on public.coop_profiles for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
drop policy if exists "coop profiles insert own" on public.coop_profiles;
create policy "coop profiles insert own" on public.coop_profiles for insert to authenticated with check (auth.uid()=user_id);

create or replace function public.coop_is_room_member(p_room_id uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.coop_room_members m where m.room_id=p_room_id and m.user_id=auth.uid());
$$;
revoke all on function public.coop_is_room_member(uuid) from public;
grant execute on function public.coop_is_room_member(uuid) to authenticated;
drop policy if exists "coop room members can view room" on public.coop_rooms;
create policy "coop room members can view room" on public.coop_rooms for select to authenticated using (public.coop_is_room_member(id));
drop policy if exists "coop members can view members" on public.coop_room_members;
create policy "coop members can view members" on public.coop_room_members for select to authenticated using (public.coop_is_room_member(room_id));

create or replace function public.coop_set_profile(p_nickname text,p_avatar text)
returns public.coop_profiles language plpgsql security definer set search_path=public,auth as $$
declare v_nickname text := btrim(coalesce(p_nickname,''));
begin
  if auth.uid() is null then raise exception '请先建立账号身份'; end if;
  if char_length(v_nickname)<2 or char_length(v_nickname)>16 or v_nickname ~ '[[:cntrl:]<>]' then raise exception '昵称格式不合法'; end if;
  if p_avatar not in ('◈','◇','✦','⬡','⌘','✧','⚔','☄') then raise exception '头像无效'; end if;
  insert into public.coop_profiles(user_id,nickname,avatar) values(auth.uid(),v_nickname,p_avatar)
  on conflict(user_id) do update set nickname=excluded.nickname,avatar=excluded.avatar,updated_at=now();
  return (select p from public.coop_profiles p where p.user_id=auth.uid());
end; $$;

create or replace function public.coop_create_room(p_capacity integer default 4)
returns table(room_id uuid,room_code text) language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid:=auth.uid(); v_profile public.coop_profiles; v_room public.coop_rooms; v_code text;
begin
  if v_user is null then raise exception '请先建立账号身份'; end if;
  if p_capacity<2 or p_capacity>4 then raise exception '房间人数必须为2～4人'; end if;
  select * into v_profile from public.coop_profiles where user_id=v_user;
  if not found then
    insert into public.coop_profiles(user_id,nickname,avatar)
    values(v_user,coalesce(nullif(split_part((select email from auth.users where id=v_user),'@',1),''),'游客-'||left(v_user::text,8)),'◈')
    returning * into v_profile;
  end if;
  for i in 1..20 loop
    v_code:=lpad((floor(random()*1000000))::int::text,6,'0');
    begin
      insert into public.coop_rooms(room_code,owner_id,capacity) values(v_code,v_user,p_capacity) returning * into v_room;
      exit;
    exception when unique_violation then
      if i=20 then raise exception '房间码生成失败，请重试'; end if;
    end;
  end loop;
  insert into public.coop_room_members(room_id,user_id,nickname,avatar) values(v_room.id,v_user,v_profile.nickname,v_profile.avatar);
  return query select v_room.id,v_room.room_code::text;
end; $$;

create or replace function public.coop_join_room(p_room_code text)
returns table(room_id uuid,room_code text) language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid:=auth.uid(); v_room public.coop_rooms; v_profile public.coop_profiles; v_count integer;
begin
  if v_user is null then raise exception '请先建立账号身份'; end if;
  select * into v_room from public.coop_rooms r where r.room_code=btrim(p_room_code) and r.status='waiting' for update;
  if not found then raise exception '房间不存在或已开始'; end if;
  select count(*) into v_count from public.coop_room_members m where m.room_id=v_room.id;
  if v_count>=v_room.capacity then raise exception '房间人数已满'; end if;
  select * into v_profile from public.coop_profiles where user_id=v_user;
  if not found then
    insert into public.coop_profiles(user_id,nickname,avatar)
    values(v_user,coalesce(nullif(split_part((select email from auth.users where id=v_user),'@',1),''),'游客-'||left(v_user::text,8)),'◈') returning * into v_profile;
  end if;
  insert into public.coop_room_members(room_id,user_id,nickname,avatar) values(v_room.id,v_user,v_profile.nickname,v_profile.avatar)
  on conflict(room_id,user_id) do nothing;
  return query select v_room.id,v_room.room_code::text;
end; $$;

revoke all on function public.coop_set_profile(text,text) from public;
revoke all on function public.coop_create_room(integer) from public;
revoke all on function public.coop_join_room(text) from public;
grant execute on function public.coop_set_profile(text,text) to authenticated;
grant execute on function public.coop_create_room(integer) to authenticated;
grant execute on function public.coop_join_room(text) to authenticated;
grant select on public.coop_profiles,public.coop_rooms,public.coop_room_members to authenticated;

-- Enable Realtime for room member updates. If already present, the duplicate is harmlessly ignored.
do $$ begin alter publication supabase_realtime add table public.coop_room_members; exception when duplicate_object then null; when undefined_object then null; end $$;
