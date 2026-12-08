import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { TrackFlowNav } from "@/components/common/TrackFlowNav";
import { TrackyProvider } from "@/components/tracky/TrackyProvider";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { getLocale, getMessages } from "@/lib/i18n/server";
import "./globals.css";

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full">
        {/* `overflow-x-clip`, not `hidden`: hidden would make this a scroll container and break the home page's sticky journey. */}
        <div className="relative min-h-full overflow-x-clip bg-[color:var(--background)] text-[color:var(--foreground)]">
          {/* Tracky, the support chat: its bubble and widget follow the visitor across every page. */}
          <LocaleProvider initialLocale={locale}>
            <TrackyProvider>
              <TrackFlowNav />
              {children}
            </TrackyProvider>
          </LocaleProvider>
        </div>
      </body>
    </html>
  );
}
