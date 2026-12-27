# Shadiwala: existing-app audit and MVP plan

## Scope and confidence

This is an in-place improvement plan, not a rebuild. No application code, integrations, database data, migrations or published app changes were made.

Reviewed: route definitions, business pages/components, storage helpers, Firebase/Cloud setup, migration SQL, shared UI references, configuration, tests and available logs. Latest build log: **build OK**, which does not prove journeys work.

**Unverified:** live Cloud inspection failed because the database pooler was unavailable; the basic security scan did not complete; deep scanning was unavailable outside the Lovable editor. Firebase records/rules, deployed Cloud policies/grants, auth settings and storage settings remain unknown. No accounts were created or messages sent. Mobile findings are source-based, not browser-certified. This is not a clean security result.

## 1. Existing app and journeys

| Route | Purpose and implementation |
|---|---|
| `/` | Header, HeroSection, FeaturesSection, CategoriesSection, CTASection, Footer. Category cards link to filtered products. |
| `/products` | Search, category/city filters, responsive ProductCard grid, WhatsApp/call and InquiryModal; reads browser-local products. |
| `/auth` | Firebase email/password login/signup; signup writes a Firestore user document. Auth listener redirects signed-in users to dashboard. |
| `/wholesaler` | Profile, Add Product and My Products tabs; **no authentication guard**. |
| `*` | 404 and home link. |

ProductForm and WholesalerProfileForm handle local validation; Radix/shadcn controls supply fields, tabs, dialogs and toasts. Other UI-library files are largely unused, not implemented business features. No buyer registration, product-detail or supplier-detail/directory journey exists.

**Buyer:** homepage/category → products → local filters → external contact. No registration required.

**Seller:** header List Products → auth → dashboard Profile → save profile → My Products → Add Product. Homepage List Your Products, Start Listing Free and footer For Wholesalers instead bypass auth. Signup does not land directly on Add Product. No logout, password reset or account-aware navigation exists.

## 2. Authentication and persistence conflicts

| System | Confirmed source usage |
|---|---|
| Firebase Auth | Login, signup, display-name update and auth listener, only on Auth.tsx. Dashboard actions never check this identity. |
| Firestore | Signup writes `users/{uid}`: email, fullName, wholesaler userType and timestamps. No profile reads or product storage. Actual successful writes/rules unverified. |
| Lovable Cloud | Generated client/types and profiles migration exist; business pages do not use the client. Cloud profiles reference Cloud auth users, not Firebase users. |
| localStorage | `shadiwala_products` and a single `shadiwala_wholesaler`; business data is browser/origin-specific, not account-owned. |

There is no Firebase-to-Cloud identity bridge. The generated Cloud client's session persistence does not mean the app uses Cloud login.

**Launch blocker:** products added on one browser/device are not visible to other buyers. Preview/published origins have separate local data. Accounts sharing a browser share one profile/store; clearing storage loses listings.

Signup creates the Firebase account before updating its name and writing Firestore. The auth listener may redirect before those steps finish, allowing partial signup. This is a confirmed sequencing risk, not a reproduced failure.

## 3. Products, profiles, search and contact

- **Creation:** name/image required, price optional, category currently required despite the original optional-category brief. Multiple products supported. Price validation rejects NaN but permits negatives and non-finite numeric strings.
- **Images:** FileReader base64 data URLs go into localStorage, not hosted storage. Original file limit is 5 MB; no compression, actual type/decode validation or quota-error handling. One large image can exhaust local storage.
- **Management:** add/delete wired; `updateProduct` has no editing UI/caller. View opens the general catalog, not the item. Delete has no confirmation.
- **Profiles:** name, Indian phone, city, optional different WhatsApp. Saving regenerates the profile ID. Ownership is inferred from phone, not UID. Products copy contacts: profile updates leave stale cards; changing phone can hide old products from My Products.
- **Search:** case-insensitive name/seller-name substring; exact category/city. Only category is URL-backed; removing its URL parameter through navigation does not reliably reset state. Search/city disappear on reload. No state filter or pagination. City options include Surat, Ahmedabad, Jaipur, but no Madhya Pradesh city.
- **Contact:** encoded WhatsApp messages and `tel:` links are implemented. Both use product phone, ignoring the profile's separate WhatsApp number. Country code `91` is prepended without a common normalizer.
- **Inquiry:** validates name, Indian phone and message, then opens WhatsApp. Nothing is stored/delivered by Shadiwala; the buyer must press Send there. “Inquiry Sent!” is premature; popup failure is unhandled. Submission clears the default message. External delivery/dialing was not tested.

## 4. Mobile, accessibility and states

**Present:** responsive 1/2/3/4-column grid, responsive homepage/footer, mobile navigation, labeled main text fields, image alt text, focus styles, dialog primitives, auth busy buttons, validation and empty-list states.

**Confirmed source issues:**
- Dashboard labels disappear below `sm`, leaving unnamed icon tabs. Menu toggle, remove-image and view/delete buttons lack accessible names; menu toggle lacks expanded state.
- Search/select controls lack explicit associated accessible labels; errors lack aria-invalid/describedby associations. Hidden upload input needs keyboard-accessible activation.
- Filters total 312 px of fixed widths/gap while the container reserves 64 px: small-phone overflow is likely. Inquiry dialog lacks maximum-height/scroll handling; keyboard clipping requires browser testing.
- Storage JSON/quota failures have no recovery; no application error boundary, image fallback or distinct product loading state. Auth displays raw provider errors and lacks initial session-loading state.
- Footer category labels look clickable but do nothing; contact phone/email are plain text.
- All pages, including Firebase auth, are statically imported. Lazy auth loading is a possible low-risk performance improvement, not a redesign.

Server logs confirm the Google Fonts import is dropped because it follows Tailwind statements. Existing CDN preconnect does not fix this.

## 5. Security and key risks

| Priority | Confirmed gap / required action |
|---|---|
| Critical | Unguarded dashboard and browser-controlled ownership: add session guards **and backend ownership enforcement**. |
| Critical | No shared account-owned catalog: central persistence is necessary for a real marketplace. |
| High | Live Firebase/Cloud access rules unknown: inspect and test anonymous, owner and other-account access before release. |
| High | Shared local profile, phone ownership and copied contacts: use owner IDs and authoritative seller records. |
| High | Partial signup, no logout/recovery: reliable onboarding/session handling needed. |
| Medium | Client-only validation/uploads: enforce allowed fields, finite non-negative price, image limits and owner-scoped writes. |
| Medium | Unsupported verification/scale claims: replace with factual launch copy. |

The migration file declares RLS and owner-only profiles SELECT/INSERT/UPDATE policies; **deployed protection is unverified**. Its SECURITY DEFINER signup function lacks a pinned search_path in the file; inspect live definition/grants before use. Cloud signup defaults profiles to buyer, whereas Firebase signup always writes wholesaler.

Do not expose the private profiles table to publish seller contacts. Public business contact data must be deliberately published separately from private buyer/account details. Neither Firebase data exposure nor its safe restriction could be confirmed.

## 6. Incomplete and placeholder functionality

- Hardcoded **500+ wholesalers, 10K+ products, 50+ cities** are not calculated. “India's #1,” “fastest growing,” “thousands,” “Verified Sellers” and “all wholesalers verified” have no supporting implementation/evidence.
- No reviews/testimonials implementation or fake-review section was found.
- Hero visuals are text placeholder tiles; categories use emoji. Social images/Twitter identity still reference Lovable; README is template content.
- No demo seeding remains. Individual browsers may retain old demos; do not assume all records are demos or delete them.
- Two toast systems are mounted; QueryClient is unused for business data; App.css is unused boilerplate. Low-priority cleanup only.
- The only test asserts true equals true: no meaningful business/security tests.
- No payments/orders/wallets/subscriptions/logistics implementation found. Keep these out.

## 7. Recommended architecture: ONE backend

**Use Lovable Cloud for auth, database and image storage**, retaining React 18/Vite, React Router, Tailwind and existing design. Already provisioned; no new service/custom server required. Recommendation only: nothing is migrated now.

```text
Existing React app
  Public catalog → published products + public seller business contacts
  Free buyer/seller registration → Lovable Cloud Auth
  Seller dashboard → owner-restricted records + image uploads
  Contact → WhatsApp / phone; all deals stay off-platform
```

### Technical details

Keep private profiles owner-only. Use separate public seller records, products referencing sellers/owners, and a minimal protected account-role mapping where needed for listing authorization; never trust an editable profile for elevated privileges. No new admin system.

Store existing product fields with optional indicative price/category and image path. Read current phone/WhatsApp/city/state from the seller record, avoiding copied contacts. Public catalog reads can be anonymous; buyer details/emails remain private. Only owners may mutate listings or their image paths. Public images contain only deliberately published product media.

Use existing query library, indexed basic filters and bounded pagination. Business data lives in Cloud, not localStorage; auth-session persistence is separate. Keep WhatsApp inquiry composition without a messaging database, paid messaging API, realtime or AI.

**Cost:** minimize image bytes, query volume and services. Cloud has a documented allowance and usage-based costs, not guaranteed permanent zero cost. Verify the workspace's actual allowance/usage and agree a spending boundary before rollout. Avoid paid APIs/SMS OTP; if the allowance is insufficient, pause for a cost decision rather than silently adding billing.

**Migration gate:** inspect real Firebase users/data and supported credential-transfer options first. Never assume password compatibility or silently recreate accounts. If transfer is unsupported, obtain approval for account activation/recovery. Preserve Firebase and local data until an approved transition/rollback is verified. Browser-local imports need owner review because their identity is untrusted. Do not remove working Firebase login before its replacement is validated.

## 8. Prioritized implementation plan

### Phase 0 — Verify and safeguard

Inspect live Firebase rules/users and Cloud schema/RLS/grants/auth/storage. Establish costs, backups and an approved identity/data transition with rollback. Do not clear data, remove Firebase or change the live backend before this gate passes.

### Phase 1 — Consistent accounts and secure onboarding

One Cloud session model; free buyer/seller registration; seller guards and backend authorization; logout/recovery. Unify listing links: auth → complete seller profile → Add Product. Preserve anonymous discovery/contact. Transition existing users only through the approved approach.

**Acceptance:** anonymous/buyer accounts cannot mutate seller data; seller A cannot change seller B's data; signup handles confirmation and partial failures; listing navigation completes onboarding.

### Phase 2 — Shared catalog and hosted images

Connect existing forms/grid to owner-owned Cloud records/storage. Add edit, confirm-delete, price/image validation, upload/save errors and controlled import of real existing listings. Resolve current seller contacts centrally.

**Acceptance:** products visible in another browser; only owners edit/delete; reload/device changes preserve data; failed saves never report success.

### Phase 3 — Western India discovery and contact

Support Madhya Pradesh, Gujarat, Rajasthan cities/state filters; shareable search/filter state, reset and simple pagination. Correct separate WhatsApp destination/phone fallback and normalization. Preserve inquiry composition; correct empty-price/status copy and footer links.

**Acceptance:** filters combine and survive reload/navigation; phone and WhatsApp reach intended destinations; inquiry correctly explains manual sending.

### Phase 4 — Launch quality gate

Fix mobile overflow, accessible names/upload controls/error associations, dialog scrolling and loading/error/image states. Fix dropped font loading. Replace unsupported claims with factual regional launch copy, free registration, **0% launch commission** and off-platform deal terms.

Add rule tests and desktop/mobile journeys; run security/dependency checks in an available environment. Test two sellers, a buyer and an anonymous visitor. Release only after approved transition, ownership tests, shared catalog and contact checks pass. Preserve existing working features and design.

## Excluded

Payments, wallets, subscriptions, paid APIs, commission engine, logistics, complex orders, in-app chat, AI, verification programs, new admin systems and rebuilding. **No implementation until approval.**
