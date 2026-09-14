import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Arena-X | Clans & Brotherhoods',
    description: 'Unite with elite gamers. Find, join, or create a Clan on Arena-X to dominate the squad leaderboards.',
    keywords: ['Esports', 'Clans', 'Gaming Communities', 'Arena-X', 'Teams'],
    openGraph: {
        title: 'Arena-X Clans',
        description: 'Find your squad on Arena-X and dominate the competition.',
        url: 'https://arena-x-frontend.vercel.app/clans',
        type: 'website',
    },
};

export default function ClansLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
