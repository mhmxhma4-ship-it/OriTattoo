import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ORI TATTOO — Art That Stays",
  description: "Custom tattoo artistry. Explore the portfolio and request your private session.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
  icons: {
    icon: [
      { url: "/apple-touch-icon.png", sizes: "512x512", type: "image/png" },
      { url: "/ori-touch-icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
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