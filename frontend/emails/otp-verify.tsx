import * as React from "react";
import {
  Html, Head, Body, Container, Section, Text,
  Hr, Font, Preview
} from "@react-email/components";

interface OtpEmailProps {
  otp: string;
  purpose: "REGISTER" | "FORGOT_PASSWORD" | "EMAIL_VERIFY" | "WITHDRAW_CONFIRM";
  expiresInMinutes?: number;
}

const purposeLabels = {
  REGISTER: "complete your registration",
  FORGOT_PASSWORD: "reset your password",
  EMAIL_VERIFY: "verify your email address",
  WITHDRAW_CONFIRM: "confirm your withdrawal",
};

export default function OtpEmail({ otp = "123456", purpose = "REGISTER", expiresInMinutes = 10 }: OtpEmailProps) {
  return (
    <Html>
      <Head>
        <Font
          fontFamily="Inter"
          fallbackFontFamily="Arial"
          webFont={{
            url: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiA.woff2",
            format: "woff2",
          }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>Your Arena X verification code: {otp}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={logo}>ARENA X</Text>
            <Text style={logoSub}>COMPETITIVE ESPORTS PLATFORM</Text>
          </Section>

          <Section style={content}>
            <Text style={heading}>Verification Code</Text>
            <Text style={subtext}>
              Use this code to {purposeLabels[purpose]}.
              It expires in {expiresInMinutes} minutes.
            </Text>

            <Section style={codeBox}>
              <Text style={codeText}>{otp.split("").join("  ")}</Text>
              <Text style={codeExpiry}>Valid for {expiresInMinutes} minutes only</Text>
            </Section>

            <Hr style={divider} />

            <Text style={securityNote}>
              Didn&apos;t request this code? Your account is safe — ignore this email.
              Never share this code with anyone.
            </Text>
          </Section>

          <Section style={footer}>
            <Text style={footerText}>Arena X · Competitive Esports Platform</Text>
            <Text style={footerText}>Do not reply to this email.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#0a0a14", fontFamily: "Inter, Arial, sans-serif", margin: "0" as const };
const container = { maxWidth: "520px", margin: "0 auto", padding: "0 0 40px" };
const header = { backgroundColor: "#0d0d1a", borderBottom: "1px solid #1a2a3a", padding: "24px 32px", textAlign: "center" as const };
const logo = { color: "#00e5cc", fontSize: "22px", fontWeight: "700" as const, letterSpacing: "4px", margin: "0" };
const logoSub = { color: "#334455", fontSize: "10px", letterSpacing: "3px", margin: "4px 0 0" };
const content = { padding: "32px 32px 24px", backgroundColor: "#0f0f1e" };
const heading = { color: "#e8eaf0", fontSize: "20px", fontWeight: "600" as const, margin: "0 0 8px" };
const subtext = { color: "#8899aa", fontSize: "14px", margin: "0 0 24px", lineHeight: "1.6" };
const codeBox = { backgroundColor: "#0d1117", border: "1px solid #1e3a4a", borderRadius: "10px", padding: "24px 16px", textAlign: "center" as const, margin: "0 0 24px" };
const codeText = { color: "#00e5cc", fontSize: "36px", fontWeight: "700" as const, letterSpacing: "14px", fontFamily: "monospace", margin: "0" };
const codeExpiry = { color: "#445566", fontSize: "12px", margin: "10px 0 0" };
const divider = { borderColor: "#1a2a3a", margin: "0 0 20px" };
const securityNote = { color: "#556677", fontSize: "12px", lineHeight: "1.6", margin: "0" };
const footer = { backgroundColor: "#0a0a14", padding: "20px 32px", textAlign: "center" as const, borderTop: "1px solid #1a2a3a" };
const footerText = { color: "#334455", fontSize: "11px", margin: "0 0 4px" };
