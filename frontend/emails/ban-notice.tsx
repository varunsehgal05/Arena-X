import * as React from "react";
import { Html, Head, Body, Container, Section, Text, Hr, Preview } from "@react-email/components";

interface BanNoticeEmailProps {
  username: string;
  reason?: string;
}

export default function BanNoticeEmail({ username = "Player", reason }: BanNoticeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your Arena X account has been permanently suspended</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={logo}>ARENA X</Text>
            <Text style={logoSub}>ACCOUNT SUSPENSION NOTICE</Text>
          </Section>

          <Section style={content}>
            <Text style={badge}>PERMANENTLY BANNED</Text>
            <Text style={heading}>Hi {username},</Text>

            <Text style={subtext}>
              Your Arena X account has been permanently suspended due to repeated
              violations of our community safety guidelines. You have accumulated
              3 warning strikes, which triggered an automatic ban.
            </Text>

            {reason && (
              <Section style={reasonBox}>
                <Text style={{ color: "#556677", fontSize: "11px", margin: "0 0 6px", fontWeight: "600" as const, letterSpacing: "1px" }}>
                  REASON
                </Text>
                <Text style={{ color: "#cc8899", fontSize: "13px", margin: "0" }}>{reason}</Text>
              </Section>
            )}

            <Hr style={divider} />

            <Text style={subtext}>
              <strong style={{ color: "#e8eaf0" }}>What this means:</strong>
            </Text>
            <Text style={bulletItem}>• All active sessions have been terminated immediately</Text>
            <Text style={bulletItem}>• You can no longer log in or participate in tournaments</Text>
            <Text style={bulletItem}>• Any pending withdrawals will be processed normally</Text>
            <Text style={bulletItem}>• Your wallet balance remains available for withdrawal</Text>

            <Hr style={divider} />

            <Text style={subtext}>
              If you believe this ban was issued in error, you may submit an appeal
              within 30 days. Visit the support page or reply to this email with the
              subject line: <strong style={{ color: "#00e5cc" }}>APPEAL: {username}</strong>
            </Text>
          </Section>

          <Section style={footer}>
            <Text style={footerText}>Arena X · Automated safety notice</Text>
            <Text style={footerText}>This email was sent because your account reached 3 safety strikes.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#0a0a14", fontFamily: "Inter, Arial, sans-serif", margin: "0" as const };
const container = { maxWidth: "520px", margin: "0 auto" };
const header = { backgroundColor: "#0d0d1a", borderBottom: "2px solid #ff3333", padding: "24px 32px", textAlign: "center" as const };
const logo = { color: "#00e5cc", fontSize: "20px", fontWeight: "700" as const, letterSpacing: "4px", margin: "0" };
const logoSub = { color: "#ff3333", fontSize: "10px", letterSpacing: "3px", margin: "4px 0 0" };
const content = { padding: "28px 32px", backgroundColor: "#0f0f1e" };
const badge = { display: "inline-block" as const, fontSize: "11px", fontWeight: "700" as const, letterSpacing: "2px", padding: "4px 12px", borderRadius: "4px", margin: "0 0 16px", backgroundColor: "#2a0808", color: "#ff3333", border: "1px solid #ff333333" };
const heading = { color: "#e8eaf0", fontSize: "17px", fontWeight: "600" as const, margin: "0 0 10px" };
const subtext = { color: "#8899aa", fontSize: "14px", lineHeight: "1.7", margin: "0 0 12px" };
const reasonBox = { backgroundColor: "#1a0808", border: "1px solid #3a1a1a", borderRadius: "8px", padding: "12px 16px", margin: "0 0 16px" };
const bulletItem = { color: "#778899", fontSize: "13px", margin: "0 0 4px", paddingLeft: "8px" };
const divider = { borderColor: "#1a2a3a", margin: "16px 0" };
const footer = { backgroundColor: "#0a0a14", padding: "16px 32px", textAlign: "center" as const, borderTop: "1px solid #1a2a3a" };
const footerText = { color: "#334455", fontSize: "11px", margin: "0 0 4px" };
