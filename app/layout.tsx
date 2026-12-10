import "./globals.css";
export const metadata = { title: "One Movie a Day", description: "One film a day, picked for you." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@600;800&display=swap" rel="stylesheet" /></head><body><main id="app">{children}</main><footer className="attr">This product uses the TMDB API but is not endorsed or certified by TMDB.</footer></body></html>);
}
