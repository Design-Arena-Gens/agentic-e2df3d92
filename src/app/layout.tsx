import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cartoon Transformer",
  description: "Transform videos into stylized cartoon form while preserving original voice quality"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
