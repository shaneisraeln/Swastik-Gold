"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { track } from "./analytics";

export type CartLine = {
  productId: string;
  variant: string | null;
  quantity: number;
};

export type Order = {
  id: string;
  date: string;
  items: (CartLine & { name: string; price: number })[];
  contact: { name: string; email: string; phone: string };
  address: { line1: string; line2: string; city: string; state: string; pincode: string };
  delivery: string;
  payment: string;
  paymentStatus: "paid" | "pending";
  deliveryStatus: "processing";
  subtotal: number;
  shipping: number;
  total: number;
};

/**
 * A tiny localStorage-backed store. Read through useSyncExternalStore so server HTML
 * (empty bag) and the first client render agree, then the saved state appears.
 * Cart survives refresh (PRD §13) and stays in sync across tabs.
 */
function persisted<T>(key: string, fallback: T) {
  let cache: T | undefined;
  const listeners = new Set<() => void>();

  const load = (): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  };

  const emit = () => listeners.forEach((l) => l());

  return {
    get(): T {
      if (cache === undefined) cache = load();
      return cache;
    },
    getServer: (): T => fallback,
    set(update: (prev: T) => T) {
      cache = update(this.get());
      try {
        localStorage.setItem(key, JSON.stringify(cache));
      } catch {
        /* storage unavailable (private mode): state still works for this visit */
      }
      emit();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) {
          cache = load();
          emit();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
  };
}

const EMPTY_CART: CartLine[] = [];
const EMPTY_IDS: string[] = [];
const EMPTY_ORDERS: Order[] = [];

const cartStore = persisted<CartLine[]>("sg_cart", EMPTY_CART);
const wishlistStore = persisted<string[]>("sg_wishlist", EMPTY_IDS);
const ordersStore = persisted<Order[]>("sg_orders", EMPTY_ORDERS);

function usePersisted<T>(store: ReturnType<typeof persisted<T>>): T {
  return useSyncExternalStore(
    useCallback((l: () => void) => store.subscribe(l), [store]),
    () => store.get(),
    store.getServer,
  );
}

const noopSubscribe = () => () => {};

type Store = {
  /** False during server render and hydration; true once saved state is readable. */
  ready: boolean;
  cart: CartLine[];
  cartCount: number;
  addToCart: (productId: string, variant: string | null, quantity?: number) => void;
  setQuantity: (productId: string, variant: string | null, quantity: number) => void;
  removeFromCart: (productId: string, variant: string | null) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  inWishlist: (productId: string) => boolean;
  orders: Order[];
  addOrder: (order: Order) => void;
};

const StoreContext = createContext<Store | null>(null);

const same = (a: CartLine, id: string, v: string | null) => a.productId === id && a.variant === v;

const actions = {
  addToCart(productId: string, variant: string | null, quantity = 1) {
    track("add_to_cart", { productId, data: { variant, quantity } });
    cartStore.set((prev) =>
      prev.some((l) => same(l, productId, variant))
        ? prev.map((l) => (same(l, productId, variant) ? { ...l, quantity: Math.min(10, l.quantity + quantity) } : l))
        : [...prev, { productId, variant, quantity }],
    );
  },
  setQuantity(productId: string, variant: string | null, quantity: number) {
    if (quantity <= 0) track("remove_from_cart", { productId, data: { variant } });
    cartStore.set((prev) =>
      quantity <= 0
        ? prev.filter((l) => !same(l, productId, variant))
        : prev.map((l) => (same(l, productId, variant) ? { ...l, quantity: Math.min(10, quantity) } : l)),
    );
  },
  removeFromCart(productId: string, variant: string | null) {
    track("remove_from_cart", { productId, data: { variant } });
    cartStore.set((prev) => prev.filter((l) => !same(l, productId, variant)));
  },
  clearCart() {
    cartStore.set(() => []);
  },
  toggleWishlist(productId: string) {
    track(wishlistStore.get().includes(productId) ? "wishlist_remove" : "wishlist_add", { productId });
    wishlistStore.set((prev) => (prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]));
  },
  addOrder(order: Order) {
    ordersStore.set((prev) => [order, ...prev]);
  },
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const cart = usePersisted(cartStore);
  const wishlist = usePersisted(wishlistStore);
  const orders = usePersisted(ordersStore);
  const [cartOpen, setCartOpen] = useState(false);

  const inWishlist = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const value = useMemo<Store>(
    () => ({
      ready,
      cart,
      cartCount: cart.reduce((n, l) => n + l.quantity, 0),
      cartOpen,
      setCartOpen,
      wishlist,
      inWishlist,
      orders,
      ...actions,
    }),
    [ready, cart, cartOpen, wishlist, inWishlist, orders],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
