import type { Metadata } from "next";
import "./globals.css";
import "./compat.css";

export const metadata: Metadata = {
  title: "SpaceSync STEM Lab",
  description:
    "SpaceSync — Autonomous STEM Lab Kiosk, Inventory Management, and Multimodal AI Vision Inspector.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
