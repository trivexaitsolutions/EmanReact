# Default Mitra contact — backend implementation still needed

The uploaded EmanReact.zip contains only the React Native frontend; there is no backend/admin source. Do NOT assume this feature is already live.

## Required admin setting
Admin > Settings > Worker Login Support Contact:
- Mode A: Select an existing Mitra/Field Agent (persist selected ID and resolve current valid phone server-side).
- Mode B: Manually enter a phone number (validate E.164 or supported local format).
- Only one mode active at a time. Admin can save/update; sensitive changes need Admin authentication, CSRF for browser forms, audit logging.
- If selected Mitra is inactive/missing, return configured-contact-unavailable rather than calling an arbitrary agent (unless product owner approves a fallback).

## Required worker-login API behavior
Existing frontend uses POST /worker/support-contact/available before login.
Change its backend handler to return {success:true, contact:{phone:"<valid dialable number>"}} from the admin setting, NOT a random/nearest available Mitra. Do not expose unrelated personal data or require auth for this one contact endpoint. Rate-limit anonymous requests to limit scraping. If no setting exists return success:false with a clear code.

## Files needed
Latest Node/Express backend ZIP (including admin routes/controllers/views and Prisma schema) plus schema/migration state. Do not send .env, actual keys, passwords or production SQL personal data. Once available this can be implemented as a concrete database change and admin UI patch.
