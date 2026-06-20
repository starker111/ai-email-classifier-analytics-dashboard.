import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Email Classifier & Analytics Dashboard",
  description:
    "A safe public AI email operations demo backed by a private Gmail, n8n, Ollama, and Google Sheets workflow.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
