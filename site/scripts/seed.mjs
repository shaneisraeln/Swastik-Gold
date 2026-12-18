// Load the SAMPLE catalogue (src/data/catalog.json) into an empty Supabase project.
// Usage: npm run seed
// Every product is marked sample, so the admin flags it until it is replaced.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { exit } from "node:process";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  exit(1);
}

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const data = JSON.parse(readFileSync(new URL("../src/data/catalog.json", import.meta.url), "utf8"));

const { count, error: countError } = await db.from("categories").select("id", { count: "exact", head: true });
if (countError) {
  console.error(`Could not read categories (did you run the migration?): ${countError.message}`);
  exit(1);
}
if (count > 0) {
  console.error("The catalogue already has categories; seeding only runs on an empty project.");
  exit(1);
}

const { data: cats, error: catError } = await db
  .from("categories")
  .insert(
    data.categories.map((c) => ({
      name: c.name,
      slug: c.slug,
      intro: c.intro,
      catalogue_intro: c.catalogueIntro,
      sort_order: c.order,
      banner: c.banner,
      home_mobile: c.homeImage.mobile,
      home_desktop: c.homeImage.desktop,
    })),
  )
  .select("id, slug");
if (catError) {
  console.error(`Could not insert categories: ${catError.message}`);
  exit(1);
}

const idBySlug = new Map(cats.map((c) => [c.slug, c.id]));
const { error: prodError } = await db.from("products").insert(
  data.products.map((p) => ({
    category_id: idBySlug.get(p.category),
    name: p.name,
    slug: p.slug,
    price: p.price,
    story: p.story,
    description: p.description,
    material: p.material,
    details: p.details,
    variant_label: p.variantLabel,
    variants: p.variants,
    images: [], // placeholders until real photos are uploaded
    in_stock: p.inStock,
    featured: p.featured,
    sample: true,
    created_at: new Date(p.created).toISOString(),
  })),
);
if (prodError) {
  console.error(`Could not insert products: ${prodError.message}`);
  exit(1);
}
console.log(`Seeded ${cats.length} categories and ${data.products.length} sample products.`);
