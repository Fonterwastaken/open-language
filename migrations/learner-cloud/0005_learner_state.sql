-- Settings, word checks and shown explanations, one row an account. Additive.
CREATE TABLE IF NOT EXISTS learner_state (
 account_id TEXT PRIMARY KEY REFERENCES learner_accounts(id) ON DELETE CASCADE,
 payload TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
