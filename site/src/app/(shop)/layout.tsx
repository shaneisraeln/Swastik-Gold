import { Suspense } from "react";
import Loader from "@/components/Loader";
import PageTracker from "@/components/PageTracker";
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
        <Suspense fallback={null}>
          <PageTracker />
        </Suspense>
      </StoreProvider>
    </CatalogProvider>
  );
}
