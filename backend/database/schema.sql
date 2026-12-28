
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS batches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    days TEXT NOT NULL,
    starts TEXT NOT NULL,
    ends TEXT NOT NULL,
    places INTEGER NOT NULL CHECK (places > 0),
    monthly_fee_inr INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id TEXT NOT NULL,
    person_id INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (
        status IN ('member', 'waiting', 'left')
    ),
    joined_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    member_since TEXT,
    FOREIGN KEY (batch_id) REFERENCES batches(id),
    FOREIGN KEY (person_id) REFERENCES people(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_active_entry
ON entries(batch_id, person_id)
WHERE status IN ('member', 'waiting');

CREATE INDEX IF NOT EXISTS waiting_order
ON entries(batch_id, status, joined_at, id);

CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id TEXT NOT NULL,
    person_id INTEGER NOT NULL,
    month TEXT NOT NULL,
    paid_at TEXT NOT NULL,
    FOREIGN KEY (batch_id) REFERENCES batches(id),
    FOREIGN KEY (person_id) REFERENCES people(id),
    UNIQUE(batch_id, person_id, month)
);

CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id TEXT,
    person_id INTEGER NOT NULL,
    action TEXT NOT NULL,
    result TEXT NOT NULL,
    details TEXT,
    occurred_at TEXT NOT NULL,
    FOREIGN KEY (batch_id) REFERENCES batches(id),
    FOREIGN KEY (person_id) REFERENCES people(id)
);

CREATE INDEX IF NOT EXISTS history_person_order
ON history(person_id, occurred_at, id);
