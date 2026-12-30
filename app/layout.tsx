import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ORI TATTOO — Art That Stays",
  description: "Custom tattoo artistry. Explore the portfolio and request your private session.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
  icons: {
    icon: [
      { url: "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=512&h=512&q=90", sizes: "512x512", type: "image/jpeg" },
    ],
    apple: [{ url: "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=512&h=512&q=90", sizes: "180x180", type: "image/jpeg" }],
  },
  appleWebApp: {
    capable: true,
    title: "ORI TATTOO",
    statusBarStyle: "black-translucent",
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}