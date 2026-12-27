# Shadiwala: ₹0 recurring-cost MVP plan

## Recommendation

Keep **the existing Firebase project on the no-billing Spark plan**, using Firebase Authentication and Firestore as the only active backend. Keep the existing React app, design, routes and free Lovable published hosting. Retain the single Firebase account unchanged.

There is an important compromise: **normal Cloud Storage for Firebase is not available on Spark anymore**. For this small pilot, store one strongly compressed product photo in a separate, unindexed Firestore document. This is a deliberately bounded workaround, not a scalable image-hosting architecture. Do not enable Blaze, attach billing, use trials as permanent funding, or introduce a second storage provider.

This supports a small discovery/contact MVP at ₹0 additional recurring service spend while quotas last. It does not promise unlimited traffic, full-resolution galleries or uninterrupted service after quotas are exhausted. If those become necessary, stop and request a new budget decision rather than silently upgrading.

## What was verified now

### Repository

- React 18, Vite, React Router and Tailwind 3; routes `/`, `/products`, `/auth`, `/wholesaler` and a catch-all. Preserve them; add only a minimal protected `/admin` page and a supplier detail page if needed for contacts.
- `Auth.tsx` uses Firebase email/password sign-in and registration, then writes `users/{uid}` to Firestore. Its auth listener redirects before profile completion is assured. No global role/session guard, logout or recovery flow.
- Dashboard, seller profile and products use localStorage. Ownership is inferred from phone, not account ID. `/wholesaler` is unguarded; the public grid is not a shared catalog.
- Product photos are uncompressed base64 localStorage values, with a 5 MB input limit. Product editing and approval are not implemented.
- The generated Lovable Cloud client/profile scaffold exists but business pages do not use it. No Firebase security-rule/configuration files were found in the repository.
- WhatsApp and call actions exist. WhatsApp ignores the seller's separate WhatsApp number. Inquiry opens WhatsApp but prematurely claims it was sent.
- Static large marketplace counts and “Verified Sellers” claims exist without approval/verification implementation. The font import is dropped in current dev-server logs. Mobile/accessibility findings remain source-based, not browser-certified in this inspection.

### Live Lovable Cloud and cost evidence

- Cloud is currently reachable. Live public schema contains only `profiles`, with RLS and owner-scoped SELECT/INSERT/UPDATE policies; one Cloud auth account exists, and there are no storage buckets.
- Workspace plan is Free: 20 Cloud credits/month, no monthly general-credit grant, and limited daily credits. This is not unlimited free backend operation.
- Current smallest-tier continuous compute quote: **55.741824 credits per 30 days**, before storage/network and funding. This is a hypothetical 720-hour scenario, not measured usage or a rupee bill.
- The November 28–December 27 recording window returned 5 requested credits, all Build/Plan; no Run usage was returned. That does not establish zero deployed activity, guaranteed coverage or actual cash paid.

### Owner-confirmed, not independently queried

No real marketplace records need preserving. Firebase Auth has exactly one user, the owner's second Gmail account. The reported Firestore open test rule expired on February 15, 2026. With no other matching allow rule, it denies Firestore requests now; it does not disable Firebase Authentication. The exact deployed rules, Firebase billing plan, database location and Identity Platform setting are not accessible from this session. Verify them before implementation, without changing services.

## Why Firebase rather than existing Lovable Cloud

| Consideration | Firebase Spark | Existing Lovable Cloud |
|---|---|---|
| Existing account | Retains UID, password and email; no migration | Would need a separate account transition |
| Recurring budget | No billing required; finite service quotas | Usage-based credits; current allowance does not cover the continuous compute scenario |
| Secure catalog/admin | Firestore rules and protected role documents; no server functions required | Database policies and storage support this, but ₹0 continuity is not established |
| Product images | No ordinary object storage on Spark; bounded Firestore photo workaround | Proper file storage available, consuming credits |
| Decision | Best fit for the strict ₹0 small pilot | Do not use as the active backend under this budget |

Firebase Spark needs no payment information. Firestore's free quota is **1 GiB stored data, 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day and 10 GiB outbound/month**, with exactly one free database per project. Rule-dependent document reads and image downloads consume quota too. Exhaustion can interrupt service; no paid auto-expansion is acceptable. [Firebase pricing](https://firebase.google.com/pricing), [Firestore quotas](https://firebase.google.com/docs/firestore/quotas), [pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans).

Firebase now requires Blaze for all Cloud Storage buckets, including default buckets. No-cost usage on Blaze is not a hard ₹0 spending guarantee. Do not use it in this plan. [Storage billing requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024).

Use email/password only; no SMS or paid sign-in. Spark email quotas include 1,000 verification emails/day and 150 password reset emails/day. If Identity Platform is enabled, its additional Spark active-user limits apply; confirm that setting rather than claiming unlimited free auth. [Authentication limits](https://firebase.google.com/docs/auth/limits).

Published static pages can remain hosted without an active Lovable Cloud backend. After approved cutover, separately obtain approval to pause the unused Cloud database, which keeps accounts/data but stops most backend usage. Stored files can still consume credits while paused; none were found now. Recheck resources and usage after pausing; do not promise pausing removes every possible meter. Do not delete Cloud accounts or database. [Lovable hosting](https://docs.lovable.dev/features/hosting), [database pause/remove](https://docs.lovable.dev/features/database-pause-remove).

## Technical design and security rules

```text
Existing app → Firebase Auth → private accounts + protected access records
Seller → private profile/product/photo drafts → owner review
Admin → approved public supplier/product/photo snapshots
Visitor → approved public catalog → WhatsApp / telephone
```

Use separate collections:

- `users/{uid}`: private account/onboarding details, owner/admin reads; no authoritative role here.
- `access/{uid}`: buyer/seller/admin permissions and seller approval/suspension; only admin may grant roles or change seller access. Users can read their own record. Missing record means no seller access.
- `sellerApplications/{uid}`: a signed-in user can request seller access, never grant it. Owner approves after checking the business/contact details.
- Private seller profiles, product drafts and photo drafts: immutable Firebase owner UID; owner/admin only. Only verified, approved sellers can manage products. Draft review states and reviewed version are protected against seller forgery.
- Public supplier, product and photo snapshots: intentionally public business fields and reviewed versions only. Admin alone creates/updates publication. Sellers may withdraw their own published listings, with paired-photo deletion enforced. No public login emails, private applications or rejection notes.

Bootstrap the first admin through one owner-controlled Firebase Console record for the existing account's exact UID, after confirmation. No hardcoded Gmail check, client-only admin flag, public role-write permission or paid Admin SDK service. Subsequent authorization is enforced by Firestore rules using `request.auth.uid` and protected access documents.

Rules default-deny all unmatched paths. Validate allowed fields, types, lengths, timestamp changes, immutable ownership, non-negative numeric optional price, supported regions and bounded photo payload. Sellers cannot approve themselves/products or overwrite public snapshots. Batch publication must atomically pair reviewed metadata and photo; version checks prevent approving a draft changed during review. Suspensions immediately block seller writes; admin withdrawal removes public supplier and product/photo snapshots consistently. Never use an expiring open test rule again.

Rules are not filters: private queries must constrain owner; public queries target public snapshots only and have limits. Test direct document access as well as list queries. [Firestore rules](https://firebase.google.com/docs/firestore/security/rules-conditions), [query security](https://firebase.google.com/docs/firestore/security/rules-query).

### Photo and search limits

Proposed pilot guardrails, not owner-established business limits: one photo per product, resize to at most 800 px on the longest edge and compress to at most 100 KiB decoded; enforce a maximum encoded field length in rules, below Firestore's 1 MiB document cap. Decode/re-encode to JPEG/WebP in the app; reject SVG, invalid files and oversized output. Rules can bound payload/type markers but cannot verify actual image contents; admin reviews decoded images before publication.

Keep draft/public photos separate from searchable metadata and exempt large photo fields from indexing. Load only visible cards' photos, cache within session and paginate metadata (for example, 24 products per page). Two copies during review and base64 overhead count against storage/egress. As an illustration, 10 GiB at roughly 133 KiB per encoded image is around 78,000 photo transfers before other traffic—not that many visitors, and not a guaranteed capacity. Large image fields need index exemptions. [Firestore best practices](https://firebase.google.com/docs/firestore/best-practices).

Use indexed category/state/city filters and limited normalized name-prefix search. Firestore is not a substring/full-text search engine. Preserve simple local substring matching only within already loaded results and label its scope; no paid search service or full-catalog download per keystroke.

## Phased implementation, after approval only

### 0. Confirm budget/account and permission baseline

Check Spark/no billing, current rules, region, auth provider/authorized domains and existing account UID in Firebase Console. Retain the account; repair missing onboarding records idempotently instead of recreating it. Confirm whether that account should be the first admin. No account migration, data import, deletion or Cloud provisioning. Establish quota stop conditions and preserve the existing app until tested.

### 1. Secure accounts and seller-only dashboard

Build global session/access loading, email verification, login/logout/reset password and resumable onboarding. Free buyer registration is available, but browsing/contact requires no account. Seller registration creates an application; pending sellers can complete it and see status, not manage products. Approved sellers reach `/wholesaler`; buyers and anonymous users cannot. Listing entry points go through auth → verified application/approval → profile → Add Product. Never claim registration failed merely because its account already exists after a profile-write failure.

Deploy emulator-tested private-account/access/application rules before enabling these writes. Preserve the owner's existing UID and password.

### 2. Shared seller drafts and bounded images

Replace business localStorage with owner-owned Firestore profiles, products and photo documents. Keep the forms/grid, add edit and confirmed withdrawal/delete, retries and honest saved/pending/error states. Normalize separate phone/WhatsApp numbers; record intentional public-contact consent. Add MP/Gujarat/Rajasthan city/state choices. No automatic publication and no Cloud Storage setup.

### 3. Minimal owner approval and public catalog

Add protected `/admin` with seller/product review queues, approve/reject reason and suspend/withdraw controls. Publish reviewed business/contact fields and product/photos atomically. Seller edits are new pending versions; the last approved snapshot stays visible until replaced or withdrawn, with that behavior clearly shown. Contact-profile edits also require review, preventing unreviewed number changes from going public. Fix missing-price copy, correct contact destinations and “Continue in WhatsApp” wording. No stored inquiry messaging system.

### 4. Launch and cost gate

Add URL-backed regional/category/search/page filters, bounded requests and quota-error messaging. Fix mobile labels/filter overflow/dialog scrolling, upload keyboard access, image fallbacks and font loading. Remove fake statistics and verification claims; “Approved for listing” is not a guarantee of quality. Preserve free registration, 0% launch commission and off-platform deals.

Run retained emulator tests for anonymous/buyer/pending/seller/admin permissions, cross-seller denial, owner/status tampering, image limits, approved-only publication, withdrawal and suspension. Exercise retained-account login, profile-write recovery, two-seller isolation, desktop/mobile discovery and contact links. Use emulators for new test accounts wherever possible. Review Firebase quotas before launch. Separately request approval to pause unused Cloud only after dependencies and rollback are verified.

## Approval boundary

Only the plan and project memory were updated during planning; application code, rules, accounts and services remain unchanged. Implementation requires owner approval of this Firebase Spark architecture, the bounded-photo compromise and manual seller/product approval. Exact admin UID and billing settings must be confirmed before role bootstrap. Cloud pause is a separate approval; no deletion or billing upgrade is authorized.