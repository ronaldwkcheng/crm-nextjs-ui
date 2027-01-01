import type { SchemaPropertyFieldsFragment } from "@/gql/graphql";

// Record forms are built dynamically from schema metadata, so their values
// can't be typed more precisely than this at compile time.
export type InstanceFormValues = Record<string, unknown>;

export function visibleProperties(
  properties: SchemaPropertyFieldsFragment[]
): SchemaPropertyFieldsFragment[] {
  return properties.filter((p) => p.visibility !== "HIDDEN");
}

export function formProperties(
  properties: SchemaPropertyFieldsFragment[]
): SchemaPropertyFieldsFragment[] {
  return properties.filter((p) => p.visibility !== "HIDDEN");
}

export function listColumnProperties(
  properties: SchemaPropertyFieldsFragment[],
  max?: number
): SchemaPropertyFieldsFragment[] {
  const visible = properties.filter((p) => p.visibility === "VISIBLE");
  return max ? visible.slice(0, max) : visible;
}

export function enumTypeInternalNamesOf(
  properties: SchemaPropertyFieldsFragment[]
): string[] {
  const names = new Set<string>();
  for (const property of properties) {
    if (
      (property.propertyType === "SELECT_SINGLE" ||
        property.propertyType === "SELECT_MULTIPLE") &&
      property.enumTypeInternalName
    ) {
      names.add(property.enumTypeInternalName);
    }
  }
  return [...names];
}
