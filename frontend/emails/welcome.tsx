import * as React from "react";
import { Html, Head, Body, Container, Section, Text, Hr, Preview } from "@react-email/components";

interface WelcomeEmailProps {
  username: string;
}

export default function WelcomeEmail({ username = "Player" }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to Arena X — Compete, Connect, and Build Your Legacy</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={logo}>ARENA X</Text>
            <Text style={logoSub}>COMPETITIVE ESPORTS PLATFORM</Text>
          </Section>

          <Section style={content}>
            <Text style={heading}>Welcome to the Arena, {username}!</Text>
            <Text style={subtext}>
              You have successfully created your Arena X account. Get ready to compete in high-stakes tournaments, challenge other squads in scrims, and rank up the global leaderboard.
            </Text>

            <Hr style={divider} />

            <Text style={sectionTitle}>GETTING STARTED</Text>
            
            <Section style={stepBox}>
              <Text style={stepHeading}>1. Complete Verification</Text>
              <Text style={stepText}>Verify your email address on your Profile page to participate in premium tournaments.</Text>
            </Section>

            <Section style={stepBox}>
              <Text style={stepHeading}>2. Join or Create a Clan</Text>
              <Text style={stepText}>Build a team or search for active recruiting clans to enter team-based events.</Text>
            </Section>

            <Section style={stepBox}>
              <Text style={stepHeading}>3. Load Your Wallet</Text>
              <Text style={stepText}>Deposit funds to cover entry fees. All tournament winnings are credited instantly and withdrawable directly to your bank account.</Text>
            </Section>

            <Hr style={divider} />

            <Text style={subtext}>
              GLHF! If you have any questions or need help, submit a ticket in our Support center or check our FAQs.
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
const header = { backgroundColor: "#0d0d1a", borderBottom: "2px solid #00e5cc", padding: "24px 32px", textAlign: "center" as const };
const logo = { color: "#00e5cc", fontSize: "20px", fontWeight: "700" as const, letterSpacing: "4px", margin: "0" };
const logoSub = { color: "#334455", fontSize: "10px", letterSpacing: "3px", margin: "4px 0 0" };
const content = { padding: "28px 32px", backgroundColor: "#0f0f1e" };
const heading = { color: "#e8eaf0", fontSize: "18px", fontWeight: "600" as const, margin: "0 0 12px" };
const subtext = { color: "#8899aa", fontSize: "14px", lineHeight: "1.7", margin: "0 0 12px" };
const sectionTitle = { color: "#00e5cc", fontSize: "11px", fontWeight: "700" as const, letterSpacing: "2px", margin: "16px 0 12px" };
const stepBox = { backgroundColor: "#0d1117", border: "1px solid #1e2a3a", borderRadius: "8px", padding: "12px 16px", margin: "0 0 12px" };
const stepHeading = { color: "#e8eaf0", fontSize: "14px", fontWeight: "600" as const, margin: "0 0 4px" };
const stepText = { color: "#8899aa", fontSize: "12px", margin: "0", lineHeight: "1.5" };
const divider = { borderColor: "#1a2a3a", margin: "16px 0" };
const footer = { backgroundColor: "#0a0a14", padding: "16px 32px", textAlign: "center" as const, borderTop: "1px solid #1a2a3a" };
const footerText = { color: "#334455", fontSize: "11px", margin: "0" };
