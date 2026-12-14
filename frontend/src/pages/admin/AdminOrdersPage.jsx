import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Search,
} from "lucide-react";
import { adminApi } from "../../api/adminClient";
import { OrderDetailDrawer } from "../../components/OrderDetailDrawer";
import { formatMoney } from "../../lib/formatMoney";
import {
  buildOrderHistoryParams,
  formatOrderAge,
  isOrderOverdue,
} from "../../lib/orderHistory";
import { createWhatsAppLink } from "../../lib/whatsapp";

const NEXT_STATUS = {
  received: { next: "preparing", label: "Start preparing" },
  preparing: { next: "ready", label: "Mark ready" },
  ready: { next: "out_for_delivery", label: "Out for delivery" },
  out_for_delivery: { next: "completed", label: "Complete" },
};

const STATUS_LABELS = {
  pending_payment: "Awaiting payment",
  received: "Received",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

const DEFAULT_FILTERS = {
  page: 1,
  page_size: 25,
  ordering: "-created_at",
  search: "",
  status: "",
  payment_status: "",
  order_type: "",
  date_from: "",
  date_to: "",
  reconciliation: "",
};

function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getNextAction(order) {
  if (order.order_type === "pickup" && order.status === "ready") {
    return { next: "completed", label: "Complete" };
  }
  return NEXT_STATUS[order.status] || null;
}

export function AdminOrdersPage() {
  const [tab, setTab] = useState("live");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [exportError, setExportError] = useState("");
  const queryClient = useQueryClient();

  const liveQuery = useQuery({
    queryKey: ["admin-orders", "live"],
    queryFn: () => adminApi.getOrders("?active=true"),
    refetchInterval: 4000,
  });

  const historyParams = useMemo(
    () => buildOrderHistoryParams(filters),
    [filters]
  );
  const historyQuery = useQuery({
    queryKey: ["admin-orders", "history", historyParams],
    queryFn: () => adminApi.getOrders(`?${historyParams}`),
    enabled: tab === "history",
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  const exportMutation = useMutation({
    mutationFn: () => {
      const exportParams = buildOrderHistoryParams({
        ...filters,
        page: 1,
        page_size: 1000,
      });
      return adminApi.exportOrders(`?${exportParams}`);
    },
    onSuccess: (blob) => {
      setExportError("");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "order-history.csv";
      link.click();
      URL.revokeObjectURL(url);
    },
    onError: (error) => {
      setExportError(error.message || "Could not export order history.");
    },
  });

  const liveOrders = liveQuery.data || [];
  const liveCounts = liveOrders.reduce(
    (counts, order) => ({
      ...counts,
      [order.status]: (counts[order.status] || 0) + 1,
    }),
    {}
  );
  const historyData = historyQuery.data;
  const historyRows = historyData?.results || [];

  const updateFilter = (field, value) => {
    setFilters((current) => ({
      ...current,
      [field]: value,
      ...(field === "page" ? {} : { page: 1 }),
    }));
  };

  const clearFilters = () => setFilters(DEFAULT_FILTERS);

  return (
    <>
      <Helmet>
        <title>Orders — Kitchen Admin</title>
      </Helmet>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Order Management</h1>
          <p className="text-sm text-text-muted">
            Manage active work and search complete order history.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-md border bg-surface p-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setTab("live")}
            className={`px-3 sm:px-4 min-h-[44px] rounded-md text-sm font-medium ${
              tab === "live"
                ? "bg-accent text-white"
                : "text-text-muted hover:text-text"
            }`}
          >
            Live orders
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`px-3 sm:px-4 min-h-[44px] rounded-md text-sm font-medium ${
              tab === "history"
                ? "bg-accent text-white"
                : "text-text-muted hover:text-text"
            }`}
          >
            Order history
          </button>
        </div>
      </div>

      {tab === "live" ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {[
              ["received", "New"],
              ["preparing", "Preparing"],
              ["ready", "Ready"],
              ["out_for_delivery", "Out for delivery"],
            ].map(([status, label]) => (
              <div key={status} className="bg-surface border rounded-lg p-4">
                <p className="text-xs text-text-muted uppercase">{label}</p>
                <p className="text-2xl font-semibold mt-1">
                  {liveCounts[status] || 0}
                </p>
              </div>
            ))}
          </div>

          {liveQuery.isLoading && (
            <div className="bg-surface border rounded-lg p-6 text-text-muted">
              Loading live orders...
            </div>
          )}
          {liveQuery.error && (
            <div className="bg-surface border rounded-lg p-6 text-danger">
              Could not load live orders: {liveQuery.error.message}
            </div>
          )}
          {!liveQuery.isLoading &&
            !liveQuery.error &&
            liveOrders.length === 0 && (
              <div className="bg-surface border rounded-lg p-8 text-center text-text-muted">
                No active orders right now.
              </div>
            )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveOrders.map((order) => {
              const nextAction = getNextAction(order);
              const overdue = isOrderOverdue(order.created_at);
              const whatsappLink = createWhatsAppLink(
                order.customer_phone,
                `Hello! Regarding your Mama Esi's Kitchen order #${order.id}.`
              );

              return (
                <article
                  key={order.id}
                  className={`bg-surface border rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-3 ${
                    overdue ? "border-warning" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="text-left"
                      >
                        <span className="font-semibold text-base sm:text-lg hover:underline">
                          Order #{order.id}
                        </span>
                        <span className="block text-xs sm:text-sm text-text-muted">
                          {order.customer_name} ·{" "}
                          <span className="capitalize">{order.order_type}</span>
                        </span>
                      </button>
                      <div className="text-right">
                        <span className="inline-block px-2 py-1 rounded border bg-surface-muted text-[11px] font-medium uppercase">
                          {order.status.replaceAll("_", " ")}
                        </span>
                        <p
                          className={`text-xs mt-1 ${
                            overdue ? "text-warning" : "text-text-muted"
                          }`}
                        >
                          {formatOrderAge(order.created_at)}
                          {overdue ? " · overdue" : ""}
                        </p>
                      </div>
                    </div>

                    <ul className="border-t border-b py-2 my-3 space-y-1 text-xs sm:text-sm">
                      {order.items.slice(0, 2).map((item, index) => (
                        <li key={index} className="flex justify-between gap-2">
                          <span>
                            {item.quantity}x {item.name_snapshot}
                            {item.note ? ` (${item.note})` : ""}
                          </span>
                          <span className="hidden sm:inline text-text-muted whitespace-nowrap">
                            {formatMoney(
                              item.unit_price_pesewas * item.quantity
                            )}
                          </span>
                        </li>
                      ))}
                      {order.items.length > 2 && (
                        <li className="text-text-muted">
                          +{order.items.length - 2} more item
                          {order.items.length - 2 === 1 ? "" : "s"}
                        </li>
                      )}
                    </ul>
                    <div className="flex items-center justify-between">
                      <span>Total</span>
                      <span className="text-lg font-semibold">
                        {formatMoney(order.total_pesewas)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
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
                        className="flex-1 min-h-[44px] px-4 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover"
                      >
                        {nextAction.label}
                      </button>
                    )}
                    {whatsappLink && (
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] rounded-md border bg-surface text-sm font-medium hover:bg-surface-muted"
                      >
                        <MessageCircle className="w-4 h-4 text-success" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <section className="bg-surface border rounded-lg p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(event) =>
                    updateFilter("search", event.target.value)
                  }
                  placeholder="Search order, name, phone..."
                  className="w-full pl-9 pr-3 min-h-[44px] border rounded-md bg-surface"
                />
              </label>
              <select
                value={filters.status}
                onChange={(event) =>
                  updateFilter("status", event.target.value)
                }
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              >
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={filters.payment_status}
                onChange={(event) =>
                  updateFilter("payment_status", event.target.value)
                }
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              >
                <option value="">All payments</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="failed">Failed</option>
              </select>
              <select
                value={filters.order_type}
                onChange={(event) =>
                  updateFilter("order_type", event.target.value)
                }
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              >
                <option value="">All order types</option>
                <option value="delivery">Delivery</option>
                <option value="pickup">Pickup</option>
              </select>
              <input
                type="date"
                value={filters.date_from}
                onChange={(event) =>
                  updateFilter("date_from", event.target.value)
                }
                aria-label="Orders from date"
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              />
              <input
                type="date"
                value={filters.date_to}
                onChange={(event) =>
                  updateFilter("date_to", event.target.value)
                }
                aria-label="Orders to date"
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              />
              <select
                value={filters.reconciliation}
                onChange={(event) =>
                  updateFilter("reconciliation", event.target.value)
                }
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              >
                <option value="">All history</option>
                <option value="needs_attention">Needs attention</option>
              </select>
              <select
                value={filters.ordering}
                onChange={(event) =>
                  updateFilter("ordering", event.target.value)
                }
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              >
                <option value="-created_at">Newest first</option>
                <option value="created_at">Oldest first</option>
                <option value="-total_pesewas">Highest total</option>
                <option value="total_pesewas">Lowest total</option>
              </select>
              <select
                value={filters.page_size}
                onChange={(event) =>
                  updateFilter("page_size", Number(event.target.value))
                }
                className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
              >
                <option value="25">25 per page</option>
                <option value="50">50 per page</option>
                <option value="100">100 per page</option>
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm text-accent hover:underline"
              >
                Clear filters
              </button>
              <button
                type="button"
                disabled={exportMutation.isPending}
                onClick={() => exportMutation.mutate()}
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-md border bg-surface text-sm font-medium hover:bg-surface-muted"
              >
                <Download className="w-4 h-4" />
                {exportMutation.isPending ? "Exporting..." : "Export CSV"}
              </button>
            </div>
            {exportError && (
              <p className="mt-2 text-sm text-danger">{exportError}</p>
            )}
          </section>

          {historyQuery.isLoading && (
            <div className="bg-surface border rounded-lg p-6 text-text-muted">
              Loading order history...
            </div>
          )}
          {historyQuery.error && (
            <div className="bg-surface border rounded-lg p-6 text-danger">
              Could not load order history: {historyQuery.error.message}
            </div>
          )}

          {!historyQuery.isLoading && !historyQuery.error && (
            <>
              <div className="flex items-center justify-between gap-3 text-sm text-text-muted">
                <span>
                  {historyData?.count || 0} order
                  {(historyData?.count || 0) === 1 ? "" : "s"}
                </span>
                {filters.reconciliation === "needs_attention" && (
                  <span className="inline-flex items-center gap-1 text-warning">
                    <AlertTriangle className="w-4 h-4" />
                    Payment reconciliation
                  </span>
                )}
              </div>

              <div className="md:hidden space-y-3">
                {historyRows.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => setSelectedOrderId(order.id)}
                    className="w-full bg-surface border rounded-lg p-4 text-left"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">Order #{order.id}</p>
                        <p className="text-xs text-text-muted truncate">
                          {order.customer_name} · {order.customer_phone}
                        </p>
                      </div>
                      <p className="text-base font-semibold whitespace-nowrap">
                        {formatMoney(order.total_pesewas)}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-1 rounded border bg-surface-muted font-medium">
                        {STATUS_LABELS[order.status] || order.status}
                      </span>
                      <span className="text-text-muted uppercase">
                        {order.payment_status}
                      </span>
                      <span className="text-text-muted capitalize">
                        {order.order_type}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-text-muted">
                      {formatDateTime(order.created_at)}
                    </p>
                  </button>
                ))}
                {historyRows.length === 0 && (
                  <div className="bg-surface border rounded-lg p-8 text-center text-text-muted">
                    No orders match these filters.
                  </div>
                )}
              </div>

              <div className="hidden md:block overflow-x-auto bg-surface border rounded-lg">
                <table className="w-full min-w-[900px] text-sm">
                  <thead className="border-b bg-surface-muted">
                    <tr>
                      <th className="px-4 py-3 text-left">Order</th>
                      <th className="px-4 py-3 text-left">Customer</th>
                      <th className="px-4 py-3 text-left">Type</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-left">Payment</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-left">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {historyRows.map((order) => (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className="hover:bg-surface-muted cursor-pointer"
                      >
                        <td className="px-4 py-3 font-semibold">#{order.id}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium">{order.customer_name}</span>
                          <span className="block text-xs text-text-muted">
                            {order.customer_phone}
                          </span>
                        </td>
                        <td className="px-4 py-3 capitalize">{order.order_type}</td>
                        <td className="px-4 py-3">
                          {STATUS_LABELS[order.status] || order.status}
                        </td>
                        <td className="px-4 py-3 uppercase">
                          {order.payment_status}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {formatMoney(order.total_pesewas)}
                        </td>
                        <td className="px-4 py-3 text-text-muted">
                          {formatDateTime(order.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {historyRows.length === 0 && (
                  <div className="p-8 text-center text-text-muted">
                    No orders match these filters.
                  </div>
                )}
              </div>

              {historyData?.total_pages > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={filters.page <= 1}
                    onClick={() => updateFilter("page", filters.page - 1)}
                    className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-md border disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <span className="text-sm text-text-muted">
                    Page {historyData.page} of {historyData.total_pages}
                  </span>
                  <button
                    type="button"
                    disabled={filters.page >= historyData.total_pages}
                    onClick={() => updateFilter("page", filters.page + 1)}
                    className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-md border disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {selectedOrderId && (
        <OrderDetailDrawer
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </>
  );
}
