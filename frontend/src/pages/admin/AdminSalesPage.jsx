import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

export function AdminSalesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-sales"],
    queryFn: adminApi.getSalesSummary,
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-44 bg-surface-muted rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-surface border rounded-lg p-5 h-24" />
          <div className="bg-surface border rounded-lg p-5 h-24" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface border rounded-lg p-5 h-44" />
          <div className="bg-surface border rounded-lg p-5 h-44" />
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Sales Summary — Kitchen Admin</title>
      </Helmet>

      <h1 className="text-xl sm:text-2xl font-semibold text-text mb-6">Sales Summary</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div className="bg-surface border rounded-lg p-4 sm:p-5">
          <p className="text-sm text-text-muted">Today&apos;s Paid Orders</p>
          <p className="text-3xl font-semibold mt-1">{data.today.orders_count}</p>
        </div>
        <div className="bg-surface border rounded-lg p-4 sm:p-5">
          <p className="text-sm text-text-muted">Today&apos;s Revenue</p>
          <p className="text-3xl font-semibold mt-1">
            {formatMoney(data.today.revenue_pesewas)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-surface border rounded-lg p-4 sm:p-5">
          <h2 className="font-semibold mb-3">Last 7 Days</h2>
          {data.daily.length === 0 ? (
            <p className="text-sm text-text-muted">No paid orders yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {data.daily.map((day) => (
                <li key={day.date} className="py-2 flex justify-between gap-2">
                  <span>
                    {day.date} ({day.orders_count} orders)
                  </span>
                  <span className="font-medium">
                    {formatMoney(day.revenue_pesewas)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-surface border rounded-lg p-4 sm:p-5">
          <h2 className="font-semibold mb-3">Top Items (7 Days)</h2>
          {data.top_items.length === 0 ? (
            <p className="text-sm text-text-muted">No items sold yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {data.top_items.map((item) => (
                <li key={item.name} className="py-2 flex justify-between gap-2">
                  <span>
                    {item.name} ({item.quantity_sold} sold)
                  </span>
                  <span className="font-medium">
                    {formatMoney(item.revenue_pesewas)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
