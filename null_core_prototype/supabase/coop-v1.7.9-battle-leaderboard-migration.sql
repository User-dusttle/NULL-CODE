-- NULL//CORE V1.7.9 — cooperative solo-instance boss battle, settlement and leaderboard.
-- Run after coop-v1.7.8-character-pick-migration.sql.
-- Client damage is monotonic and capped at 125% of the selected boss base HP; this is
-- a practical integrity guard, not a fully authoritative server-side combat simulation.

create table if not exists public.coop_battle_scores (
  room_id uuid not null references public.coop_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  boss_id text not null,
  character_id text not null,
  damage integer not null default 0 check (damage >= 0),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  victory boolean not null default false,
  duration_seconds integer not null default 0,
  final_rank integer,
  cr_awarded integer not null default 0,
  cc_awarded integer not null default 0,
  settled_at timestamptz,
  primary key(room_id,user_id)
);
create index if not exists coop_battle_scores_user_rank_idx on public.coop_battle_scores(user_id, settled_at desc);
do $$ begin if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='coop_battle_scores') then alter publication supabase_realtime add table public.coop_battle_scores; end if; end $$;
alter table public.coop_battle_scores enable row level security;
drop policy if exists "coop battle scores readable by authenticated" on public.coop_battle_scores;
create policy "coop battle scores readable by authenticated" on public.coop_battle_scores for select to authenticated using (true);
-- RLS policies do not grant SQL table privileges by themselves. PostgREST also
-- requires an explicit SELECT grant for authenticated clients.
grant select on public.coop_battle_scores to authenticated;

create table if not exists public.coop_player_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cr integer not null default 0 check (cr >= 0),
  cc integer not null default 0 check (cc >= 0),
  wins integer not null default 0,
  matches integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.coop_player_stats enable row level security;
drop policy if exists "coop player stats readable by authenticated" on public.coop_player_stats;
create policy "coop player stats readable by authenticated" on public.coop_player_stats for select to authenticated using (true);
grant select on public.coop_player_stats to authenticated;

create or replace function public.coop_start_battle(p_room_id uuid,p_boss_id text,p_character_id text)
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare v_user uuid:=auth.uid(); v_room public.coop_rooms; v_char text; v_row public.coop_battle_scores;
begin
 if v_user is null then raise exception '请先登录'; end if;
 select * into v_room from public.coop_rooms where id=p_room_id for update;
 if not found or not exists(select 1 from public.coop_room_members where room_id=p_room_id and user_id=v_user) then raise exception '房间不存在或无权访问'; end if;
 if v_room.phase_data->>'phase'<>'character_picked' then raise exception '当前房间尚未完成 PICK'; end if;
 v_char:=v_room.phase_data->'character_picks'->>v_user::text;
 if p_boss_id<>v_room.phase_data->>'boss_id' or p_character_id<>v_char or v_char is null then raise exception '战斗目标或角色与本局 PICK 不一致'; end if;
 insert into public.coop_battle_scores(room_id,user_id,boss_id,character_id,damage,started_at)
 values(p_room_id,v_user,p_boss_id,p_character_id,0,now()) on conflict(room_id,user_id) do nothing returning * into v_row;
 if v_row.room_id is null then select * into v_row from public.coop_battle_scores where room_id=p_room_id and user_id=v_user; if v_row.completed_at is not null then raise exception '本局挑战已结束'; end if; end if;
 return jsonb_build_object('started_at',v_row.started_at,'damage',v_row.damage);
end; $$;

create or replace function public.coop_report_battle_damage(p_room_id uuid,p_damage integer)
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare v_user uuid:=auth.uid(); v_room public.coop_rooms; v_boss text; v_char text; v_cap integer; v_damage integer; v_row public.coop_battle_scores;
begin
 if v_user is null then raise exception '请先登录'; end if;
 select * into v_room from public.coop_rooms where id=p_room_id for update;
 if not found or not exists(select 1 from public.coop_room_members where room_id=p_room_id and user_id=v_user) then raise exception '房间不存在或无权访问'; end if;
 if v_room.phase_data->>'phase'<>'character_picked' then raise exception '当前房间尚未完成 PICK'; end if;
 v_boss:=v_room.phase_data->>'boss_id'; v_char:=v_room.phase_data->'character_picks'->>v_user::text;
 if v_char is null then raise exception '你没有有效的 PICK 角色'; end if;
 v_cap:=case v_boss when 'refraction-prism' then 11875 when 'refraction-meteor' then 7500 when 'refraction-phantom' then 5625 when 'refraction-mechanist' then 8750 when 'refraction-judge' then 12500 when 'nian' then 15000 when 'zero' then 12500 else 6250 end;
 v_damage:=greatest(0,least(coalesce(p_damage,0),v_cap));
 insert into public.coop_battle_scores(room_id,user_id,boss_id,character_id,damage,started_at)
 values(p_room_id,v_user,v_boss,v_char,v_damage,now())
 on conflict(room_id,user_id) do update set damage=greatest(coop_battle_scores.damage,excluded.damage)
 returning * into v_row;
 if v_row.completed_at is not null then raise exception '本局挑战已经提交结算'; end if;
 if now()-v_row.started_at>interval '180 seconds' then raise exception '本局挑战时间已结束'; end if;
 return jsonb_build_object('damage',v_row.damage,'started_at',v_row.started_at,'cap',v_cap);
end; $$;

create or replace function public.coop_submit_battle_result(p_room_id uuid,p_boss_id text,p_character_id text,p_damage integer,p_victory boolean,p_duration integer)
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare v_user uuid:=auth.uid(); v_room public.coop_rooms; v_boss text; v_char text; v_cap integer; v_damage integer; v_count integer; v_members integer; v_started timestamptz; v_duration integer; v_result jsonb; v_boss_hp integer; v_victory boolean;
begin
 if v_user is null then raise exception '请先登录'; end if;
 select * into v_room from public.coop_rooms where id=p_room_id for update;
 if not found or not exists(select 1 from public.coop_room_members where room_id=p_room_id and user_id=v_user) then raise exception '房间不存在或无权访问'; end if;
 if v_room.phase_data->>'phase'<>'character_picked' then raise exception '当前房间尚未完成 PICK'; end if;
 v_boss:=v_room.phase_data->>'boss_id'; v_char:=v_room.phase_data->'character_picks'->>v_user::text;
 if p_boss_id<>v_boss or p_character_id<>v_char or v_char is null then raise exception '战斗目标或角色与本局 PICK 不一致'; end if;
 v_boss_hp:=case v_boss when 'refraction-prism' then 9500 when 'refraction-meteor' then 6000 when 'refraction-phantom' then 4500 when 'refraction-mechanist' then 7000 when 'refraction-judge' then 10000 when 'nian' then 12000 when 'zero' then 10000 else 5000 end;
 v_cap:=ceil(v_boss_hp*1.25);
 v_damage:=greatest(0,least(coalesce(p_damage,0),v_cap));
 select started_at into v_started from public.coop_battle_scores where room_id=p_room_id and user_id=v_user;
 if exists(select 1 from public.coop_battle_scores where room_id=p_room_id and user_id=v_user and completed_at is not null) then return jsonb_build_object('submitted',true,'already_submitted',true); end if;
 if v_started is null then v_started:=now(); end if;
 v_duration:=greatest(0,least(180,ceil(extract(epoch from (now()-v_started)))::integer));
 v_victory:=coalesce(p_victory,false) and v_damage>=v_boss_hp and now()-v_started<=interval '180 seconds';
 insert into public.coop_battle_scores(room_id,user_id,boss_id,character_id,damage,started_at,completed_at,victory,duration_seconds)
 values(p_room_id,v_user,v_boss,v_char,v_damage,v_started,now(),v_victory,v_duration)
 on conflict(room_id,user_id) do update set damage=greatest(coop_battle_scores.damage,excluded.damage),completed_at=coalesce(coop_battle_scores.completed_at,now()),victory=coop_battle_scores.victory or excluded.victory,duration_seconds=case when coop_battle_scores.completed_at is null then excluded.duration_seconds else coop_battle_scores.duration_seconds end;
 select count(*) into v_members from public.coop_room_members where room_id=p_room_id;
 select count(*) into v_count from public.coop_battle_scores where room_id=p_room_id and completed_at is not null;
 if v_count>=v_members then
   with ordered as (
     select user_id,row_number() over(order by victory desc, case when victory then duration_seconds end asc, case when not victory then damage end desc, user_id) as rn
     from public.coop_battle_scores where room_id=p_room_id and completed_at is not null
   ), rewards as (
     select user_id,rn,case rn when 1 then 100 when 2 then 70 when 3 then 45 else 25 end as cr,case rn when 1 then 100 when 2 then 75 when 3 then 50 else 30 end as cc
     from ordered
   ), newly_settled as (
     update public.coop_battle_scores s set final_rank=r.rn,cr_awarded=r.cr,cc_awarded=r.cc,settled_at=now()
     from rewards r where s.room_id=p_room_id and s.user_id=r.user_id and s.settled_at is null
     returning s.user_id,s.cr_awarded,s.cc_awarded,s.victory
   )
   insert into public.coop_player_stats(user_id,cr,cc,wins,matches,updated_at)
   select n.user_id,n.cr_awarded,n.cc_awarded,case when n.victory then 1 else 0 end,1,now() from newly_settled n
   on conflict(user_id) do update set cr=coop_player_stats.cr+excluded.cr,cc=coop_player_stats.cc+excluded.cc,wins=coop_player_stats.wins+excluded.wins,matches=coop_player_stats.matches+1,updated_at=now();
   update public.coop_rooms set status='completed',phase_data=phase_data||jsonb_build_object('phase','battle_completed','battle_completed_at',now()),updated_at=now() where id=p_room_id;
 end if;
 select jsonb_build_object('submitted',true,'completed_count',v_count,'member_count',v_members,'settled',v_count>=v_members) into v_result;
 return v_result;
end; $$;

create or replace function public.coop_get_leaderboard(p_limit integer default 50)
returns table(user_id uuid,nickname text,cr integer,cc integer,wins integer,matches integer,rank_name text)
language sql security definer set search_path=public,auth,pg_temp as $$
 select s.user_id,coalesce(p.nickname,'同步者'),s.cr,s.cc,s.wins,s.matches,
 case when s.cr>=3500 then '虚空冠冕' when s.cr>=2400 then '零域传奇' when s.cr>=1600 then '零域统领' when s.cr>=1000 then '零域专家' when s.cr>=600 then '零域先锋' when s.cr>=300 then '协同精锐' when s.cr>=100 then '协同新兵' else '零域见习' end
 from public.coop_player_stats s left join public.coop_profiles p on p.user_id=s.user_id
 order by s.cr desc,s.wins desc,s.matches desc limit greatest(1,least(coalesce(p_limit,50),100));
$$;

revoke all on function public.coop_start_battle(uuid,text,text) from public;
revoke all on function public.coop_report_battle_damage(uuid,integer) from public;
revoke all on function public.coop_submit_battle_result(uuid,text,text,integer,boolean,integer) from public;
revoke all on function public.coop_get_leaderboard(integer) from public;
grant execute on function public.coop_start_battle(uuid,text,text) to authenticated;
grant execute on function public.coop_report_battle_damage(uuid,integer) to authenticated;
grant execute on function public.coop_submit_battle_result(uuid,text,text,integer,boolean,integer) to authenticated;
grant execute on function public.coop_get_leaderboard(integer) to authenticated;
