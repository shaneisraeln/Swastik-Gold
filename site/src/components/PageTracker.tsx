"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";

/** Records each page a visitor opens, and how long they stayed on the page they left from. */
export default function PageTracker() {
  const pathname = usePathname();
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = Date.now();
    track("page_view", { data: { title: document.title.slice(0, 120) } });
  }, [pathname]);

  useEffect(() => {
    let sent = false;
    const leave = () => {
      if (sent) return;
      sent = true;
      track("page_leave", { beacon: true, data: { seconds: Math.round((Date.now() - openedAt.current) / 1000) } });
    };
    const onHidden = () => {
      if (document.visibilityState === "hidden") leave();
      else sent = false; // came back to the tab
    };
    // Different browsers reliably deliver different ones of these (desktop navigation, closing a tab,
    // switching apps on a phone); `sent` keeps it to one record.
    window.addEventListener("beforeunload", leave);
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, []);

  return null;
}
