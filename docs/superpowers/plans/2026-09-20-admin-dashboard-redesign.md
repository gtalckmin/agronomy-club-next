# Agronomy Club Admin Dashboard Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore production admin styling and replace the sparse Django index with a branded, actionable Agronomy Club operations dashboard.

**Architecture:** Keep Django Admin and Unfold as the admin framework. Serve collected static assets from the existing Cloud Run Gunicorn process with WhiteNoise, expose dashboard data through the existing `DASHBOARD_CALLBACK`, and render the dashboard with a small project-owned stylesheet plus Unfold-compatible template components. Existing model changelist and changeform routes remain unchanged.

**Tech Stack:** Django 5, django-unfold 0.99, WhiteNoise, PostgreSQL/SQLite test settings, Django templates, CSS.

**Spec:** User-approved dashboard redesign request and the review findings documented in the preceding conversation.

## Global Constraints

- Preserve `/admin/` routes, Django permissions, session authentication, and existing model registrations.
- Do not expose Firebase identifiers, credentials, database values, or secret material in dashboard context or HTML.
- Dashboard queries must use bounded querysets and `select_related`/annotations where relationships are displayed.
- Keep the public Next.js frontend and API response contracts unchanged.
- Static assets must be collected during the container build and served from the production Cloud Run process.

---

### Task 1: Add failing regression tests for production styling and dashboard content

**Files:**
- Modify: `server/agronomy_club/test_admin.py`
- Create: `server/agronomy_club/test_admin_dashboard.py`

**Interfaces:**
- Consumes: existing `admin:index` route and `dashboard_callback` context.
- Produces: regression coverage for the dashboard sections and production static configuration.

- [x] **Step 1: Write the failing tests**

Add tests that assert:

```python
def test_dashboard_contains_actionable_operations_sections():
    response = self.client.get(reverse("admin:index"))
    self.assertContains(response, "Quick actions")
    self.assertContains(response, "Needs attention")
    self.assertContains(response, "Upcoming events")
    self.assertContains(response, "Recent activity")

def test_production_serves_collected_static_assets():
    self.assertIn("whitenoise.middleware.WhiteNoiseMiddleware", settings.MIDDLEWARE)
    self.assertEqual(
        settings.STORAGES["staticfiles"]["BACKEND"],
        "whitenoise.storage.CompressedManifestStaticFilesStorage",
    )
```

Create an upcoming `Event` fixture and an incomplete member fixture so the rendered dashboard must show an upcoming event and an attention item.

- [x] **Step 2: Run the focused tests and confirm the expected failure**

Run:

```bash
CACHE_PATH=$(find /home/gtalckmin/.cache/uv/archive-v0 -mindepth 1 -maxdepth 1 -type d | paste -sd:)
PYTHONPATH="$CACHE_PATH" python3 manage.py test agronomy_club.test_admin agronomy_club.test_admin_dashboard --settings=api.test_settings
```

Expected: failure because the new dashboard sections and WhiteNoise configuration do not yet exist.

### Task 2: Make production static assets available

**Files:**
- Modify: `server/pyproject.toml`
- Modify: `server/poetry.lock`
- Modify: `server/api/settings.py`
- Modify: `docker/server/Dockerfile`
- Modify: `docker/server/entrypoint.sh` only if a startup static step is required by verification

**Interfaces:**
- Consumes: Django staticfiles discovery and the existing container build.
- Produces: collected Unfold/project assets in `STATIC_ROOT`, served at `/static/` by WhiteNoise.

- [x] **Step 1: Add WhiteNoise as a locked runtime dependency**

Add `whitenoise` to the Poetry dependencies and regenerate the lockfile using the repository’s Poetry workflow. Do not install an unrelated admin package.

- [x] **Step 2: Configure WhiteNoise after SecurityMiddleware**

Add:

```python
"whitenoise.middleware.WhiteNoiseMiddleware",
```

to `MIDDLEWARE` immediately after `django.middleware.security.SecurityMiddleware`, and configure:

```python
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}
```

- [x] **Step 3: Collect static files in the image build**

After copying the server source into the image, run:

```dockerfile
RUN APP_ENV=DEVELOPMENT API_SECRET_KEY=collectstatic-build-only \
    python manage.py collectstatic --noinput
```

The build-only value must never be used by the running production service; runtime secrets continue to come from Cloud Run configuration.

- [x] **Step 4: Run the static configuration tests and collectstatic locally**

Run the focused backend tests and verify `static_files/unfold/css/styles.css` is generated without connecting to PostgreSQL.

### Task 3: Build the dashboard data contract

**Files:**
- Modify: `server/agronomy_club/admin_dashboard.py`
- Modify: `server/agronomy_club/test_admin_dashboard.py`

**Interfaces:**
- Consumes: `Chapter`, `ChapterMembership`, `Event`, `Resource`, `Quiz`, `User`, and Django `LogEntry`.
- Produces: `context["dashboard"]` with `metrics`, `quick_actions`, `attention_items`, `upcoming_events`, `recent_activity`, `greeting_name`, and `today`.

- [x] **Step 1: Add data-contract assertions to the failing tests**

Assert that the callback supplies:

- six permission-aware metric cards;
- add links for models the current staff user can add;
- incomplete member and unassigned chapter attention counts;
- upcoming events ordered earliest first;
- recent admin activity limited to five entries.

- [x] **Step 2: Implement bounded dashboard queries**

Use `Count("chapter_memberships", distinct=True)` for chapter membership health, `Q(grad_yr__isnull=True) | Q(discipline="")` for incomplete profiles, `timezone.now()` for upcoming events, and `LogEntry.objects.select_related("user", "content_type").order_by("-action_time")[:5]` for recent activity.

Filter quick actions and metric links through `request.user.has_perm(...)` so a restricted staff account never receives links to an admin page it cannot access.

- [x] **Step 3: Run the focused backend tests and confirm they pass**

Run the command from Task 1 and verify all dashboard tests pass.

### Task 4: Implement the branded dashboard template and stylesheet

**Files:**
- Modify: `server/agronomy_club/templates/agronomy_club/admin/index.html`
- Create: `server/static/css/admin-dashboard.css`
- Modify: `server/api/settings.py`

**Interfaces:**
- Consumes: the Task 3 dashboard context and Unfold base layout.
- Produces: responsive admin UI with branded hero, quick actions, KPI cards, attention panel, upcoming events, recent activity, and a compact model directory.

- [x] **Step 1: Add the project stylesheet to Unfold**

Configure `UNFOLD["STYLES"]` with `static("css/admin-dashboard.css")`, import `static` from `django.templatetags.static`, and keep custom styles in the project stylesheet rather than relying on uncompiled Tailwind utility classes.

- [x] **Step 2: Replace the sparse index content**

Render:

1. a green branded welcome panel with “Operations center” and two primary actions;
2. KPI cards with counts and direct management links;
3. “Needs attention” cards with empty-state copy;
4. upcoming event rows with chapter and date;
5. recent admin activity rows with relative timestamps;
6. the existing permitted application list below the custom sections.

Use semantic headings, visible focus states, and responsive grid behavior for narrow screens.

- [x] **Step 3: Run the template and style checks**

Run the focused backend tests, then run `python manage.py collectstatic --noinput` and verify the generated CSS is present.

### Task 5: Verify, build, and release the admin redesign

**Files:**
- Modify: `docs/HANDOVER.md` if the static-serving or dashboard release details need recording.

**Interfaces:**
- Consumes: all previous tasks.
- Produces: verified production Cloud Run image and live admin dashboard.

- [x] **Step 1: Run the backend test suite relevant to admin and settings**

Run the targeted admin/settings tests and record any unrelated environment failure separately from dashboard failures.

- [x] **Step 2: Build the production image with Cloud Build**

Use `deploy/cloudbuild-api-prod.yaml`, deploy the immutable image to `agronomy-club-api-prod`, and preserve the existing environment variables and Secret Manager bindings.

- [x] **Step 3: Verify static assets over HTTPS**

Confirm the production fallback URL returns HTTP 200 for:

```text
/static/unfold/css/styles.css
/static/css/admin-dashboard.css
```

- [x] **Step 4: Verify the unauthenticated admin route**

Confirm `/admin/` redirects to `/admin/login/?next=/admin/` and the login HTML references the collected Unfold stylesheet.

- [x] **Step 5: Perform a fresh browser check if browser tooling is available**

Check desktop and narrow viewport rendering, dashboard headings, quick-action links, keyboard focus, and absence of console errors. If the custom domain certificate is still pending, use the generated Cloud Run HTTPS URL and report that limitation.
