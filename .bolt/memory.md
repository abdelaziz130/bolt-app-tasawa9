# Project memory

## Product intent & audience

- Multi-vendor marketplace "تسوق-Tasawa9" (Arabic UI); buyers browse products, merchants create stores and publish products, admins manage platform settings and KYC approvals.
- Platform-wide KYC governs merchant onboarding via a 3-state mode: `mandatory` (إجباري), `optional` (اختياري), `disabled` (إيقاف), stored as `platform_settings.kyc_mode`.
- Super Admin KYC workflow spans the admin dashboard (`/admin`), a KYC requests review page, and a user management drawer.

## Brand personality & voice

- Arabic-language interface; merchant-facing copy uses formal Arabic terms (e.g. تاجر موثّق for verified badge).
- Admin UI labels: "خيارات الموقع" (platform settings), "طلبات التوثيق" (KYC requests), "التحقق من الحساب" (verify/approve button).

## Visual design & UX direction

- Verified Merchant badge (تاجر موثّق, blue/green verification mark) rendered on public store profiles only.
- When KYC mode is `mandatory` and merchant isn't approved: merchant area redirects to verification page, Add Product disabled with link to complete verification. When `disabled`: all KYC submission UI hidden (including Header account menu).
- Admin dashboard opens with a "خيارات الموقع" section: three labeled mode cards (إيقاف/اختياري/إجباري) each with a one-line explanation; spinner during save, checkmark marks active mode.
- Shared KYC document viewer component: ID front, ID back, selfie shown large with "تكبير" hint; click opens full-screen lightbox on dark background, Escape/click to close. Used by both KYC requests page and user drawer.
- Approve flow: large prominent green "التحقق من الحساب" button with ring highlight directly below the images; reject (with reason field) placed below it as secondary action.

## Decisions, constraints & rationale

- Stack: Vite + React, Supabase (DB with RLS), Tailwind, lucide-react; `@/` path alias; KYC types/settings helper in data layer (`getPlatformSettings`, `KycMode`).
- Publishing rule enforced client-side (guards) and server-side (RLS on `products` and `stores`): insert allowed if mode is optional/disabled, or mandatory + merchant `kyc_status === 'approved'`. Store-creation RLS mirrors this rule (was originally hard-required, fixed).
- KYC mode controller exists in two places (dashboard + settings page) writing to the same `platform_settings.kyc_mode` for instant updates.
- Admin approves by setting `kyc_status` to `'approved'`; this immediately grants the public badge and unblocks publishing in mandatory mode.
- Verified badge depends only on `kyc_status === 'approved'`, never on `kyc_mode`; exposed via a safe server-side function to avoid leaking merchant profile data publicly.
- KYC documents (`id_card_front_url`, `id_card_back_url`, `selfie_url`) rendered only in admin context; public store page uses a server-side helper for badge visibility.
- Role upgrade to merchant must not depend on KYC approval in optional/disabled modes.

## Open questions & assumptions

- Admin self-testing of the new zoom/lightbox and mode toggle in preview not yet verified (no browser at build time).
- Assumes admins can switch `kyc_mode` from admin UI; legacy `is_kyc_required` boolean migration path unconfirmed.
- Badge styling/exact placement on store profile may need design refinement.