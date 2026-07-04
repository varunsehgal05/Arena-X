import * as React from "react";
import {
  Html, Head, Body, Container, Section, Text, Preview
} from "@react-email/components";

interface StrikeEmailProps {
  strikeNumber: 1 | 2 | 3;
  username: string;
  blockedContent?: string;
}

export default function StrikeEmail({
  strikeNumber = 1,
  username = "Player",
  blockedContent,
}: StrikeEmailProps) {
  const isBan = strikeNumber === 3;
  const accentColor = isBan ? "#ff3333" : strikeNumber === 2 ? "#ff8800" : "#ffcc00";
  const label = isBan ? "ACCOUNT SUSPENDED" : `STRIKE ${strikeNumber} OF 3`;

  return (
    <Html>
      <Head />
      <Preview>
        {isBan
          ? "Your Arena X account has been suspended"
          : `Arena X safety warning — strike ${strikeNumber} of 3`}
      </Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={{ ...header, borderBottom: `2px solid ${accentColor}` }}>
            <Text style={logo}>ARENA X</Text>
            <Text style={{ ...logoSub, color: accentColor }}>
              {isBan ? "ACCOUNT SUSPENDED" : "SAFETY WARNING"}
            </Text>
          </Section>

          <Section style={content}>
            <Text
              style={{
                ...badge,
                backgroundColor: isBan ? "#2a0808" : "#1a1a08",
                color: accentColor,
                border: `1px solid ${accentColor}33`,
              }}
            >
              {label}
            </Text>

            <Text style={heading}>Hi {username},</Text>

            <Text style={subtext}>
              {isBan
                ? "Your account has been permanently suspended for repeated violations of our community guidelines. All active sessions have been terminated immediately."
                : `A message you sent was blocked for violating our community guidelines. ${3 - strikeNumber} more violation${3 - strikeNumber === 1 ? "" : "s"} will result in a permanent ban.`}
            </Text>

            {blockedContent && !isBan && (
              <Section style={blockedBox}>
                <Text style={{ color: "#556677", fontSize: "11px", margin: "0 0 6px", fontWeight: "600" as const }}>
                  BLOCKED CONTENT
                </Text>
                <Text style={{ color: "#8899aa", fontSize: "13px", margin: "0", fontStyle: "italic" as const }}>
                  &quot;{blockedContent}&quot;
                </Text>
              </Section>
            )}

            {isBan && (
              <Text style={{ ...subtext, marginTop: "16px" }}>
                If you believe this suspension is in error, you may submit an appeal
                within 30 days by visiting your profile settings or contacting support.
              </Text>
            )}
          </Section>

          <Section style={footer}>
            <Text style={footerText}>
              Arena X · Automated safety notice · Do not reply
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#0a0a14", fontFamily: "Inter, Arial, sans-serif", margin: "0" as const };
const container = { maxWidth: "520px", margin: "0 auto" };
const header = { backgroundColor: "#0d0d1a", padding: "24px 32px", textAlign: "center" as const };
const logo = { color: "#00e5cc", fontSize: "20px", fontWeight: "700" as const, letterSpacing: "4px", margin: "0" };
const logoSub = { fontSize: "10px", letterSpacing: "3px", margin: "4px 0 0" };
const content = { padding: "28px 32px", backgroundColor: "#0f0f1e" };
const badge = { display: "inline-block" as const, fontSize: "11px", fontWeight: "700" as const, letterSpacing: "2px", padding: "4px 12px", borderRadius: "4px", margin: "0 0 16px" };
const heading = { color: "#e8eaf0", fontSize: "17px", fontWeight: "600" as const, margin: "0 0 10px" };
const subtext = { color: "#8899aa", fontSize: "14px", lineHeight: "1.7", margin: "0" };
const blockedBox = { backgroundColor: "#0d1117", border: "1px solid #1e2a3a", borderRadius: "8px", padding: "12px 16px", margin: "16px 0 0" };
const footer = { backgroundColor: "#0a0a14", padding: "16px 32px", textAlign: "center" as const, borderTop: "1px solid #1a2a3a" };
const footerText = { color: "#334455", fontSize: "11px", margin: "0" };
