import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { MessageCircle, Search, X } from "lucide-react";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

function whatsappLink(phone) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export function AdminCustomersPage() {
  const [search, setSearch] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-customers", search],
    queryFn: () => adminApi.getCustomers(search.trim()),
  });

  const customers = data?.customers || [];

  return (
    <>
      <Helmet>
        <title>Customers — Kitchen Admin</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-semibold text-text">Customers</h1>
          <p className="text-sm text-text-muted">
            Grouped by phone number with order counts and total paid spend.
          </p>
        </div>
        <Link
          to="/admin/sales"
          className="px-3.5 min-h-[40px] inline-flex items-center rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
        >
          View sales summary
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-surface border rounded-lg p-5">
          <p className="text-sm text-text-muted">Total Customers</p>
          <p className="text-3xl font-semibold mt-1">{data?.count ?? "—"}</p>
        </div>
        <div className="bg-surface border rounded-lg p-5">
          <p className="text-sm text-text-muted">Repeat Customers (2+ orders)</p>
          <p className="text-3xl font-semibold mt-1">
            {data?.repeat_count ?? "—"}
          </p>
        </div>
      </div>

      <div className="relative mb-5">
        <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer name or phone..."
          className="w-full pl-9 pr-10 min-h-[44px] border rounded-md bg-surface text-sm text-text"
        />
        {search && (
          <button
            type="button"
            aria-label="Clear customer search"
            onClick={() => setSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-text-muted hover:text-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isLoading && (
        <div className="bg-surface border rounded-lg divide-y">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="p-4 flex justify-between items-center gap-4">
              <div className="space-y-2">
                <div className="h-4 w-36 bg-surface-muted rounded" />
                <div className="h-3 w-28 bg-surface-muted rounded" />
              </div>
              <div className="h-8 w-24 bg-surface-muted rounded" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="bg-surface border rounded-lg p-6 text-danger">
          Could not load customers: {error.message}
        </div>
      )}

      {!isLoading && !error && customers.length === 0 && (
        <div className="bg-surface border rounded-lg p-8 text-center text-text-muted">
          No customers found.
        </div>
      )}

      {!isLoading && !error && customers.length > 0 && (
        <div className="bg-surface border rounded-lg divide-y">
          {customers.map((customer) => (
            <div
              key={customer.customer_phone}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-medium text-text">
                  {customer.customer_name || "Guest"}
                </p>
                <p className="text-sm text-text-muted">
                  {customer.customer_phone} · {customer.orders_count}{" "}
                  {customer.orders_count === 1 ? "order" : "orders"} (
                  {customer.paid_orders_count} paid)
                </p>
                {customer.last_order_at && (
                  <p className="text-xs text-text-muted mt-0.5">
                    Last order:{" "}
                    {new Date(customer.last_order_at).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right mr-1">
                  <p className="text-xs text-text-muted">Total spent</p>
                  <p className="font-semibold text-text">
                    {formatMoney(customer.total_spent_pesewas)}
                  </p>
                </div>

                {customer.last_order_id && (
                  <Link
                    to={`/admin/orders/${customer.last_order_id}`}
                    className="px-3 min-h-[40px] inline-flex items-center rounded-md border text-sm text-text hover:bg-surface-muted"
                  >
                    Latest order
                  </Link>
                )}

                <a
                  href={whatsappLink(customer.customer_phone)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-md border bg-surface text-sm font-medium text-text hover:bg-surface-muted"
                >
                  <MessageCircle className="w-4 h-4 text-success" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
