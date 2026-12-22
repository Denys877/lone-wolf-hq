# Private alpha: managed network privilege blocker

Test project only: muuljcthjwwcmahyryry. Do not apply changes to production.
Observed 2026-12-23: net is owned by supabase_admin. postgres is not a member of that role and lacks USAGE WITH GRANT OPTION. PUBLIC has schema USAGE, function EXECUTE and network table privileges. Both clan_empire_runtime and clan_empire_hunt_runtime are NOLOGIN, NOSUPERUSER, NOBYPASSRLS, but inherit these grants.

Do not attempt role-specific REVOKE as a substitute for removing PUBLIC grants. Do not escalate privileges or activate runtime logins. Do not revoke shared grants blindly.

Resolution options: request a supported owner-level remediation from Supabase; or evaluate a separately isolated RPG database without shared network extension privileges. No paid resources without approval. Before owner-level remediation, inventory dependent roles and webhook/notification workflows, obtain a restorable backup, and preserve explicit required grants. Recheck after extension updates.

Acceptance: run clan-empire-private-alpha-network-gate.sql successfully against test, verify HQ notification workflows and RPG role isolation, then review remaining activation gates. Registration configuration remains null until all gates pass.

Read-only diagnostic: clan-empire-private-alpha-network-audit.sql. It does not execute network functions or modify ACLs.
