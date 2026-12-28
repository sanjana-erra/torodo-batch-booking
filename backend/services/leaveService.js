
const db = require('../database/db');
const { normalizePhone } = require('./phone');

function leaveBatch(batchId, phone, at) {
  const normalizedPhone = normalizePhone(phone);

  const transaction = db.transaction(() => {
    const person = db.prepare(`
      SELECT * FROM people
      WHERE phone = ?
    `).get(normalizedPhone);

    if (!person) return 'not_in';

    const entry = db.prepare(`
      SELECT * FROM entries
      WHERE batch_id = ?
        AND person_id = ?
        AND status IN ('member', 'waiting')
    `).get(batchId, person.id);

    if (!entry) return 'not_in';

    db.prepare(`
      UPDATE entries
      SET status = 'left',
          updated_at = ?
      WHERE id = ?
    `).run(at, entry.id);

    if (entry.status === 'member') {
      const nextPerson = db.prepare(`
        SELECT * FROM entries
        WHERE batch_id = ?
          AND status = 'waiting'
        ORDER BY joined_at, id
        LIMIT 1
      `).get(batchId);

      if (nextPerson) {
        db.prepare(`
          UPDATE entries
          SET status = 'member',
              updated_at = ?,
              member_since = ?
          WHERE id = ?
        `).run(at, at, nextPerson.id);
      }
    }

    return 'left';
  });

  return transaction.immediate();
}

module.exports = { leaveBatch };
