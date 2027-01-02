# Shadiwala MVP

- [x] Backend verification and Stage 1 plan approved on December 28, 2026. Firebase Auth/Firestore are the conditional single-backend choice; additional recurring spend must remain ₹0.
- [ ] Stage 1 prerequisite gate: confirm Firebase Spark/no linked billing, retained owner UID, complete deployed rules, auth provider/authorized domains and quotas. Waiting for owner-console evidence; no Firebase connection or CLI credential is configured. Owner reports one Firebase account, no real marketplace data and expired test rules.
- [x] Phase 0: basic and deep security scans completed. Deep scan returned no additional code-level findings; two Cloud warnings remain: leaked-password protection disabled and handle_new_user lacks pinned search_path. Source-audit access/persistence gaps remain valid.
- [ ] Stage 1: Firebase/auth/security foundation, resumable onboarding, session/access guards and local rule tests. Approved but blocked by prerequisite verification. No live rule deployment without separate approval.
- [ ] Phase 6: role-aware Firebase signup/login, password recovery, protected dashboard routing and account-aware navigation; preserve the current UI theme and Firestore document shape, and do not deploy rules.
- [ ] Stage 2: seller persistence and bounded images. Requires separate approval; do not modify product storage yet.
- [ ] Stage 3: admin review, approved public catalog and correct WhatsApp/phone contact. Requires separate approval.
- [ ] Stage 4: regional discovery, mobile/accessibility, honest claims and release/cost gate. Requires separate approval. Cloud pause/removal is not authorized.

## Confirmed Phase 0 evidence

Lovable Cloud is reachable. Live public schema contains only profiles (RLS enabled), with owner-scoped SELECT/INSERT/UPDATE policies; one Cloud auth account and one profile exist. No storage buckets exist. The live handle_new_user function is SECURITY DEFINER with no search_path setting. No migrations, auth settings or application code changed during these checks.

Current price quote for continuous pico compute is 55.741824 credits per 30 days, before storage/traffic and allowance coverage. This is a hypothetical continuous-running quote, not measured app usage or cash paid. The Free workspace includes 20 Cloud credits/month; zero additional recurring cost is not established for active Cloud.

The December 28 read confirms one profile and one separate Cloud auth account, owner-scoped profile policies, no storage buckets and the Cloud signup trigger. No business module imports the generated Cloud client. Firebase storageBucket/measurementId are configuration only, not active Storage/Analytics usage. Ordinary Firebase Cloud Storage requires Blaze and is excluded from the ₹0 pilot. Only Stage 1 foundation is approved; the application and all services remain unchanged while its gate is unresolved.