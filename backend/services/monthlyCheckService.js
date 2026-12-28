
const db = require('../database/db');

function processMonthlyFeeCheck(month, at) {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new Error('Month must be in YYYY-MM format');
  }

  const firstDay = new Date(
    `${month}-01T00:00:00+05:30`
  ).getTime();

  const transaction = db.transaction(() => {
    const members = db.prepare(`
      SELECT e.*, p.phone
      FROM entries e
      JOIN people p ON p.id = e.person_id
      WHERE e.status = 'member'
    `).all();

    const removed = [];

    for (const member of members) {
      // Members who joined on or after the first
      // day of this month are exempt.
      if (
        member.member_since &&
        new Date(member.member_since).getTime() >= firstDay
      ) {
        continue;
      }

      const payment = db.prepare(`
        SELECT id FROM payments
        WHERE batch_id = ?
          AND person_id = ?
          AND month = ?
      `).get(member.batch_id, member.person_id, month);

      if (payment) continue;

      db.prepare(`
        UPDATE entries
        SET status = 'left',
            updated_at = ?,
            offer_expires_at = NULL
        WHERE id = ?
      `).run(at, member.id);

      db.prepare(`
        INSERT INTO history (
          batch_id, person_id, action,
          result, details, occurred_at
        )
        VALUES (?, ?, 'monthly_fee_check', 'left', ?, ?)
      `).run(
        member.batch_id,
        member.person_id,
        `Removed for unpaid fee: ${month}`,
        at
      );

      removed.push({
        batch: member.batch_id,
        phone: member.phone
      });
    }

    return removed;
  });

  return transaction();
}

module.exports = { processMonthlyFeeCheck };
