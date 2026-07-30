"use client";
import { motion } from "motion/react";
import PublicLayout from "@/components/layout/PublicLayout";
import { HelpCircle, MessageSquare, ChevronDown, ChevronUp, ExternalLink, Mail, Shield } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

const FAQS = [
  { q: "How do I join a tournament?", a: "Go to the Tournaments page, find a tournament that matches your skill level, and click 'Register'. If there's an entry fee, it will be deducted from your wallet balance. Room codes are sent via DM 30 minutes before match start." },
  { q: "How does the wallet system work?", a: "You can add money to your wallet and use it to pay entry fees. Winnings are credited directly to your wallet. You can withdraw anytime from the Wallet page." },
  { q: "How do I create a clan?", a: "Navigate to Clans → 'Create Clan'. Fill in your clan name, tag, and region. Your clan will be pending admin verification before it appears publicly. Once verified, you can recruit members and enter scrims." },
  { q: "What happens if someone cheats?", a: "Go to the Report Center and submit a report with evidence. Our admin team reviews all reports within 24 hours. Confirmed cheaters are permanently banned and their results are voided." },
  { q: "How are leaderboard points calculated?", a: "Points are earned by winning tournaments, scrims, and maintaining a high K/D ratio. Monthly leaderboard resets on the 1st. Top 5 players receive prize money and exclusive badges." },
  { q: "How do scrims work?", a: "Clans can post scrim lobbies or accept open challenges. Both teams need a clan leader or moderator to schedule. Results are submitted with screenshot proof and verified by the platform." },
  { q: "Can I be a tournament host?", a: "Yes! Once you've verified your account and have a good reputation score (80+), you can apply for host privileges. Contact an admin through the support form below." },
];

export default function SupportPage() {
  const [open, setOpen] = useState<number | null>(0);
  const [formSent, setFormSent] = useState(false);

  return (
    <PublicLayout>
      <div style={{ maxWidth: 780 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
            <HelpCircle size={26} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />Support Center
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Find answers or get in touch with the ARENA X team.
          </p>
        </motion.div>

        {/* Quick links */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 28 }}>
          {[
            { icon: "📢", label: "Discord", desc: "Join our community server", link: "#" },
            { icon: "🐦", label: "Twitter / X", desc: "Follow for updates", link: "#" },
            { icon: "📧", label: "Email", desc: "support@arenax.gg", link: "mailto:support@arenax.gg" },
          ].map((s, i) => (
            <motion.a key={s.label} href={s.link} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="glass glass-hover" style={{ padding: "20px 18px", textDecoration: "none", color: "var(--on-surface)", display: "block" }}>
              <div style={{ fontSize: "1.8rem", marginBottom: 10 }}>{s.icon}</div>
              <div style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.95rem", marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>{s.desc}</div>
            </motion.a>
          ))}
        </div>

        {/* FAQ */}
        <div style={{ marginBottom: 28 }}>
          <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16 }}>Frequently Asked Questions</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {FAQS.map((faq, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                <div
                  className="glass"
                  style={{ overflow: "hidden", cursor: "pointer" }}
                  onClick={() => setOpen(open === i ? null : i)}
                >
                  <div style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{faq.q}</span>
                    {open === i ? <ChevronUp size={16} color="var(--purple-glow)" /> : <ChevronDown size={16} color="var(--outline)" />}
                  </div>
                  {open === i && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ padding: "0 20px 16px", color: "var(--on-surface-variant)", fontSize: "0.85rem", lineHeight: 1.7, borderTop: "1px solid rgba(80,66,84,0.2)" }}>
                      <div style={{ paddingTop: 14 }}>{faq.a}</div>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Contact form */}
        <div>
          <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16 }}>Contact Us</h2>
          {formSent ? (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass" style={{ padding: 40, textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 14 }}>✅</div>
              <h3 className="headline-md" style={{ fontSize: "1rem" }}>Message Sent!</h3>
              <p style={{ color: "var(--outline)", fontSize: "0.85rem", marginTop: 8, marginBottom: 20 }}>We'll get back to you within 24 hours.</p>
              <button className="btn-ghost btn-sm" onClick={() => setFormSent(false)}>Send Another</button>
            </motion.div>
          ) : (
            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.support.create({ name: (e.target as any).name.value, contact: (e.target as any).contact.value, subject: (e.target as any).subject.value, message: (e.target as any).message.value });
                setFormSent(true);
              } catch (err: any) {
                alert(err.message || "Failed to send message");
              }
            }} className="glass" style={{ padding: 28 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 8 }}>Your Name</label>
                    <input name="name" required placeholder="Enter name" className="input-arena" />
                  </div>
                  <div>
                    <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 8 }}>Email / Phone</label>
                    <input name="contact" required placeholder="your@email.com" className="input-arena" />
                  </div>
                </div>
                <div>
                  <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 8 }}>Subject</label>
                  <input name="subject" required placeholder="What do you need help with?" className="input-arena" />
                </div>
                <div>
                  <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 8 }}>Message</label>
                  <textarea name="message" required rows={4} placeholder="Describe your issue or question in detail..." className="input-arena" style={{ resize: "vertical" }} />
                </div>
                <button type="submit" className="btn-primary" style={{ alignSelf: "flex-start" }}>
                  <Mail size={14} /> Send Message
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
