"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { serverClient } from "@/lib/supabase/server";
import { supabaseConfigured, supabaseUrl } from "@/lib/supabase/config";
import { CATALOG_TAG } from "@/lib/catalog";
import { slugify, type ImageRef, type Variant } from "@/lib/catalog-types";
import { requireAdminAction } from "./auth";
import type { ImportResult, ProductInput } from "./sheet";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; saved?: boolean; email?: string };

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const bool = (fd: FormData, key: string) => fd.get(key) === "on" || fd.get(key) === "true";

function json<T>(fd: FormData, key: string, fallback: T): T {
  try {
    const raw = fd.get(key);
    return raw ? (JSON.parse(String(raw)) as T) : fallback;
  } catch {
    return fallback;
  }
}

function cleanImage(v: unknown): ImageRef {
  const o = (v ?? {}) as Partial<ImageRef>;
  const src = typeof o.src === "string" && /^(https?:\/\/|\/)/.test(o.src) ? o.src : null;
  return { src, alt: typeof o.alt === "string" ? o.alt.trim().slice(0, 300) : "" };
}

function dbError(message: string, code?: string): FormState {
  if (code === "23505") return { error: "That URL name (slug) is already used. Choose another." };
  if (code === "23503") return { error: "This category still has products. Move or delete them first." };
  if (code === "42501") return { error: "You are not allowed to make this change." };
  return { error: `Could not save: ${message}` };
}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Slugs that would clash with the shop's own pages.
const RESERVED = new Set([
  "admin", "api", "collection", "wishlist", "checkout", "order", "account", "about", "care-guide",
  "shipping-and-returns", "contact", "privacy", "style-guide", "sitemap", "robots",
]);

// ───────────────────────── Auth ─────────────────────────

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { error: "Supabase is not configured yet." };
  const email = str(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };
  const supabase = await serverClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "That email and password do not match.", email };
  redirect("/admin");
}

export async function signOut() {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ───────────────────────── Products ─────────────────────────

export async function saveProduct(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdminAction();
  if (fd.has("uploading")) return { error: "A photo is still uploading. Save again once it has finished." };
  const id = str(fd, "id");
  const name = str(fd, "name");
  const slug = str(fd, "slug") || slugify(name);
  const priceRaw = str(fd, "price").replace(/[,₹\s]/g, "");
  const price = Number(priceRaw);
  const categoryId = str(fd, "category_id");

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Name is required.";
  if (!SLUG_RE.test(slug)) fieldErrors.slug = "Use lowercase letters, numbers and single hyphens.";
  if (!priceRaw || !Number.isInteger(price) || price < 0) fieldErrors.price = "Price must be a whole number of rupees.";
  if (!categoryId) fieldErrors.category_id = "Choose a category.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const variants = json<Variant[]>(fd, "variants", [])
    .map((v) => ({ label: String(v.label ?? "").trim(), stock: Math.max(0, Math.floor(Number(v.stock) || 0)) }))
    .filter((v) => v.label);
  const images = json<ImageRef[]>(fd, "images", []).map(cleanImage).filter((i) => i.src);
  const featureRaw = cleanImage(json<ImageRef | null>(fd, "feature_image", null));

  const row = {
    name,
    slug,
    price,
    category_id: categoryId,
    story: str(fd, "story"),
    description: str(fd, "description"),
    material: str(fd, "material"),
    details: { size: str(fd, "size"), weight: str(fd, "weight"), care: str(fd, "care") },
    variant_label: variants.length ? str(fd, "variant_label") || "Size" : null,
    variants,
    images,
    feature_image: featureRaw.src ? featureRaw : null,
    in_stock: bool(fd, "in_stock"),
    featured: bool(fd, "featured"),
    published: bool(fd, "published"),
    sample: false,
  };

  const result = id
    ? await supabase.from("products").update(row).eq("id", id).select("id").single()
    : await supabase.from("products").insert(row).select("id").single();
  if (result.error) return dbError(result.error.message, result.error.code);

  updateTag(CATALOG_TAG);
  if (!id && fd.get("next") === "another") {
    redirect(`/admin/products/new?category=${categoryId}&added=${encodeURIComponent(name)}&t=${Date.now()}`);
  }
  if (!id) redirect(`/admin/products/${result.data.id}?created=1`);
  return { saved: true };
}

export async function deleteProduct(id: string) {
  const { supabase } = await requireAdminAction();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CATALOG_TAG);
  redirect("/admin/products");
}

export async function setProductFlag(id: string, flag: "published" | "in_stock", value: boolean) {
  const { supabase } = await requireAdminAction();
  const { error } = await supabase.from("products").update({ [flag]: value }).eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CATALOG_TAG);
}

// ───────────────────────── Categories ─────────────────────────

export async function saveCategory(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdminAction();
  if (fd.has("uploading")) return { error: "A photo is still uploading. Save again once it has finished." };
  const id = str(fd, "id");
  const name = str(fd, "name");
  const slug = str(fd, "slug") || slugify(name);

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Name is required.";
  if (!SLUG_RE.test(slug)) fieldErrors.slug = "Use lowercase letters, numbers and single hyphens.";
  else if (RESERVED.has(slug)) fieldErrors.slug = "This URL is used by another page of the shop.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const row: Record<string, unknown> = {
    name,
    slug,
    intro: str(fd, "intro"),
    catalogue_intro: str(fd, "catalogue_intro"),
    banner: cleanImage(json(fd, "banner", null)),
    home_mobile: cleanImage(json(fd, "home_mobile", null)),
    home_desktop: cleanImage(json(fd, "home_desktop", null)),
    published: bool(fd, "published"),
  };

  if (!id) {
    // New categories go to the end of the menu.
    const { data: last } = await supabase.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    row.sort_order = (last?.sort_order ?? 0) + 1;
  }

  const result = id
    ? await supabase.from("categories").update(row).eq("id", id).select("id").single()
    : await supabase.from("categories").insert(row).select("id").single();
  if (result.error) return dbError(result.error.message, result.error.code);

  updateTag(CATALOG_TAG);
  if (!id) redirect(`/admin/categories/${result.data.id}?created=1`);
  return { saved: true };
}

export async function deleteCategory(id: string): Promise<FormState> {
  const { supabase } = await requireAdminAction();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) return dbError(error.message, error.code);
  updateTag(CATALOG_TAG);
  redirect("/admin/categories");
}

/** Move a category one place up or down in the menu and home page order. */
export async function moveCategory(id: string, direction: "up" | "down") {
  const { supabase } = await requireAdminAction();
  const { data, error } = await supabase.from("categories").select("id, sort_order").order("sort_order").order("name");
  if (error || !data) throw new Error(error?.message ?? "Could not load categories");
  const i = data.findIndex((c) => c.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= data.length) return;
  const order = data.map((c) => c.id);
  [order[i], order[j]] = [order[j], order[i]];
  // Renumber everything so ties from older data can't stick.
  const results = await Promise.all(order.map((cid, n) => supabase.from("categories").update({ sort_order: n + 1 }).eq("id", cid)));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  updateTag(CATALOG_TAG);
}

/** Inline price edit from the product list. */
export async function setProductPrice(id: string, price: number): Promise<{ error?: string }> {
  const { supabase } = await requireAdminAction();
  if (!Number.isInteger(price) || price < 0 || price > 10_000_000) return { error: "Price must be a whole number of rupees." };
  const { error } = await supabase.from("products").update({ price }).eq("id", id);
  if (error) return { error: error.message };
  updateTag(CATALOG_TAG);
  return {};
}

/** Copies a piece (hidden, without its URL name) and opens the copy. */
export async function duplicateProduct(id: string) {
  const { supabase } = await requireAdminAction();
  const { data, error } = await supabase.from("products").select("*").eq("id", id).single();
  if (error || !data) throw new Error(error?.message ?? "Product not found");
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = data;
  void _id; void _c; void _u;
  const taken = await takenSlugs(supabase, [rest.category_id]);
  const name = `${rest.name} (copy)`;
  const slug = uniqueSlug(slugify(name), taken.get(rest.category_id)!);
  const ins = await supabase.from("products").insert({ ...rest, name, slug, published: false, sample: false }).select("id").single();
  if (ins.error) throw new Error(ins.error.message);
  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${ins.data.id}?copied=1`);
}

const MAX_BULK = 1000;
const PHOTO_PREFIX = `${supabaseUrl}/storage/v1/object/public/`;
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export type BulkChange =
  | { kind: "flag"; flag: "published" | "in_stock" | "featured"; value: boolean }
  | { kind: "category"; categoryId: string }
  | { kind: "price"; mode: "set" | "percent" | "amount"; value: number; roundTo10: boolean }
  | { kind: "delete" };

/** Applies one change to many products at once (selection in the product list). */
export async function bulkUpdateProducts(ids: string[], change: BulkChange): Promise<{ error?: string; count?: number }> {
  const { supabase } = await requireAdminAction();
  ids = Array.from(new Set(ids)).filter(isUuid);
  if (!ids.length) return { error: "Select at least one piece." };
  if (ids.length > MAX_BULK) return { error: `Select at most ${MAX_BULK} pieces at a time.` };

  if (change.kind === "flag") {
    if (!["published", "in_stock", "featured"].includes(change.flag)) return { error: "Unknown change." };
    const { error } = await supabase.from("products").update({ [change.flag]: Boolean(change.value) }).in("id", ids);
    if (error) return { error: error.message };
  } else if (change.kind === "category") {
    if (!isUuid(change.categoryId)) return { error: "Choose a category." };
    // URL names must stay unique inside the new category.
    const [{ data: moving, error: e1 }, taken] = await Promise.all([
      supabase.from("products").select("id, slug, category_id").in("id", ids),
      takenSlugs(supabase, [change.categoryId]),
    ]);
    if (e1 || !moving) return { error: e1?.message ?? "Could not load the pieces." };
    const set = taken.get(change.categoryId)!;
    const results = await Promise.all(
      moving
        .filter((p) => p.category_id !== change.categoryId)
        .map((p) => {
          const slug = uniqueSlug(p.slug, set);
          return supabase.from("products").update({ category_id: change.categoryId, slug }).eq("id", p.id);
        }),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) return { error: failed.error.message };
  } else if (change.kind === "price") {
    const v = Number(change.value);
    if (!Number.isFinite(v)) return { error: "Enter a number." };
    if (change.mode === "set" && (!Number.isInteger(v) || v < 0)) return { error: "Price must be a whole number of rupees." };
    if (change.mode === "percent" && (v <= -100 || v > 1000)) return { error: "Use a percentage between -99 and 1000." };
    const { data, error } = await supabase.from("products").select("id, price").in("id", ids);
    if (error || !data) return { error: error?.message ?? "Could not load prices." };
    const next = (p: number) => {
      let n = change.mode === "set" ? v : change.mode === "percent" ? p * (1 + v / 100) : p + v;
      n = change.roundTo10 ? Math.round(n / 10) * 10 : Math.round(n);
      return Math.max(0, n);
    };
    const results = await Promise.all(data.map((p) => supabase.from("products").update({ price: next(p.price) }).eq("id", p.id)));
    const failed = results.find((r) => r.error);
    if (failed?.error) return { error: failed.error.message };
  } else if (change.kind === "delete") {
    const { error } = await supabase.from("products").delete().in("id", ids);
    if (error) return { error: error.message };
  } else {
    return { error: "Unknown change." };
  }

  updateTag(CATALOG_TAG);
  return { count: ids.length };
}

type Db = Awaited<ReturnType<typeof requireAdminAction>>["supabase"];

async function takenSlugs(supabase: Db, categoryIds: string[]) {
  const map = new Map<string, Set<string>>(categoryIds.map((id) => [id, new Set<string>()]));
  if (!categoryIds.length) return map;
  const { data, error } = await supabase.from("products").select("slug, category_id").in("category_id", categoryIds);
  if (error) throw new Error(error.message);
  (data ?? []).forEach((p) => map.get(p.category_id)?.add(p.slug));
  return map;
}

function uniqueSlug(base: string, taken: Set<string>) {
  const root = base || "piece";
  let slug = root;
  for (let n = 2; taken.has(slug); n++) slug = `${root}-${n}`;
  taken.add(slug);
  return slug;
}

const text = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

/**
 * Creates many pieces at once (bulk add from photos, spreadsheet import). When a row's URL name
 * already exists in its category: "new" adds another piece with a numbered URL, "skip" leaves it,
 * "update" changes that piece (only the columns the row provides).
 */
export async function importProducts(inputs: ProductInput[], opts: { onDuplicate: "new" | "skip" | "update" }): Promise<ImportResult> {
  const { supabase } = await requireAdminAction();
  const result: ImportResult = { created: 0, ids: [], updated: 0, skipped: [], errors: [] };
  // Only photos stored in this shop's bucket (or the site itself) can be shown by the shop.
  const photoOk = (src: string | null) => Boolean(src && (src.startsWith(PHOTO_PREFIX) || src.startsWith("/")));
  if (!Array.isArray(inputs) || !inputs.length) return { ...result, errors: ["Nothing to add."] };
  if (inputs.length > MAX_BULK) return { ...result, errors: [`Add at most ${MAX_BULK} pieces at a time.`] };

  const { data: cats, error: catErr } = await supabase.from("categories").select("id");
  if (catErr) return { ...result, errors: [catErr.message] };
  const validCats = new Set((cats ?? []).map((c) => c.id));
  const usedCats = Array.from(new Set(inputs.map((i) => i?.category_id).filter((id) => validCats.has(id))));
  const taken = await takenSlugs(supabase, usedCats);
  const { data: existing } = usedCats.length
    ? await supabase.from("products").select("id, slug, category_id").in("category_id", usedCats)
    : { data: [] as { id: string; slug: string; category_id: string }[] };
  const existingId = new Map((existing ?? []).map((p) => [`${p.category_id}/${p.slug}`, p.id]));

  const inserts: Record<string, unknown>[] = [];
  const updates: { id: string; row: Record<string, unknown>; name: string }[] = [];

  inputs.forEach((raw, i) => {
    const label = `Row ${i + 1}`;
    const name = text(raw?.name, 200);
    const price = Number(raw?.price);
    if (!name) return void result.errors.push(`${label}: name is empty.`);
    if (!validCats.has(raw.category_id)) return void result.errors.push(`${label} (${name}): unknown category.`);
    if (!Number.isInteger(price) || price < 0 || price > 10_000_000) return void result.errors.push(`${label} (${name}): price must be whole rupees.`);
    const wanted = (text(raw.slug, 120) || slugify(name)).toLowerCase();
    if (!SLUG_RE.test(wanted) && raw.slug) return void result.errors.push(`${label} (${name}): invalid URL name.`);

    const images = Array.isArray(raw.images) ? raw.images.map(cleanImage).filter((im) => photoOk(im.src)).slice(0, 20) : undefined;
    const optional: Record<string, unknown> = {};
    for (const k of ["description", "story", "material"] as const) {
      const v = text(raw[k]);
      if (v !== undefined) optional[k] = v;
    }
    for (const k of ["in_stock", "published", "featured"] as const) if (typeof raw[k] === "boolean") optional[k] = raw[k];
    if (images) optional.images = images;
    const details = { size: text(raw.size, 200), weight: text(raw.weight, 200), care: text(raw.care, 500) };

    const key = `${raw.category_id}/${SLUG_RE.test(wanted) ? wanted : slugify(name)}`;
    const matchId = opts.onDuplicate === "new" ? undefined : existingId.get(key);
    if (matchId) {
      if (opts.onDuplicate === "skip") return void result.skipped.push(`${name} (already in the shop)`);
      const row: Record<string, unknown> = { ...optional, name, price, sample: false };
      if (details.size !== undefined || details.weight !== undefined || details.care !== undefined) row.details_patch = details;
      updates.push({ id: matchId, row, name });
      return;
    }
    const slug = uniqueSlug(SLUG_RE.test(wanted) ? wanted : slugify(name), taken.get(raw.category_id)!);
    inserts.push({
      name,
      slug,
      price,
      category_id: raw.category_id,
      story: "",
      description: "",
      material: "Brass base, gold plating, anti-tarnish lacquer",
      details: { size: details.size ?? "", weight: details.weight ?? "", care: details.care ?? "Keep away from water and perfume. Store in the pouch provided." },
      variants: [],
      images: [],
      in_stock: true,
      published: true,
      featured: false,
      ...optional,
      sample: false,
    });
  });

  if (inserts.length) {
    const { data, error } = await supabase.from("products").insert(inserts).select("id");
    if (error) result.errors.push(dbError(error.message, error.code).error ?? error.message);
    else {
      result.ids = (data ?? []).map((r) => r.id);
      result.created = result.ids.length;
    }
  }

  if (updates.length) {
    // Merge size/weight/care into the existing details instead of replacing them.
    const needDetails = updates.filter((u) => u.row.details_patch).map((u) => u.id);
    const { data: current } = needDetails.length
      ? await supabase.from("products").select("id, details").in("id", needDetails)
      : { data: [] as { id: string; details: Record<string, string> }[] };
    const detailsById = new Map((current ?? []).map((c) => [c.id, (c.details ?? {}) as Record<string, string>]));
    const results = await Promise.all(
      updates.map(({ id, row }) => {
        const { details_patch, ...rest } = row as { details_patch?: Record<string, string | undefined> };
        if (details_patch) {
          const merged = { ...detailsById.get(id) };
          for (const [k, v] of Object.entries(details_patch)) if (v !== undefined) merged[k] = v;
          (rest as Record<string, unknown>).details = merged;
        }
        return supabase.from("products").update(rest).eq("id", id);
      }),
    );
    results.forEach((r, i) => (r.error ? result.errors.push(`${updates[i].name}: ${r.error.message}`) : result.updated++));
  }

  if (result.created || result.updated) updateTag(CATALOG_TAG);
  return result;
}

/** Show or hide a whole category from the category list. */
export async function setCategoryPublished(id: string, value: boolean) {
  const { supabase } = await requireAdminAction();
  const { error } = await supabase.from("categories").update({ published: value }).eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CATALOG_TAG);
}
