import Loader from "@/components/Loader";
import TopMenu from "@/components/TopMenu";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import { StoreProvider } from "@/lib/store";
import { CatalogProvider } from "@/lib/catalog-context";
import { getCatalog } from "@/lib/catalog";

/** Storefront chrome: loader, menu, footer, bag. The catalogue is a cached read, so this stays in the static shell. */
export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <CatalogProvider catalog={catalog}>
      <StoreProvider>
        <Loader />
        <TopMenu />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <CartDrawer />
      </StoreProvider>
    </CatalogProvider>
  );
}
