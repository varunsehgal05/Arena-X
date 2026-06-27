"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Bell, Trophy, Shield, Swords, Gift, Users, Trash2, CheckSquare, Plus, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { useState } from "react";

const ICON_MAP: Record<string, any> = {
  tournament: Trophy,
  clan: Shield,
  scrim: Swords,
  reward: Gift,
  follow: Users,
};

export default function NotificationsPage() {
  const { data: notificationsData, refresh } = useLiveData(
    () => api.notifications.getAll(),
    { interval: 15000 }
  );
  const notifications = notificationsData ?? [];
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === notifications.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(notifications.map(n => n._id || n.id));
    }
  };

  const handleMarkAllRead = async () => {
    await api.notifications.markAllRead();
    refresh();
  };

  const handleMarkRead = async (id: string) => {
    await api.notifications.markRead(id);
    refresh();
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    try {
      await api.notifications.deleteBulk(selectedIds);
      setSelectedIds([]);
      refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete notifications");
    }
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 780 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
              <Bell size={24} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />
              Notifications
            </h1>
            <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
              {unreadCount} unread · Auto-refreshes every 15s
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-ghost btn-sm" onClick={handleMarkAllRead}>Mark all read</button>
            {selectedIds.length > 0 && (
              <button className="btn-ghost btn-sm" onClick={handleDeleteSelected}>
                <Trash2 size={13} /> Clear selected
              </button>
            )}
          </div>
        </div>

        <div className="glass" style={{ overflow: "hidden" }}>
          {notifications.length === 0 && (
            <div style={{ padding: 40, textAlign: "center", color: "var(--outline)" }}>No notifications yet</div>
          )}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <AnimatePresence initial={false}>
              {notifications.map((n: any, i: number) => {
                const Icon = ICON_MAP[n.type] || Bell;
                const nid = n._id || n.id;
                return (
                  <motion.div
                    key={nid}
                    layout
                    initial={{ opacity: 0, x: -20, height: 0 }}
                    animate={{ opacity: 1, x: 0, height: "auto" }}
                    exit={{ opacity: 0, x: 40, height: 0 }}
                    transition={{ type: "spring", stiffness: 350, damping: 26, delay: Math.min(i * 0.04, 0.25) }}
                    whileHover={{ backgroundColor: "rgba(255,255,255,0.01)" }}
                    style={{
                      display: "flex", gap: 14, padding: "16px 20px",
                      borderBottom: "1px solid rgba(80,66,84,0.2)",
                      background: n.read ? "transparent" : "rgba(188,19,254,0.04)",
                      alignItems: "center"
                    }}
                  >
                    <input type="checkbox" checked={selectedIds.includes(nid)} onChange={() => handleToggleSelect(nid)} style={{ cursor: "pointer" }} />
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(188,19,254,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Icon size={18} color="var(--purple-glow)" />
                    </div>
                    <div style={{ flex: 1, cursor: n.read ? "default" : "pointer" }} onClick={() => !n.read && handleMarkRead(nid)}>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{n.title}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", marginTop: 4 }}>{n.body || n.message}</div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
