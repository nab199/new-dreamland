# Agent Notes

## Project Snapshot
- Dreamland College MIS is a Vite + React frontend with an Express/TypeScript backend.
- The app uses a local SQLite database in development and supports PostgreSQL/Supabase through `src/config/DatabaseConfig.ts`.
- Main areas:
  - admissions and registration
  - students and academic records
  - finance and payments
  - admin/staff management
  - notifications, backups, AI helpers, and reporting

## Authentication Architecture
- Authentication is back to local username/password with JWT sessions.
- Login state is stored in localStorage through `src/context/AuthContext.tsx`.
- The backend login flow is in `server.ts` and uses `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/me`, and `/api/auth/profile`.
- Demo accounts are seeded in the database from `server.ts` on startup.

## Registration Model
- Public registration currently acts as an admissions entry flow.
- Admins confirm payment and commit registrations in the admissions queue.
- Local users are still stored in the `users` table and students in the `students` table.

## Important Files
- `server.ts`: main API routes and startup logic.
- `src/context/AuthContext.tsx`: local token-based auth state.
- `src/pages/LoginPage.tsx`: username/password login UI.
- `src/pages/SignUpPage.tsx`: admissions/sign-up landing page.
- `src/pages/PublicRegistration.tsx`: public application form.
- `src/components/PublicAdmissionsManagement.tsx`: admin admissions queue.
- `src/components/RegistrationVoucher.tsx`: confirmation voucher after public registration.

## What Changed Today
- Created `send_to_ai.md`: A comprehensive context file designed to help AI agents generate professional school proposals, covering architecture, modules, AI USPs, and pricing.
- Created `risk_analysis.md`: A detailed report identifying technical debt, security considerations, and operational risks (including an audit of legacy "draft" files).
- Updated landing page photos (hero, program grid, and student avatars) to feature Habesha/African people to better reflect the college's local context.
- Added "Coming Soon" tag to the Mobile App section on the Landing Page.
- Created `marketing_subscriptions` table in the database to store email and phone number subscriptions for digital marketing.
- Added `/api/public/subscribe` backend route in `server.ts` with rate limiting and audit logging.
- Added `/api/admin/marketing/subscribers` backend route for admins to view the subscription list.
- Updated the Landing Page footer newsletter form to include both email and phone number inputs and integrated it with the new subscription API.
- Restored local JWT auth and removed Clerk from the frontend shell.
- Reintroduced the username/password login screen.
- Removed Clerk provider usage from `src/main.tsx`.
- Replaced Clerk helper logic with local auth helpers in `src/server/authHelpers.ts`.
- Removed Clerk-related env config notes from the sample env files.
- Converted session handling to HttpOnly cookies on the backend while keeping the access token only in memory on the frontend.
- Removed all app-side `Authorization: Bearer ...` request headers so browser requests rely on cookies end to end.
- Fixed the JWT middleware so role aliases are normalized consistently and logout/password changes now invalidate old tokens through `users.token_version`.
- Tightened object-level authorization in `server.ts` so course materials, assignments, submissions, grading, transcripts, and ledger views are checked against the actual course offering or student record instead of only the route role.
- Confirmed the project does not currently have real Supabase RLS policies in `supabase/migrations/`; database protection is still enforced in the backend, not at the row level.

## Notes For Next Time
- If login fails, inspect the `/api/auth/login` route in `server.ts` first.
- Demo accounts are the fastest way to validate the restored auth flow.
- If the admissions flow is confusing, check the UI copy in `src/pages/PublicRegistration.tsx` and the queue in `src/components/PublicAdmissionsManagement.tsx`.
- If you want database-level row security, you will need a separate Supabase/Postgres strategy because the app currently talks to the database directly and does not use Supabase auth claims for RLS.
