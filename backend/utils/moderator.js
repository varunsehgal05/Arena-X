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

  // Exempt privileged roles from moderation penalties
  if (user.role && ['ADMIN', 'SUB_ADMIN', 'OWNER', 'CREATOR'].includes(user.role.toUpperCase())) {
    return { isViolating: false };
  }

  // Get current warnings count
  const violationCount = await ChatViolation.countDocuments({ user: userId });
  const nextWarningNumber = violationCount + 1;

  let actionTaken = 'warn'; // warn, mute, review
  let muteDuration = 0;

  if (nextWarningNumber === 1) {
    actionTaken = 'warn';
  } else if (nextWarningNumber === 2) {
    actionTaken = 'mute';
    muteDuration = 24 * 60 * 60 * 1000; // 24 hours
  } else if (nextWarningNumber >= 3) {
    actionTaken = 'review';
    muteDuration = 7 * 24 * 60 * 60 * 1000; // 7 days mute during review
  }

  // Save the violation record in MongoDB
  await ChatViolation.create({
    user: userId,
    messageContent: content,
    type: safety.type,
    warningNumber: nextWarningNumber,
    isBannedAtThisStep: false
  });

  // Save the violation record in PostgreSQL
  try {
    const violationId = crypto.randomUUID();
    const pgViolationType = (safety.type || 'PROFANITY').toUpperCase();
    await db.query(
      'INSERT INTO chat_violations (id, "userId", "messageContent", type, "warningNumber", "isBanned", "createdAt") VALUES ($1, $2, $3, $4::"ViolationType", $5, $6, NOW())',
      [violationId, userId, content, pgViolationType, nextWarningNumber, false]
    );
  } catch (pgErr) {
    console.error("Failed to save violation to PostgreSQL:", pgErr);
  }

  // Update user's warnings counter in conductRecord (if exists) and check for ban/mute
  if (!user.conductRecord) {
    user.conductRecord = { warnings: 0 };
  }
  user.conductRecord.warnings = nextWarningNumber;

  if (muteDuration > 0) {
    user.mutedUntil = new Date(Date.now() + muteDuration);
  }

  if (actionTaken === 'review') {
    user.isHighRisk = true;
    user.requiresKyc = true;
  }
  await user.save();

  // Create in-app notification
  try {
    const Notification = require('../models/Notification');
    let title = `Warning Strike ${nextWarningNumber}`;
    let body = `A safety violation was detected. You have received strike ${nextWarningNumber}.`;
    if (actionTaken === 'mute') {
      title = `Account Muted (24h) — Strike ${nextWarningNumber}`;
      body = `Your account has been temporarily muted for 24 hours due to chat safety violations.`;
    } else if (actionTaken === 'review') {
      title = `Account Under Review — Strike ${nextWarningNumber}`;
      body = `Your account has been muted for 7 days and is under administrator review due to repeated chat safety violations.`;
    }

    await Notification.create({
      user: userId,
      type: 'report',
      title,
      body,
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
        isBanned: false,
        type: safety.type
      })
    }).catch(err => console.error("Moderator email API dispatch failed:", err));
  }

  return {
    isViolating: true,
    type: safety.type,
    warningNumber: nextWarningNumber,
    isBanned: false,
    message: actionTaken === 'mute'
      ? 'Message blocked. Your account has been temporarily muted for 24 hours due to chat safety violations.'
      : actionTaken === 'review'
        ? 'Message blocked. Your account has been muted for 7 days and placed under review due to repeated violations.'
        : `Message blocked. Violation detected (${safety.type}). Warning strike ${nextWarningNumber} of 3.`
  };
}

module.exports = {
  moderateMessage
};
