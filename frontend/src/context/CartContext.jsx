import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "mama_esis_cart_v1";

const CartContext = createContext(null);

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!feedback) return undefined;
    const timeout = window.setTimeout(() => setFeedback(""), 2200);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = (menuItem) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === menuItem.id);
      if (existing) {
        return prev.map((item) =>
          item.id === menuItem.id
            ? { ...item, quantity: Math.min(50, item.quantity + 1) }
            : item
        );
      }
      return [
        ...prev,
        {
          id: menuItem.id,
          name: menuItem.name,
          price_pesewas: menuItem.price_pesewas,
          quantity: 1,
          note: "",
        },
      ];
    });
  };

  const updateQuantity = (id, quantity) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.min(50, quantity) } : item
      )
    );
  };

  const updateNote = (id, note) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, note } : item))
    );
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => setItems([]);
  const showFeedback = (message) => setFeedback(message);

  const addConfiguredItem = (menuItem, quantity = 1, note = "") => {
    const cleanQty = Math.max(1, Math.min(50, quantity));
    const cleanNote = note.trim();
    setItems((prev) => {
      const existing = prev.find((item) => item.id === menuItem.id);
      if (existing) {
        return prev.map((item) =>
          item.id === menuItem.id
            ? {
                ...item,
                quantity: Math.min(50, item.quantity + cleanQty),
                note: cleanNote || item.note,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          id: menuItem.id,
          name: menuItem.name,
          price_pesewas: menuItem.price_pesewas,
          quantity: cleanQty,
          note: cleanNote,
        },
      ];
    });
    setFeedback(`Added ${cleanQty}x ${menuItem.name}`);
  };

  const replaceCart = (nextItems) => {
    setItems(nextItems);
  };

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalPesewas = items.reduce(
    (sum, item) => sum + item.price_pesewas * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        addConfiguredItem,
        replaceCart,
        updateQuantity,
        updateNote,
        removeItem,
        clearCart,
        itemCount,
        subtotalPesewas,
        feedback,
        showFeedback,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
