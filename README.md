# University Events and Workshop Registration System

## Student details

- Student 1: **Mohamme Fasih** — **202211255**

## Description

A responsive, static website for discovering university events and workshops, creating an account, and managing event registrations. Supabase provides authentication and the existing database/API; this project has no build step or framework.

## Features

- Browse events with category, date, location, description, and seat availability.
- Search event names live and combine the search with a category filter.
- Smart server-side event search combines name, category, date range, seat availability, and sort order.
- Sign up with full name, university ID, email, and password; log in and log out.
- Register for events, join a waiting list when full, and cancel registrations.
- Protect the personal registrations page behind authentication.
- View aggregate-only analytics and update your own student profile.
- Show loading, empty, and error states; escape text before inserting it into the DOM.

## Technologies

- HTML5, CSS3, and vanilla JavaScript (ES modules)
- [Supabase JavaScript client v2](https://www.jsdelivr.com/package/npm/@supabase/supabase-js), loaded from jsDelivr
- Chart.js 4.4.7, loaded from jsDelivr on the analytics page
- Supabase Auth, PostgREST, and RPC
- GitHub and GitHub Pages for source hosting and deployment

## Database structure

[`schema.sql`](./schema.sql) defines the database objects and sample events:

- `event_category`: `category_id` bigint primary key and unique, required `category_name`.
- `events`: bigint `event_id` primary key; nullable `category_id` foreign key; title, description, location, event date, positive required capacity, and creation timestamp.
- `students`: `student_id` UUID primary key and cascading foreign key to `auth.users.id`; full name, university ID, email, and creation timestamp. An auth trigger creates the matching student row from signup metadata.
- `registrations`: bigint primary key, event and student foreign keys (both cascading), `confirmed`/`waiting` status, and registration timestamp. `UNIQUE (event_id, student_id)` prevents duplicate registrations.

Row Level Security is enabled on all four tables. Event categories and events are publicly readable; students and registrations are readable only by the matching authenticated student. Direct client writes are revoked. Registration changes go through the authenticated `register_for_event(p_event_id bigint)` and `cancel_registration(p_event_id bigint)` RPCs. The first returns `confirmed`, `waiting`, or `already_registered`; the second returns void and promotes the earliest waiting registration when a confirmed seat is cancelled.

The `events_with_seats` view includes event details, category name, confirmed count, and available seats. It is intentionally security-definer so the count can include registrations hidden by row-level policies; it does not expose individual registration rows. See [ERD.md](./ERD.md) for the corresponding table and `auth.users` relationships.

The schema also defines the aggregate-only `analytics_overview`, `analytics_event_popularity`, and `analytics_category_registrations` views. They expose totals and event/category aggregates, not student rows. Profile updates are granted only for `full_name` and `university_id`; RLS restricts updates to the signed-in student's own row. The additional schema block was appended as requested and was not executed: it is already applied in the Supabase project.

## Pages

- `index.html` — home page.
- `events.html` — server-side smart search and registration.
- `login.html`, `register.html` — Supabase Auth forms.
- `my-events.html` — protected registration list and cancellation.
- `profile.html` — protected read/update for the current student's allowed profile fields.
- `analytics.html` — aggregate dashboard, charts, and accessible HTML tables.
- `about.html` — project information.

## Smart event search

The events page sends the active filters to Supabase on each debounced input/change. Name uses `ilike`; category uses `eq`; date bounds use `gte`/`lte`; available-only uses `gt(available_seats, 0)`. Sorting is by event date or remaining seats. Filtering is performed by the backend query, not by filtering a previously loaded JavaScript array.

## REST API operations

| Operation | Purpose | Table, view, or function | File and function |
|---|---|---|---|
| SELECT | Search events and availability | `events_with_seats` | `js/events.js` — `searchEvents()` |
| SELECT | Load category filter options | `event_category` | `js/events.js` — `loadCategories()` |
| SELECT | Read current student's registrations and joined event details | `registrations`, `events` | `js/registrations.js` — `loadRegistrations()` |
| SELECT | Read dashboard summary, popular/available events, and category aggregates | `analytics_overview`, `analytics_event_popularity`, `analytics_category_registrations` | `js/analytics.js` — `loadOverview()`, `loadPopularEvents()`, `loadAvailableEvents()`, `loadCategoryRegistrations()` |
| INSERT | Create authenticated event registration | `register_for_event` RPC inserts into `registrations` | `js/events.js` — `registerForEvent()` |
| UPDATE | Change only the current student's full name and university ID | `students` | `js/profile.js` — profile form submit handler |
| UPDATE | Promote the earliest waiting registration after a confirmed cancellation | `cancel_registration` RPC updates `registrations` | `js/registrations.js` — cancel button handler |
| DELETE | Cancel the current student's registration | `cancel_registration` RPC deletes from `registrations` | `js/registrations.js` — cancel button handler |

## Run locally

1. `SUPABASE_URL` and the publishable/anon key are configured in `js/supabaseClient.js`. Use only the public key in browser code; never use a service-role key.
2. Ensure the backend schema, aggregate views, RPCs, RLS policies, column-limited profile UPDATE grant, and authentication configuration are in place.
3. Serve the repository root with any static HTTP server (opening files directly with `file://` may prevent ES modules from loading). For example:

   ```sh
   python3 -m http.server 8000
   ```

4. Visit `http://localhost:8000`.

## Files

- `index.html`, `events.html`, `login.html`, `register.html`, `my-events.html`, `profile.html`, `analytics.html`, `about.html` — static site pages.
- `css/style.css` — shared responsive styles.
- `js/supabaseClient.js` — Supabase URL and anon-key configuration.
- `js/auth.js`, `js/events.js`, `js/registrations.js`, `js/profile.js`, `js/analytics.js`, `js/ui.js` — authentication, search, data operations, and shared UI.
- `schema.sql` — Supabase base schema, RLS policies, event and aggregate views, RPCs, trigger, indexes, sample events, and profile column grant.
- `ERD.md`, `SECURITY.md` — database relationship diagram and security notes.
- `screenshots/README.md` — checklist of screenshots still needed.
- `.nojekyll` — tells GitHub Pages not to process the repository with Jekyll.

## Deploy to GitHub Pages

1. Ensure the publishable/anon key is set in `js/supabaseClient.js`; do not use a service-role key.
2. The schema block is already applied to Supabase. Do not execute it again against the initialized database.
3. Commit and push the site files to GitHub.
4. Open **Settings → Pages**, select the deployment branch/folder containing these files (for example, `main` and `/ (root)`), and save.
5. Open the published URL below after GitHub Pages finishes deploying. Relative page links and asset paths support the repository subpath.
6. In Supabase Auth URL configuration, add the GitHub Pages site URL to the allowed site/redirect URLs. For local testing, also allow `http://localhost:8000`.

The deployed GitHub Pages site is available at the URL below.

## Project links

- GitHub repository: [https://github.com/Fasih29/university-events](https://github.com/Fasih29/university-events)
- GitHub Pages: [https://fasih29.github.io/university-events/](https://fasih29.github.io/university-events/)
