import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { MessageCircle, Printer } from "lucide-react";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

const ALL_STATUSES = [
  "pending_payment",
  "received",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
];

function whatsappLink(phone, orderId) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Hello! Regarding your Mama Esi's Kitchen order #${orderId}.`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ["admin-order", id],
    queryFn: () => adminApi.getOrder(id),
  });

  const mutation = useMutation({
    mutationFn: (status) => adminApi.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-order", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  if (isLoading || !order) {
    return (
      <div className="bg-surface border rounded-lg p-6">Loading order...</div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`Order #${order.id} — Kitchen Admin`}</title>
      </Helmet>

      <div className="mb-4 print:hidden">
        <Link to="/admin/orders" className="text-sm text-accent hover:underline">
          ← Back to orders board
        </Link>
      </div>

      <div className="bg-surface border rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Order #{order.id}</h1>
            <p className="text-sm text-text-muted">
              {order.customer_name} · {order.customer_phone} ·{" "}
              <span className="capitalize">{order.order_type}</span>
            </p>
            {order.delivery_address && (
              <p className="text-sm text-text-muted mt-1">
                Address: {order.delivery_address}
              </p>
            )}
            {order.notes && (
              <p className="text-sm text-text-muted mt-1">
                Notes: {order.notes}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium hover:bg-surface-muted cursor-pointer"
            >
              <Printer className="w-4 h-4 text-text-muted" />
              <span>Print ticket</span>
            </button>

            <a
              href={whatsappLink(order.customer_phone, order.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium hover:bg-surface-muted"
            >
              <MessageCircle className="w-4 h-4 text-success" />
              <span>Message on WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="print:hidden">
          <p className="text-sm font-medium mb-2">Update status</p>
          <div className="flex flex-wrap gap-2">
            {ALL_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate(st)}
                className={`px-3 min-h-[40px] rounded-md border text-xs font-medium uppercase cursor-pointer ${
                  order.status === st
                    ? "bg-accent text-white border-accent"
                    : "bg-surface text-text-muted hover:text-text"
                }`}
              >
                {st.replaceAll("_", " ")}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t pt-4">
          <h2 className="font-semibold mb-2">Items</h2>
          <ul className="divide-y text-sm">
            {order.items.map((item, idx) => (
              <li key={idx} className="py-2 flex justify-between gap-2">
                <span>
                  {item.quantity}x {item.name_snapshot}
                  {item.note ? ` — "${item.note}"` : ""}
                </span>
                <span className="font-medium">
                  {formatMoney(item.unit_price_pesewas * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t pt-3 mt-2 flex justify-between font-semibold">
            <span>Total ({order.payment_status})</span>
            <span>{formatMoney(order.total_pesewas)}</span>
          </div>
        </div>
      </div>
    </>
  );
}
