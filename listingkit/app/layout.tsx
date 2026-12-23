import type { Metadata } from "next";
import { Bitter, Public_Sans } from "next/font/google";
import { APP_NAME } from "@/lib/brand";
import "./globals.css";

const heading = Bitter({ subsets: ["latin"], variable: "--font-heading" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: { default: `${APP_NAME}: listing copy from the facts you enter`, template: `%s | ${APP_NAME}` },
  description: "Turn one property's facts into MLS descriptions, captions, an email, a flyer and a video script.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
