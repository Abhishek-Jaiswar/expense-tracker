/** Currencies offered in the UI. The backend accepts any ISO 4217 code. */
export const CURRENCIES = [
  { code: "INR", label: "Indian rupee (INR)" },
  { code: "USD", label: "US dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "GBP", label: "British pound (GBP)" },
  { code: "JPY", label: "Japanese yen (JPY)" },
  { code: "AUD", label: "Australian dollar (AUD)" },
  { code: "CAD", label: "Canadian dollar (CAD)" },
  { code: "SGD", label: "Singapore dollar (SGD)" },
] as const;
