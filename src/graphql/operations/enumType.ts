import { graphql } from "@/gql";

export const EnumTypeListDocument = graphql(`
  query EnumTypeList($page: Int, $size: Int) {
    enumTypes(page: $page, size: $size) {
      content {
        id
        displayName
        internalName
        summary
        createdDate
        lastUpdatedDate
        version
        values {
          id
        }
      }
      totalElements
      totalPages
      number
      size
    }
  }
`);

export const EnumTypeOptionsDocument = graphql(`
  query EnumTypeOptions {
    enumTypes(page: 0, size: 200) {
      content {
        id
        displayName
        internalName
      }
    }
  }
`);

export const EnumTypeDetailDocument = graphql(`
  query EnumTypeDetail($internalName: String!) {
    enumType(internalName: $internalName) {
      id
      displayName
      internalName
      summary
      description
      createdDate
      lastUpdatedDate
      version
      values {
        ...EnumValueFields
      }
    }
  }
`);

export const CreateEnumTypeDocument = graphql(`
  mutation CreateEnumType($input: EnumTypeInput!) {
    createEnumType(input: $input) {
      id
      internalName
    }
  }
`);

export const UpdateEnumTypeDocument = graphql(`
  mutation UpdateEnumType($internalName: String!, $input: EnumTypeUpdateInput!) {
    updateEnumType(internalName: $internalName, input: $input) {
      id
      internalName
      displayName
      summary
      description
      version
    }
  }
`);

export const DeleteEnumTypeDocument = graphql(`
  mutation DeleteEnumType($internalName: String!) {
    deleteEnumType(internalName: $internalName)
  }
`);

export const CreateEnumValueDocument = graphql(`
  mutation CreateEnumValue($enumTypeInternalName: String!, $input: EnumValueInput!) {
    createEnumValue(enumTypeInternalName: $enumTypeInternalName, input: $input) {
      ...EnumValueFields
    }
  }
`);

export const UpdateEnumValueDocument = graphql(`
  mutation UpdateEnumValue(
    $enumTypeInternalName: String!
    $itemValue: String!
    $input: EnumValueUpdateInput!
  ) {
    updateEnumValue(
      enumTypeInternalName: $enumTypeInternalName
      itemValue: $itemValue
      input: $input
    ) {
      ...EnumValueFields
    }
  }
`);

export const DeleteEnumValueDocument = graphql(`
  mutation DeleteEnumValue($enumTypeInternalName: String!, $itemValue: String!) {
    deleteEnumValue(enumTypeInternalName: $enumTypeInternalName, itemValue: $itemValue)
  }
`);
