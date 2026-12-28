
const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');
const { joinBatch } = require('../services/bookingService');
const { leaveBatch } = require('../services/leaveService');

const batchId = 'LEAVE_STATUS_TEST';

const phones = [
  '7888884001',
  '7888884002',
  '7888884003',
  '7888884004'
];

const at = '2026-12-28T10:00:00+05:30';

test('Waiting person can leave and next waiting person is promoted', () => {
  db.prepare(`
    INSERT OR IGNORE INTO batches
    (id, name, venue, days, starts, ends, places, monthly_fee_inr)
    VALUES (?, 'Leave Test', 'Test Venue', '["Monday"]',
            '10:00', '11:00', 1, 100)
  `).run(batchId);

  // First person becomes a member.
  assert.equal(joinBatch(batchId, phones[0], at), 'member');

  // Remaining people join the waiting list.
  assert.equal(
    joinBatch(batchId, phones[1], '2026-12-28T10:01:00+05:30'),
    'waiting_1'
  );

  assert.equal(
    joinBatch(batchId, phones[2], '2026-12-28T10:02:00+05:30'),
    'waiting_2'
  );

  assert.equal(
    joinBatch(batchId, phones[3], '2026-12-28T10:03:00+05:30'),
    'waiting_3'
  );

  // A waiting person can leave.
  assert.equal(leaveBatch(batchId, phones[1], at), 'left');

  const person2 = db.prepare(
    'SELECT id FROM people WHERE phone = ?'
  ).get(phones[1]);

  const entry2 = db.prepare(`
    SELECT status FROM entries
    WHERE batch_id = ? AND person_id = ?
  `).get(batchId, person2.id);

  assert.equal(entry2.status, 'left');

  // When the member leaves, the first remaining waiter is promoted.
  assert.equal(leaveBatch(batchId, phones[0], at), 'left');

  const person3 = db.prepare(
    'SELECT id FROM people WHERE phone = ?'
  ).get(phones[2]);

  const entry3 = db.prepare(`
    SELECT status FROM entries
    WHERE batch_id = ? AND person_id = ?
  `).get(batchId, person3.id);

  assert.equal(entry3.status, 'member');

  // The next person remains waiting.
  const person4 = db.prepare(
    'SELECT id FROM people WHERE phone = ?'
  ).get(phones[3]);

  const entry4 = db.prepare(`
    SELECT status FROM entries
    WHERE batch_id = ? AND person_id = ?
  `).get(batchId, person4.id);

  assert.equal(entry4.status, 'waiting');
});

after(() => {
  const cleanup = db.transaction(() => {
    const people = db.prepare(`
      SELECT person_id FROM entries WHERE batch_id = ?
    `).all(batchId);

    db.prepare('DELETE FROM history WHERE batch_id = ?')
      .run(batchId);

    db.prepare('DELETE FROM entries WHERE batch_id = ?')
      .run(batchId);

    db.prepare('DELETE FROM payments WHERE batch_id = ?')
      .run(batchId);

    db.prepare('DELETE FROM batches WHERE id = ?')
      .run(batchId);

    for (const person of people) {
      db.prepare(`
        DELETE FROM people
        WHERE id = ?
          AND NOT EXISTS (
            SELECT 1 FROM entries WHERE person_id = ?
          )
          AND NOT EXISTS (
            SELECT 1 FROM payments WHERE person_id = ?
          )
          AND NOT EXISTS (
            SELECT 1 FROM history WHERE person_id = ?
          )
      `).run(
        person.person_id,
        person.person_id,
        person.person_id,
        person.person_id
      );
    }
  });

  cleanup();
  db.close();
});
