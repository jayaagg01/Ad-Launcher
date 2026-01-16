export function formatCurrency(amountInSmallestUnit: number, currency: string = "USD"): string {
  const amount = amountInSmallestUnit / 100;
  
  if (currency === "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(amount);
  }
  
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function getCurrencySymbol(currency: string = "USD"): string {
  return currency === "INR" ? "Rs" : "$";
}

export function getCurrencyLabel(currency: string = "USD"): string {
  return currency === "INR" ? "paise" : "cents";
}
