import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "NEXT GEN Science Club",
    template: "%s | NEXT GEN Science Club",
  },
  description: "Matematică, Fizică și Astronomie explicate cu logică de mentori olimpici.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ro" className={geistSans.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
