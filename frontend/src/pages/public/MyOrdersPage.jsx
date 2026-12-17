import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { Clock3, RefreshCw, Trash2 } from "lucide-react";
import { api } from "../../api/client";
import { formatMoney } from "../../lib/formatMoney";
import {
  clearCustomerOrderHistory,
  loadCustomerOrderHistory,
} from "../../lib/customerOrderHistory";
import { useCart } from "../../context/CartContext";

const STATUS_LABELS = {
  pending_payment: "Awaiting payment",
  received: "Order received",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function MyOrdersPage() {
  const [references, setReferences] = useState(loadCustomerOrderHistory);
  const [filter, setFilter] = useState("active");
  const navigate = useNavigate();
  const { addItem, showFeedback } = useCart();
  const { data: categories } = useQuery({
    queryKey: ["menu"],
    queryFn: api.getMenu,
  });
  const queries = useQueries({
    queries: references.map((reference) => ({
      queryKey: ["order", reference.public_token],
      queryFn: () => api.getOrder(reference.public_token),
      refetchInterval: 5000,
    })),
  });

  const isFetching = queries.some((query) => query.isFetching);
  const orders = references
    .map((reference, index) => {
      const order = queries[index]?.data;
      return {
        ...reference,
        ...(order || {}),
        query: queries[index],
      };
    })
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  const visibleOrders = orders.filter((order) => {
    const isPast = ["completed", "cancelled"].includes(order.status);
    return filter === "past" ? isPast : !isPast;
  });

  const clearHistory = () => {
    clearCustomerOrderHistory();
    setReferences([]);
  };

  const reorder = (order) => {
    const menuItems = (categories || []).flatMap((category) => category.items);
    let addedCount = 0;

    for (const orderedItem of order.items || []) {
      const menuItem = menuItems.find(
        (item) => item.id === orderedItem.menu_item_id
      );
      if (!menuItem) continue;
      for (let index = 0; index < orderedItem.quantity; index += 1) {
        addItem(menuItem);
      }
      addedCount += orderedItem.quantity;
    }

    showFeedback(
      addedCount > 0
        ? `${addedCount} item${addedCount === 1 ? "" : "s"} added to cart`
        : "Those dishes are no longer available"
    );
    if (addedCount > 0) navigate("/cart");
  };

  return (
    <>
      <Helmet>
        <title>My Orders — Mama Esi&apos;s Kitchen</title>
      </Helmet>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold">My Orders</h1>
          <p className="text-sm text-text-muted">
            Orders placed on this device, with live status updates.
          </p>
        </div>
        {references.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-md border text-sm text-text-muted hover:text-danger"
          >
            <Trash2 className="w-4 h-4" />
            Clear history
          </button>
        )}
      </div>

      {references.length === 0 ? (
        <div className="bg-surface border rounded-lg p-8 text-center">
          <Clock3 className="w-8 h-8 mx-auto text-text-muted mb-3" />
          <h2 className="text-lg font-semibold">No saved orders yet</h2>
          <p className="text-sm text-text-muted mt-2 mb-4">
            Orders you place on this device will appear here.
          </p>
          <Link
            to="/menu"
            className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-md bg-accent text-white font-medium"
          >
            Browse menu
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span>
              {isFetching ? "Refreshing order status…" : "Status is up to date"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-lg border bg-surface p-1">
            {[
              ["active", "Active"],
              ["past", "Past"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                onClick={() => setFilter(value)}
                className={`min-h-11 rounded-md text-sm font-medium ${
                  filter === value
                    ? "bg-accent text-white"
                    : "text-text-muted hover:bg-surface-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {visibleOrders.length === 0 && (
            <div className="rounded-lg border bg-surface p-6 text-center text-sm text-text-muted">
              No {filter} orders yet.
            </div>
          )}

          {visibleOrders.map((order) => {
            const query = order.query;

            return (
              <article
                key={order.public_token}
                className="bg-surface border rounded-lg p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-text-muted">Order #{order.id}</p>
                    <h2 className="text-base sm:text-lg font-semibold mt-1">
                      {STATUS_LABELS[order.status] || order.status}
                    </h2>
                    <p className="text-sm text-text-muted">
                      {formatDate(order.created_at)} ·{" "}
                      <span className="capitalize">{order.order_type}</span>
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-lg font-semibold">
                      {formatMoney(order.total_pesewas)}
                    </p>
                    <span
                      className={`inline-block mt-1 text-xs uppercase ${
                        order.payment_status === "paid"
                          ? "text-success"
                          : order.payment_status === "failed"
                            ? "text-danger"
                            : "text-warning"
                      }`}
                    >
                      Payment: {order.payment_status}
                    </span>
                  </div>
                </div>

                {query?.isError && (
                  <p className="mt-3 text-sm text-danger">
                    This order could not be refreshed. Your saved reference is
                    still available.
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                  <p className="text-sm text-text-muted">
                    {order.items?.length
                      ? `${order.items.length} item${order.items.length === 1 ? "" : "s"}`
                      : "Saved order"}
                  </p>
                  <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
                    {filter === "past" && (
                      <button
                        type="button"
                        onClick={() => reorder(order)}
                        className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-md border text-sm font-medium text-text"
                      >
                        Reorder
                      </button>
                    )}
                    <Link
                      to={`/order/${order.public_token}`}
                      className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-md bg-accent text-white text-sm font-medium"
                    >
                      View order
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
