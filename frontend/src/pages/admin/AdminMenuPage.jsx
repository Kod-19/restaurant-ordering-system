import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

export function AdminMenuPage() {
  const queryClient = useQueryClient();
  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-menu"],
    queryFn: adminApi.getMenuItems,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_available }) =>
      adminApi.updateMenuItem(id, { is_available }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-menu"] });
    },
  });

  return (
    <>
      <Helmet>
        <title>Menu Management — Kitchen Admin</title>
      </Helmet>

      <div className="flex items-center justify-between gap-3 mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-text">Menu Items</h1>
        <Link
          to="/admin/menu/new"
          className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover"
        >
          Add dish
        </Link>
      </div>

      {isLoading ? (
        <div className="bg-surface border rounded-lg p-6">Loading menu...</div>
      ) : (
        <div className="bg-surface border rounded-lg divide-y">
          {(items || []).map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <p className="font-medium text-text">{item.name}</p>
                <p className="text-sm text-text-muted">
                  {item.category_name || "Uncategorized"} ·{" "}
                  {formatMoney(item.price_pesewas)}
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() =>
                    toggleMutation.mutate({
                      id: item.id,
                      is_available: !item.is_available,
                    })
                  }
                  className={`px-3 min-h-[40px] rounded-md border text-xs font-medium cursor-pointer ${
                    item.is_available
                      ? "bg-surface text-success"
                      : "bg-surface-muted text-danger"
                  }`}
                >
                  {item.is_available ? "Available" : "Sold out"}
                </button>

                <Link
                  to={`/admin/menu/${item.id}`}
                  className="px-3 min-h-[40px] inline-flex items-center rounded-md border text-sm text-text hover:bg-surface-muted"
                >
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
