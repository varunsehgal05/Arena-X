import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Arena-X | Tournaments & Scrims',
    description: 'Join the ultimate esports experience. Compete in live Call of Duty Mobile, Valorant, and Free Fire tournaments to climb the Arena-X leaderboard.',
    keywords: ['Esports', 'Tournaments', 'Call of Duty Mobile', 'Valorant', 'Scrims', 'Arena-X'],
    openGraph: {
        title: 'Arena-X Tournaments',
        description: 'Register for upcoming esports brackets and secure your spot on the live stage.',
        url: 'https://arena-x-frontend.vercel.app/tournaments',
        type: 'website',
    },
};

export default function TournamentsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
