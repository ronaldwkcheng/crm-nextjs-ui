import { graphql } from "@/gql";

export const SearchInstancesByCriteriaDocument = graphql(`
  query SearchInstancesByCriteria(
    $schemaInternalName: String!
    $criteria: SearchCriteriaInput!
    $sort: [InstanceSortInput!]
    $page: Int
    $size: Int
  ) {
    searchInstancesByCriteria(
      schemaInternalName: $schemaInternalName
      criteria: $criteria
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
