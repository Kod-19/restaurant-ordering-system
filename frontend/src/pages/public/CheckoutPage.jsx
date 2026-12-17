import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Helmet } from "react-helmet-async";
import { Check, Smartphone } from "lucide-react";
import { api } from "../../api/client";
import { saveLastOrderToken } from "../../components/Layout";
import { useCart } from "../../context/CartContext";
import {
  clearCustomerDetails,
  loadCustomerDetails,
  saveCustomerDetails,
} from "../../lib/customerDetails";
import { formatMoney } from "../../lib/formatMoney";
import { saveOrderToHistory } from "../../lib/customerOrderHistory";

const checkoutSchema = z
  .object({
    customer_name: z.string().trim().min(2, "Enter your name"),
    customer_phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s\-]{7,20}$/, "Enter a valid phone number"),
    order_type: z.enum(["delivery", "pickup"]),
    delivery_address: z.string().trim().optional().default(""),
    notes: z.string().trim().optional().default(""),
  })
  .refine(
    (data) =>
      data.order_type !== "delivery" || data.delivery_address.length > 0,
    {
      message: "Delivery address is required for delivery orders",
      path: ["delivery_address"],
    }
  );

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotalPesewas, clearCart } = useCart();
  const [submitError, setSubmitError] = useState("");
  const [savedDetails, setSavedDetails] = useState(loadCustomerDetails);

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      ...savedDetails,
      order_type: "delivery",
      notes: "",
    },
  });

  const orderType = watch("order_type");
  const deliveryFeePesewas =
    orderType === "delivery" ? settings?.delivery_fee_pesewas || 0 : 0;
  const totalPesewas = subtotalPesewas + deliveryFeePesewas;
  const hasSavedDetails = Boolean(
    savedDetails.customer_name ||
      savedDetails.customer_phone ||
      savedDetails.delivery_address
  );

  if (items.length === 0) {
    return (
      <div className="bg-surface border rounded-lg p-8 text-center">
        <p className="text-text-muted mb-4">
          Add items to your cart before checking out.
        </p>
        <Link
          to="/menu"
          className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-md bg-accent text-white font-medium hover:bg-accent-hover"
        >
          Browse menu
        </Link>
      </div>
    );
  }

  const onSubmit = async (values) => {
    setSubmitError("");
    try {
      const payload = {
        ...values,
        items: items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          note: item.note || "",
        })),
      };
      const order = await api.createOrder(payload);
      saveLastOrderToken(order.public_token);
      const details = saveCustomerDetails(values);
      setSavedDetails(details);
      saveOrderToHistory(order);
      clearCart();
      if (order.authorization_url) {
        window.location.href = order.authorization_url;
      } else {
        navigate(`/order/${order.public_token}`);
      }
    } catch (err) {
      setSubmitError(err.message || "Could not place order.");
    }
  };

  const clearSavedDetails = () => {
    clearCustomerDetails();
    setSavedDetails({
      customer_name: "",
      customer_phone: "",
      delivery_address: "",
    });
    reset({
      customer_name: "",
      customer_phone: "",
      order_type: "delivery",
      delivery_address: "",
      notes: "",
    });
  };

  return (
    <>
      <Helmet>
        <title>Checkout — Mama Esi&apos;s Kitchen</title>
      </Helmet>

      <div className="mb-4 flex items-center justify-between gap-2">
        <Link to="/cart" className="text-sm text-accent hover:underline">
          ← Back to cart
        </Link>
        <span className="text-xs text-text-muted">Step 2 of 3 · Checkout</span>
      </div>

      <h1 className="text-2xl font-semibold text-text mb-6">Checkout</h1>

      <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Checkout progress">
        {[
          ["Cart", "active"],
          ["Details", "current"],
          ["Payment", "next"],
        ].map(([label, state], index) => (
          <li
            key={label}
            className={`flex min-h-12 items-center gap-2 rounded-lg border px-2 text-xs font-medium ${
              state === "current"
                ? "border-accent bg-accent-subtle text-accent"
                : state === "active"
                  ? "bg-surface text-success"
                  : "bg-surface-muted text-text-muted"
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${
                state === "active"
                  ? "bg-success text-white"
                  : state === "current"
                    ? "bg-accent text-white"
                    : "bg-white text-text-muted"
              }`}
            >
              {state === "active" ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="md:col-span-3 bg-surface border rounded-lg p-4 sm:p-5 space-y-4"
        >
          {submitError && (
            <div className="p-3 rounded-md bg-surface-muted border text-sm text-danger">
              {submitError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Order type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 px-3 min-h-[44px] border rounded-md cursor-pointer">
                <input
                  type="radio"
                  value="delivery"
                  {...register("order_type")}
                />
                <span className="text-sm font-medium">Delivery</span>
              </label>
              <label className="flex items-center gap-2 px-3 min-h-[44px] border rounded-md cursor-pointer">
                <input type="radio" value="pickup" {...register("order_type")} />
                <span className="text-sm font-medium">Pickup</span>
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="customer_name"
              className="block text-sm font-medium text-text mb-1"
            >
              Your name
            </label>
            <input
              id="customer_name"
              type="text"
              {...register("customer_name")}
              placeholder="e.g. Kwame Mensah"
              className="w-full px-3 min-h-[44px] border rounded-md bg-surface text-text"
            />
            {errors.customer_name && (
              <p className="text-xs text-danger mt-1">
                {errors.customer_name.message}
              </p>
            )}
          </div>

          {hasSavedDetails && (
            <div className="flex items-center justify-between gap-3 rounded-md bg-surface-muted border px-3 py-2 text-xs text-text-muted">
              <span>Your details are saved on this device.</span>
              <button
                type="button"
                onClick={clearSavedDetails}
                className="font-medium text-accent hover:text-accent-hover"
              >
                Clear
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor="customer_phone"
              className="block text-sm font-medium text-text mb-1"
            >
              Phone number (MoMo / WhatsApp)
            </label>
            <input
              id="customer_phone"
              type="tel"
              {...register("customer_phone")}
              placeholder="e.g. 0241234567"
              className="w-full px-3 min-h-[44px] border rounded-md bg-surface text-text"
            />
            {errors.customer_phone && (
              <p className="text-xs text-danger mt-1">
                {errors.customer_phone.message}
              </p>
            )}
          </div>

          {orderType === "delivery" && (
            <div>
              <label
                htmlFor="delivery_address"
                className="block text-sm font-medium text-text mb-1"
              >
                Delivery address / landmark
              </label>
              <textarea
                id="delivery_address"
                rows={2}
                {...register("delivery_address")}
                placeholder="e.g. 14 Oxford Street, Osu (near Shell)"
                className="w-full px-3 py-2 border rounded-md bg-surface text-text"
              />
              {errors.delivery_address && (
                <p className="text-xs text-danger mt-1">
                  {errors.delivery_address.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-text mb-1"
            >
              Order notes (optional)
            </label>
            <textarea
              id="notes"
              rows={2}
              {...register("notes")}
              placeholder="Any delivery or kitchen instructions..."
              className="w-full px-3 py-2 border rounded-md bg-surface text-text"
            />
          </div>

          <div className="rounded-md border bg-accent-subtle p-4">
            <div className="flex items-start gap-3">
              <Smartphone className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-text">
                  Mobile Money payment guide
                </h2>
                <ol className="mt-2 space-y-1 text-xs text-text-muted list-decimal pl-4">
                  <li>Choose Mobile Money or Card on the secure Paystack page.</li>
                  <li>Enter your MoMo phone number and approve the prompt.</li>
                  <li>Keep this page open until Paystack redirects you back.</li>
                </ol>
                <p className="mt-2 text-xs text-text-muted">
                  We never store your card or Mobile Money PIN.
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || (settings && !settings.is_open)}
            className="w-full min-h-[48px] rounded-md bg-accent text-white font-medium hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting
              ? "Processing..."
              : `Pay ${formatMoney(totalPesewas)}`}
          </button>
        </form>

        <aside className="md:col-span-2 bg-surface border rounded-lg p-4 sm:p-5 h-fit space-y-4">
          <h2 className="font-semibold text-text">Order summary</h2>
          <ul className="divide-y text-sm">
            {items.map((item) => (
              <li key={item.id} className="py-2 flex justify-between gap-2">
                <span>
                  {item.quantity}x {item.name}
                </span>
                <span className="font-medium whitespace-nowrap">
                  {formatMoney(item.price_pesewas * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t pt-3 space-y-1 text-sm">
            <div className="flex justify-between text-text-muted">
              <span>Subtotal</span>
              <span>{formatMoney(subtotalPesewas)}</span>
            </div>
            <div className="flex justify-between text-text-muted">
              <span>Delivery fee</span>
              <span>{formatMoney(deliveryFeePesewas)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base text-text pt-2 border-t">
              <span>Total</span>
              <span>{formatMoney(totalPesewas)}</span>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
