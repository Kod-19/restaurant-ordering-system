import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/public/HomePage";
import { MenuPage } from "./pages/public/MenuPage";
import { CartPage } from "./pages/public/CartPage";
import { CheckoutPage } from "./pages/public/CheckoutPage";
import { OrderStatusPage } from "./pages/public/OrderStatusPage";

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/:token" element={<OrderStatusPage />} />
          <Route
            path="*"
            element={
              <div className="bg-surface border rounded-lg p-8 text-center">
                <h1 className="text-xl font-semibold mb-2">Page not found</h1>
                <p className="text-text-muted">
                  The page you are looking for does not exist.
                </p>
              </div>
            }
          />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
