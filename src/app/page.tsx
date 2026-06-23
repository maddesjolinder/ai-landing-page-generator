"use client";

import { useState } from "react";
import PreviewFrame from "@/components/PreviewFrame";

const EXAMPLES = [
  "A marketplace for renting professional kitchen equipment to pop-up restaurants.",
  "An app that turns your daily walk into a guided history tour of your neighborhood.",
  "A subscription that mails you a single rare houseplant cutting every month.",
];

export default function Home() {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = description.trim();
    if (!trimmed) {
      setError("Describe your startup or product first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });
      const data = (await res.json()) as { html?: string; error?: string };
      if (!res.ok || !data.html) {
        throw new Error(data.error || "Generation failed. Please try again.");
      }
      setHtml(data.html);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col font-sans text-zinc-900">
      <section className="mx-auto w-full max-w-2xl px-6 pt-16 pb-10 sm:pt-24">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-zinc-400">
          Landing Page Generator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
          Describe your product. Get a landing page.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-zinc-500">
          Write a sentence or two about your startup. Claude designs and builds a
          complete, single-page site tailored to it — distinct type, palette, and
          layout for every idea.
        </p>

        <form onSubmit={handleSubmit} className="mt-8">
          <label htmlFor="description" className="sr-only">
            Startup or product description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            rows={4}
            placeholder="e.g. A marketplace for renting professional kitchen equipment to pop-up restaurants."
            className="w-full resize-y rounded-xl border border-zinc-200 bg-white px-4 py-3 text-[15px] leading-relaxed text-zinc-900 shadow-sm outline-none transition placeholder:text-zinc-400 focus-visible:border-zinc-400 focus-visible:ring-4 focus-visible:ring-zinc-900/5 disabled:opacity-60"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={loading}
                onClick={() => setDescription(ex)}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-500 transition hover:border-zinc-300 hover:text-zinc-700 disabled:opacity-50"
              >
                {ex.length > 42 ? `${ex.slice(0, 42)}…` : ex}
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center gap-4">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/20 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading && (
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden
                />
              )}
              {loading ? "Designing your page…" : html ? "Regenerate" : "Generate"}
            </button>
            {loading && (
              <span className="text-sm text-zinc-400">
                This can take 20–40 seconds.
              </span>
            )}
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}
      </section>

      {(loading || html) && (
        <section className="w-full border-t border-zinc-200 bg-zinc-100">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-400">
                Preview
              </h2>
              {html && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    const w = window.open("", "_blank");
                    if (w) {
                      w.document.open();
                      w.document.write(html);
                      w.document.close();
                    }
                  }}
                  className="text-xs text-zinc-500 underline-offset-2 transition hover:text-zinc-800 hover:underline"
                >
                  Open in new tab
                </button>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
              {loading && !html ? (
                <div className="flex h-72 items-center justify-center text-sm text-zinc-400">
                  Generating a one-of-a-kind landing page…
                </div>
              ) : (
                html && <PreviewFrame key={html} html={html} />
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
