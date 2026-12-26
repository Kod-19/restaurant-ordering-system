import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/customers", label: "Customers" },
  { to: "/admin/menu", label: "Menu" },
  { to: "/admin/sales", label: "Sales" },
  { to: "/admin/settings", label: "Settings" },
];

export function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <header className="bg-surface border-b sticky top-0 z-20 print:hidden">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <Link to="/admin/orders" className="font-semibold text-base text-text">
              Kitchen Admin
            </Link>
            <nav className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 sm:gap-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                      isActive
                        ? "bg-accent-subtle text-accent"
                        : "text-text-muted hover:text-text"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="px-3 min-h-[40px] inline-flex items-center rounded-md border text-sm text-text-muted hover:text-text"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 min-h-[40px] rounded-md border text-sm text-text-muted hover:text-danger cursor-pointer"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-6">
        <Outlet />
      </main>
    </div>
  );
}
