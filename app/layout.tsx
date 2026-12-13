import type { Viewport } from "next";
import "./globals.css";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#05060A" };
export const metadata = { title: "One Movie a Day", description: "One film a day, picked for you." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><head><link rel="preload" as="image" href="/bg.webp" /><link href="https://fonts.googleapis.com/css2?family=Libre+Bodoni:ital,wght@0,400..700;1,400..700&family=Poppins:wght@400;500;600;700&family=Spline+Sans+Mono:wght@400;500;600&display=swap" rel="stylesheet" /></head><body><main id="app">{children}</main><footer className="attr">This product uses the TMDB API but is not endorsed or certified by TMDB.</footer></body></html>);
}
