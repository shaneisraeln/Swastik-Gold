// Shop analytics, browser side. Records anonymous steps (pages, products, bag, checkout) so the owner can
// follow each visit in Admin → Analytics. A random visitor id lives in this browser only; a visit (session)
// ends after 30 minutes without activity. No cookies, no third parties.

export type TrackType =
  | "page_view"
  | "product_view"
  | "add_to_cart"
  | "remove_from_cart"
  | "wishlist_add"
  | "wishlist_remove"
  | "search"
  | "whatsapp_click"
  | "checkout_start"
  | "payment_closed"
  | "payment_failed"
  | "purchase"
  | "page_leave";

const VISITOR = "sg_vid";
const SESSION = "sg_sid";
const LAST = "sg_slast";
const OPT_OUT = "sg_notrack";
const SESSION_GAP = 30 * 60_000;

type Ids = { visitorId: string; sessionId: string; isNew: boolean };

function uuid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

function optedOut(): boolean {
  try {
    const flag = new URLSearchParams(location.search).get("notrack");
    if (flag === "1") localStorage.setItem(OPT_OUT, "1");
    if (flag === "0") localStorage.removeItem(OPT_OUT);
    return localStorage.getItem(OPT_OUT) === "1" || navigator.webdriver === true;
  } catch {
    return false;
  }
}

/** Current visitor and visit ids (creates them as needed). Also used to link an order to its visit. */
export function analyticsIds(): Ids | null {
  if (typeof window === "undefined") return null;
  try {
    let visitorId = localStorage.getItem(VISITOR);
    if (!visitorId) {
      visitorId = uuid();
      localStorage.setItem(VISITOR, visitorId);
    }
    const last = Number(localStorage.getItem(LAST) ?? 0);
    let sessionId = localStorage.getItem(SESSION);
    const isNew = !sessionId || Date.now() - last > SESSION_GAP;
    if (isNew) {
      sessionId = uuid();
      localStorage.setItem(SESSION, sessionId);
    }
    localStorage.setItem(LAST, String(Date.now()));
    return { visitorId, sessionId: sessionId!, isNew };
  } catch {
    return null; // storage blocked: skip analytics
  }
}

function externalReferrer(): string | null {
  try {
    if (!document.referrer) return null;
    const ref = new URL(document.referrer);
    return ref.host === location.host ? null : ref.host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function track(type: TrackType, details: { productId?: string; data?: Record<string, unknown>; beacon?: boolean } = {}) {
  if (typeof window === "undefined" || optedOut()) return;
  const ids = analyticsIds();
  if (!ids) return;
  const params = new URLSearchParams(location.search);
  const body = JSON.stringify({
    v: ids.visitorId,
    s: ids.sessionId,
    type,
    path: location.pathname,
    productId: details.productId ?? null,
    data: details.data ?? {},
    // Where the visit came from: only sent on its first event.
    ...(ids.isNew
      ? {
          referrer: externalReferrer(),
          utm: { source: params.get("utm_source"), medium: params.get("utm_medium"), campaign: params.get("utm_campaign") },
          width: window.innerWidth,
        }
      : {}),
  });
  try {
    // text/plain keeps the beacon a "simple" request, which browsers always send while a page unloads.
    if (details.beacon && navigator.sendBeacon?.("/api/track", new Blob([body], { type: "text/plain" }))) return;
    void fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  } catch {
    /* analytics must never break the shop */
  }
}
