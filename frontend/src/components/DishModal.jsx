import { useEffect, useState } from "react";
import { Minus, Plus, Utensils, X } from "lucide-react";
import { formatMoney } from "../lib/formatMoney";

export function DishModal({ dish, onClose, onAdd }) {
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!dish) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd(dish, quantity, note);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-surface border rounded-t-xl sm:rounded-lg p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-16 h-16 rounded-md bg-surface-muted border shrink-0 flex items-center justify-center overflow-hidden">
              {dish.image_url ? (
                <img
                  src={dish.image_url}
                  alt={dish.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Utensils className="w-5 h-5 text-text-muted" />
              )}
            </div>
            <div>
              <h2 id="dish-modal-title" className="text-lg font-semibold text-text">
                {dish.name}
              </h2>
              <p className="text-sm font-semibold text-accent">
                {formatMoney(dish.price_pesewas)}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close dish details"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-md border text-text-muted hover:text-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {dish.description && (
          <p className="text-sm text-text-muted">{dish.description}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t">
          <div>
            <label
              htmlFor="dish-note"
              className="block text-sm font-medium text-text mb-1"
            >
              Preparation note (optional)
            </label>
            <input
              id="dish-note"
              type="text"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. No pepper, extra shito..."
              className="w-full px-3 min-h-[44px] border rounded-md bg-surface text-sm text-text"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center border rounded-md bg-surface">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-11 h-11 flex items-center justify-center text-text hover:bg-surface-muted cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                className="w-11 h-11 flex items-center justify-center text-text hover:bg-surface-muted cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover cursor-pointer"
            >
              Add · {formatMoney(dish.price_pesewas * quantity)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
