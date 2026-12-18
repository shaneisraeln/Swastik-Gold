// Mapping between Supabase rows and the app's catalogue types.
import type { Category, ImageRef, Product, Variant } from "./catalog-types";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  intro: string;
  catalogue_intro: string;
  sort_order: number;
  banner: ImageRef;
  home_mobile: ImageRef;
  home_desktop: ImageRef;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductRow = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  price: number;
  story: string;
  description: string;
  material: string;
  details: { size?: string; weight?: string; care?: string };
  variant_label: string | null;
  variants: Variant[];
  images: ImageRef[];
  feature_image: ImageRef | null;
  in_stock: boolean;
  featured: boolean;
  published: boolean;
  sample: boolean;
  created_at: string;
  updated_at: string;
};

const img = (v: unknown, alt = ""): ImageRef => {
  const o = (v ?? {}) as Partial<ImageRef>;
  return { src: typeof o.src === "string" && o.src ? o.src : null, alt: typeof o.alt === "string" ? o.alt : alt };
};

export function rowToCategory(r: CategoryRow): Category {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    order: r.sort_order,
    intro: r.intro,
    catalogueIntro: r.catalogue_intro,
    banner: img(r.banner, `${r.name} banner`),
    homeImage: { mobile: img(r.home_mobile, r.name), desktop: img(r.home_desktop, r.name) },
  };
}

export function rowToProduct(r: ProductRow, categorySlug: string): Product {
  return {
    id: r.id,
    sample: r.sample,
    name: r.name,
    slug: r.slug,
    category: categorySlug,
    price: r.price,
    story: r.story,
    description: r.description,
    material: r.material,
    details: { size: r.details?.size ?? "", weight: r.details?.weight ?? "", care: r.details?.care ?? "" },
    variantLabel: r.variant_label,
    variants: Array.isArray(r.variants) ? r.variants : [],
    images: (Array.isArray(r.images) ? r.images : []).map((i) => img(i, r.name)),
    featureImage: r.feature_image ? img(r.feature_image, r.name) : null,
    inStock: r.in_stock,
    featured: r.featured,
    created: r.created_at,
  };
}
