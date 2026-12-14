export function buildOrderHistoryParams(filters) {
  const params = new URLSearchParams({
    page: String(filters.page),
    page_size: String(filters.page_size),
    ordering: filters.ordering,
  });

  const optionalFields = [
    "search",
    "status",
    "payment_status",
    "order_type",
    "date_from",
    "date_to",
    "reconciliation",
  ];

  optionalFields.forEach((field) => {
    if (filters[field]) {
      params.set(field, filters[field]);
    }
  });

  return params.toString();
}

export function formatOrderAge(createdAt, now = new Date()) {
  const created = new Date(createdAt);
  const minutes = Math.max(
    0,
    Math.floor((now.getTime() - created.getTime()) / 60000)
  );

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function isOrderOverdue(createdAt, now = new Date()) {
  return now.getTime() - new Date(createdAt).getTime() > 30 * 60 * 1000;
}
