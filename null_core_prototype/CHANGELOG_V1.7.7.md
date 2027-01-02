# NULL//CORE V1.7.7 — Character BAN & Dedicated Phase Screens

## Changes
- Reworked the BOSS target voting view into a standalone, full-viewport phase screen with an entrance transition. It no longer reuses the squad preparation panel.
- Added a standalone character BAN phase after the BOSS vote resolves.
- Each player selects one character from their own locally available owned-character roster. A submitted BAN is locked for the round; the same character may be banned by multiple players.
- BAN progress is synchronized through the room record. When every member submits, the room advances to `character_pick`; after the 60-second timeout it advances with the bans already submitted.
- Added a separate placeholder screen for the next character-pick phase.

## Supabase migration
Run `supabase/coop-v1.7.7-character-ban-migration.sql` after the V1.7.6 boss-vote migration. Keep all earlier cooperative migrations.

## Important limitation
The frontend restricts BAN choices to the current account's owned roster. The SQL RPC validates character IDs and room membership, but does not independently verify account ownership against `player_saves`; ownership is not exposed as a shared readable field in the current schema. A future server-side ownership check should be added before treating this as a competitive anti-cheat boundary.

## Not yet implemented
Character PICK, independent 180-second BOSS battles, spectator mode, damage ranking, and CR/CC settlement remain future stages.
