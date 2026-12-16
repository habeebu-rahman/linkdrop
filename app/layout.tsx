import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Linkdrop — your links, right on time",
  colorScheme: "light dark",
  description: "A curated home for the links you need, exactly when you need them.",
  metadataBase: new URL("https://example.com"),
  openGraph: {
    title: "Linkdrop",
    description: "Your links, right on time.",
    type: "website"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
