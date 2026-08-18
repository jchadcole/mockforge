import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MockForge",
  description: "AI-powered mock API & forms hosting platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
