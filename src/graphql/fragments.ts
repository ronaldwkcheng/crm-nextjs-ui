import { graphql } from "@/gql";

export const SchemaPropertyFieldsFragment = graphql(`
  fragment SchemaPropertyFields on SchemaProperty {
    id
    displayName
    internalName
    summary
    description
    createdDate
    lastUpdatedDate
    version
    propertyType
    visibility
    enumTypeInternalName
    currencyCode
    required
    resultType
    formulaExpression
    formulaDependencies {
      type
      propertyInternalName
      associationInternalName
      farSidePropertyInternalName
    }
  }
`);

export const EnumValueFieldsFragment = graphql(`
  fragment EnumValueFields on EnumValue {
    id
    itemLabel
    itemValue
    displayOrder
    createdDate
    lastUpdatedDate
    version
  }
`);

export const AssociationFieldsFragment = graphql(`
  fragment AssociationFields on SchemaAssociation {
    id
    displayName
    internalName
    summary
    description
    createdDate
    lastUpdatedDate
    version
    sourceSchemaInternalName
    targetSchemaInternalName
    cardinality
    bidirectional
    forwardLabel
    inverseLabel
  }
`);

export const WebhookFieldsFragment = graphql(`
  fragment WebhookFields on Webhook {
    id
    eventType
    url
    schemaInternalName
    createdDate
    lastUpdatedDate
    version
  }
`);

export const InstanceFieldsFragment = graphql(`
  fragment InstanceFields on Instance {
    id
    schemaInternalName
    createdDate
    lastUpdatedDate
    version
    properties
  }
`);
