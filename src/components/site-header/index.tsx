"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import Frady from "@/app/frady.svg";
import { email, navigation, resume } from "@/data/profile";
import { ThemePicker } from "@/components/theme-picker";
import { MusicButton } from "@/components/music-button";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 800px)");
    const close = () => setOpen(false);
    desktop.addEventListener("change", close);
    window.addEventListener("hashchange", close);
    return () => {
      desktop.removeEventListener("change", close);
      window.removeEventListener("hashchange", close);
    };
  }, []);

  const links = navigation.map(({ href, label }) => (
    <Link
      href={href}
      key={href}
      onClick={() => setOpen(false)}
      aria-current={
        pathname === href ? "page" : pathname.startsWith(href + "/") ? "location" : undefined
      }
    >
      {label}
    </Link>
  ));

  return (
    <header className="site-head">
      <div className="frame head-inner">
        <Link href="/#top" className="wordmark" aria-label="Steven Frady home">
          <Frady aria-hidden="true" />
        </Link>
        <nav className="primary-nav" aria-label="Primary">
          {links}
        </nav>
        <div className="utilities">
          <MusicButton src="/music/lets-connect.mp3" />
          <ThemePicker />
          <a href={"mailto:" + email} className="pill contact">
            Get in touch <i className="icon-[lucide--arrow-up-right]" />
          </a>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger className="round open-menu" aria-label="Open menu">
              <i className="icon-[lucide--menu]" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="menu-overlay" />
              <Dialog.Content className="mobile-panel" aria-describedby={undefined}>
                <div className="menu-title">
                  <Dialog.Title className="micro">Navigation</Dialog.Title>
                  <Dialog.Close className="round" aria-label="Close menu">
                    <i className="icon-[lucide--x]" />
                  </Dialog.Close>
                </div>
                <nav aria-label="Mobile">
                  <Link href="/#top" onClick={() => setOpen(false)}>
                    Home
                  </Link>
                  {links}
                </nav>
                <div className="actions">
                  <a href={"mailto:" + email} className="pill solid" onClick={() => setOpen(false)}>
                    Get in touch ↗
                  </a>
                  <a href={resume} className="pill" onClick={() => setOpen(false)}>
                    Résumé ↗
                  </a>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
