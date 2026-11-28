import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MarketSphere",
  description: "Multi-vendor e-commerce marketplace",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-full flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}