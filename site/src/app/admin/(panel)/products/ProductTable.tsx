"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import PlaceholderImage from "@/components/PlaceholderImage";
import { ActionButton } from "@/components/admin/Fields";
import { bulkUpdateProducts, duplicateProduct, setProductFlag, setProductPrice, type BulkChange } from "@/lib/admin/actions";
import { COLUMNS, toCsv } from "@/lib/admin/sheet";
import type { CategoryRow, ProductRow } from "@/lib/catalog-db";
import { formatINR } from "@/lib/site";

type Cat = Pick<CategoryRow, "id" | "name" | "slug">;

const STATUSES = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "hidden", label: "Hidden" },
  { key: "soldout", label: "Sold out" },
  { key: "featured", label: "Featured" },
  { key: "nophotos", label: "No photos" },
  { key: "nowords", label: "No description" },
  { key: "sample", label: "Sample" },
] as const;
type Status = (typeof STATUSES)[number]["key"];

const SORTS = {
  recent: { label: "Recently changed", fn: (a: ProductRow, b: ProductRow) => b.updated_at.localeCompare(a.updated_at) },
  newest: { label: "Newest first", fn: (a: ProductRow, b: ProductRow) => b.created_at.localeCompare(a.created_at) },
  name: { label: "Name A–Z", fn: (a: ProductRow, b: ProductRow) => a.name.localeCompare(b.name) },
  priceAsc: { label: "Price: low to high", fn: (a: ProductRow, b: ProductRow) => a.price - b.price },
  priceDesc: { label: "Price: high to low", fn: (a: ProductRow, b: ProductRow) => b.price - a.price },
} as const;
type Sort = keyof typeof SORTS;

const hasPhoto = (p: ProductRow) => p.images?.some((i) => i?.src);
const matches: Record<Status, (p: ProductRow) => boolean> = {
  all: () => true,
  live: (p) => p.published,
  hidden: (p) => !p.published,
  soldout: (p) => !p.in_stock,
  featured: (p) => p.featured,
  nophotos: (p) => !hasPhoto(p),
  nowords: (p) => !p.description?.trim(),
  sample: (p) => p.sample,
};

export default function ProductTable({
  products,
  categories,
  initial,
}: {
  products: ProductRow[];
  categories: Cat[];
  initial: { status?: string; category?: string; q?: string };
}) {
  const [category, setCategory] = useState(categories.some((c) => c.id === initial.category) ? initial.category! : "all");
  const [status, setStatus] = useState<Status>(STATUSES.some((s) => s.key === initial.status) ? (initial.status as Status) : "all");
  const [query, setQuery] = useState(initial.q ?? "");
  const [sort, setSort] = useState<Sort>("recent");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const q = query.trim().toLowerCase();
  const list = products
    .filter((p) => (category === "all" || p.category_id === category) && matches[status](p) && (!q || p.name.toLowerCase().includes(q) || p.slug.includes(q)))
    .sort(SORTS[sort].fn);
  // Only act on pieces that are still visible under the current filters.
  const chosen = list.filter((p) => selected.has(p.id));
  const allChosen = list.length > 0 && chosen.length === list.length;

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const exportCsv = () => {
    const rows = (chosen.length ? chosen : list).map((p) => [
      p.name,
      byId.get(p.category_id)?.name ?? "",
      p.price,
      p.description,
      p.story,
      p.material,
      p.details?.size ?? "",
      p.details?.weight ?? "",
      p.details?.care ?? "",
      p.in_stock,
      p.published,
      p.featured,
      (p.images ?? []).map((i) => i.src).filter(Boolean).join(" | "),
      p.slug,
    ]);
    const blob = new Blob([toCsv([COLUMNS.map((c) => c.title), ...rows])], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `swastik-gold-pieces-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (products.length === 0) {
    return (
      <div className="mt-12 border border-gold p-10 text-center">
        <p className="font-display text-3xl">No pieces yet</p>
        <p className="mt-2 italic text-ink-soft">Add the first one, or add many at once from photos or a spreadsheet.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/admin/products/new" className="btn-solid">Add a piece</Link>
          <Link href="/admin/products/bulk" className="btn-gold text-ink">Add many pieces</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mt-8 space-y-3 border-y border-gold/60 py-4">
        <div className="flex flex-wrap gap-3">
          <input type="search" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} className="field min-w-0 flex-1 sm:max-w-xs" aria-label="Search pieces" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="field w-auto" aria-label="Filter by category">
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field w-auto" aria-label="Sort">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {STATUSES.map((s) => {
            const n = products.filter((p) => (category === "all" || p.category_id === category) && matches[s.key](p)).length;
            if (n === 0 && s.key !== "all" && s.key !== status) return null;
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={status === s.key}
                onClick={() => setStatus(s.key)}
                className={`label-caps border px-3 py-1.5 text-[0.62rem] ${status === s.key ? "border-umber bg-umber text-parchment" : "border-gold/70 hover:border-umber"}`}
              >
                {s.label} <span className="opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <label className="flex cursor-pointer items-center gap-2 font-ui text-xs text-ink-soft">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[#1C140D]"
            checked={allChosen}
            onChange={() => setSelected(allChosen ? new Set() : new Set(list.map((p) => p.id)))}
          />
          Select all {list.length} shown
        </label>
        <p aria-live="polite" className="font-ui text-xs text-ink">{notice && `✓ ${notice}`}</p>
        <button type="button" onClick={exportCsv} className="label-caps link-quiet text-[0.62rem]">
          Download {chosen.length ? `${chosen.length} selected` : `these ${list.length}`} as a spreadsheet
        </button>
      </div>

      <ul className="divide-y divide-gold/40 border-y border-gold/40">
        {list.map((p) => {
          const cat = byId.get(p.category_id);
          return (
            <li key={p.id} className={`flex items-center gap-3 py-3 sm:gap-4 ${selected.has(p.id) ? "bg-placeholder/50" : ""}`}>
              <input type="checkbox" className="h-4 w-4 shrink-0 accent-[#1C140D]" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} />
              <Link href={`/admin/products/${p.id}`} className="w-12 shrink-0 sm:w-14" tabIndex={-1} aria-hidden>
                <PlaceholderImage image={p.images?.[0] ?? { src: null, alt: p.name }} ratio="4 / 5" label="" sizes="56px" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/products/${p.id}`} className="font-display block truncate text-xl hover:text-oxblood">{p.name}</Link>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-ui text-xs text-ink-soft">
                  <span>{cat?.name ?? "No category"}</span>
                  <span aria-hidden>·</span>
                  <PriceCell id={p.id} name={p.name} price={p.price} />
                  {p.featured && <span className="border border-gold px-1.5 py-0.5 text-ink">Featured</span>}
                  {p.sample && <span className="bg-oxblood px-1.5 py-0.5 text-parchment">SAMPLE</span>}
                  {!hasPhoto(p) && <span className="border border-oxblood/50 px-1.5 py-0.5 text-oxblood">No photo</span>}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2">
                <ActionButton
                  action={() => setProductFlag(p.id, "published", !p.published)}
                  label={p.published ? `Hide ${p.name} from the shop` : `Show ${p.name} in the shop`}
                  className={`label-caps w-20 border px-2 py-1.5 text-[0.6rem] ${p.published ? "border-gold bg-gold/15 text-ink" : "border-ink/30 text-ink-soft"}`}
                >
                  {p.published ? "Live" : "Hidden"}
                </ActionButton>
                <ActionButton
                  action={() => setProductFlag(p.id, "in_stock", !p.in_stock)}
                  label={p.in_stock ? `Mark ${p.name} sold out` : `Mark ${p.name} in stock`}
                  className={`label-caps w-20 border px-2 py-1.5 text-[0.6rem] ${p.in_stock ? "border-ink/30 text-ink" : "border-oxblood/60 text-oxblood"}`}
                >
                  {p.in_stock ? "In stock" : "Sold out"}
                </ActionButton>
              </div>
              <RowMenu id={p.id} name={p.name} href={p.published && cat ? `/${cat.slug}/${p.slug}` : null} />
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="py-10 text-center italic text-ink-soft">No pieces match.</p>}

      {chosen.length > 0 && (
        <BulkBar
          ids={chosen.map((p) => p.id)}
          categories={categories}
          onDone={(message, clear) => {
            setNotice(message);
            if (clear) setSelected(new Set());
          }}
        />
      )}
    </>
  );
}

/** Price shown as text; click to edit in place, Enter to save, Esc to cancel. */
function PriceCell({ id, name, price }: { id: string; name: string; price: number }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(price));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const save = () => {
    const n = Number(value.replace(/[₹,\s]/g, ""));
    if (!Number.isInteger(n) || n < 0) return setError("Whole rupees");
    if (n === price) return setEditing(false);
    start(async () => {
      const r = await setProductPrice(id, n);
      if (r.error) setError(r.error);
      else {
        setError("");
        setEditing(false);
      }
    });
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(String(price));
          setEditing(true);
        }}
        className="border-b border-dashed border-ink/40 text-ink hover:border-oxblood hover:text-oxblood"
        aria-label={`Price of ${name}: ${formatINR(price)}. Click to change`}
      >
        {formatINR(price)}
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      ₹
      <input
        autoFocus
        inputMode="numeric"
        value={value}
        disabled={pending}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          }
          if (e.key === "Escape") setEditing(false);
        }}
        className="w-20 border border-umber bg-parchment px-1.5 py-0.5 text-sm text-ink"
        aria-label={`New price for ${name}`}
      />
      {pending && <span>Saving…</span>}
      {error && <span className="text-oxblood">{error}</span>}
    </span>
  );
}

function RowMenu({ id, name, href }: { id: string; name: string; href: string | null }) {
  return (
    <details className="relative shrink-0">
      <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center border border-ink/20 text-lg hover:border-umber" aria-label={`More actions for ${name}`}>
        ⋯
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-44 border border-gold bg-parchment py-1 shadow-lg [background-image:var(--grain)]">
        <Link href={`/admin/products/${id}`} className="block px-4 py-2 hover:bg-placeholder">Edit</Link>
        <ActionButton action={() => duplicateProduct(id)} className="block w-full px-4 py-2 text-left hover:bg-placeholder">
          Duplicate
        </ActionButton>
        {href && (
          <a href={href} target="_blank" rel="noopener" className="block px-4 py-2 hover:bg-placeholder">View in shop ↗</a>
        )}
      </div>
    </details>
  );
}

/** Actions for the ticked pieces. Sticks to the bottom of the screen while anything is selected. */
function BulkBar({ ids, categories, onDone }: { ids: string[]; categories: Cat[]; onDone: (message: string, clearSelection: boolean) => void }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [panel, setPanel] = useState<"none" | "move" | "price">("none");
  const [moveTo, setMoveTo] = useState(categories[0]?.id ?? "");
  const [priceMode, setPriceMode] = useState<"set" | "percent" | "amount">("percent");
  const [priceValue, setPriceValue] = useState("");
  const [round, setRound] = useState(true);
  const n = ids.length;
  const pieces = `${n} piece${n === 1 ? "" : "s"}`;

  const run = (change: BulkChange, done: string, clear = false) =>
    start(async () => {
      const r = await bulkUpdateProducts(ids, change);
      if (r.error) setMessage(r.error);
      else {
        setMessage(""); // the list shows the confirmation, which stays after the bar closes
        setPanel("none");
        onDone(done, clear);
      }
    });

  const btn = "label-caps border border-parchment/40 px-3 py-2 text-[0.6rem] hover:border-gold hover:text-gold disabled:opacity-40";

  return (
    <div className="surface-dark sticky bottom-0 z-30 -mx-4 mt-6 border-t border-gold px-4 py-3 text-parchment sm:mx-0" role="region" aria-label="Change selected pieces">
      <div className="mb-2 flex items-center justify-between sm:hidden">
        <span className="font-display text-xl">{pieces} selected</span>
        <button type="button" className="label-caps text-[0.6rem] text-parchment/70" onClick={() => onDone("", true)}>Clear</button>
      </div>
      {/* One swipeable row on phones, wrapping on wider screens. */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>button]:shrink-0">
        <span className="mr-2 hidden font-display text-xl sm:inline">{pieces} selected</span>
        <button type="button" disabled={pending} className={btn} onClick={() => run({ kind: "flag", flag: "published", value: true }, `${pieces} now live.`)}>Show</button>
        <button type="button" disabled={pending} className={btn} onClick={() => run({ kind: "flag", flag: "published", value: false }, `${pieces} hidden.`)}>Hide</button>
        <button type="button" disabled={pending} className={btn} onClick={() => run({ kind: "flag", flag: "in_stock", value: true }, `${pieces} in stock.`)}>In stock</button>
        <button type="button" disabled={pending} className={btn} onClick={() => run({ kind: "flag", flag: "in_stock", value: false }, `${pieces} sold out.`)}>Sold out</button>
        <button type="button" disabled={pending} className={btn} onClick={() => run({ kind: "flag", flag: "featured", value: true }, `${pieces} featured.`)}>Feature</button>
        <button type="button" disabled={pending} className={btn} onClick={() => run({ kind: "flag", flag: "featured", value: false }, `${pieces} no longer featured.`)}>Unfeature</button>
        <button type="button" disabled={pending} className={btn} aria-expanded={panel === "move"} onClick={() => setPanel(panel === "move" ? "none" : "move")}>Move to…</button>
        <button type="button" disabled={pending} className={btn} aria-expanded={panel === "price"} onClick={() => setPanel(panel === "price" ? "none" : "price")}>Change price…</button>
        <button
          type="button"
          disabled={pending}
          className={`${btn} border-oxblood text-[#f0b9a8]`}
          onClick={() => window.confirm(`Delete ${pieces} permanently? This cannot be undone.`) && run({ kind: "delete" }, `${pieces} deleted.`, true)}
        >
          Delete
        </button>
        <button type="button" className="label-caps ml-auto hidden text-[0.6rem] text-parchment/70 hover:text-gold sm:inline" onClick={() => onDone("", true)}>Clear</button>
      </div>

      {panel === "move" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className="field w-auto text-ink" aria-label="Move to category">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button type="button" disabled={pending} className="btn-gold px-4" onClick={() => run({ kind: "category", categoryId: moveTo }, `${pieces} moved to ${categories.find((c) => c.id === moveTo)?.name}.`)}>
            Move
          </button>
        </div>
      )}

      {panel === "price" && (
        <form
          className="mt-3 flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Number(priceValue);
            if (!priceValue.trim() || !Number.isFinite(v)) return setMessage("Enter a number.");
            const what = priceMode === "set" ? `set to ₹${v}` : priceMode === "percent" ? `${v >= 0 ? "raised" : "lowered"} by ${Math.abs(v)}%` : `${v >= 0 ? "raised" : "lowered"} by ₹${Math.abs(v)}`;
            run({ kind: "price", mode: priceMode, value: v, roundTo10: round }, `Prices of ${pieces} ${what}.`);
          }}
        >
          <select value={priceMode} onChange={(e) => setPriceMode(e.target.value as typeof priceMode)} className="field w-auto text-ink" aria-label="How to change the price">
            <option value="percent">Change by %</option>
            <option value="amount">Change by ₹</option>
            <option value="set">Set every price to ₹</option>
          </select>
          <input
            value={priceValue}
            onChange={(e) => setPriceValue(e.target.value)}
            inputMode="decimal"
            placeholder={priceMode === "set" ? "1290" : priceMode === "percent" ? "10 or -15" : "100 or -50"}
            className="field w-32 text-ink"
            aria-label="Amount"
          />
          <label className="flex items-center gap-2 font-ui text-xs">
            <input type="checkbox" checked={round} onChange={(e) => setRound(e.target.checked)} className="h-4 w-4" />
            Round to nearest ₹10
          </label>
          <button type="submit" disabled={pending} className="btn-gold px-4">Apply</button>
        </form>
      )}

      <p aria-live="polite" className="mt-2 min-h-[1.25rem] font-ui text-xs text-gold">{pending ? "Working…" : message}</p>
    </div>
  );
}
