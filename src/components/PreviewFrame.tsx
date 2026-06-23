"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Renders a model-generated landing page inside an isolated iframe.
 *
 * We use `srcDoc` + `sandbox="allow-same-origin"` instead of
 * dangerouslySetInnerHTML so the generated page's CSS, fonts and resets can't
 * collide with the generator UI — and so the model gets a clean document to
 * work in. The iframe auto-sizes to its content height so the full page shows
 * inline. Scripts are not allowed to run (no `allow-scripts`), which keeps
 * model-authored markup contained.
 */
export default function PreviewFrame({ html }: { html: string }) {
  const ref = useRef<HTMLIFrameElement>(null);

  const resize = useCallback(() => {
    const iframe = ref.current;
    const doc = iframe?.contentWindow?.document;
    if (!iframe || !doc?.documentElement) return;
    // Reset then measure so the iframe can shrink as well as grow.
    iframe.style.height = "0px";
    iframe.style.height = `${doc.documentElement.scrollHeight}px`;
  }, []);

  useEffect(() => {
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [resize]);

  const handleLoad = useCallback(() => {
    resize();
    const doc = ref.current?.contentWindow?.document;
    if (!doc) return;

    // Re-measure once web fonts finish loading (they change layout height).
    doc.fonts?.ready?.then(resize).catch(() => {});

    // Keep tracking late layout shifts (images, lazy fonts) while mounted.
    if (typeof ResizeObserver !== "undefined" && doc.documentElement) {
      const observer = new ResizeObserver(() => resize());
      observer.observe(doc.documentElement);
    }
  }, [resize]);

  return (
    <iframe
      ref={ref}
      srcDoc={html}
      onLoad={handleLoad}
      sandbox="allow-same-origin"
      title="Generated landing page preview"
      className="block w-full border-0"
    />
  );
}
