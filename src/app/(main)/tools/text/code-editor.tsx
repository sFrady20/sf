"use client";

import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { html } from "@codemirror/lang-html";
import { json } from "@codemirror/lang-json";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState, Extension } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  placeholder as cmPlaceholder,
} from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { useEffect, useRef } from "react";

const editorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "transparent",
      color: "var(--color-foreground)",
      fontSize: "15px",
      flex: "1",
    },
    ".cm-scroller": {
      fontFamily: "var(--font-geist-mono), monospace",
      lineHeight: "1.7",
      minHeight: "var(--editor-height)",
      maxHeight: "600px",
    },
    ".cm-content": { padding: "16px 0", caretColor: "var(--signal-ink)" },
    ".cm-line": { padding: "0 16px" },
    "&.cm-focused": { outline: "none" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
      backgroundColor: "var(--wash)",
    },
    ".cm-cursor": { borderLeftColor: "var(--signal-ink)" },
    ".cm-gutters": {
      backgroundColor: "transparent",
      border: "none",
      color: "var(--quiet)",
      paddingLeft: "8px",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "transparent",
      color: "var(--signal-ink)",
    },
    ".cm-placeholder": { color: "var(--quiet)" },
  },
  { dark: true },
);

const editorHighlights = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [t.keyword, t.operatorKeyword, t.bool, t.null, t.atom], color: "light-dark(#7b38a6, #d8b0ff)" },
    { tag: [t.string, t.special(t.string)], color: "light-dark(#12674f, #89dcc4)" },
    { tag: [t.number, t.tagName], color: "var(--signal-ink)" },
    { tag: [t.propertyName, t.attributeName], color: "light-dark(#204f9e, #9ec9ff)" },
    { tag: t.comment, color: "var(--quiet)", fontStyle: "italic" },
  ]),
);

export type EditorLanguage = "json" | "html";

//cheap + predictable, no statistical guessing
const detectLanguage = (text: string): EditorLanguage | null => {
  const trimmed = text.trimStart();
  if (!trimmed || text.length > 100_000) return null;
  if (/^[\[{]/.test(trimmed)) {
    try {
      JSON.parse(text);
      return "json";
    } catch (e) {
      return null;
    }
  }
  if (trimmed.startsWith("<")) return "html";
  return null;
};

const languageExtension = (lang: EditorLanguage | null): Extension =>
  lang === "json" ? json() : lang === "html" ? html() : [];

export function CodeEditor(props: {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  //explicit hint wins, otherwise content detection decides
  language?: EditorLanguage;
}) {
  const { value, onChange, readOnly, placeholder, language } = props;

  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const langCompartment = useRef(new Compartment());
  const placeholderCompartment = useRef(new Compartment());
  const activeLang = useRef<EditorLanguage | null>(null);

  //keep the latest callback without recreating the view
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const initialLang = language ?? detectLanguage(value);
    activeLang.current = initialLang;

    const view = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          editorTheme,
          editorHighlights,
          langCompartment.current.of(languageExtension(initialLang)),
          lineNumbers(),
          history(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          EditorView.lineWrapping,
          placeholderCompartment.current.of(cmPlaceholder(placeholder ?? "")),
          EditorState.readOnly.of(!!readOnly),
          EditorView.contentAttributes.of({
            "aria-label": readOnly ? "Output" : "Input",
            "aria-readonly": String(!!readOnly),
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged)
              onChangeRef.current?.(update.state.doc.toString());
          }),
        ],
      }),
      parent: hostRef.current!,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    //view is created once, everything dynamic goes through dispatches below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  //push external value changes into the editor (output panel, clear button)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value)
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
  }, [value]);

  //the view is built once, so the placeholder needs reconfiguring too or it
  //stays stuck on whichever transform happened to mount first
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: placeholderCompartment.current.reconfigure(
        cmPlaceholder(placeholder ?? ""),
      ),
    });
  }, [placeholder]);

  //swap the language when the hint or the content's shape changes
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const next = language ?? detectLanguage(value);
    if (next === activeLang.current) return;
    activeLang.current = next;
    view.dispatch({
      effects: langCompartment.current.reconfigure(languageExtension(next)),
    });
  }, [language, value]);

  return <div ref={hostRef} className="tool-editor" />;
}
