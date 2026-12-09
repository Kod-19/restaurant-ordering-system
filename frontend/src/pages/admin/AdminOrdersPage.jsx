import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { MessageCircle } from "lucide-react";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

const NEXT_STATUS = {
  pending_payment: { next: "received", label: "Mark received" },
  received: { next: "preparing", label: "Start preparing" },
  preparing: { next: "ready", label: "Mark ready" },
  ready: { next: "out_for_delivery", label: "Out for delivery" },
  out_for_delivery: { next: "completed", label: "Complete" },
};

function whatsappLink(phone, orderId) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Hello! Regarding your Mama Esi's Kitchen order #${orderId}.`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export function AdminOrdersPage() {
  const [filter, setFilter] = useState("active");
  const queryClient = useQueryClient();

  const queryParam = filter === "active" ? "?active=true" : "";
  const { data: orders, isLoading, error } = useQuery({
    queryKey: ["admin-orders", filter],
    queryFn: () => adminApi.getOrders(queryParam),
    refetchInterval: 4000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  const getNextAction = (order) => {
    if (order.order_type === "pickup" && order.status === "ready") {
      return { next: "completed", label: "Complete" };
    }
    return NEXT_STATUS[order.status] || null;
  };

  return (
    <>
      <Helmet>
        <title>Live Orders — Kitchen Admin</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-text">Orders Board</h1>
          <p className="text-sm text-text-muted">
            Auto-refreshes every 4 seconds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("active")}
            className={`px-4 min-h-[44px] rounded-md border text-sm font-medium cursor-pointer ${
              filter === "active"
                ? "bg-accent text-white border-accent"
                : "bg-surface text-text-muted"
            }`}
          >
            Active
          </button>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-4 min-h-[44px] rounded-md border text-sm font-medium cursor-pointer ${
              filter === "all"
                ? "bg-accent text-white border-accent"
                : "bg-surface text-text-muted"
            }`}
          >
            All recent
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="bg-surface border rounded-lg p-6 text-text-muted">
          Loading orders...
        </div>
      )}

      {error && (
        <div className="bg-surface border rounded-lg p-6 text-danger">
          Could not load orders: {error.message}
        </div>
      )}

      {!isLoading && !error && orders?.length === 0 && (
        <div className="bg-surface border rounded-lg p-8 text-center text-text-muted">
          No {filter === "active" ? "active " : ""}orders right now.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(orders || []).map((order) => {
          const nextAction = getNextAction(order);
          return (
            <div
              key={order.id}
              className="bg-surface border rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="font-semibold text-lg text-text hover:underline"
                    >
                      Order #{order.id}
                    </Link>
                    <p className="text-sm text-text-muted">
                      {order.customer_name} ·{" "}
                      <span className="capitalize">{order.order_type}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 rounded border bg-surface-muted text-xs font-medium uppercase">
                      {order.status.replaceAll("_", " ")}
                    </span>
                    <p className="text-xs text-text-muted mt-1 uppercase">
                      {order.payment_status}
                    </p>
                  </div>
                </div>

                <ul className="border-t border-b py-2 my-2 space-y-1 text-sm">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span>
                        {item.quantity}x {item.name_snapshot}
                        {item.note ? ` (${item.note})` : ""}
                      </span>
                      <span className="text-text-muted whitespace-nowrap">
                        {formatMoney(item.unit_price_pesewas * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex justify-between text-sm font-semibold">
                  <span>Total</span>
                  <span>{formatMoney(order.total_pesewas)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {nextAction && (
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        id: order.id,
                        status: nextAction.next,
                      })
                    }
                    className="flex-1 min-h-[44px] px-4 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover cursor-pointer"
                  >
                    {nextAction.label}
                  </button>
                )}

                <a
                  href={whatsappLink(order.customer_phone, order.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
                >
                  <MessageCircle className="w-4 h-4 text-success" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
