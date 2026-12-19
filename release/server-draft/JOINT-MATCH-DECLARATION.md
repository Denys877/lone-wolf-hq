# Joint-match declaration follow-up

Production economy is live: published HTML verified treasury, cosmetics and review flags enabled (HTTP 200). Do not modify the live upload endpoints until staging integration passes.

Current draft: both forms send optional boolean joint_match. Default unchecked, RU/UK/EN labels, form reset clears selection. Compact report means at least one joint match, not five automatic rewards. One unique and one joint reward maximum per member/evidence; existing command approval stays mandatory. Legacy reports without declaration are unknown, not false.

Staging SQL rehearsal added nullable joint_match_declared to both report tables, verified old rows remain NULL and anon/authenticated cannot update, then rolled back.

Remaining implementation:
- Single upload: validate optional boolean in match-validation.ts; carry through prepareUpload/storeUpload; use a backward-compatible trusted finalization RPC with atomic persistence of declaration. Preserve operation journal, duplicate/retry behavior, storage recovery, notification dispatch and existing function permissions. Never grant broad Members or mlbb_battles UPDATE.
- Compact upload: validate optional boolean before storage; include it in existing trusted INSERT. Preserve existing status and PTS.
- Command queue: expose declaration only to authorized reviewers, distinguish yes/no/unknown; do not make a declaration itself award currency. Keep manual decisions and evidence-scoped deduplication.
- Test old and new clients, true/false/omitted/invalid types, replay, cross-format duplicate, unauthorized access, upload failure and notification behavior on test project. Then publish together. No production changes from this branch yet.
