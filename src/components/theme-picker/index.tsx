"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "earthling-ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "earthling-ui/popover";
import { ToggleGroup, ToggleGroupItem } from "earthling-ui/toggle-group";
import { useTheme } from "@/components/theme-provider";
import { BASE_THEMES, NAMED_THEMES } from "@/lib/theme";
import { cn } from "@/utils/cn";
import styles from "./style.module.css";

const modeIcons: Record<string, string> = {
  light: "icon-[lucide--sun]",
  dark: "icon-[lucide--moon]",
  system: "icon-[lucide--monitor]",
};

function navigateGallery(event: KeyboardEvent<HTMLDivElement>) {
  const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
  const current = buttons.indexOf(event.target as HTMLButtonElement);
  const last = buttons.length - 1;
  const destinations: Record<string, number> = {
    ArrowDown: current === last ? 0 : current + 1,
    ArrowUp: current === 0 ? last : current - 1,
    Home: 0,
    End: last,
  };
  const next = buttons[destinations[event.key]];
  if (next) {
    event.preventDefault();
    next.focus();
  }
}

export function ThemePicker() {
  const { selection, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const current = [...BASE_THEMES, ...NAMED_THEMES].find((theme) => theme.id === selection);
  const icon = current?.icon ?? "icon-[ri--contrast-2-fill]";
  const hidden = { opacity: 0, scale: 0.25, filter: "blur(4px)" };

  function shuffle() {
    const choices = NAMED_THEMES.filter(({ id }) => id !== selection);
    setTheme(choices[Math.floor(Math.random() * choices.length)].id);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          shape="icon"
          material="ghost"
          aria-label="Change theme"
          className={cn("grid rounded-full", styles.trigger)}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.i
              key={icon}
              aria-hidden="true"
              initial={reduce ? false : hidden}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={reduce ? undefined : hidden}
              transition={{ type: "spring", duration: 0.3, bounce: 0 }}
              className={cn(icon, "text-lg col-start-1 row-start-1")}
            />
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        ref={panel}
        aria-label="Themes"
        align="end"
        sideOffset={12}
        collisionPadding={12}
        className={styles.panel}
        onOpenAutoFocus={(event: Event) => {
          const active = panel.current?.querySelector<HTMLButtonElement>(
            'button[aria-checked="true"], button[aria-pressed="true"]',
          );
          if (active) {
            event.preventDefault();
            active.focus();
          }
        }}
      >
        <div className={styles.heading}>
          <h2><span className="spark" aria-hidden="true" />Themes</h2>
          <button type="button" className={styles.shuffle} onClick={shuffle} aria-label="Shuffle themes">
            <i className="icon-[lucide--shuffle]" aria-hidden="true" />
            <span>Shuffle</span>
          </button>
          <button type="button" aria-label="Close themes" onClick={() => setOpen(false)}>
            <i className="icon-[lucide--x]" aria-hidden="true" />
          </button>
        </div>
        <span role="status" className="sr-only">{current?.label} theme selected</span>
        <ToggleGroup
          type="single"
          aria-label="Display mode"
          className={styles.modes}
          value={selection}
          onValueChange={(id: string) => id && setTheme(id)}
        >
          {BASE_THEMES.map(({ id, label }) => (
            <ToggleGroupItem key={id} value={id}>
              <i className={modeIcons[id]} aria-hidden="true" />
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div
          role="group"
          aria-label="Illustrated themes"
          className={styles.gallery}
          onKeyDown={navigateGallery}
        >
          {NAMED_THEMES.map((theme) => (
            <button
              type="button"
              key={theme.id}
              aria-pressed={selection === theme.id}
              onClick={() => setTheme(theme.id)}
              style={{
                "--accent": theme.accent,
                "--sky": theme.bg,
                "--art": `url("/themes/${theme.id}.webp")`,
              } as CSSProperties}
            >
              <i aria-hidden="true" className={theme.icon} />
              {theme.label}
              {selection === theme.id && (
                <span className={styles.check} aria-hidden="true">
                  <i className="icon-[lucide--check]" />
                </span>
              )}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
