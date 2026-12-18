"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type CartItem = {
  artworkId: string;
  artworkSlug: string;
  artworkTitle: string;
  previewUrl: string;
  productTemplateId: string;
  productLabel: string;
  unitPriceCents: number;
  quantity: number;
  matchedThemeSlug: string;
};

type CartContextValue = {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  updateQuantity: (
    artworkId: string,
    productTemplateId: string,
    quantity: number
  ) => void;
  removeItem: (artworkId: string, productTemplateId: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotalCents: number;
};

const STORAGE_KEY = "seikoshop_cart_v1";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore corrupt local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const addItem: CartContextValue["addItem"] = (incoming) => {
    const qty = incoming.quantity ?? 1;
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.artworkId === incoming.artworkId &&
          i.productTemplateId === incoming.productTemplateId
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [...prev, { ...incoming, quantity: qty }];
    });
    setDrawerOpen(true);
  };

  const updateQuantity: CartContextValue["updateQuantity"] = (
    artworkId,
    productTemplateId,
    quantity
  ) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter(
            (i) =>
              !(
                i.artworkId === artworkId &&
                i.productTemplateId === productTemplateId
              )
          )
        : prev.map((i) =>
            i.artworkId === artworkId &&
            i.productTemplateId === productTemplateId
              ? { ...i, quantity }
              : i
          )
    );
  };

  const removeItem: CartContextValue["removeItem"] = (
    artworkId,
    productTemplateId
  ) => {
    setItems((prev) =>
      prev.filter(
        (i) =>
          !(
            i.artworkId === artworkId &&
            i.productTemplateId === productTemplateId
          )
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalCents = items.reduce(
    (sum, i) => sum + i.unitPriceCents * i.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalItems,
        subtotalCents,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
