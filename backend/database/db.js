
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const db = new Database(
  path.join(__dirname, 'batches.db')
);

db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 10000');

const schema = fs.readFileSync(
  path.join(__dirname, 'schema.sql'),
  'utf8'
);

// Create missing tables.
db.exec(schema);

// Migrate the old entries table if it supports "offered".
const entryTable = db.prepare(`
  SELECT sql
  FROM sqlite_master
  WHERE type = 'table' AND name = 'entries'
`).get();

if (entryTable && entryTable.sql.includes("'offered'")) {
  const migrateEntries = db.transaction(() => {
    db.exec(`
      DROP INDEX IF EXISTS unique_active_entry;

      CREATE TABLE entries_new (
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

      INSERT INTO entries_new (
        id, batch_id, person_id, status,
        joined_at, updated_at, member_since
      )
      SELECT
        id, batch_id, person_id,
        CASE
          WHEN status = 'offered' THEN 'waiting'
          ELSE status
        END,
        joined_at, updated_at, member_since
      FROM entries
      WHERE status IN ('member', 'waiting', 'offered', 'left');

      DROP TABLE entries;

      ALTER TABLE entries_new RENAME TO entries;

      CREATE UNIQUE INDEX unique_active_entry
      ON entries(batch_id, person_id)
      WHERE status IN ('member', 'waiting');

      CREATE INDEX waiting_order
      ON entries(batch_id, status, joined_at, id);
    `);
  });

  migrateEntries();
}

// Ensure all schema indexes exist.
db.exec(schema);

// Load batch information.
const batchesPath = path.resolve(
  __dirname,
  '../../batches.json'
);

const batches = JSON.parse(
  fs.readFileSync(batchesPath, 'utf8')
);

const insertBatch = db.prepare(`
  INSERT OR IGNORE INTO batches
  (id, name, venue, days, starts, ends, places, monthly_fee_inr)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const seedBatches = db.transaction(() => {
  for (const batch of batches) {
    insertBatch.run(
      batch.id,
      batch.name,
      batch.venue,
      JSON.stringify(batch.days),
      batch.starts,
      batch.ends,
      batch.places,
      batch.monthly_fee_inr
    );
  }
});

seedBatches();

console.log('Database connected successfully!');
console.log(`${batches.length} batches loaded.`);

module.exports = db;
