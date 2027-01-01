import { CombinedGraphQLErrors, HttpLink } from "@apollo/client";
import { ErrorLink } from "@apollo/client/link/error";
import {
  ApolloClient,
  InMemoryCache,
} from "@apollo/client-integration-nextjs";
import { toast } from "@/lib/ui/toast";

const GRAPHQL_URI =
  process.env.NEXT_PUBLIC_GRAPHQL_URI ?? "http://localhost:8080/graphql";

const errorLink = new ErrorLink(({ error }) => {
  if (CombinedGraphQLErrors.is(error)) {
    toast.error(error.errors.map((e) => e.message).join("; "));
  } else if (error) {
    toast.error(error.message);
  }
});

export function makeClient() {
  const httpLink = new HttpLink({
    uri: GRAPHQL_URI,
    fetchOptions: { cache: "no-store" },
  });

  return new ApolloClient({
    cache: new InMemoryCache(),
    link: errorLink.concat(httpLink),
  });
}
