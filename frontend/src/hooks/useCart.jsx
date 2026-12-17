import { createContext, useContext, useState } from "react";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);

  const add = (product) => {
    if (Number(product.available_quantity) <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => i.id === product.id ? { ...i, quantity: Math.min(i.quantity + 1, i.available_quantity) } : i);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const remove = (id) => setItems((prev) => prev.filter((i) => i.id !== id));
  const setQty = (id, qty) => setItems((prev) => prev.map((i) => i.id === id ? { ...i, quantity: Math.max(1, Math.min(qty, i.available_quantity)) } : i));
  const clear = () => setItems([]);

  const subtotal = items.reduce((sum, i) => sum + (i.selling_price || i.price || 0) * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, setQty, clear, subtotal, itemCount: items.reduce((s, i) => s + i.quantity, 0) }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
