
const db = require('../database/db');
const { normalizePhone } = require('./phone');

function joinBatch(batchId, phone, at) {
  const normalizedPhone = normalizePhone(phone);

  const transaction = db.transaction(() => {
    const batch = db.prepare(
      'SELECT * FROM batches WHERE id = ?'
    ).get(batchId);

    if (!batch) {
      throw new Error('Batch not found');
    }

    let person = db.prepare(
      'SELECT * FROM people WHERE phone = ?'
    ).get(normalizedPhone);

    if (!person) {
      const result = db.prepare(`
        INSERT INTO people (phone, created_at)
        VALUES (?, ?)
      `).run(normalizedPhone, at);

      person = { id: result.lastInsertRowid };
    }

    // Prevent duplicate active bookings.
    const existing = db.prepare(`
      SELECT id FROM entries
      WHERE batch_id = ?
        AND person_id = ?
        AND status IN ('member', 'waiting')
    `).get(batchId, person.id);

    if (existing) {
      return 'already_in';
    }

    // Prevent overlapping active batches on the same day.
    const activeEntries = db.prepare(`
      SELECT b.*
      FROM entries e
      JOIN batches b ON b.id = e.batch_id
      WHERE e.person_id = ?
        AND e.status IN ('member', 'waiting')
        AND e.batch_id != ?
    `).all(person.id, batchId);

    const newDays = JSON.parse(batch.days);

    for (const other of activeEntries) {
      const otherDays = JSON.parse(other.days);

      const sameDay = newDays.some(day =>
        otherDays.includes(day)
      );

      const timeOverlaps =
        batch.starts < other.ends &&
        batch.ends > other.starts;

      if (sameDay && timeOverlaps) {
        return 'time_clash';
      }
    }

    const memberCount = db.prepare(`
      SELECT COUNT(*) AS total
      FROM entries
      WHERE batch_id = ? AND status = 'member'
    `).get(batchId).total;

    const waitingCount = db.prepare(`
      SELECT COUNT(*) AS total
      FROM entries
      WHERE batch_id = ? AND status = 'waiting'
    `).get(batchId).total;

    const status =
      memberCount < batch.places && waitingCount === 0
        ? 'member'
        : 'waiting';

    const result = db.prepare(`
      INSERT INTO entries (
        batch_id, person_id, status,
        joined_at, updated_at, member_since
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      batchId,
      person.id,
      status,
      at,
      at,
      status === 'member' ? at : null
    );

    if (status === 'member') {
      return 'member';
    }

    const waitingPosition = db.prepare(`
      SELECT COUNT(*) AS total
      FROM entries
      WHERE batch_id = ?
        AND status = 'waiting'
        AND (
          joined_at < ?
          OR (joined_at = ? AND id <= ?)
        )
    `).get(
      batchId,
      at,
      at,
      result.lastInsertRowid
    ).total;

    return `waiting_${waitingPosition}`;
  });

  return transaction.immediate();
}

module.exports = { joinBatch };
