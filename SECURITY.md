# Security notes

This static client uses Supabase's public anon key. Browser-side validation and UI checks improve usability, but database authorization must be enforced by Supabase policies and functions.

## 1. Exposed service-role key

- **Risk:** A service-role key embedded in client code is public to every site visitor and bypasses Row Level Security.
- **Why it matters:** An attacker could gain privileged access to data and perform administrative database operations.
- **How this app addresses it:** `js/supabaseClient.js` contains placeholders for the project URL and anon/public key only. Keep the service-role key on a trusted server and never place it in this repository or browser bundle.

## 2. Unauthorized access to other students' registrations

- **Risk:** A user could read registration rows belonging to other students.
- **Why it matters:** Registration history can reveal personal interests and attendance plans.
- **How this app addresses it:** `my-events.html` queries registrations for the authenticated session and relies on a database RLS SELECT policy that restricts rows to the current user's linked student record. Do not rely on client-side filters as access control.

## 3. Modifying another student's registration

- **Risk:** A user could register or cancel on behalf of another student by changing a request or event identifier.
- **Why it matters:** Unauthorized registration changes can consume seats or disrupt another student's plans.
- **How this app addresses it:** Registration changes call `register_for_event` and `cancel_registration`, not direct table writes. These RPCs must derive the student identity from `auth.uid()`, validate the event, and enforce authorization inside the database (for example with carefully reviewed `SECURITY DEFINER` functions and a fixed `search_path`). RLS should also deny direct unauthorized writes.

## 4. Invalid form data

- **Risk:** Malformed or unexpected names, university IDs, email addresses, or passwords may be submitted.
- **Why it matters:** Invalid data can cause account issues, inconsistent records, or abuse of downstream database logic.
- **How this app addresses it:** Sign-up uses required fields, suitable HTML input types, and JavaScript validation. Treat all browser validation as untrusted: validate and constrain data again in database policies/triggers or trusted backend code.

## 5. Unauthorized database updates or deletions

- **Risk:** A user may attempt to update or delete event, student, or registration records directly through the Supabase API.
- **Why it matters:** Unauthorized changes could expose or destroy records and undermine event capacity tracking.
- **How this app addresses it:** The app does not directly update or delete registrations, and it performs no administrative writes. Configure least-privilege RLS policies for every table and view; allow registration mutations only through properly secured RPCs. Use a unique constraint on `(student_id, event_id)` as a database-level defense against duplicate registrations.
