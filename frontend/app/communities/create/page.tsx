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
        icon: icon || `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=bc13fe&color=fff`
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

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div className="form-group">
                <label className="form-label">Community Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Sc0ut's Army"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  placeholder="What is this community about?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ minHeight: 100, resize: "vertical" }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Gaming">Gaming</option>
                  <option value="Esports">Esports</option>
                  <option value="Content Creation">Content Creation</option>
                  <option value="Social">Social</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Icon URL (Optional)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://example.com/icon.png"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: 12, width: "100%", padding: 14 }}>
                {loading ? <Loader2 className="animate-spin" size={18} /> : "Create Community"}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
