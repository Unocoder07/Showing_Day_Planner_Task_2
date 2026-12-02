import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Showing Day",
  description: "See the best days and times this week to hold a property showing in the GTA.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <a href="#forecast" className="skip-link neu">
          Skip to forecast
        </a>
        <header className="w-full px-4 py-4 sm:px-6 lg:px-8 2xl:px-12">
          <div className="neu flex w-full items-center gap-3 px-4 py-3">
            <span aria-hidden="true" className="neu-inset flex size-11 items-center justify-center">
              <span className="h-1 w-6 rounded-full bg-gold-bright" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">White & Gold</p>
              <p className="font-heading text-xl font-bold leading-tight tracking-tight">Showing Day</p>
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
