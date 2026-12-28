
const { joinBatch } = require('./bookingService');
const { leaveBatch } = require('./leaveService');

function processEvent(event) {
  const { action, batch, phone, at } = event;

  if (!action || !batch || !phone || !at) {
    throw new Error('Missing required event fields');
  }

  switch (action) {
    case 'join':
      return joinBatch(batch, phone, at);

    case 'leave':
      return leaveBatch(batch, phone, at);

    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

module.exports = { processEvent };
