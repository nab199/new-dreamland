# Risk Analysis Report: Dreamland College MIS

This report outlines the technical, operational, and strategic risks associated with the Dreamland College Management System as of June 2026.

## 1. Technical Risks

### 🛡️ Security & Data Integrity
*   **Row-Level Security (RLS):** While the backend enforces authorization, the Supabase/Postgres layer currently lacks RLS policies. If a direct database connection is compromised, data isolation between branches could be at risk.
*   **Input Validation:** The system is transitioning to a more robust validation layer. Some legacy endpoints may still rely on manual checks rather than schema-based validation (e.g., Zod), increasing the surface area for unexpected data errors.
*   **JWT Management:** Although 8-hour expiration and refresh tokens are implemented, active token revocation (blacklisting) is not yet fully hardened.

### 🏗️ Codebase Sustainability (Technical Debt)
*   **Monolithic `server.ts`:** The main server file exceeds 1,500 lines. This "God Object" makes maintenance difficult and increases the risk of side effects during updates. Modularization into route/service folders is required.
*   **Type Safety:** `npm run lint:server` and `npm run lint:mobile` still report numerous errors. These indicate potential runtime bugs and "any" type usage that degrades the benefits of TypeScript.
*   **Legacy/Draft Files:** The presence of a `duplicate md` folder and multiple `agent.md`/`README.md` versions suggests past fragmentation. While these have been audited, they can cause confusion for new developers.

## 2. Operational Risks

### ☁️ Infrastructure & Dependencies
*   **AI Dependency:** Core predictive features rely on the Google Gemini API. Any service outages, API key expirations, or cost hikes directly impact the "AI-Powered" value proposition.
*   **Local Provider Risks:** Dependence on local Ethiopian providers (AfroMessage, Chapa) means the system is subject to their uptime and regulatory compliance.
*   **Database Inconsistency:** Using SQLite for development and PostgreSQL for production can lead to "works on my machine" bugs due to subtle differences in SQL syntax or performance characteristics.

### 📱 Mobile App Readiness
*   **"Coming Soon" Status:** The mobile app (Expo) is functional but still in a stabilization phase. Linting errors in the mobile codebase suggest it needs a final polish before being marketed as "Enterprise Grade."

## 3. Strategic Risks

### 📈 Scalability
*   **State Management:** The current use of React Context for auth is sufficient for now, but as the app grows, a more robust state management solution (like TanStack Query or Redux) may be needed to handle complex data caching and synchronization.
*   **Deployment Complexity:** The multi-branch logic requires careful configuration of environment variables. Improper setup could lead to data leakage between branches.

## 4. Legacy File Audit ("Draft Project Files")
*   **Fragmented Documentation:** Files in `duplicate md/` (e.g., `DASHBOARD_REDESIGN.md`, `SYSTEM_SCAN_REPORT.md`) are remnants of previous development sprints. While they provide historical context, they should not be considered "Source of Truth" for the current system.
*   **Redundant Scripts:** Multiple `.ps1` and `.log` files in the root directory indicate a lack of clean-up after local development sessions, which can lead to accidental execution of deprecated logic.

## 5. Mitigation Plan

1.  **Code Modularization (High Priority):** Split `server.ts` into `/routes`, `/controllers`, and `/services`.
2.  **Linting & Typing (High Priority):** Resolve all errors in `lint:server` and `lint:mobile` to ensure 100% type safety.
3.  **Security Hardening (Medium Priority):** Implement Supabase RLS policies and transition all API routes to Zod/Joi validation.
4.  **Dev/Prod Parity (Medium Priority):** Move development to a local PostgreSQL Docker container to match the production environment.
5.  **Documentation Cleanup (Low Priority):** Archive the `duplicate md` folder into a single `docs/legacy` directory to clean up the workspace.
