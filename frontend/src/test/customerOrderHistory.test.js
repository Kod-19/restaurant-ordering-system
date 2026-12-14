import { describe, expect, it } from "vitest";
import {
  clearCustomerOrderHistory,
  loadCustomerOrderHistory,
  saveOrderToHistory,
} from "../lib/customerOrderHistory";

describe("customer order history storage", () => {
  it("saves unique orders newest first and clears history", () => {
    saveOrderToHistory({
      public_token: "token-one",
      id: 1,
      customer_name: "Ama",
      order_type: "pickup",
      total_pesewas: 6500,
      status: "received",
      payment_status: "paid",
      created_at: "2026-12-14T10:00:00Z",
    });
    saveOrderToHistory({
      public_token: "token-two",
      id: 2,
      customer_name: "Kwame",
      order_type: "delivery",
      total_pesewas: 10500,
      status: "preparing",
      payment_status: "paid",
      created_at: "2026-12-14T11:00:00Z",
    });
    saveOrderToHistory({
      public_token: "token-one",
      id: 1,
      customer_name: "Ama",
      order_type: "pickup",
      total_pesewas: 6500,
      status: "completed",
      payment_status: "paid",
      created_at: "2026-12-14T10:00:00Z",
    });

    expect(
      loadCustomerOrderHistory().map((order) => order.public_token)
    ).toEqual(["token-one", "token-two"]);
    expect(loadCustomerOrderHistory()[0].status).toBe("completed");

    clearCustomerOrderHistory();
    expect(loadCustomerOrderHistory()).toEqual([]);
  });
});
