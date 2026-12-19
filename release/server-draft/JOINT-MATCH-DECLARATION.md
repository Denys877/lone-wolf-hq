# Joint-match declaration follow-up

Production economy is live: published HTML verified treasury, cosmetics and review flags enabled (HTTP 200). Do not modify the live upload endpoints until staging integration passes.

Current draft: both forms send optional boolean joint_match. Default unchecked, RU/UK/EN labels, form reset clears selection. Compact report means at least one joint match, not five automatic rewards. One unique and one joint reward maximum per member/evidence; existing command approval stays mandatory. Legacy reports without declaration are unknown, not false.

Staging SQL rehearsal added nullable joint_match_declared to both report tables, verified old rows remain NULL and anon/authenticated cannot update, then rolled back.

Remaining implementation:
- Single upload: validate optional boolean in match-validation.ts; carry through prepareUpload/storeUpload; use a backward-compatible trusted finalization RPC with atomic persistence of declaration. Preserve operation journal, duplicate/retry behavior, storage recovery, notification dispatch and existing function permissions. Never grant broad Members or mlbb_battles UPDATE.
- Compact upload: validate optional boolean before storage; include it in existing trusted INSERT. Preserve existing status and PTS.
- Command queue: expose declaration only to authorized reviewers, distinguish yes/no/unknown; do not make a declaration itself award currency. Keep manual decisions and evidence-scoped deduplication.
- Test old and new clients, true/false/omitted/invalid types, replay, cross-format duplicate, unauthorized access, upload failure and notification behavior on test project. Then publish together. No production changes from this branch yet.

## Staging implementation — 2026-12-19
- Migration joint_match_declaration_staging installed only on test project. New RPC wraps original finalize in same transaction, preserves old signature, verifies operation owner and rejects a conflicting replay. No new broad UPDATE grants.
- Rolled-back SQL test: four single finalizations (true, false, omitted, legacy RPC), three compact declarations, seven authorized queue entries, conflicting replay rejected, ordinary member queue denied, zero automatic fangs, PTS 1234 unchanged. Storage metadata was simulated; actual image bytes were not uploaded. Verified zero synthetic members/storage rows/ledger after rollback, rewards disabled.
- Three separate test endpoints deployed: mlbb-upload-release9-joint-test, mlbb-compact-upload-joint-test, fang-review-joint-test. Existing endpoints untouched. All three reject unsigned POST (401).
- Exact staged upload bundles recorded in release/joint-match-server/*.json; command queue handler passes optional boolean/null and UI distinguishes yes/no/unknown in three languages. Old clients remain compatible. Cache versions bumped on feature branch only.
- An intermediate Git tree creation lacked the base tree; detected immediately by diff, restored the feature branch with an expected-head lease, then committed bundles normally. Final comparison against main: 13 added/modified files, zero removed, zero unrelated changes.
- Remaining gate: CI 50526839226, authenticated image upload and actual command display on staging, notification check (do not send synthetic notifications to real members). No production upload changes or activation of declaration yet. Test schema has older experimental joint_matches columns absent in production; new nullable declaration is independent of them.
