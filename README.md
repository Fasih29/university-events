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

The app expects the Supabase backend to provide the `event_category`, `events`, `students`, and `registrations` tables, plus the `events_with_seats` view and RPC functions described below. The view returns `event_id`, `title`, `description`, `category_id`, `category_name`, `location`, `event_date`, `capacity`, `confirmed_count`, and `available_seats`.

The client expects event records to use `event_id` and `category_id`, and registration records to expose `event_id`, `status`, and an event foreign-key relationship usable as `events(title,event_date,location)`. The registrations page relies on database RLS to return only the signed-in student's registrations. Adapt the select in `js/registrations.js` if your existing schema uses different column or relationship names.

Required RPCs:

- `register_for_event(p_event_id)`: returns `confirmed`, `waiting`, or `already_registered`.
- `cancel_registration(p_event_id)`: cancels the signed-in user's registration.

See [ERD.md](./ERD.md) for a suggested table relationship diagram. The database is managed separately and is not created by this static app.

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
- `schema.sql` — placeholder for the database SQL; paste the provided schema here.
- `ERD.md`, `SECURITY.md` — database relationship diagram and security notes.
- `screenshots/README.md` — checklist of screenshots still needed.
- `.nojekyll` — tells GitHub Pages not to process the repository with Jekyll.

## Deploy to GitHub Pages

1. Ensure the publishable/anon key is set in `js/supabaseClient.js`; do not use a service-role key.
2. Commit and push the site files to GitHub.
3. Open **Settings → Pages**, select the deployment branch/folder containing these files (for example, `main` and `/ (root)`), and save.
4. Open the published URL below after GitHub Pages finishes deploying. Relative page links and asset paths support the repository subpath.
5. In Supabase Auth URL configuration, add the GitHub Pages site URL to the allowed site/redirect URLs. For local testing, also allow `http://localhost:8000`.

The database schema is managed separately: `schema.sql` is a placeholder for you to fill, not a migration applied by this static app.
GitHub Pages is not enabled for this repository yet; the URL below is the expected project-site URL once deployment is configured.

## Project links

- GitHub repository: [https://github.com/Fasih29/university-events](https://github.com/Fasih29/university-events)
- GitHub Pages: [https://fasih29.github.io/university-events/](https://fasih29.github.io/university-events/)
