export function createWhatsAppLink(phone, message) {
  let digits = String(phone || "").replace(/[^0-9]/g, "");
  if (!digits) return "";

  if (digits.startsWith("0")) {
    digits = `233${digits.slice(1)}`;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
