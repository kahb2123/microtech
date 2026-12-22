import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("microtech_cart") || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("microtech_cart", JSON.stringify(items));
  }, [items]);

  const add = (product) => {
    const available = Number(product.available_quantity ?? product.stock_quantity ?? 0);
    if (available <= 0) return;
    const requestedQuantity = Math.max(1, Number(product.quantity) || 1);
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => i.id === product.id
          ? { ...i, quantity: Math.min(i.quantity + requestedQuantity, available) }
          : i);
      }
      return [...prev, { ...product, quantity: Math.min(requestedQuantity, available) }];
    });
  };

  const remove = (id) => setItems((prev) => prev.filter((i) => i.id !== id));
  const setQty = (id, qty) => setItems((prev) => prev.map((i) => {
    const available = Number(i.available_quantity ?? i.stock_quantity ?? qty);
    return i.id === id ? { ...i, quantity: Math.max(1, Math.min(qty, available)) } : i;
  }));
  const clear = () => setItems([]);

  const subtotal = items.reduce((sum, i) => sum + (i.selling_price || i.price || 0) * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, setQty, clear, subtotal, itemCount: items.reduce((s, i) => s + i.quantity, 0) }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
