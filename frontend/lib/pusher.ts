import Pusher from "pusher";

let pusher: Pusher | null = null;

if (
  process.env.PUSHER_APP_ID &&
  process.env.NEXT_PUBLIC_PUSHER_KEY &&
  process.env.PUSHER_SECRET
) {
  pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.NEXT_PUBLIC_PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2",
    useTLS: true,
  });
} else {
  console.warn("Pusher environment variables are missing in Next.js server-side.");
}

export const triggerPusherEvent = async (channel: string, event: string, data: any) => {
  if (pusher) {
    try {
      await pusher.trigger(channel, event, data);
    } catch (err) {
      console.error(`Pusher trigger failed on channel ${channel}, event ${event}:`, err);
    }
  } else {
    console.log(`[Pusher Mock Frontend] Channel: ${channel}, Event: ${event}, Data:`, data);
  }
};

import PusherClient from "pusher-js";

export const pusherClient = typeof window !== "undefined" && process.env.NEXT_PUBLIC_PUSHER_KEY
  ? new PusherClient(process.env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2",
    })
  : ({
      subscribe: () => ({ bind: () => {}, unbind_all: () => {} }),
      unsubscribe: () => {},
    } as any);

