# Shadiwala MVP

- [ ] Phase 0: approve spending boundary, verify Firebase user count/deployed rules, confirm backups and account/data transition. Waiting on owner-provided Firebase evidence and budget answer; no Firebase connection is available.
- [x] Phase 0: basic and deep security scans completed. Deep scan returned no additional code-level findings; two Cloud warnings remain: leaked-password protection disabled and handle_new_user lacks pinned search_path. Source-audit access/persistence gaps remain valid.
- [ ] Phase 1: consistent accounts, protected seller onboarding, logout/recovery. Blocked by Phase 0 transition gate.
- [ ] Phase 2: shared owner-owned catalog/images, edit/delete and reviewed imports. Blocked by Phase 0.
- [ ] Phase 3: regional filters, correct WhatsApp/phone destinations, accurate inquiry behavior.
- [ ] Phase 4: mobile/accessibility/loading fixes, honest claims, meaningful tests and release checks.

## Confirmed Phase 0 evidence

Lovable Cloud is reachable. Live public schema contains only profiles (RLS enabled), with owner-scoped SELECT/INSERT/UPDATE policies; one Cloud auth account and one profile exist. No storage buckets exist. The live handle_new_user function is SECURITY DEFINER with no search_path setting. No migrations, auth settings or application code changed during these checks.

Current price quote for continuous pico compute is 55.741824 credits per 30 days, before storage/traffic and allowance coverage. This is a hypothetical continuous-running quote, not measured app usage or cash paid; remaining workspace coverage and affordable launch operation are unverified.