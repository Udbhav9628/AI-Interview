import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import Script from "next/script";
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata: Metadata = {
  title: "TechInterviewAI | Master Tech Interviews with AI",
  description:
    "TechInterviewAI helps you master technical interviews through AI-powered mock sessions that test coding, theory, and system design — complete with instant feedback and progress insights.",
  generator: "TechInterviewAI",
  metadataBase: new URL("https://techinterview-ai.vercel.app"),

  openGraph: {
    title: "TechInterviewAI – Master Tech Interviews with AI",
    description:
      "Sharpen your interview skills with AI-powered mock interviews covering coding, algorithms, and system design. Practice smarter, not harder.",
    url: "https://techinterview-ai.vercel.app",
    siteName: "TechInterviewAI",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TechInterviewAI – Master Tech Interviews with AI",
      },
    ],
    locale: "en_US",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "TechInterviewAI – Master Tech Interviews with AI",
    description:
      "AI-powered mock interviews that test your coding, theory, and system design skills.",
    images: ["/og-image.png"],
  },

  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },

  keywords: [
    "TechInterviewAI",
    "techinterview-ai",
    "AI interview practice",
    "mock interviews",
    "coding interview",
    "system design",
    "frontend interview",
    "backend interview",
    "developer preparation",
    "technical interview questions",
    "interview feedback",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />

        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta
          name="theme-color"
          content="#000000"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
