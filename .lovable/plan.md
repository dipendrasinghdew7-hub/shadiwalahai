# Shadiwala: read-only backend verification and staged plan

## Decision and approval boundary

**Firebase Authentication + Firestore on Spark is technically compatible with this existing app and is the preferred conditional single-backend choice.** It is not yet a verified production setup: deployed Firebase billing, rules, auth settings and quota usage still require owner-console inspection. Retain the existing account and app; no migration or rebuild.

This review changes only the plan, not code, configuration, rules, services or data. No billing, upgrade, paid API, provisioning, account deletion or integration removal. **Approval of Stage 1 authorizes only the foundation, not later product/image/admin rollout.** Existing Cloud stays unchanged until a separate approved decision.

## 1. Verified configuration and actual usage

### Firebase

- `src/lib/firebase.ts` initializes one Firebase app, exports `getAuth()` and `getFirestore()` clients. `firebase` 12.8 is already a dependency in `package.json`; the existing React/Vite browser setup can use these APIs without a new server.
- `src/pages/Auth.tsx` is the only business module importing that Firebase client. It implements email/password signup/login, display-name updates and a Firestore write to `users/{uid}` with email/name/userType/timestamps.
- Its `onAuthStateChanged` listener redirects any signed-in user to `/wholesaler` without reading a role or waiting for profile completion. Signup can create an account while its Firestore write fails. No global auth provider, logout, recovery or seller-access check.
- `storageBucket` and `measurementId` are configuration values only. No Storage, Analytics, Realtime Database, Functions or emulator initialization calls were found. A bucket name does not prove an accessible bucket exists.
- No `firebase.json`, `.firebaserc`, Firestore rules/index files or Storage rules were found in the repository.

### Lovable Cloud

- `src/integrations/supabase/client.ts` is a generated client with persistent sessions, token refresh and generated `previewAuthStorage.ts` brokered browser storage. `types.ts` exposes the profile schema. No business module imports the Cloud client; no business Cloud auth-state hook was found.
- `.env` has generated Cloud configuration; `supabase/config.toml` identifies the existing backend. Leave these generated files untouched.
- The sole migration, `supabase/migrations/20260115060735_6d2a8285-a447-4927-b1d4-e808e3703848.sql`, defines `profiles`, owner-scoped RLS, an updated-at trigger and a Cloud Auth signup trigger.
- Today's live read confirms Cloud is reachable; only public table `profiles`, one profile and one separate Cloud Auth account, no storage buckets. SELECT/INSERT/UPDATE policies restrict records to matching Cloud user IDs; no DELETE policy. Cloud identity does not authorize Firebase records.
- Live `on_auth_user_created` calls `handle_new_user`; `update_updated_at_column` also exists. `handle_new_user` is security-definer with no pinned search path. These hooks are Cloud-side, not Firebase signup hooks.

### Business persistence

`src/lib/storage.ts` keeps products and one seller profile in localStorage. Dashboard, ProductForm, WholesalerProfileForm and Products use it. Ownership is phone-based; different accounts in one browser share data, while other devices cannot see listings. Photos are uncompressed base64 local values. `/wholesaler` has no guard. No product approval or actual product-edit UI.

## 2. Facts versus unresolved assumptions

**Owner-reported:** no real seller/product/buyer data; exactly one Firebase account, the owner's second Gmail; Firestore test allow rule expired February 15, 2026. With no other matching allow rule, Firestore requests are denied, but Authentication can still work. Retaining Firebase preserves the same UID/password/email; no account transfer is needed.

**Not independently verified:** Firebase Spark/no billing account, complete deployed rules, existing Firestore documents, enabled auth provider, authorized domains, database region, Identity Platform and current quotas. No Firebase connection is available here. Do not request passwords/private keys; use owner-provided console evidence. No login/write or mobile journey was exercised during this read-only review.

**Cloud budget:** today's authoritative workspace plan is Free with 20 Cloud credits/month. Continuous smallest-tier compute is quoted at 55.741824 credits/30 days before other usage/coverage. This is a hypothetical scenario, not measured hours or a cash bill. Today's partial usage records show planning usage, not Run records; that does not prove zero running costs. Do not treat unused Cloud as cost-free.

## 3. Spark compatibility and limits

Auth + Firestore can support accounts, seller-owned records, public approved listings and owner moderation with client SDKs plus enforceable Firestore rules; no Cloud Functions or paid server is required. Current app is **not safe for launch** because session/role guards, shared ownership and deployed rules are missing or unverified.

Spark requires no payment information. Firestore free quotas: **1 GiB storage, 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day, 10 GiB outbound/month**, one free database/project. Rule-dependent reads consume quota. Email/password is suitable; avoid SMS. Confirm Identity Platform limits if enabled. Quota exhaustion can interrupt service; never silently upgrade. [Firebase plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [Firestore quotas](https://firebase.google.com/docs/firestore/quotas), [Auth limits](https://firebase.google.com/docs/auth/limits).

**Not supported under the no-billing constraint:** ordinary Firebase Cloud Storage, Cloud Functions deployment, paid phone/SMS auth, paid Firestore backup/PITR/restore/TTL features. Storage now requires Blaze even for default buckets. A Blaze free allowance is not a hard ₹0 guarantee. [Storage requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024).

### Temporary zero-cost photos, later stage only

Propose one compressed JPEG/WebP photo/product in a separate, unindexed Firestore document: e.g. 800 px maximum edge and 100 KiB decoded payload, comfortably below the 1 MiB document cap. These are proposed pilot limits, not established business rules. Re-encode valid images, reject SVG/invalid/oversized files, and validate encoded length/type markers in rules. Rules cannot inspect actual photo content; admin reviews it.

Private draft photos stay owner/admin-only. Only approved copies are intentionally public; no public upload permission, private account data, open test rules or public bucket workaround. Metadata and photos load separately, paginated/lazy-loaded. Base64 adds roughly one-third size and draft/public duplication consumes quota. This is an inefficient but bounded small-pilot compromise, not scalable image hosting. If unacceptable, hold images/products rather than enable billing or introduce another provider. [Index exemptions](https://firebase.google.com/docs/firestore/best-practices).

## 4. Collections and high-level access model

| Collection | Intended access |
|---|---|
| `users/{uid}` | Private account/onboarding; own reads/limited updates and admin access. No authoritative role field. |
| `access/{uid}` | Protected seller/admin grants and suspension; own read, admin-only changes. Missing grant means no seller/admin access. |
| `sellerApplications/{uid}` | Signed-in user submits own business request; admin approves/rejects. Applicant cannot self-approve. |
| `sellerProfiles/{uid}` | Private draft business/contact fields; owner/admin; no public login email. |
| `productDrafts/{productId}` | Approved seller's immutable owner UID, metadata and review version; owner/admin only. |
| `photoDrafts/{productId}` | Bounded private photo tied to owned draft. |
| `publicSellers/{uid}`, `publicProducts/{id}`, `publicPhotos/{id}` | Approved public snapshots only; admin publishes/updates; seller may withdraw own listings under paired-record constraints. |

Buyer browsing/contact is public; buyer registration remains free but grants no seller access. Pending sellers manage their application only. Admin role is bootstrapped for the owner's confirmed existing UID via an owner-controlled console record after approval, never by hardcoded Gmail or editable profile/localStorage flags.

Default-deny unmatched paths; enforce UID ownership, allowed fields/types/lengths, immutable identity, non-negative optional prices and protected review fields. Only admin publishes approved versions atomically. Edits await new approval; the last approved snapshot remains until replaced/withdrawn. Suspension blocks seller writes and admin removes public listings consistently. Queries constrain private ownership and public collection scope; rules are not filters. No rules are written or deployed now. [Rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions), [query security](https://firebase.google.com/docs/firestore/security/rules-query).

## 5. Safe implementation order and exact modules

### Stage 1 — Firebase/auth/security foundation only

1. Owner verifies Spark/no billing, current deployed rules, provider/domains, region/quotas and existing UID. Capture current code/rules/config evidence for rollback. Stop if prerequisites or permissions are unavailable; no account recreation.
2. Update `src/lib/firebase.ts` for a single reusable, validated client and explicit local-emulator support. Keep real public web configuration; no private key in frontend. `src/vite-env.d.ts` changes only if typed optional Firebase settings are added; leave generated `.env` untouched.
3. Add `src/lib/firebaseAuth.ts` and `src/lib/accountRepository.ts` for auth operations and idempotent private onboarding/access reads; add `src/contexts/AuthContext.tsx` and `src/components/RequireSeller.tsx` for session/access loading and deny-by-default guards.
4. Update `src/App.tsx`, `src/pages/Auth.tsx`, `src/components/Header.tsx` and the access boundary in `src/pages/Wholesaler.tsx`. Add verification/login/logout/reset/recovery; never redirect merely because an auth account exists. Unapproved users see onboarding/status, not product tools. Gate legacy localStorage writes until Stage 2; do not pretend persistence is fixed.
5. After approval, add local `firebase.json`, `.firebaserc`, `firestore.rules` and emulator tests for accounts/access/applications only. Define high-level rules now; implement/test them later. `package.json` may add local emulator/rule-testing tooling; use package manager updates, not hand-edited lockfiles. Leave all product/public paths denied until later approval. Bootstrap owner admin only after UID confirmation. Rule deployment is a separately confirmed live action after tests, never an open-test shortcut.

Stage 1 excludes product persistence/images, public catalog, admin review UI, Cloud pause/removal and integration cleanup. Pending-seller approval can initially be owner-console-controlled; no paid functions.

### Stage 2 — Seller persistence and bounded images

After separate approval: add `src/lib/marketplaceTypes.ts`, `src/lib/sellerRepository.ts`, `src/lib/productRepository.ts`, `src/lib/imageProcessing.ts`; update `src/lib/storage.ts`, ProductForm, WholesalerProfileForm and Wholesaler page. Replace business localStorage, retain existing design/features, add UID ownership, edit/delete and true save/error states. Extend tested rules/index configuration for private drafts only.

### Stage 3 — Review and approved public discovery

Add `src/pages/Admin.tsx` and `src/lib/approvalRepository.ts`; update App, Products, ProductCard and InquiryModal. Publish approved profiles/products/photos with version-safe batches. Fix separate WhatsApp/phone, inquiry wording and optional-price display. Extend Firestore rules and add `firestore.indexes.json` as needed. Use bounded regional/category queries; Firestore has no native full-text substring search, so label loaded-result search scope.

### Stage 4 — Release/cost gate

Update regional constants/filters, `src/components/HeroSection.tsx`, `FeaturesSection.tsx`, `Footer.tsx`, `src/index.css` and related UI only for honest claims/mobile/accessibility. Run retained tests and quota checks. Static Lovable hosting can remain independent of Cloud. Separately request approval to pause unused Cloud after dependency/rollback verification; never delete its data/accounts. Do not edit generated Cloud files or historical migrations. [Hosting](https://docs.lovable.dev/features/hosting), [Cloud pause](https://docs.lovable.dev/features/database-pause-remove).

## 6. Risks, tests and rollback

Tests: emulator anonymous/buyer/pending/seller/admin permissions; cross-seller reads/writes, role/owner/status tampering, missing profile recovery, expired/failed session, denied requests and bounded queries. Later test image limits/private photos, atomic approval, concurrent edits, withdrawal/suspension, cross-device public listings and correct phone/WhatsApp. Existing `src/test/example.test.ts` is trivial; add meaningful tests beside it and run the project test command. No new real accounts needed for emulator tests.

Risks: public catalog scraping/quota exhaustion, limited image quality/storage, denied rules and partial signup, admin UID mistakes, stale published versions, and existing active Cloud costs. Keep private collections separate; no claim of guaranteed uptime or unlimited ₹0 capacity.

Rollback: record starting revision and console settings/rules; make small staged changes; test before release. Keep existing Firebase UID/password, Cloud records and legacy browser keys intact. If unsafe, withdraw release and use reviewed restrictive rules/disable listing actions; never restore expired/open rules or represent localStorage as a shared marketplace. No rollback should need account deletion, paid backup or billing. No deployment/service changes until the owner approves the specific stage.
