import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Nav from '@/components/Nav';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'CivicPulse — Hyderabad Citizen Issue Reporter',
  description: 'Report, track and resolve civic issues in Hyderabad using AI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Nav />
        <main className="min-h-screen bg-gray-950 pt-16">
          {children}
        </main>
      </body>
    </html>
  );
}