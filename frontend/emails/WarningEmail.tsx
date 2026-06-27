import * as React from "react";
import {
  Html,
  Body,
  Container,
  Heading,
  Text,
  Hr,
  Section,
  Preview,
} from "@react-email/components";

interface WarningEmailProps {
  name: string;
  warningNumber: number;
  content: string;
  isBanned: boolean;
  type: string;
}

export const WarningEmail = ({
  name,
  warningNumber,
  content,
  isBanned,
  type,
}: WarningEmailProps) => {
  const previewText = isBanned
    ? `🚨 Arena X — Your account has been banned due to repeated safety violations.`
    : `⚠️ Arena X — Content Warning Strike ${warningNumber}/3.`;

  return (
    <Html>
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={isBanned ? headingBanned : headingWarning}>
            {isBanned ? "Account Banned" : `Warning Strike ${warningNumber}/3`}
          </Heading>
          
          <Text style={paragraph}>Hello <strong>{name}</strong>,</Text>
          
          {isBanned ? (
            <Section style={cardBanned}>
              <Text style={paragraph}>
                We regret to inform you that your account has been officially <strong>banned</strong>.
              </Text>
              <Text style={paragraph}>
                This action was taken automatically because you have reached <strong>3 warning strikes</strong> regarding chat safety violations.
              </Text>
            </Section>
          ) : (
            <Section style={cardWarning}>
              <Text style={paragraph}>
                A safety violation was detected on your account. You have received <strong>Strike {warningNumber} of 3</strong>.
              </Text>
              <Text style={paragraph}>
                Please review your behavior to maintain a healthy gaming environment. <strong>Reaching 3 strikes will result in a permanent ban.</strong>
              </Text>
            </Section>
          )}

          <Section style={detailBox}>
            <Text style={label}>Violation Type:</Text>
            <Text style={value}>{type}</Text>
            
            <Text style={label}>Offending Content:</Text>
            <Text style={quote}>"<em>{content}</em>"</Text>
          </Section>

          <Hr style={hr} />
          
          <Text style={footer}>
            Thank you for being part of Arena X. Please respect our Code of Conduct to ensure fair and safe play for everyone.
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

// Styling
const main = {
  backgroundColor: "#060309",
  color: "#ffffff",
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  padding: "40px 20px",
};

const container = {
  backgroundColor: "#0d0814",
  border: "1px solid #1f112e",
  borderRadius: "8px",
  maxWidth: "580px",
  margin: "0 auto",
  padding: "32px",
};

const headingWarning = {
  color: "#f59e0b",
  fontSize: "24px",
  fontWeight: "bold",
  textAlign: "center" as const,
  margin: "0 0 24px 0",
  textTransform: "uppercase" as const,
  letterSpacing: "1px",
};

const headingBanned = {
  color: "#ef4444",
  fontSize: "24px",
  fontWeight: "bold",
  textAlign: "center" as const,
  margin: "0 0 24px 0",
  textTransform: "uppercase" as const,
  letterSpacing: "1px",
};

const paragraph = {
  color: "#e2e8f0",
  fontSize: "15px",
  lineHeight: "1.6",
  margin: "0 0 16px 0",
};

const cardWarning = {
  borderLeft: "4px solid #f59e0b",
  backgroundColor: "#161109",
  padding: "16px",
  borderRadius: "4px",
  margin: "0 0 24px 0",
};

const cardBanned = {
  borderLeft: "4px solid #ef4444",
  backgroundColor: "#1c0d0f",
  padding: "16px",
  borderRadius: "4px",
  margin: "0 0 24px 0",
};

const detailBox = {
  backgroundColor: "#110b1a",
  border: "1px solid #1a0f2b",
  padding: "16px",
  borderRadius: "6px",
  margin: "0 0 24px 0",
};

const label = {
  color: "#a78bfa",
  fontSize: "12px",
  fontWeight: "bold",
  textTransform: "uppercase" as const,
  margin: "0 0 4px 0",
};

const value = {
  color: "#ffffff",
  fontSize: "14px",
  margin: "0 0 12px 0",
  fontWeight: "bold" as const,
};

const quote = {
  color: "#cbd5e1",
  fontSize: "14px",
  backgroundColor: "#07040a",
  padding: "10px",
  borderRadius: "4px",
  borderLeft: "2px solid #3b0764",
  margin: "4px 0 0 0",
};

const hr = {
  borderColor: "#2e1c47",
  margin: "24px 0",
};

const footer = {
  color: "#64748b",
  fontSize: "12px",
  lineHeight: "1.5",
  textAlign: "center" as const,
  margin: "0",
};
