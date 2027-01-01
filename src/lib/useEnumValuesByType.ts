"use client";

import { useEffect, useState } from "react";
import { useApolloClient } from "@apollo/client/react";
import { EnumTypeDetailDocument } from "@/graphql/operations/enumType";
import type { EnumValueFieldsFragment } from "@/gql/graphql";

interface EnumValuesByTypeState {
  loading: boolean;
  valuesByType: Record<string, EnumValueFieldsFragment[]>;
}

interface FetchedResult {
  key: string;
  valuesByType: Record<string, EnumValueFieldsFragment[]>;
}

/**
 * Loads all distinct enum types referenced by a set of properties before the
 * caller builds any picklist controls, mirroring the Angular UI's forkJoin
 * gate (a <select>'s options must exist before its initial value is set).
 */
export function useEnumValuesByType(enumTypeInternalNames: string[]): EnumValuesByTypeState {
  const client = useApolloClient();
  const key = [...new Set(enumTypeInternalNames)].sort().join(",");
  const [result, setResult] = useState<FetchedResult>({ key: "", valuesByType: {} });

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const names = key.split(",");

    Promise.all(
      names.map((internalName) =>
        client.query({
          query: EnumTypeDetailDocument,
          variables: { internalName },
          fetchPolicy: "cache-first",
        })
      )
    ).then((results) => {
      if (cancelled) return;
      const valuesByType: Record<string, EnumValueFieldsFragment[]> = {};
      results.forEach((r, i) => {
        valuesByType[names[i]] = r.data?.enumType?.values ?? [];
      });
      setResult({ key, valuesByType });
    });

    return () => {
      cancelled = true;
    };
  }, [key, client]);

  return {
    loading: key !== "" && result.key !== key,
    valuesByType: result.valuesByType,
  };
}
