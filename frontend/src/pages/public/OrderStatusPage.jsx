import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Clock3, MessageCircle, RefreshCw } from "lucide-react";
import { api } from "../../api/client";
import { formatMoney } from "../../lib/formatMoney";
import { createWhatsAppLink } from "../../lib/whatsapp";
import { saveOrderToHistory } from "../../lib/customerOrderHistory";

const STATUS_LABELS = {
  pending_payment: "Awaiting payment",
  received: "Order received",
  preparing: "Preparing your food",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_DESCRIPTIONS = {
  pending_payment:
    "We are waiting for Paystack to confirm your payment.",
  received: "Your order has been confirmed and is waiting to be prepared.",
  preparing: "The kitchen is preparing your order now.",
  ready: "Your order is ready.",
  out_for_delivery: "Your order is on the way.",
  completed: "Your order has been completed.",
  cancelled: "This order was cancelled.",
};

const STATUS_ESTIMATES = {
  pending_payment: "Payment confirmation",
  received: "Usually 25–40 minutes",
  preparing: "Usually 15–25 minutes",
  ready: "Ready now",
  out_for_delivery: "Usually 10–20 minutes",
  completed: "Completed",
};

export function OrderStatusPage() {
  const { token } = useParams();

  const {
    data: order,
    isLoading,
    error,
    isFetching,
  } = useQuery({
    queryKey: ["order", token],
    queryFn: () => api.getOrder(token),
    refetchInterval: 4000,
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });

  useEffect(() => {
    if (order) {
      saveOrderToHistory(order);
    }
  }, [order]);

  if (isLoading) {
    return (
      <div className="bg-surface border rounded-lg p-6">
        Loading order status...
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
  const estimate =
    order.status === "ready" && order.order_type === "delivery"
      ? "Delivery is being arranged"
      : STATUS_ESTIMATES[order.status] || "Updating";
  const supportLink = createWhatsAppLink(
    settings?.whatsapp_number,
    `Hello! I need help with order #${order.id}.`
  );

  return (
    <>
      <Helmet>
        <title>{`Order #${order.id} — Mama Esi's Kitchen`}</title>
      </Helmet>

      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          to="/orders"
          className="inline-flex items-center text-sm text-accent hover:underline"
        >
          View all my orders
        </Link>
        <div
          className="bg-surface border rounded-lg p-6"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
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

          <p className="mt-3 text-sm text-text-muted">
            {STATUS_DESCRIPTIONS[order.status] || "Updating your order."}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-muted px-3 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Clock3 className="w-4 h-4 text-accent" />
              <span className="font-medium text-text">{estimate}</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-text-muted">
              <RefreshCw
                className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
              />
              <span>
                {isFetching ? "Checking for updates…" : "Live updates every 4s"}
              </span>
            </div>
          </div>

          {order.status === "cancelled" ? (
            <p className="text-sm text-danger">This order was cancelled.</p>
          ) : (
            <ol
              className={`grid grid-cols-2 gap-2 pt-2 ${
                steps.length === 5 ? "sm:grid-cols-5" : "sm:grid-cols-4"
              }`}
            >
              {steps.map((step, idx) => {
                const isDone = currentIdx >= idx;
                const isCurrent = currentIdx === idx;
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
                    {isCurrent && (
                      <span className="block mt-1 text-[10px] uppercase">
                        Current
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {order.status === "pending_payment" && (
          <div className="bg-accent-subtle border rounded-lg p-5">
            <h2 className="font-semibold text-text">
              Waiting for payment confirmation
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              If you completed payment, keep this page open for a few seconds.
              If payment was cancelled or abandoned, contact us before placing
              another order.
            </p>
          </div>
        )}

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

          {supportLink && (
            <a
              href={supportLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full min-h-[48px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
            >
              <MessageCircle className="w-5 h-5 text-success" />
              Ask about order #{order.id} on WhatsApp
            </a>
          )}
        </div>
      </div>
    </>
  );
}
