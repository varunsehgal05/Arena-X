// ============================================================
// ARENA X — API Client (live data only, no mock fallbacks)
// ============================================================

import { API_BASE } from "./config";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

const getHeaders = (contentType = "application/json") => {
  const headers: Record<string, string> = {};
  if (contentType) headers["Content-Type"] = contentType;
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      ...options,
      headers: { ...getHeaders(), ...(options.headers as Record<string, string>) },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const json = await res.json().catch(() => ({}));

    if (res.status === 401 || res.status === 403) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
      }
    }

    if (!res.ok) {
      throw new ApiError(json.message || `API error: ${res.status}`, res.status);
    }

    if (json.success !== undefined) {
      if (json.data !== undefined) return json.data as T;
      if (json.user !== undefined) return json as T;
      if (json.token !== undefined) return json as T;
      if (json.balance !== undefined) return json as T;
    }

    return json as T;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError("Request timed out. Is the backend running?", 408);
    }
    throw new ApiError(err instanceof Error ? err.message : "Network error", 0);
  }
}

export const api = {
  auth: {
    getProfile: async () => {
      const res = await apiFetch<{ user?: any }>("/auth/me", { method: "GET" });
      return (res as { user?: any }).user ?? res;
    },

    login: async (credentials: { identifier?: string; email?: string; username?: string; password: string }) => {
      const data = await apiFetch<any>("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      if (data.token && typeof window !== "undefined") {
        localStorage.setItem("token", data.token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      }
      return data;
    },

    register: async (userData: Record<string, string>) => {
      const data = await apiFetch<any>("/auth/register", {
        method: "POST",
        body: JSON.stringify(userData),
      });
      if (data.token && typeof window !== "undefined") {
        localStorage.setItem("token", data.token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      }
      return data;
    },

    forgotPassword: async (email: string) => {
      return apiFetch<any>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    },

    resetPassword: async (data: { email: string; code: string; newPassword: string }) => {
      const result = await apiFetch<any>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (result.token && typeof window !== "undefined") {
        localStorage.setItem("token", result.token);
        if (result.user) localStorage.setItem("user", JSON.stringify(result.user));
      }
      return result;
    },
  },

  users: {
    getMe: () => apiFetch<any>("/users/me", { method: "GET" }),
    updateMe: (updates: Record<string, unknown>) =>
      apiFetch<any>("/users/me", { method: "PATCH", body: JSON.stringify(updates) }),
    getMatchHistory: () => apiFetch<any[]>("/users/me/matches", { method: "GET" }),
    getById: (id: string) => apiFetch<any>(`/users/${id}`, { method: "GET" }),
    search: (q: string, limit = 20) =>
      apiFetch<any[]>(`/users?q=${encodeURIComponent(q)}&limit=${limit}`, { method: "GET" }),
  },

  tournaments: {
    getAll: () => apiFetch<any[]>("/tournaments", { method: "GET" }),
    getById: (id: string) => apiFetch<any>(`/tournaments/${id}`, { method: "GET" }),
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/tournaments", { method: "POST", body: JSON.stringify(data) }),
    join: (id: string, teamId?: string) =>
      apiFetch<any>(`/tournaments/${id}/join`, {
        method: "POST",
        body: JSON.stringify({ teamId }),
      }),
    leave: (id: string) =>
      apiFetch<any>(`/tournaments/${id}/leave`, { method: "POST" }),
  },

  clans: {
    getAll: () => apiFetch<any[]>("/clans", { method: "GET" }),
    getDetails: (id: string) => apiFetch<any>(`/clans/${id}`, { method: "GET" }),
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/clans", { method: "POST", body: JSON.stringify(data) }),
    join: (clanId: string) =>
      apiFetch<any>(`/clans/${clanId}/join`, { method: "POST" }),
    leave: (clanId: string) =>
      apiFetch<any>(`/clans/${clanId}/leave`, { method: "POST" }),
    transferLeadership: (clanId: string, newLeaderId: string) =>
      apiFetch<any>(`/clans/${clanId}/transfer-leadership`, {
        method: "POST",
        body: JSON.stringify({ newLeaderId }),
      }),
    kickMember: (clanId: string, userId: string) =>
      apiFetch<any>(`/clans/${clanId}/kick/${userId}`, { method: "POST" }),
    disband: (clanId: string) =>
      apiFetch<any>(`/clans/${clanId}`, { method: "DELETE" }),
  },

  leaderboard: {
    getGlobal: () => apiFetch<any[]>("/users/leaderboard", { method: "GET" }),
    getMonthly: () => apiFetch<any[]>("/users/leaderboard/monthly", { method: "GET" }),
  },

  wallet: {
    getBalance: async () => {
      const res = await apiFetch<{ balance: number; transactions?: any[] }>("/users/wallet", { method: "GET" });
      return {
        balance: res.balance ?? 0,
        transactions: res.transactions ?? [],
      };
    },
    deposit: (amount: number) =>
      apiFetch<any>("/users/wallet/deposit", {
        method: "POST",
        body: JSON.stringify({ amount }),
      }),
    withdraw: (amount: number, description?: string) =>
      apiFetch<any>("/users/wallet/withdraw", {
        method: "POST",
        body: JSON.stringify({ amount, description }),
      }),
  },

  scrims: {
    getAll: () => apiFetch<any[]>("/scrims", { method: "GET" }),
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/scrims", { method: "POST", body: JSON.stringify(data) }),
    accept: (id: string, teamBId: string) =>
      apiFetch<any>(`/scrims/${id}/accept`, {
        method: "POST",
        body: JSON.stringify({ teamBId }),
      }),
  },

  reports: {
    submit: (data: Record<string, unknown>) =>
      apiFetch<any>("/reports", { method: "POST", body: JSON.stringify(data) }),
  },

  admin: {
    getStats: () => apiFetch<any>("/admin/stats", { method: "GET" }),
    getReports: () => apiFetch<any[]>("/admin/reports", { method: "GET" }),
    resolveReport: (id: string, action: string, resolution?: string) =>
      apiFetch<any>(`/admin/reports/${id}/resolve`, {
        method: "POST",
        body: JSON.stringify({ action, resolution }),
      }),
    getPendingClans: () => apiFetch<any[]>("/admin/clans/pending", { method: "GET" }),
    verifyClan: (id: string, action: string) =>
      apiFetch<any>(`/admin/clans/${id}/verify`, {
        method: "POST",
        body: JSON.stringify({ action }),
      }),
    banPlayer: (userId: string, banned: boolean, reason?: string) =>
      apiFetch<any>(`/admin/users/${userId}/ban`, {
        method: "POST",
        body: JSON.stringify({ banned, reason }),
      }),
    deleteClan: (clanId: string) =>
      apiFetch<any>(`/admin/clans/${clanId}`, { method: "DELETE" }),
    deleteTournament: (tournamentId: string) =>
      apiFetch<any>(`/admin/tournaments/${tournamentId}`, { method: "DELETE" }),
  },

  communities: {
    getAll: () => apiFetch<any[]>("/communities", { method: "GET" }),
    getById: (id: string) => apiFetch<any>(`/communities/${id}`, { method: "GET" }),
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/communities", { method: "POST", body: JSON.stringify(data) }),
    join: (id: string) =>
      apiFetch<any>(`/communities/${id}/join`, { method: "POST" }),
    getPosts: (id: string) => apiFetch<any[]>(`/communities/${id}/posts`, { method: "GET" }),
    createPost: (id: string, text: string) =>
      apiFetch<any>(`/communities/${id}/posts`, {
        method: "POST",
        body: JSON.stringify({ text }),
      }),
    reactToPost: (communityId: string, postId: string, type: "win" | "loss") =>
      apiFetch<any>(`/communities/${communityId}/posts/${postId}/react`, {
        method: "POST",
        body: JSON.stringify({ type }),
      }),
  },

  notifications: {
    getAll: () => apiFetch<any[]>("/notifications", { method: "GET" }),
    markAllRead: () => apiFetch<any>("/notifications/read-all", { method: "PATCH" }),
    markRead: (id: string) => apiFetch<any>(`/notifications/${id}/read`, { method: "PATCH" }),
    delete: (id: string) => apiFetch<any>(`/notifications/${id}`, { method: "DELETE" }),
    deleteBulk: (ids: string[]) =>
      apiFetch<any>("/notifications/bulk", {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      }),
  },

  search: {
    query: (q: string, type?: string) => {
      const params = new URLSearchParams({ q });
      if (type && type !== "all") params.set("type", type);
      return apiFetch<any[]>(`/search?${params}`, { method: "GET" });
    },
  },

  recruitment: {
    getAll: (game?: string) => {
      const params = game && game !== "All Games" ? `?game=${encodeURIComponent(game)}` : "";
      return apiFetch<any[]>(`/recruitment${params}`, { method: "GET" });
    },
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/recruitment", { method: "POST", body: JSON.stringify(data) }),
    remove: (id: string) =>
      apiFetch<any>(`/recruitment/${id}`, { method: "DELETE" }),
  },

  messages: {
    getChannels: () => apiFetch<any[]>("/messages/channels", { method: "GET" }),
    getDm: (partnerId: string) => apiFetch<any[]>(`/messages/dm/${partnerId}`, { method: "GET" }),
    send: (data: { recipientId?: string; clanId?: string; channel?: string; content: string }) =>
      apiFetch<any>("/messages", { method: "POST", body: JSON.stringify(data) }),
    accept: (userId: string) =>
      apiFetch<any>(`/messages/accept/${userId}`, { method: "POST" }),
    hide: (userId: string) =>
      apiFetch<any>(`/messages/hide/${userId}`, { method: "POST" }),
    block: (userId: string) =>
      apiFetch<any>(`/messages/block/${userId}`, { method: "POST" }),
    deleteConversation: (userId: string) =>
      apiFetch<any>(`/messages/conversation/delete/${userId}`, { method: "POST" }),
    getClanMessages: (clanId: string) =>
      apiFetch<any[]>(`/messages/clan/${clanId}`, { method: "GET" }),
  },
};
