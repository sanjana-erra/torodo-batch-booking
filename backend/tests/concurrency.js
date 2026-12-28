
const db = require('../database/db');

const TEST_BATCH = 'TEST20';
const BASE_PHONE = 9000000001;

const phones = Array.from(
  { length: 20 },
  (_, index) => String(BASE_PHONE + index)
);

async function runTest() {
  let batchCreated = false;

  try {
    // Check whether the test batch already exists.
    const existingBatch = db.prepare(
      'SELECT id FROM batches WHERE id = ?'
    ).get(TEST_BATCH);

    if (existingBatch) {
      throw new Error(
        'TEST20 batch already exists. Remove old test data first.'
      );
    }

    // Check whether test phone numbers are already used.
    const existingPhones = db.prepare(`
      SELECT phone
      FROM people
      WHERE phone IN (${phones.map(() => '?').join(',')})
    `).all(...phones);

    if (existingPhones.length > 0) {
      throw new Error(
        'Test phone numbers already exist. Use different numbers.'
      );
    }

    // Create a batch with exactly one available place.
    db.prepare(`
      INSERT INTO batches (
        id, name, venue, days, starts,
        ends, places, monthly_fee_inr
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      TEST_BATCH,
      'Concurrency Test',
      'Test Venue',
      '["Monday"]',
      '10:00',
      '11:00',
      1,
      100
    );

    batchCreated = true;

    console.log('Test batch created.');
    console.log('Sending 20 simultaneous join requests...');

    // Send all 20 requests simultaneously.
    const responses = await Promise.all(
      phones.map(async (phone) => {
        const response = await fetch(
          'http://localhost:3000/api/events',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              action: 'join',
              batch: TEST_BATCH,
              phone,
              at: new Date().toISOString()
            })
          }
        );

        if (!response.ok) {
          throw new Error(
            `Request failed with HTTP ${response.status}`
          );
        }

        return response.json();
      })
    );

    console.log('All requests completed.');

    // Check final database counts.
    const counts = db.prepare(`
      SELECT
        COUNT(CASE WHEN status = 'member' THEN 1 END) AS members,
        COUNT(CASE WHEN status = 'waiting' THEN 1 END) AS waiting
      FROM entries
      WHERE batch_id = ?
    `).get(TEST_BATCH);

    console.log('Members:', counts.members);
    console.log('Waiting:', counts.waiting);

    if (
      counts.members !== 1 ||
      counts.waiting !== 19 ||
      responses.length !== 20
    ) {
      throw new Error('Concurrency test FAILED.');
    }

    console.log('');
    console.log('SUCCESS: Concurrency test PASSED!');
    console.log('One member and 19 waiting.');
    console.log('Batch capacity was not exceeded.');

  } catch (error) {
    console.error('Concurrency test FAILED:', error.message);
    process.exitCode = 1;

  } finally {
    // Clean up only the records created by this test.
    if (batchCreated) {
      try {
        const cleanup = db.transaction(() => {
          db.prepare(
            'DELETE FROM entries WHERE batch_id = ?'
          ).run(TEST_BATCH);

          db.prepare(
            'DELETE FROM batches WHERE id = ?'
          ).run(TEST_BATCH);

          db.prepare(`
            DELETE FROM people
            WHERE phone IN (${phones.map(() => '?').join(',')})
              AND NOT EXISTS (
                SELECT 1 FROM entries
                WHERE entries.person_id = people.id
              )
              AND NOT EXISTS (
                SELECT 1 FROM payments
                WHERE payments.person_id = people.id
              )
              AND NOT EXISTS (
                SELECT 1 FROM history
                WHERE history.person_id = people.id
              )
          `).run(...phones);
        });

        cleanup();
        console.log('Test data cleaned up.');

      } catch (cleanupError) {
        console.error('Cleanup error:', cleanupError.message);
        process.exitCode = 1;
      }
    }

    db.close();
  }
}

runTest();