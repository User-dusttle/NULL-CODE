# NULL//CORE V1.7.1 — Zero Field Co-op UI & Room Creation

## UI
- Refined the account identity editor with a dedicated upload action, crop preview frame, zoom readout, responsive layout, and a stronger save button.
- Avatar crop preview can be dragged to reposition the image and zoomed before JPEG compression.
- Added a short entrance animation and restrained orbital visual treatment to the Zero Field Co-op page; respects reduced-motion preferences.
- Removed the long co-op pitch from the activity directory and moved protocol explanations into the `?` rules dialog.
- Co-op home now shows only the current rank. Rank thresholds are listed in the detailed rules dialog.

## Room creation
- Added a 2/3/4-player capacity selector.
- Added create-in-progress feedback and validation of the server response.
- Room view now shows waiting status, occupancy, room code, member identities, copy feedback, manual refresh, and realtime member updates.
- Realtime channel is replaced when refreshing the room view to avoid accumulating subscriptions.

## Important scope note
This release completes the room creation/join waiting-room flow, not the full co-op match. Ready checks, host start, vote, BAN/PICK, individual boss battles, match settlement, ranking awards, and CC rewards are not implemented yet.

## Deployment
1. Ensure `supabase/coop-v1.7.0.sql` has been run.
2. Ensure `supabase/coop-v1.7.0-avatar-upload-migration.sql` has been run after the base SQL.
3. Deploy the static site files.
