"use client";

import { useQuery } from "@apollo/client/react";
import { HEALTH_CHECK_QUERY } from "@/lib/graphql/queries";

export function GraphqlStatus() {
  const { loading, error } = useQuery(HEALTH_CHECK_QUERY, {
    fetchPolicy: "network-only",
  });

  if (loading) return <p>Checking GraphQL service...</p>;
  if (error) return <p>GraphQL service unreachable: {error.message}</p>;
  return <p>GraphQL service reachable.</p>;
}
