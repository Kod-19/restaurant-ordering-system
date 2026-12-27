import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Search, X } from "lucide-react";
import { adminApi } from "../../api/adminClient";
import { formatMoney } from "../../lib/formatMoney";

export function AdminMenuPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const queryClient = useQueryClient();

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-menu"],
    queryFn: adminApi.getMenuItems,
  });

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: adminApi.getCategories,
  });

  const toggleMutation = useMutation({
    mutationFn: (payload) => adminApi.updateMenuItem(payload.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-menu"] });
    },
  });

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items || []).filter((item) => {
      const matchesCat =
        categoryFilter === "all" || String(item.category) === categoryFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.category_name || "").toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [items, search, categoryFilter]);

  return (
    <>
      <Helmet>
        <title>Menu Management — Kitchen Admin</title>
      </Helmet>

      <div className="flex items-center justify-between gap-4 mb-5">
        <h1 className="text-2xl font-semibold text-text">Menu Items</h1>
        <Link
          to="/admin/menu/new"
          className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover"
        >
          Add dish
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes..."
            className="w-full pl-9 pr-10 min-h-[44px] border rounded-md bg-surface text-sm text-text"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear menu search"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-text-muted hover:text-text cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="px-3 min-h-[44px] border rounded-md bg-surface text-sm text-text"
        >
          <option value="all">All categories</option>
          {(categories || []).map((cat) => (
            <option key={cat.id} value={String(cat.id)}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="bg-surface border rounded-lg p-6">Loading menu...</div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-surface border rounded-lg p-8 text-center text-text-muted">
          No dishes match your filter.
        </div>
      ) : (
        <div className="bg-surface border rounded-lg divide-y">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-medium text-text">{item.name}</p>
                <p className="text-sm text-text-muted">
                  {item.category_name || "Uncategorized"} ·{" "}
                  {formatMoney(item.price_pesewas)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    toggleMutation.mutate({
                      id: item.id,
                      is_popular: !item.is_popular,
                    })
                  }
                  className={`px-3 min-h-[40px] rounded-md border text-xs font-medium cursor-pointer ${
                    item.is_popular
                      ? "bg-accent text-white border-accent"
                      : "bg-surface text-text-muted"
                  }`}
                >
                  {item.is_popular ? "Popular" : "Set popular"}
                </button>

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
