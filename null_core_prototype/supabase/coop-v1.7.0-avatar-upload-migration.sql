-- NULL//CORE V1.7.0 avatar upload migration. Run after coop-v1.7.0.sql.
-- Stores a compressed data URL (max 24,000 characters) in the existing avatar field.
do $$
declare c record;
begin
  for c in select conname from pg_constraint
    where conrelid='public.coop_profiles'::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%avatar%'
  loop execute format('alter table public.coop_profiles drop constraint %I',c.conname); end loop;
end $$;
alter table public.coop_profiles add constraint coop_profiles_avatar_format_check
  check (avatar in ('◈','◇','✦','⬡','⌘','✧','⚔','☄') or
    (char_length(avatar)<=24000 and avatar ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$'));
alter table public.coop_room_members drop constraint if exists coop_room_members_avatar_check;
alter table public.coop_room_members add constraint coop_room_members_avatar_format_check
  check (avatar in ('◈','◇','✦','⬡','⌘','✧','⚔','☄') or
    (char_length(avatar)<=24000 and avatar ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$'));
create or replace function public.coop_set_profile(p_nickname text,p_avatar text)
returns public.coop_profiles language plpgsql security definer set search_path=public,auth as $$
declare v_nickname text := btrim(coalesce(p_nickname,'')); v_profile public.coop_profiles;
begin
  if auth.uid() is null then raise exception '请先建立账号身份'; end if;
  if char_length(v_nickname)<2 or char_length(v_nickname)>16 or v_nickname ~ '[[:cntrl:]<>]' then raise exception '昵称格式不合法'; end if;
  if p_avatar is null or char_length(p_avatar)>24000 or not (p_avatar in ('◈','◇','✦','⬡','⌘','✧','⚔','☄') or p_avatar ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$') then raise exception '头像格式无效或文件过大'; end if;
  insert into public.coop_profiles(user_id,nickname,avatar) values(auth.uid(),v_nickname,p_avatar)
  on conflict(user_id) do update set nickname=excluded.nickname,avatar=excluded.avatar,updated_at=now()
  returning * into v_profile;
  update public.coop_room_members set nickname=v_profile.nickname,avatar=v_profile.avatar where user_id=auth.uid();
  return v_profile;
end; $$;
revoke all on function public.coop_set_profile(text,text) from public;
grant execute on function public.coop_set_profile(text,text) to authenticated;
