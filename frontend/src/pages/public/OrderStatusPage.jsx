import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Check, Copy, MessageCircle, RotateCcw } from "lucide-react";
import { api } from "../../api/client";
import { saveLastOrderToken } from "../../components/Layout";
import { useCart } from "../../context/CartContext";
import { formatMoney } from "../../lib/formatMoney";

const STATUS_LABELS = {
  pending_payment: "Awaiting payment",
  received: "Order received",
  preparing: "Preparing your food",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

function restaurantWhatsappLink(number, orderId) {
  const digits = String(number || "").replace(/[^0-9]/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Hello! I'm checking on my order #${orderId} from Mama Esi's Kitchen.`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export function OrderStatusPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { replaceCart } = useCart();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (token) {
      saveLastOrderToken(token);
    }
  }, [token]);

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });

  const {
    data: order,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["order", token],
    queryFn: () => api.getOrder(token),
    refetchInterval: 4000,
  });

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-surface border rounded-lg p-6 space-y-4">
          <div className="h-4 w-24 bg-surface-muted rounded" />
          <div className="h-7 w-48 bg-surface-muted rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-11 bg-surface-muted border rounded-md" />
            ))}
          </div>
        </div>
        <div className="bg-surface border rounded-lg p-6 space-y-3">
          <div className="h-5 w-32 bg-surface-muted rounded" />
          <div className="h-4 w-64 bg-surface-muted rounded" />
          <div className="h-24 bg-surface-muted rounded" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="bg-surface border rounded-lg p-8 text-center">
        <h1 className="text-xl font-semibold text-text mb-2">
          Order not found
        </h1>
        <p className="text-text-muted mb-4">
          Please check your tracking link and try again.
        </p>
        <Link
          to="/menu"
          className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-md bg-accent text-white font-medium"
        >
          Back to menu
        </Link>
      </div>
    );
  }

  const steps =
    order.order_type === "delivery"
      ? ["received", "preparing", "ready", "out_for_delivery", "completed"]
      : ["received", "preparing", "ready", "completed"];

  const currentIdx = steps.indexOf(order.status);
  const waHref = restaurantWhatsappLink(settings?.whatsapp_number, order.id);

  return (
    <>
      <Helmet>
        <title>{`Order #${order.id} — Mama Esi's Kitchen`}</title>
      </Helmet>

      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-2">
          <Link to="/menu" className="text-sm text-accent hover:underline">
            ← Back to menu
          </Link>
          <span className="text-xs text-text-muted">
            Step 3 of 3 · Live tracking (updates every 4s)
          </span>
        </div>

        <div className="bg-surface border rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <p className="text-sm text-text-muted">Order #{order.id}</p>
              <h1 className="text-2xl font-semibold text-text">
                {STATUS_LABELS[order.status] || order.status}
              </h1>
            </div>

            <span
              className={`px-3 py-1 rounded-md border text-xs font-medium uppercase ${
                order.payment_status === "paid"
                  ? "bg-surface-muted text-success"
                  : order.payment_status === "failed"
                  ? "bg-surface-muted text-danger"
                  : "bg-surface-muted text-warning"
              }`}
            >
              Payment: {order.payment_status}
            </span>
          </div>

          {order.status === "cancelled" ? (
            <p className="text-sm text-danger">This order was cancelled.</p>
          ) : (
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {steps.map((step, idx) => {
                const isDone = currentIdx >= idx;
                return (
                  <li
                    key={step}
                    className={`p-3 rounded-md border text-xs font-medium ${
                      isDone
                        ? "bg-accent-subtle text-accent"
                        : "bg-surface-muted text-text-muted"
                    }`}
                  >
                    {STATUS_LABELS[step]}
                  </li>
                );
              })}
            </ol>
          )}

          <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-md border bg-surface text-xs font-medium text-text hover:bg-surface-muted cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-success" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-text-muted" />
                  <span>Copy tracking link</span>
                </>
              )}
            </button>

            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-md border bg-surface text-xs font-medium text-text hover:bg-surface-muted"
              >
                <MessageCircle className="w-3.5 h-3.5 text-success" />
                <span>Need help? WhatsApp us</span>
              </a>
            )}

            {order.items.some((i) => i.menu_item_id) && (
              <button
                type="button"
                onClick={() => {
                  const nextItems = order.items
                    .filter((i) => i.menu_item_id)
                    .map((i) => ({
                      id: i.menu_item_id,
                      name: i.name_snapshot,
                      price_pesewas: i.unit_price_pesewas,
                      quantity: i.quantity,
                      note: i.note || "",
                    }));
                  replaceCart(nextItems);
                  navigate("/cart");
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-md border bg-surface text-xs font-medium text-text hover:bg-surface-muted cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-accent" />
                <span>Reorder items</span>
              </button>
            )}
          </div>
        </div>

        <div className="bg-surface border rounded-lg p-6 space-y-4">
          <h2 className="font-semibold text-text">Order details</h2>
          <p className="text-sm text-text-muted">
            {order.customer_name} ·{" "}
            <span className="capitalize">{order.order_type}</span>
            {order.delivery_address ? ` · ${order.delivery_address}` : ""}
          </p>

          <ul className="divide-y text-sm">
            {order.items.map((item, idx) => (
              <li key={idx} className="py-2 flex justify-between gap-2">
                <div>
                  <span>
                    {item.quantity}x {item.name_snapshot}
                  </span>
                  {item.note && (
                    <p className="text-xs text-text-muted">Note: {item.note}</p>
                  )}
                </div>
                <span className="font-medium whitespace-nowrap">
                  {formatMoney(item.unit_price_pesewas * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t pt-3 space-y-1 text-sm">
            <div className="flex justify-between text-text-muted">
              <span>Subtotal</span>
              <span>{formatMoney(order.subtotal_pesewas)}</span>
            </div>
            <div className="flex justify-between text-text-muted">
              <span>Delivery fee</span>
              <span>{formatMoney(order.delivery_fee_pesewas)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base text-text pt-2 border-t">
              <span>Total</span>
              <span>{formatMoney(order.total_pesewas)}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
