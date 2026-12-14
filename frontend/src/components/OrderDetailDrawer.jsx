import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Clock3,
  MessageCircle,
  Printer,
  UserRound,
  X,
} from "lucide-react";
import { adminApi } from "../api/adminClient";
import { formatMoney } from "../lib/formatMoney";
import { createWhatsAppLink } from "../lib/whatsapp";

const ALL_STATUSES = [
  "pending_payment",
  "received",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
];

const STATUS_LABELS = {
  pending_payment: "Awaiting payment",
  received: "Received",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function OrderDetailDrawer({ orderId, onClose }) {
  const queryClient = useQueryClient();
  const { data: order, isLoading } = useQuery({
    queryKey: ["admin-order", orderId],
    queryFn: () => adminApi.getOrder(orderId),
  });

  const { data: customerMetrics } = useQuery({
    queryKey: ["admin-customer-metrics", order?.customer_phone],
    queryFn: () => adminApi.getCustomerMetrics(order.customer_phone),
    enabled: Boolean(order?.customer_phone),
  });

  const mutation = useMutation({
    mutationFn: (status) => adminApi.updateOrderStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  const whatsappLink = createWhatsAppLink(
    order?.customer_phone,
    `Hello! Regarding your Mama Esi's Kitchen order #${orderId}.`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={`Order #${orderId} details`}
    >
      <button
        type="button"
        aria-label="Close order details"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <aside className="relative h-full w-full max-w-xl overflow-y-auto bg-bg shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-surface px-4 sm:px-5 py-3 sm:py-4">
          <h2 className="text-base font-semibold">Order #{orderId}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center rounded-md border hover:bg-surface-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLoading || !order ? (
          <div className="p-5 text-text-muted">Loading order...</div>
        ) : (
          <div className="p-3 sm:p-5 space-y-4 sm:space-y-5">
            <section className="bg-surface border rounded-lg p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-text-muted">
                    {formatDateTime(order.created_at)}
                  </p>
                  <h3 className="text-base font-semibold mt-1">
                    {order.customer_name}
                  </h3>
                  <p className="text-sm text-text-muted">
                    {order.customer_phone} ·{" "}
                    <span className="capitalize">{order.order_type}</span>
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded border bg-surface-muted text-xs font-medium uppercase">
                  {order.status.replaceAll("_", " ")}
                </span>
              </div>

              {order.delivery_address && (
                <p className="mt-3 text-sm">
                  <span className="font-medium">Address:</span>{" "}
                  {order.delivery_address}
                </p>
              )}
              {order.notes && (
                <p className="mt-2 text-sm">
                  <span className="font-medium">Notes:</span> {order.notes}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-md border text-sm font-medium hover:bg-surface-muted"
                  >
                    <MessageCircle className="w-4 h-4 text-success" />
                    WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-md border text-sm font-medium hover:bg-surface-muted"
                >
                  <Printer className="w-4 h-4" />
                  Print receipt
                </button>
              </div>
            </section>

            <section className="bg-surface border rounded-lg p-4">
              <h3 className="font-semibold mb-3">Update status</h3>
              <div className="flex flex-wrap gap-2">
                {ALL_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={mutation.isPending}
                    onClick={() => mutation.mutate(status)}
                    className={`px-3 min-h-[40px] rounded-md border text-xs font-medium ${
                      order.status === status
                        ? "bg-accent text-white border-accent"
                        : "bg-surface text-text-muted hover:text-text"
                    }`}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-surface border rounded-lg p-4">
              <h3 className="font-semibold mb-3">Status timeline</h3>
              {order.status_history?.length ? (
                <ol className="space-y-3">
                  {[...order.status_history].reverse().map((event, index) => (
                    <li key={`${event.created_at}-${index}`} className="flex gap-3">
                      <Clock3 className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium">
                          {STATUS_LABELS[event.status] || event.status}
                        </p>
                        <p className="text-xs text-text-muted">
                          {formatDateTime(event.created_at)}
                          {event.changed_by ? ` · by ${event.changed_by}` : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-text-muted">No timeline events yet.</p>
              )}
            </section>

            <section className="bg-surface border rounded-lg p-4">
              <h3 className="font-semibold mb-3">Items and payment</h3>
              <ul className="divide-y text-sm">
                {order.items.map((item, index) => (
                  <li key={index} className="py-2 flex justify-between gap-3">
                    <span>
                      {item.quantity}x {item.name_snapshot}
                      {item.note ? ` — "${item.note}"` : ""}
                    </span>
                    <span className="font-medium whitespace-nowrap">
                      {formatMoney(item.unit_price_pesewas * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t pt-3 space-y-1 text-sm">
                <p className="flex justify-between">
                  <span>Payment</span>
                  <span className="font-medium uppercase">
                    {order.payment_status}
                  </span>
                </p>
                <p className="flex justify-between">
                  <span>Reference</span>
                  <span className="font-medium break-all">
                    {order.paystack_reference || "—"}
                  </span>
                </p>
                <p className="flex justify-between text-lg font-semibold">
                  <span>Total</span>
                  <span>{formatMoney(order.total_pesewas)}</span>
                </p>
              </div>
            </section>

            {customerMetrics && (
              <section className="bg-surface border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <UserRound className="w-4 h-4 text-accent" />
                  <h3 className="font-semibold">Customer history</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-text-muted">Orders</p>
                    <p className="font-semibold">{customerMetrics.order_count}</p>
                  </div>
                  <div>
                    <p className="text-text-muted">Paid spent</p>
                    <p className="font-semibold">
                      {formatMoney(customerMetrics.total_spent_pesewas)}
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Favorite item</p>
                    <p className="font-semibold">
                      {customerMetrics.favorite_item || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Last order</p>
                    <p className="font-semibold">
                      {formatDateTime(customerMetrics.last_order_at)}
                    </p>
                  </div>
                </div>

                {customerMetrics.recent_orders?.length > 1 && (
                  <ul className="mt-4 border-t pt-3 text-xs text-text-muted space-y-1">
                    {customerMetrics.recent_orders.slice(1).map((recent) => (
                      <li key={recent.id} className="flex justify-between gap-2">
                        <span>
                          #{recent.id} · {recent.status.replaceAll("_", " ")}
                        </span>
                        <span>{formatMoney(recent.total_pesewas)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
