-- NULL//CORE V1.7.9.2 hotfix
-- Fixes coop_submit_battle_result setting coop_rooms.status='completed'.
-- The original V1.7.0 constraint allowed finished but not completed.
-- Safe to re-run; preserves all existing room status values and data.

ALTER TABLE public.coop_rooms
  DROP CONSTRAINT IF EXISTS coop_rooms_status_check;

ALTER TABLE public.coop_rooms
  ADD CONSTRAINT coop_rooms_status_check
  CHECK (status IN ('waiting','voting','banning','picking','battle','finished','completed','cancelled'));

COMMENT ON CONSTRAINT coop_rooms_status_check ON public.coop_rooms IS
  'Room lifecycle states; completed is used after cooperative battle settlement.';
