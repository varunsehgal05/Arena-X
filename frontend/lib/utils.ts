import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getUserId(user: any): string | null {
  if (!user) return null;
  return String(user._id || user.id || "");
}

export function avatarUrl(name: string, color = "bc13fe", size = 36): string {
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || "User")}&background=${color}&color=fff&size=${size}&bold=true`;
}

export function isUserInTournamentTeams(teams: any[], userId: string | null): boolean {
  if (!userId || !Array.isArray(teams)) return false;
  return teams.some((team) =>
    (team.players || []).some((p: any) => String(p._id || p) === userId)
  );
}

export function daysUntilMonthEnd(): string {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const diff = end.getTime() - now.getTime();
  if (diff <= 0) return "Soon";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${d}d ${h}h ${m}m`;
}
