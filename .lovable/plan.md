# Shadiwala: existing-app audit and MVP plan

## Scope and confidence

Read-only review of business pages/components, routes, integration/storage helpers, migration, shared UI references, configuration, tests and logs. No application, integration or live-data changes. Latest build log: **build OK**, not proof of working journeys.

**Limitations:** Cloud queries failed because its pooler was unavailable. Basic security scan did not complete; deep scanning was unavailable outside the editor. Firebase records/rules, deployed Cloud policies/grants/auth/storage remain unverified. No accounts created or messages sent. Mobile findings are source-based, not browser-certified. This is not a clean security result.

## 1. Existing app and journeys

| Route | Purpose and implementation |
|---|---|
| `/` | Header, HeroSection, FeaturesSection, CategoriesSection, CTASection, Footer. Category cards link to filtered products. |
| `/products` | Search, category/city filters, responsive ProductCard grid, WhatsApp/call and InquiryModal; reads browser-local products. |
| `/auth` | Firebase email/password login/signup; signup writes a Firestore user document. Auth listener redirects signed-in users to dashboard. |
| `/wholesaler` | Profile, Add Product and My Products tabs; **no authentication guard**. |
| `*` | 404 and home link. |

Forms: ProductForm, WholesalerProfileForm. Shared controls: Radix/shadcn inputs, selects, tabs, dialogs, buttons and toasts; other library files are not business features. No buyer registration, product-detail or supplier-detail/directory journey.

Buyer: homepage/category → local catalog/filters → external contact, without registration.
Seller: header List Products → auth → Profile → save → My Products → Add Product. Homepage listing buttons/footer instead bypass auth. Signup does not open Add Product directly. No logout/recovery/account-aware navigation.

## 2. Authentication and persistence conflicts

- **Firebase Auth:** login/signup/display-name update and auth listener, only on Auth.tsx. Dashboard never checks this identity.
- **Firestore:** signup writes `users/{uid}` with email, fullName, wholesaler userType and timestamps. No profile reads/product storage. Successful writes/rules unverified.
- **Lovable Cloud:** generated client/types and profiles migration; no business-page usage. Profiles reference Cloud auth users, not Firebase users. No identity bridge.
- **localStorage:** `shadiwala_products` and one `shadiwala_wholesaler`; browser/origin-specific, not account-owned.

**Launch blocker:** other buyers/devices cannot see a seller's listings. Preview/published origins have separate stores; accounts sharing a browser share the profile/data. Clearing storage loses listings.

Signup creates the Firebase account before display-name/Firestore updates; the listener may redirect before completion. Partial onboarding is a source-confirmed risk, not a reproduced failure.

## 3. Products, profiles, search and contact

- **Creation:** name/image required, price optional, category currently required despite the original optional-category brief. Multiple products supported. Price validation rejects NaN but permits negatives and non-finite numeric strings.
- **Images:** FileReader base64 data URLs go into localStorage, not hosted storage. Original file limit is 5 MB; no compression, actual type/decode validation or quota-error handling. One large image can exhaust local storage.
- **Management:** add/delete wired; `updateProduct` has no editing UI/caller. View opens the general catalog, not the item. Delete has no confirmation.
- **Profiles:** name, Indian phone, city, optional different WhatsApp. Saving regenerates the profile ID. Ownership is inferred from phone, not UID. Products copy contacts: profile updates leave stale cards; changing phone can hide old products from My Products.
- **Search:** case-insensitive name/seller-name substring; exact category/city. Only category is URL-backed; removing its URL parameter through navigation does not reliably reset state. Search/city disappear on reload. No state filter or pagination. City options include Surat, Ahmedabad, Jaipur, but no Madhya Pradesh city.
- **Contact:** encoded WhatsApp messages and `tel:` links are implemented. Both use product phone, ignoring the profile's separate WhatsApp number. Country code `91` is prepended without a common normalizer.
- **Inquiry:** validates name, Indian phone and message, then opens WhatsApp. Nothing is stored/delivered by Shadiwala; the buyer must press Send there. “Inquiry Sent!” is premature; popup failure is unhandled. Submission clears the default message. External delivery/dialing was not tested.

## 4. Mobile, accessibility and states

Present: responsive 1/2/3/4-column grid, homepage/footer layouts, mobile navigation, labeled text fields, image alt text, focus styles/dialog primitives, auth busy buttons, validation and empty states.

Source issues:
- Dashboard tab labels disappear on mobile. Those tabs, menu toggle, remove-image and view/delete buttons lack accessible names; toggle lacks expanded state.
- Search/select controls lack associated labels; errors lack aria-invalid/describedby. Hidden upload input needs keyboard-accessible activation.
- Fixed filter widths/gap total 312 px, plus 64 px container space: small-phone overflow likely. Inquiry dialog lacks height/scroll handling; keyboard clipping needs testing.
- No JSON/quota recovery, application error boundary, image fallback or distinct product loading state. Auth displays raw errors and lacks initial session loading.
- Footer categories look clickable but do nothing; contact phone/email are plain text.
- Pages, including Firebase auth, load eagerly. Lazy auth loading is a possible performance improvement.

Logs confirm Google Fonts import is dropped because it follows Tailwind statements. CDN preconnect does not fix it.

## 5. Security and key risks

**Critical:** unguarded dashboard/browser-controlled ownership; no shared account-owned catalog. Add session guards and backend ownership enforcement, not client checks alone.

**High:** deployed Firebase/Cloud access rules unknown; single shared local profile, phone ownership and copied contacts; partial signup and missing logout/recovery. Inspect rules and test anonymous/owner/other-account access before release.

**Medium:** client-only validation/upload assumptions; unsupported verification claims. Enforce allowed fields, finite non-negative prices, image limits and owner-scoped writes; use factual copy.

Migration file declares RLS and owner-only profiles SELECT/INSERT/UPDATE; deployed protection is unverified. SECURITY DEFINER signup function lacks pinned search_path in the file; inspect live definition/grants. Cloud profile defaults to buyer; Firebase always writes wholesaler.

Do not expose private profiles to publish seller contacts. Public business contacts must be deliberately published separately from private buyer/account data. Neither Firebase exposure nor safe restriction was confirmed.

## 6. Incomplete/placeholder functionality

- Hardcoded **500+ wholesalers, 10K+ products, 50+ cities** are not data-derived. “India's #1,” “fastest growing,” “thousands” and all-sellers-verified claims lack evidence/implementation.
- No reviews/testimonials or fake-review section found.
- Hero uses text placeholder tiles; categories use emoji. Social image/Twitter identity and README retain template content.
- No demo seeding remains; old browser records may remain. Do not assume all records are demos or delete them.
- Two toast systems; unused business-data QueryClient and template App.css. Low-priority cleanup only.
- Only test is true-equals-true; no meaningful business/security coverage.
- No payments/orders/wallets/subscriptions/logistics found. Keep them out.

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

Keep private profiles owner-only. Separate public seller business records and owner-linked products; minimal protected account-role mapping only where listing authorization needs it. Never trust editable profile roles for elevated access; no admin system.

Retain product fields with optional indicative price/category and image path. Read current phone/WhatsApp/city/state from seller records, not copied snapshots. Allow public catalog reads; keep buyer details/emails private. Owner-only listing/image mutations; public images only deliberately published product media.

Use existing query library, indexed filters and bounded pagination. Persist business data in Cloud, not localStorage; auth session storage is separate. Keep WhatsApp inquiry composition without messaging database, paid API, realtime or AI.

**Cost:** compress images, bound queries and avoid services/SMS OTP. Cloud has a documented allowance and usage-based costs, not guaranteed zero cost. Verify actual workspace allowance/usage and agree a spending boundary; pause for a decision if insufficient, never silently add billing.

**Migration gate:** inspect real Firebase users/data and supported credential transfer. Never assume password compatibility or silently recreate users. If unsupported, obtain approval for recovery/activation. Preserve Firebase/local data until approved transition and rollback are verified. Local imports need owner review because identity is untrusted. Replace working login only after its replacement is validated.

## 8. Prioritized implementation plan

### Phase 0 — Verify and safeguard
Inspect Firebase rules/users and Cloud schema/RLS/grants/auth/storage; establish costs, backups, approved identity/data transition and rollback. No deletions or live changes before this gate.

### Phase 1 — Accounts and secure onboarding
One Cloud session model, free buyer/seller registration, backend authorization and seller guards, logout/recovery. All listing links: auth → complete profile → Add Product. Preserve public discovery/contact; approved account transition only.

Acceptance: anonymous/buyer accounts cannot mutate seller data; seller A cannot change seller B's data; confirmation/partial failures handled; onboarding completes before listing.

### Phase 2 — Shared catalog/images
Connect existing forms/grid to owner-owned Cloud records/storage. Add edit, confirm-delete, finite price/image validation, upload/save errors, controlled existing-listing import and authoritative contacts.

Acceptance: another browser sees listings; only owners edit/delete; data survives reload/device changes; failed saves never report success.

### Phase 3 — Regional discovery/contact
Madhya Pradesh, Gujarat, Rajasthan cities/state filters; shareable search/filter state, reset/pagination. Separate WhatsApp with phone fallback/normalization; preserve inquiry composition, fix status/empty-price copy/footer links.

Acceptance: filters combine/persist; phone/WhatsApp destinations are correct; manual WhatsApp sending is clear.

### Phase 4 — Launch quality gate
Fix mobile/accessibility/upload/error/dialog/loading/image/font issues. Replace unsupported claims with factual regional copy, free registration, **0% launch commission** and off-platform deal terms. Add rule tests, desktop/mobile journeys and security/dependency checks. Test two sellers, a buyer and anonymous visitor. Release only after approved transition, ownership, shared-catalog and contact checks pass. Preserve working features/design.

## Excluded

Payments, wallets, subscriptions, paid APIs, commission engine, logistics, complex orders, in-app chat, AI, verification programs, new admin systems and rebuilding. **No implementation until approval.**
