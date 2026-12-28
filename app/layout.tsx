import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppFooter } from "@/components/app-footer";
import { AppFooterGate } from "@/components/app-footer-gate";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kit Digital | Cretivox",
    template: "%s | Kit Digital Cretivox",
  },
  description:
    "Sistem pencatatan peminjaman dan pengembalian perlengkapan Kit Digital internal Cretivox.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Kit Digital Cretivox",
    title: "Kit Digital | Cretivox",
    description:
      "Sistem pencatatan peminjaman, cek baterai, dan pengembalian perlengkapan Kit Digital internal Cretivox.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kit Digital | Cretivox",
    description:
      "Sistem pencatatan peminjaman, cek baterai, dan pengembalian perlengkapan Kit Digital internal Cretivox.",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${jakarta.variable}`}>
      <body className="flex min-h-dvh flex-col bg-canvas font-sans text-ink antialiased">
        <div className="flex flex-1 flex-col">{children}</div>
        <AppFooterGate>
          <AppFooter />
        </AppFooterGate>
      </body>
    </html>
  );
}
