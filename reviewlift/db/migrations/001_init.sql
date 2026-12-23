create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table login_tokens (
  token_hash text primary key,
  email text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index on login_tokens (email, created_at);

create table sessions (
  token_hash text primary key,
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null
);

create table businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references users on delete cascade,
  slug text not null unique,
  name text not null check (name <> ''),
  -- Required because every email must show it.
  mailing_address text not null check (mailing_address <> ''),
  google_review_url text not null check (google_review_url like 'https://%'),
  created_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  name text not null,
  email text not null check (email = lower(email)),
  email_hash text not null,
  -- Nobody can be stored without a record of when and how they agreed.
  consent_at timestamptz not null default now(),
  consent_method text not null check (consent_method <> ''),
  created_at timestamptz not null default now(),
  unique (business_id, email)
);

-- Keyed by email hash, not customer, so deleting and re-adding someone neither
-- clears their opt-out nor lets them be asked twice.
create table unsubscribes (
  business_id uuid not null references businesses on delete cascade,
  email_hash text not null,
  created_at timestamptz not null default now(),
  primary key (business_id, email_hash)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  email_hash text not null,
  kind text not null check (kind in ('request', 'reminder')),
  -- sending: claimed, provider has not confirmed. Never resent, to avoid duplicates.
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  token text not null unique,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  -- One request and one reminder per person, ever.
  unique (business_id, email_hash, kind)
);

create table link_events (
  id bigint generated always as identity primary key,
  business_id uuid not null references businesses on delete cascade,
  source text not null check (source in ('email', 'link', 'qr')),
  created_at timestamptz not null default now()
);
create index on link_events (business_id, source);

create table replies (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  reviewer_name text not null default '',
  stars smallint check (stars between 1 and 5),
  review_text text not null default '',
  ai_draft text,
  reply_text text not null default '',
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  check (approved_at is null or reply_text <> '')
);
create index on replies (business_id, created_at desc);

-- One row per AI call, for the daily limit. Separate from replies so deleting a
-- reply does not hand back quota.
create table ai_calls (
  business_id uuid not null references businesses on delete cascade,
  created_at timestamptz not null default now()
);
create index on ai_calls (business_id, created_at);
