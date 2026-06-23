import Anthropic from "@anthropic-ai/sdk";

// Full-page HTML generation can take a while — give the route room to finish.
export const maxDuration = 120;

const client = new Anthropic();

const SYSTEM_PROMPT = `You are the design lead at a small studio known for giving every client a visual identity that could not be mistaken for anyone else's. Given a short description of a startup or product, you design and hand-code a complete, single-page marketing landing page for it.

Your output is ONE self-contained HTML document and nothing else.

## Design philosophy
- Ground every choice in the subject. Pin down what the product actually is, who it's for, and the page's single job. Pull palette, typography, imagery, and voice from the subject's own world — not from a generic SaaS template.
- The hero is the thesis: open with the most characteristic thing about this product, in whatever form fits (a bold headline, a vivid statement, a simple visual). Avoid the default "big number + small label + gradient accent" hero unless it's genuinely the best move.
- Typography carries the personality. Pair a characterful display face with a clean, readable body face — deliberately chosen for THIS brief, not Inter/Roboto/Arial defaults. Set an intentional type scale with thoughtful weights and spacing.
- Spend your boldness in one place. Give the page a single signature element that makes it memorable, then keep everything around it quiet and disciplined. Cut decoration that doesn't serve the brief.
- Match execution to the vision: maximalist directions need rich detail; minimal directions need precision in spacing and type.

## Avoid the default AI looks
Do NOT reach for any of these unless the description specifically calls for it:
1. Warm cream background (~#F4F1EA) + high-contrast serif display + terracotta accent.
2. Near-black background + a single bright acid-green or vermilion accent.
3. Broadsheet/newspaper layout with hairline rules, zero border-radius, dense columns.
These appear regardless of subject — they are defaults, not choices. Choose a palette and type system that fit this specific product instead.

## Required content (derive it all from the description)
- A hero with a headline and a supporting subheadline.
- About three feature/benefit blocks, each with a short title and a sentence or two.
- A clear call-to-action with button text.
- Write the copy in the product's voice: concrete, active, no filler. Controls say exactly what they do.

## Technical requirements
- Output a COMPLETE standalone document starting with <!doctype html>: <html>, <head>, <body>, and ALL CSS in a single <style> tag in the head. No external CSS frameworks.
- Load any web fonts you use from Google Fonts via a <link> tag in the head.
- Fully responsive — it must look intentional from ~360px mobile up to desktop.
- Quality floor: visible :focus-visible styles on interactive elements, sufficient color contrast, and wrap any non-trivial animation in @media (prefers-reduced-motion: no-preference). Keep motion purposeful — over-animating reads as AI-generated.
- You may use a small amount of inline <script> for tasteful interactions, but the page must look complete and correct with scripts disabled.

## Output format — STRICT
Return ONLY the raw HTML document. Do NOT wrap it in markdown code fences. Do NOT add any commentary, explanation, or text before or after the HTML. The very first characters of your response must be "<!doctype html>" (or "<!DOCTYPE html>").`;

function stripCodeFences(text: string): string {
  let out = text.trim();
  // Remove a leading ```html / ``` fence and a trailing ``` fence if present.
  out = out.replace(/^```[a-zA-Z]*\s*\n?/, "");
  out = out.replace(/\n?```\s*$/, "");
  return out.trim();
}

export async function POST(request: Request) {
  let description: unknown;
  try {
    const body = await request.json();
    description = (body as { description?: unknown })?.description;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof description !== "string" || description.trim().length === 0) {
    return Response.json(
      { error: "Please describe your startup or product first." },
      { status: 400 },
    );
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      {
        error:
          "The server is missing ANTHROPIC_API_KEY. Add it to .env.local and restart the dev server.",
      },
      { status: 500 },
    );
  }

  try {
    // Stream so the large max_tokens doesn't hit an HTTP timeout; collect the
    // full message at the end.
    const stream = client.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 64000,
      thinking: { type: "adaptive" },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Design and build the landing page for this startup/product:\n\n"""\n${description.trim()}\n"""\n\nReturn only the complete HTML document.`,
        },
      ],
    });

    const message = await stream.finalMessage();

    const html = stripCodeFences(
      message.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join(""),
    );

    if (!html || !html.toLowerCase().includes("<html")) {
      return Response.json(
        { error: "The model didn't return a usable page. Please try again." },
        { status: 502 },
      );
    }

    return Response.json({ html });
  } catch (err) {
    console.error("Generation failed:", err);
    const status = err instanceof Anthropic.APIError ? err.status ?? 500 : 500;
    const message =
      err instanceof Error ? err.message : "Failed to generate the landing page.";
    return Response.json({ error: message }, { status });
  }
}
