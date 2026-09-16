"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { formatINR, timeUntil } from "@/lib/config";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Trophy, Users, Clock, MessageSquare, Shield, ChevronRight, Zap, MapPin, X, Tv, ExternalLink, Globe, Lock, Send, ShieldAlert, Wallet, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { getUserId } from "@/lib/utils";
import RecruitCreatorModal from "@/components/tournaments/RecruitCreatorModal";
import { toast } from "sonner";

function LobbyCountdown({ startsAt }: { startsAt: string }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const calculateTime = () => {
      const difference = new Date(startsAt).getTime() - Date.now();
      if (difference <= 0) {
        setTimeLeft("Lobby Open");
        return;
      }
      const hrs = Math.floor(difference / 3600000);
      const mins = Math.floor((difference % 3600000) / 60000);
      const secs = Math.floor((difference % 60000) / 1000);

      if (hrs > 24) {
        const days = Math.floor(hrs / 24);
        setTimeLeft(`${days}d ${hrs % 24}h`);
      } else {
        setTimeLeft(`${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`);
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [startsAt]);

  return <span style={{ fontFamily: "var(--font-data)" }}>{timeLeft}</span>;
}

export default function TournamentDetailPage() {
  const params = useParams();
  const [now, setNow] = useState(Date.now());
  const [currentUser, setCurrentUser] = useState<any>(() => {
    if (typeof global !== "undefined" && (global as any).mockUserState) {
      return (global as any).mockUserState;
    }
    return null;
  });
  const [rawTournament, setRawTournament] = useState<any>(() => {
    if (typeof global !== "undefined" && (global as any).mockTournamentState) {
      return (global as any).mockTournamentState;
    }
    return null;
  });

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    api.auth.getProfile().then(setCurrentUser).catch(() => { });
  }, []);

  const refreshTournament = async (tId: string) => {
    const updated = await api.tournaments.getById(tId);
    setRawTournament(updated);
  };

  useEffect(() => {
    const tId = Array.isArray(params.id) ? params.id[0] : params.id;
    if (tId) {
      refreshTournament(tId).catch(() => { });
    }
  }, [params.id]);

  useEffect(() => {
    const tId = Array.isArray(params.id) ? params.id[0] : params.id;
    if (!tId) return;

    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY;
    if (!pusherKey) {
      console.warn("Pusher keys not configured, falling back to REST updates.");
      return;
    }

    import("pusher-js").then(({ default: Pusher }) => {
      const pusher = new Pusher(pusherKey, {
        cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2",
        authEndpoint: `${process.env.NEXT_PUBLIC_API_URL || "https://arena-x-pn24.onrender.com/api"}/pusher/auth`,
        auth: {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token") || ""}`
          }
        }
      });

      const channel = pusher.subscribe(`tournament-${tId}`);
      const handleUpdate = () => {
        refreshTournament(tId).catch(() => { });
      };

      channel.bind("tournament-updated", handleUpdate);
      channel.bind("bracket-updated", handleUpdate);
      channel.bind("message-received", () => {
        setChatRevision(r => r + 1);
      });

      // Also subscribe to user's private channel for room code delivery
      let privateChannel: any = null;
      if (currentUser && (currentUser.id || currentUser._id)) {
        const uid = currentUser.id || currentUser._id;
        privateChannel = pusher.subscribe(`private-user-${uid}`);
        privateChannel.bind("roomCodeReceived", (data: any) => {
          if (data.tournamentId === tId) {
            toast.success(`Room Code Received for ${data.title}!`, {
              description: `Room ID: ${data.roomId} | Password: ${data.roomPassword}`,
              duration: 10000,
            });
            refreshTournament(tId).catch(() => { }); // Refresh to show it in UI
          }
        });
      }

      return () => {
        channel.unbind_all();
        pusher.unsubscribe(`tournament-${tId}`);
        if (privateChannel && currentUser) {
          privateChannel.unbind_all();
          pusher.unsubscribe(`private-user-${currentUser.id || currentUser._id}`);
        }
        pusher.disconnect();
      };
    });
  }, [params.id, currentUser]);

  // All hooks must be declared before any early return (Rules of Hooks)
  const [isRegistered, setIsRegistered] = useState(() => {
    if (typeof global !== "undefined") {
      const mockT = (global as any).mockTournamentState;
      if (mockT?.joined) return true;
      const mockU = (global as any).mockUserState;
      const uid = mockU?._id || mockU?.id;
      if (uid && (mockT?.teams || []).some((team: any) =>
        (team.players || []).some((p: any) => String(p._id || p) === String(uid))
      )) {
        return true;
      }
    }
    return false;
  });
  const [commentaryBookings, setCommentaryBookings] = useState<any[]>([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [availableCreators, setAvailableCreators] = useState<any[]>([]);
  const [selectedCreatorId, setSelectedCreatorId] = useState("");
  const [bookingFee, setBookingFee] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [isSendingBooking, setIsSendingBooking] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "processing" | "success" | "error">("idle");
  const [processingStep, setProcessingStep] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [txnId, setTxnId] = useState("");
  const [chatRevision, setChatRevision] = useState(0);
  const [selectedPlayerProfile, setSelectedPlayerProfile] = useState<any>(null);
  const [showWatchHere, setShowWatchHere] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [chatChannel, setChatChannel] = useState<"public" | "private">("public");
  const [chatInput, setChatInput] = useState("");
  const [publicMessages, setPublicMessages] = useState<any[]>([]);
  const [privateMessages, setPrivateMessages] = useState<any[]>([]);
  const [showRecruitModal, setShowRecruitModal] = useState(false);
  const [showSeedingModal, setShowSeedingModal] = useState(false);
  const [seedTarget1, setSeedTarget1] = useState<number>(0);
  const [seedTarget2, setSeedTarget2] = useState<number>(1);

  const [activeTab, setActiveTab] = useState<"overview" | "teams" | "bracket" | "rules">("overview");

  const bracketData = useMemo(() => {
    if (!rawTournament) return [];

    // If the database returns matches, let's group and return them by round
    if (rawTournament.matches && rawTournament.matches.length > 0) {
      const roundsMap: Record<number, any[]> = {};
      rawTournament.matches.forEach((m: any) => {
        if (m && typeof m.round === "number") {
          if (!roundsMap[m.round]) roundsMap[m.round] = [];
          roundsMap[m.round].push(m);
        }
      });
      // Sort matches inside each round by id or date to ensure stability
      Object.keys(roundsMap).forEach((r: any) => {
        const roundNum = Number(r);
        if (!isNaN(roundNum) && roundsMap[roundNum]) {
          roundsMap[roundNum].sort((a: any, b: any) => {
            const idA = a?.id || a?._id || "";
            const idB = b?.id || b?._id || "";
            return String(idA).localeCompare(String(idB));
          });
        }
      });
      return Object.keys(roundsMap)
        .sort((a, b) => Number(a) - Number(b))
        .map(r => ({
          roundNum: Number(r),
          title: Number(r) === 3 ? "Semifinals" : Number(r) === 4 ? "Finals" : `Round ${r}`,
          matches: roundsMap[Number(r)] || []
        }));
    }

    // Otherwise, generate/simulate a deterministic bracket tree from registered teams
    const teams = rawTournament.teams || [];
    const maxTeams = rawTournament.maxTeams || 8;
    const numRounds = Math.ceil(Math.log2(maxTeams)); // e.g. 8 teams -> 3 rounds

    const rounds: any[] = [];

    // Helper to get name & avatar for a team index in the registered list
    const getTeamInfo = (idx: number) => {
      if (idx < teams.length) {
        const teamObj = teams[idx];
        const player = teamObj.players?.[0] || {};
        const teamName = teamObj.team?.name || player.name || `Team ${idx + 1}`;
        const avatar = teamObj.team?.logo || player.avatar || "";
        return { id: String(teamObj._id || teamObj.id || idx), name: teamName, avatar };
      }
      return null;
    };

    // Generate Round 1 matches
    const round1Matches: any[] = [];
    const numRound1Matches = maxTeams / 2;
    for (let i = 0; i < numRound1Matches; i++) {
      const team1 = getTeamInfo(i * 2);
      const team2 = getTeamInfo(i * 2 + 1);

      let score1: number | null = null;
      let score2: number | null = null;
      let winnerId: string | null = null;

      if (team1 && team2) {
        const seed = (team1.name.length + team2.name.length) % 2;
        if (rawTournamentournament.status === "completed" || rawTournamentournament.status === "live") {
          score1 = seed === 0 ? 2 : 1;
          score2 = seed === 0 ? 1 : 2;
          winnerId = score1 > score2 ? team1.id : team2.id;
        }
      } else if (team1 && !team2) {
        if (rawTournamentournament.status === "completed" || rawTournamentournament.status === "live") {
          score1 = 2;
          score2 = 0;
          winnerId = team1.id;
        }
      }

      round1Matches.push({
        id: `r1-m${i}`,
        team1,
        team2,
        scoreTeam1: score1,
        scoreTeam2: score2,
        winnerId,
        round: 1,
      });
    }

    let titleRound1 = "Round 1";
    if (numRounds === 3) titleRound1 = "Quarterfinals";
    else if (numRounds === 2) titleRound1 = "Semifinals";
    else if (numRounds === 1) titleRound1 = "Finals";

    rounds.push({
      roundNum: 1,
      title: titleRound1,
      matches: round1Matches
    });

    // Generate subsequent rounds
    let prevRoundMatches = round1Matches;
    for (let r = 2; r <= numRounds; r++) {
      const currentRoundMatches: any[] = [];
      const numMatches = prevRoundMatches.length / 2;
      for (let i = 0; i < numMatches; i++) {
        const mLeft = prevRoundMatches[i * 2];
        const mRight = prevRoundMatches[i * 2 + 1];

        const getWinnerTeam = (m: any) => {
          if (m && m.winnerId) {
            const t1Id = m.team1?.id || m.team1?._id || "";
            const t2Id = m.team2?.id || m.team2?._id || "";
            return String(t1Id) === String(m.winnerId) ? m.team1 : m.team2;
          }
          return null;
        };

        const team1 = getWinnerTeam(mLeft);
        const team2 = getWinnerTeam(mRight);

        let score1: number | null = null;
        let score2: number | null = null;
        let winnerId: string | null = null;

        if (team1 && team2) {
          const seed = (team1.name.length + team2.name.length + r) % 2;
          if (rawTournamentournament.status === "completed") {
            const isWinner = (tId: string) => {
              if (!tId) return false;
              const teamObj = teams.find((tObj: any) => {
                const teamObjId = tObj?._id || tObj?.id;
                return teamObjId && String(teamObjId) === String(tId);
              });
              return teamObj?.result === "win";
            };

            if (isWinner(team1.id)) {
              score1 = 2; score2 = 1; winnerId = team1.id;
            } else if (isWinner(team2.id)) {
              score1 = 1; score2 = 2; winnerId = team2.id;
            } else {
              score1 = seed === 0 ? 2 : 1;
              score2 = seed === 0 ? 1 : 2;
              winnerId = score1 > score2 ? team1.id : team2.id;
            }
          } else if (rawTournamentournament.status === "live") {
            score1 = seed === 0 ? 2 : 1;
            score2 = seed === 0 ? 1 : 2;
            winnerId = score1 > score2 ? team1.id : team2.id;
          }
        }

        currentRoundMatches.push({
          id: `r${r}-m${i}`,
          team1,
          team2,
          scoreTeam1: score1,
          scoreTeam2: score2,
          winnerId,
          round: r
        });
      }

      let title = `Round ${r}`;
      if (r === numRounds) title = "Finals";
      else if (r === numRounds - 1) title = "Semifinals";
      else if (r === numRounds - 2) title = "Quarterfinals";

      rounds.push({
        roundNum: r,
        title,
        matches: currentRoundMatches
      });
      prevRoundMatches = currentRoundMatches;
    }

    return rounds;
  }, [rawTournament]);


  const isUserRegistered = (teams: any[]) => {
    if (rawTournament?.joined) return true;
    const uid = currentUser?._id || currentUser?.id;
    return !!uid && (teams || []).some((team: any) =>
      (team.players || []).some((p: any) => String(p._id || p) === String(uid))
    );
  };

  useEffect(() => {
    if (rawTournament) {
      setIsRegistered(isUserRegistered(rawTournament.teams || []));
    }
  }, [rawTournament, currentUser]);

  const fetchCommentaryBookings = async (tId: string) => {
    try {
      const res = await api.tournaments.getCommentaryBookings(tId);
      if (res && res.data) {
        setCommentaryBookings(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const tId = Array.isArray(params.id) ? params.id[0] : params.id;
    if (tId) {
      fetchCommentaryBookings(tId).catch(() => { });
    }
  }, [params.id]);

  const hostUserId = rawTournament ? getUserId(rawTournament.host) : null;

  useEffect(() => {
    if (!chatOpen || (!rawTournament?._id && !rawTournament?.id)) return;
    const tid = String(rawTournament._id || rawTournament.id);
    const currentUid = currentUser?._id || currentUser?.id;

    // Fetch public tournament chat
    api.messages.getTournamentMessages(tid).then((msgs) => {
      const formatted = (msgs || []).map((m: any) => ({
        ...m,
        sender: m.sender?.name || "User",
        role: m.sender?.role || "player",
        text: m.content,
        time: new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        isMine: (m.sender?._id || m.senderId) === currentUid,
        isHost: (m.sender?._id || m.senderId) === hostUserId
      }));
      setPublicMessages(formatted);
    }).catch(() => { });

    // Fetch private chat with host
    if (hostUserId) {
      api.messages.getTournamentDm(t?._id || t?.id || "", String(hostUserId)).then((msgs) => {
        const formatted = (msgs || []).map((m: any) => ({
          ...m,
          sender: m.sender?.name || "User",
          role: m.sender?.role || "player",
          text: m.content,
          time: new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
          isMine: (m.sender?._id || m.senderId) === currentUid,
          isHost: (m.sender?._id || m.senderId) === hostUserId
        }));
        setPrivateMessages(formatted);
      }).catch(() => { });
    }
  }, [chatOpen, hostUserId, rawTournament, currentUser]);

  // --- Early return for loading state (after all hooks) ---
  if (!rawTournament) {
    return (
      <AppLayout>
        <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
          <div className="animate-spin" style={{ width: 32, height: 32, border: "3px solid var(--purple)", borderTopColor: "transparent", borderRadius: "50%" }} />
        </div>
      </AppLayout>
    );
  }

  const tournament = {
    ...rawTournament,
    host: rawTournament.host || {
      name: "System Admin",
      avatar: "https://api.dicebear.com/7.x/initials/svg?seed=System+Admin",
      verified: true
    },
    tags: Array.isArray(rawTournament.tags)
      ? rawTournament.tags
      : (typeof rawTournament.tags === "string" ? rawTournament.tags.split(",").map((s: string) => s.trim()).filter(Boolean) : [])
  };

  const fillPct = ((Array.isArray(tournament.teams) ? tournament.teams.length : 0) / tournament.maxTeams) * 100;

  // User profile lookup & Host checks
  const user = currentUser;
  const userId = user?._id || user?.id;
  const hostId = tournament.host?._id || tournament.host?.id;
  const isHost = user && hostId && String(hostId) === String(userId);

  const fetchCreatorsForBooking = async () => {
    try {
      const res = await api.users.getApprovedCreators();
      if (res && res.data) {
        setAvailableCreators(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendBooking = async () => {
    if (!selectedCreatorId) {
      alert("Please select a content creator.");
      return;
    }
    setIsSendingBooking(true);
    try {
      const tId = String(Array.isArray(params.id) ? params.id[0] : (params.id || ""));
      await api.tournaments.bookCommentary(
        tId,
        selectedCreatorId,
        Number(bookingFee) || 0,
        bookingNotes
      );
      alert("Commentary booking invitation sent successfully!");
      setShowBookingModal(false);
      setSelectedCreatorId("");
      setBookingFee("");
      setBookingNotes("");
      fetchCommentaryBookings(tId);
    } catch (e: any) {
      alert(e.message || "Failed to book commentary");
    } finally {
      setIsSendingBooking(false);
    }
  };

  const handleAcceptBooking = async (bookingId: string) => {
    try {
      await api.tournaments.acceptBooking(bookingId);
      alert("Booking invitation accepted.");
      const tId = String(Array.isArray(params.id) ? params.id[0] : (params.id || ""));
      fetchCommentaryBookings(tId);
    } catch (e: any) {
      alert(e.message || "Failed to accept booking");
    }
  };

  const handleRejectBooking = async (bookingId: string) => {
    try {
      await api.tournaments.rejectBooking(bookingId);
      alert("Booking invitation rejected.");
      const tId = String(Array.isArray(params.id) ? params.id[0] : (params.id || ""));
      fetchCommentaryBookings(tId);
    } catch (e: any) {
      alert(e.message || "Failed to reject booking");
    }
  };

  const walletBalance = user?.walletBalance ?? 0;

  const executeRegistration = async () => {
    try {
      const data = await api.tournaments.join(String(tournament._id || tournament.id));
      if (data) {
        setIsRegistered(true);
        const profile = await api.auth.getProfile();
        setCurrentUser(profile);
        localStorage.setItem("user", JSON.stringify(profile));
        const updated = await api.tournaments.getById(String(tournament._id || tournament.id));
        setRawTournament(updated);
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to join tournament");
    }
  };

  const startPaymentProcessing = async () => {
    setPaymentStatus("processing");
    setErrorMessage("");

    const steps = [
      "Verifying wallet balance...",
      "Processing entry fee...",
      "Registering your team...",
    ];

    for (let i = 0; i < steps.length; i++) {
      setProcessingStep(steps[i]);
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    try {
      await api.tournaments.join(String(tournament._id || tournament.id));
      const profile = await api.auth.getProfile();
      setCurrentUser(profile);
      localStorage.setItem("user", JSON.stringify(profile));
      setIsRegistered(true);
      await refreshTournament(String(tournament._id || tournament.id));
      setTxnId(`TXN-${Date.now()}`);
      setPaymentStatus("success");
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Failed to join tournament.");
      setPaymentStatus("error");
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (walletBalance < tournament.entryFee) {
      alert("Insufficient wallet balance. Please add funds to your wallet first.");
      return;
    }

    startPaymentProcessing();
  };

  const handleRegister = () => {
    if (isRegistered) {
      alert("You are already registered for this tournament.");
      return;
    }

    if (!currentUser?.isEmailVerified) {
      alert("Verification Required: You must verify your email in your Profile before joining a tournament.");
      return;
    }

    if (tournament.entryFee > 0) {
      setPaymentStatus("idle");
      setProcessingStep("");
      setErrorMessage("");
      setShowPaymentModal(true);
      return;
    }

    executeRegistration();
  };

  const handleWithdraw = async () => {
    if (!confirm("Are you sure you want to withdraw your registration? Entry fees will be refunded to your wallet.")) {
      return;
    }

    try {
      await api.tournaments.leave(String(tournament._id || tournament.id));
      const profile = await api.auth.getProfile();
      setCurrentUser(profile);
      localStorage.setItem("user", JSON.stringify(profile));
      setIsRegistered(false);
      await refreshTournament(String(tournament._id || tournament.id));
      alert("Successfully withdrew your registration.");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to leave tournament");
    }
  };

  const isHostOrAdmin = Boolean(
    currentUser &&
    (currentUser?.role === 'admin' || currentUser?.role === 'owner' || currentUser?.role === 'sub_admin' || String(tournament?.host?._id || tournament?.host) === currentUser?._id)
  );

  const handleGodKickTeam = async (teamId: string) => {
      if (!confirm("GOD MODE: Force delete this team from the tournament?")) return;
      try {
        const res = await api.admin.forceRemoveTeam(tournament._id, teamId);
        if(res.data.success) {
           alert("Team obliterated.");
           refreshTournament(tournament._id);
        }
      } catch (err) { alert(err.message); }
    };
    
    const handleGodRemovePlayer = async (teamId: string, pId: string) => {
      if (!confirm("GOD MODE: Rip this player out of their team?")) return;
      try {
        const res = await api.admin.forceRemovePlayer(tournament._id, teamId, pId);
        if(res.data.success) {
           alert("Player ripped successfully.");
           refreshTournament(tournament._id);
        }
      } catch(err) { alert(err.message); }
    };
    const handleKickTeam = async (teamId: string) => {
    if (!confirm("Are you sure you want to KICK this entire team from the tournament? This reverses their entry fee automatically.")) return;
    try {
      await api.tournaments.kickTeam(String(tournament._id || tournament.id), teamId);
      await refreshTournament(String(tournament._id || tournament.id));
      alert("Team kicked successfully.");
    } catch (e: any) {
      alert(e.message || "Failed to kick team");
    }
  };

  const handleBanPlayer = async (userId: string) => {
    if (!confirm("Are you sure you want to permanently BAN this player from this specific tournament?")) return;
    try {
      await api.tournaments.banPlayer(String(tournament._id || tournament.id), userId);
      await refreshTournament(String(tournament._id || tournament.id));
      alert("Player banned successfully.");
    } catch (e: any) {
      alert(e.message || "Failed to ban player");
    }
  };

  const handleSwapTeams = async () => {
    if (seedTarget1 === seedTarget2) return alert("Please select two different teams to swap.");
    try {
      await api.tournaments.swapTeams(String(tournament._id || tournament.id), seedTarget1, seedTarget2);
      await refreshTournament(String(tournament._id || tournament.id));
      setShowSeedingModal(false);
      toast("Bracket seeding updated successfully!");
    } catch (e: any) {
      alert(e.message || "Failed to swap seeding");
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const content = chatInput.trim();
    setChatInput("");
    try {
      if (chatChannel === "public") {
        const tid = String(tournament._id || tournament.id);
        setPublicMessages((prev: any[]) => [...prev, {
          sender: currentUser?.name || "User",
          role: currentUser?.role || "player",
          text: content,
          time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
          isMine: true
        }]);
        await api.messages.send({
          tournamentId: tid,
          channel: "tournament",
          content: content,
        });
        setChatRevision(r => r + 1);
      } else {
        if (!hostUserId) return;
        setPrivateMessages((prev: any[]) => [...prev, {
          sender: currentUser?.name || "User",
          role: currentUser?.role || "player",
          text: content,
          time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
          isMine: true
        }]);
        await api.messages.send({
          recipientId: String(hostUserId),
          channel: "tournament_dm",
          content: `[${tournament.title}] ${content}`,
        });
        setChatRevision(r => r + 1);
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Message blocked. Your account has been temporarily muted for 24 hours.");
    }
  };

  const isLive = tournamentournament.status === "live";
  const isUpcoming = tournamentournament.status === "upcoming";
  const isOpen = tournamentournament.status === "open";
  const isPending = tournamentournament.status === "pending";

  return (
    <AppLayout>
      <div style={{ maxWidth: 1000, position: "relative" }}>
        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
          <Link href="/tournaments" style={{ color: "var(--outline)", textDecoration: "none" }}>Tournaments</Link>
          <ChevronRight size={12} />
          <span style={{ color: "var(--on-surface-variant)" }}>{tournament.title}</span>
        </div>

        {/* Verification Warning Alert Box */}
        {isPending && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="glass" style={{
            padding: "20px 24px", marginBottom: 20, border: "1px solid rgba(245, 158, 11, 0.3)",
            background: "rgba(245, 158, 11, 0.04)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "0.95rem", color: "#fbbf24", fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                  <ShieldAlert size={16} color="#fbbf24" /> Tournament Under Review
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--on-surface-variant)" }}>
                  Admin will verify and confirm this tournament after night 12:00. Time remaining: <strong>{(() => {
                    const duration = 24 * 60 * 60 * 1000;
                    const elapsed = now - (tournament.createdAt || Date.now());
                    const remaining = duration - elapsed;
                    if (remaining <= 0) return "Activating...";
                    const hrs = Math.floor(remaining / 3600000);
                    const mins = Math.floor((remaining % 3600000) / 60000);
                    const secs = Math.floor((remaining % 60000) / 1000);
                    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
                  })()}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (confirm("Cancel this tournament hosting request?")) {
                    try {
                      await api.tournaments.update(String(tournament._id || tournament.id), { status: "cancelled" });
                      window.location.href = "/tournaments";
                    } catch (e) {
                      alert(e instanceof Error ? e.message : "Failed to cancel tournament");
                    }
                  }
                }}
                className="btn-ghost btn-sm"
                style={{ borderColor: "#ef4444", color: "#ef4444", fontSize: "0.75rem", padding: "6px 12px" }}
              >
                Cancel Request
              </button>
            </div>
          </motion.div>
        )}

        <style>{`
          .tourney-grid { display: grid; grid-template-columns: 1fr 320px; gap: 24px; }
          .tourney-details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
          .tourney-players-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
          @media (max-width: 768px) {
            .tourney-grid { grid-template-columns: 1fr !important; }
            .tourney-details-grid { grid-template-columns: 1fr !important; }
            .tourney-players-grid { grid-template-columns: 1fr !important; }
          }
        `}</style>
        <div className="tourney-grid">
          {/* Main Content */}
          <div style={{ minWidth: 0 }}>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <div className="glass gradient-border" style={{ padding: 32, marginBottom: 20, position: "relative", overflow: "hidden" }}>
                <div className="bg-radial-purple" style={{ position: "absolute", inset: 0 }} />
                <div style={{ position: "relative", zIndex: 1 }}>
                  <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                    <span className={isLive ? "badge-cyan" : isOpen ? "badge-success" : isPending ? "badge-purple" : "badge-purple"} style={{
                      borderColor: isPending ? "#f59e0b" : undefined,
                      color: isPending ? "#fbbf24" : undefined,
                      background: isPending ? "rgba(245, 158, 11, 0.08)" : undefined
                    }}>
                      {isPending ? "PENDING REVIEW" : (tournamentournament.status?.toUpperCase() || "OPEN")}
                    </span>
                    <span className="badge-purple">{tournament.mode}</span>
                    <span className="badge-purple">{tournament.region}</span>
                  </div>
                  <h1 className="headline-lg" style={{ margin: "0 0 20px", fontSize: "1.6rem" }}>{tournament.title}</h1>
                  <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
                    {[
                      { label: "PRIZE POOL", value: formatINR(tournament.prizePool), color: "var(--cyan-glow)" },
                      { label: "ENTRY FEE", value: tournament.entryFee === 0 ? "FREE" : formatINR(tournament.entryFee), color: tournament.entryFee === 0 ? "#4ade80" : "var(--purple-glow)" },
                      { label: "MAX TEAMS", value: tournament.maxTeams, color: "var(--on-surface-variant)" },
                    ].map(s => (
                      <div key={s.label}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginBottom: 4 }}>{s.label.toUpperCase()}</div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "1.4rem", fontWeight: 700, color: s.color }}>{s.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Tabs Navigation Bar */}
            <div style={{ display: "flex", gap: 10, borderBottom: "1px solid rgba(255,255,255,0.08)", marginBottom: 20, overflowX: "auto", scrollbarWidth: "none" }}>
              {["overview", "teams", "bracket", "rules"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab as any)}
                  style={{
                    padding: "10px 16px",
                    background: "none",
                    border: "none",
                    color: activeTab === tab ? "var(--cyan-glow)" : "var(--outline)",
                    borderBottom: activeTab === tab ? "2.5px solid var(--cyan)" : "2.5px solid transparent",
                    fontFamily: "var(--font-data)",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.2s",
                    whiteSpace: "nowrap",
                    letterSpacing: "0.08em"
                  }}
                >
                  {tab.toUpperCase()}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {activeTab === "overview" && (
                <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                  {/* Live Streaming Section */}
                  {isLive && (
                    <div className="glass gradient-border" style={{ padding: 24, marginBottom: 20, borderColor: "rgba(0,238,252,0.3)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span className="dot-live" style={{ width: 8, height: 8 }} />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--cyan-glow)", letterSpacing: "0.08em" }}>LIVE STREAM PLAYBACK</span>
                        </div>
                        <button
                          onClick={() => setShowWatchHere(!showWatchHere)}
                          className="btn-primary btn-sm"
                          style={{ background: showWatchHere ? "var(--purple)" : "var(--cyan)", color: showWatchHere ? "#fff" : "#000", fontSize: "0.75rem", padding: "6px 12px" }}
                        >
                          <Tv size={12} style={{ marginRight: 4 }} /> {showWatchHere ? "Hide Stream" : "Watch Here"}
                        </button>
                      </div>

                      {showWatchHere ? (
                        <div style={{ position: "relative", paddingBottom: "56.25%", height: 0, borderRadius: 8, overflow: "hidden", background: "#000", border: "1px solid rgba(255,255,255,0.1)" }}>
                          <iframe
                            src="https://www.youtube.com/embed/yF-4HwepRgo"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen={true}
                            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
                          />
                        </div>
                      ) : (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                          <p style={{ fontSize: "0.85rem", color: "var(--on-surface-variant)", margin: 0 }}>
                            Watch the match action live on the official YouTube Esports channel!
                          </p>
                          <a
                            href="https://youtube.com/c/CODMobileEsports"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost btn-sm"
                            style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.75rem" }}
                          >
                            YouTube Live <ExternalLink size={12} />
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Commentary & Casting Section */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                      <div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em" }}>OFFICIAL COMMENTARY & CASTING</div>
                        <p style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)", margin: "4px 0 0 0" }}>Book official content creators to cast matches live.</p>
                      </div>
                      {(isHost || user?.role === 'admin' || user?.role === 'sub_admin') && (
                        <button
                          onClick={() => {
                            fetchCreatorsForBooking();
                            setShowBookingModal(true);
                          }}
                          className="btn-primary btn-sm"
                          style={{ fontSize: "0.75rem", padding: "6px 12px" }}
                        >
                          <Tv size={12} style={{ marginRight: 4 }} /> Book Creator
                        </button>
                      )}
                    </div>

                    {commentaryBookings.length === 0 ? (
                      <div style={{ padding: "16px 20px", background: "rgba(255,255,255,0.01)", border: "1px solid rgba(255,255,255,0.03)", borderRadius: 8, color: "var(--outline)", fontSize: "0.8rem", textAlign: "center" }}>
                        No commentators booked yet.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {commentaryBookings.map((b: any) => {
                          const isMyBooking = user && b.creator && String(b.creator._id || b.creator.id) === String(userId);
                          return (
                            <div key={b._id || b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                                <img
                                  onClick={() => setSelectedPlayerProfile({ ...b.creator, rank: 'Official Caster', clan: b.creator?.creatorPlatformInfo?.platformName || 'Content Creator' })}
                                  src={b.creator?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(b.creator?.name || 'Creator')}&background=00eefc&color=000`}
                                  alt={b.creator?.name}
                                  style={{ width: 36, height: 36, borderRadius: "50%", border: "1.5px solid var(--cyan)", cursor: "pointer" }}
                                />
                                <div>
                                  <div
                                    onClick={() => setSelectedPlayerProfile({ ...b.creator, rank: 'Official Caster', clan: b.creator?.creatorPlatformInfo?.platformName || 'Content Creator' })}
                                    style={{ fontSize: "0.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", color: "var(--cyan-glow)" }}
                                  >
                                    {b.creator?.name}
                                    <span style={{ fontSize: "0.7rem", color: "var(--outline)", fontWeight: 400 }}>@{b.creator?.username}</span>
                                  </div>
                                  <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)", marginTop: 2 }}>
                                    Platform: <span style={{ color: "var(--cyan)" }}>{b.creator?.creatorPlatformInfo?.platformName || 'YouTube'}</span> · Subs: {b.creator?.creatorPlatformInfo?.subscribers?.toLocaleString() || '0'}
                                  </div>
                                  {b.notes && (
                                    <div style={{ fontSize: "0.7rem", color: "var(--outline)", marginTop: 4, fontStyle: "italic" }}>
                                      "{b.notes}"
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                                <span className={`badge-${b.status === 'accepted' ? 'green' : b.status === 'rejected' ? 'red' : 'amber'}`}>
                                  {b.status.toUpperCase()}
                                </span>
                                <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--cyan-glow)" }}>
                                  {b.bookingFee > 0 ? formatINR(b.bookingFee) : 'FREE'}
                                </span>
                                {isMyBooking && b.status === 'pending' && (
                                  <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                                    <button
                                      onClick={() => handleAcceptBooking(b._id || b.id)}
                                      className="btn-primary btn-sm"
                                      style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                                    >
                                      Accept
                                    </button>
                                    <button
                                      onClick={() => handleRejectBooking(b._id || b.id)}
                                      className="btn-ghost btn-sm"
                                      style={{ padding: "4px 8px", fontSize: "0.7rem", color: "#ef4444", borderColor: "#ef4444" }}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Details summary */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 14 }}>TOURNAMENT DETAILS</div>
                    <div className="tourney-details-grid">
                      {[
                        { icon: MapPin, label: "Map(s)", value: tournament.map },
                        { icon: MapPin, label: "Mode", value: tournament.mode?.toUpperCase() || "TDM" },
                        { icon: Clock, label: "Starts", value: new Date(tournament.startsAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) },
                        { icon: Users, label: "Registered", value: `${(tournament.teams?.length || tournament.registeredTeamsCount || 0)} / ${tournament.maxTeams} teams` },
                      ].map(d => (
                        <div key={d.label} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                          <d.icon size={14} color="var(--outline)" style={{ marginTop: 2 }} />
                          <div>
                            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>{d.label.toUpperCase()}</div>
                            <div style={{ fontSize: "0.875rem", color: "var(--on-surface)" }}>{d.value}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  
                    {/* Delete Tournament Action */}
                    {isHostOrAdmin && tournament.status === "open" && (
                      <div className="glass" style={{ padding: 24, marginBottom: 20, border: "1px solid rgba(239, 68, 68, 0.2)", display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "#ef4444", letterSpacing: "0.08em" }}>DANGER ZONE</div>
                        <p style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", lineHeight: 1.5, margin: 0 }}>
                          Canceling a tournament is a permanent action and tracks on your public profile. Hosts cannot cancel within 24 hours of the start time.
                        </p>
                        <button
                          onClick={async () => {
                            const reason = window.prompt("Reason for canceling this tournament? (This shows on your profile record)");
                            if (!reason) return;
                            try {
                              await api.tournaments.cancel(tournament._id || tournament.id, reason);
                              alert("Tournament successfully deleted.");
                              window.location.href = "/tournaments";
                            } catch (err: any) {
                              alert("Failed to cancel: " + err.message);
                            }
                          }}
                          className="btn-ghost"
                          style={{ borderColor: "rgba(239, 68, 68, 0.4)", color: "#ef4444", padding: "10px", width: "100%" }}
                        >
                          Cancel / Delete Tournament
                        </button>
                      </div>
                    )}

                    {/* Dedicated Host Profile Card */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 16 }}>TOURNAMENT HOST</div>
                    <div
                      className="glass-hover"
                      onClick={() => setSelectedPlayerProfile({ ...tournament.host, kd: tournament.host.kd || 'N/A', wins: tournament.host.wins || 0, rank: tournament.host.rank || 'Organizer', clan: tournament.host.clan || 'Official Team' })}
                      style={{ display: "flex", alignItems: "center", gap: 16, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 12, padding: "16px 20px", cursor: "pointer", transition: "all 0.2s" }}
                    >
                      <img src={tournament.host.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(tournament.host.name || 'Host')}&background=bc13fe&color=fff`} alt={tournament.host.name} style={{ width: 44, height: 44, borderRadius: "50%", border: "2px solid var(--purple)" }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "1.05rem", fontWeight: 700, color: "var(--on-surface)" }}>
                          {tournament.host.name} {tournament.host.verified && <span style={{ color: "var(--cyan)", fontSize: "0.80rem" }}>✓</span>}
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 2 }}>
                          Official Arena-X Host
                        </div>
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--purple-glow)", fontFamily: "var(--font-data)", fontWeight: 600 }}>
                        VIEW PROFILE &rarr;
                      </div>
                    </div>
                  </div>

                  {/* Room code note */}
                  <div className="glass" style={{ padding: 20, borderColor: "rgba(0,238,252,0.2)" }}>
                    <div style={{ display: "flex", gap: 10 }}>
                      <MessageSquare size={16} color="var(--cyan)" />
                      <div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--cyan-glow)", marginBottom: 4 }}>ROOM CODE DELIVERY</div>
                        <p style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", margin: 0, lineHeight: 1.6 }}>
                          Room ID and Password will be sent via DM exactly 30 minutes before match start. Check your messages.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === "teams" && (
                <motion.div key="teams" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                  {/* Registered Players List */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 16 }}>REGISTERED PLAYERS (CLICK PLAYER FOR DETAILS)</div>
                    {(rawTournament?.teams || []).flatMap((team: any) => team.players || []).length === 0 ? (
                      <div style={{ padding: "20px", background: "rgba(255,255,255,0.01)", border: "1px solid rgba(255,255,255,0.03)", borderRadius: 8, color: "var(--outline)", fontSize: "0.8rem", textAlign: "center" }}>
                        No players registered yet. Be the first to join!
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        {(rawTournament?.teams || []).map((team: any, tIndex: number) => (
                          <div
                            key={team._id || tIndex}
                            className="glass"
                            style={{
                              padding: "16px",
                              borderRadius: 12,
                              border: "1px solid rgba(255,255,255,0.06)",
                              display: "flex",
                              flexDirection: "column",
                              gap: 12
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: 10 }}>
                              <div style={{ fontSize: "0.9rem", color: "var(--cyan-glow)", fontWeight: "bold", fontFamily: "var(--font-data)", letterSpacing: "0.05em" }}>
                                {team.team ? team.team.name : `Squad #${tIndex + 1}`}
                              </div>
                              {isHostOrAdmin && (
                                <button
                                  onClick={() => handleKickTeam(String(team.team?._id || team._id))}
                                  style={{
                                    padding: "4px 10px",
                                    fontSize: "0.7rem",
                                    background: "rgba(239, 68, 68, 0.1)",
                                    border: "1px solid #ef4444",
                                    color: "#ef4444",
                                    borderRadius: 6,
                                    cursor: "pointer"
                                  }}
                                >
                                  KICK TEAM
                                </button>
                              )}
                            </div>

                            <div className="tourney-players-grid">
                              {(team.players || []).map((player: any) => (
                                <div
                                  key={player._id || player.id}
                                  onClick={() => setSelectedPlayerProfile(player)}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 10,
                                    padding: "10px 12px",
                                    borderRadius: 8,
                                    background: "rgba(255,255,255,0.03)",
                                    border: "1px solid rgba(255,255,255,0.05)",
                                    cursor: "pointer",
                                    transition: "all 0.2s",
                                    position: "relative"
                                  }}
                                  className="glass-hover"
                                >
                                  <img src={player.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(player.name || 'User')}&background=bc13fe&color=fff`} alt={player.name} style={{ width: 32, height: 32, borderRadius: "50%", border: "1px solid var(--purple)" }} />
                                  <div style={{ flexGrow: 1 }}>
                                    <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--on-surface)", display: "flex", alignItems: "center", gap: 4 }}>
                                      {player.name}
                                      {player.verified && <span style={{ color: "var(--cyan)", fontSize: "0.75rem" }}>✓</span>}
                                    </div>
                                    <div style={{ fontSize: "0.65rem", color: "var(--outline)", marginTop: 2 }}>KD: {player.kd} · {player.rank}</div>
                                  </div>

                                  {isHostOrAdmin && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleBanPlayer(String(player._id || player.id));
                                      }}
                                      style={{
                                        position: "absolute",
                                        top: -5,
                                        right: -5,
                                        padding: "2px 6px",
                                        fontSize: "0.55rem",
                                        background: "rgba(239, 68, 68, 0.15)",
                                        border: "1px solid #ef4444",
                                        color: "#ef4444",
                                        borderRadius: "50%",
                                        cursor: "pointer",
                                        fontWeight: "bold",
                                        zIndex: 10
                                      }}
                                      title="Ban Player from Tournament"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "bracket" && (
                <motion.div key="bracket" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                  {/* Bracket View */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                      <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em" }}>TOURNAMENT MATCH BRACKET</div>
                      {isHostOrAdmin && (rawTournament?.teams || []).length > 1 && (
                        <button onClick={() => setShowSeedingModal(true)} className="btn-ghost" style={{ padding: "6px 12px", fontSize: "0.75rem" }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 16V4M7 4L3 8M7 4L11 8M17 8V20M17 20L21 16M17 20L13 16" /></svg>
                          Change Seeding
                        </button>
                      )}
                    </div>

                    {(rawTournament?.teams || []).length === 0 ? (
                      <div style={{ padding: "30px", background: "rgba(255,255,255,0.01)", border: "1px dashed rgba(255,255,255,0.06)", borderRadius: 8, color: "var(--outline)", fontSize: "0.8rem", textAlign: "center" }}>
                        No teams registered. Bracket pairings will be generated once teams join.
                      </div>
                    ) : (
                      <div
                        className="bracket-scroll-container"
                        style={{
                          display: "flex",
                          gap: 32,
                          overflowX: "auto",
                          padding: "16px 8px",
                          WebkitOverflowScrolling: "touch",
                          scrollbarWidth: "thin",
                          scrollbarColor: "var(--purple) transparent",
                          width: "100%"
                        }}
                      >
                        {bracketData.map((round: any) => (
                          <div
                            key={round.roundNum}
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              minWidth: 240,
                              flexShrink: 0,
                              gap: 20
                            }}
                          >
                            {/* Round Title */}
                            <div style={{
                              textAlign: "center",
                              fontFamily: "var(--font-data)",
                              fontSize: "0.75rem",
                              color: "var(--cyan-glow)",
                              letterSpacing: "0.1em",
                              borderBottom: "1px solid rgba(0,238,252,0.2)",
                              paddingBottom: 8,
                              marginBottom: 10
                            }}>
                              {round.title.toUpperCase()}
                            </div>

                            {/* Round Matches List */}
                            <div style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: 24,
                              flexGrow: 1,
                              justifyContent: "space-around"
                            }}>
                              {round.matches.map((match: any) => {
                                const isTBD = !match.team1 && !match.team2;
                                const isTeam1Winner = match.winnerId && match.team1 && match.team1.id === match.winnerId;
                                const isTeam2Winner = match.winnerId && match.team2 && match.team2.id === match.winnerId;
                                const isTeam1Loser = match.winnerId && match.team1 && match.team1.id !== match.winnerId;
                                const isTeam2Loser = match.winnerId && match.team2 && match.team2.id !== match.winnerId;

                                return (
                                  <div
                                    key={match.id}
                                    className="glass"
                                    style={{
                                      padding: 14,
                                      borderRadius: 10,
                                      border: isTBD
                                        ? "1px dashed rgba(255,255,255,0.06)"
                                        : (match.winnerId ? "1px solid rgba(188,19,254,0.15)" : "1px solid rgba(255,255,255,0.08)"),
                                      background: isTBD ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.02)",
                                      display: "flex",
                                      flexDirection: "column",
                                      gap: 10,
                                      boxShadow: match.winnerId ? "0 0 16px rgba(188,19,254,0.05)" : "none",
                                      transition: "transform 0.2s, border-color 0.2s",
                                    }}
                                  >
                                    {/* Team 1 Row */}
                                    <div style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      opacity: isTeam1Loser ? 0.4 : 1
                                    }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <img
                                          src={match.team1?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(match.team1?.name || '?')}&background=00eefc&color=000`}
                                          alt=""
                                          style={{
                                            width: 22,
                                            height: 22,
                                            borderRadius: "50%",
                                            border: isTeam1Winner ? "1.5px solid var(--cyan)" : "1px solid rgba(255,255,255,0.15)"
                                          }}
                                        />
                                        <span style={{
                                          fontSize: "0.8rem",
                                          fontWeight: isTeam1Winner ? 700 : 500,
                                          color: isTeam1Winner ? "var(--cyan-glow)" : "var(--on-surface)"
                                        }}>
                                          {match.team1 ? match.team1.name : "TBD"}
                                        </span>
                                      </div>
                                      {match.scoreTeam1 !== null && (
                                        <span style={{
                                          fontFamily: "var(--font-data)",
                                          fontSize: "0.85rem",
                                          fontWeight: 700,
                                          color: isTeam1Winner ? "var(--cyan-glow)" : "var(--outline)"
                                        }}>
                                          {match.scoreTeam1}
                                        </span>
                                      )}
                                    </div>

                                    {/* Match Divider Line */}
                                    <div style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }} />

                                    {/* Team 2 Row */}
                                    <div style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      opacity: isTeam2Loser ? 0.4 : 1
                                    }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <img
                                          src={match.team2?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(match.team2?.name || '?')}&background=bc13fe&color=fff`}
                                          alt=""
                                          style={{
                                            width: 22,
                                            height: 22,
                                            borderRadius: "50%",
                                            border: isTeam2Winner ? "1.5px solid var(--purple)" : "1px solid rgba(255,255,255,0.15)"
                                          }}
                                        />
                                        <span style={{
                                          fontSize: "0.8rem",
                                          fontWeight: isTeam2Winner ? 700 : 500,
                                          color: isTeam2Winner ? "var(--purple-glow)" : "var(--on-surface)"
                                        }}>
                                          {match.team2 ? match.team2.name : "TBD"}
                                        </span>
                                      </div>
                                      {match.scoreTeam2 !== null && (
                                        <span style={{
                                          fontFamily: "var(--font-data)",
                                          fontSize: "0.85rem",
                                          fontWeight: 700,
                                          color: isTeam2Winner ? "var(--purple-glow)" : "var(--outline)"
                                        }}>
                                          {match.scoreTeam2}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "rules" && (
                <motion.div key="rules" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                  {/* Rules Card */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 12 }}>RULES & REGULATIONS</div>
                    <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", lineHeight: 1.7, margin: 0, whiteSpace: "pre-wrap" }}>
                      {tournament.rules || "No specific rules provided for this tournament."}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sidebar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Registration Card */}
            <div className="glass" style={{ padding: 24 }}>
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>REGISTRATION</span>
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--on-surface-variant)" }}>
                    {(tournament.teams?.length || tournament.registeredTeamsCount || 0)}/{tournament.maxTeams}
                  </span>
                </div>
                <div className="progress-cyber">
                  <div className="progress-cyber-fill" style={{ width: `${fillPct}%` }} />
                </div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginTop: 4 }}>
                  {tournament.maxTeams - (tournament.teams?.length || tournament.registeredTeamsCount || 0)} slots remaining
                </div>
              </div>

              {currentUser && (!currentUser.isEmailVerified) && (
                <div style={{
                  background: "rgba(239, 68, 68, 0.08)",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontSize: "0.75rem",
                  color: "#ef4444",
                  marginBottom: 12,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                }}>
                  <ShieldAlert size={14} style={{ marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <strong>Verification Required:</strong> You must verify your email in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> before you can join tournaments.
                  </div>
                </div>
              )}

              {isHost ? (
                <div style={{ marginBottom: 12 }}>
                  <div style={{
                    background: "rgba(239, 68, 68, 0.05)", border: "1px solid rgba(239, 68, 68, 0.15)",
                    borderRadius: 8, padding: "12px", textAlign: "center", marginBottom: 10
                  }}>
                    <span style={{ fontSize: "0.75rem", color: "#f87171", fontFamily: "var(--font-data)", fontWeight: 600 }}>
                      ⚠️ YOU HOSTED THIS TOURNAMENT. YOU CANNOT REGISTER/JOIN.
                    </span>
                  </div>
                  {tournament.calledItADay ? (
                    <div style={{
                      background: "rgba(74, 222, 128, 0.06)", border: "1px solid rgba(74, 222, 128, 0.15)",
                      borderRadius: 8, padding: "10px 12px", textAlign: "center", marginBottom: 10
                    }}>
                      <span style={{ fontSize: "0.75rem", color: "#4ade80", fontFamily: "var(--font-data)" }}>
                        ⬤ CALLED IT A DAY (Tournament paused until tomorrow)
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        if (confirm("Pause tournament for today? Players can schedule scrims after hours.")) {
                          alert("Tournament paused for today.");
                        }
                      }}
                      className="btn-ghost"
                      style={{ width: "100%", justifyContent: "center", borderColor: "#fbbf24", color: "#fbbf24", marginBottom: 10 }}
                    >
                      Call it a Day (Pause)
                    </button>
                  )}
                </div>
              ) : isRegistered ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
                  <button
                    disabled
                    className="btn-ghost"
                    style={{
                      width: "100%",
                      justifyContent: "center",
                      cursor: "default",
                      borderColor: "var(--cyan)",
                      color: "var(--cyan-glow)",
                      background: "rgba(0,238,252,0.05)",
                      marginBottom: 0
                    }}
                  >
                    ✓ Registered & Joined
                  </button>
                  <button
                    onClick={handleWithdraw}
                    className="btn-ghost"
                    style={{
                      width: "100%",
                      justifyContent: "center",
                      borderColor: "#ef4444",
                      color: "#ef4444",
                      background: "rgba(239, 68, 68, 0.05)"
                    }}
                  >
                    Withdraw Registration
                  </button>
                </div>
              ) : isOpen ? (
                tournament.entryFee > 0 ? (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      alert("Paid tournaments are temporarily paused pending regulatory compliance approval.");
                    }}
                    className="btn-primary"
                    style={{ width: "100%", justifyContent: "center", marginBottom: 10, opacity: 0.5, cursor: "not-allowed", filter: "grayscale(100%)" }}
                  >
                    <Zap size={16} /> Paid Tournaments (Paused)
                  </button>
                ) : (
                  <button onClick={handleRegister} className="btn-primary" style={{ width: "100%", justifyContent: "center", marginBottom: 10 }}>
                    <Zap size={16} />
                    Register Free
                  </button>
                )

              ) : (
                <button
                  disabled
                  className="btn-ghost"
                  style={{
                    width: "100%",
                    justifyContent: "center",
                    marginBottom: 10,
                    cursor: "not-allowed",
                    opacity: 0.6,
                    border: "1px solid rgba(255,255,255,0.06)",
                    background: "rgba(255,255,255,0.02)"
                  }}
                >
                  Registration Closed
                </button>
              )}

              <button onClick={() => setChatOpen(true)} className="btn-ghost" style={{ width: "100%", justifyContent: "center" }}>
                <MessageSquare size={14} /> Tournament Chat
              </button>
            </div>

            {/* Time Card */}
            <div className="glass" style={{ padding: 20 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 8 }}>
                {isLive ? "MATCH IN PROGRESS" : "LOBBY OPENS IN"}
              </div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "2.0rem", fontWeight: 700, color: isLive ? "var(--cyan-glow)" : "var(--purple-glow)" }}>
                {isLive ? "⬤ LIVE" : <LobbyCountdown startsAt={tournament.startsAt} />}
              </div>
            </div>

            {/* Tags Card */}
            <div className="glass" style={{ padding: 20 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 10 }}>TAGS</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {tournament.tags.map((tag: string) => (
                  <span key={tag} className="badge-purple">#{tag}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <RecruitCreatorModal
        isOpen={showRecruitModal}
        onClose={() => setShowRecruitModal(false)}
        tournamentId={String(tournament._id || tournament.id)}
      />

      {/* --- Registered Player Profile Overlay --- */}
      {selectedPlayerProfile && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.7)",
          backdropFilter: "blur(6px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
        }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass gradient-border"
            style={{
              width: "90%",
              maxWidth: 400,
              padding: 24,
              position: "relative",
              textAlign: "center"
            }}
          >
            <button
              onClick={() => setSelectedPlayerProfile(null)}
              style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", color: "var(--outline)", cursor: "pointer" }}
            >
              <X size={18} />
            </button>

            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <img
                src={selectedPlayerProfile.avatar}
                alt={selectedPlayerProfile.name}
                style={{ width: 80, height: 80, borderRadius: "50%", border: "2px solid var(--purple-glow)", marginBottom: 12, boxShadow: "0 0 16px rgba(188,19,254,0.4)" }}
              />
              <h3 className="headline-md" style={{ margin: "0 0 4px", fontSize: "1.2rem" }}>
                {selectedPlayerProfile.name}
                {selectedPlayerProfile.verified && <span style={{ color: "var(--cyan)", marginLeft: 6 }}>✓</span>}
              </h3>
              <span className="badge-purple">{selectedPlayerProfile.rank}</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
              <div style={{ background: "rgba(255,255,255,0.03)", padding: 10, borderRadius: 6, textAlign: "center" }}>
                <div style={{ fontSize: "0.6rem", color: "var(--outline)" }}>K/D RATIO</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--cyan-glow)" }}>{selectedPlayerProfile.kd}</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", padding: 10, borderRadius: 6, textAlign: "center" }}>
                <div style={{ fontSize: "0.6rem", color: "var(--outline)" }}>WINS</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--purple-glow)" }}>{selectedPlayerProfile.wins}</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.85rem", color: "var(--on-surface-variant)", marginBottom: 20, textAlign: "left" }}>
              <div><strong>Clan:</strong> <span style={{ color: "var(--cyan)" }}>{selectedPlayerProfile.clan || "None"}</span></div>
              <div><strong>Region:</strong> {selectedPlayerProfile.region === "IN" ? "India (IN)" : selectedPlayerProfile.region}</div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <Link href={`/profile`} className="btn-primary btn-sm" style={{ flex: 1, justifyContent: "center" }}>
                View Profile
              </Link>
              <button onClick={() => setSelectedPlayerProfile(null)} className="btn-ghost btn-sm">
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* --- Tournament Chat Side Drawer Overlay --- */}
      <AnimatePresence>
        {chatOpen && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(2px)",
            zIndex: 9998,
            display: "flex",
            justifyContent: "flex-end"
          }}>
            {/* Background click listener to close */}
            <div style={{ position: "absolute", inset: 0 }} onClick={() => setChatOpen(false)} />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              style={{
                width: 360,
                height: "100%",
                background: "var(--surface)",
                borderLeft: "1px solid rgba(188,19,254,0.15)",
                boxShadow: "-10px 0 30px rgba(0,0,0,0.5)",
                display: "flex",
                flexDirection: "column",
                position: "relative",
                zIndex: 9999
              }}
            >
              {/* Drawer Header */}
              <div style={{ padding: "20px 24px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <MessageSquare size={18} color="var(--purple-glow)" />
                  <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1.05rem" }}>Tournament Chat</span>
                </div>
                <button
                  onClick={() => setChatOpen(false)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Dual Channel Navigation Tabs */}
              <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.15)" }}>
                <button
                  onClick={() => setChatChannel("public")}
                  style={{
                    flex: 1,
                    padding: "12px 10px",
                    background: "transparent",
                    border: "none",
                    borderBottom: chatChannel === "public" ? "2px solid var(--cyan)" : "2px solid transparent",
                    color: chatChannel === "public" ? "var(--cyan-glow)" : "var(--outline)",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6
                  }}
                >
                  <Globe size={13} /> Public Room
                </button>
                <button
                  onClick={() => setChatChannel("private")}
                  style={{
                    flex: 1,
                    padding: "12px 10px",
                    background: "transparent",
                    border: "none",
                    borderBottom: chatChannel === "private" ? "2px solid var(--purple)" : "2px solid transparent",
                    color: chatChannel === "private" ? "var(--purple-glow)" : "var(--outline)",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6
                  }}
                >
                  <Lock size={13} /> Private (Admin/Host)
                </button>
              </div>

              {/* Chat Message History */}
              <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
                {(chatChannel === "public" ? publicMessages : privateMessages).map((msg, i) => (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: msg.isMine ? "flex-end" : "flex-start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4, flexDirection: msg.isMine ? "row-reverse" : "row" }}>
                      <span
                        onClick={() => setSelectedPlayerProfile({ name: msg.sender, rank: msg.role === 'admin' ? 'System Admin' : msg.role === 'host' ? 'Tournament Host' : 'Player', clan: 'N/A' })}
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          color: msg.role === "admin" ? "var(--cyan-glow)" : msg.role === "host" ? "var(--purple-glow)" : "var(--outline)",
                          cursor: "pointer",
                          textDecoration: "underline transparent",
                          transition: "text-decoration 0.2s"
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                        onMouseOut={(e) => (e.currentTarget.style.textDecoration = 'underline transparent')}
                      >
                        {msg.sender}
                      </span>
                      <span style={{ fontSize: "0.6rem", color: "var(--outline)", opacity: 0.7 }}>{msg.time}</span>
                    </div>
                    <div style={{
                      padding: "8px 12px",
                      borderRadius: msg.isMine ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                      background: msg.isMine ? "rgba(188,19,254,0.15)" : "rgba(255,255,255,0.04)",
                      border: msg.isMine ? "1px solid rgba(188,19,254,0.25)" : "1px solid rgba(255,255,255,0.06)",
                      color: "var(--on-surface)",
                      fontSize: "0.825rem",
                      maxWidth: "85%",
                      wordBreak: "break-word"
                    }}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Message Input Box */}
              <div style={{ padding: 16, borderTop: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.2)" }}>
                {currentUser && (!currentUser.isEmailVerified) ? (
                  <div style={{
                    background: "rgba(239, 68, 68, 0.08)",
                    border: "1px solid rgba(239, 68, 68, 0.15)",
                    borderRadius: 8,
                    padding: "10px 12px",
                    fontSize: "0.75rem",
                    color: "#ef4444",
                    textAlign: "center"
                  }}>
                    You must verify your email in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> before you can send messages.
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      placeholder={`Send to ${chatChannel === "public" ? "public" : "private"} channel...`}
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleSendMessage()}
                      style={{
                        flex: 1,
                        background: "var(--surface-container)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 8,
                        padding: "10px 12px",
                        color: "var(--on-surface)",
                        fontSize: "0.85rem",
                        outline: "none"
                      }}
                    />
                    <button
                      onClick={handleSendMessage}
                      style={{
                        background: "var(--purple)",
                        border: "none",
                        color: "#fff",
                        borderRadius: 8,
                        width: 38,
                        height: 38,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        transition: "all 0.2s"
                      }}
                    >
                      <Send size={15} />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- Payment Modal Overlay --- */}
      <AnimatePresence>
        {showPaymentModal && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}>
            {/* Background click listener */}
            <div
              style={{ position: "absolute", inset: 0 }}
              onClick={() => {
                if (paymentStatus !== "processing") {
                  setShowPaymentModal(false);
                }
              }}
            />

            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.95 }}
              className="glass gradient-border"
              style={{
                width: "95%",
                maxWidth: 480,
                padding: "24px 28px",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                gap: 20,
                maxHeight: "90vh",
                overflowY: "auto",
                borderColor: "rgba(188,19,254,0.3)",
                boxShadow: "0 0 30px rgba(188,19,254,0.15)",
                zIndex: 10000,
              }}
            >
              {/* Close Button */}
              {paymentStatus !== "processing" && (
                <button
                  onClick={() => setShowPaymentModal(false)}
                  style={{
                    position: "absolute",
                    top: 18,
                    right: 18,
                    background: "transparent",
                    border: "none",
                    color: "var(--outline)",
                    cursor: "pointer",
                    transition: "color 0.2s"
                  }}
                  className="glass-hover"
                >
                  <X size={18} />
                </button>
              )}

              {/* IDLE STATE */}
              {paymentStatus === "idle" && (
                <>
                  <div>
                    <h2 className="headline-md" style={{ margin: "0 0 4px", fontSize: "1.2rem", color: "var(--purple-glow)", display: "flex", alignItems: "center", gap: 8 }}>
                      <Zap size={18} color="var(--purple)" /> SECURE CHECKOUT
                    </h2>
                    <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--outline)" }}>
                      Joining: <span style={{ color: "var(--on-surface)" }}>{tournament.title}</span>
                    </p>
                  </div>

                  {/* Pricing Bar */}
                  <div style={{
                    background: "rgba(188,19,254,0.06)",
                    border: "1px solid rgba(188,19,254,0.15)",
                    borderRadius: 10,
                    padding: "16px 20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                  }}>
                    <div>
                      <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", letterSpacing: "0.08em" }}>TOTAL ENTRY FEE</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", marginTop: 2 }}>Single Player/Team Slot</div>
                    </div>
                    <div style={{ fontFamily: "var(--font-headline)", fontSize: "1.6rem", fontWeight: 800, color: "var(--cyan-glow)" }}>
                      {formatINR(tournament.entryFee)}
                    </div>
                  </div>

                  {/* Wallet Payment */}
                  <form onSubmit={handlePaymentSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <div style={{
                        background: "rgba(255,255,255,0.02)",
                        border: "1px solid rgba(255,255,255,0.06)",
                        borderRadius: 8,
                        padding: "14px 18px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center"
                      }}>
                        <div>
                          <span style={{ fontSize: "0.75rem", color: "var(--outline)" }}>Wallet Balance</span>
                          <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--on-surface)", marginTop: 2 }}>
                            {formatINR(walletBalance)}
                          </div>
                        </div>
                        <Wallet size={20} color="var(--outline)" />
                      </div>

                      {walletBalance < tournament.entryFee ? (
                        <div style={{
                          background: "rgba(239, 68, 68, 0.08)",
                          border: "1px solid rgba(239, 68, 68, 0.2)",
                          borderRadius: 8,
                          padding: 12,
                          display: "flex",
                          gap: 10
                        }}>
                          <AlertCircle size={16} color="#ef4444" style={{ flexShrink: 0, marginTop: 1 }} />
                          <div>
                            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#f87171" }}>INSUFFICIENT FUNDS</div>
                            <p style={{ fontSize: "0.7rem", color: "#f87171", margin: "2px 0 6px" }}>
                              You need {formatINR(tournament.entryFee - walletBalance)} more to complete registration.
                            </p>
                            <Link href="/wallet" style={{ fontSize: "0.7rem", color: "var(--cyan)", fontWeight: 600, textDecoration: "underline" }}>
                              Visit Wallet to Add Money
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "0.75rem", color: "var(--on-surface-variant)", padding: "0 4px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Deduction Amount</span>
                            <span style={{ color: "#f87171" }}>-{formatINR(tournament.entryFee)}</span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 6, marginTop: 4, fontWeight: 600 }}>
                            <span>Remaining Balance</span>
                            <span style={{ color: "#4ade80" }}>{formatINR(walletBalance - tournament.entryFee)}</span>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={walletBalance < tournament.entryFee}
                        className="btn-primary"
                        style={{
                          width: "100%",
                          justifyContent: "center",
                          marginTop: 10,
                          opacity: walletBalance < tournament.entryFee ? 0.5 : 1,
                          cursor: walletBalance < tournament.entryFee ? "not-allowed" : "pointer"
                        }}
                      >
                        CONFIRM WALLET PAYMENT
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* PROCESSING STATE */}
              {paymentStatus === "processing" && (
                <div style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "40px 10px",
                  gap: 20,
                  textAlign: "center"
                }}>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
                    style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
                  >
                    <Loader2 size={40} color="var(--purple)" />
                  </motion.div>

                  <div>
                    <h3 style={{ margin: "0 0 6px", fontSize: "1.05rem", color: "var(--on-surface)" }}>
                      Processing Transaction
                    </h3>
                    <div style={{
                      fontFamily: "var(--font-data)",
                      fontSize: "0.8rem",
                      color: "var(--cyan-glow)",
                      minHeight: "24px"
                    }}>
                      {processingStep}
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: "0.7rem", color: "var(--outline)" }}>
                    Please do not close this window or navigate away.
                  </p>
                </div>
              )}

              {/* SUCCESS / RECEIPT STATE */}
              {paymentStatus === "success" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                    <div style={{
                      width: 54,
                      height: 54,
                      borderRadius: "50%",
                      background: "rgba(74, 222, 128, 0.1)",
                      border: "2px solid #4ade80",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 12,
                      boxShadow: "0 0 16px rgba(74,222,128,0.25)"
                    }}>
                      <CheckCircle2 size={28} color="#4ade80" />
                    </div>
                    <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.2rem", color: "#4ade80", margin: 0 }}>
                      TRANSACTION SUCCESSFUL
                    </h2>
                    <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>
                      Registration confirmed for the tournament.
                    </p>
                  </div>

                  {/* High Fidelity Receipt */}
                  <div style={{
                    border: "1px dashed rgba(255,255,255,0.15)",
                    background: "rgba(0,0,0,0.2)",
                    borderRadius: 8,
                    padding: "16px 20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    fontFamily: "var(--font-data)",
                    fontSize: "0.75rem"
                  }}>
                    <div style={{
                      textAlign: "center",
                      borderBottom: "1px solid rgba(255,255,255,0.08)",
                      paddingBottom: 8,
                      fontWeight: 700,
                      color: "var(--outline)",
                      letterSpacing: "0.08em"
                    }}>
                      ARENA-X TRANSACTION RECEIPT
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--outline)" }}>TOURNAMENT:</span>
                      <span style={{ color: "var(--on-surface)", fontWeight: 600, textAlign: "right", maxWidth: "70%" }}>
                        {tournament.title.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--outline)" }}>DATE/TIME:</span>
                      <span style={{ color: "var(--on-surface)" }}>
                        {new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--outline)" }}>METHOD:</span>
                      <span style={{ color: "var(--on-surface)" }}>
                        WALLET
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--outline)" }}>TXN ID:</span>
                      <span style={{ color: "var(--cyan)", fontSize: "0.7rem" }}>
                        {txnId}
                      </span>
                    </div>

                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "1px solid rgba(255,255,255,0.08)",
                      paddingTop: 8,
                      fontWeight: 700,
                      fontSize: "0.85rem"
                    }}>
                      <span style={{ color: "var(--outline)" }}>AMOUNT PAID:</span>
                      <span style={{ color: "var(--purple-glow)" }}>
                        {formatINR(tournament.entryFee)}
                      </span>
                    </div>

                    <div style={{
                      textAlign: "center",
                      color: "#4ade80",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      marginTop: 4,
                      letterSpacing: "0.05em"
                    }}>
                      ★★★ PAYMENT STATUS: SUCCESSFUL ★★★
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      executeRegistration();
                      setShowPaymentModal(false);
                      alert("Successfully registered for this tournament!");
                    }}
                    className="btn-primary"
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    COMPLETE REGISTRATION
                  </button>
                </div>
              )}

              {/* ERROR STATE */}
              {paymentStatus === "error" && (
                <div style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "20px 10px",
                  gap: 16,
                  textAlign: "center"
                }}>
                  <div style={{
                    width: 50,
                    height: 50,
                    borderRadius: "50%",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "2px solid #ef4444",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 0 16px rgba(239,68,68,0.2)"
                  }}>
                    <AlertCircle size={26} color="#ef4444" />
                  </div>

                  <div>
                    <h3 style={{ margin: "0 0 6px", fontSize: "1.1rem", color: "#f87171" }}>
                      TRANSACTION FAILED
                    </h3>
                    <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--on-surface-variant)", lineHeight: 1.5 }}>
                      {errorMessage || "An unexpected error occurred during transaction authorization. Please try again."}
                    </p>
                  </div>

                  <button
                    onClick={() => setPaymentStatus("idle")}
                    className="btn-primary"
                    style={{ width: "100%", justifyContent: "center", background: "var(--destructive)", borderColor: "var(--destructive)" }}
                  >
                    TRY ANOTHER METHOD
                  </button>
                </div>
              )}

            </motion.div>
          </div>
        )}

        {/* --- Commentary Booking Modal Overlay --- */}
        {showBookingModal && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}>
            <div
              style={{ position: "absolute", inset: 0 }}
              onClick={() => setShowBookingModal(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.95 }}
              className="glass gradient-border"
              style={{
                width: "95%",
                maxWidth: 480,
                padding: "24px 28px",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                gap: 20,
                maxHeight: "90vh",
                overflowY: "auto",
                borderColor: "rgba(0,238,252,0.3)",
                boxShadow: "0 0 30px rgba(0,238,252,0.15)",
                zIndex: 10000,
              }}
            >
              <button
                onClick={() => setShowBookingModal(false)}
                style={{
                  position: "absolute",
                  top: 18,
                  right: 18,
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--outline)"
                }}
              >
                <X size={18} />
              </button>

              <div>
                <h3 className="headline-md" style={{ margin: 0, fontSize: "1.2rem" }}>Book Commentary Casting</h3>
                <p style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", marginTop: 6, marginBottom: 0 }}>
                  Select an approved creator to cast your tournament matches.
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 6 }}>SELECT CONTENT CREATOR</label>
                  <select
                    value={selectedCreatorId}
                    onChange={e => setSelectedCreatorId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "rgba(0,0,0,0.3)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "#fff",
                      fontSize: "0.85rem"
                    }}
                  >
                    <option value="" style={{ background: "#110b14", color: "#666" }}>-- Choose a Creator --</option>
                    {availableCreators.map((c: any) => (
                      <option key={c._id || c.id} value={c._id || c.id} style={{ background: "#110b14", color: "#fff" }}>
                        {c.name} (@{c.username}) - {c.creatorPlatformInfo?.platformName} ({c.creatorPlatformInfo?.subscribers?.toLocaleString()} subs)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 6 }}>BOOKING FEE (₹, OPTIONAL)</label>
                  <input
                    type="number"
                    placeholder="Enter fee (leave empty or 0 if free)"
                    value={bookingFee}
                    onChange={e => setBookingFee(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "rgba(0,0,0,0.3)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "#fff",
                      fontSize: "0.85rem"
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 6 }}>ADDITIONAL NOTES</label>
                  <textarea
                    placeholder="e.g. Please stream the semifinals and finals on your YouTube channel..."
                    value={bookingNotes}
                    onChange={e => setBookingNotes(e.target.value)}
                    rows={3}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "rgba(0,0,0,0.3)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "#fff",
                      fontSize: "0.85rem",
                      resize: "none"
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
                <button
                  onClick={handleSendBooking}
                  disabled={isSendingBooking || !selectedCreatorId}
                  className="btn-primary"
                  style={{ flex: 1, padding: "12px", justifyContent: "center" }}
                >
                  {isSendingBooking ? "Sending Invitation..." : "Send Invitation"}
                </button>
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="btn-ghost"
                  style={{ padding: "12px 18px", justifyContent: "center" }}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* --- Reorder Seeding Modal --- */}
      {showSeedingModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="glass" style={{ width: "90%", maxWidth: 400, padding: 24, borderRadius: 16, position: "relative" }}>
            <button onClick={() => setShowSeedingModal(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", color: "var(--outline)", cursor: "pointer", fontSize: "1.2rem" }}>✕</button>
            <h3 style={{ margin: "0 0 20px 0", fontFamily: "var(--font-data)", color: "var(--cyan-glow)" }}>REORDER SEEDING</h3>
            <p style={{ fontSize: "0.85rem", color: "var(--outline)", marginBottom: 20 }}>Select two teams to swap their positions in the bracket generation algorithm. This directly manipulates matchup allocations.</p>

            <div style={{ display: "flex", flexDirection: "column", gap: 15, marginBottom: 24 }}>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 6 }}>Team 1</label>
                <select
                  value={seedTarget1}
                  onChange={(e) => setSeedTarget1(Number(e.target.value))}
                  className="game-input"
                  style={{ width: "100%", padding: 12, borderRadius: 8, background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff" }}
                >
                  {(rawTournament?.teams || []).map((t: any, i: number) => (
                    <option key={i} value={i} style={{ color: "#000" }}>{i + 1}. {t.team ? t.team.name : `Squad #${i + 1}`}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 16V4M7 4L3 8M7 4L11 8M17 8V20M17 20L21 16M17 20L13 16" /></svg>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 6 }}>Team 2</label>
                <select
                  value={seedTarget2}
                  onChange={(e) => setSeedTarget2(Number(e.target.value))}
                  className="game-input"
                  style={{ width: "100%", padding: 12, borderRadius: 8, background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff" }}
                >
                  {(rawTournament?.teams || []).map((t: any, i: number) => (
                    <option key={i} value={i} style={{ color: "#000" }}>{i + 1}. {t.team ? t.team.name : `Squad #${i + 1}`}</option>
                  ))}
                </select>
              </div>
            </div>

            <button onClick={handleSwapTeams} className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
              Apply Seeding Swap
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
