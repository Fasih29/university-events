# University Events and Workshop Registration System

## Student details

- Student 1: **Mohamme Fasih** — **202211255**

## Description

A responsive, static website for discovering university events and workshops, creating an account, and managing event registrations. Supabase provides authentication and the existing database/API; this project has no build step or framework.

## Features

- Browse events with category, date, location, description, and seat availability.
- Search event names live and combine the search with a category filter.
- Sign up with full name, university ID, email, and password; log in and log out.
- Register for events, join a waiting list when full, and cancel registrations.
- Protect the personal registrations page behind authentication.
- Show loading, empty, and error states; escape text before inserting it into the DOM.

## Technologies

- HTML5, CSS3, and vanilla JavaScript (ES modules)
- [Supabase JavaScript client v2](https://www.jsdelivr.com/package/npm/@supabase/supabase-js), loaded from jsDelivr
- Supabase Auth, PostgREST, and RPC

## Database structure

[`schema.sql`](./schema.sql) defines the database objects and sample events:

- `event_category`: `category_id` bigint primary key and unique, required `category_name`.
- `events`: bigint `event_id` primary key; nullable `category_id` foreign key; title, description, location, event date, positive required capacity, and creation timestamp.
- `students`: `student_id` UUID primary key and cascading foreign key to `auth.users.id`; full name, university ID, email, and creation timestamp. An auth trigger creates the matching student row from signup metadata.
- `registrations`: bigint primary key, event and student foreign keys (both cascading), `confirmed`/`waiting` status, and registration timestamp. `UNIQUE (event_id, student_id)` prevents duplicate registrations.

Row Level Security is enabled on all four tables. Event categories and events are publicly readable; students and registrations are readable only by the matching authenticated student. Direct client writes are revoked. Registration changes go through the authenticated `register_for_event(p_event_id bigint)` and `cancel_registration(p_event_id bigint)` RPCs. The first returns `confirmed`, `waiting`, or `already_registered`; the second returns void and promotes the earliest waiting registration when a confirmed seat is cancelled.

The `events_with_seats` view includes event details, category name, confirmed count, and available seats. It is intentionally security-definer so the count can include registrations hidden by row-level policies; it does not expose individual registration rows. See [ERD.md](./ERD.md) for the corresponding table and `auth.users` relationships.

## Run locally

1. `SUPABASE_URL` is configured in `js/supabaseClient.js`. Add your project's **publishable** (or legacy anon/public) key to `SUPABASE_ANON_KEY`. Never put a service-role key in the browser.
2. Ensure the backend schema, view, RPCs, RLS policies, and authentication configuration are in place.
3. Serve the repository root with any static HTTP server (opening files directly with `file://` may prevent ES modules from loading). For example:

   ```sh
   python3 -m http.server 8000
   ```

4. Visit `http://localhost:8000`.

## Files

- `index.html`, `events.html`, `login.html`, `register.html`, `my-events.html`, `about.html` — static site pages.
- `css/style.css` — shared responsive styles.
- `js/supabaseClient.js` — Supabase URL and anon-key configuration.
- `js/auth.js`, `js/events.js`, `js/registrations.js`, `js/ui.js` — authentication, event browsing, registration actions, and shared UI behavior.
- `schema.sql` — Supabase schema, RLS policies, view, RPCs, trigger, indexes, and sample events.
- `ERD.md`, `SECURITY.md` — database relationship diagram and security notes.
- `screenshots/README.md` — checklist of screenshots still needed.
- `.nojekyll` — tells GitHub Pages not to process the repository with Jekyll.

## Deploy to GitHub Pages

1. Ensure the publishable/anon key is set in `js/supabaseClient.js`; do not use a service-role key.
2. If the Supabase database has not already been initialized, review and run `schema.sql` in the Supabase SQL Editor.
3. Commit and push the site files to GitHub.
4. Open **Settings → Pages**, select the deployment branch/folder containing these files (for example, `main` and `/ (root)`), and save.
5. Open the published URL below after GitHub Pages finishes deploying. Relative page links and asset paths support the repository subpath.
6. In Supabase Auth URL configuration, add the GitHub Pages site URL to the allowed site/redirect URLs. For local testing, also allow `http://localhost:8000`.

GitHub Pages is not enabled for this repository yet; the URL below is the expected project-site URL once deployment is configured.

## Project links

- GitHub repository: [https://github.com/Fasih29/university-events](https://github.com/Fasih29/university-events)
- GitHub Pages: [https://fasih29.github.io/university-events/](https://fasih29.github.io/university-events/)
