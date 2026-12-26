import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import {
  Columns3,
  List,
  MessageCircle,
  Search,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

const NEXT_STATUS = {
  pending_payment: { next: "received", label: "Mark received" },
  received: { next: "preparing", label: "Start preparing" },
  preparing: { next: "ready", label: "Mark ready" },
  ready: { next: "out_for_delivery", label: "Out for delivery" },
  out_for_delivery: { next: "completed", label: "Complete" },
};

const ALL_STATUSES = [
  { value: "pending_payment", label: "Pending payment" },
  { value: "received", label: "New / Received" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const BOARD_COLUMNS = [
  { key: "received", label: "New" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "out_for_delivery", label: "Out for delivery" },
];

const ACTIVE_STATUSES = ["received", "preparing", "ready", "out_for_delivery"];

const LIST_TABS = [
  { key: "active", label: "Active" },
  { key: "received", label: "New" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "all", label: "All recent" },
];

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 660;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Ignore audio errors
  }
}

function whatsappLink(phone, orderId) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Hello! Regarding your Mama Esi's Kitchen order #${orderId}.`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export function AdminOrdersPage() {
  const [viewMode, setViewMode] = useState("board");
  const [tab, setTab] = useState("active");
  const [search, setSearch] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const seenIdsRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: orders, isLoading, error } = useQuery({
    queryKey: ["admin-orders", "all"],
    queryFn: () => adminApi.getOrders(""),
    refetchInterval: 4000,
  });

  useEffect(() => {
    if (!orders) return;
    const currentIds = new Set(orders.map((o) => o.id));
    if (seenIdsRef.current !== null && soundEnabled) {
      const hasNew = orders.some(
        (o) => !seenIdsRef.current.has(o.id) && o.status === "received"
      );
      if (hasNew) playBeep();
    }
    seenIdsRef.current = currentIds;
  }, [orders, soundEnabled]);

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  const bulkMutation = useMutation({
    mutationFn: ({ ids, status }) =>
      Promise.all(ids.map((id) => adminApi.updateOrderStatus(id, status))),
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  const searchFiltered = useMemo(() => {
    const list = orders || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (o) =>
        String(o.id).includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        (o.customer_phone || "").toLowerCase().includes(q)
    );
  }, [orders, search]);

  const counts = useMemo(() => {
    return {
      active: searchFiltered.filter((o) => ACTIVE_STATUSES.includes(o.status))
        .length,
      received: searchFiltered.filter((o) => o.status === "received").length,
      preparing: searchFiltered.filter((o) => o.status === "preparing").length,
      ready: searchFiltered.filter((o) => o.status === "ready").length,
      out_for_delivery: searchFiltered.filter(
        (o) => o.status === "out_for_delivery"
      ).length,
      all: searchFiltered.length,
    };
  }, [searchFiltered]);

  const listOrders = useMemo(() => {
    if (tab === "active") {
      return searchFiltered.filter((o) => ACTIVE_STATUSES.includes(o.status));
    }
    if (tab === "all") {
      return searchFiltered;
    }
    return searchFiltered.filter((o) => o.status === tab);
  }, [searchFiltered, tab]);

  const getNextAction = (order) => {
    if (order.order_type === "pickup" && order.status === "ready") {
      return { next: "completed", label: "Complete" };
    }
    return NEXT_STATUS[order.status] || null;
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectGroup = (groupOrders) => {
    const groupIds = groupOrders.map((o) => o.id);
    const allSelected =
      groupIds.length > 0 && groupIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !groupIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...groupIds])));
    }
  };

  const renderOrderCard = (order, compact = false) => {
    const nextAction = getNextAction(order);
    const isSelected = selectedIds.includes(order.id);

    return (
      <div
        key={order.id}
        className={`bg-surface border rounded-lg ${
          compact ? "p-3.5" : "p-5"
        } flex flex-col justify-between gap-3`}
      >
        <div>
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => toggleSelect(order.id)}
                aria-label={`Select order #${order.id}`}
                className="mt-1.5 w-4 h-4 cursor-pointer shrink-0"
              />
              <div className="min-w-0">
                <Link
                  to={`/admin/orders/${order.id}`}
                  className="font-semibold text-base text-text hover:underline"
                >
                  #{order.id}
                </Link>
                <p className="text-sm text-text-muted truncate">
                  {order.customer_name} ·{" "}
                  <span className="capitalize">{order.order_type}</span>
                </p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded border bg-surface-muted text-[11px] font-medium uppercase whitespace-nowrap">
              {order.payment_status}
            </span>
          </div>

          <ul className="border-t border-b py-2 my-2 space-y-1 text-xs sm:text-sm">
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

        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-2">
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
                className="flex-1 min-h-[40px] px-3 rounded-md bg-accent text-white text-xs sm:text-sm font-medium hover:bg-accent-hover cursor-pointer"
              >
                {nextAction.label}
              </button>
            )}

            <a
              href={whatsappLink(order.customer_phone, order.id)}
              target="_blank"
              rel="noreferrer"
              aria-label={`Message ${order.customer_name} on WhatsApp`}
              className="inline-flex items-center justify-center gap-1 px-2.5 min-h-[40px] rounded-md border bg-surface text-xs font-medium text-text hover:bg-surface-muted"
            >
              <MessageCircle className="w-4 h-4 text-success" />
              {!compact && <span>WhatsApp</span>}
            </a>
          </div>

          <select
            aria-label={`Change status for order #${order.id}`}
            value={order.status}
            disabled={statusMutation.isPending}
            onChange={(e) =>
              statusMutation.mutate({ id: order.id, status: e.target.value })
            }
            className="w-full px-2.5 min-h-[36px] rounded-md border bg-surface-muted text-xs font-medium text-text cursor-pointer"
          >
            {ALL_STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                Status: {st.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  return (
    <>
      <Helmet>
        <title>Live Orders — Kitchen Admin</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-text">Orders Board</h1>
          <p className="text-sm text-text-muted">
            {counts.active} active · Auto-refreshes every 4 seconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border rounded-md bg-surface overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium cursor-pointer ${
                viewMode === "board"
                  ? "bg-accent text-white"
                  : "text-text-muted hover:text-text"
              }`}
            >
              <Columns3 className="w-4 h-4" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium border-l cursor-pointer ${
                viewMode === "list"
                  ? "bg-accent text-white"
                  : "text-text-muted hover:text-text"
              }`}
            >
              <List className="w-4 h-4" />
              <span>List</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3 min-h-[40px] rounded-md border text-xs font-medium cursor-pointer ${
              soundEnabled
                ? "bg-accent-subtle text-accent"
                : "bg-surface text-text-muted hover:text-text"
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Sound: On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                <span>Sound: Off</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order #, customer name, or phone..."
          className="w-full pl-9 pr-10 min-h-[44px] border rounded-md bg-surface text-sm text-text"
        />
        {search && (
          <button
            type="button"
            aria-label="Clear order search"
            onClick={() => setSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-text-muted hover:text-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="bg-surface border rounded-lg p-3 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-semibold text-text">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-text-muted hover:text-text underline cursor-pointer"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { status: "preparing", label: "Move → Preparing" },
              { status: "ready", label: "Move → Ready" },
              { status: "out_for_delivery", label: "Move → Out for delivery" },
              { status: "completed", label: "Complete selected" },
            ].map((action) => (
              <button
                key={action.status}
                type="button"
                disabled={bulkMutation.isPending}
                onClick={() =>
                  bulkMutation.mutate({
                    ids: selectedIds,
                    status: action.status,
                  })
                }
                className="px-3 min-h-[36px] rounded-md border bg-surface text-xs font-medium text-text hover:bg-surface-muted cursor-pointer"
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-surface border rounded-lg p-5 h-52 space-y-3"
            >
              <div className="h-5 w-28 bg-surface-muted rounded" />
              <div className="h-4 w-44 bg-surface-muted rounded" />
              <div className="h-16 bg-surface-muted rounded" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="bg-surface border rounded-lg p-6 text-danger">
          Could not load orders: {error.message}
        </div>
      )}

      {!isLoading && !error && viewMode === "board" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
          {BOARD_COLUMNS.map((col) => {
            const colOrders = searchFiltered.filter((o) => o.status === col.key);
            const allColSelected =
              colOrders.length > 0 &&
              colOrders.every((o) => selectedIds.includes(o.id));

            return (
              <section
                key={col.key}
                className="bg-surface-muted border rounded-lg p-3 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <h2 className="text-sm font-semibold text-text">
                    {col.label}{" "}
                    <span className="text-text-muted font-normal">
                      ({colOrders.length})
                    </span>
                  </h2>
                  {colOrders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleSelectGroup(colOrders)}
                      className="text-xs text-accent hover:underline cursor-pointer"
                    >
                      {allColSelected ? "Deselect" : "Select all"}
                    </button>
                  )}
                </div>

                {colOrders.length === 0 ? (
                  <div className="bg-surface border rounded-md p-4 text-center text-xs text-text-muted">
                    No orders
                  </div>
                ) : (
                  <div className="space-y-3">
                    {colOrders.map((order) => renderOrderCard(order, true))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {!isLoading && !error && viewMode === "list" && (
        <>
          <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {LIST_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`px-3.5 min-h-[40px] rounded-md border text-sm font-medium whitespace-nowrap cursor-pointer ${
                    tab === t.key
                      ? "bg-accent text-white border-accent"
                      : "bg-surface text-text-muted hover:text-text"
                  }`}
                >
                  {t.label} ({counts[t.key]})
                </button>
              ))}
            </div>

            {listOrders.length > 0 && (
              <button
                type="button"
                onClick={() => toggleSelectGroup(listOrders)}
                className="text-xs text-accent hover:underline cursor-pointer"
              >
                {listOrders.every((o) => selectedIds.includes(o.id))
                  ? "Deselect all"
                  : "Select all visible"}
              </button>
            )}
          </div>

          {listOrders.length === 0 ? (
            <div className="bg-surface border rounded-lg p-8 text-center text-text-muted">
              No matching orders right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {listOrders.map((order) => renderOrderCard(order, false))}
            </div>
          )}
        </>
      )}
    </>
  );
}
