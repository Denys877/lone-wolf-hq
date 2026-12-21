# Character 0.1 review draft
- Private read function resolves a verified provider/subject to a single character and pinned rules version. It returns a public game ID, never internal account ID or provider subject. No state mutation on read.
- Server character service verifies credentials before registration/read; uses DB time and stored rules to calculate XP level and effective regenerated energy. No client-supplied XP, health, energy, account ID or time is accepted. Actual energy spending and persistence remain future work.
- Store adapter must use parameterized SQL to call private register/read functions; no browser grants. Live adapter, HTTP endpoints, rate limits, secure cross-device pairing, and hosted backup/restore remain deployment gates.
- Standalone preview: from repo root run python3 -m http.server 8080 --bind 127.0.0.1 then open http://127.0.0.1:8080/release/clan-empire-preview/. Explicit synthetic sample; no credentials, no network to Supabase, no existing HQ changes. RU/UK/EN. No browser/device test claimed; renderer tests use mock DOM. Do not publish as live game.
- CI: node --test server/clan-empire/*.test.mjs and disposable SQL workflow.
