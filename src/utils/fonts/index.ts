import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";

const display = localFont({
  src: "./Zighead.otf",
  weight: "400",
  variable: "--font-display",
});
const title = localFont({
  src: "./Optiker-K.woff",
  weight: "400",
  variable: "--font-title",
});

export const fonts = { display, title, body: GeistSans, mono: GeistMono };
