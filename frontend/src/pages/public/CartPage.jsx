import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { formatMoney } from "../../lib/formatMoney";

export function CartPage() {
  const {
    items,
    updateQuantity,
    updateNote,
    removeItem,
    clearCart,
    subtotalPesewas,
  } = useCart();

  return (
    <>
      <Helmet>
        <title>Your Cart — Mama Esi&apos;s Kitchen</title>
      </Helmet>

      <div className="mb-4 flex items-center justify-between gap-2">
        <Link to="/menu" className="text-sm text-accent hover:underline">
          ← Back to menu
        </Link>
        <span className="text-xs text-text-muted">Step 1 of 3 · Cart</span>
      </div>

      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-semibold text-text">Your Cart</h1>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="px-3 min-h-[40px] rounded-md border bg-surface text-xs font-medium text-text-muted hover:text-danger cursor-pointer"
          >
            Clear cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-surface border rounded-lg p-8 text-center">
          <p className="text-text-muted mb-4">Your cart is empty.</p>
          <Link
            to="/menu"
            className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-md bg-accent text-white font-medium hover:bg-accent-hover"
          >
            Browse menu
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="bg-surface border rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-medium text-text">{item.name}</h2>
                  <p className="text-sm text-text-muted">
                    {formatMoney(item.price_pesewas)} each · Line total{" "}
                    <span className="font-medium text-text">
                      {formatMoney(item.price_pesewas * item.quantity)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center border rounded-md bg-surface">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-11 h-11 flex items-center justify-center hover:bg-surface-muted cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-11 h-11 flex items-center justify-center hover:bg-surface-muted cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeItem(item.id)}
                    className="w-11 h-11 flex items-center justify-center border rounded-md text-text-muted hover:text-danger hover:bg-surface-muted cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs text-text-muted mb-1">
                  Note (optional, e.g. &quot;no pepper&quot;)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={item.note}
                  onChange={(e) => updateNote(item.id, e.target.value)}
                  placeholder="Add preparation note..."
                  className="w-full px-3 py-2 border rounded-md bg-surface text-sm text-text"
                />
              </div>
            </div>
          ))}

          <div className="bg-surface border rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm text-text-muted">Subtotal</p>
              <p className="text-xl font-semibold text-text">
                {formatMoney(subtotalPesewas)}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/menu"
                className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
              >
                Add more items
              </Link>
              <Link
                to="/checkout"
                className="inline-flex items-center justify-center px-6 min-h-[44px] rounded-md bg-accent text-white font-medium hover:bg-accent-hover"
              >
                Proceed to checkout
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
