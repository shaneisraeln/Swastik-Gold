// Catalogue types and pure helpers, shared by server and client code.

export type ImageRef = { src: string | null; alt: string };

export type Variant = { label: string; stock: number };

export type Category = {
  id: string;
  name: string;
  slug: string;
  order: number;
  intro: string;
  catalogueIntro: string;
  banner: ImageRef;
  homeImage: { mobile: ImageRef; desktop: ImageRef };
};

export type Product = {
  id: string;
  sample?: boolean;
  name: string;
  slug: string;
  /** Category slug. */
  category: string;
  price: number;
  story: string;
  description: string;
  material: string;
  details: { size: string; weight: string; care: string };
  variantLabel: string | null;
  variants: Variant[];
  images: ImageRef[];
  /** Optional 3:2 crop for catalogue entries that span both columns; falls back to images[0]. */
  featureImage?: ImageRef | null;
  inStock: boolean;
  featured: boolean;
  created: string;
};

export type Catalog = { categories: Category[]; products: Product[] };

const EMPTY_IMAGE: ImageRef = { src: null, alt: "" };

export function productHref(p: Pick<Product, "category" | "slug">): string {
  return `/${p.category}/${p.slug}`;
}

/** Main photo, or an empty slot so every card still gets a placeholder. */
export function mainImage(p: Pick<Product, "images" | "name">): ImageRef {
  return p.images[0] ?? { ...EMPTY_IMAGE, alt: p.name };
}

/** Minimal, serialisable shape for cards. */
export type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  image: ImageRef;
};

export function toSummary(p: Product): ProductSummary {
  return { id: p.id, name: p.name, slug: p.slug, category: p.category, price: p.price, image: mainImage(p) };
}

/** Eight pieces for the home page list: two per category (featured first), topped up to 8 if there are fewer categories. */
export function homeSelection({ categories, products }: Catalog, count = 8): Product[] {
  const byFeatured = (a: Product, b: Product) => Number(b.featured) - Number(a.featured);
  const picked = categories.flatMap((c) =>
    products.filter((p) => p.category === c.slug).sort(byFeatured).slice(0, 2),
  );
  const rest = products.filter((p) => !picked.includes(p));
  return [...picked, ...rest].slice(0, count);
}

export function relatedProducts({ products }: Catalog, p: Product, count = 4): Product[] {
  return products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, count);
}

/** Lowercase URL slug from a name: "Domed Jhumka (Pair)" → "domed-jhumka-pair". */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
