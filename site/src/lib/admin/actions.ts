"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { serverClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import { CATALOG_TAG } from "@/lib/catalog";
import { slugify, type ImageRef, type Variant } from "@/lib/catalog-types";
import { requireAdminAction } from "./auth";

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
  if (!id) redirect(`/admin/products/${result.data.id}?created=1`);
  return { saved: true };
}

export async function deleteProduct(id: string) {
  const { supabase } = await requireAdminAction();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CATALOG_TAG);
  redirect("/admin");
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
