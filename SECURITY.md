# Security notes

The browser uses only the Supabase publishable/anon key. Client-side checks are for usability; authorization is enforced by the policies and functions in [`schema.sql`](./schema.sql).

## 1. Exposed service-role key

- **Risk:** A service-role key embedded in browser code is public and bypasses Row Level Security.
- **Why it matters:** Anyone could use it to perform privileged database operations.
- **Fix:** The frontend contains only the project URL and publishable/anon key in `js/supabaseClient.js`. The service-role key is not used by this site and must remain server-side.

## 2. Reading another student's registrations

- **Risk:** A student could read another student's registration history.
- **Why it matters:** Event registrations can reveal personal interests and plans.
- **Fix:** RLS is enabled on all four application tables. `registrations_select_own` and `students_select_own` restrict those rows to `auth.uid() = student_id`. The `event_category_select_public` and `events_select_public` policies allow only the intended public catalog reads.

## 3. Modifying another student's registration or bypassing seat limits

- **Risk:** A client could try to create or cancel another student's registration, manipulate event capacity, or bypass the waiting list.
- **Why it matters:** This could take seats away from other students or corrupt registration status.
- **Fix:** Direct client writes are revoked on all four tables. Registration writes are available only through the authenticated `register_for_event` and `cancel_registration` security-definer RPCs. They derive the student identity from `auth.uid()`, lock the event while changing registrations, and promote the earliest waiting registration when a confirmed registration is cancelled.

## 4. Duplicate registrations and invalid input

- **Risk:** Repeated or malformed values could create duplicate registrations or invalid event data.
- **Why it matters:** Duplicate rows can distort seat counts; invalid values can break forms and database assumptions.
- **Fix:** `UNIQUE (event_id, student_id)` prevents duplicate registrations in the database, and `register_for_event` returns `already_registered` for an existing registration. Forms validate required fields, email format, name and ID lengths, and password length in `js/auth.js`; the database additionally checks positive capacity and the allowed registration statuses. Dynamic text is escaped by `escapeHtml` before HTML insertion.

## 5. Unauthorized updates or deletions

- **Risk:** A client could attempt direct updates or deletes against event, category, student, or registration records.
- **Why it matters:** Unauthorized mutations could damage event data or another student's account records.
- **Fix:** RLS is enabled on all four tables, and client table privileges are revoked before granting only the required SELECT access. There are no direct client INSERT/UPDATE/DELETE grants on `event_category` or `events`; registration changes are restricted to the authenticated RPCs. Student updates are constrained by the own-student RLS policy and remain unavailable through the granted client privileges.

## Intentional security-definer objects

`events_with_seats` and the `register_for_event`/`cancel_registration` RPCs intentionally use security-definer behavior. The view must count confirmed registrations across students while RLS prevents the frontend from reading other students' registration rows; it returns event-level seat totals, not individual registration records. The RPCs need controlled database privileges to perform seat allocation and waiting-list promotion, and use `auth.uid()` plus a fixed `search_path` so callers can affect only their own registrations. The auth-user trigger function is also security-definer so it can create the corresponding `students` row during signup.

The `analytics_overview`, `analytics_event_popularity`, and `analytics_category_registrations` views are also intentionally aggregate-only and security-definer. They expose event/category totals needed by the public dashboard while withholding student identifiers and individual registrations. The profile UPDATE grant is column-limited to `students.full_name` and `students.university_id`; the own-row RLS policy still restricts which student's row can be changed.
