// Helpers shared by the analytics pages (server side).

export type SessionRow = {
  session_id: string;
  visitor_id: string;
  started_at: string;
  ended_at: string;
  events: number;
  pages: number;
  products_viewed: number;
  added: number;
  checkout: boolean;
  bought: boolean;
  landing: string | null;
  referrer: string | null;
  utm_source: string | null;
  device: string | null;
  city: string | null;
  country: string | null;
  order_id: string | null;
  order_number: string | null;
  customer_name: string | null;
  phone: string | null;
  order_total: number | null;
  order_paid: boolean;
  visit_number: number;
};

export type EventRow = {
  id: number;
  created_at: string;
  session_id: string;
  visitor_id: string;
  type: string;
  path: string | null;
  product_id: string | null;
  data: Record<string, unknown>;
  referrer: string | null;
  utm_source: string | null;
  device: string | null;
  city: string | null;
  country: string | null;
};

export type ProductInfo = { id: string; name: string; href: string; price: number; image: string | null };

export const OUTCOMES = {
  bought: "Bought",
  checkout: "Left at checkout",
  bag: "Left with a full bag",
  products: "Looked at products",
  bounced: "Left straight away",
  browsed: "Browsed",
} as const;

export type Outcome = keyof typeof OUTCOMES;

export function outcome(s: SessionRow): Outcome {
  if (s.bought) return "bought";
  if (s.checkout) return "checkout";
  if (s.added > 0) return "bag";
  if (s.products_viewed > 0) return "products";
  if (s.pages <= 1) return "bounced";
  return "browsed";
}

export function source(s: Pick<SessionRow, "utm_source" | "referrer">): string {
  const raw = (s.utm_source || s.referrer || "").toLowerCase();
  if (!raw) return "Direct / typed";
  if (/instagram|^ig$/.test(raw)) return "Instagram";
  if (/facebook|^fb$|fb\.com/.test(raw)) return "Facebook";
  if (/whatsapp|wa\.me/.test(raw)) return "WhatsApp";
  if (/google/.test(raw)) return "Google";
  if (/youtube|youtu\.be/.test(raw)) return "YouTube";
  if (/pinterest/.test(raw)) return "Pinterest";
  return raw;
}

export function visitorLabel(s: Pick<SessionRow, "customer_name" | "visitor_id">): string {
  return s.customer_name ?? `Visitor ${s.visitor_id.replace(/-/g, "").slice(0, 4).toUpperCase()}`;
}

export function duration(fromIso: string, toIso: string): string {
  const sec = Math.max(0, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 1000));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ${sec % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

const IST_OFFSET_MS = 5.5 * 3600_000;

export const RANGES = [
  { key: "today", label: "Today", days: 0 },
  { key: "7d", label: "7 days", days: 7 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "90d", label: "90 days", days: 90 },
] as const;

export type RangeKey = (typeof RANGES)[number]["key"];

/** Start of the range (Indian time): today from midnight, otherwise the last N days. */
export function rangeStart(key: RangeKey, now = new Date()): Date {
  if (key === "today") {
    const ist = new Date(now.getTime() + IST_OFFSET_MS);
    ist.setUTCHours(0, 0, 0, 0);
    return new Date(ist.getTime() - IST_OFFSET_MS);
  }
  const days = RANGES.find((r) => r.key === key)!.days;
  return new Date(now.getTime() - days * 86_400_000);
}

export const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–");

export function tableMissing(error: { code?: string; message?: string } | null): boolean {
  return Boolean(
    error &&
      (error.code === "PGRST205" || error.code === "PGRST202" || error.code === "42P01" || error.code === "42883" ||
        /analytics_|could not find the function|does not exist/i.test(error.message ?? "")),
  );
}
