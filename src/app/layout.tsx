import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ComplyTrack | Employee Compliance",
  icons: { icon: "/complytrack-logo.svg", apple: "/complytrack-logo.svg" },
  description: "ComplyTrack employee document compliance portal",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
