# Shadiwala: existing-app audit and MVP plan

## Scope and confidence

Reviewed business source, routes, integrations/storage, migration, shared UI references, config, tests and logs. No app/service/data changes. Latest log: **build OK**, not journey verification.

**Limitations:** Cloud queries failed because its pooler was unavailable. Basic security scan did not complete; deep scanning was unavailable outside the editor. Firebase records/rules, deployed Cloud policies/grants/auth/storage remain unverified. No accounts created or messages sent. Mobile findings are source-based, not browser-certified. This is not a clean security result.

## 1. Existing app and journeys

| Route | Purpose and implementation |
|---|---|
| `/` | Header, HeroSection, FeaturesSection, CategoriesSection, CTASection, Footer. Category cards link to filtered products. |
| `/products` | Search, category/city filters, responsive ProductCard grid, WhatsApp/call and InquiryModal; reads browser-local products. |
| `/auth` | Firebase email/password login/signup; signup writes a Firestore user document. Auth listener redirects signed-in users to dashboard. |
| `/wholesaler` | Profile, Add Product and My Products tabs; **no authentication guard**. |
| `*` | 404 and home link. |

Forms: ProductForm/WholesalerProfileForm; Radix/shadcn fields, tabs, dialogs/toasts. Other UI library files are not business features. No buyer signup or product/supplier detail/directory journey.

Buyer: homepage/category → local catalog/filters → external contact, without registration.
Seller: header List Products → auth → Profile → save → My Products → Add Product. Homepage listing buttons/footer instead bypass auth. Signup does not open Add Product directly. No logout/recovery/account-aware navigation.

## 2. Authentication and persistence conflicts

- **Firebase Auth:** login/signup/display-name update and auth listener, only on Auth.tsx. Dashboard never checks this identity.
- **Firestore:** signup writes `users/{uid}` with email, fullName, wholesaler userType and timestamps. No profile reads/product storage. Successful writes/rules unverified.
- **Lovable Cloud:** generated client/types and profiles migration; no business-page usage. Profiles reference Cloud auth users, not Firebase users. No identity bridge.
- **localStorage:** `shadiwala_products` and one `shadiwala_wholesaler`; browser/origin-specific, not account-owned.

**Launch blocker:** other buyers/devices cannot see a seller's listings. Preview/published origins have separate stores; accounts sharing a browser share the profile/data. Clearing storage loses listings.

Signup creates the Firebase account before display-name/Firestore updates; the listener may redirect before completion. Partial onboarding is a source-confirmed risk, not a reproduced failure.

## 3. Product/profile/contact implementation

- Creation supports multiple products, required name/image/category and optional price. Category conflicts with the original optional-category brief. Negative/infinite numeric prices pass validation.
- Images are base64 FileReader data in localStorage, not hosted files. 5 MB input limit, no compression/type/decode/quota handling; large uploads can exhaust storage.
- Add/delete wired; updateProduct has no edit UI. View opens the general catalog; delete has no confirmation.
- Profiles store name/phone/city/WhatsApp, regenerate ID on save and infer ownership by phone. Copied product contacts become stale; changing phone can hide old listings.
- Search: case-insensitive name/seller; exact category/city. Only category is URL-backed; clearing its parameter does not reliably reset state. No state filter/pagination; no MP city options.
- Call/WhatsApp links and encoded messages are implemented, but use product phone instead of separate WhatsApp; hardcoded 91 needs normalization.
- Inquiry validates buyer name/phone/message, opens WhatsApp, saves/delivers nothing. Buyer must send there. “Inquiry Sent!” is premature; popup failure unhandled; default message cleared after submit. External delivery not tested.

## 4. Mobile, accessibility and states

Present: responsive 1–4-column grid, homepage/footer/mobile menu, labeled fields, alt text, focus/dialog primitives, auth busy buttons, validation/empty states.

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

**High:** unknown live access rules, shared local profile/phone ownership/stale contacts, partial signup, missing logout/recovery. Test anonymous/owner/other-account access.

**Medium:** client-only validation/uploads and unsupported claims. Enforce fields, finite non-negative prices, image limits and owner writes; use factual copy.

Migration file declares RLS and owner-only profiles SELECT/INSERT/UPDATE; deployed protection is unverified. SECURITY DEFINER signup function lacks pinned search_path in the file; inspect live definition/grants. Cloud profile defaults to buyer; Firebase always writes wholesaler.

Keep public seller contacts separate from private profiles. Firebase exposure or safe restriction could not be confirmed.

## 6. Incomplete/placeholder functionality

- Hardcoded **500+ wholesalers, 10K+ products, 50+ cities** are not data-derived. “India's #1,” “fastest growing,” “thousands” and all-sellers-verified claims lack evidence/implementation.
- No reviews/testimonials or fake-review section found.
- Hero uses text placeholder tiles; categories use emoji. Social image/Twitter identity and README retain template content.
- No demo seeding remains; old browser records may remain. Do not assume all records are demos or delete them.
- Two toast systems; unused business-data QueryClient and template App.css. Low-priority cleanup only.
- Only test is true-equals-true; no meaningful business/security coverage.
- No payments/orders/wallets/subscriptions/logistics found. Keep them out.

## 7. Recommended architecture: ONE backend

**Use Lovable Cloud auth/database/image storage**, retaining React 18/Vite, React Router, Tailwind and design. Already provisioned; no new service/server. Recommendation only, no migration now.

```text
Existing React app
  Public catalog → published products + public seller business contacts
  Free buyer/seller registration → Lovable Cloud Auth
  Seller dashboard → owner-restricted records + image uploads
  Contact → WhatsApp / phone; all deals stay off-platform
```

### Technical details and transition

Keep private profiles owner-only; separate public seller records and owner-linked products. Use minimal protected role mapping for seller authorization, not editable profile privileges. Public catalog reads; owner-only listing/image mutations; buyer emails/details private. Publish only intentional product media/business contacts. Read current seller contacts rather than copied snapshots.

Use existing query library, indexed filters, pagination and compressed hosted images. No business localStorage, messaging database, realtime or AI.

Cloud has usage-based costs/allowances, not guaranteed zero cost. Verify actual workspace allowance/usage and agree a spending boundary; no paid APIs/SMS OTP or silently added billing.

Before replacing Firebase, inspect actual users/data and supported credential transfer. Never assume password compatibility/recreate users silently. Obtain approval for recovery/activation if needed. Preserve Firebase/local data and rollback until validated cutover; browser imports need owner review because their identity is untrusted.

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
