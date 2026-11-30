import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'My Farm Monitor', description: 'A cozy command center for your Farm Together farm.' };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
