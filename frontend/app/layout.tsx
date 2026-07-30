import type { Metadata } from "next";
import "./globals.css";
import NotificationInit from "../components/NotificationInit";
import PusherGlobalInit from "../components/PusherGlobalInit";

export const metadata: Metadata = {
  title: "ARENA X — Competitive Esports Platform",
  description: "The ultimate CODM esports ecosystem. Compete, build teams, join clans, play scrims, follow creators, and earn rewards — all in one platform.",
  keywords: "CODM, esports, tournament, clan, scrim, Call of Duty Mobile, competitive gaming",
  openGraph: {
    title: "ARENA X",
    description: "Complete Esports Ecosystem for Competitive Gamers",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <NotificationInit />
        <PusherGlobalInit />
        {children}
      </body>
    </html>
  );
}

