const { TransactionAudit } = require('../models');

async function checkIdempotency(req, res, amount, type) {
  const idempotencyKey = req.headers['x-idempotency-key'];
  if (!idempotencyKey) return null;

  const existing = await TransactionAudit.findOne({ idempotencyKey });
  if (existing) {
    res.status(409).json({ success: false, message: 'Duplicate transaction request detected.' });
    return true;
  }
  return false;
}

module.exports = { checkIdempotency };
