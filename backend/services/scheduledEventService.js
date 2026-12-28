
const db = require('../database/db');
const batches = require('../../batches.json');

const {
  processMonthlyFeeCheck
} = require('./monthlyCheckService');

const {
  processExpiredOffersInternal,
  offerNextPerson
} = require('./offerService');

function processScheduledEvents(at) {
  const date = new Date(at);

  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid event timestamp');
  }

  // Convert to Indian Standard Time.
  const indiaTime = new Date(
    date.getTime() + 5.5 * 60 * 60 * 1000
  );

  const month = [
    indiaTime.getUTCFullYear(),
    String(indiaTime.getUTCMonth() + 1).padStart(2, '0')
  ].join('-');

  const isMonthlyCheck =
    indiaTime.getUTCDate() === 8 &&
    indiaTime.getUTCHours() === 0 &&
    indiaTime.getUTCMinutes() === 0 &&
    indiaTime.getUTCSeconds() === 0 &&
    indiaTime.getUTCMilliseconds() === 0;

  const transaction = db.transaction(() => {
    // 1. Monthly fee check first.
    if (isMonthlyCheck) {
      processMonthlyFeeCheck(month, at);
    }

    // 2. Process expired offers in batches.json order.
    for (const batch of batches) {
      processExpiredOffersInternal(batch.id, at);
    }

    // 3. Fill all available places with offers.
    // 4. Preserve batches.json order.
    for (const batch of batches) {
      while (true) {
        const occupied = db.prepare(`
          SELECT COUNT(*) AS count
          FROM entries
          WHERE batch_id = ?
            AND status IN ('member', 'offered')
        `).get(batch.id).count;

        const waiting = db.prepare(`
          SELECT COUNT(*) AS count
          FROM entries
          WHERE batch_id = ?
            AND status = 'waiting'
        `).get(batch.id).count;

        if (occupied >= batch.places || waiting === 0) {
          break;
        }

        if (!offerNextPerson(batch.id, at)) {
          break;
        }
      }
    }
  });

  transaction();

  return {
    processed: true,
    monthlyCheck: isMonthlyCheck,
    month
  };
}

module.exports = { processScheduledEvents };
