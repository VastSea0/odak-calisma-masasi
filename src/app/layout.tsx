import { Geist, Geist_Mono } from "next/font/google";
const GeistSans = Geist({
  subsets: ["latin", "latin-ext"],
  variable: "--font-geist-sans",
});
const GeistMono = Geist_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-geist-mono",
});
import "./style.css";
export const metadata = {
  title: "Odak • Çalışma masası",
  description: "Çalışma alanları, Pomodoro zamanlayıcı ve günlük plan.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className={GeistSans.variable + " " + GeistMono.variable}>
      <body>{children}</body>
    </html>
  );
}
