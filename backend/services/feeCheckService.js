
const db = require('../database/db');

function offerNextPerson(batchId, at) {
  const nextPerson = db.prepare(`
    SELECT * FROM entries
    WHERE batch_id = ? AND status = 'waiting'
    ORDER BY joined_at, id
    LIMIT 1
  `).get(batchId);

  if (!nextPerson) return false;

  const expiry = new Date(
    new Date(at).getTime() + 24 * 60 * 60 * 1000
  ).toISOString();

  db.prepare(`
    UPDATE entries
    SET status = 'offered',
        updated_at = ?,
        offer_expires_at = ?
    WHERE id = ?
  `).run(at, expiry, nextPerson.id);

  db.prepare(`
    INSERT INTO history (
      batch_id, person_id, action,
      result, details, occurred_at
    )
    VALUES (?, ?, 'offer', 'offered', ?, ?)
  `).run(
    batchId,
    nextPerson.person_id,
    `Offer expires at ${expiry}`,
    at
  );

  return true;
}

function getIndiaDate(at) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(at));

  const values = {};

  for (const part of parts) {
    values[part.type] = part.value;
  }

  return {
    year: values.year,
    month: values.month,
    day: Number(values.day)
  };
}

function processFeeChecks(at) {
  const date = getIndiaDate(at);

  // Fee check runs from the 8th onwards.
  if (date.day < 8) return;

  const month = `${date.year}-${date.month}`;
  const monthStart = `${month}-01T00:00:00+05:30`;
  const checkTime = `${month}-08T00:00:00+05:30`;

  const transaction = db.transaction(() => {
    const batches = db.prepare(`
      SELECT * FROM batches ORDER BY rowid
    `).all();

    for (const batch of batches) {
      const unpaidMembers = db.prepare(`
        SELECT e.*, p.phone
        FROM entries e
        JOIN people p ON p.id = e.person_id
        WHERE e.batch_id = ?
          AND e.status = 'member'
          AND e.member_since < ?
          AND NOT EXISTS (
            SELECT 1 FROM payments pay
            WHERE pay.batch_id = e.batch_id
              AND pay.person_id = e.person_id
              AND pay.month = ?
          )
      `).all(batch.id, monthStart, month);

      for (const member of unpaidMembers) {
        db.prepare(`
          UPDATE entries
          SET status = 'left',
              updated_at = ?,
              offer_expires_at = NULL
          WHERE id = ?
        `).run(checkTime, member.id);

        db.prepare(`
          INSERT INTO history (
            batch_id, person_id, action,
            result, details, occurred_at
          )
          VALUES (?, ?, 'fee_check', 'left', ?, ?)
        `).run(
          batch.id,
          member.person_id,
          `Removed for unpaid fees in ${month}`,
          checkTime
        );
      }

      // Fill available places without exceeding capacity.
      while (true) {
        const occupied = db.prepare(`
          SELECT COUNT(*) AS total
          FROM entries
          WHERE batch_id = ?
            AND status IN ('member', 'offered')
        `).get(batch.id).total;

        if (occupied >= batch.places) break;

        if (!offerNextPerson(batch.id, checkTime)) break;
      }
    }
  });

  transaction();
}

module.exports = { processFeeChecks };
