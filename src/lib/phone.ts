export interface Country {
  code: string;
  dial: string;
  name: string;
  /** Allowed national-number length. */
  min: number;
  max: number;
}

export const COUNTRIES: Country[] = [
  { code: "IN", dial: "+91", name: "India", min: 10, max: 10 },
  { code: "US", dial: "+1", name: "United States", min: 10, max: 10 },
  { code: "CA", dial: "+1", name: "Canada", min: 10, max: 10 },
  { code: "GB", dial: "+44", name: "United Kingdom", min: 10, max: 10 },
  { code: "AU", dial: "+61", name: "Australia", min: 9, max: 9 },
  { code: "DE", dial: "+49", name: "Germany", min: 10, max: 11 },
  { code: "SG", dial: "+65", name: "Singapore", min: 8, max: 8 },
  { code: "AE", dial: "+971", name: "UAE", min: 9, max: 9 },
];

/** Returns "+91 9876543210"-style text, or an error message. */
export function formatPhone(country: Country, national: string): { ok: true; value: string } | { ok: false; error: string } {
  const digits = national.replace(/[\s()-]/g, "");
  if (!/^\d+$/.test(digits))
    return { ok: false, error: "Phone numbers use digits only. Please check the number. ℹ️" };
  if (digits.length < country.min || digits.length > country.max)
    return { ok: false, error: `A ${country.name} number has ${country.min === country.max ? country.min : `${country.min}-${country.max}`} digits. Please check it. ℹ️` };
  if (country.code === "IN" && !/^[6-9]/.test(digits))
    return { ok: false, error: "Indian mobile numbers start with 6, 7, 8 or 9. Please check it. ℹ️" };
  return { ok: true, value: `${country.dial} ${digits}` };
}
