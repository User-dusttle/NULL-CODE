-- NULL//CORE V1.7.1 cooperative room + quick-match repair.
-- Run after coop-v1.7.0.sql and coop-v1.7.0-avatar-upload-migration.sql.
-- Uses authenticated RPCs only; never expose service-role credentials.
create or replace function public.coop_quick_match()
returns table(room_id uuid, room_code text)
language plpgsql
security definer
set search_path=public,auth
as $$
declare
  v_user uuid := auth.uid();
  v_profile public.coop_profiles;
  v_room public.coop_rooms;
  v_count integer;
begin
  if v_user is null then raise exception '请先登录后再进行快速匹配'; end if;

  select * into v_profile from public.coop_profiles where user_id=v_user;
  if not found then
    insert into public.coop_profiles(user_id,nickname,avatar)
    values(v_user,coalesce(nullif(split_part((select email from auth.users where id=v_user),'@',1),''),'同步者-'||left(v_user::text,6)),'◈')
    on conflict(user_id) do update set updated_at=now()
    returning * into v_profile;
  end if;

  -- Lock one waiting room while checking capacity, preventing concurrent overfilling.
  select r.* into v_room
  from public.coop_rooms r
  where r.status='waiting'
    and exists (select 1 from public.coop_room_members m where m.room_id=r.id)
    and not exists (select 1 from public.coop_room_members mine where mine.room_id=r.id and mine.user_id=v_user)
    and (select count(*) from public.coop_room_members m2 where m2.room_id=r.id) < r.capacity
  order by r.created_at asc
  limit 1
  for update skip locked;

  if not found then
    return query select c.room_id,c.room_code from public.coop_create_room(4) c;
    return;
  end if;

  select count(*) into v_count from public.coop_room_members where coop_room_members.room_id=v_room.id;
  if v_count >= v_room.capacity then raise exception '匹配到的房间刚刚满员，请重试'; end if;

  insert into public.coop_room_members(room_id,user_id,nickname,avatar)
  values(v_room.id,v_user,v_profile.nickname,v_profile.avatar)
  on conflict(room_id,user_id) do nothing;

  return query select v_room.id,v_room.room_code::text;
end;
$$;

revoke all on function public.coop_quick_match() from public;
grant execute on function public.coop_quick_match() to authenticated;
