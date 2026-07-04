import * as React from "react";
import { Html, Head, Body, Container, Section, Text, Hr, Preview } from "@react-email/components";

interface WithdrawalRejectedEmailProps {
  username: string;
  amount: number;
  reason?: string;
  withdrawalId: string;
}

export default function WithdrawalRejectedEmail({
  username = "Player",
  amount = 500,
  reason = "Invalid bank account details provided.",
  withdrawalId = "WD-002",
}: WithdrawalRejectedEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your Arena X withdrawal of ₹{amount.toFixed(2)} was rejected</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={logo}>ARENA X</Text>
            <Text style={logoSubRed}>WITHDRAWAL REJECTED</Text>
          </Section>

          <Section style={content}>
            <Text style={heading}>Hi {username},</Text>
            <Text style={subtext}>
              Your withdrawal request has been rejected by our administration team.
            </Text>

            <Section style={reasonBox}>
              <Text style={{ color: "#556677", fontSize: "11px", margin: "0 0 6px", fontWeight: "600" as const, letterSpacing: "1px" }}>
                WITHDRAWAL DETAILS
              </Text>
              <Text style={{ color: "#e8eaf0", fontSize: "14px", margin: "0 0 4px" }}>
                Amount: <strong>₹{amount.toFixed(2)}</strong>
              </Text>
              <Text style={{ color: "#e8eaf0", fontSize: "14px", margin: "0 0 12px" }}>
                Ref: <strong>{withdrawalId}</strong>
              </Text>
              
              <Text style={{ color: "#ff3333", fontSize: "11px", margin: "0 0 4px", fontWeight: "600" as const, letterSpacing: "1px" }}>
                REJECTION REASON
              </Text>
              <Text style={{ color: "#cbd5e1", fontSize: "13px", margin: "0" }}>
                {reason}
              </Text>
            </Section>

            <Hr style={divider} />

            <Text style={subtext}>
              The amount of <strong>₹{amount.toFixed(2)}</strong> has been refunded back to your wallet balance.
              Please correct any errors in your bank details or UPI ID and try requesting again.
            </Text>
          </Section>

          <Section style={footer}>
            <Text style={footerText}>Arena X · Payment Notification</Text>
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
const logoSubRed = { color: "#ff3333", fontSize: "10px", letterSpacing: "3px", margin: "4px 0 0" };
const content = { padding: "28px 32px", backgroundColor: "#0f0f1e" };
const heading = { color: "#e8eaf0", fontSize: "17px", fontWeight: "600" as const, margin: "0 0 10px" };
const subtext = { color: "#8899aa", fontSize: "14px", lineHeight: "1.7", margin: "0 0 12px" };
const reasonBox = { backgroundColor: "#1a0808", border: "1px solid #3a1a1a", borderRadius: "10px", padding: "20px 16px", margin: "0 0 20px" };
const divider = { borderColor: "#1a2a3a", margin: "0 0 16px" };
const footer = { backgroundColor: "#0a0a14", padding: "16px 32px", textAlign: "center" as const, borderTop: "1px solid #1a2a3a" };
const footerText = { color: "#334455", fontSize: "11px", margin: "0" };
