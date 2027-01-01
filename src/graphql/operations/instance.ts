import { graphql } from "@/gql";

// `instances` has no sort argument, so the sortable record list uses
// `searchInstances` with an empty filter list instead.
export const InstanceListDocument = graphql(`
  query InstanceList(
    $schemaInternalName: String!
    $sort: [InstanceSortInput!]
    $page: Int
    $size: Int
  ) {
    searchInstances(
      schemaInternalName: $schemaInternalName
      filters: []
      sort: $sort
      page: $page
      size: $size
    ) {
      content {
        ...InstanceFields
      }
      totalElements
      totalPages
      number
      size
    }
  }
`);

export const InstanceDetailDocument = graphql(`
  query InstanceDetail($schemaInternalName: String!, $id: ID!) {
    instance(schemaInternalName: $schemaInternalName, id: $id) {
      ...InstanceFields
    }
  }
`);

export const CreateInstanceDocument = graphql(`
  mutation CreateInstance($schemaInternalName: String!, $properties: JSON!) {
    createInstance(schemaInternalName: $schemaInternalName, properties: $properties) {
      ...InstanceFields
    }
  }
`);

export const UpdateInstanceDocument = graphql(`
  mutation UpdateInstance(
    $schemaInternalName: String!
    $id: ID!
    $properties: JSON!
    $version: Long!
  ) {
    updateInstance(
      schemaInternalName: $schemaInternalName
      id: $id
      properties: $properties
      version: $version
    ) {
      ...InstanceFields
    }
  }
`);

export const DeleteInstanceDocument = graphql(`
  mutation DeleteInstance($schemaInternalName: String!, $id: ID!, $cascade: Boolean) {
    deleteInstance(schemaInternalName: $schemaInternalName, id: $id, cascade: $cascade)
  }
`);

export const LinkedInstancesDocument = graphql(`
  query LinkedInstances(
    $schemaInternalName: String!
    $id: ID!
    $associationInternalName: String!
    $direction: AssociationDirection
    $page: Int
    $size: Int
  ) {
    linkedInstances(
      schemaInternalName: $schemaInternalName
      id: $id
      associationInternalName: $associationInternalName
      direction: $direction
      page: $page
      size: $size
    ) {
      content {
        ...InstanceFields
      }
      totalElements
      totalPages
      number
      size
    }
  }
`);

export const LinkInstancesDocument = graphql(`
  mutation LinkInstances(
    $schemaInternalName: String!
    $id: ID!
    $associationInternalName: String!
    $targetInstanceId: ID!
    $direction: AssociationDirection
  ) {
    linkInstances(
      schemaInternalName: $schemaInternalName
      id: $id
      associationInternalName: $associationInternalName
      targetInstanceId: $targetInstanceId
      direction: $direction
    )
  }
`);

export const UnlinkInstancesDocument = graphql(`
  mutation UnlinkInstances(
    $schemaInternalName: String!
    $id: ID!
    $associationInternalName: String!
    $targetInstanceId: ID!
    $direction: AssociationDirection
  ) {
    unlinkInstances(
      schemaInternalName: $schemaInternalName
      id: $id
      associationInternalName: $associationInternalName
      targetInstanceId: $targetInstanceId
      direction: $direction
    )
  }
`);
