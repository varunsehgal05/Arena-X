import { create } from 'zustand';
import { api } from '@/lib/api';

interface UserState {
    user: any | null;
    isAuthenticated: boolean;
    isHydrated: boolean;
    setUser: (user: any | null) => void;
    updateUser: (updates: any) => void;
    fetchUser: () => Promise<void>;
    logout: () => void;
}

export const useUserStore = create<UserState>((set, get) => ({
    user: null,
    isAuthenticated: false,
    isHydrated: false,

    setUser: (user) => {
        set({ user, isAuthenticated: !!user, isHydrated: true });
        if (user) {
            localStorage.setItem("user", JSON.stringify(user));
        } else {
            localStorage.removeItem("user");
        }
    },

    updateUser: (updates) => {
        set((state) => {
            if (!state.user) return state;
            const updatedUser = { ...state.user, ...updates };
            localStorage.setItem("user", JSON.stringify(updatedUser));
            return { user: updatedUser };
        });
    },

    fetchUser: async () => {
        try {
            // First try to hydrate from localStorage immediately for fast UX
            if (!get().isHydrated) {
                const localUser = localStorage.getItem("user");
                if (localUser) {
                    set({ user: JSON.parse(localUser), isAuthenticated: true, isHydrated: true });
                }
            }

            const token = localStorage.getItem("token");
            if (!token) {
                get().logout();
                return;
            }

            // Fetch fresh profile from DB quietly in background
            const profile = await api.auth.getProfile();
            if (profile) {
                // Implement the 20-second avatar cache lock against edge 404s natively inside standard global syncing
                const recentUpload = localStorage.getItem("avatar_upload_timestamp");
                const isVulnerable = recentUpload && (Date.now() - parseInt(recentUpload) < 20000);

                let activeAvatar = profile.avatar;
                // If locked, securely preserve the fast memory cache natively across all syncs
                if (isVulnerable && get().user?.avatar?.startsWith("data:")) {
                    activeAvatar = get().user.avatar;
                }

                const freshlySyncedUser = {
                    ...profile,
                    avatar: activeAvatar,
                    socials: { ...get().user?.socials, ...(profile.socials || {}) }
                };

                set({
                    user: freshlySyncedUser,
                    isAuthenticated: true,
                    isHydrated: true
                });
                localStorage.setItem("user", JSON.stringify(freshlySyncedUser));
            } else {
                get().logout();
            }
        } catch (error) {
            console.error("Failed to fetch user state:", error);
        }
    },

    logout: () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        set({ user: null, isAuthenticated: false, isHydrated: true });
    }
}));
