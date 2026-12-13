import "@/globals.css";
import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { fonts } from "@/utils/fonts";
import { GoogleAnalytics } from "@/components/analytics";
import { ThemeProvider } from "@/components/theme-provider";
import {
  CUSTOM_COOKIE,
  DEFAULT_CUSTOM,
  THEME_CLASS_NAMES,
  THEME_COOKIE,
  deriveTheme,
  resolveThemeClass,
  type CustomTheme,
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

function readCustomTheme(value?: string): CustomTheme {
  if (value) {
    try {
      const { base, primary, secondary } = JSON.parse(value);
      if (
        (base === "dark" || base === "light") &&
        typeof primary === "string" &&
        typeof secondary === "string"
      ) {
        return { base, primary, secondary };
      }
    } catch {
      // Ignore malformed preferences from earlier versions.
    }
  }
  return DEFAULT_CUSTOM;
}

export default async function App({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const saved = jar.get(THEME_COOKIE)?.value;
  const selection =
    saved && (saved === "system" || THEME_CLASS_NAMES.includes("theme-" + saved)) ? saved : "dark";
  const custom = readCustomTheme(jar.get(CUSTOM_COOKIE)?.value);
  const theme = resolveThemeClass({ selection, date: new Date(), prefersDark: true });
  const style = selection === "custom" ? deriveTheme(custom) : undefined;

  return (
    <html
      lang="en"
      className={theme}
      style={style}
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
        <ThemeProvider initialSelection={selection} initialCustom={custom}>
          {children}
        </ThemeProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
