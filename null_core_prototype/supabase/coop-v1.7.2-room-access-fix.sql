-- NULL//CORE V1.7.2 room-code join + public quick-match hardening.
-- Run after coop-v1.7.0.sql, coop-v1.7.0-avatar-upload-migration.sql,
-- and coop-v1.7.1-room-match-migration.sql.
-- All writes are performed by SECURITY DEFINER RPCs after auth.uid() checks.

create or replace function public.coop_join_room(p_room_code text)
returns table(room_id uuid, room_code text)
language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_code text := regexp_replace(coalesce(p_room_code,''), '\\s', '', 'g');
  v_room public.coop_rooms;
  v_profile public.coop_profiles;
  v_count integer;
begin
  if v_user is null then raise exception '请先登录后再加入房间'; end if;
  if v_code !~ '^[0-9]{6}$' then raise exception '房间码必须为6位数字'; end if;

  -- Lock the room row so two simultaneous joins cannot exceed capacity.
  select r.* into v_room
  from public.coop_rooms r
  where r.room_code::text = v_code and r.status = 'waiting'
  for update;
  if not found then raise exception '房间不存在、房间码错误或房间已开始'; end if;

  if exists(select 1 from public.coop_room_members m where m.room_id=v_room.id and m.user_id=v_user) then
    return query select v_room.id, v_room.room_code::text;
    return;
  end if;

  select count(*) into v_count from public.coop_room_members m where m.room_id=v_room.id;
  if v_count >= v_room.capacity then raise exception '房间已满，请尝试快速匹配'; end if;

  select * into v_profile from public.coop_profiles p where p.user_id=v_user;
  if not found then
    insert into public.coop_profiles(user_id,nickname,avatar)
    values(v_user,
      case when char_length(coalesce(split_part((select u.email from auth.users u where u.id=v_user),'@',1),'')) between 2 and 16 then split_part((select u.email from auth.users u where u.id=v_user),'@',1) else '同步者-'||left(v_user::text,6) end,
      '◈') returning * into v_profile;
  end if;

  insert into public.coop_room_members(room_id,user_id,nickname,avatar)
  values(v_room.id,v_user,v_profile.nickname,v_profile.avatar)
  on conflict(room_id,user_id) do nothing;

  return query select v_room.id, v_room.room_code::text;
end; $$;

create or replace function public.coop_quick_match()
returns table(room_id uuid, room_code text)
language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_profile public.coop_profiles;
  v_room public.coop_rooms;
  v_count integer;
begin
  if v_user is null then raise exception '请先登录后再进行快速匹配'; end if;

  select * into v_profile from public.coop_profiles p where p.user_id=v_user;
  if not found then
    insert into public.coop_profiles(user_id,nickname,avatar)
    values(v_user,
      case when char_length(coalesce(split_part((select u.email from auth.users u where u.id=v_user),'@',1),'')) between 2 and 16 then split_part((select u.email from auth.users u where u.id=v_user),'@',1) else '同步者-'||left(v_user::text,6) end,
      '◈') returning * into v_profile;
  end if;

  -- Serialize matchmaking transactions to prevent concurrent overfilling.
  perform pg_advisory_xact_lock(hashtext('nullcore-coop-quick-match-v1'));

  select r.* into v_room
  from public.coop_rooms r
  where r.status='waiting'
    and not exists(select 1 from public.coop_room_members mine where mine.room_id=r.id and mine.user_id=v_user)
    and (select count(*) from public.coop_room_members m where m.room_id=r.id) < r.capacity
  order by r.created_at asc
  limit 1
  for update;

  if not found then
    return query select c.room_id,c.room_code from public.coop_create_room(4) c;
    return;
  end if;

  select count(*) into v_count from public.coop_room_members m where m.room_id=v_room.id;
  if v_count >= v_room.capacity then
    raise exception '匹配房间刚刚满员，请重新匹配';
  end if;

  insert into public.coop_room_members(room_id,user_id,nickname,avatar)
  values(v_room.id,v_user,v_profile.nickname,v_profile.avatar)
  on conflict(room_id,user_id) do nothing;

  return query select v_room.id,v_room.room_code::text;
end; $$;

revoke all on function public.coop_join_room(text) from public;
revoke all on function public.coop_quick_match() from public;
grant execute on function public.coop_join_room(text) to authenticated;
grant execute on function public.coop_quick_match() to authenticated;
