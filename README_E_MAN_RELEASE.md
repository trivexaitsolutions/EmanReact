# E-MAN Frontend — navigation / OTP / worker dashboard update
Release: 17 Dec 2026

## Implemented in frontend
- Android Back: home exit confirmation, role-specific dashboard fallback for Active Booking, History, Profile, Wallet, Active Duty, Duty In Progress, Cancelled Duty, and Rating. Booking step Back now opens the correct earlier step (4-step worker-selection flow included).
- Prevent push-notification *receipt* from forcibly redirecting the worker; navigation occurs when notification is tapped. Do not change duty/availability state on navigation.
- Customer Login: Phone/Email -> Send OTP -> a separate verification step with OTP input, disabled Resend OTP and 60-second timer, then Submit. Changing identifier goes back to entry step.
- Customer Signup: existing required registration information -> Send OTP -> same independent verification step, timer and Resend. Successful verification follows the existing backend login/registration response.
- Worker Dashboard active job/pool: lightweight one-tap CTA (Continue Work / View Pool), old three-second hold retained ONLY for workers who are not yet active; new work options visually disabled while active. Hindi and Marathi labels included.
- Current payment recovery no longer silently suggests it is safe to pay again after ambiguous gateway return; advises checking booking status.

## Not implemented (backend source missing)
- Admin setting: choose default Field Agent/Mitra or enter direct phone number for Worker Login support calls. Mobile login still calls the existing POST /worker/support-contact/available endpoint. Backend must change this endpoint to resolve the configured default rather than an arbitrarily available Mitra. See DEFAULT_MITRA_BACKEND_PENDING.md.

## Apply / Run
1. Backup the existing React Native app folder and use this updated release as frontend source. Do not overwrite your real .env or Firebase credentials with other projects' values.
2. Keep or recreate local .env from .env.example. This ZIP deliberately omits the current .env file; preserve your own values locally.
3. Run npm ci, then npx expo start --clear, or rebuild your installed Expo Dev Client/APK as appropriate.
4. Run local source tests: node --test tests/*.test.cjs
5. Test Android hardware Back in worker pool/duty, dashboard tabs, booking with and without customer-select, payment success/return, rating, and login + registration OTP resend on a real device.
6. Do not deploy directly to live production before doing a full booking + Razorpay test and checking that the server enforces OTP rate limiting and payment idempotency.

## Verification
- 24 existing/new source-oriented Node tests passed in the assistant's environment.
- All TypeScript/TSX files were checked for parser errors (none found).
- Device, server API, end-to-end payment, and full typecheck/build were NOT run in this environment.
- No database, Prisma schema or backend code was changed.
