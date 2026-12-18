"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveProduct, type FormState } from "@/lib/admin/actions";
import type { ProductRow } from "@/lib/catalog-db";
import { slugify, type Variant } from "@/lib/catalog-types";
import { Check, Field, Panel } from "./Fields";
import { ImageListField, SingleImageField } from "./ImageUpload";

type CategoryOption = { id: string; name: string; slug: string };

export default function ProductForm({
  product,
  categories,
  justCreated,
  initialCategoryId,
  addedName,
}: {
  product: ProductRow | null;
  categories: CategoryOption[];
  justCreated?: boolean;
  initialCategoryId?: string;
  /** Name of the piece just added with "Save & add another". */
  addedName?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [categoryId, setCategoryId] = useState(
    product?.category_id ?? (categories.some((c) => c.id === initialCategoryId) ? initialCategoryId! : categories[0]?.id ?? ""),
  );
  const [variants, setVariants] = useState<Variant[]>(product?.variants ?? []);
  const fe = state.fieldErrors ?? {};
  const categorySlug = categories.find((c) => c.id === categoryId)?.slug;
  const folder = `products/${product?.id ?? "new"}`;
  const form = useRef<HTMLFormElement>(null);
  const next = useRef<"stay" | "another">("stay");
  const [dirty, setDirty] = useState(false);

  // A successful save clears the "unsaved changes" state.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.saved) setDirty(false);
    else if (state.error || state.fieldErrors) setDirty(true);
  }

  // Warn before closing the tab or reloading with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Ctrl+S / Cmd+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        form.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (categories.length === 0) {
    return (
      <p className="border border-gold p-6 italic">
        Create a category first. <Link href="/admin/categories/new" className="link-quiet not-italic">New category</Link>
      </p>
    );
  }

  return (
    <form
      // Submit by hand rather than via the action prop: React resets the form after an action,
      // which would wipe the owner's edits when a save fails validation.
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (next.current === "another") fd.set("next", "another");
        next.current = "stay";
        setDirty(false);
        startTransition(() => action(fd));
      }}
      onChange={() => setDirty(true)}
      // Photo, size and reorder buttons change the piece without a change event.
      onClick={(e) => (e.target as HTMLElement).closest('button[type="button"]') && setDirty(true)}
      className="space-y-8"
    >
      {addedName && !dirty && (
        <p className="border border-gold bg-gold/10 px-4 py-3">Added “{addedName}”. Fill in the next one.</p>
      )}
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />

      <Panel title="Photos">
        <p className="font-ui text-xs text-ink-soft">
          Same light, background and crop for every product keeps the shop looking elite. The first photo is used on cards and in the catalogue; the second shows on hover.
        </p>
        <ImageListField name="images" folder={folder} initial={product?.images ?? []} defaultAlt={name} />
        <SingleImageField
          name="feature_image"
          label="Feature photo (optional)"
          hint="A wide 3:2 crop, 1800 × 1200 or larger, used when this piece is featured across both catalogue columns. Without it, the main photo is cropped."
          ratio="3 / 2"
          folder={folder}
          initial={product?.feature_image ?? null}
          defaultAlt={name}
        />
      </Panel>

      <Panel title="The piece">
        <Field label="Name" name="name" error={fe.name}>
          <input
            id="f-name"
            name="name"
            className="field"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            required
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" name="category_id" error={fe.category_id}>
            <select id="f-category_id" name="category_id" className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Price (₹)" name="price" error={fe.price} hint="Whole rupees, tax included">
            <input id="f-price" name="price" inputMode="numeric" className="field" defaultValue={product?.price ?? ""} required />
          </Field>
        </div>
        <Field label="URL name" name="slug" error={fe.slug} hint={`Shop address: /${categorySlug ?? "category"}/${slug || "…"}`}>
          <input
            id="f-slug"
            name="slug"
            className="field font-ui text-base"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
          />
        </Field>
      </Panel>

      <Panel title="Words">
        <Field label="Catalogue description" name="description" hint="Two short lines for the category catalogue.">
          <textarea id="f-description" name="description" rows={2} className="field" defaultValue={product?.description ?? ""} />
        </Field>
        <Field label="Story" name="story" hint="A short paragraph for the product page.">
          <textarea id="f-story" name="story" rows={4} className="field" defaultValue={product?.story ?? ""} />
        </Field>
      </Panel>

      <Panel title="Details">
        <Field label="Material and plating" name="material">
          <input id="f-material" name="material" className="field" defaultValue={product?.material ?? "Brass base, gold plating, anti-tarnish lacquer"} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Size or length" name="size">
            <input id="f-size" name="size" className="field" defaultValue={product?.details?.size ?? ""} />
          </Field>
          <Field label="Weight" name="weight">
            <input id="f-weight" name="weight" className="field" defaultValue={product?.details?.weight ?? ""} />
          </Field>
        </div>
        <Field label="Care note" name="care">
          <input id="f-care" name="care" className="field" defaultValue={product?.details?.care ?? "Keep away from water and perfume. Store in the pouch provided."} />
        </Field>
      </Panel>

      <Panel title="Sizes and stock" aside={<span className="font-ui text-xs text-ink-soft">Only where needed, e.g. bangle sizes</span>}>
        {variants.length > 0 && (
          <Field label="Option name" name="variant_label">
            <input id="f-variant_label" name="variant_label" className="field max-w-xs" defaultValue={product?.variant_label ?? "Size"} />
          </Field>
        )}
        <ul className="space-y-2">
          {variants.map((v, i) => (
            <li key={i} className="flex flex-wrap items-center gap-3">
              <input
                className="field w-32"
                placeholder="e.g. 2.6"
                aria-label={`Option ${i + 1} label`}
                value={v.label}
                onChange={(e) => setVariants((l) => l.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))}
              />
              <label className="flex items-center gap-2 font-ui text-xs text-ink-soft">
                In stock
                <input
                  type="number"
                  min={0}
                  className="field w-24"
                  aria-label={`Option ${i + 1} stock`}
                  value={v.stock}
                  onChange={(e) => setVariants((l) => l.map((x, k) => (k === i ? { ...x, stock: Number(e.target.value) } : x)))}
                />
              </label>
              <button type="button" className="label-caps link-quiet text-oxblood" onClick={() => setVariants((l) => l.filter((_, k) => k !== i))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn-gold px-4 text-ink" onClick={() => setVariants((l) => [...l, { label: "", stock: 1 }])}>
          Add a size
        </button>
      </Panel>

      <Panel title="Visibility">
        <Check name="published" label="Show in the shop" defaultChecked={product?.published ?? true} hint="Untick to hide the piece without deleting it." />
        <Check name="in_stock" label="In stock" defaultChecked={product?.in_stock ?? true} hint="Untick to show it as sold out." />
        <Check name="featured" label="Featured" defaultChecked={product?.featured ?? false} hint="Shown first on the home page and across both catalogue columns." />
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-4 border-t border-gold bg-parchment px-4 py-4 [background-image:var(--grain)] sm:mx-0">
        <button type="submit" className="btn-solid" disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Create product"}
        </button>
        {!product && (
          <button type="submit" className="btn-gold text-ink" disabled={pending} onClick={() => (next.current = "another")}>
            Save &amp; add another
          </button>
        )}
        <span aria-live="polite" className="text-base italic">
          {state.error ? (
            <span className="text-oxblood not-italic">{state.error}</span>
          ) : dirty ? (
            <span className="not-italic text-ink-soft">Unsaved changes · Ctrl+S saves</span>
          ) : state.saved || justCreated ? (
            "Saved. The shop is updated."
          ) : (
            ""
          )}
        </span>
      </div>
    </form>
  );
}
