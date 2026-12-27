# Shadiwala: existing-app audit and MVP plan

## Scope and confidence

This is an in-place improvement plan, not a rebuild. No application code, integrations, database data, migrations or published app changes were made.

Evidence: route definitions, all business-facing pages/components, persistence helpers, integration setup, migration SQL, shared UI references, configuration, tests and available build/server logs. The latest build log reports **build OK**; that does not establish that user journeys work.

**Limits:** the live Lovable Cloud read query failed because its connection pooler was unavailable. The basic security scan did not complete; the deep scan could not run outside the Lovable editor. Firebase records, deployed Firestore rules, provider settings, live database grants/policies and storage configuration remain unverified. No accounts were created, messages sent or data modified. Mobile findings below are source-based, not browser-certified. Do not interpret this as a clean security result.

## 1. Existing routes, components and journeys

| Route | Implemented purpose | Confirmed behavior in source |
|---|---|---|
| `/` | Homepage | Header, HeroSection, FeaturesSection, CategoriesSection, CTASection and Footer. Category cards link to filtered products. |
| `/products` | Buyer discovery | Search, category/city filters, responsive ProductCard grid, WhatsApp/call buttons and InquiryModal. Reads browser-local products only. |
| `/auth` | Wholesaler login/signup | Firebase email/password calls; signup writes a Firestore user document. Auth listener redirects signed-in users to `/wholesaler`. |
| `/wholesaler` | Seller dashboard | Profile, Add Product and My Products tabs. No authentication or authorization guard. |
| `*` | Not found | 404 message and home link. |

Supporting components: ProductForm and WholesalerProfileForm provide local validation; reusable Radix/shadcn controls provide buttons, fields, tabs, dialogs and toasts. There is no separate product detail, supplier directory/detail or buyer registration journey. Much of the shared UI library is not used by these journeys; its presence is not an implemented feature.

**Buyer journey:** homepage/category → products → local filtering → contact seller externally. Browsing/contact do not require registration.

**Seller journey:** header List Products/For Wholesalers → auth → dashboard Profile tab → save profile → My Products tab → Add Product. Homepage List Your Products, Start Listing Free and footer For Wholesalers instead go directly to the unguarded dashboard. Signup does not land directly on Add Product. There is no logout, password-reset or account-aware navigation.

## 2. Authentication and persistence overlap

| System | Actual application usage | Gap |
|---|---|---|
| Firebase Authentication | Login, account creation, display-name update and auth listener in Auth.tsx | Only the auth page observes the session; dashboard actions do not. |
| Firebase Firestore | Signup writes `users/{uid}` with email, fullName, wholesaler userType and timestamps | No profile reads or product storage; every signup is a wholesaler. Actual writes/rules not verified. |
| Lovable Cloud | Generated client/types and one profiles migration are present | No business-page import/use of the client was found. Migration links profiles to Cloud auth users, not Firebase users. |
| localStorage | `shadiwala_products` and a single `shadiwala_wholesaler` | Business data belongs to a browser/origin, not an account or shared marketplace. |

Firebase sessions have no implemented identity bridge to Lovable Cloud. The generated Cloud client's session-storage configuration does not mean the app currently authenticates with it.

**Critical consequence:** a listing on one browser/device does not become discoverable by another buyer. Preview and published origins have separate local data. Multiple accounts sharing a browser share one seller profile and product store; the profile is not tied to a Firebase UID. Clearing browser storage loses listings.

Signup creates the Firebase account before updating its name and writing Firestore. The auth listener can redirect before those later operations complete. Partial signup/profile failures are therefore a source-confirmed risk, not a reproduced failure.

## 3. Product, profile and contact functionality

- **Creation:** name and image required; optional price; category currently required despite the original optional-category brief. Multiple products supported. Optional price rejects NaN but accepts negative and non-finite numeric strings.
- **Images:** FileReader creates base64 data URLs stored inside localStorage, not an image service. Size check is 5 MB per original file; no compression, actual type verification, decode-error handling or storage-quota handling. A single large image can exhaust the browser's storage budget.
- **Management:** creation/deletion are wired. `updateProduct` exists but has no edit UI/caller. View opens the general products page, not that item. Deletion has no confirmation.
- **Profiles:** business name, Indian phone, city and optional different WhatsApp number. Saving generates a new profile ID each time. Product ownership is inferred from phone number, not account identity. Products copy seller contact details; changing the profile leaves old cards stale, and changing the phone can hide old products from My Products.
- **Search/filter:** case-insensitive product/seller-name substring search; exact category/city matches. Only category is URL-backed; clearing its URL parameter via navigation does not reliably reset state. Search/city disappear on reload. No state filter or pagination. City options include Surat, Ahmedabad and Jaipur, but no Madhya Pradesh city.
- **Contact:** product and inquiry handlers construct WhatsApp URLs with encoded messages; calls construct `tel:` links. Both use the product's phone, ignoring the separate WhatsApp number saved in the profile. Hardcoded `91` prefixes require consistent normalization.
- **Inquiry:** validates buyer name, Indian phone and message, then opens a prefilled WhatsApp conversation. It is not saved or delivered by Shadiwala; the buyer must send it in WhatsApp. “Inquiry Sent!” is premature and popup failure is not handled. After submission the default message becomes blank. External delivery/dialing was not tested.

## 4. Mobile, accessibility and UI/UX

**Existing strengths:** responsive 1/2/3/4-column product grid, responsive homepage/footer sections, mobile menu, labeled main text fields, image alt text, focus styles, accessible dialog primitives, auth busy buttons, validation messages and useful empty-list states.

**Confirmed source issues:**

- Mobile dashboard labels are hidden below `sm`, leaving icon-only tabs without supplied accessible names. Menu toggle, remove-image and view/delete buttons also lack accessible names; menu toggle has no expanded state.
- Search and select controls lack explicit associated accessible labels. Errors are not linked with aria-describedby/aria-invalid. Hidden file input/upload interaction needs a keyboard-accessible trigger.
- Filters use fixed widths totalling 312 px with their gap, while the container reserves 64 px. Overflow is likely on small phones. The centered inquiry dialog has no explicit maximum height/scroll strategy; keyboard/small-screen clipping needs testing.
- Product/profile storage reads and writes have no error handling; malformed JSON or quota failures can break the journey. There is no application error boundary, image fallback or product-loading distinction.
- Auth shows raw provider errors and has no separate initial session-loading state. Delete is immediate; post-add flow remains on Add Product.
- Footer category labels look clickable but have no links/actions; contact phone/email are plain text.
- All pages are statically imported, including the Firebase auth page. Route-level loading could reduce homepage dependency weight without a redesign.

Server logs confirm the Google Fonts CSS import is dropped because it follows Tailwind statements. This is a real asset-loading issue; the earlier CDN preconnect alone does not fix it.

## 5. Security and launch risks

| Priority | Finding | Required treatment |
|---|---|---|
| Critical | Unauthenticated dashboard and browser-controlled ownership | Guard seller UI and enforce ownership in the backend; browser checks alone are insufficient. |
| Critical | No shared, account-owned catalog | Persist products and seller records centrally before calling this a usable marketplace. |
| High | Firebase access rules and live Cloud policies/grants unknown | Inspect deployed rules/settings and test anonymous, owner and other-account access before release. |
| High | One shared local profile; phone-based ownership and copied contacts | Use authenticated owner IDs and authoritative seller contact records. |
| High | Partial signup and missing account recovery/logout | Finish onboarding reliably and provide recovery/session handling. |
| Medium | Client-only validation and unsafe upload assumptions | Enforce allowed fields, finite non-negative prices, image type/size and owner-specific storage writes server-side. |
| Medium | Unsupported verification and scale claims | Replace claims with factual launch copy; do not add a verification system to justify them. |

The checked-in Cloud migration declares owner-only profiles SELECT/INSERT/UPDATE policies and RLS; **these are file evidence, not verified deployed protection**. Its SECURITY DEFINER signup function lacks a pinned search_path in that file. Review its live definition, execute grants and trigger settings before using it. It also defaults new profiles to buyer, unlike Firebase signup's wholesaler value.

Do not make the existing private profiles table publicly readable to expose sellers. Public seller business contacts should be explicitly published, separate from private buyer/account information. No evidence establishes that Firebase private data is publicly exposed, nor that it is safely restricted.

## 6. Placeholder and incomplete functionality

- Hardcoded **500+ wholesalers, 10K+ products, 50+ cities** are not calculated from data. “India's #1,” “fastest growing,” “thousands,” “Verified Sellers” and “all wholesalers verified” lack supporting implementation/evidence.
- No reviews/testimonials implementation was found; no fake review section was identified.
- Hero imagery is text-only placeholder tiles; category imagery is emoji. Social preview images and Twitter identity still reference Lovable. README contains template project placeholders.
- No demo seeding remains in current source. Old demo records could remain in individual browsers; do not delete any records during this audit or assume all existing products are demos.
- Two toast systems are mounted; QueryClient is present but unused for business data; App.css is unused template styling. These are lower-priority cleanup opportunities, not reasons to rebuild.
- The sole test asserts true equals true; there are no meaningful tests for signup, ownership, listing, filters or contact behavior.
- No payments, orders, subscriptions, wallets or logistics implementation was found. Keep them out.

## 7. Recommended architecture: one backend

**Recommend Lovable Cloud for authentication, database and image storage**, retaining React 18, Vite, React Router, Tailwind and the existing visual design. It is already provisioned and avoids adding another service or custom server. This is a recommendation only; nothing is migrated now.

```text
Existing React app
  ├─ Public catalog → published products + public seller business details
  ├─ Free buyer/seller registration → Lovable Cloud Auth
  ├─ Seller dashboard → owner-restricted records and image uploads
  └─ Contact → WhatsApp / phone; deals remain off-platform
```

### Technical details

- Keep private account profiles owner-only. Add public seller business records, products referencing their seller, and a minimal separately protected account-role mapping only where needed to authorize listing. Do not trust an editable profile role for elevated privileges.
- Product records contain the existing name, optional indicative price/category, image path and owner/seller relationship. Seller records supply current public phone/WhatsApp/city/state rather than duplicated contact snapshots.
- Published catalog reads may be anonymous; buyer details and account emails remain private. Only owners may create/update/delete their records and upload/replace/delete images in their own storage paths. Public catalog images must contain only deliberately published product media.
- Use the existing query library for shared catalog reads, simple indexed filters and bounded pagination. Store business data in Cloud, never localStorage; auth session persistence is a separate concern.
- Retain WhatsApp inquiry composition without a message database, paid messaging API or delivery claim. No realtime, AI, custom server, checkout or commission engine.

**Cost:** minimize image bytes, storage, query volume and unnecessary services. Lovable Cloud has usage-based costs and a documented monthly allowance; this does not guarantee permanent zero cost. Verify this workspace's allowance/usage and set an agreed spending boundary before rollout. Avoid paid APIs, SMS OTP and new paid services. If the available allowance cannot support launch, pause for a cost decision rather than silently introducing billing.

**Migration caveat:** existing Firebase users must not be locked out or silently recreated. First inspect actual account counts, supported transfer options and both systems' data. If credentials cannot be carried safely, obtain approval for an explicit account-recovery/activation transition. Never assume password compatibility. Retain existing services/data until the transition and rollback path are verified; remove Firebase usage only after a successful approved cutover. Browser-local records require explicit owner review/import because their identity is untrusted.

## 8. Prioritized implementation phases

### Phase 0 — Verify and safeguard before changes

Inspect live Firebase rules/users, Cloud schema/RLS/grants/auth settings/storage and relevant local data. Establish costs, protected backups and an approved identity/data transition with rollback. Do not clear browser data, remove Firebase or change the live backend before this gate passes.

### Phase 1 — Secure, consistent accounts and onboarding

Implement one Cloud session model with free buyer/wholesaler registration, seller route guards, backend authorization, logout and password recovery. Unify listing entry points: auth → complete seller profile → Add Product. Preserve public browsing/contact. Safely transition existing users only under the approved approach.

Acceptance: anonymous users cannot mutate seller data; buyer accounts cannot use seller-only actions; seller A cannot change seller B's records; onboarding waits for profile completion and handles confirmation/errors.

### Phase 2 — Shared catalog and images

Connect existing forms/grid to account-owned Cloud records and storage. Add edit, confirm-delete, finite price/image validation, clear upload/save errors and controlled import of real existing listings. Use current seller contact details everywhere.

Acceptance: a seller's product is visible in another browser; only its owner can edit/delete it; records survive reload/device changes; failed uploads/saves never report success.

### Phase 3 — Western India discovery and reliable contact

Support Madhya Pradesh, Gujarat and Rajasthan with appropriate cities/state filtering. Make search/category/city/state state shareable, add simple pagination and reset. Use the separate WhatsApp number with phone fallback; normalize numbers and preserve prefilled inquiry behavior. Correct empty-price and inquiry status copy. Repair footer links.

Acceptance: filters survive navigation/reload and combine correctly; separate WhatsApp/call destinations are correct; inquiry still requires the buyer to send in WhatsApp.

### Phase 4 — MVP launch quality gate

Fix small-screen overflow, accessible control names, upload keyboard access, field-error associations, dialog scrolling, loading/error/image states and dropped font loading. Replace unsupported stats/verification claims with honest regional launch copy, free registration, 0% launch commission and off-platform deal terms. Use no unverified reviews.

Add meaningful rule tests and browser journeys; run security/dependency checks in an available environment. Test two sellers, a buyer and an anonymous visitor across desktop/mobile. Release only after approved migration, access tests, shared catalog and contact checks pass. Preserve existing working features and design throughout.

## Explicitly excluded

Payments, wallets, subscriptions, paid APIs, commission accounting, logistics, complex orders, in-app chat, AI, verification programs, new admin systems and rebuilding from scratch. No implementation starts until approval.