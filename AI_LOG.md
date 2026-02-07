# AI Usage Log – Claims Management System

This document describes how AI tools (e.g. Cursor, Copilot) were used during development, with emphasis on **achieving high-coverage backend tests** and **supervising frontend reactive logic**, as required by the exercise.

---

## 1. High-coverage backend tests (> 95%)

### Approach

- **OpenAPI-first (SDD):** The `openapi.yaml` contract was used as the single source of truth for request/response shapes and validation. AI was prompted to generate unit tests (repositories, services) and integration tests aligned with the API spec.
- **Unit tests:** AI was used to generate tests for:
  - **Repositories** (`ClaimRepository`, `DamageRepository`): CRUD with in-memory MongoDB (mongodb-memory-server), edge cases (invalid IDs, not found, validation).
  - **Services** (`ClaimService`, `DamageService`): business rules (status transitions, Canceled only from Pending, Finished with high-severity damage requiring description > 100 chars, damages only when Pending), with repositories mocked.
- **Integration tests** (`claims-api.integration.spec.ts`): Full HTTP API against in-memory MongoDB to validate:
  - Total amount = sum of damage prices (explicit requirement).
  - Damages only manageable when claim is Pending (e.g. POST damage returns 409 when status is In Review).
  - PATCH to Finished with high-severity damage and short description returns 400.
  - CRUD and validation (400 for invalid payloads, 404 for not found).

### Supervision and corrections

- **Coverage threshold:** Jest is configured with `coverageThreshold` > 95% (branches, functions, lines, statements). AI-generated tests were run with `npm run test:backend:cov`; missing branches or edge cases were identified from the HTML report and additional tests or assertions were added.
- **Business rules:** AI sometimes omitted or misapplied rules (e.g. Canceled only from Pending, 100-character description for Finished with high severity). These were corrected by re-reading the spec and OpenAPI, then adding or fixing tests and implementation.
- **Integration vs unit:** Integration tests are excluded from coverage (`testPathIgnorePatterns` or `collectCoverageFrom` excluding `integration/`) so that coverage is measured on production code (repositories, services, routes) exercised by unit tests with mocks and by integration tests indirectly.

---

## 2. Frontend reactive logic and form validation

### Reactive total and state

- **Total amount:** The claim detail view shows a total that must update in real time when adding, deleting, or editing a damage. This was implemented with Angular **signals**: `damages` is a signal updated on API success; `totalAmount` is a **computed** signal that reduces `damages()` to the sum of `price`. No manual subscription to damages is needed; the template reads `totalAmount()` and stays in sync.
- **State management:** Other UI state (e.g. `editingDamageId`, `showAddDamageForm`, `claim`, `loading`, `error`) is also held in signals so that the UI reacts consistently. Change detection is OnPush where appropriate.

### Form validation and UX

- **Reactive forms:** All forms (new claim, edit claim title/description, add damage, edit damage) use `FormBuilder` and `Validators` (required, minLength, min, max). Invalid state disables submit buttons.
- **Tooltips on disabled buttons:** When the Create claim, Add damage, or Save (edit damage) buttons are disabled due to validation, a `title` attribute shows the missing conditions (e.g. "Title is required. Description is required."). Same pattern for status buttons (Mark In Review, Mark Finished) with rules like "Add at least one damage" or "Description must have at least 100 characters when there is a high-severity damage."
- **Business rules in the UI:**  
  - Damages can only be added/edited/deleted when claim status is Pending (`canManageDamages` computed).  
  - Mark In Review is disabled when there are no damages.  
  - Mark Finished is disabled when there is a high-severity damage and the claim description has fewer than 100 characters (`canMarkFinished` computed).  
  - Cancel claim (Pending → Canceled) is available when status is Pending.

### Supervision

- **Manual checks:** Flows were tested in the browser: add/edit/delete damage and confirm the total updates immediately; change status and confirm buttons enable/disable and tooltips match the spec.
- **Consistency with backend:** Status transition rules and validation messages were aligned with the backend and OpenAPI so that the frontend does not allow actions that the API would reject (e.g. Mark Finished with short description and high-severity damage).

---

## 3. Tools and workflow

- **Cursor / IDE:** Used for editing, refactoring, and generating tests and components. Prompts referenced the exercise PDF, `openapi.yaml`, and existing tests to keep behavior and style consistent.
- **Coverage:** After each significant change, `npm run test:backend:cov` was run and the report in `backend/coverage/lcov-report/index.html` was reviewed to maintain > 95% coverage and to add tests for any new branches or error paths.

---

## 4. Summary

| Area | AI usage | Human supervision |
|------|----------|--------------------|
| Backend unit/integration tests | Generation of test cases and assertions from OpenAPI and spec | Run coverage, fix missing branches, enforce business rules in tests |
| Frontend reactive total | Implementation with signals and computed | Verify in browser that total updates on add/edit/delete |
| Form validation and disabled-button tooltips | Implementation of getters and template bindings | Verify messages and rules match spec and API |
| Status transitions (including Canceled) | Implementation of buttons and guards | Align with OpenAPI and backend behavior |
