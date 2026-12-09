export function formatMoney(pesewas) {
  const amount = Number(pesewas || 0) / 100;
  return `GH₵ ${amount.toFixed(2)}`;
}
