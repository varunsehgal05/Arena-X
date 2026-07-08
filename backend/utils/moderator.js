const { checkContentSafety } = require('./profanityFilter');
const { ChatViolation } = require('../models/index');
const User = require('../models/User');
const db = require('./db');
const pusher = require('./pusher');
const crypto = require('crypto');

/**
 * Moderates a message by scanning for prohibited content.
 * Increments user warnings, logs the violation, and bans user if warnings reach 3.
 * @param {string} userId - ID of the sender
 * @param {string} content - Message text content
 * @returns {Promise<object>} { isViolating: boolean, type: string|null, warningNumber: number|null, isBanned: boolean, message: string|null }
 */
async function moderateMessage(userId, content) {
  const safety = checkContentSafety(content);
  if (!safety.isViolating) {
    return { isViolating: false };
  }

  const user = await User.findById(userId);
  if (!user) {
    return { isViolating: true, message: 'User not found' };
  }

  // Get current warnings count
  const violationCount = await ChatViolation.countDocuments({ user: userId });
  const nextWarningNumber = violationCount + 1;
  const isBanned = nextWarningNumber >= 3;

  // Save the violation record in MongoDB
  await ChatViolation.create({
    user: userId,
    messageContent: content,
    type: safety.type,
    warningNumber: nextWarningNumber,
    isBannedAtThisStep: isBanned
  });

  // Save the violation record in PostgreSQL
  try {
    const violationId = crypto.randomUUID();
    const pgViolationType = (safety.type || 'PROFANITY').toUpperCase();
    await db.query(
      'INSERT INTO chat_violations (id, "userId", "messageContent", type, "warningNumber", "isBanned", "createdAt") VALUES ($1, $2, $3, $4::"ViolationType", $5, $6, NOW())',
      [violationId, userId, content, pgViolationType, nextWarningNumber, isBanned]
    );
  } catch (pgErr) {
    console.error("Failed to save violation to PostgreSQL:", pgErr);
  }

  // Update user's warnings counter in conductRecord (if exists) and check for ban
  if (!user.conductRecord) {
    user.conductRecord = { warnings: 0 };
  }
  user.conductRecord.warnings = nextWarningNumber;

  const bannedReason = `Banned: 3 warning strikes reached for sending prohibited content (${safety.type}).`;

  if (isBanned) {
    user.banned = true;
    user.bannedReason = bannedReason;

    // Sync ban status to PostgreSQL and invalidate refresh tokens
    try {
      await db.query(
        'UPDATE users SET banned = true, "bannedReason" = $2 WHERE id = $1',
        [userId, bannedReason]
      );
      await db.query('DELETE FROM refresh_tokens WHERE "userId" = $1', [userId]);
    } catch (pgErr) {
      console.error("Failed to update PostgreSQL ban/sessions:", pgErr);
    }

    // Trigger Pusher force-logout push event
    pusher.trigger(`private-user-${userId}`, 'force-logout', {
      reason: bannedReason
    });
  }
  await user.save();

  // Create in-app notification
  try {
    const Notification = require('../models/Notification');
    await Notification.create({
      user: userId,
      type: 'report',
      title: isBanned ? 'Account Banned' : `Warning Strike ${nextWarningNumber}/3`,
      body: isBanned
        ? `Your account has been banned due to repeated chat safety violations (3 warnings).`
        : `A safety violation was detected. You have received strike ${nextWarningNumber}/3. Reaching 3 strikes will result in a ban.`,
      link: '/settings'
    });
  } catch (err) {
    console.error("Failed to save in-app strike notification:", err);
  }

  // Dispatch warning email via Next.js React Email API route
  if (user.email) {
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const fetchFn = globalThis.fetch || require('node-fetch');
    fetchFn(`${clientUrl}/api/v1/emails/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: user.email,
        name: user.name || user.username,
        warningNumber: nextWarningNumber,
        content: content,
        isBanned: isBanned,
        type: safety.type
      })
    }).catch(err => console.error("Moderator email API dispatch failed:", err));
  }

  return {
    isViolating: true,
    type: safety.type,
    warningNumber: nextWarningNumber,
    isBanned,
    message: isBanned
      ? 'Message blocked. You have been banned due to repeated chat safety violations (3 warnings).'
      : `Message blocked. Violation detected (${safety.type}). Warning ${nextWarningNumber} of 3.`
  };
}

module.exports = {
  moderateMessage
};
