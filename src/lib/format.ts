import type { PropertyType, SchemaPropertyFieldsFragment } from "@/gql/graphql";

type PropertyLike = Pick<
  SchemaPropertyFieldsFragment,
  "propertyType" | "resultType" | "currencyCode"
>;

export function effectivePropertyType(property: PropertyLike): PropertyType {
  return property.propertyType === "CALCULATED" && property.resultType
    ? property.resultType
    : property.propertyType;
}

export function formatPropertyValue(property: PropertyLike, value: unknown): string {
  if (value === null || value === undefined || value === "") return "\u2014";
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "\u2014";
  }

  const type = effectivePropertyType(property);

  if (type === "CURRENCY") {
    const amount = typeof value === "number" ? value : Number(value);
    if (Number.isNaN(amount)) return String(value);
    return property.currencyCode
      ? `${property.currencyCode} ${amount.toFixed(2)}`
      : amount.toFixed(2);
  }

  if (type === "DATETIME" && typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
  }

  return String(value);
}

// datetime-local inputs need "YYYY-MM-DDTHH:mm" in local time; the API
// exchanges full ISO strings. Converted from local Date parts (no timezone
// library) to match the Angular UI's behavior exactly.
export function isoToLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function localInputValueToIso(local: string | null | undefined): string | null {
  if (!local) return null;
  const date = new Date(local);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
