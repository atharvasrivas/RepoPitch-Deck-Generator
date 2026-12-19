"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/errorTracking";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => reportError(error, "global-error"), [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "20vh 16px" }}>
        <h1>Something took a wrong turn. 🛠️</h1>
        <p>Your saved decks are safe. 🔄</p>
        <button onClick={reset} style={{ padding: "10px 20px", borderRadius: 999, background: "#2233ff", color: "#fff", border: 0 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
