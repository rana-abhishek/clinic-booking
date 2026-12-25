import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tulsi Court Clinic: design directions (demo)",
  description: "Design exploration for a fictional clinic booking demo.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
