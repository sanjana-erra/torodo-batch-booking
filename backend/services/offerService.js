
const db = require('../database/db');
const { normalizePhone } = require('./phone');

function offerNextPerson(batchId, at) {
  const nextPerson = db.prepare(`
    SELECT * FROM entries
    WHERE batch_id = ?
      AND status = 'waiting'
    ORDER BY joined_at, id
    LIMIT 1
  `).get(batchId);

  if (!nextPerson) return null;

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

  return nextPerson;
}

function processExpiredOffersInternal(batchId, at) {
  const expiredOffers = db.prepare(`
    SELECT * FROM entries
    WHERE batch_id = ?
      AND status = 'offered'
      AND offer_expires_at <= ?
    ORDER BY offer_expires_at, id
  `).all(batchId, at);

  for (const entry of expiredOffers) {
    const expiry = entry.offer_expires_at;

    db.prepare(`
      UPDATE entries
      SET status = 'left',
          updated_at = ?,
          offer_expires_at = NULL
      WHERE id = ?
    `).run(expiry, entry.id);

    db.prepare(`
      INSERT INTO history (
        batch_id, person_id, action,
        result, details, occurred_at
      )
      VALUES (?, ?, 'expiry', 'no_offer', ?, ?)
    `).run(
      batchId,
      entry.person_id,
      'Offer expired',
      expiry
    );

    offerNextPerson(batchId, expiry);
  }
}

function processExpiredOffers(batchId, at) {
  const transaction = db.transaction(() => {
    processExpiredOffersInternal(batchId, at);
  });

  transaction();
}

function acceptOffer(batchId, phone, at) {
  const normalizedPhone = normalizePhone(phone);

  const transaction = db.transaction(() => {
    processExpiredOffersInternal(batchId, at);

    const person = db.prepare(`
      SELECT * FROM people
      WHERE phone = ?
    `).get(normalizedPhone);

    if (!person) return 'no_offer';

    const entry = db.prepare(`
      SELECT * FROM entries
      WHERE batch_id = ?
        AND person_id = ?
        AND status = 'offered'
        AND offer_expires_at > ?
    `).get(batchId, person.id, at);

    if (!entry) return 'no_offer';

    db.prepare(`
      UPDATE entries
      SET status = 'member',
          updated_at = ?,
          member_since = ?,
          offer_expires_at = NULL
      WHERE id = ?
    `).run(at, at, entry.id);

    db.prepare(`
      INSERT INTO history (
        batch_id, person_id, action,
        result, details, occurred_at
      )
      VALUES (?, ?, 'accept', 'member', ?, ?)
    `).run(
      batchId,
      person.id,
      'Offer accepted',
      at
    );

    return 'member';
  });

  return transaction();
}

module.exports = {
  offerNextPerson,
  acceptOffer,
  processExpiredOffers,
  processExpiredOffersInternal
};
