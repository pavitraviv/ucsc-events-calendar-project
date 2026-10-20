import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "UCSC Events Calendar",
  description: "Public Events Calendar for UCSC",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
      <nav aria-label="Main" className="flex gap-6 bg-[#003C6C] text-white px-4 py-3">
          <Link href="/" className="font-semibold hover:text-[#FDC700]">Calendar</Link>
          <Link href="/request" className="font-semibold hover:text-[#FDC700]">Request an Event</Link>
          <Link href="/feedback" className="font-semibold hover:text-[#FDC700]">Feedback</Link>
      </nav>
        {children}</body>
    </html>
  );
}
