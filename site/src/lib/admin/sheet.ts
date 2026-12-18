// Spreadsheet import/export for the admin: shared by the browser (preview, export) and the
// server (final validation). No server-only imports here.
import type { ImageRef } from "@/lib/catalog-types";

/** One piece to create or update. Optional fields left undefined are not changed on update. */
export type ProductInput = {
  name: string;
  category_id: string;
  price: number;
  slug?: string;
  description?: string;
  story?: string;
  material?: string;
  size?: string;
  weight?: string;
  care?: string;
  in_stock?: boolean;
  published?: boolean;
  featured?: boolean;
  images?: ImageRef[];
};

export type ImportResult = {
  created: number;
  /** IDs of the pieces created, for follow-up actions such as "show them all". */
  ids: string[];
  updated: number;
  skipped: string[];
  errors: string[];
};

/** Columns of the template and the export, in order. `keys` are accepted header spellings. */
export const COLUMNS = [
  { key: "name", title: "Name", keys: ["name", "product", "product name", "title", "piece"] },
  { key: "category", title: "Category", keys: ["category", "collection", "type"] },
  { key: "price", title: "Price", keys: ["price", "price (₹)", "price (rs)", "mrp", "rate", "₹"] },
  { key: "description", title: "Description", keys: ["description", "catalogue description", "short description"] },
  { key: "story", title: "Story", keys: ["story", "long description", "details text"] },
  { key: "material", title: "Material", keys: ["material", "material and plating", "plating"] },
  { key: "size", title: "Size", keys: ["size", "size or length", "length"] },
  { key: "weight", title: "Weight", keys: ["weight"] },
  { key: "care", title: "Care", keys: ["care", "care note"] },
  { key: "in_stock", title: "In stock", keys: ["in stock", "in_stock", "stock", "available"] },
  { key: "published", title: "Live", keys: ["live", "published", "visible", "show", "show in shop"] },
  { key: "featured", title: "Featured", keys: ["featured", "feature"] },
  { key: "photos", title: "Photo links", keys: ["photo links", "photos", "images", "image urls", "image_urls", "photo urls"] },
  { key: "slug", title: "URL name", keys: ["url name", "slug", "url"] },
] as const;

export type ColumnKey = (typeof COLUMNS)[number]["key"];

const norm = (s: string) => s.replace(/^﻿/, "").trim().toLowerCase().replace(/\s+/g, " ");

export function columnFor(header: string): ColumnKey | null {
  const h = norm(header);
  return COLUMNS.find((c) => (c.keys as readonly string[]).includes(h))?.key ?? null;
}

/**
 * Parses CSV (Excel, Google Sheets download) or tab-separated text (copied cells pasted in).
 * Handles quoted fields, doubled quotes, line breaks inside quotes and a leading BOM.
 */
export function parseTable(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const delim = firstLine.includes("\t") ? "\t" : firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === delim) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** CSV text that Excel opens correctly (BOM for ₹ and Indic text, CRLF line ends). */
export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  const cell = (v: string | number | boolean | null | undefined) => {
    const s = v === null || v === undefined ? "" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export function parseBool(raw: string): boolean | undefined | "invalid" {
  const v = norm(raw);
  if (v === "") return undefined;
  if (["yes", "y", "true", "1", "live", "in stock", "show"].includes(v)) return true;
  if (["no", "n", "false", "0", "hidden", "sold out", "hide"].includes(v)) return false;
  return "invalid";
}

/** "₹1,290", "1290.00", "Rs. 1290" → 1290. Returns null when it is not a whole rupee amount. */
export function parsePrice(raw: string): number | null {
  const s = raw.replace(/₹|rs\.?|inr|,|\s/gi, "");
  if (!/^\d+(\.0+)?$/.test(s)) return null;
  const n = Math.round(Number(s));
  return n <= 10_000_000 ? n : null;
}

export type PreviewRow = {
  line: number;
  input: ProductInput | null;
  categoryName: string;
  errors: string[];
};

type CategoryRef = { id: string; name: string; slug: string };

/** Turns a parsed table into validated rows for preview. Row errors are shown, not thrown. */
export function previewRows(table: string[][], categories: CategoryRef[], photoPrefix: string): { rows: PreviewRow[]; missingColumns: string[]; unknownColumns: string[] } {
  const [header = [], ...body] = table;
  const map = header.map(columnFor);
  const has = (k: ColumnKey) => map.includes(k);
  const missingColumns = (["name", "category", "price"] as const).filter((k) => !has(k)).map((k) => COLUMNS.find((c) => c.key === k)!.title);
  const unknownColumns = header.filter((h, i) => h.trim() && !map[i]);
  const byName = new Map<string, CategoryRef>();
  categories.forEach((c) => {
    byName.set(norm(c.name), c);
    byName.set(norm(c.slug), c);
  });

  const rows = body.map((cells, idx): PreviewRow => {
    const get = (k: ColumnKey) => {
      const i = map.indexOf(k);
      return i >= 0 ? (cells[i] ?? "").trim() : "";
    };
    const errors: string[] = [];
    const name = get("name");
    if (!name) errors.push("Name is empty");
    else if (name.length > 200) errors.push("Name is too long");
    const catRaw = get("category");
    const category = byName.get(norm(catRaw));
    if (!catRaw) errors.push("Category is empty");
    else if (!category) errors.push(`No category called “${catRaw}”. Create it under Categories first`);
    const price = parsePrice(get("price"));
    if (price === null) errors.push(`Price “${get("price")}” is not a whole rupee amount`);
    const flags = { in_stock: parseBool(get("in_stock")), published: parseBool(get("published")), featured: parseBool(get("featured")) };
    for (const [k, v] of Object.entries(flags)) if (v === "invalid") errors.push(`${COLUMNS.find((c) => c.key === k)!.title} should be yes or no`);
    const photos = get("photos")
      .split(/[\s|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const badPhoto = photos.find((p) => !p.startsWith(photoPrefix));
    if (badPhoto) errors.push(`Photo link “${badPhoto.slice(0, 50)}…” is not from this shop's photo storage. Upload photos in the admin instead`);
    const slug = get("slug").toLowerCase();
    if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.push("URL name may only use lowercase letters, numbers and hyphens");

    const opt = (k: ColumnKey) => (has(k) ? get(k) : undefined);
    const bool = (v: boolean | undefined | "invalid") => (v === "invalid" ? undefined : v);
    return {
      line: idx + 2,
      categoryName: category?.name ?? catRaw,
      errors,
      input: errors.length
        ? null
        : {
            name,
            category_id: category!.id,
            price: price!,
            slug: slug || undefined,
            description: opt("description"),
            story: opt("story"),
            material: opt("material"),
            size: opt("size"),
            weight: opt("weight"),
            care: opt("care"),
            in_stock: bool(flags.in_stock),
            published: bool(flags.published),
            featured: bool(flags.featured),
            images: photos.length ? photos.map((src) => ({ src, alt: name })) : undefined,
          },
    };
  });
  return { rows, missingColumns, unknownColumns };
}

export const TEMPLATE_ROWS: string[][] = [
  COLUMNS.map((c) => c.title),
  ["Rajwadi Kada", "Bracelets", "1890", "A broad kada with a paisley band.", "", "Brass base, gold plating", "2.6", "38 g", "", "yes", "yes", "no", "", ""],
  ["Pearl Drop Jhumka", "Earrings", "1290", "Small jhumkas with a pearl drop.", "", "", "", "", "", "yes", "no", "no", "", ""],
];
