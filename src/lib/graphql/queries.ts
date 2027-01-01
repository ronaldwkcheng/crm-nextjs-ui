import { gql } from "@apollo/client";

// Replace with real queries against your GraphQL service.
// Uses introspection's __schema field so the request always has to
// reach the server (a bare `__typename` query never leaves the cache).
export const HEALTH_CHECK_QUERY = gql`
  query HealthCheck {
    __schema {
      queryType {
        name
      }
    }
  }
`;
