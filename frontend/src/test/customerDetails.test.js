import { describe, expect, it } from "vitest";
import {
  clearCustomerDetails,
  loadCustomerDetails,
  saveCustomerDetails,
} from "../lib/customerDetails";
import { createWhatsAppLink } from "../lib/whatsapp";

describe("customer details storage", () => {
  it("saves, loads, and clears customer details", () => {
    saveCustomerDetails({
      customer_name: "  Kwame Mensah  ",
      customer_phone: " 0241234567 ",
      delivery_address: "  Osu, Accra ",
      notes: "not saved",
    });

    expect(loadCustomerDetails()).toEqual({
      customer_name: "Kwame Mensah",
      customer_phone: "0241234567",
      delivery_address: "Osu, Accra",
    });

    clearCustomerDetails();
    expect(loadCustomerDetails()).toEqual({
      customer_name: "",
      customer_phone: "",
      delivery_address: "",
    });
  });
});

describe("WhatsApp links", () => {
  it("normalizes Ghanaian local numbers", () => {
    expect(
      createWhatsAppLink("0241234567", "Hello, I'd like to order.")
    ).toBe(
      "https://wa.me/233241234567?text=Hello%2C%20I'd%20like%20to%20order."
    );
  });

  it("returns an empty link without a phone number", () => {
    expect(createWhatsAppLink("", "Hello")).toBe("");
  });
});
