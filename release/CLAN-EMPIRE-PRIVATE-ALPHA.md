# Private alpha release gate

Status: BLOCKED pending network isolation. Production HQ remains unchanged.

- Use test project only; no new paid services or public registration.
- Keep runtime roles NOLOGIN and do not deploy or enable alpha endpoints until isolation is verified.
- Existing network audit must pass for every proposed runtime role, including hunt and shop. Check effective PUBLIC grants, schema usage, functions, relations and column privileges.
- Do not revoke shared extension privileges blindly: HQ notifications and existing integrations must remain functional. If isolation cannot be verified in the shared test project, use a dedicated RPG database before enabling runtime access.
- After isolation, enable server-verified Telegram allowlist for owner and explicitly approved testers only. No client-side-only gate. Test rejected nonmembers, replay, session expiry and persistence.
- Keep production deployment subject to backup and verified restore. No new test backup required under the existing limited waiver.
- Public registration remains disabled until explicit release approval and successful device and security tests.
