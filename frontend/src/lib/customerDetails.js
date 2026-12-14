const STORAGE_KEY = "mama_esis_customer_details_v1";

const EMPTY_DETAILS = {
  customer_name: "",
  customer_phone: "",
  delivery_address: "",
};

export function loadCustomerDetails() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_DETAILS };

    const saved = JSON.parse(raw);
    return {
      customer_name:
        typeof saved.customer_name === "string" ? saved.customer_name : "",
      customer_phone:
        typeof saved.customer_phone === "string" ? saved.customer_phone : "",
      delivery_address:
        typeof saved.delivery_address === "string"
          ? saved.delivery_address
          : "",
    };
  } catch {
    return { ...EMPTY_DETAILS };
  }
}

export function saveCustomerDetails(details) {
  const saved = {
    customer_name: details.customer_name?.trim() || "",
    customer_phone: details.customer_phone?.trim() || "",
    delivery_address: details.delivery_address?.trim() || "",
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // The checkout should still work when storage is unavailable.
  }

  return saved;
}

export function clearCustomerDetails() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The checkout should still work when storage is unavailable.
  }
}
