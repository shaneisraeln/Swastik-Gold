"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { imageFiles, PHOTO_ACCEPT, uploadPhoto } from "@/components/admin/ImageUpload";
import { bulkUpdateProducts, importProducts } from "@/lib/admin/actions";
import { parseTable, previewRows, TEMPLATE_ROWS, toCsv, type ImportResult, type PreviewRow, type ProductInput } from "@/lib/admin/sheet";
import { formatINR } from "@/lib/site";

type Cat = { id: string; name: string; slug: string };

export default function BulkAdd({ categories, initialTab, photoPrefix }: { categories: Cat[]; initialTab: "photos" | "sheet"; photoPrefix: string }) {
  const [tab, setTab] = useState(initialTab);
  return (
    <>
      <div role="tablist" aria-label="How to add" className="mb-6 grid grid-cols-2 border border-gold">
        {(
          [
            ["photos", "From photos", "Drop in photos, name and price each piece"],
            ["sheet", "From a spreadsheet", "Excel or Google Sheets, also for bulk price updates"],
          ] as const
        ).map(([key, label, hint]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-4 py-4 text-left ${tab === key ? "bg-umber text-parchment" : "hover:bg-placeholder/60"}`}
          >
            <span className="font-display block text-2xl">{label}</span>
            <span className={`font-ui block text-xs ${tab === key ? "text-parchment/75" : "text-ink-soft"}`}>{hint}</span>
          </button>
        ))}
      </div>
      {tab === "photos" ? <FromPhotos categories={categories} /> : <FromSheet categories={categories} photoPrefix={photoPrefix} />}
    </>
  );
}

// ───────────────────────── From photos ─────────────────────────

type Photo = { key: string; file: File; preview: string; url?: string; error?: string };
type Draft = { key: string; name: string; price: string; categoryId: string; photos: Photo[] };

// Camera and messaging app names carry no product name.
const GENERIC = /^(img|dsc|dscn|dscf|pxl|photo|image|whatsapp image|screenshot|dcim|snapchat|signal|mvimg)(?=[\s_-]|\d|$)/i;
// A photo number after a separator: "jhumka-1", "jhumka_02", "jhumka (3)".
const PHOTO_NUMBER = /(?:[\s_-]+\d{1,3}|\s*\(\d{1,3}\))$/;

function nameFromFile(file: File, stripNumber: boolean) {
  let stem = file.name.replace(/\.[^.]+$/, "");
  if (GENERIC.test(stem)) return "";
  if (stripNumber) stem = stem.replace(PHOTO_NUMBER, "");
  return stem
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** "kada-1.jpg" and "kada-2.jpg" share the key "kada"; camera names never group. */
function groupKey(file: File) {
  const stem = file.name.replace(/\.[^.]+$/, "").toLowerCase();
  if (GENERIC.test(stem)) return `__${file.name}`;
  return stem.replace(PHOTO_NUMBER, "") || `__${file.name}`;
}

const validPrice = (s: string) => /^\d+$/.test(s.replace(/[₹,\s]/g, ""));
const toPrice = (s: string) => Number(s.replace(/[₹,\s]/g, ""));

function FromPhotos({ categories }: { categories: Cat[] }) {
  const [categoryId, setCategoryId] = useState(categories[0].id);
  const [price, setPrice] = useState("");
  const [live, setLive] = useState(false);
  const [group, setGroup] = useState(true);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const previews = useRef<string[]>([]);

  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const updatePhoto = (key: string, patch: Partial<Photo>) =>
    setDrafts((ds) => ds.map((d) => ({ ...d, photos: d.photos.map((p) => (p.key === key ? { ...p, ...patch } : p)) })));

  const addFiles = (files: File[]) => {
    if (!files.length) return;
    setResult(null);
    const photos: Photo[] = files.map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      return { key: crypto.randomUUID(), file, preview };
    });
    const next: Draft[] = [];
    const byGroup = new Map<string, Draft>();
    photos.forEach((photo) => {
      const k = group ? groupKey(photo.file) : photo.key;
      const existing = byGroup.get(k);
      if (existing) existing.photos.push(photo);
      else {
        const d: Draft = { key: photo.key, name: nameFromFile(photo.file, group), price, categoryId, photos: [photo] };
        byGroup.set(k, d);
        next.push(d);
      }
    });
    setDrafts((ds) => [...ds, ...next]);
    // Upload one after another in the background, so a phone on mobile data is not swamped.
    photos.forEach((photo) => {
      queue.current = queue.current.then(async () => {
        try {
          const url = await uploadPhoto(photo.file, "products/bulk");
          updatePhoto(photo.key, { url });
        } catch (e) {
          updatePhoto(photo.key, { error: e instanceof Error ? e.message : "Upload failed" });
        }
      });
    });
  };

  const all = drafts.flatMap((d) => d.photos);
  const uploaded = all.filter((p) => p.url).length;
  const failed = all.filter((p) => p.error).length;
  const uploading = all.length - uploaded - failed;
  const problems = drafts.filter((d) => !d.name.trim() || !validPrice(d.price)).length;

  const setDraft = (key: string, patch: Partial<Draft>) => setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...patch } : d)));

  const create = () =>
    start(async () => {
      const inputs: ProductInput[] = drafts.map((d) => ({
        name: d.name.trim(),
        price: toPrice(d.price),
        category_id: d.categoryId,
        published: live,
        images: d.photos.filter((p) => p.url).map((p) => ({ src: p.url!, alt: d.name.trim() })),
      }));
      const r = await importProducts(inputs, { onDuplicate: "new" });
      setResult(r);
      if (r.created) setDrafts([]);
    });

  if (result && drafts.length === 0) return <ResultPanel result={result} hidden={!live} onMore={() => setResult(null)} />;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 border border-gold/60 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="label-caps mb-2 block">Category</span>
          <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label-caps mb-2 block">Starting price (₹)</span>
          <input className="field" inputMode="numeric" placeholder="e.g. 1290" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="block">
          <span className="label-caps mb-2 block">Add them as</span>
          <select className="field" value={live ? "live" : "hidden"} onChange={(e) => setLive(e.target.value === "live")}>
            <option value="hidden">Hidden (review first)</option>
            <option value="live">Live in the shop</option>
          </select>
        </label>
        <label className="block">
          <span className="label-caps mb-2 block">Photos per piece</span>
          <select className="field" value={group ? "group" : "one"} onChange={(e) => setGroup(e.target.value === "group")}>
            <option value="group">Group by file name</option>
            <option value="one">One photo = one piece</option>
          </select>
        </label>
        <p className="font-ui text-xs text-ink-soft sm:col-span-2 lg:col-span-4">
          The category and price apply to photos you add next. Group by file name puts <i>jhumka-1.jpg</i> and <i>jhumka-2.jpg</i> into one piece called “Jhumka”.
          Camera names like IMG_2041 stay separate and are left unnamed.
        </p>
      </section>

      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(imageFiles(e.dataTransfer.files));
        }}
        className={`flex w-full flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-12 text-center ${dragging ? "border-umber bg-placeholder" : "border-gold bg-placeholder/40 hover:bg-placeholder/70"}`}
      >
        <span className="font-display text-5xl text-gold">+</span>
        <span className="font-display text-2xl">Choose photos, or drop them here</span>
        <span className="font-ui text-xs text-ink-soft">Any number at once · large phone photos are shrunk before upload</span>
      </button>
      <input
        ref={input}
        type="file"
        multiple
        accept={PHOTO_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const files = imageFiles(e.target.files);
          e.target.value = "";
          addFiles(files);
        }}
      />

      {drafts.length > 0 && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-3xl">{drafts.length} pieces</h2>
            <p className="font-ui text-xs text-ink-soft" aria-live="polite">
              {uploading > 0 ? `Uploading photos… ${uploaded} of ${all.length}` : `${uploaded} photos uploaded`}
              {failed > 0 && <span className="text-oxblood"> · {failed} failed</span>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-ui text-xs">
            <span className="text-ink-soft">Set every price to</span>
            <input className="field min-h-0 w-28 py-1.5 text-base" inputMode="numeric" placeholder="₹" id="all-price" />
            <button
              type="button"
              className="btn-gold min-h-0 px-3 py-1.5 text-ink"
              onClick={() => {
                const v = (document.getElementById("all-price") as HTMLInputElement).value;
                if (validPrice(v)) setDrafts((ds) => ds.map((d) => ({ ...d, price: v })));
              }}
            >
              Apply
            </button>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {drafts.map((d, i) => {
              const nameMissing = !d.name.trim();
              const priceBad = !validPrice(d.price);
              return (
                <li key={d.key} className="border border-gold/60 bg-parchment p-3 [background-image:var(--grain)]">
                  <div className="flex gap-2 overflow-x-auto">
                    {d.photos.map((p) => (
                      <div key={p.key} className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden bg-placeholder">
                        {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file not yet uploaded */}
                        <img src={p.preview} alt="" className="h-full w-full object-cover" />
                        <span className={`absolute inset-x-0 bottom-0 px-1 py-0.5 text-center font-ui text-[10px] ${p.error ? "bg-oxblood text-parchment" : p.url ? "bg-umber/70 text-parchment" : "bg-parchment/80"}`}>
                          {p.error ? "Failed" : p.url ? "✓" : "Uploading…"}
                        </span>
                      </div>
                    ))}
                  </div>
                  {d.photos.some((p) => p.error) && <p className="mt-1 font-ui text-xs text-oxblood">{d.photos.find((p) => p.error)?.error}</p>}
                  <label className="mt-3 block">
                    <span className="sr-only">Name</span>
                    <input
                      className={`field min-h-0 py-2 ${nameMissing ? "border-oxblood/60" : ""}`}
                      placeholder="Name this piece"
                      value={d.name}
                      onChange={(e) => setDraft(d.key, { name: e.target.value })}
                      aria-label={`Name for piece ${i + 1}`}
                    />
                  </label>
                  <div className="mt-2 grid grid-cols-[7rem_1fr] gap-2">
                    <input
                      className={`field min-h-0 py-2 ${priceBad ? "border-oxblood/60" : ""}`}
                      inputMode="numeric"
                      placeholder="₹ price"
                      value={d.price}
                      onChange={(e) => setDraft(d.key, { price: e.target.value })}
                      aria-label={`Price for piece ${i + 1}`}
                    />
                    <select className="field min-h-0 py-2 text-base" value={d.categoryId} onChange={(e) => setDraft(d.key, { categoryId: e.target.value })} aria-label={`Category for piece ${i + 1}`}>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-2 flex justify-between font-ui text-xs">
                    {i > 0 ? (
                      <button
                        type="button"
                        className="link-quiet"
                        onClick={() =>
                          setDrafts((ds) => {
                            const next = ds.slice();
                            next[i - 1] = { ...next[i - 1], photos: [...next[i - 1].photos, ...d.photos] };
                            next.splice(i, 1);
                            return next;
                          })
                        }
                      >
                        Join with the piece before
                      </button>
                    ) : (
                      <span />
                    )}
                    <button type="button" className="link-quiet text-oxblood" onClick={() => setDrafts((ds) => ds.filter((x) => x.key !== d.key))}>
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-4 border-t border-gold bg-parchment px-4 py-4 [background-image:var(--grain)] sm:mx-0">
            <button type="button" className="btn-solid" disabled={pending || uploading > 0 || problems > 0} onClick={create}>
              {pending ? "Adding…" : `Add ${drafts.length} piece${drafts.length === 1 ? "" : "s"}${live ? "" : " as hidden"}`}
            </button>
            <span className="text-base italic" aria-live="polite">
              {uploading > 0
                ? "Waiting for photos to finish uploading."
                : problems > 0
                  ? <span className="not-italic text-oxblood">{problems} piece{problems === 1 ? " needs" : "s need"} a name and a whole-rupee price.</span>
                  : result?.errors.length
                    ? <span className="not-italic text-oxblood">{result.errors.join(" ")}</span>
                    : "Descriptions can be added later; the Overview lists pieces without one."}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

// ───────────────────────── From a spreadsheet ─────────────────────────

function download(name: string, csv: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function FromSheet({ categories, photoPrefix }: { categories: Cat[]; photoPrefix: string }) {
  const [text, setText] = useState("");
  const [fileError, setFileError] = useState("");
  const [mode, setMode] = useState<"skip" | "update" | "new">("skip");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();

  const table = text.trim() ? parseTable(text) : [];
  const { rows, missingColumns, unknownColumns } = table.length ? previewRows(table, categories, photoPrefix) : { rows: [] as PreviewRow[], missingColumns: [], unknownColumns: [] };
  const ready = rows.filter((r) => r.input);
  const bad = rows.filter((r) => !r.input);

  const readFile = async (file: File | undefined) => {
    setFileError("");
    setResult(null);
    if (!file) return;
    if (/\.(xlsx?|numbers|ods)$/i.test(file.name)) {
      setFileError("Save the sheet as CSV first: in Excel, File → Save As → “CSV UTF-8”; in Google Sheets, File → Download → CSV.");
      return;
    }
    setText(await file.text());
  };

  if (result) return <ResultPanel result={result} hidden={false} onMore={() => { setResult(null); setText(""); }} />;

  return (
    <div className="space-y-6">
      <ol className="grid gap-4 lg:grid-cols-3">
        <li className="border border-gold/60 p-5">
          <p className="label-caps text-ink-soft">Step 1</p>
          <p className="font-display mt-1 text-2xl">Get the template</p>
          <p className="mt-2 font-ui text-xs text-ink-soft">
            Name, Category and Price are required. Category must match one of yours: {categories.map((c) => c.name).join(", ")}.
            Live, In stock and Featured take yes or no.
          </p>
          <button type="button" className="btn-gold mt-4 px-4 text-ink" onClick={() => download("swastik-gold-template.csv", toCsv(TEMPLATE_ROWS))}>
            Download template
          </button>
          <p className="mt-3 font-ui text-xs text-ink-soft">
            To change prices or stock of existing pieces, download them from{" "}
            <Link href="/admin/products" className="link-quiet">Products</Link> (“Download as a spreadsheet”), edit, and import with “Update”.
          </p>
        </li>
        <li className="border border-gold/60 p-5 lg:col-span-2">
          <p className="label-caps text-ink-soft">Step 2</p>
          <p className="font-display mt-1 text-2xl">Choose the file, or paste the rows</p>
          <input type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" className="mt-3 block w-full font-ui text-sm" onChange={(e) => readFile(e.target.files?.[0])} aria-label="Spreadsheet file (CSV)" />
          {fileError && <p role="alert" className="mt-2 font-ui text-xs text-oxblood">{fileError}</p>}
          <textarea
            className="field mt-3 min-h-32 font-ui text-sm"
            placeholder="…or copy the cells in Excel or Google Sheets (with the header row) and paste them here"
            value={text}
            onChange={(e) => {
              setResult(null);
              setText(e.target.value);
            }}
            aria-label="Pasted rows"
          />
        </li>
      </ol>

      {table.length > 0 && (
        <section className="space-y-4">
          {missingColumns.length > 0 && (
            <p role="alert" className="border border-oxblood/50 p-4 text-oxblood">
              The first row must be the header. Missing column{missingColumns.length > 1 ? "s" : ""}: {missingColumns.join(", ")}.
            </p>
          )}
          {unknownColumns.length > 0 && <p className="font-ui text-xs text-ink-soft">Ignored columns: {unknownColumns.join(", ")}.</p>}

          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <h2 className="font-display text-3xl">Check before importing</h2>
            <p className="text-lg">
              <span className="text-ink">{ready.length} ready</span>
              {bad.length > 0 && <span className="text-oxblood"> · {bad.length} with problems (will be left out)</span>}
            </p>
          </div>

          <div className="max-h-[28rem] overflow-auto border border-gold/60">
            <table className="w-full font-ui text-sm">
              <thead className="sticky top-0 bg-umber text-left text-parchment">
                <tr>
                  <th className="px-3 py-2 font-normal">Row</th>
                  <th className="px-3 py-2 font-normal">Name</th>
                  <th className="px-3 py-2 font-normal">Category</th>
                  <th className="px-3 py-2 font-normal">Price</th>
                  <th className="px-3 py-2 font-normal">Check</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.line} className={`border-t border-gold/30 ${r.input ? "" : "bg-oxblood/5"}`}>
                    <td className="px-3 py-2 text-ink-soft">{r.line}</td>
                    <td className="px-3 py-2">{r.input?.name ?? table[r.line - 1]?.[0]}</td>
                    <td className="px-3 py-2">{r.categoryName}</td>
                    <td className="px-3 py-2">{r.input ? formatINR(r.input.price) : ""}</td>
                    <td className={`px-3 py-2 ${r.input ? "text-ink-soft" : "text-oxblood"}`}>{r.input ? "OK" : r.errors.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <fieldset className="space-y-2 border border-gold/60 p-5">
            <legend className="label-caps px-2">If a piece is already in the shop</legend>
            <p className="font-ui text-xs text-ink-soft">Matched by URL name, or by name when there is no URL name column, within the same category.</p>
            {(
              [
                ["skip", "Leave it as it is", "Only new pieces are added."],
                ["update", "Update it from the sheet", "Changes name, price and any other column you filled in. Empty cells keep the current value."],
                ["new", "Add it again as a separate piece", "Gets a numbered URL, e.g. rajwadi-kada-2."],
              ] as const
            ).map(([value, label, hint]) => (
              <label key={value} className="flex cursor-pointer items-start gap-3">
                <input type="radio" name="dup" checked={mode === value} onChange={() => setMode(value)} className="mt-1.5 h-4 w-4 accent-[#1C140D]" />
                <span>
                  <span className="block text-lg">{label}</span>
                  <span className="block font-ui text-xs text-ink-soft">{hint}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-4 border-t border-gold bg-parchment px-4 py-4 [background-image:var(--grain)] sm:mx-0">
            <button
              type="button"
              className="btn-solid"
              disabled={pending || ready.length === 0 || missingColumns.length > 0}
              onClick={() => start(async () => setResult(await importProducts(ready.map((r) => r.input!), { onDuplicate: mode })))}
            >
              {pending ? "Importing…" : `Import ${ready.length} row${ready.length === 1 ? "" : "s"}`}
            </button>
            {bad.length > 0 && <span className="font-ui text-xs text-oxblood">Rows with problems are left out. Fix them in the sheet and import again.</span>}
          </div>
        </section>
      )}
    </div>
  );
}

// ───────────────────────── Result ─────────────────────────

function ResultPanel({ result, hidden, onMore }: { result: ImportResult; hidden: boolean; onMore: () => void }) {
  const [shown, setShown] = useState(false);
  const [pending, start] = useTransition();
  const ok = result.created + result.updated;
  return (
    <section className="border border-gold p-6 sm:p-8" aria-live="polite">
      <h2 className="font-display text-4xl">{ok ? "Done" : "Nothing was added"}</h2>
      <ul className="mt-4 space-y-1 text-lg">
        {result.created > 0 && <li>{result.created} new piece{result.created === 1 ? "" : "s"} added{hidden && !shown ? " as hidden" : ""}.</li>}
        {result.updated > 0 && <li>{result.updated} piece{result.updated === 1 ? "" : "s"} updated.</li>}
        {result.skipped.length > 0 && <li className="text-ink-soft">{result.skipped.length} left as they were: {result.skipped.slice(0, 8).join(", ")}{result.skipped.length > 8 ? "…" : ""}</li>}
        {result.errors.map((e) => (
          <li key={e} className="text-oxblood">{e}</li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        {hidden && result.ids.length > 0 && !shown && (
          <button
            type="button"
            className="btn-solid"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await bulkUpdateProducts(result.ids, { kind: "flag", flag: "published", value: true });
                if (!r.error) setShown(true);
              })
            }
          >
            {pending ? "Working…" : "Show them all in the shop now"}
          </button>
        )}
        {shown && <p className="self-center text-lg">They are live in the shop.</p>}
        <Link href={hidden && !shown ? "/admin/products?status=hidden" : "/admin/products"} className="btn-gold text-ink">Review in Products</Link>
        <button type="button" className="btn-gold text-ink" onClick={onMore}>Add more</button>
      </div>
    </section>
  );
}
