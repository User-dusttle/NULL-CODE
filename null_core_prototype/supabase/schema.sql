-- NULL//CORE cloud archive schema
-- Run once in Supabase SQL Editor. The browser must use only the Publishable/anon key.

create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save_data jsonb not null default '{"schema":1,"data":{}}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.player_saves enable row level security;

-- Each authenticated identity (including Supabase anonymous users) can access only its own row.
drop policy if exists "Players can read own save" on public.player_saves;
create policy "Players can read own save"
  on public.player_saves for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Players can insert own save" on public.player_saves;
create policy "Players can insert own save"
  on public.player_saves for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update own save" on public.player_saves;
create policy "Players can update own save"
  on public.player_saves for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Optional: enable Realtime for player_saves in Database -> Publications -> supabase_realtime.
-- Realtime is used only to notify another active device that a save changed.
