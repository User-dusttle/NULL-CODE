# NULL//CORE V1.7.9.1 — Co-op hotfix

- Fixed `setGameMode()` referencing `coopBossIndex` outside the scope where it was declared, which could crash when entering a co-op boss battle.
- Normalized submitted co-op battle duration to a bounded integer (`ceil`, 0–180) before calling the integer-typed Postgres RPC parameter.
- Added explicit `SELECT` grants for authenticated users on `coop_battle_scores` and `coop_player_stats`; RLS policies alone do not grant PostgREST table privileges.
- Improved co-op boss-vote error display to include PostgREST details, hint, and code so any remaining SQL-side rejection is diagnosable.

Apply the updated `supabase/coop-v1.7.9-battle-leaderboard-migration.sql` in Supabase SQL Editor after the prior co-op migrations, then deploy the updated project files.
