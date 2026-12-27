# Shadiwala: ₹0 recurring-cost MVP plan

## Recommendation

Keep **the existing Firebase project on no-billing Spark**, with Firebase Authentication and Firestore as the only active backend. Retain the existing React app, design, routes, free Lovable published hosting and single Firebase account.

**Important compromise:** normal Cloud Storage for Firebase is unavailable on Spark. For this small pilot, store one strongly compressed product photo in a separate, unindexed Firestore document. This is bounded database storage, not scalable image hosting. Do not enable Blaze, attach billing, rely on temporary trials or introduce another provider.

This can support a small discovery/contact MVP at ₹0 additional recurring service spend within quotas. It cannot guarantee unlimited traffic, full-resolution galleries or uninterrupted service after quota exhaustion. Stop and request a new budget decision if these become necessary.

## Current evidence

### Confirmed from repository and backend reads

- React 18/Vite/React Router/Tailwind 3; routes `/`, `/products`, `/auth`, `/wholesaler` and catch-all. Preserve them; add a minimal protected `/admin` page.
- `Auth.tsx` uses Firebase email/password and writes `users/{uid}` to Firestore. Its listener can redirect before onboarding completes. No global role/session guard, logout or password recovery.
- Seller profiles/products use localStorage; ownership is inferred from phone. `/wholesaler` is unguarded; the public grid is not a shared catalog.
- Product images are uncompressed base64 localStorage values with a 5 MB input limit. No product edit or approval workflow. No Firebase rule/configuration files found in the repository.
- Lovable Cloud client/profile scaffold exists but business pages do not use it. Cloud is reachable; live schema has only `profiles`, RLS and owner-scoped SELECT/INSERT/UPDATE policies, one auth account and no storage buckets.
- WhatsApp/call actions exist, but WhatsApp ignores the separate WhatsApp number. Inquiry opens WhatsApp and prematurely claims delivery. Fake large counts and “Verified Sellers” claims exist. Logs show the font import is dropped. Mobile findings are source-based, not browser-certified now.

### Cost evidence

Workspace is Free with 20 Cloud credits/month. Smallest-tier continuous compute is quoted at **55.741824 credits/30 days**, before other resources/coverage—not measured usage or a rupee bill. November 28–December 27 records returned 5 requested Build/Plan credits and no Run records; that does not prove zero running cost.

### Owner-confirmed, not independently queried

No real marketplace records need preserving. Firebase Auth has one user, the owner's second Gmail account. The reported Firestore test rule expired February 15, 2026; with no other matching allow rule, it now denies Firestore requests, but does not disable Authentication. Exact deployed rules, Firebase billing plan, database location and Identity Platform setting are not accessible here; verify before implementation.

## Firebase versus existing Lovable Cloud

| Consideration | Firebase Spark | Existing Lovable Cloud |
|---|---|---|
| Existing account | Keep UID/password/email | Needs a separate account transition |
| Budget | No billing; finite quotas | Usage-based credits; allowance does not cover continuous compute quote |
| Auth/catalog/admin | Firestore rules and protected access records | Database policies support this, but ₹0 continuity is unverified |
| Photos | Bounded Firestore workaround only | Proper file storage consumes credits |
| Decision | Best fit for ₹0 small pilot | Do not use as active backend at this budget |

Spark needs no payment information. Firestore includes **1 GiB storage, 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day, 10 GiB outbound/month**, one free database/project. Rule reads/photos consume quota; exhaustion can interrupt service. [Pricing](https://firebase.google.com/pricing), [quotas](https://firebase.google.com/docs/firestore/quotas), [plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans).

All Firebase Cloud Storage buckets now require Blaze, including default buckets. Its no-cost usage is not a hard ₹0 guarantee. Do not use it. [Storage requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024).

Use email/password, not SMS. Spark includes 1,000 verification emails/day and 150 resets/day. Confirm Identity Platform, whose additional Spark active-user limits may apply. [Auth limits](https://firebase.google.com/docs/auth/limits).

Static published pages can remain hosted without active Cloud. After tested cutover, separately request approval to pause unused Cloud, preserving its accounts/data and stopping most backend usage. Stored files still consume credits while paused; none were found now. Recheck resources/usage; do not promise every meter stops. No Cloud database/account deletion. [Lovable hosting](https://docs.lovable.dev/features/hosting), [pause/remove](https://docs.lovable.dev/features/database-pause-remove).

## Technical design and security

```text
Existing app → Firebase Auth → private accounts + protected permissions
Seller → private profile/product/photo drafts → owner review
Admin → approved public supplier/product/photo snapshots
Visitor → public catalog → WhatsApp / telephone
```

Collections:
- `users/{uid}`: private onboarding/account details; owner/admin reads. No authoritative role here.
- `access/{uid}`: buyer/seller/admin permissions and seller approval/suspension; admin-only changes. Users read their own record. Missing record means no seller access.
- `sellerApplications/{uid}`: signed-in users request access, never grant it.
- Private profiles/product/photo drafts: immutable Firebase owner UID; owner/admin only. Only verified approved sellers manage products. Review decisions/version fields cannot be forged by sellers.
- Public supplier/product/photo snapshots: reviewed, intentionally public business fields only. Admin creates/updates publication. Sellers can withdraw their own listings, with paired-photo deletion enforced. No public login emails, applications or rejection notes.

Bootstrap admin through one owner-controlled Firebase Console access record for the confirmed retained UID. Rules enforce permissions; no hardcoded Gmail, browser admin flag or public role writes.

Default-deny unmatched paths. Validate allowed fields/types/lengths, timestamps, immutable ownership, optional non-negative numeric price, supported region and bounded photo payload. Sellers cannot approve themselves/products or overwrite public snapshots. Batch approval pairs reviewed metadata/photo atomically; version checks prevent approving a concurrently changed draft. Suspension immediately blocks seller writes; admin withdrawal removes public supplier and product/photo snapshots consistently. Never reinstate expiring open test rules.

Rules are not filters: constrain private queries by owner; query public snapshots separately, with limits. [Rules](https://firebase.google.com/docs/firestore/security/rules-conditions), [query security](https://firebase.google.com/docs/firestore/security/rules-query).

### Photo/search limits

Proposed pilot guardrails, not owner-established business limits: one photo/product, longest edge at most 800 px, decoded output at most 100 KiB. Rules cap encoded field length below Firestore's 1 MiB document maximum. App decodes/re-encodes JPEG/WebP, rejecting SVG, invalid images and oversized output. Rules cannot inspect actual image contents; admin reviews decoded images.

Separate photos from metadata and exempt image fields from indexes. Load visible photos, session-cache and paginate, e.g. 24 products/page. Base64 adds about one-third overhead; draft/public copies consume storage. This limits photo quality and scale. [Index exemptions](https://firebase.google.com/docs/firestore/best-practices).

Use indexed category/state/city filters and limited normalized name-prefix search. Firestore does not provide native substring/full-text search. Preserve local substring matching within loaded results only and label its scope; no paid search or full-catalog reads per keystroke.

## Phased implementation: approval first

### 0. Confirm account, budget and rules

Verify Spark/no billing, current rules, region, email provider/authorized domains, Identity Platform and retained UID in Firebase Console. Confirm whether this account becomes first admin. Repair missing onboarding idempotently, not by recreating the account. Establish quota stop conditions and rollback. No migration/import/deletion or Cloud provisioning.

### 1. Secure auth and seller-only access

Add session/access loading, email verification, login/logout/reset and resumable onboarding. Buyer registration stays free; browsing/contact needs no account. Pending sellers complete applications only; approved sellers manage products. Deny buyers/anonymous dashboard access. Listing flow: auth → verified application/approval → profile → Add Product. Recover partial signup without recreating accounts.

Deploy emulator-tested private-account/access/application rules before enabling writes. Retain owner's UID/password.

### 2. Shared seller drafts and bounded photos

Replace business localStorage with owner-owned profiles/products/photos. Preserve forms/grid; add edit, confirmed withdrawal/delete and save/error states. Normalize phone/WhatsApp, obtain public-contact consent and add MP/Gujarat/Rajasthan filters. No automatic publication or Cloud Storage.

### 3. Owner approval and public catalog

Add protected review queues, approve/reject reasons and suspend/withdraw controls. Atomically publish reviewed profiles/products/photos. Edits remain pending while the approved version stays visible, clearly explained to sellers; contact changes need review too. Fix price/contact/inquiry wording. No stored messaging.

### 4. Launch and cost gate

Add URL filters/pagination, bounded reads and quota errors. Fix mobile/accessibility, image fallbacks/fonts and fake counts/verification claims. Approval is not quality certification. Preserve free registration, 0% commission and off-platform deals.

Retain emulator tests for every role, ownership/status tampering, photo limits, approval, withdrawal and suspension. Check retained login, recovery, two-seller isolation, mobile/desktop catalog and contact links. Use emulator test accounts; review quotas. Separately request Cloud pause approval after dependency/rollback checks.

## Approval boundary

Only this plan and project memory were updated. No app code, rules, accounts or services changed. Implementation requires approval of Firebase Spark, bounded-photo storage and manual seller/product approval. Exact admin UID/billing settings must be confirmed before bootstrap. Cloud pause needs separate approval; no deletion or billing upgrade is authorized.
