-- Students ask to join a class; the class teacher approves or denies.
create table if not exists class_requests (
  class_id text not null references classes (id) on delete cascade,
  user_id text not null references users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

-- The teacher's answer, kept so the student gets a notification about it.
create table if not exists class_decisions (
  id text primary key,
  class_id text not null references classes (id) on delete cascade,
  user_id text not null references users (id) on delete cascade,
  approved boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists class_decisions_user_idx on class_decisions (user_id);
