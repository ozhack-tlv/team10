-- Moderators and post reports.
-- Teachers are always moderators; students become moderators with the permission code.
alter table users add column if not exists is_moderator boolean not null default false;
update users set is_moderator = true where role = 'teacher';

-- A student's report asking the moderators to remove a post.
-- Removing the post removes its reports too.
create table if not exists reports (
  id text primary key,
  post_id text not null references posts(id) on delete cascade,
  reporter_id text not null references users(id) on delete cascade,
  reporter_name text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);
