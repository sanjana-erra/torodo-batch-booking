
const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');
const { joinBatch } = require('../services/bookingService');
const { leaveBatch } = require('../services/leaveService');
const { normalizePhone } = require('../services/phone');

let counter = 0;
const testBatches = [];
const testPhones = [];

function createBatch(places = 1) {
  counter++;

  const batchId = `AUTO${counter}`;
  const phone1 = String(7000000000 + counter * 10);
  const phone2 = String(7000000001 + counter * 10);

  db.prepare(`
    INSERT INTO batches
    (id, name, venue, days, starts, ends, places, monthly_fee_inr)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    batchId,
    'Automated Test Batch',
    'Test Venue',
    '["Monday"]',
    '10:00',
    '11:00',
    places,
    100
  );

  testBatches.push(batchId);
  testPhones.push(phone1, phone2);

  return { batchId, phone1, phone2 };
}

const time = '2026-12-28T10:00:00+05:30';

// Test 1: First person gets a free place.
test('First person joins as member', () => {
  const { batchId, phone1 } = createBatch(1);

  const result = joinBatch(batchId, phone1, time);

  assert.equal(result, 'member');
});

// Test 2: Full batch puts the next person on waiting list.
test('Full batch puts person on waiting list', () => {
  const { batchId, phone1, phone2 } = createBatch(1);

  joinBatch(batchId, phone1, time);

  const result = joinBatch(
    batchId,
    phone2,
    '2026-12-28T10:01:00+05:30'
  );

  assert.equal(result, 'waiting_1');
});

// Test 3: Phone numbers are normalized.
test('Phone number uses last ten digits', () => {
  const result = normalizePhone('+91 98765 43210');

  assert.equal(result, '9876543210');
});

// Test 4: Duplicate active booking is rejected.
test('Same person cannot join the same batch twice', () => {
  const { batchId, phone1 } = createBatch(2);

  const first = joinBatch(batchId, phone1, time);
  const second = joinBatch(batchId, phone1, time);

  assert.equal(first, 'member');
  assert.equal(second, 'already_in');
});

// Test 5: First waiting person becomes a member when someone leaves.
test('Next waiting person is promoted when member leaves', () => {
  const { batchId, phone1, phone2 } = createBatch(1);

  joinBatch(batchId, phone1, time);

  joinBatch(
    batchId,
    phone2,
    '2026-12-28T10:01:00+05:30'
  );

  const result = leaveBatch(batchId, phone1, time);

  assert.equal(result, 'left');

  const promoted = db.prepare(`
    SELECT status FROM entries
    WHERE batch_id = ?
      AND person_id = (
        SELECT id FROM people WHERE phone = ?
      )
  `).get(batchId, phone2);

  assert.equal(promoted.status, 'member');
});

// Clean up test records.
after(() => {
  const cleanup = db.transaction(() => {
    for (const batchId of testBatches) {
      db.prepare('DELETE FROM entries WHERE batch_id = ?')
        .run(batchId);

      db.prepare('DELETE FROM batches WHERE id = ?')
        .run(batchId);
    }

    for (const phone of testPhones) {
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
    }
  });

  cleanup();
  db.close();
});
