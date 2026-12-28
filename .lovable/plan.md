# Shadiwala: backend verification and staged implementation plan

## Decision and boundary

**Firebase Auth + Firestore is technically compatible with this React/Vite app. Spark is the preferred conditional single backend, not yet a verified production setup.** Owner-console checks must confirm no billing, deployed rules, auth settings and quotas before committing. Retain the existing Firebase account and app; no migration/rebuild.

No app/configuration/rules/data/service changes. **Stage 1 approval covers foundation only**, not photos/catalog/admin rollout, Cloud pause or billing.

## 1. Verified facts today

### Firebase actually used

- `src/lib/firebase.ts`: one initialized app, Auth and Firestore clients. `package.json` already has Firebase 12.8; no new server required.
- `src/pages/Auth.tsx`: email/password, display name and `users/{uid}` writes. Its auth listener redirects before role/profile checks; account creation can succeed while Firestore fails. No global auth/logout/recovery.
- `storageBucket`/`measurementId` are configuration only. No Storage, Analytics, Realtime Database, Functions or emulator initialization found. Bucket configuration does not prove usable storage.
- No repository `firebase.json`, `.firebaserc`, Firestore rules/indexes or Storage rules.

### Lovable Cloud present, not business-used

- Generated `src/integrations/supabase/client.ts`: persistent/refreshing sessions, `previewAuthStorage.ts` broker, `types.ts` profiles. No business import/auth listener.
- Generated `.env` and `supabase/config.toml` configure Cloud; leave them untouched.
- Sole migration `supabase/migrations/20260115060735_6d2a8285-a447-4927-b1d4-e808e3703848.sql`: profiles, RLS, timestamp and Auth signup triggers.
- Today's live read: reachable Cloud, only public `profiles`, one profile, one separate auth account, no storage buckets. Owner-scoped SELECT/INSERT/UPDATE policies; no DELETE policy.
- Cloud Auth trigger `on_auth_user_created` calls `handle_new_user`; `update_updated_at_column` also exists. Live security-definer `handle_new_user` lacks pinned search path. These are Cloud hooks, not Firebase signup hooks. Firebase/Cloud identities are separate.

### Local business data

`src/lib/storage.ts` stores products and one seller profile in localStorage. Dashboard/forms/public grid use it; phone-based ownership is not authentication. Other devices cannot discover these listings. Dashboard is unguarded; images are uncompressed base64 values. No product approval or actual editing UI.

## 2. Unverified assumptions and cost boundary

**Owner-reported:** no real marketplace data; one Firebase account, owner's second Gmail; test Firestore rule expired February 15, 2026. With no other matching allow rule, Firestore is denied while Auth can still work. Keeping Firebase retains UID/password/email without transfer.

**Unverified:** Firebase billing, deployed rules/documents, provider/domains, region, Identity Platform and quotas; no Firebase connection available. Need owner-console evidence, not secrets. No live login/write/mobile checks now.

Workspace is Free with 20 Cloud credits/month. Current smallest-tier continuous compute quote is **55.741824 credits/30 days**, before other usage/coverage—not measured hours or cash paid. Today's partial usage returned planning records, no Run records; this does not prove zero running cost. Active unused Cloud is not assumed free.

## 3. Spark feasibility and unsupported features

Auth, owner-owned Firestore records and admin moderation can use client SDKs protected by rules, without paid server functions. The current app is not launch-safe: authorization, shared persistence and verified rules still need work.

Spark needs no payment information. Firestore includes **1 GiB stored data, 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day, 10 GiB outbound/month**, one free database/project. Rule lookups and photos consume quota; exhaustion can interrupt service. Use email/password, not SMS; confirm Identity Platform limits. Never auto-upgrade. [Plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [quotas](https://firebase.google.com/docs/firestore/quotas), [Auth limits](https://firebase.google.com/docs/auth/limits).

No-billing Spark cannot provide ordinary Firebase Cloud Storage, Cloud Functions deployment, paid SMS, or paid Firestore backup/PITR/restore/TTL. Storage now requires Blaze even for default buckets; its free allowance is not a hard ₹0 guarantee. [Storage requirement](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024).

### Temporary photo approach: later approval only

Propose one compressed JPEG/WebP in an unindexed Firestore document, e.g. 800 px/100 KiB decoded below the 1 MiB document cap. Limits need approval. Re-encode images; reject SVG/invalid/oversized output. Rules bound payload, admin reviews content.

Draft photos remain private; only approved copies public. No open upload/data access. Lazy-load/paginate; base64 adds one-third overhead and draft/public duplication consumes quota. This temporary workaround is not scalable image hosting. If rejected, hold photos rather than enable billing. [Index exemptions](https://firebase.google.com/docs/firestore/best-practices).

## 4. Technical collections/access design

| Collection | Intended rules |
|---|---|
| `users/{uid}` | Private account/onboarding; own limited reads/updates, admin access; no authoritative role. |
| `access/{uid}` | Protected roles/approval/suspension; own read, admin-only changes; missing grant denies seller/admin. |
| `sellerApplications/{uid}` | Own application; admin reviews; no self-approval. |
| `sellerProfiles/{uid}` | Owner/admin private business/contact draft. |
| `productDrafts/{id}`, `photoDrafts/{id}` | Approved seller-owned metadata/photo drafts; immutable UID, owner/admin only. |
| `publicSellers/{uid}`, `publicProducts/{id}`, `publicPhotos/{id}` | Approved public snapshots; admin publishes/updates; owner withdrawal under paired-record constraints. |

Buyers browse/contact without accounts; free registration grants no seller rights. Pending sellers manage applications only. Bootstrap first admin via an owner-controlled console access record for the confirmed retained UID—not hardcoded Gmail, editable profile or browser flags.

Default-deny; validate fields/types/sizes/timestamps, immutable UID, optional non-negative prices and review state. Admin atomically publishes; edits await approval while old approved version remains. Suspension blocks writes and admin withdraws listings. Constrain queries: rules are not filters. **No rules written now.** [Conditions](https://firebase.google.com/docs/firestore/security/rules-conditions), [query security](https://firebase.google.com/docs/firestore/security/rules-query).

## 5. Stages and exact modules in safe order

### Stage 1 — Firebase auth/security foundation only

1. Verify Spark/no billing, rules, provider/domains, region/quotas and retained UID/admin. Record rollback evidence; stop if unavailable.
2. Update `src/lib/firebase.ts`: validated singleton and explicit local-emulator support. `src/vite-env.d.ts` only if optional settings need typing; leave generated `.env` untouched.
3. Add `src/lib/firebaseAuth.ts`, `src/lib/accountRepository.ts`, `src/contexts/AuthContext.tsx`, `src/components/RequireSeller.tsx`: auth/recovery, idempotent onboarding, authoritative access reads and loading/deny states.
4. Update `src/App.tsx`, `src/pages/Auth.tsx`, `src/components/Header.tsx` and access boundary in `src/pages/Wholesaler.tsx`: verification/login/logout/reset, profile-write recovery and seller-only entry. Gate legacy product writes until Stage 2; do not pretend persistence is fixed.
5. Add `firebase.json`, `.firebaserc`, foundation-only `firestore.rules` and emulator tests after approval; `package.json` adds local tooling if needed. Product/public paths stay denied. Confirm owner-admin UID; separately approve live rule deployment after tests.

No product migration/persistence/photos, public catalog, admin UI, Cloud pause/removal or integration cleanup in Stage 1. Initial seller approval can be owner-console-controlled.

### Stage 2 — Seller persistence and bounded images

Add `src/lib/marketplaceTypes.ts`, `sellerRepository.ts`, `productRepository.ts`, `imageProcessing.ts`; update `src/lib/storage.ts`, `src/components/ProductForm.tsx`, `WholesalerProfileForm.tsx`, `src/pages/Wholesaler.tsx`. Replace business localStorage with UID-owned Firestore, preserve forms/design, add edit/delete/error states; extend tested private rules/indexes only.

### Stage 3 — Review/public discovery

Add `src/pages/Admin.tsx`, `src/lib/approvalRepository.ts`; update App, `src/pages/Products.tsx`, `src/components/ProductCard.tsx`, `InquiryModal.tsx`. Atomic approval/version checks, public contacts/photos, separate WhatsApp/phone and truthful inquiry/price wording. Extend rules and add `firestore.indexes.json` where required. Indexed regional/category/name-prefix queries; substring matching covers loaded results only, clearly labeled—no paid search.

### Stage 4 — Release/cost gate

Update regional filters, HeroSection/FeaturesSection/Footer and `src/index.css` for mobile/accessibility/honest claims. Check quotas/tests. Static hosting needs no active Cloud; separately approve Cloud pause after dependency checks. Preserve data/generated files/migrations; storage may still consume credits while paused. [Hosting](https://docs.lovable.dev/features/hosting), [pause](https://docs.lovable.dev/features/database-pause-remove).

## 6. Tests, risks and rollback

Retain emulator tests for anonymous/buyer/pending/seller/admin access, cross-seller denial, owner/role/status tampering, missing-profile recovery, session errors and bounded queries. Later test photo privacy/limits, concurrent approval, withdrawal/suspension, cross-device catalog and phone/WhatsApp. `src/test/example.test.ts` is trivial; add meaningful tests beside it and run the project test command. Prefer emulator accounts, not new real users.

Risks: public scraping/quota exhaustion, limited photo quality/capacity, partial signup, incorrect admin UID, stale approved versions and existing Cloud costs. No unlimited ₹0 or uptime guarantee.

Rollback: record revision/rules/config; test small stages. Preserve Firebase UID/password, Cloud records/browser keys. Withdraw unsafe releases and gate listings with restrictive rules; never restore open/expired rules or treat localStorage as shared catalog. No deletion/paid backup/billing. Approval required per stage.
