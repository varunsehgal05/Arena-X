// ============================================================
// ARENA X — Zod Validation Schemas
// Every API endpoint is validated — no exceptions
// ============================================================

import { z } from "zod";

// ─── AUTH ─────────────────────────────────────────────────────

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50),
  username: z.string().min(3, "Username must be at least 3 characters").max(20)
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  email: z.string().email("Invalid email address").regex(/@gmail\.com$/i, "Email must be a @gmail.com address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128).regex(/^[\x20-\x7E]+$/, "Emojis are not allowed in password"),
  mobileCode: z.string().length(6, "OTP must be 6 digits").optional(),
});

export const loginSchema = z.object({
  identifier: z.string().min(1, "Please provide email, phone, or username"),
  password: z.string().min(1, "Password is required"),
});

export const verify2FASchema = z.object({
  userId: z.string().min(1),
  code: z.string().length(6, "Code must be 6 digits"),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, "Please provide email, phone, or username"),
  method: z.enum(["email", "phone", "whatsapp"]).default("email"),
  channel: z.enum(["sms", "whatsapp"]).default("sms"),
});

export const resetPasswordSchema = z.object({
  identifier: z.string().min(1),
  code: z.string().length(6),
  newPassword: z.string().min(6, "Password must be at least 6 characters").regex(/^[\x20-\x7E]+$/, "Emojis are not allowed in password"),
});

export const sendOtpSchema = z.object({
  target: z.string().min(1), // email or phone
  username: z.string().optional(),
  channel: z.enum(["sms", "whatsapp"]).optional(),
});

// ─── USER PROFILE ─────────────────────────────────────────────

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  bio: z.string().max(300).optional(),
  avatar: z.string().url().optional(),
  region: z.string().optional(),
  playstyle: z.string().optional(),
  status: z.enum(["ONLINE", "DND", "INVISIBLE"]).optional(),
  youtubeLink: z.string().url().optional().or(z.literal("")),
  instagramLink: z.string().url().optional().or(z.literal("")),
  twitchLink: z.string().url().optional().or(z.literal("")),
  twitterLink: z.string().url().optional().or(z.literal("")),
  discordLink: z.string().optional(),
});

// ─── WALLET ───────────────────────────────────────────────────

export const depositSchema = z.object({
  amount: z.number().positive("Amount must be positive").int("Amount must be a whole number"),
});

export const withdrawSchema = z.object({
  amount: z.number().positive("Amount must be positive").int("Amount must be a whole number"),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  accountHolder: z.string().optional(),
  upiId: z.string().optional(),
});

// ─── TOURNAMENT ───────────────────────────────────────────────

export const createTournamentSchema = z.object({
  title: z.string().min(3, "Title too short").max(100),
  game: z.string().default("CODM"),
  mode: z.string().min(1, "Mode is required"),
  region: z.string().default("IN"),
  map: z.string().optional(),
  rules: z.string().optional(),
  entryFee: z.number().int().min(0).default(0),
  prizePool: z.number().int().min(0),
  maxTeams: z.number().int().min(2),
  startsAt: z.string().datetime(),
  tags: z.array(z.string()).optional(),
});

export const updateTournamentSchema = createTournamentSchema.partial();

// ─── CLAN ─────────────────────────────────────────────────────

export const createClanSchema = z.object({
  name: z.string().min(3, "Clan name too short").max(30),
  tag: z.string().min(2).max(6),
  description: z.string().max(500).optional(),
  region: z.string().default("IN"),
});

// ─── MESSAGE ──────────────────────────────────────────────────

export const sendMessageSchema = z.object({
  recipientId: z.string().optional(),
  clanId: z.string().optional(),
  groupId: z.string().optional(),
  channel: z.enum(["DM", "CLAN", "GROUP", "TOURNAMENT", "GLOBAL"]).default("DM"),
  content: z.string().min(1, "Message cannot be empty").max(2000),
});

// ─── COMMUNITY ────────────────────────────────────────────────

export const createCommunitySchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().max(500).optional(),
  category: z.enum(["Playstyle", "Recruitment", "Competitive", "Feedback", "Creators", "General"]).default("General"),
  icon: z.string().optional(),
});

export const createPostSchema = z.object({
  text: z.string().min(1, "Post cannot be empty").max(5000),
});

// ─── CLIPS ────────────────────────────────────────────────────

export const createClipSchema = z.object({
  title: z.string().min(1).max(100),
  videoUrl: z.string().url("Invalid video URL"),
  description: z.string().max(500).optional(),
});

// ─── RECRUITMENT ──────────────────────────────────────────────

export const createRecruitmentSchema = z.object({
  game: z.string().min(1),
  role: z.string().min(1),
  rank: z.string().optional(),
  kd: z.number().optional(),
  availability: z.string().optional(),
  bio: z.string().max(500).optional(),
});

// ─── REPORT ───────────────────────────────────────────────────

export const createReportSchema = z.object({
  reportedId: z.string().optional(),
  type: z.enum(["CHEATING", "TOXIC", "FAKE_RESULT", "SCAM", "IMPERSONATION", "OTHER"]),
  description: z.string().max(2000).optional(),
  tournamentRef: z.string().optional(),
  proof: z.string().url().optional(),
});

// ─── ADMIN ────────────────────────────────────────────────────

export const banUserSchema = z.object({
  banned: z.boolean(),
  reason: z.string().optional(),
});

export const resolveReportSchema = z.object({
  action: z.enum(["resolve", "dismiss"]),
  resolution: z.string().optional(),
});

export const sendMoneySchema = z.object({
  userId: z.string().min(1),
  amount: z.number().positive().int(),
  description: z.string().optional(),
});
