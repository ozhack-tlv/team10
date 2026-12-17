-- OzChat: accounts, sessions, communities, classes, posts, comments and votes.
-- Everything lives in the shared database so every user sees the same data.

create table if not exists users (
  id text primary key,
  name text not null check (char_length(name) between 1 and 40),
  email text not null,
  password_hash text not null,
  role text not null check (role in ('student', 'teacher')),
  created_at timestamptz not null default now()
);
create unique index if not exists users_email_key on users (lower(email));

-- only a hash of the session token is stored
create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists communities (
  id text primary key,
  name text not null unique check (char_length(name) between 2 and 30),
  description text not null default '',
  category text,
  emoji text,
  restricted boolean not null default false,
  creator_id text,
  base_members integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists community_members (
  community_id text not null references communities (id) on delete cascade,
  user_id text not null,
  primary key (community_id, user_id)
);

create table if not exists community_requests (
  community_id text not null references communities (id) on delete cascade,
  user_id text not null,
  name text not null,
  primary key (community_id, user_id)
);

create table if not exists classes (
  id text primary key,
  name text not null,
  teacher_name text not null,
  teacher_id text,
  lesson_got integer not null default 0,
  lesson_confused integer not null default 0,
  lesson_help integer not null default 0
);

create table if not exists class_members (
  class_id text not null references classes (id) on delete cascade,
  user_id text not null,
  primary key (class_id, user_id)
);

create table if not exists lesson_votes (
  class_id text not null references classes (id) on delete cascade,
  user_id text not null,
  choice text not null check (choice in ('got', 'confused', 'help')),
  primary key (class_id, user_id)
);

create table if not exists posts (
  id text primary key,
  kind text not null check (kind in ('idea', 'discussion', 'poll', 'update', 'question')),
  community_id text references communities (id) on delete cascade,
  class_id text references classes (id) on delete cascade,
  title text not null,
  body text not null default '',
  author_id text,
  author_name text not null,
  author_role text not null check (author_role in ('student', 'teacher')),
  anonymous boolean not null default false,
  base_score integer not null default 0,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  check ((community_id is null) <> (class_id is null))
);
create index if not exists posts_created_idx on posts (created_at desc);
create index if not exists posts_author_idx on posts (author_id);

create table if not exists post_votes (
  post_id text not null references posts (id) on delete cascade,
  user_id text not null,
  value smallint not null check (value in (-1, 1)),
  primary key (post_id, user_id)
);

create table if not exists post_me_too (
  post_id text not null references posts (id) on delete cascade,
  user_id text not null,
  primary key (post_id, user_id)
);

create table if not exists poll_options (
  id text primary key,
  post_id text not null references posts (id) on delete cascade,
  text text not null,
  base_votes integer not null default 0,
  position integer not null default 0
);
create index if not exists poll_options_post_idx on poll_options (post_id);

create table if not exists poll_votes (
  post_id text not null references posts (id) on delete cascade,
  user_id text not null,
  option_id text not null references poll_options (id) on delete cascade,
  primary key (post_id, user_id)
);

create table if not exists comments (
  id text primary key,
  post_id text not null references posts (id) on delete cascade,
  -- deleting a comment deletes the replies beneath it
  parent_id text references comments (id) on delete cascade,
  author_id text,
  author_name text not null,
  role text not null check (role in ('student', 'teacher')),
  anonymous boolean not null default false,
  text text not null,
  base_score integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on comments (post_id);
create index if not exists comments_author_idx on comments (author_id);

create table if not exists comment_votes (
  comment_id text not null references comments (id) on delete cascade,
  user_id text not null,
  value smallint not null check (value in (-1, 1)),
  primary key (comment_id, user_id)
);
