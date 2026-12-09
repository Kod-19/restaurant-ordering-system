import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { formatMoney } from "../lib/formatMoney";
import { CartProvider, useCart } from "../context/CartContext";
import { CartPage } from "../pages/public/CartPage";

describe("formatMoney", () => {
  it("formats pesewas into Ghana Cedis", () => {
    expect(formatMoney(4500)).toBe("GH₵ 45.00");
    expect(formatMoney(0)).toBe("GH₵ 0.00");
    expect(formatMoney(850)).toBe("GH₵ 8.50");
  });
});

function CartHarness() {
  const { addItem, items, subtotalPesewas } = useCart();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          addItem({ id: 1, name: "Jollof Rice", price_pesewas: 6500 })
        }
      >
        Add Jollof
      </button>
      <div data-testid="count">{items.length}</div>
      <div data-testid="subtotal">{subtotalPesewas}</div>
      <CartPage />
    </div>
  );
}

describe("CartContext and CartPage", () => {
  it("shows empty state and updates cart quantities", () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <CartProvider>
            <CartHarness />
          </CartProvider>
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText("Add Jollof"));
    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("6500");

    fireEvent.click(screen.getByLabelText("Increase quantity of Jollof Rice"));
    expect(screen.getByTestId("subtotal")).toHaveTextContent("13000");

    fireEvent.click(screen.getByLabelText("Remove Jollof Rice"));
    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
  });
});
