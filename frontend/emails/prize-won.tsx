import * as React from "react";
import { Html, Head, Body, Container, Section, Text, Hr, Preview } from "@react-email/components";

interface PrizeWonEmailProps {
  username: string;
  tournamentName: string;
  place: number;
  amount: number;
}

export default function PrizeWonEmail({
  username = "Player",
  tournamentName = "Cyberpunk Championship",
  place = 1,
  amount = 1500,
}: PrizeWonEmailProps) {
  const placeSuffixes: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };
  const placeText = `${place}${placeSuffixes[place] || "th"}`;

  return (
    <Html>
      <Head />
      <Preview>Congratulations! You won ₹{amount.toFixed(2)} in {tournamentName}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={logo}>ARENA X</Text>
            <Text style={logoSubGlow}>TOURNAMENT VICTORY</Text>
          </Section>

          <Section style={content}>
            <Text style={badge}>🎉 WINNER</Text>
            <Text style={heading}>Hi {username},</Text>
            <Text style={subtext}>
              Outstanding performance! You placed <strong>{placeText}</strong> in the tournament <strong>{tournamentName}</strong>. Your prize cash has been successfully credited to your wallet balance.
            </Text>

            <Section style={prizeBox}>
              <Text style={{ color: "#8899aa", fontSize: "11px", margin: "0 0 4px", letterSpacing: "1px", fontWeight: "600" as const }}>PRIZE CASH EARNED</Text>
              <Text style={amountText}>₹{amount.toFixed(2)}</Text>
              <Text style={{ color: "#00e5cc", fontSize: "12px", margin: "6px 0 0", fontWeight: "600" as const }}>{placeText} Place Finish</Text>
            </Section>

            <Hr style={divider} />

            <Text style={subtext}>
              You can withdraw these funds anytime from your Wallet Center, or use them to register for other high-stakes tournaments.
            </Text>
          </Section>

          <Section style={footer}>
            <Text style={footerText}>Arena X · Competitive Esports Platform</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#0a0a14", fontFamily: "Inter, Arial, sans-serif", margin: "0" as const };
const container = { maxWidth: "520px", margin: "0 auto" };
const header = { backgroundColor: "#0d0d1a", borderBottom: "2px solid #bc13fe", padding: "24px 32px", textAlign: "center" as const };
const logo = { color: "#00e5cc", fontSize: "20px", fontWeight: "700" as const, letterSpacing: "4px", margin: "0" };
const logoSubGlow = { color: "#bc13fe", fontSize: "10px", letterSpacing: "3px", margin: "4px 0 0" };
const content = { padding: "28px 32px", backgroundColor: "#0f0f1e" };
const badge = { display: "inline-block" as const, fontSize: "11px", fontWeight: "700" as const, letterSpacing: "2px", padding: "4px 12px", borderRadius: "4px", margin: "0 0 16px", backgroundColor: "#1e0b2e", color: "#bc13fe", border: "1px solid #bc13fe33" };
const heading = { color: "#e8eaf0", fontSize: "17px", fontWeight: "600" as const, margin: "0 0 10px" };
const subtext = { color: "#8899aa", fontSize: "14px", lineHeight: "1.7", margin: "0 0 12px" };
const prizeBox = { backgroundColor: "#110b1a", border: "1px solid #2e1c47", borderRadius: "10px", padding: "20px 16px", textAlign: "center" as const, margin: "0 0 20px" };
const amountText = { color: "#bc13fe", fontSize: "32px", fontWeight: "700" as const, margin: "0" };
const divider = { borderColor: "#1a2a3a", margin: "0 0 16px" };
const footer = { backgroundColor: "#0a0a14", padding: "16px 32px", textAlign: "center" as const, borderTop: "1px solid #1a2a3a" };
const footerText = { color: "#334455", fontSize: "11px", margin: "0" };
