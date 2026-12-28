
const db = require('../database/db');
const { normalizePhone } = require('./phone');

function payFee(batchId, phone, month, at) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error('Month must be in YYYY-MM format');
  }

  const normalizedPhone = normalizePhone(phone);

  const transaction = db.transaction(() => {
    const person = db.prepare(`
      SELECT * FROM people
      WHERE phone = ?
    `).get(normalizedPhone);

    if (!person) return 'not_member';

    const entry = db.prepare(`
      SELECT * FROM entries
      WHERE batch_id = ?
        AND person_id = ?
        AND status = 'member'
    `).get(batchId, person.id);

    if (!entry) return 'not_member';

    const existingPayment = db.prepare(`
      SELECT id FROM payments
      WHERE batch_id = ?
        AND person_id = ?
        AND month = ?
    `).get(batchId, person.id, month);

    if (existingPayment) return 'already_paid';

    db.prepare(`
      INSERT INTO payments (
        batch_id,
        person_id,
        month,
        paid_at
      )
      VALUES (?, ?, ?, ?)
    `).run(batchId, person.id, month, at);

    db.prepare(`
      INSERT INTO history (
        batch_id,
        person_id,
        action,
        result,
        details,
        occurred_at
      )
      VALUES (?, ?, 'pay', 'paid', ?, ?)
    `).run(
      batchId,
      person.id,
      `Payment recorded for ${month}`,
      at
    );

    return 'paid';
  });

  return transaction();
}

module.exports = { payFee };
