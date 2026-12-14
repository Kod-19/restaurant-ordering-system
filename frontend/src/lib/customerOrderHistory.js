const STORAGE_KEY = "mama_esis_order_history_v1";
const MAX_HISTORY_ITEMS = 30;

function isValidReference(value) {
  return (
    value &&
    typeof value === "object" &&
    typeof value.public_token === "string" &&
    value.public_token.length > 0
  );
}

export function loadCustomerOrderHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidReference) : [];
  } catch {
    return [];
  }
}

export function saveOrderToHistory(order) {
  if (!isValidReference(order)) return loadCustomerOrderHistory();

  const existing = loadCustomerOrderHistory();
  const entry = {
    public_token: order.public_token,
    id: order.id,
    customer_name: order.customer_name || "",
    order_type: order.order_type || "",
    total_pesewas: order.total_pesewas || 0,
    status: order.status || "pending_payment",
    payment_status: order.payment_status || "unpaid",
    created_at: order.created_at || new Date().toISOString(),
  };
  const next = [
    entry,
    ...existing.filter(
      (item) => item.public_token !== order.public_token
    ),
  ].slice(0, MAX_HISTORY_ITEMS);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Order history is optional when browser storage is unavailable.
  }

  return next;
}

export function clearCustomerOrderHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The page should still work when browser storage is unavailable.
  }
}
