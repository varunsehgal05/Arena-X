import * as React from "react";
import { Resend } from "resend";
import { render } from "@react-email/render";
import OtpEmail from "../emails/otp-verify";
import StrikeEmail from "../emails/strike-warning";
import BanNoticeEmail from "../emails/ban-notice";
import WithdrawalApprovedEmail from "../emails/withdrawal-approved";
import WithdrawalRejectedEmail from "../emails/withdrawal-rejected";
import PrizeWonEmail from "../emails/prize-won";
import WelcomeEmail from "../emails/welcome";

const resend = new Resend(process.env.RESEND_API_KEY || "mock_key");

const getFromEmail = (subdomain = "onboarding") => {
  return process.env.EMAIL_FROM || `Arena X <${subdomain}@resend.dev>`;
};

export async function sendOtpEmail(to: string, otp: string, purpose: "REGISTER" | "FORGOT_PASSWORD" | "EMAIL_VERIFY" | "WITHDRAW_CONFIRM") {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[EMAIL MOCK] sendOtpEmail to ${to}: otp=${otp}, purpose=${purpose}`);
    return;
  }
  const html = await render(React.createElement(OtpEmail, { otp, purpose }));
  return resend.emails.send({
    from: getFromEmail("onboarding"),
    to,
    subject: "Arena X — OTP Verification Code",
    html,
  });
}

export async function sendStrikeEmail(to: string, username: string, strikeNumber: 1 | 2 | 3, blockedContent?: string) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[EMAIL MOCK] sendStrikeEmail to ${to}: username=${username}, strike=${strikeNumber}`);
    return;
  }
  const html = await render(React.createElement(StrikeEmail, { strikeNumber, username, blockedContent }));
  return resend.emails.send({
    from: getFromEmail("safety"),
    to,
    subject: strikeNumber === 3 ? "Your Arena X account has been suspended" : `Arena X Safety Warning — Strike ${strikeNumber} of 3`,
    html,
  });
}

export async function sendBanEmail(to: string, username: string, reason?: string) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[EMAIL MOCK] sendBanEmail to ${to}: username=${username}, reason=${reason}`);
    return;
  }
  const html = await render(React.createElement(BanNoticeEmail, { username, reason }));
  return resend.emails.send({
    from: getFromEmail("safety"),
    to,
    subject: "Your Arena X account has been permanently suspended",
    html,
  });
}

export async function sendWithdrawalApprovedEmail(to: string, username: string, amount: number, withdrawalId: string) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[EMAIL MOCK] sendWithdrawalApprovedEmail to ${to}: amount=${amount}`);
    return;
  }
  const html = await render(React.createElement(WithdrawalApprovedEmail, { username, amount, withdrawalId }));
  return resend.emails.send({
    from: getFromEmail("billing"),
    to,
    subject: `Your Arena X withdrawal of ₹${amount.toFixed(2)} has been approved`,
    html,
  });
}

export async function sendWithdrawalRejectedEmail(to: string, username: string, amount: number, reason: string, withdrawalId: string) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[EMAIL MOCK] sendWithdrawalRejectedEmail to ${to}: amount=${amount}, reason=${reason}`);
    return;
  }
  const html = await render(React.createElement(WithdrawalRejectedEmail, { username, amount, reason, withdrawalId }));
  return resend.emails.send({
    from: getFromEmail("billing"),
    to,
    subject: `Your Arena X withdrawal of ₹${amount.toFixed(2)} was rejected`,
    html,
  });
}

export async function sendPrizeWonEmail(to: string, username: string, tournamentName: string, place: number, amount: number) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[EMAIL MOCK] sendPrizeWonEmail to ${to}: tournament=${tournamentName}, amount=${amount}`);
    return;
  }
  const html = await render(React.createElement(PrizeWonEmail, { username, tournamentName, place, amount }));
  return resend.emails.send({
    from: getFromEmail("rewards"),
    to,
    subject: `Congratulations! You won ₹${amount.toFixed(2)} in ${tournamentName}`,
    html,
  });
}

export async function sendWelcomeEmail(to: string, username: string) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[EMAIL MOCK] sendWelcomeEmail to ${to}: username=${username}`);
    return;
  }
  const html = await render(React.createElement(WelcomeEmail, { username }));
  return resend.emails.send({
    from: getFromEmail("onboarding"),
    to,
    subject: "Welcome to Arena X!",
    html,
  });
}
