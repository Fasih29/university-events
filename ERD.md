# Database ERD

This diagram matches the tables, key columns, and foreign-key relationships in [`schema.sql`](./schema.sql). `auth_users` represents the Supabase-managed `auth.users` table.

```mermaid
erDiagram
    %% Composite constraint: UNIQUE (event_id, student_id) on registrations.
    auth_users ||--o| students : provisions
    event_category o|--o{ events : categorizes
    events ||--o{ registrations : receives
    students ||--o{ registrations : creates

    auth_users {
        uuid id PK
    }

    event_category {
        bigint category_id PK
        text category_name UK
    }

    events {
        bigint event_id PK
        text title
        text description
        bigint category_id FK
        text location
        timestamptz event_date
        integer capacity
        timestamptz created_at
    }

    students {
        uuid student_id PK, FK
        text full_name
        text university_id
        text email
        timestamptz created_at
    }

    registrations {
        bigint registration_id PK
        bigint event_id FK
        uuid student_id FK
        text status
        timestamptz registered_at
    }
```

`students.student_id` is both the primary key and a foreign key to `auth.users.id` with `ON DELETE CASCADE`. `events.category_id` is a nullable foreign key to `event_category.category_id`. Both foreign keys in `registrations` cascade on deletion. The database also enforces `UNIQUE (event_id, student_id)` to prevent duplicate registrations; this is a composite constraint, not two separate unique columns.
