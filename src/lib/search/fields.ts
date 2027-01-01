import type { AssociationFieldsFragment, SchemaPropertyFieldsFragment } from "@/gql/graphql";
import { visibleProperties } from "@/lib/properties";

export interface SearchableField {
  path: string;
  label: string;
  property: SchemaPropertyFieldsFragment;
  sortable: boolean;
}

export interface ForwardAssociationTarget {
  association: AssociationFieldsFragment;
  targetSchema: { displayName: string; properties: SchemaPropertyFieldsFragment[] };
}

export function buildSearchableFields(
  ownProperties: SchemaPropertyFieldsFragment[],
  forwardAssociationTargets: ForwardAssociationTarget[]
): SearchableField[] {
  const own: SearchableField[] = visibleProperties(ownProperties).map((property) => ({
    path: property.internalName,
    label: property.displayName,
    property,
    sortable: true,
  }));

  const related: SearchableField[] = forwardAssociationTargets.flatMap(({ association, targetSchema }) =>
    visibleProperties(targetSchema.properties).map((property) => ({
      path: `${association.internalName}.${property.internalName}`,
      label: `${association.forwardLabel} \u2192 ${property.displayName}`,
      property,
      sortable: false,
    }))
  );

  return [...own, ...related];
}
