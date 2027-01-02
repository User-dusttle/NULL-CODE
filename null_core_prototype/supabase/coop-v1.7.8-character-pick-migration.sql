-- NULL//CORE V1.7.8 — independent reveal intermissions and synchronized character PICK.
-- Run after coop-v1.7.7-character-ban-migration.sql.

CREATE OR REPLACE FUNCTION public.coop_vote_boss(p_room_id uuid,p_boss_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp' AS $function$
DECLARE v_user uuid:=auth.uid(); v_room public.coop_rooms; v_votes jsonb; v_candidates jsonb;
  v_members integer; v_voted integer; v_winner text; v_result jsonb;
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
  SELECT count(*) INTO v_members FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_voted FROM jsonb_object_keys(v_votes);
  v_result:=COALESCE(v_room.phase_data,'{}'::jsonb)||jsonb_build_object('boss_votes',v_votes,'vote_count',v_voted,'member_count',v_members);
  IF v_voted>=v_members THEN
    SELECT c->>'id' INTO v_winner FROM jsonb_array_elements(v_candidates) WITH ORDINALITY a(c,ord)
    ORDER BY (SELECT count(*) FROM jsonb_each_text(v_votes) e WHERE e.value=c->>'id') DESC,a.ord LIMIT 1;
    v_result:=v_result||jsonb_build_object('phase','boss_reveal','boss_id',v_winner,'boss_selected_at',now(),'boss_reveal_deadline',now()+interval '8 seconds');
  END IF;
  UPDATE public.coop_rooms r SET status='voting',phase_data=v_result,updated_at=now() WHERE r.id=p_room_id;
  RETURN v_result;
END; $function$;

CREATE OR REPLACE FUNCTION public.coop_finalize_boss_vote(p_room_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp' AS $function$
DECLARE v_user uuid:=auth.uid(); v_room public.coop_rooms; v_votes jsonb; v_candidates jsonb;
  v_members integer; v_voted integer; v_winner text; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.phase_data->>'phase' IN ('boss_reveal','character_ban','character_ban_reveal','character_pick','character_picked') THEN RETURN v_room.phase_data; END IF;
  IF v_room.status<>'voting' OR v_room.phase_data->>'phase'<>'boss_vote' THEN RAISE EXCEPTION '当前不是 BOSS 投票阶段'; END IF;
  v_votes:=COALESCE(v_room.phase_data->'boss_votes','{}'::jsonb); v_candidates:=v_room.phase_data->'boss_candidates';
  SELECT count(*) INTO v_members FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_voted FROM jsonb_object_keys(v_votes);
  IF v_voted<v_members AND (v_room.phase_data->>'vote_deadline')::timestamptz>now() THEN RAISE EXCEPTION '投票尚未结束'; END IF;
  SELECT c->>'id' INTO v_winner FROM jsonb_array_elements(v_candidates) WITH ORDINALITY a(c,ord)
  ORDER BY (SELECT count(*) FROM jsonb_each_text(v_votes) e WHERE e.value=c->>'id') DESC,a.ord LIMIT 1;
  v_result:=COALESCE(v_room.phase_data,'{}'::jsonb)||jsonb_build_object('phase','boss_reveal','boss_id',v_winner,'vote_count',v_voted,'member_count',v_members,'boss_selected_at',now(),'boss_reveal_deadline',now()+interval '8 seconds');
  UPDATE public.coop_rooms r SET status='voting',phase_data=v_result,updated_at=now() WHERE r.id=p_room_id;
  RETURN v_result;
END; $function$;

CREATE OR REPLACE FUNCTION public.coop_advance_intermission(p_room_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp' AS $function$
DECLARE v_user uuid:=auth.uid(); v_room public.coop_rooms; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.phase_data->>'phase'='boss_reveal' THEN
    IF (v_room.phase_data->>'boss_reveal_deadline')::timestamptz>now() THEN RAISE EXCEPTION 'BOSS 展示尚未结束'; END IF;
    v_result:=v_room.phase_data||jsonb_build_object('phase','character_ban','ban_started_at',now(),'ban_deadline',now()+interval '60 seconds','character_bans','{}'::jsonb);
    UPDATE public.coop_rooms SET status='banning',phase_data=v_result,updated_at=now() WHERE id=p_room_id;
  ELSIF v_room.phase_data->>'phase'='character_ban_reveal' THEN
    IF (v_room.phase_data->>'ban_reveal_deadline')::timestamptz>now() THEN RAISE EXCEPTION 'BAN 结果展示尚未结束'; END IF;
    v_result:=v_room.phase_data||jsonb_build_object('phase','character_pick','pick_started_at',now(),'pick_deadline',now()+interval '60 seconds','character_picks','{}'::jsonb);
    UPDATE public.coop_rooms SET status='picking',phase_data=v_result,updated_at=now() WHERE id=p_room_id;
  ELSE
    RETURN v_room.phase_data;
  END IF;
  RETURN v_result;
END; $function$;

CREATE OR REPLACE FUNCTION public.coop_submit_character_ban(p_room_id uuid,p_character_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp' AS $function$
DECLARE v_user uuid:=auth.uid(); v_room public.coop_rooms; v_bans jsonb; v_members integer; v_count integer; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.status<>'banning' OR v_room.phase_data->>'phase'<>'character_ban' THEN RAISE EXCEPTION '当前不是角色 BAN 阶段'; END IF;
  IF (v_room.phase_data->>'ban_deadline')::timestamptz<now() THEN RAISE EXCEPTION 'BAN 时间已结束'; END IF;
  IF v_room.phase_data->'character_bans' ? v_user::text THEN RAISE EXCEPTION '你已经提交过 BAN，无法修改'; END IF;
  IF p_character_id NOT IN ('prism','bulwark','singularity','mechanist','aleph','paradox','illusion','phantom','fractal','samurai','comet','judge','traveller','nian','celebrant') THEN RAISE EXCEPTION '无效的同步体'; END IF;
  v_bans:=COALESCE(v_room.phase_data->'character_bans','{}'::jsonb)||jsonb_build_object(v_user::text,p_character_id);
  SELECT count(*) INTO v_members FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_count FROM jsonb_object_keys(v_bans);
  v_result:=COALESCE(v_room.phase_data,'{}'::jsonb)||jsonb_build_object('character_bans',v_bans,'ban_count',v_count,'member_count',v_members);
  IF v_count>=v_members THEN
    v_result:=v_result||jsonb_build_object('phase','character_ban_reveal','ban_completed_at',now(),'ban_reveal_deadline',now()+interval '8 seconds');
  END IF;
  UPDATE public.coop_rooms SET status='banning',phase_data=v_result,updated_at=now() WHERE id=p_room_id;
  RETURN v_result;
END; $function$;

CREATE OR REPLACE FUNCTION public.coop_finalize_character_bans(p_room_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp' AS $function$
DECLARE v_user uuid:=auth.uid(); v_room public.coop_rooms; v_bans jsonb; v_members integer; v_count integer; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.phase_data->>'phase' IN ('character_ban_reveal','character_pick','character_picked') THEN RETURN v_room.phase_data; END IF;
  IF v_room.status<>'banning' OR v_room.phase_data->>'phase'<>'character_ban' THEN RAISE EXCEPTION '当前不是角色 BAN 阶段'; END IF;
  IF (v_room.phase_data->>'ban_deadline')::timestamptz>now() THEN RAISE EXCEPTION 'BAN 尚未结束'; END IF;
  v_bans:=COALESCE(v_room.phase_data->'character_bans','{}'::jsonb);
  SELECT count(*) INTO v_members FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_count FROM jsonb_object_keys(v_bans);
  v_result:=COALESCE(v_room.phase_data,'{}'::jsonb)||jsonb_build_object('phase','character_ban_reveal','character_bans',v_bans,'ban_count',v_count,'member_count',v_members,'ban_completed_at',now(),'ban_reveal_deadline',now()+interval '8 seconds');
  UPDATE public.coop_rooms SET status='banning',phase_data=v_result,updated_at=now() WHERE id=p_room_id;
  RETURN v_result;
END; $function$;

CREATE OR REPLACE FUNCTION public.coop_submit_character_pick(p_room_id uuid,p_character_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp' AS $function$
DECLARE v_user uuid:=auth.uid(); v_room public.coop_rooms; v_picks jsonb; v_bans jsonb; v_members integer; v_count integer; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.status<>'picking' OR v_room.phase_data->>'phase'<>'character_pick' THEN RAISE EXCEPTION '当前不是角色 PICK 阶段'; END IF;
  IF (v_room.phase_data->>'pick_deadline')::timestamptz<now() THEN RAISE EXCEPTION 'PICK 时间已结束'; END IF;
  v_picks:=COALESCE(v_room.phase_data->'character_picks','{}'::jsonb);
  IF v_picks ? v_user::text THEN RAISE EXCEPTION '你已经提交过 PICK，无法修改'; END IF;
  IF p_character_id NOT IN ('prism','bulwark','singularity','mechanist','aleph','paradox','illusion','phantom','fractal','samurai','comet','judge','traveller','nian','celebrant') THEN RAISE EXCEPTION '无效的同步体'; END IF;
  v_bans:=COALESCE(v_room.phase_data->'character_bans','{}'::jsonb);
  IF EXISTS(SELECT 1 FROM jsonb_each_text(v_bans) b WHERE b.value=p_character_id) THEN RAISE EXCEPTION '该同步体已被本局 BAN'; END IF;
  v_picks:=v_picks||jsonb_build_object(v_user::text,p_character_id);
  SELECT count(*) INTO v_members FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_count FROM jsonb_object_keys(v_picks);
  v_result:=v_room.phase_data||jsonb_build_object('character_picks',v_picks,'pick_count',v_count,'member_count',v_members);
  IF v_count>=v_members THEN v_result:=v_result||jsonb_build_object('phase','character_picked','pick_completed_at',now()); END IF;
  UPDATE public.coop_rooms SET status='picking',phase_data=v_result,updated_at=now() WHERE id=p_room_id;
  RETURN v_result;
END; $function$;

CREATE OR REPLACE FUNCTION public.coop_finalize_character_picks(p_room_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp' AS $function$
DECLARE v_user uuid:=auth.uid(); v_room public.coop_rooms; v_picks jsonb; v_members integer; v_count integer; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room FROM public.coop_rooms r WHERE r.id=p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.coop_room_members m WHERE m.room_id=p_room_id AND m.user_id=v_user) THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
  IF v_room.phase_data->>'phase'='character_picked' THEN RETURN v_room.phase_data; END IF;
  IF v_room.status<>'picking' OR v_room.phase_data->>'phase'<>'character_pick' THEN RAISE EXCEPTION '当前不是角色 PICK 阶段'; END IF;
  IF (v_room.phase_data->>'pick_deadline')::timestamptz>now() THEN RAISE EXCEPTION 'PICK 尚未结束'; END IF;
  v_picks:=COALESCE(v_room.phase_data->'character_picks','{}'::jsonb);
  SELECT count(*) INTO v_members FROM public.coop_room_members m WHERE m.room_id=p_room_id;
  SELECT count(*) INTO v_count FROM jsonb_object_keys(v_picks);
  v_result:=v_room.phase_data||jsonb_build_object('phase','character_picked','character_picks',v_picks,'pick_count',v_count,'member_count',v_members,'pick_completed_at',now());
  UPDATE public.coop_rooms SET status='picking',phase_data=v_result,updated_at=now() WHERE id=p_room_id;
  RETURN v_result;
END; $function$;

REVOKE ALL ON FUNCTION public.coop_vote_boss(uuid,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_finalize_boss_vote(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_advance_intermission(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_submit_character_ban(uuid,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_finalize_character_bans(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_submit_character_pick(uuid,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_finalize_character_picks(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.coop_vote_boss(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_finalize_boss_vote(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_advance_intermission(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_submit_character_ban(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_finalize_character_bans(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_submit_character_pick(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_finalize_character_picks(uuid) TO authenticated;
