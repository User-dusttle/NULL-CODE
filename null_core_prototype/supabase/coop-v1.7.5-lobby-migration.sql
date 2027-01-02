-- NULL//CORE V1.7.5 Cooperative preparation lobby.
-- Run after coop-v1.7.2-room-access-fix.sql.
-- All state changes are performed through authenticated SECURITY DEFINER RPCs.

ALTER TABLE public.coop_room_members
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.coop_room_members
  ALTER COLUMN last_seen_at SET DEFAULT now();

UPDATE public.coop_room_members
SET last_seen_at = COALESCE(last_seen_at, joined_at, now())
WHERE last_seen_at IS NULL;

ALTER TABLE public.coop_room_members
  ALTER COLUMN last_seen_at SET NOT NULL;

CREATE OR REPLACE FUNCTION public.coop_set_ready(p_room_id uuid, p_ready boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_status text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.status INTO v_status
  FROM public.coop_rooms AS r
  WHERE r.id = p_room_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF v_status <> 'waiting' THEN RAISE EXCEPTION '当前阶段不能修改准备状态'; END IF;

  UPDATE public.coop_room_members AS m
  SET is_ready = p_ready, last_seen_at = now()
  WHERE m.room_id = p_room_id AND m.user_id = v_user;
  IF NOT FOUND THEN RAISE EXCEPTION '你已不在该房间中'; END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.coop_start_room(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_room public.coop_rooms;
  v_count integer;
  v_ready integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.* INTO v_room
  FROM public.coop_rooms AS r
  WHERE r.id = p_room_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '房间不存在'; END IF;
  IF v_room.owner_id <> v_user THEN RAISE EXCEPTION '只有房主可以开始协同'; END IF;
  IF v_room.status <> 'waiting' THEN RAISE EXCEPTION '房间已经开始或不可用'; END IF;

  SELECT count(*), count(*) FILTER (WHERE m.is_ready)
  INTO v_count, v_ready
  FROM public.coop_room_members AS m
  WHERE m.room_id = p_room_id;

  IF v_count < 2 THEN RAISE EXCEPTION '至少需要2名玩家才能开始'; END IF;
  IF v_count > v_room.capacity THEN RAISE EXCEPTION '房间人数异常，请重新进入房间'; END IF;
  IF v_ready <> v_count THEN RAISE EXCEPTION '还有玩家尚未准备'; END IF;

  UPDATE public.coop_rooms AS r
  SET status = 'voting',
      phase_data = COALESCE(r.phase_data, '{}'::jsonb) ||
        jsonb_build_object('phase', 'boss_vote', 'phase_started_at', now()),
      updated_at = now()
  WHERE r.id = p_room_id;

  RETURN jsonb_build_object('room_id', p_room_id, 'status', 'voting', 'phase', 'boss_vote');
END;
$function$;

CREATE OR REPLACE FUNCTION public.coop_leave_room(p_room_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_owner uuid;
  v_next_owner uuid;
  v_remaining integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;
  SELECT r.owner_id INTO v_owner
  FROM public.coop_rooms AS r
  WHERE r.id = p_room_id
  FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;

  DELETE FROM public.coop_room_members AS m
  WHERE m.room_id = p_room_id AND m.user_id = v_user;

  SELECT count(*) INTO v_remaining
  FROM public.coop_room_members AS m
  WHERE m.room_id = p_room_id;

  IF v_remaining = 0 THEN
    DELETE FROM public.coop_rooms AS r WHERE r.id = p_room_id;
    RETURN;
  END IF;

  IF v_owner = v_user THEN
    SELECT m.user_id INTO v_next_owner
    FROM public.coop_room_members AS m
    WHERE m.room_id = p_room_id
    ORDER BY m.joined_at ASC, m.user_id ASC
    LIMIT 1;

    UPDATE public.coop_rooms AS r
    SET owner_id = v_next_owner, updated_at = now()
    WHERE r.id = p_room_id;
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.coop_room_heartbeat(p_room_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION '请先登录'; END IF;

  UPDATE public.coop_room_members AS m
  SET last_seen_at = now()
  WHERE m.room_id = p_room_id
    AND m.user_id = v_user
    AND m.last_seen_at < now() - interval '25 seconds';

  IF NOT EXISTS (
    SELECT 1 FROM public.coop_room_members AS m
    WHERE m.room_id = p_room_id AND m.user_id = v_user
  ) THEN
    RAISE EXCEPTION '你已不在该房间中';
  END IF;

  -- If the host has disappeared for 45 seconds, hand ownership to an active member.
  UPDATE public.coop_rooms AS r
  SET owner_id = (
        SELECT m.user_id
        FROM public.coop_room_members AS m
        WHERE m.room_id = p_room_id
          AND m.user_id <> r.owner_id
          AND m.last_seen_at > now() - interval '45 seconds'
        ORDER BY m.joined_at ASC, m.user_id ASC
        LIMIT 1
      ),
      updated_at = now()
  WHERE r.id = p_room_id
    AND EXISTS (
      SELECT 1 FROM public.coop_room_members AS host
      WHERE host.room_id = p_room_id
        AND host.user_id = r.owner_id
        AND host.last_seen_at < now() - interval '45 seconds'
    )
    AND EXISTS (
      SELECT 1 FROM public.coop_room_members AS active
      WHERE active.room_id = p_room_id
        AND active.user_id <> r.owner_id
        AND active.last_seen_at > now() - interval '45 seconds'
    );
END;
$function$;

REVOKE ALL ON FUNCTION public.coop_set_ready(uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_start_room(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_leave_room(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coop_room_heartbeat(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.coop_set_ready(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_start_room(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_leave_room(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coop_room_heartbeat(uuid) TO authenticated;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.coop_rooms;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END;
$$;
