"use client";

import { useState } from "react";
import { Panel, PanelHeader, ToolHeader } from "../ui";
import { textStats } from "./counts";

export function WordCounterTool() {
  const [input, setInput] = useState("");
  const stats = textStats(input);

  const tiles = [
    { label: "words", value: stats.words },
    { label: "characters", value: stats.characters },
    { label: "no spaces", value: stats.charactersNoSpaces },
    { label: "unique words", value: stats.uniqueWords },
    { label: "sentences", value: stats.sentences },
    { label: "paragraphs", value: stats.paragraphs },
    { label: "lines", value: stats.lines },
    {
      label: "reading time",
      value: stats.words === 0 ? "—" : `${stats.readingMinutes} min`,
    },
    {
      label: "speaking time",
      value: stats.words === 0 ? "—" : `${stats.speakingMinutes} min`,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <ToolHeader
        title="Word Counter"
        description="Type or paste a draft for live counts and estimated reading and speaking times."
      />

      <dl className="tool-metrics">
        {tiles.map((t) => (
          <div key={t.label}>
            <dt>{t.label}</dt>
            <dd>{t.value}</dd>
          </div>
        ))}
      </dl>

      <Panel>
        <PanelHeader label="Text" />
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={14}
          aria-label="Text to count"
          placeholder="Type or paste your text here"
          className="w-full resize-y bg-transparent p-4 text-sm outline-none"
        />
      </Panel>
    </div>
  );
}
