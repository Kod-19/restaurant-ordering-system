import { describe, expect, it } from "vitest";
import {
  buildOrderHistoryParams,
  formatOrderAge,
  isOrderOverdue,
} from "../lib/orderHistory";

describe("order history helpers", () => {
  it("builds only populated history filters", () => {
    const params = buildOrderHistoryParams({
      page: 2,
      page_size: 25,
      ordering: "-created_at",
      search: "Ama",
      status: "completed",
      payment_status: "",
      order_type: "delivery",
      date_from: "2026-12-01",
      date_to: "",
      reconciliation: "",
    });

    expect(params).toBe(
      "page=2&page_size=25&ordering=-created_at&search=Ama&status=completed&order_type=delivery&date_from=2026-12-01"
    );
  });

  it("formats and detects overdue order ages", () => {
    const now = new Date("2026-12-14T16:00:00Z");
    expect(formatOrderAge("2026-12-14T15:45:00Z", now)).toBe("15m ago");
    expect(isOrderOverdue("2026-12-14T15:29:00Z", now)).toBe(true);
    expect(isOrderOverdue("2026-12-14T15:45:00Z", now)).toBe(false);
  });
});
