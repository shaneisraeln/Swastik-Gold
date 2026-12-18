import data from "@/data/catalog.json";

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
  featureImage?: ImageRef;
  inStock: boolean;
  featured: boolean;
  created: string;
};

const categories = (data.categories as Category[]).slice().sort((a, b) => a.order - b.order);
const products = data.products as Product[];

export function getCategories(): Category[] {
  return categories;
}

export function getCategory(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}

export function getProducts(): Product[] {
  return products;
}

export function getProductsByCategory(slug: string): Product[] {
  return products.filter((p) => p.category === slug);
}

export function getProduct(categorySlug: string, productSlug: string): Product | undefined {
  return products.find((p) => p.category === categorySlug && p.slug === productSlug);
}

export function getProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export function productHref(p: Pick<Product, "category" | "slug">): string {
  return `/${p.category}/${p.slug}`;
}

/** Eight pieces for the home page list: two from each category, featured first. */
export function getHomeSelection(): Product[] {
  return categories.flatMap((c) =>
    getProductsByCategory(c.slug)
      .slice()
      .sort((a, b) => Number(b.featured) - Number(a.featured))
      .slice(0, 2),
  );
}

export function getRelated(p: Product, count = 4): Product[] {
  return getProductsByCategory(p.category)
    .filter((x) => x.id !== p.id)
    .slice(0, count);
}

/** Minimal, serialisable shape for client components (cart, wishlist, search). */
export type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  image: ImageRef;
};

export function toSummary(p: Product): ProductSummary {
  return { id: p.id, name: p.name, slug: p.slug, category: p.category, price: p.price, image: p.images[0] };
}
