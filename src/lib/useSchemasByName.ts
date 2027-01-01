"use client";

import { useEffect, useState } from "react";
import { useApolloClient } from "@apollo/client/react";
import { SchemaDetailDocument } from "@/graphql/operations/schema";
import type { SchemaDetailQuery } from "@/gql/graphql";

type SchemaDetail = NonNullable<SchemaDetailQuery["schema"]>;

interface SchemasByNameState {
  loading: boolean;
  schemasByName: Record<string, SchemaDetail>;
}

interface FetchedResult {
  key: string;
  schemasByName: Record<string, SchemaDetail>;
}

/** Batch-loads full schema details (incl. properties) for a set of internal names. */
export function useSchemasByName(internalNames: string[]): SchemasByNameState {
  const client = useApolloClient();
  const key = [...new Set(internalNames)].sort().join(",");
  const [result, setResult] = useState<FetchedResult>({ key: "", schemasByName: {} });

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const names = key.split(",");

    Promise.all(
      names.map((internalName) =>
        client.query({
          query: SchemaDetailDocument,
          variables: { internalName },
          fetchPolicy: "cache-first",
        })
      )
    ).then((results) => {
      if (cancelled) return;
      const schemasByName: Record<string, SchemaDetail> = {};
      results.forEach((r) => {
        if (r.data?.schema) schemasByName[r.data.schema.internalName] = r.data.schema;
      });
      setResult({ key, schemasByName });
    });

    return () => {
      cancelled = true;
    };
  }, [key, client]);

  return {
    loading: key !== "" && result.key !== key,
    schemasByName: result.schemasByName,
  };
}
