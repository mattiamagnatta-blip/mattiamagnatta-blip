-- Safe to run repeatedly.
CREATE TABLE IF NOT EXISTS opportunities (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug             text NOT NULL UNIQUE,
  name             text NOT NULL,
  organization     text NOT NULL,
  type             text NOT NULL CHECK (type IN ('summer_program','internship','competition','fellowship')),
  description      text NOT NULL,
  subjects         text[] NOT NULL DEFAULT '{}',
  -- Every nullable column below: NULL means "not stated", shown as "Check official site".
  grades           int[],
  eligibility_note text,
  format           text CHECK (format IN ('in_person','online','hybrid')),
  location         text,
  states           text[] NOT NULL DEFAULT '{}',
  program_dates    text,
  cost_type        text CHECK (cost_type IN ('free','paid','stipend')),
  cost_note        text,
  financial_aid    boolean,
  aid_note         text,
  deadline         date,
  deadline_note    text,
  official_url     text NOT NULL CHECK (official_url ~ '^https?://'),
  source_urls      text[] NOT NULL DEFAULT '{}',
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','archived')),
  last_verified_at date,
  submitter_email  text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  -- Nothing can be public without a source and a verification date.
  CONSTRAINT approved_is_verified CHECK (
    status <> 'approved' OR (last_verified_at IS NOT NULL AND cardinality(source_urls) > 0)
  )
);
CREATE INDEX IF NOT EXISTS opportunities_status_deadline ON opportunities (status, deadline);

CREATE TABLE IF NOT EXISTS sponsorships (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  opportunity_id    bigint NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  stripe_session_id text NOT NULL UNIQUE,
  payment_intent    text,
  amount_cents      int NOT NULL,
  starts_at         timestamptz NOT NULL,
  ends_at           timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sponsorships_opportunity ON sponsorships (opportunity_id, ends_at);

-- Students: an email address and nothing else about them. Unsubscribing deletes the row.
CREATE TABLE IF NOT EXISTS subscribers (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email           text NOT NULL UNIQUE,
  token           text NOT NULL UNIQUE,
  confirm_sent_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at    timestamptz
);

-- One row per subscriber per week, so a retried job never emails anyone twice.
CREATE TABLE IF NOT EXISTS digest_sends (
  subscriber_id bigint NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  week          date NOT NULL,
  PRIMARY KEY (subscriber_id, week)
);

-- "Today" is Pacific time, so a listing stays up through its deadline day across the mainland US.
CREATE OR REPLACE FUNCTION site_today() RETURNS date LANGUAGE sql STABLE AS
  $$ SELECT (now() AT TIME ZONE 'America/Los_Angeles')::date $$;

-- The only thing public pages and emails read. Expired and unapproved rows cannot leak past it.
DROP VIEW IF EXISTS visible_opportunities;
DROP VIEW IF EXISTS opportunity_state;
CREATE VIEW opportunity_state AS
  SELECT o.*,
    (o.deadline IS NOT NULL AND o.deadline < site_today()) AS expired,
    (o.last_verified_at IS NULL OR o.last_verified_at < site_today() - 60) AS stale,
    (o.deadline - site_today()) AS days_left,
    (SELECT max(s.ends_at) FROM sponsorships s
      WHERE s.opportunity_id = o.id AND s.starts_at <= now() AND s.ends_at > now()) AS sponsored_until
  FROM opportunities o;
CREATE VIEW visible_opportunities AS
  SELECT * FROM opportunity_state WHERE status = 'approved' AND NOT expired;
