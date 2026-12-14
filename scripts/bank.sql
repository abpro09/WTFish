BEGIN;
CREATE SCHEMA IF NOT EXISTS fish;
CREATE TABLE IF NOT EXISTS fish.users (
 id text PRIMARY KEY, name text UNIQUE NOT NULL, password text NOT NULL,
 admin boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS fish.sessions (
 hash text PRIMARY KEY, owner text NOT NULL REFERENCES fish.users, expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS fish.assets (
 hash text PRIMARY KEY, data bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS fish.questions (
 id text PRIMARY KEY, body jsonb NOT NULL, fingerprint text NOT NULL,
 published boolean NOT NULL DEFAULT false, version integer NOT NULL DEFAULT 1,
 batch text NOT NULL
);
CREATE INDEX IF NOT EXISTS fish_hash ON fish.questions(fingerprint);
CREATE UNIQUE INDEX IF NOT EXISTS fish_unique_live ON fish.questions(fingerprint) WHERE published;
CREATE INDEX IF NOT EXISTS fish_filter ON fish.questions((body->>'exam'),(body->>'subject'),(body->>'chapter')) WHERE published;
CREATE TABLE IF NOT EXISTS fish.revisions (
 id text REFERENCES fish.questions, version integer, body jsonb NOT NULL, published boolean NOT NULL,
 actor text NOT NULL, changed timestamptz DEFAULT now(), PRIMARY KEY(id,version)
);
CREATE TABLE IF NOT EXISTS fish.saved (
 owner text REFERENCES fish.users, id text REFERENCES fish.questions, PRIMARY KEY(owner,id)
);
CREATE TABLE IF NOT EXISTS fish.attempts (
 id text PRIMARY KEY, owner text REFERENCES fish.users, items jsonb NOT NULL,
 deadline timestamptz NOT NULL, responses jsonb NOT NULL DEFAULT '{}', result jsonb,
 started timestamptz NOT NULL DEFAULT now(), updated integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS fish_history ON fish.attempts(owner,started DESC);
CREATE TABLE IF NOT EXISTS fish.limits (key text PRIMARY KEY, hits integer NOT NULL, until_at timestamptz NOT NULL);
COMMIT;
