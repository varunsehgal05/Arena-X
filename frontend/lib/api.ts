// ============================================================
// ARENA X — API Client (live data only, no mock fallbacks)
// ============================================================

import { API_BASE } from "./config";

export class ApiError extends Error {
  status: number;
  violation?: { type: string; warningNumber: number; isBanned: boolean };
  constructor(message: string, status = 500, violation?: any) {
    super(message);
    this.status = status;
    this.violation = violation;
  }
}

const getHeaders = (contentType = "application/json") => {
  const headers: Record<string, string> = {};
  if (contentType) headers["Content-Type"] = contentType;
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;

    let deviceId = localStorage.getItem("arena_x_device_id");
    if (!deviceId) {
      const fp = [
        navigator.userAgent || "",
        screen.width + "x" + screen.height,
        new Date().getTimezoneOffset(),
        navigator.language || ""
      ].join("|");
      let hash = 0;
      for (let i = 0; i < fp.length; i++) {
        const char = fp.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      const fpHash = Math.abs(hash).toString(36);
      deviceId = Math.random().toString(36).substring(2) + Date.now().toString(36) + "-" + fpHash;
      localStorage.setItem("arena_x_device_id", deviceId);
    }
    headers["X-Device-ID"] = deviceId;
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
      credentials: "include",
      headers: { ...getHeaders(), ...(options.headers as Record<string, string>) },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const json = await res.json().catch(() => ({}));

    if (res.status === 401 && !endpoint.includes("/auth/refresh")) {
      try {
        const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (refreshRes.ok) {
          clearTimeout(timeoutId);
          return apiFetch<T>(endpoint, options);
        }
      } catch (err) {
        console.error("Token refresh failed:", err);
      }
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

        // Redirect to /auth, unless it's a whitelisted public endpoint or already on /auth
        const PUBLIC_ENDPOINTS = ["/tournaments", "/clans", "/users/leaderboard", "/auth/me"];
        const isPublic = PUBLIC_ENDPOINTS.some(pe => endpoint.includes(pe));
        if (!isPublic && window.location.pathname !== "/auth") {
          window.location.href = "/auth";
        }
      }
    }

    if (!res.ok) {
      throw new ApiError(json.message || `API error: ${res.status}`, res.status, json.violation);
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
      const user = (res as { user?: any }).user ?? res;
      if (user && typeof window !== "undefined" && user._id) {
        localStorage.setItem("user", JSON.stringify(user));
      }
      return user;
    },

    login: async (credentials: { identifier?: string; email?: string; username?: string; password: string }) => {
      const data = await apiFetch<any>("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      if (data.token && typeof window !== "undefined") {
        localStorage.setItem("token", data.token);
        const isSecure = window.location.protocol === 'https:' ? 'Secure;' : '';
        document.cookie = `access_token=${data.token}; path=/; max-age=604800; SameSite=Lax; ${isSecure}`;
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
        document.cookie = `access_token=${data.token}; path=/; max-age=604800; SameSite=Lax; Secure`;
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      }
      return data;
    },

    sendRegisterOtp: async (email: string, username: string) => {
      return apiFetch<any>("/auth/register/send-email-otp", {
        method: "POST",
        body: JSON.stringify({ email, username }),
      });
    },



    forgotPassword: async (params: string | { email: string; method?: string; channel?: string }) => {
      const body = typeof params === "string"
        ? { identifier: params }
        : { identifier: params.email, method: params.method, channel: params.channel };
      return apiFetch<any>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },

    sendProfileEmailOtp: async (email?: string) => {
      return apiFetch<any>("/auth/profile/send-email-otp", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    },

    verifyProfileEmailOtp: async (code: string) => {
      return apiFetch<any>("/auth/profile/verify-email-otp", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
    },

    resetPassword: async (data: { email: string; code: string; newPassword: string }) => {
      const { email, ...rest } = data;
      const result = await apiFetch<any>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ identifier: email, ...rest }),
      });
      if (result.token && typeof window !== "undefined") {
        localStorage.setItem("token", result.token);
        document.cookie = `access_token=${result.token}; path=/; max-age=604800; SameSite=Lax; Secure`;
        if (result.user) localStorage.setItem("user", JSON.stringify(result.user));
      }
      return result;
    },

    verify2FA: async (userId: string, code: string) => {
      const result = await apiFetch<any>("/auth/verify-2fa", {
        method: "POST",
        body: JSON.stringify({ userId, code }),
      });
      if (result.token && typeof window !== "undefined") {
        localStorage.setItem("token", result.token);
        document.cookie = `access_token=${result.token}; path=/; max-age=604800; SameSite=Lax; Secure`;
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
    requestPhoneOtp: (phone: string) =>
      apiFetch<any>("/users/me/phone/request-otp", { method: "POST", body: JSON.stringify({ phone }) }),
    verifyPhoneOtp: (phone: string, code: string) =>
      apiFetch<any>("/users/me/phone/verify-otp", { method: "POST", body: JSON.stringify({ phone, code }) }),
    requestEmailOtp: (email: string) =>
      apiFetch<any>("/users/me/email/request-otp", { method: "POST", body: JSON.stringify({ email }) }),
    verifyEmailOtp: (email: string, code: string) =>
      apiFetch<any>("/users/me/email/verify-otp", { method: "POST", body: JSON.stringify({ email, code }) }),
    applyCreator: (data: Record<string, unknown>) =>
      apiFetch<any>("/users/creator/apply", { method: "POST", body: JSON.stringify(data) }),
    getAppliedCreators: () => apiFetch<any>("/users/admin/creators", { method: "GET" }),
    getApprovedCreators: () => apiFetch<any>("/users/creators/approved", { method: "GET" }),
    approveCreator: (userId: string) =>
      apiFetch<any>(`/users/admin/creators/${userId}/approve`, { method: "POST" }),
    rejectCreator: (userId: string) =>
      apiFetch<any>(`/users/admin/creators/${userId}/reject`, { method: "POST" }),
    getIceServers: () => apiFetch<any[]>("/users/ice-servers", { method: "GET" }),
  },

  tournaments: {
    getAll: () => apiFetch<any[]>("/tournaments", { method: "GET" }),
    getById: (id: string) => apiFetch<any>(`/tournaments/${id}`, { method: "GET" }),
    update: (id: string, updates: Record<string, unknown>) =>
      apiFetch<any>(`/tournaments/${id}`, { method: "PATCH", body: JSON.stringify(updates) }),
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/tournaments", { method: "POST", body: JSON.stringify(data) }),
    join: (id: string, teamId?: string) =>
      apiFetch<any>(`/tournaments/${id}/join`, {
        method: "POST",
        body: JSON.stringify({ teamId }),
      }),
    leave: (id: string) =>
      apiFetch<any>(`/tournaments/${id}/leave`, { method: "POST" }),
    kickTeam: (id: string, teamId: string) =>
      apiFetch<any>(`/tournaments/${id}/kick/${teamId}`, { method: "POST" }),
    banPlayer: (id: string, userId: string) =>
      apiFetch<any>(`/tournaments/${id}/ban/${userId}`, { method: "POST" }),
    swapTeams: (id: string, index1: number, index2: number) =>
      apiFetch<any>(`/tournaments/${id}/teams/swap`, {
        method: "PATCH",
        body: JSON.stringify({ index1, index2 }),
      }),
    bookCommentary: (id: string, creatorId: string, bookingFee: number, notes: string) =>
      apiFetch<any>(`/tournaments/${id}/book-commentary`, {
        method: "POST",
        body: JSON.stringify({ creatorId, bookingFee, notes }),
      }),
    getCommentaryBookings: (id: string) =>
      apiFetch<any>(`/tournaments/${id}/commentary-bookings`, { method: "GET" }),
    getMyCommentaryBookings: () =>
      apiFetch<any>("/tournaments/creator/my-bookings", { method: "GET" }),
    acceptBooking: (bookingId: string) =>
      apiFetch<any>(`/tournaments/commentary-bookings/${bookingId}/accept`, { method: "POST" }),
    rejectBooking: (bookingId: string) =>
      apiFetch<any>(`/tournaments/commentary-bookings/${bookingId}/reject`, { method: "POST" }),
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
    createOrUpdateLineup: (clanId: string, name: string, players: string[]) =>
      apiFetch<any>(`/clans/${clanId}/lineups`, {
        method: "POST",
        body: JSON.stringify({ name, players }),
      }),
    deleteLineup: (clanId: string, lineupId: string) =>
      apiFetch<any>(`/clans/${clanId}/lineups/${lineupId}`, { method: "DELETE" }),
    delegateVice: (clanId: string, userId: string) =>
      apiFetch<any>(`/clans/${clanId}/delegate-vice`, {
        method: "POST",
        body: JSON.stringify({ userId }),
      }),
    revokeVice: (clanId: string, userId: string) =>
      apiFetch<any>(`/clans/${clanId}/revoke-vice`, {
        method: "POST",
        body: JSON.stringify({ userId }),
      }),
    renameLineup: (clanId: string, lineupId: string, name: string) =>
      apiFetch<any>(`/clans/${clanId}/lineups/${lineupId}/rename`, {
        method: "PUT",
        body: JSON.stringify({ name }),
      }),
    addLineupPlayer: (clanId: string, lineupId: string, userId: string) =>
      apiFetch<any>(`/clans/${clanId}/lineups/${lineupId}/players`, {
        method: "POST",
        body: JSON.stringify({ userId }),
      }),
    removeLineupPlayer: (clanId: string, lineupId: string, userId: string) =>
      apiFetch<any>(`/clans/${clanId}/lineups/${lineupId}/players/${userId}`, {
        method: "DELETE",
      }),
    getAuditLogs: (clanId: string) =>
      apiFetch<any[]>(`/clans/${clanId}/audit-logs`, { method: "GET" }),
  },

  communities: {
    getAll: (category?: string) => {
      const q = category ? `?category=${category}` : "";
      return apiFetch<any[]>(`/communities${q}`, { method: "GET" });
    },
    getById: (id: string) => apiFetch<any>(`/communities/${id}`, { method: "GET" }),
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/communities", { method: "POST", body: JSON.stringify(data) }),
    joinOrLeave: (id: string) => apiFetch<any>(`/communities/${id}/join`, { method: "POST" }),
    sendPresence: (id: string) => apiFetch<any>(`/communities/${id}/presence`, { method: "POST" }),
    getPosts: (id: string, page = 1) => apiFetch<any>(`/communities/${id}/posts?page=${page}`, { method: "GET" }),
    createPost: (id: string, text: string, videoUrl?: string, caption?: string) =>
      apiFetch<any>(`/communities/${id}/posts`, { method: "POST", body: JSON.stringify({ text, videoUrl, caption }) }),
    reactToPost: (id: string, postId: string, type: "win" | "loss") =>
      apiFetch<any>(`/communities/${id}/posts/${postId}/react`, { method: "POST", body: JSON.stringify({ type }) }),
  },

  leaderboard: {
    getGlobal: () => apiFetch<any[]>("/users/leaderboard", { method: "GET" }),
    getMonthly: () => apiFetch<any[]>("/users/leaderboard/monthly", { method: "GET" }),
  },

  wallet: {
    getBalance: async () => {
      const res = await apiFetch<{ balance: number; transactions?: any[]; paymentRequests?: any[] }>("/users/wallet", { method: "GET" });
      return {
        balance: res.balance ?? 0,
        transactions: res.transactions ?? [],
        paymentRequests: res.paymentRequests ?? [],
      };
    },
    requestDeposit: (amount: number) =>
      apiFetch<any>("/users/wallet/deposit", {
        method: "POST",
        body: JSON.stringify({ amount }),
      }),
    confirmDeposit: (requestId: string, data: { upiId: string; screenshot: string }) =>
      apiFetch<any>("/users/wallet/deposit/confirm", {
        method: "POST",
        body: JSON.stringify({ requestId, ...data }),
      }),
    withdraw: (data: { amount: number; bankName?: string; accountNumber?: string; ifscCode?: string; accountHolder?: string; upiId?: string }) =>
      apiFetch<any>("/users/wallet/withdraw", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getBankDetails: () =>
      apiFetch<any>("/users/wallet/bank-details", { method: "GET" }),
    saveBankDetails: (details: Record<string, string>) =>
      apiFetch<any>("/users/wallet/bank-details", {
        method: "POST",
        body: JSON.stringify(details),
      }),
    deposit: (amount: number) =>
      apiFetch<any>("/users/wallet/deposit", {
        method: "POST",
        body: JSON.stringify({ amount }),
      }),
  },

  feedback: {
    getAll: () => apiFetch<any[]>("/feedback", { method: "GET" }),
    create: (data: { type: string; content: string }) =>
      apiFetch<any>("/feedback", { method: "POST", body: JSON.stringify(data) }),
    updateStatus: (id: string, status: string, adminResponse?: string) =>
      apiFetch<any>(`/feedback/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, adminResponse }),
      }),
    delete: (id: string) => apiFetch<any>(`/feedback/${id}`, { method: "DELETE" }),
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
    cancel: (id: string) => apiFetch<any>(`/scrims/${id}/cancel`, { method: "PATCH" }),
    delete: (id: string) => apiFetch<any>(`/scrims/${id}`, { method: "DELETE" }),
  },

  reports: {
    submit: (data: Record<string, unknown>) =>
      apiFetch<any>("/reports", { method: "POST", body: JSON.stringify(data) }),
  },

  payments: {
    submitDeposit: (data: { amount: number; utr: string; screenshotUrl: string }) =>
      apiFetch<any>("/payments/deposit", { method: "POST", body: JSON.stringify(data) }),
    submitWithdrawal: (data: { amount: number; upiId: string }) =>
      apiFetch<any>("/payments/withdraw", { method: "POST", body: JSON.stringify(data) }),
    getHistory: () => apiFetch<any[]>("/payments", { method: "GET" })
  },

  admin: {
    updateStats: (id: string, payload: any) => apiFetch<any>(`/admin/users/${id}/stats`, { method: "PUT", body: JSON.stringify(payload) }),
    forceRemoveTeam: (tId: string, teamId: string) => apiFetch<any>(`/admin/tournaments/${tId}/teams/${teamId}`, { method: "DELETE" }),
    forceRemovePlayer: (tId: string, teamId: string, pId: string) => apiFetch<any>(`/admin/tournaments/${tId}/teams/${teamId}/players/${pId}`, { method: "DELETE" }),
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
    getPendingTournaments: () => apiFetch<any[]>("/admin/tournaments/pending", { method: "GET" }),
    actionTournament: (id: string, action: "approve" | "reject") =>
      apiFetch<any>(`/admin/tournaments/${id}/${action}`, {
        method: "PATCH",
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
    // Payment management
    getPayments: () => apiFetch<any[]>(`/admin/payments`, { method: "GET" }),
    approveDeposit: (id: string, adminNote?: string) =>
      apiFetch<any>(`/payments/admin/deposit/approve`, {
        method: "POST",
        body: JSON.stringify({ paymentId: id, adminNote }),
      }),
    rejectDeposit: (id: string, rejectionReason?: string) =>
      apiFetch<any>(`/payments/admin/deposit/reject`, {
        method: "POST",
        body: JSON.stringify({ paymentId: id, rejectionReason }),
      }),
    approveWithdrawal: (id: string, payoutUtr: string, adminNote?: string) =>
      apiFetch<any>(`/payments/admin/withdraw/approve`, {
        method: "POST",
        body: JSON.stringify({ paymentId: id, payoutUtr, adminNote }),
      }),
    rejectWithdrawal: (id: string, rejectionReason?: string) =>
      apiFetch<any>(`/payments/admin/withdraw/reject`, {
        method: "POST",
        body: JSON.stringify({ paymentId: id, rejectionReason }),
      }),
    sendMoney: (userId: string, amount: number, description?: string) =>
      apiFetch<any>("/admin/payments/send-money", {
        method: "POST",
        body: JSON.stringify({ userId, amount, description }),
      }),
    getViolations: () => apiFetch<any[]>("/admin/violations", { method: "GET" }),
    getUsers: () => apiFetch<any[]>("/admin/users", { method: "GET" }),
    getCommunityPosts: () => apiFetch<any[]>("/admin/posts", { method: "GET" }),
    deleteCommunityPost: (postId: string) => apiFetch<any>(`/admin/posts/${postId}`, { method: "DELETE" }),
    getAuditLogs: () => apiFetch<any[]>("/admin/audit-logs", { method: "GET" }),
    revokeSessions: (userId: string) => apiFetch<any>(`/admin/users/${userId}/revoke-sessions`, { method: "POST" }),
    deletePlayer: (userId: string) => apiFetch<any>(`/admin/users/${userId}`, { method: "DELETE" }),
    clearAllStrikes: () => apiFetch<any>("/admin/violations/clear-all", { method: "POST" }),
    clearUserStrikes: (userId: string) => apiFetch<any>(`/admin/users/${userId}/clear-strikes`, { method: "POST" }),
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
    invite: (id: string) =>
      apiFetch<any>(`/recruitment/${id}/invite`, { method: "POST" }),
  },

  support: {
    create: (data: Record<string, unknown>) =>
      apiFetch<any>("/support", { method: "POST", body: JSON.stringify(data) }),
  },

  messages: {
    getChannels: () => apiFetch<any[]>("/messages/channels", { method: "GET" }),
    getTournamentDm: (tid: string, pid: string) => apiFetch<any[]>(`/messages/tournament_dm/${tid}/${pid}`, { method: 'GET' }),
    getDm: (partnerId: string) => apiFetch<any[]>(`/messages/dm/${partnerId}`, { method: "GET" }),
    send: (data: { recipientId?: string; clanId?: string; channel?: string; content: string }) =>
      apiFetch<any>("/messages", { method: "POST", body: JSON.stringify(data) }),
    read: (partnerId: string) =>
      apiFetch<any>(`/messages/read/${partnerId}`, { method: "POST" }),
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
    getTournamentMessages: (tournamentId: string) =>
      apiFetch<any[]>(`/messages/tournament/${tournamentId}`, { method: "GET" }),
    initiateDmCall: (recipientId: string, type: "voice" | "video") =>
      apiFetch<any>(`/messages/dm/${recipientId}/call/initiate`, { method: "POST", body: JSON.stringify({ type }) }),
    acceptDmCall: (recipientId: string, callId: string) =>
      apiFetch<any>(`/messages/dm/${recipientId}/call/accept`, { method: "POST", body: JSON.stringify({ callId }) }),
    declineDmCall: (recipientId: string, callId: string) =>
      apiFetch<any>(`/messages/dm/${recipientId}/call/decline`, { method: "POST", body: JSON.stringify({ callId }) }),
    endDmCall: (recipientId: string, callId: string) =>
      apiFetch<any>(`/messages/dm/${recipientId}/call/end`, { method: "POST", body: JSON.stringify({ callId }) }),
    addUserToCall: (callId: string, recipientId: string, addUserId: string) =>
      apiFetch<any>("/messages/call/add-user", { method: "POST", body: JSON.stringify({ callId, recipientId, addUserId }) }),
    getGlobal: (game?: string) =>
      apiFetch<any[]>(`/messages/global?game=${encodeURIComponent(game || 'codm')}`, { method: "GET" }),
    sendGlobal: (content: string, game?: string) =>
      apiFetch<any>("/messages/global", { method: "POST", body: JSON.stringify({ content, game: game || 'codm' }) }),
  },

  groups: {
    create: (name: string) =>
      apiFetch<any>("/groups", { method: "POST", body: JSON.stringify({ name }) }),
    getAll: () =>
      apiFetch<any[]>("/groups", { method: "GET" }),
    join: (inviteCode: string) =>
      apiFetch<any>(`/groups/join/${inviteCode}`, { method: "POST" }),
    leave: (groupId: string) =>
      apiFetch<any>(`/groups/leave/${groupId}`, { method: "POST" }),
    getMessages: (groupId: string) =>
      apiFetch<any[]>(`/groups/${groupId}/messages`, { method: "GET" }),
    sendMessage: (groupId: string, content: string) =>
      apiFetch<any>(`/groups/${groupId}/messages`, { method: "POST", body: JSON.stringify({ content }) }),
    initiateGroupCall: (groupId: string, type: "voice" | "video") =>
      apiFetch<any>(`/groups/${groupId}/call/initiate`, { method: "POST", body: JSON.stringify({ type }) }),
    joinGroupCall: (groupId: string) =>
      apiFetch<any>(`/groups/${groupId}/call/join`, { method: "POST" }),
    leaveGroupCall: (groupId: string) =>
      apiFetch<any>(`/groups/${groupId}/call/leave`, { method: "POST" }),
    endGroupCall: (groupId: string) =>
      apiFetch<any>(`/groups/${groupId}/call/end`, { method: "POST" }),
    addUserToCall: (groupId: string, addUserId: string) =>
      apiFetch<any>(`/groups/${groupId}/call/add-user`, { method: "POST", body: JSON.stringify({ addUserId }) }),
    addMember: (groupId: string, userId: string) =>
      apiFetch<any>(`/groups/${groupId}/add-member`, { method: "POST", body: JSON.stringify({ userId }) }),
  },

  creatorOffers: {
    create: (data: { creatorId: string, tournamentId: string, lineupId: string, amount: number, message?: string }) =>
      apiFetch<any>("/creator-offers", { method: "POST", body: JSON.stringify(data) }),
    getAll: () => apiFetch<any>("/creator-offers", { method: "GET" }),
    accept: (id: string) => apiFetch<any>(`/creator-offers/${id}/accept`, { method: "POST" }),
    reject: (id: string) => apiFetch<any>(`/creator-offers/${id}/reject`, { method: "POST" }),
  },
};
