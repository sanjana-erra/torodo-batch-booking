
const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');
const { joinBatch } = require('../services/bookingService');

const phone = '7888880001';
const at = '2026-12-28T10:00:00+05:30';

const batches = [
  ['CLASH_A', '["Monday"]', '10:00', '11:00'],
  ['CLASH_B', '["Monday"]', '10:30', '11:30'],
  ['CLASH_C', '["Monday"]', '11:00', '12:00'],
  ['CLASH_D', '["Tuesday"]', '10:00', '11:00']
];

test('Time clash and back-to-back booking rules', () => {
  for (const batch of batches) {
    db.prepare(`
      INSERT INTO batches
      (id, name, venue, days, starts, ends, places, monthly_fee_inr)
      VALUES (?, 'Test Batch', 'Test Venue', ?, ?, ?, 2, 100)
    `).run(...batch);
  }

  // First booking is accepted.
  assert.equal(joinBatch('CLASH_A', phone, at), 'member');

  // Overlapping booking on the same day is rejected.
  assert.equal(joinBatch('CLASH_B', phone, at), 'time_clash');

  // Back-to-back booking is accepted.
  assert.equal(joinBatch('CLASH_C', phone, at), 'member');

  // Booking on a different day is accepted.
  assert.equal(joinBatch('CLASH_D', phone, at), 'member');
});

after(() => {
  const cleanup = db.transaction(() => {
    for (const [batchId] of batches) {
      db.prepare(
        'DELETE FROM entries WHERE batch_id = ?'
      ).run(batchId);

      db.prepare(
        'DELETE FROM batches WHERE id = ?'
      ).run(batchId);
    }

    db.prepare(`
      DELETE FROM people
      WHERE phone = ?
        AND NOT EXISTS (
          SELECT 1 FROM entries WHERE person_id = people.id
        )
        AND NOT EXISTS (
          SELECT 1 FROM payments WHERE person_id = people.id
        )
        AND NOT EXISTS (
          SELECT 1 FROM history WHERE person_id = people.id
        )
    `).run(phone);
  });

  cleanup();
  db.close();
});
