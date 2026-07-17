import { getCachedMessages, setCachedMessages } from "./chatCache";

export function resolveChannelId(message: any, currentUserId: string): string {
  if (message.clan) return `clan:${message.clan._id || message.clan}`;
  if (message.group) return `group:${message.group._id || message.group}`;
  
  // DM: resolve partner ID (the side of the conversation that is not the current user)
  const senderId = typeof message.sender === "object" ? message.sender?._id : message.sender;
  const recipientId = typeof message.recipient === "object" ? message.recipient?._id : message.recipient;
  
  const partnerId = senderId === currentUserId ? recipientId : senderId;
  return `dm:${partnerId}`;
}

export function patchCacheWithIncomingMessage(
  message: any,
  currentUserId: string,
  activeChannelId: string | null
) {
  if (!currentUserId) return;
  const channelId = resolveChannelId(message, currentUserId);

  // If this thread is currently active, component state handles live updates
  if (channelId === activeChannelId) return;

  const cached = getCachedMessages<any[]>(channelId);
  if (cached === null) return; // No cache entry to patch

  // De-duplicate
  if (cached.some((m) => m._id === message._id)) return;

  setCachedMessages(channelId, [...cached, message]);
}
