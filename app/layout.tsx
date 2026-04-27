import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HandTalk Darija - Langue des Signes Marocaine',
  description: 'Application de traduction de la langue des signes marocaine en 3D',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}