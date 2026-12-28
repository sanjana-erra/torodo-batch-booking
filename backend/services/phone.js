
function normalizePhone(phone) {
  const digits = String(phone).replace(/\D/g, '');

  if (digits.length < 10) {
    throw new Error('Invalid phone number');
  }

  return digits.slice(-10);
}

module.exports = { normalizePhone };
