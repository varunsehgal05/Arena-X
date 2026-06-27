// ============================================================
// ARENA X — Text & Image Content Moderation Service
// Secure: Toxicity detection, bad-words filtering, automatic ban gates
// ============================================================

import { Filter } from "bad-words";
import { prisma } from "./prisma";

const filter = new Filter();

// Additional custom gaming/cyberpunk bad words to expand coverage
const CUSTOM_BAD_WORDS = [
  "hack", "aimbot", "wallhack", "cheat", "scam", "nigger", "faggot", "rape"
];
filter.addWords(...CUSTOM_BAD_WORDS);

export interface ModerationResult {
  isToxic: boolean;
  cleanedText: string;
  matchedProfanity: boolean;
  warningsCount?: number;
  shouldBan?: boolean;
}

// ─── MODERATE TEXT ───────────────────────────────────────────

export async function moderateText(
  userId: string,
  rawText: string
): Promise<ModerationResult> {
  const lowercaseText = rawText.toLowerCase();

  // 1. Bad Words / Profanity Check
  const matchedProfanity = filter.isProfane(lowercaseText);
  let cleanedText = rawText;

  if (matchedProfanity) {
    try {
      cleanedText = filter.clean(rawText);
    } catch {
      cleanedText = rawText.replace(/[a-zA-Z]/g, "*");
    }
  }

  // 2. Perspective API Toxicity check (fallback to local thresholds)
  let isToxic = matchedProfanity;

  if (process.env.PERSPECTIVE_API_KEY) {
    try {
      const response = await fetch(
        `https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze?key=${process.env.PERSPECTIVE_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            comment: { text: rawText },
            languages: ["en"],
            requestedAttributes: { TOXICITY: {} },
          }),
        }
      );
      const data = await response.json();
      const score = data.attributeScores?.TOXICITY?.summaryScore?.value || 0;
      if (score >= 0.7) {
        isToxic = true;
      }
    } catch (err) {
      console.error("Perspective API call failed:", err);
    }
  }

  // 3. User Misconduct warning / automatic ban rules (3-strike policy)
  let warningsCount = 0;
  let shouldBan = false;

  if (isToxic) {
    // Increment warnings counter
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { warnings: true },
    });

    if (user) {
      warningsCount = user.warnings + 1;
      shouldBan = warningsCount >= 3;

      // Update user strikes
      await prisma.user.update({
        where: { id: userId },
        data: {
          warnings: warningsCount,
          ...(shouldBan ? { banned: true, bannedReason: "Automated ban: 3 profanity/toxicity violations." } : {}),
        },
      });

      // Save violation details
      await prisma.chatViolation.create({
        data: {
          userId,
          messageContent: rawText,
          type: "PROFANITY",
          warningNumber: warningsCount,
          isBanned: shouldBan,
        },
      });

      // Send alert notification to admin
      if (shouldBan) {
        console.log(`[AUTOMATED BAN] User ${userId} banned for 3 toxicity warnings.`);
      }
    }
  }

  return {
    isToxic,
    cleanedText,
    matchedProfanity,
    warningsCount,
    shouldBan,
  };
}
