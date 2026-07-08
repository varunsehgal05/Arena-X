// Static UI configuration — not live data
export const SUPPORTED_GAMES = [
  { id: "codm", name: "Call of Duty: Mobile", shortName: "CODM", icon: "🎯", color: "#bc13fe", bg: "rgba(188,19,254,0.12)" },
  { id: "freefire", name: "Free Fire", shortName: "Free Fire", icon: "🔥", color: "#ff6f00", bg: "rgba(255,111,0,0.12)" },
  { id: "bgmi", name: "Battlegrounds Mobile India", shortName: "BGMI", icon: "🪖", color: "#f5c518", bg: "rgba(245,197,24,0.12)" },
  { id: "valorant", name: "Valorant Mobile", shortName: "Valorant", icon: "⚔️", color: "#ff4655", bg: "rgba(255,70,85,0.12)" },
  { id: "pubgm", name: "PUBG Mobile", shortName: "PUBG Mobile", icon: "🎖️", color: "#f2a900", bg: "rgba(242,169,0,0.12)" },
  { id: "apexm", name: "Apex Legends Mobile", shortName: "Apex Mobile", icon: "🦅", color: "#da292a", bg: "rgba(218,41,42,0.12)" },
];

export const LEADERBOARD_POINTS_SYSTEM = [
  { action: "Tournament Win", points: 100, color: "#ffd700" },
  { action: "Tournament Participation", points: 15, color: "#4ade80" },
  { action: "Scrim Win", points: 40, color: "var(--cyan-glow)" },
  { action: "Scrim Participation", points: 10, color: "var(--on-surface-variant)" },
  { action: "Community Activity", points: 2, color: "var(--outline)" },
];

export const MONTHLY_REWARDS = [
  { place: 1, prize: 2000 },
  { place: 2, prize: 1200 },
  { place: 3, prize: 800 },
  { place: 4, prize: 500 },
  { place: 5, prize: 500 },
];

export const formatINR = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

export const formatNumber = (n: number): string => {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
};

export const timeUntil = (dateStr: string): string => {
  const diff = new Date(dateStr).getTime() - Date.now();
  if (diff < 0) return "Started";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

// In production, NEXT_PUBLIC_API_URL points to the Render backend (e.g. https://arena-x-backend.onrender.com/api)
// In dev, set it to http://localhost:5000/api in .env.local
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
