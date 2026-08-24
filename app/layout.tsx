import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SpaceSync — Autonomous STEM Lab Inventory & Student Check-Out',
  description: 'AI-Powered STEM Hardware Inventory Management, Face Recognition Student Check-In, Multimodal Component Analysis, and ID Card Barcode Print Station.',
  keywords: ['STEM', 'Robotics', 'Inventory Management', 'AI Vision', 'ESP32', 'Arduino', 'Next.js', 'Supabase'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-space-950 text-gray-100 antialiased min-h-screen selection:bg-cyan-500 selection:text-space-950">
        {children}
      </body>
    </html>
  );
}
