"use client";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import { ShieldAlert, Search, CheckCircle, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import Unauthorized from "@/components/ui/Unauthorized";

export default function OwnerPage() {
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [isUnauthorized, setIsUnauthorized] = useState(false);
    const router = useRouter();

    const [userQuery, setUserQuery] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        try {
            const local = localStorage.getItem("user");
            if (local) {
                const user = JSON.parse(local);
                if (user.role !== "owner") {
                    setIsUnauthorized(true);
                } else {
                    setCurrentUser(user);
                }
            } else {
                router.push("/auth");
            }
        } catch (e) {
            router.push("/auth");
        }
    }, [router]);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userQuery.trim()) return;
        try {
            setIsSearching(true);
            const res = await api.search.query(userQuery, "user");
            setSearchResults((res || []).filter((item: any) => item.username !== undefined));
        } catch (err: any) {
            alert("Search failed: " + err.message);
        } finally {
            setIsSearching(false);
        }
    };

    const handleChangeRole = async (userId: string, name: string, currentRole: string) => {
        const roles = ["user", "player", "admin", "sub_admin", "owner"];
        const newRole = prompt(`Assign a new role to ${name}.\nCurrent role: ${currentRole}\nValid roles: ${roles.join(", ")}`);

        if (!newRole) return;

        if (!roles.includes(newRole)) {
            alert("Invalid role selected.");
            return;
        }

        if (confirm(`Are you sure you want to change ${name}'s role to ${newRole}?`)) {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "/api"}/admin/users/${userId}/role`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    },
                    body: JSON.stringify({ role: newRole })
                });

                const data = await res.json();
                if (data.success) {
                    alert(`Success! ${name} is now a ${newRole}.`);
                    // Re-trigger search to show updated role
                    const searchRes = await api.search.query(userQuery, "user");
                    setSearchResults((searchRes || []).filter((item: any) => item.username !== undefined));
                } else {
                    alert(data.message || "Failed to update role");
                }
            } catch (err: any) {
                alert("Action failed: " + err.message);
            }
        }
    };

    if (isUnauthorized) return <Unauthorized title="Owner Access Required" message="You need maximum privileges (owner) to view this console." />;
    if (!currentUser) return null;

    return (
        <AppLayout>
            <div style={{ maxWidth: 800, paddingBottom: 60, margin: "0 auto" }}>

                {/* Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 30, marginTop: 20 }}>
                    <div>
                        <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem", color: "var(--purple-glow)", display: "flex", alignItems: "center", gap: 8 }}>
                            <ShieldAlert size={28} />
                            Owner Console
                        </h1>
                        <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
                            Highest level privilege management. You can assign or revoke roles (Admin, Sub-Admin, User).
                        </p>
                    </div>
                </div>

                {/* Search Box */}
                <div className="glass" style={{ padding: 24, marginBottom: 24 }}>
                    <h2 style={{ fontSize: "1.1rem", marginBottom: 16 }}>Search Users to Manage</h2>
                    <form onSubmit={handleSearch} style={{ display: "flex", gap: 12 }}>
                        <input
                            type="text"
                            placeholder="Search by username, name, or exact UID..."
                            value={userQuery}
                            onChange={(e) => setUserQuery(e.target.value)}
                            style={{
                                flex: 1,
                                background: "rgba(0,0,0,0.25)",
                                border: "1px solid rgba(255,255,255,0.1)",
                                borderRadius: 8,
                                padding: "10px 14px",
                                color: "#fff",
                                outline: "none"
                            }}
                        />
                        <button type="submit" className="btn-primary" disabled={!userQuery.trim() || isSearching}>
                            <Search size={16} />
                            Search
                        </button>
                    </form>
                </div>

                {/* Results */}
                {searchResults.length > 0 && (
                    <div className="glass" style={{ overflow: "hidden" }}>
                        <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.02)", fontWeight: 700 }}>
                            Search Results ({searchResults.length})
                        </div>
                        {searchResults.map(u => (
                            <div key={u._id || u.id} style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.05)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <img
                                        src={u.avatar || `https://ui-avatars.com/api/?name=${u.name}&background=random`}
                                        alt={u.name}
                                        style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", border: "1px solid rgba(255,255,255,0.1)" }}
                                    />
                                    <div>
                                        <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{u.name}</div>
                                        <div style={{ fontSize: "0.8rem", color: "var(--outline)" }}>@{u.username} | UID: {u._id || u.id}</div>
                                    </div>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                                    <div style={{
                                        padding: "4px 8px",
                                        borderRadius: 6,
                                        fontSize: "0.75rem",
                                        fontWeight: 800,
                                        background: u.role === "owner" ? "rgba(188,19,254,0.15)" : u.role === "admin" ? "rgba(0,240,255,0.15)" : "rgba(255,255,255,0.05)",
                                        color: u.role === "owner" ? "var(--purple-glow)" : u.role === "admin" ? "var(--cyan-glow)" : "var(--outline)",
                                        textTransform: "uppercase"
                                    }}>
                                        {u.role}
                                    </div>

                                    <button
                                        className="btn-ghost btn-sm"
                                        onClick={() => handleChangeRole(u._id || u.id, u.name, u.role)}
                                        style={{ color: "var(--purple-glow)" }}
                                    >
                                        <Shield size={14} /> Promote/Demote
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

            </div>
        </AppLayout>
    );
}
