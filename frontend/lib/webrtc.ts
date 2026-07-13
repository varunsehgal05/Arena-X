import { api } from "./api";

export interface RTCIceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export const getIceServers = (): RTCIceServer[] => {
  return [
    // Public STUN servers
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302",
        "stun:stun2.l.google.com:19302",
      ],
    },
    // TURN Server Template (Necessary for CGNAT mobile carriers like Jio/Airtel in India)
    {
      urls: [
        process.env.NEXT_PUBLIC_TURN_SERVER_URL || "turn:turn.arenaxgamingworld.com:3478?transport=udp",
        process.env.NEXT_PUBLIC_TURN_SERVER_TCP_URL || "turn:turn.arenaxgamingworld.com:3478?transport=tcp"
      ],
      username: process.env.NEXT_PUBLIC_TURN_USERNAME || "arenax_user",
      credential: process.env.NEXT_PUBLIC_TURN_PASSWORD || "arenax_secure_turn_password_2026",
    },
  ];
};

/**
 * Dynamically resolves ICE/TURN servers from the backend if possible, with static offline template fallback.
 */
export const resolveIceServers = async (): Promise<RTCIceServer[]> => {
  try {
    const servers = await api.users.getIceServers();
    if (servers && servers.length > 0) return servers;
  } catch (err) {
    console.warn("Failed to fetch dynamic ICE servers from API, falling back to static templates:", err);
  }
  return getIceServers();
};

export const createPeerConnection = (onIceCandidate: (candidate: any) => void): RTCPeerConnection | null => {
  if (typeof window === "undefined") return null;
  
  const pc = new RTCPeerConnection({
    iceServers: getIceServers() as any,
    iceTransportPolicy: "all", // Enable relay (TURN) candidates
  });

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      onIceCandidate(event.candidate);
    }
  };

  return pc;
};

/**
 * Creates a peer connection with a specific dynamically fetched iceServers config.
 */
export const createPeerConnectionWithServers = (iceServers: RTCIceServer[], onIceCandidate: (candidate: any) => void): RTCPeerConnection | null => {
  if (typeof window === "undefined") return null;
  
  const pc = new RTCPeerConnection({
    iceServers: iceServers as any,
    iceTransportPolicy: "all",
  });

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      onIceCandidate(event.candidate);
    }
  };

  return pc;
};
