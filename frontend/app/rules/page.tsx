"use client";
import PublicLayout from "@/components/layout/PublicLayout";
import { motion } from "motion/react";
import { ShieldAlert, CheckCircle, AlertOctagon, Info } from "lucide-react";

export default function RulesPage() {
  const sections = [
    {
      title: "1. Fair Play & Anti-Cheat",
      icon: ShieldAlert,
      color: "var(--cyan-glow)",
      rules: [
        "Use of any third-party modifications, hacks, scripts, or cheats is strictly prohibited.",
        "Account sharing or boosting during official tournaments and scrims will result in an immediate and permanent ban.",
        "Teaming or colluding with opposing teams is illegal and leads to immediate disqualification and points forfeiture."
      ]
    },
    {
      title: "2. Scrim Coordination & Manners",
      icon: CheckCircle,
      color: "var(--purple-glow)",
      rules: [
        "Be on time for scheduled scrims. Repeated delay or no-show will lead to team warning strikes.",
        "Respect the opposing team's lobby rules. Any toxic behavior in global chat, game chat, or DMs is strictly forbidden.",
        "Coordinate matches professionally using our direct messaging channels."
      ]
    },
    {
      title: "3. Communities & Content Guidelines",
      icon: Info,
      color: "var(--cyan-glow)",
      rules: [
        "Do not post offensive, hate-speech, or adult content in the community boards.",
        "Highlight clips must be genuine gameplay. Copying or claiming someone else's clips is forbidden.",
        "Advertising external products, services, or cheating platforms is prohibited."
      ]
    },
    {
      title: "4. Wallet, Deposits & Withdrawals",
      icon: AlertOctagon,
      color: "var(--yellow)",
      rules: [
        "Withdrawals can only be requested if your wallet balance is greater than zero.",
        "All deposit verification requests must contain a valid transaction reference and screenshot.",
        "Attempts to exploit, spoof, or manipulate payment requests will result in an immediate hardware ban."
      ]
    }
  ];

  return (
    <PublicLayout>
      <div style={{ maxWidth: 800, paddingBottom: 60 }}>
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 32 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem", display: "flex", alignItems: "center", gap: 12 }}>
            <ShieldAlert size={28} color="var(--cyan-glow)" />
            <span>Platform Rules & Regulations</span>
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            The official code of conduct for Arena-X. Ensure you understand and abide by these rules to maintain a fair, competitive environment.
          </p>
        </motion.div>

        {/* Rules Sections */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {sections.map((section, idx) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="glass"
              style={{ padding: 24, borderRadius: 12 }}
            >
              <h2 className="headline-md" style={{ fontSize: "1.1rem", color: section.color, display: "flex", alignItems: "center", gap: 10, marginTop: 0, marginBottom: 14 }}>
                <section.icon size={18} />
                {section.title}
              </h2>
              <ul style={{ paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                {section.rules.map((rule, ruleIdx) => (
                  <li key={ruleIdx} style={{ fontSize: "0.875rem", color: "var(--on-surface-variant)", lineHeight: 1.5 }}>
                    {rule}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Disclaimer / Creator anonymity */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          style={{
            marginTop: 32,
            padding: 20,
            background: "rgba(255, 255, 255, 0.02)",
            border: "1px solid rgba(255, 255, 255, 0.05)",
            borderRadius: 8,
            fontSize: "0.8rem",
            color: "var(--outline)",
            lineHeight: 1.4
          }}
        >
          <strong>Disclaimer:</strong> Arena-X is an independent, community-driven esports hub. By using our platform, hosting tournaments, or coordinating scrims, you agree to follow the platform rules. Violations may result in warning strikes, account suspensions, or permanent bans. Platform decisions are final.
        </motion.div>
      </div>
    </PublicLayout>
  );
}
