import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AdminLayout } from "./components/AdminLayout";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { HomePage } from "./pages/public/HomePage";
import { MenuPage } from "./pages/public/MenuPage";
import { CartPage } from "./pages/public/CartPage";
import { CheckoutPage } from "./pages/public/CheckoutPage";
import { OrderStatusPage } from "./pages/public/OrderStatusPage";
import { MyOrdersPage } from "./pages/public/MyOrdersPage";

const AdminLoginPage = lazy(() =>
  import("./pages/admin/AdminLoginPage").then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import("./pages/admin/AdminOrdersPage").then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminOrderDetailPage = lazy(() =>
  import("./pages/admin/AdminOrderDetailPage").then((m) => ({
    default: m.AdminOrderDetailPage,
  }))
);
const AdminMenuPage = lazy(() =>
  import("./pages/admin/AdminMenuPage").then((m) => ({
    default: m.AdminMenuPage,
  }))
);
const AdminMenuItemFormPage = lazy(() =>
  import("./pages/admin/AdminMenuItemFormPage").then((m) => ({
    default: m.AdminMenuItemFormPage,
  }))
);
const AdminSalesPage = lazy(() =>
  import("./pages/admin/AdminSalesPage").then((m) => ({
    default: m.AdminSalesPage,
  }))
);
const AdminCustomersPage = lazy(() =>
  import("./pages/admin/AdminCustomersPage").then((m) => ({
    default: m.AdminCustomersPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import("./pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

export default function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-bg text-text-muted">
            Loading...
          </div>
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              <Layout>
                <HomePage />
              </Layout>
            }
          />
          <Route
            path="/menu"
            element={
              <Layout>
                <MenuPage />
              </Layout>
            }
          />
          <Route
            path="/cart"
            element={
              <Layout>
                <CartPage />
              </Layout>
            }
          />
          <Route
            path="/checkout"
            element={
              <Layout>
                <CheckoutPage />
              </Layout>
            }
          />
          <Route
            path="/order/:token"
            element={
              <Layout>
                <OrderStatusPage />
              </Layout>
            }
          />
          <Route
            path="/orders"
            element={
              <Layout>
                <MyOrdersPage />
              </Layout>
            }
          />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route
                path="/admin"
                element={<Navigate to="/admin/orders" replace />}
              />
              <Route path="/admin/orders" element={<AdminOrdersPage />} />
              <Route path="/admin/customers" element={<AdminCustomersPage />} />
              <Route
                path="/admin/orders/:id"
                element={<AdminOrderDetailPage />}
              />
              <Route path="/admin/menu" element={<AdminMenuPage />} />
              <Route
                path="/admin/menu/new"
                element={<AdminMenuItemFormPage />}
              />
              <Route
                path="/admin/menu/:id"
                element={<AdminMenuItemFormPage />}
              />
              <Route path="/admin/sales" element={<AdminSalesPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          <Route
            path="*"
            element={
              <Layout>
                <div className="bg-surface border rounded-lg p-8 text-center">
                  <h1 className="text-xl font-semibold mb-2">Page not found</h1>
                  <p className="text-text-muted">
                    The page you are looking for does not exist.
                  </p>
                </div>
              </Layout>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
