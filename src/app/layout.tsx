import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulseCut — AI Retention Debugger for Creators",
  description:
    "Catch viewer drop-offs before you hit publish. Analyze draft videos or timestamped scripts with Gemini to flag slow hooks, rambling segments, and missing pattern interrupts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-100">
        {children}
      </body>
    </html>
  );
}
