import { graphql } from "@/gql";

export const AssociationListDocument = graphql(`
  query AssociationList($page: Int, $size: Int) {
    associations(page: $page, size: $size) {
      content {
        ...AssociationFields
      }
      totalElements
      totalPages
      number
      size
    }
  }
`);

export const CreateAssociationDocument = graphql(`
  mutation CreateAssociation($input: SchemaAssociationInput!) {
    createAssociation(input: $input) {
      ...AssociationFields
    }
  }
`);

export const UpdateAssociationDocument = graphql(`
  mutation UpdateAssociation($internalName: String!, $input: SchemaAssociationUpdateInput!) {
    updateAssociation(internalName: $internalName, input: $input) {
      ...AssociationFields
    }
  }
`);

export const DeleteAssociationDocument = graphql(`
  mutation DeleteAssociation($internalName: String!, $cascade: Boolean) {
    deleteAssociation(internalName: $internalName, cascade: $cascade)
  }
`);
