import "@/globals.css";
import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { fonts } from "@/utils/fonts";
import { GoogleAnalytics } from "@/components/analytics";
import { ThemeProvider } from "@/components/theme-provider";
import {
  THEME_CLASS_NAMES,
  THEME_COOKIE,
  resolveThemeClass,
} from "@/lib/theme";
import { intro, origin, person, role } from "@/data/profile";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: "Steven Frady — " + role,
  description: intro,
  authors: [{ name: person.name, url: origin }],
  creator: person.name,
  openGraph: { siteName: person.name, type: "website" },
  applicationName: "SF26",
  appleWebApp: { capable: true, title: "SF26" },
};

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default async function App({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const saved = jar.get(THEME_COOKIE)?.value;
  const selection =
    saved && (saved === "system" || THEME_CLASS_NAMES.includes("theme-" + saved)) ? saved : "dark";
  const theme = resolveThemeClass({ selection, date: new Date(), prefersDark: true });

  return (
    <html
      lang="en"
      className={theme}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body
        className={[
          fonts.display.variable,
          fonts.title.variable,
          fonts.body.variable,
          fonts.mono.variable,
          "bg-background text-foreground antialiased min-h-svh",
        ].join(" ")}
      >
        {selection === "system" && theme === "theme-dark" && (
          <script
            dangerouslySetInnerHTML={{
              __html:
                "if(matchMedia('(prefers-color-scheme: light)').matches)document.documentElement.classList.replace('theme-dark','theme-light')",
            }}
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({ "@context": "https://schema.org", ...person }),
          }}
        />
        <ThemeProvider initialSelection={selection}>
          {children}
        </ThemeProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
