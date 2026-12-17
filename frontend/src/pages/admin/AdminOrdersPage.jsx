import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { MessageCircle, Search, Volume2, VolumeX, X } from "lucide-react";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

const NEXT_STATUS = {
  pending_payment: { next: "received", label: "Mark received" },
  received: { next: "preparing", label: "Start preparing" },
  preparing: { next: "ready", label: "Mark ready" },
  ready: { next: "out_for_delivery", label: "Out for delivery" },
  out_for_delivery: { next: "completed", label: "Complete" },
};

const ACTIVE_STATUSES = ["received", "preparing", "ready", "out_for_delivery"];

const TABS = [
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
  const [tab, setTab] = useState("active");
  const [search, setSearch] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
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

  const counts = useMemo(() => {
    const list = orders || [];
    return {
      active: list.filter((o) => ACTIVE_STATUSES.includes(o.status)).length,
      received: list.filter((o) => o.status === "received").length,
      preparing: list.filter((o) => o.status === "preparing").length,
      ready: list.filter((o) => o.status === "ready").length,
      out_for_delivery: list.filter((o) => o.status === "out_for_delivery").length,
      all: list.length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const list = orders || [];
    const byTab =
      tab === "active"
        ? list.filter((o) => ACTIVE_STATUSES.includes(o.status))
        : tab === "all"
        ? list
        : list.filter((o) => o.status === tab);

    const q = search.trim().toLowerCase();
    if (!q) return byTab;

    return byTab.filter(
      (o) =>
        String(o.id).includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        (o.customer_phone || "").toLowerCase().includes(q)
    );
  }, [orders, tab, search]);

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

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-text">Orders Board</h1>
          <p className="text-sm text-text-muted">
            Auto-refreshes every 4 seconds.
          </p>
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
              <span>Sound alert: On</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4" />
              <span>Sound alert: Off</span>
            </>
          )}
        </button>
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

      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        {TABS.map((t) => (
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

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-surface border rounded-lg p-5 h-52 space-y-3">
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

      {!isLoading && !error && filteredOrders.length === 0 && (
        <div className="bg-surface border rounded-lg p-8 text-center text-text-muted">
          No matching orders right now.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredOrders.map((order) => {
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
