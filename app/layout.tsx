import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ORI TATTOO — Art That Stays",
  description: "Custom tattoo artistry. Explore the portfolio and request your private session.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
  icons: {
    icon: [{ url: "https://images.pexels.com/photos/20267349/pexels-photo-20267349.jpeg?cs=srgb&dl=pexels-fthdgrl-20267349.jpg&fm=jpg", sizes: "512x512", type: "image/jpeg" }],
    apple: [{ url: "https://images.pexels.com/photos/20267349/pexels-photo-20267349.jpeg?cs=srgb&dl=pexels-fthdgrl-20267349.jpg&fm=jpg", sizes: "180x180", type: "image/jpeg" }],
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