import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { formatMoney } from "../../lib/formatMoney";

export function CartPage() {
  const { items, updateQuantity, updateNote, removeItem, subtotalPesewas } =
    useCart();

  return (
    <>
      <Helmet>
        <title>Your Cart — Mama Esi&apos;s Kitchen</title>
      </Helmet>

      <h1 className="text-2xl font-semibold text-text mb-6">Your Cart</h1>

      {items.length > 0 && (
        <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Checkout progress">
          {["Cart", "Details", "Payment"].map((label, index) => (
            <li
              key={label}
              className={`flex min-h-12 items-center gap-2 rounded-lg border px-2 text-xs font-medium ${
                index === 0
                  ? "border-accent bg-accent-subtle text-accent"
                  : "bg-surface-muted text-text-muted"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                  index === 0 ? "bg-accent text-white" : "bg-white"
                }`}
              >
                {index + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
      )}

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
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-medium text-text">{item.name}</h2>
                  <p className="text-sm text-text-muted">
                    {formatMoney(item.price_pesewas)} each
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start">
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

          <div className="bg-surface border rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm text-text-muted">Subtotal</p>
              <p className="text-xl font-semibold text-text">
                {formatMoney(subtotalPesewas)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3">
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
