import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { adminApi } from "../../api/adminClient";

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [deliveryFeeCedis, setDeliveryFeeCedis] = useState("0.00");
  const [isOpen, setIsOpen] = useState(true);
  const [savedMessage, setSavedMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: adminApi.getSettings,
  });

  useEffect(() => {
    if (data) {
      setName(data.name || "");
      setPhone(data.phone || "");
      setWhatsappNumber(data.whatsapp_number || "");
      setDeliveryFeeCedis(((data.delivery_fee_pesewas || 0) / 100).toFixed(2));
      setIsOpen(Boolean(data.is_open));
    }
  }, [data]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavedMessage("");
    setSaving(true);
    try {
      await adminApi.updateSettings({
        name: name.trim(),
        phone: phone.trim(),
        whatsapp_number: whatsappNumber.trim(),
        delivery_fee_pesewas: Math.max(
          0,
          Math.round(Number(deliveryFeeCedis || 0) * 100)
        ),
        is_open: isOpen,
      });
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      setSavedMessage("Settings saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Settings — Kitchen Admin</title>
      </Helmet>

      <form
        onSubmit={handleSubmit}
        className="max-w-lg bg-surface border rounded-lg p-4 sm:p-6 space-y-4"
      >
        <h1 className="text-xl font-semibold">Restaurant Settings</h1>

        {savedMessage && (
          <div className="p-3 rounded-md bg-surface-muted border text-sm text-success">
            {savedMessage}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">
            Restaurant name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            WhatsApp number
          </label>
          <input
            type="text"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Delivery fee (GH₵)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={deliveryFeeCedis}
            onChange={(e) => setDeliveryFeeCedis(e.target.value)}
            className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
          />
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isOpen}
            onChange={(e) => setIsOpen(e.target.checked)}
          />
          <span>Restaurant is open for online orders</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-md bg-accent text-white font-medium hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Saving..." : "Save settings"}
        </button>
      </form>
    </>
  );
}
