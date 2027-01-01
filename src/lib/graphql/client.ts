import { HttpLink } from "@apollo/client";
import {
  ApolloClient,
  InMemoryCache,
} from "@apollo/client-integration-nextjs";

const GRAPHQL_URI =
  process.env.NEXT_PUBLIC_GRAPHQL_URI ?? "http://localhost:8080/graphql";

export function makeClient() {
  const httpLink = new HttpLink({
    uri: GRAPHQL_URI,
    fetchOptions: { cache: "no-store" },
  });

  return new ApolloClient({
    cache: new InMemoryCache(),
    link: httpLink,
  });
}
