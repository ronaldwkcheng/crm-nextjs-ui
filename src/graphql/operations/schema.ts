import { graphql } from "@/gql";

export const SchemaListDocument = graphql(`
  query SchemaList($page: Int, $size: Int) {
    schemas(page: $page, size: $size) {
      content {
        id
        displayName
        internalName
        summary
        createdDate
        lastUpdatedDate
        version
        properties {
          internalName
        }
      }
      totalElements
      totalPages
      number
      size
    }
  }
`);

export const SchemaOptionsDocument = graphql(`
  query SchemaOptions {
    schemas(page: 0, size: 200) {
      content {
        id
        displayName
        internalName
      }
    }
  }
`);

export const SchemaDetailDocument = graphql(`
  query SchemaDetail($internalName: String!) {
    schema(internalName: $internalName) {
      id
      displayName
      internalName
      summary
      description
      createdDate
      lastUpdatedDate
      version
      properties {
        ...SchemaPropertyFields
      }
    }
  }
`);

export const CreateSchemaDocument = graphql(`
  mutation CreateSchema($input: SchemaDefinitionInput!) {
    createSchema(input: $input) {
      id
      internalName
    }
  }
`);

export const UpdateSchemaDocument = graphql(`
  mutation UpdateSchema($internalName: String!, $input: SchemaDefinitionUpdateInput!) {
    updateSchema(internalName: $internalName, input: $input) {
      id
      internalName
      displayName
      summary
      description
      version
    }
  }
`);

export const DeleteSchemaDocument = graphql(`
  mutation DeleteSchema($internalName: String!, $cascade: Boolean) {
    deleteSchema(internalName: $internalName, cascade: $cascade)
  }
`);

export const CreatePropertyDocument = graphql(`
  mutation CreateProperty($schemaInternalName: String!, $input: SchemaPropertyInput!) {
    createProperty(schemaInternalName: $schemaInternalName, input: $input) {
      ...SchemaPropertyFields
    }
  }
`);

export const UpdatePropertyDocument = graphql(`
  mutation UpdateProperty(
    $schemaInternalName: String!
    $internalName: String!
    $input: SchemaPropertyUpdateInput!
  ) {
    updateProperty(
      schemaInternalName: $schemaInternalName
      internalName: $internalName
      input: $input
    ) {
      ...SchemaPropertyFields
    }
  }
`);

export const DeletePropertyDocument = graphql(`
  mutation DeleteProperty($schemaInternalName: String!, $internalName: String!) {
    deleteProperty(schemaInternalName: $schemaInternalName, internalName: $internalName)
  }
`);
