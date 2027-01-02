-- NULL//CORE V1.7.6 — Cooperative boss vote.
-- Run after coop-v1.7.5-lobby-migration.sql.
-- Candidate generation, votes and winner selection are server-authoritative.

CREATE OR REPLACE FUNCTION public.coop_start_room(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_room public.coop_rooms;
  v_count integer;
  v_ready integer;
  v_candidates jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms AS r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF v_room.owner_id<>v_user THEN RAISE EXCEPTION '只有房主可以开始协同'; END IF;
  IF v_room.status<>'waiting' THEN RAISE EXCEPTION '房间已经开始或不可用'; END IF;
  SELECT count(*),count(*) FILTER(WHERE m.is_ready) INTO v_count,v_ready
  FROM public.coop_room_members AS m WHERE m.room_id=p_room_id;
  IF v_count<2 THEN RAISE EXCEPTION '至少需要2名玩家才能开始'; END IF;
  IF v_count>v_room.capacity THEN RAISE EXCEPTION '房间人数异常，请重新进入房间'; END IF;
  IF v_ready<>v_count THEN RAISE EXCEPTION '还有玩家尚未准备'; END IF;

  SELECT jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'subtitle',x.subtitle,'description',x.description) ORDER BY x.sort_key)
  INTO v_candidates
  FROM (
    SELECT c.*, md5(p_room_id::text||c.id) AS sort_key
    FROM (VALUES
      ('zero','ZERO','零域核心','经典高压型 BOSS，作为基础协同挑战。'),
      ('refraction-prism','折射·棱镜','弹幕折返','利用环形弹幕与反射机制压制玩家。'),
      ('refraction-meteor','折射·流星','空域追击','通过追踪弹幕与空袭持续施压。'),
      ('refraction-phantom','折射·幻灵','瞬移斩击','以瞬移、隐匿和范围斩击扰乱战场。'),
      ('refraction-mechanist','折射·机械师','无人机协同','依靠无人机、护盾与空袭构建攻防体系。'),
      ('refraction-judge','折射·裁决者','罪孽审判','通过罪孽层数与审判机制改变战局。'),
      ('nian','年兽','岁末灾厄','使用多阶段攻击与烟花机制进行压制。')
    ) AS c(id,name,subtitle,description)
    ORDER BY md5(p_room_id::text||c.id)
    LIMIT 3
  ) AS x;

  UPDATE public.coop_rooms AS r
  SET status='voting',
      phase_data=COALESCE(r.phase_data,'{}'::jsonb)||jsonb_build_object(
        'phase','boss_vote','phase_started_at',now(),'vote_deadline',now()+interval '30 seconds',
        'boss_candidates',v_candidates,'boss_votes','{}'::jsonb,'boss_id',NULL
      ),
      updated_at=now()
  WHERE r.id=p_room_id;
  RETURN jsonb_build_object('room_id',p_room_id,'status','voting','phase','boss_vote','candidates',v_candidates);
END;
$function$;

CREATE OR REPLACE FUNCTION public.coop_vote_boss(p_room_id uuid,p_boss_id text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp'
AS $function$
DECLARE
  v_user uuid:=auth.uid();
  v_room public.coop_rooms;
  v_votes jsonb;
  v_candidates jsonb;
  v_member_count integer;
  v_vote_count integer;
  v_winner text;
  v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.status<>'voting' OR v_room.phase_data->>'phase'<>'boss_vote' THEN RAISE EXCEPTION '当前不是 BOSS 投票阶段'; END IF;
  IF (v_room.phase_data->>'vote_deadline')::timestamptz<now() THEN RAISE EXCEPTION '投票时间已结束'; END IF;
  v_candidates:=v_room.phase_data->'boss_candidates';
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_candidates) c WHERE c->>'id'=p_boss_id) THEN RAISE EXCEPTION '无效的 BOSS 选项'; END IF;
  v_votes:=COALESCE(v_room.phase_data->'boss_votes','{}'::jsonb)||jsonb_build_object(v_user::text,p_boss_id);
  SELECT count(*) INTO v_member_count FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_vote_count FROM jsonb_object_keys(v_votes);
  v_result:=COALESCE(v_room.phase_data,'{}'::jsonb)||jsonb_build_object('boss_votes',v_votes,'vote_count',v_vote_count,'member_count',v_member_count);
  IF v_vote_count>=v_member_count THEN
    SELECT c->>'id' INTO v_winner
    FROM jsonb_array_elements(v_candidates) WITH ORDINALITY AS a(c,ord)
    ORDER BY (SELECT count(*) FROM jsonb_each_text(v_votes) e WHERE e.value=c->>'id') DESC, a.ord ASC
    LIMIT 1;
    v_result:=v_result||jsonb_build_object('phase','boss_selected','boss_id',v_winner,'boss_selected_at',now());
  END IF;
  UPDATE public.coop_rooms r SET phase_data=v_result,updated_at=now() WHERE r.id=p_room_id;
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.coop_finalize_boss_vote(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp'
AS $function$
DECLARE
  v_user uuid:=auth.uid(); v_room public.coop_rooms; v_votes jsonb; v_candidates jsonb;
  v_member_count integer; v_vote_count integer; v_winner text; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.phase_data->>'phase'='boss_selected' THEN RETURN v_room.phase_data; END IF;
  IF v_room.status<>'voting' OR v_room.phase_data->>'phase'<>'boss_vote' THEN RAISE EXCEPTION '当前不是 BOSS 投票阶段'; END IF;
  v_votes:=COALESCE(v_room.phase_data->'boss_votes','{}'::jsonb);
  v_candidates:=v_room.phase_data->'boss_candidates';
  SELECT count(*) INTO v_member_count FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_vote_count FROM jsonb_object_keys(v_votes);
  IF v_vote_count<v_member_count AND (v_room.phase_data->>'vote_deadline')::timestamptz>now() THEN RAISE EXCEPTION '投票尚未结束'; END IF;
  SELECT c->>'id' INTO v_winner
  FROM jsonb_array_elements(v_candidates) WITH ORDINALITY AS a(c,ord)
  ORDER BY (SELECT count(*) FROM jsonb_each_text(v_votes) e WHERE e.value=c->>'id') DESC, a.ord ASC
  LIMIT 1;
  v_result:=COALESCE(v_room.phase_data,'{}'::jsonb)||jsonb_build_object('phase','boss_selected','boss_id',v_winner,'vote_count',v_vote_count,'member_count',v_member_count,'boss_selected_at',now());
  UPDATE public.coop_rooms r SET phase_data=v_result,updated_at=now() WHERE r.id=p_room_id;
  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.coop_start_room(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_vote_boss(uuid,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_finalize_boss_vote(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.coop_start_room(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_vote_boss(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_finalize_boss_vote(uuid) TO authenticated;
