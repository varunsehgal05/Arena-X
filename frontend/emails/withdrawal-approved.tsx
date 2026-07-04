import * as React from "react";
import { Html, Head, Body, Container, Section, Text, Hr, Preview } from "@react-email/components";

interface WithdrawalApprovedEmailProps {
  username: string;
  amount: number;
  withdrawalId: string;
}

export default function WithdrawalApprovedEmail({ username = "Player", amount = 500, withdrawalId = "WD-001" }: WithdrawalApprovedEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your Arena X withdrawal of ₹{amount.toFixed(2)} has been approved</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={logo}>ARENA X</Text>
            <Text style={logoSubGreen}>WITHDRAWAL APPROVED</Text>
          </Section>

          <Section style={content}>
            <Text style={heading}>Hi {username},</Text>
            <Text style={subtext}>
              Great news! Your withdrawal request has been approved and is being processed.
            </Text>

            <Section style={amountBox}>
              <Text style={{ color: "#556677", fontSize: "11px", margin: "0 0 4px", letterSpacing: "1px", fontWeight: "600" as const }}>AMOUNT</Text>
              <Text style={amountText}>₹{amount.toFixed(2)}</Text>
              <Text style={{ color: "#445566", fontSize: "11px", margin: "6px 0 0" }}>Ref: {withdrawalId}</Text>
            </Section>

            <Hr style={divider} />

            <Text style={subtext}>
              The funds will be credited to your registered bank account or UPI within 1–3 business days.
              You will receive a confirmation once the transfer is complete.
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
const header = { backgroundColor: "#0d0d1a", borderBottom: "2px solid #00cc88", padding: "24px 32px", textAlign: "center" as const };
const logo = { color: "#00e5cc", fontSize: "20px", fontWeight: "700" as const, letterSpacing: "4px", margin: "0" };
const logoSubGreen = { color: "#00cc88", fontSize: "10px", letterSpacing: "3px", margin: "4px 0 0" };
const content = { padding: "28px 32px", backgroundColor: "#0f0f1e" };
const heading = { color: "#e8eaf0", fontSize: "17px", fontWeight: "600" as const, margin: "0 0 10px" };
const subtext = { color: "#8899aa", fontSize: "14px", lineHeight: "1.7", margin: "0 0 12px" };
const amountBox = { backgroundColor: "#081a12", border: "1px solid #1a3a2a", borderRadius: "10px", padding: "20px 16px", textAlign: "center" as const, margin: "0 0 20px" };
const amountText = { color: "#00cc88", fontSize: "32px", fontWeight: "700" as const, margin: "0" };
const divider = { borderColor: "#1a2a3a", margin: "0 0 16px" };
const footer = { backgroundColor: "#0a0a14", padding: "16px 32px", textAlign: "center" as const, borderTop: "1px solid #1a2a3a" };
const footerText = { color: "#334455", fontSize: "11px", margin: "0" };
