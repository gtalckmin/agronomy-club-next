# Chapters Loading and Agronomy Admin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore chapter loading for `.org` browser origins and give staff a branded, task-focused Django admin at `admin.agronomyclub.org/admin/`.

**Architecture:** Keep the statically exported Next.js client calling the existing Django API directly. Align the client pagination parameter with Django REST Framework, allow the documented `.org` origins through production environment configuration, and retain Django Admin as a separate same-origin Cloud Run surface. Extend the already-installed Unfold admin theme with a branded sidebar, dashboard metrics, and focused model admin configuration.

**Tech Stack:** Next.js 16, React 19, Axios, TanStack Query, Django 5.1, Django REST Framework, PostgreSQL, django-unfold 0.99.

**Spec:** Approved in chat on 20 September 2026; operational constraints are documented in `docs/HANDOVER.md` and `docs/ADMIN-ACCESS.md`.

## Global Constraints

- Keep frontend data access in `client/src/lib/api.ts` and existing hooks; do not embed service URLs in components.
- Do not copy credentials or production data into the repository.
- Do not add a Django migration for admin-only presentation changes.
- Keep `admin.agronomyclub.org` separate from Firebase Hosting because Django Admin depends on same-origin session and CSRF cookies.
- Preserve `.au` and `web.app` compatibility while adding `.org` origins.
- Run client tests, formatting, lint, typecheck, and build; run backend Django tests and checks when the Python environment permits.

---

### Task 1: Lock down the chapter request contract

**Files:**
- Modify: `client/src/hooks/useChapters.ts`
- Create: `client/src/hooks/useChapters.test.ts`
- Modify: `server/agronomy_club/tests.py`

**Interfaces:**
- `useChapters(page, pageSize)` continues to return the existing `UseQueryResult` shape.
- The client request sends `page` and `page_size`, matching `ChaptersPagination.page_size_query_param`.

- [ ] **Step 1: Write the failing client contract test**

Extract a small exported helper from `useChapters.ts` with the signature:

```ts
export function chapterListParams(page: number, pageSize: number): {
  page: number;
  page_size: number;
}
```

Test that `chapterListParams(2, 15)` returns `{ page: 2, page_size: 15 }` and never returns the camel-case key.

- [ ] **Step 2: Run the focused client test and verify it fails**

Run: `cd client && npm test -- useChapters.test.ts`

Expected: FAIL because the helper does not exist.

- [ ] **Step 3: Implement the minimal request change**

Export `chapterListParams`, use it in the Axios `params` option, and leave the query key and retry behavior unchanged.

- [ ] **Step 4: Add backend API coverage for pagination**

Extend `ChapterAPISmokeTests` with a request to `reverse("chapter-list")` using `{"page_size": 15}` and assert HTTP 200, a paginated `results` key, and the created chapter in `results`.

- [ ] **Step 5: Run the focused tests**

Run: `cd client && npm test -- useChapters.test.ts`

Run: `cd server && python manage.py test agronomy_club.tests.ChapterAPISmokeTests --settings=api.test_settings`

Expected: both pass when the backend environment is available.

---

### Task 2: Make `.org` chapter requests and admin routing explicit

**Files:**
- Modify: `server/api/settings.py`
- Modify: `client/.env.production.example`
- Modify: `docs/HANDOVER.md`
- Modify: `docs/ADMIN-ACCESS.md`
- Modify: `docs/PRODUCTION-RELEASE.md`

**Interfaces:**
- Production `FRONTEND_EXTRA_ORIGINS` accepts whitespace-separated exact origins.
- `API_ALLOWED_HOSTS` contains both the generated Cloud Run host and `admin.agronomyclub.org` after deployment.

- [ ] **Step 1: Add configuration-level tests for exact allowed origins**

Add a Django test using `override_settings(CORS_ALLOWED_ORIGINS=["https://agronomyclub.org", "https://www.agronomyclub.org"])` and a request with `Origin: https://agronomyclub.org`; assert the response includes `Access-Control-Allow-Origin: https://agronomyclub.org`. Also assert an unrelated origin is not reflected.

- [ ] **Step 2: Run the new CORS test and verify it fails**

Run: `cd server && python manage.py test agronomy_club.tests.ChapterOriginTests --settings=api.test_settings`

Expected: FAIL until the test fixture/configuration represents the `.org` release contract.

- [ ] **Step 3: Preserve exact-origin parsing and document the production values**

Keep `split_origins` as the single parser, and update the handover/release docs to list:

```text
FRONTEND_URL=https://agronomy-club.web.app
FRONTEND_EXTRA_ORIGINS=https://www.agronomyclub.au https://agronomyclub.org https://www.agronomyclub.org
API_ALLOWED_HOSTS=<generated-production-cloud-run-host> admin.agronomyclub.org
```

Do not hard-code production origin values into `settings.py`; production remains environment-driven.

- [ ] **Step 4: Document the admin address accurately**

State that the staff UI is `https://admin.agronomyclub.org/admin/`, while `https://agronomyclub.org/admin/` is not the supported route unless a reviewed reverse proxy is provisioned. Include the Cloud Run mapping, DNS, `ALLOWED_HOSTS`, HTTPS, and login smoke-test requirements already defined by the handover.

- [ ] **Step 5: Run the configuration test and inspect the diff**

Run the focused Django test again and inspect `git diff --check`.

---

### Task 3: Add the branded Unfold admin dashboard

**Files:**
- Modify: `server/api/settings.py`
- Modify: `server/api/urls.py`
- Modify: `server/agronomy_club/admin.py`
- Create: `server/agronomy_club/admin_dashboard.py`
- Create: `server/agronomy_club/templates/admin/index.html`
- Modify: `server/agronomy_club/test_admin.py`

**Interfaces:**
- `admin_dashboard.dashboard_callback(request, context)` returns the existing Unfold index context with a `dashboard` dictionary containing integer counts and recent objects.
- Django model admin URLs remain the standard `admin:agronomy_club_<model>_changelist` names.

- [ ] **Step 1: Add failing admin dashboard tests**

Create a test fixture with one chapter, one member, one membership, one event, one resource, and one quiz. Assert the authenticated admin index returns 200, contains the heading `Agronomy Club operations`, the metric labels `Chapters`, `Members`, `Events`, `Resources`, `Quizzes`, and `Memberships`, and contains links to the chapter and member changelists.

- [ ] **Step 2: Run the focused admin tests and verify the dashboard assertions fail**

Run: `cd server && python manage.py test agronomy_club.test_admin --settings=api.test_settings`

Expected: existing admin tests pass, while the new dashboard assertions fail because no dashboard context/template exists.

- [ ] **Step 3: Implement dashboard metrics**

Add `admin_dashboard.py` with one callback that uses `Count`-free `.count()` calls for the six registered content/people models and returns stable URL values with `reverse`. Keep the callback read-only and avoid exposing Firebase identifiers.

- [ ] **Step 4: Configure Unfold branding and navigation**

Add `SITE_HEADER`, `SITE_TITLE`, `SITE_SUBHEADER`, `SITE_URL`, `DASHBOARD_CALLBACK`, and `SIDEBAR` entries under `UNFOLD`. Group navigation into `Content` (Chapters, Events, Resources, Quizzes) and `People` (Members, Chapter memberships). Enable sidebar search and keep the standard admin account controls.

- [ ] **Step 5: Render the custom dashboard template**

Create `server/agronomy_club/templates/admin/index.html` extending `admin/base.html`. Render a responsive grid of six metric cards, each linked to its changelist, a short operations intro, and the normal model list below. Use Unfold/Tailwind utility classes already available through the theme; do not add a new CSS framework.

- [ ] **Step 6: Improve model admin affordances**

Keep the existing chapter/member inline editing and add `list_select_related` to foreign-key-heavy admins, date/boolean filters where appropriate, and `autocomplete_fields` for chapter/member selectors. Preserve the existing `Members` model labels and readonly Firebase UID behavior.

- [ ] **Step 7: Run focused admin tests**

Run: `cd server && python manage.py test agronomy_club.test_admin --settings=api.test_settings`

Expected: all existing and new admin tests pass.

---

### Task 4: Improve the public chapter failure state

**Files:**
- Modify: `client/src/app/chapters/page-client.tsx`
- Modify: `client/src/hooks/useChapters.ts`
- Modify: `client/src/app/chapters/page-query.test.ts`

**Interfaces:**
- The page still supports `/chapters?page=<positive integer>` and `/chapters?chapter=<id>`.
- A failed list query exposes a button that retries the same React Query key without changing the URL.

- [ ] **Step 1: Add the failure-state testable helper**

Export a small pure helper, `chapterErrorMessage(status: number | undefined): string`, returning a distinct configuration/API message for 0/undefined, 404, and other statuses. Add unit coverage for all three cases.

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `cd client && npm test -- page-query.test.ts`

Expected: FAIL because the helper does not exist.

- [ ] **Step 3: Implement retry and accessible status UI**

Destructure `refetch` from `useChapters`, render the helper message, and add a button with `type="button"` and an explicit `onClick={() => refetch()}`. Preserve the existing 404 empty state and do not log API errors to production console output.

- [ ] **Step 4: Run frontend formatting, tests, lint, and typecheck**

Run:

```bash
cd client
npm test
npm run format:check
npm run lint
npm run typecheck
```

Expected: all commands exit 0.

---

### Task 5: Verify the complete release artifact

**Files:**
- No source files; inspect the complete diff and generated build output.

- [ ] **Step 1: Run the production frontend build**

Run: `cd client && npm run build`

Expected: the static export completes and contains `/chapters/index.html`.

- [ ] **Step 2: Run backend checks**

Run: `cd server && python manage.py check --deploy --settings=api.test_settings` and `cd server && python manage.py test --settings=api.test_settings`.

Expected: no deployment check errors caused by this change and all tests pass.

- [ ] **Step 3: Inspect the built chapter request and admin route contract**

Confirm the production client build contains the configured API origin only from the ignored environment file, and confirm Django URL reversing resolves `admin:index`, `chapter-list`, and the six dashboard changelist URLs.

- [ ] **Step 4: Run final repository hygiene checks**

Run: `git diff --check`, `git status --short`, and verify no `.env`, database export, credentials, or generated build artifacts are staged.

- [ ] **Step 5: Record the remaining external deployment action**

Report that DNS/domain mapping and Cloud Run environment updates require an authorised Google Cloud/DNS release. The code change is ready for deployment only after those values are applied and the live smoke tests cover both `.org` chapter loading and `admin.agronomyclub.org/admin/` login.
