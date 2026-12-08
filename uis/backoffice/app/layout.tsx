import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { TelemetryTracker } from "@/components/telemetry/TelemetryTracker";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { getLocale, getMessages } from "@/lib/i18n/server";

// One variable family for the whole world: its width axis gives the board's
// condensed signage voice and the normal-width UI text (DESIGN.md).
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { common } = await getMessages();
  return { title: common.siteTitle, description: common.siteDescription };
}

/**
 * Shell only. Navigation lives in `app/(protected)/layout.tsx` because it is
 * session-aware, and the sign-in and registration screens render without it.
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={archivo.variable}>
      <body className="min-h-screen text-[color:var(--foreground)]">
        <LocaleProvider initialLocale={locale}>
          <TelemetryTracker />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
