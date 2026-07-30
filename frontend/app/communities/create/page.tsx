"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { motion } from "motion/react";
import { Globe, ArrowLeft, Loader2, Upload, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function CreateCommunityPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Gaming");
  const [icon, setIcon] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("user");
    if (saved) {
      const parsed = JSON.parse(saved);
      setUser(parsed);
      if (!parsed.isCreator && parsed.creatorStatus !== "approved") {
        router.push("/communities");
      }
    } else {
      router.push("/auth/login");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setError("Name and description are required.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await api.communities.create({
        name: name.trim(),
        description: description.trim(),
        category,
        icon: icon || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}&background=bc13fe&color=fff`
      });

      if (res && (res._id || res.id || res.success)) {
        router.push("/communities");
      } else {
        setError(res.message || "Failed to create community.");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <AppLayout><div /></AppLayout>;

  return (
    <AppLayout>
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <Link href="/communities" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--outline)", textDecoration: "none", marginBottom: 24, fontSize: "0.85rem" }}>
          <ArrowLeft size={14} /> Back to Communities
        </Link>
        
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="glass gradient-border" style={{ padding: 32 }}>
            <h1 className="headline-lg" style={{ margin: "0 0 8px 0", fontSize: "1.6rem" }}>
              <Globe size={24} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />
              Create Community
            </h1>
            <p style={{ color: "var(--on-surface-variant)", marginBottom: 32, fontSize: "0.85rem" }}>
              As an approved Content Creator, you can host your own community for your fans.
            </p>

            {error && (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: 12, color: "#ef4444", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 8, letterSpacing: "0.05em" }}>COMMUNITY NAME</label>
                <input
                  type="text"
                  className="input-arena"
                  placeholder="e.g. Sc0ut's Army"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 8, letterSpacing: "0.05em" }}>DESCRIPTION</label>
                <textarea
                  className="input-arena"
                  placeholder="What is this community about?"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 8, letterSpacing: "0.05em" }}>CATEGORY</label>
                <select
                  className="input-arena"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Gaming">Gaming</option>
                  <option value="Esports">Esports</option>
                  <option value="Content Creation">Content Creation</option>
                  <option value="Social">Social</option>
                </select>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 16, background: "rgba(255,255,255,0.02)", border: "1px solid var(--outline-variant)", borderRadius: 8, padding: 12 }}>
                <img
                  src={icon || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || "C")}&background=bc13fe&color=fff`}
                  alt="Community Icon"
                  style={{ width: 64, height: 64, borderRadius: 12, objectFit: "cover", border: "1px solid var(--purple)" }}
                />
                <div style={{ flex: 1 }}>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 8, letterSpacing: "0.05em" }}>COMMUNITY ICON (OPTIONAL)</label>
                  <button type="button" style={{ position: "relative", display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)", borderRadius: 6, cursor: "pointer", color: "#fff", fontSize: "0.75rem", transition: "all 0.2s" }} className="glass-hover">
                    <Upload size={14} /> Upload Icon
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => setIcon(reader.result as string);
                          reader.readAsDataURL(file);
                        }
                      }} 
                      style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} 
                    />
                  </button>
                  <div style={{ fontSize: "0.65rem", color: "var(--outline)", marginTop: 6 }}>Suggested size: 400x400. Max 2MB.</div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{ width: "100%", justifyContent: "center", marginTop: 12, padding: 14, fontSize: "0.95rem" }}
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : "Create Community"}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
