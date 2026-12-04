# Database ERD

> **Verification status:** This is a provisional diagram, not verified against the live database. Replace it with the actual table definitions and relationships from `schema.sql` before submission.

The diagram shows the relationships the application currently assumes. Adjust column names and key types to match the real Supabase schema.

```mermaid
erDiagram
    event_category ||--o{ events : categorizes
    events ||--o{ registrations : has
    students ||--o{ registrations : creates

    event_category {
        int category_id PK
        text category_name
    }

    events {
        int event_id PK
        int category_id FK
        text title
        text description
        text location
        timestamptz event_date
        int capacity
    }

    students {
        int student_id PK
        uuid user_id
        text full_name
        text university_id
    }

    registrations {
        int registration_id PK
        int student_id FK
        int event_id FK
        text status
        timestamptz created_at
    }
```

The `students.user_id` column should identify the corresponding Supabase Auth user. A unique constraint on `(student_id, event_id)` prevents duplicate registrations. The `events_with_seats` view is derived from the event and registration data and is not a fifth base table.
