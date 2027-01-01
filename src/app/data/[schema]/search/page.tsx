"use client";

import { useMemo, useReducer, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { SchemaDetailDocument } from "@/graphql/operations/schema";
import { AssociationListDocument } from "@/graphql/operations/association";
import { SearchInstancesByCriteriaDocument } from "@/graphql/operations/search";
import type { SearchCriteriaInput } from "@/gql/graphql";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Paginator } from "@/components/ui/Paginator";
import { InstanceTable, type InstanceSort } from "@/components/instance/InstanceTable";
import { SearchGroupBlock } from "@/components/search/SearchGroupBlock";
import { newGroup, searchReducer, validateCriteria, criteriaToRequest } from "@/lib/search/tree";
import { buildSearchableFields, type ForwardAssociationTarget } from "@/lib/search/fields";
import { enumTypeInternalNamesOf } from "@/lib/properties";
import { useSchemasByName } from "@/lib/useSchemasByName";
import { useEnumValuesByType } from "@/lib/useEnumValuesByType";

const PAGE_SIZE = 20;

export default function AdvancedSearchPage() {
  const params = useParams<{ schema: string }>();
  const schemaInternalName = params.schema;
  const router = useRouter();

  const { data: schemaData, loading: schemaLoading } = useQuery(SchemaDetailDocument, {
    variables: { internalName: schemaInternalName },
  });
  const { data: associationData, loading: associationLoading } = useQuery(AssociationListDocument, {
    variables: { page: 0, size: 200 },
  });

  const schema = schemaData?.schema;
  const forwardAssociations = (associationData?.associations.content ?? []).filter(
    (a) => a.sourceSchemaInternalName === schemaInternalName
  );
  const targetSchemaNames = [...new Set(forwardAssociations.map((a) => a.targetSchemaInternalName))];
  const { loading: targetSchemasLoading, schemasByName } = useSchemasByName(targetSchemaNames);

  const forwardAssociationTargets: ForwardAssociationTarget[] = forwardAssociations
    .filter((a) => schemasByName[a.targetSchemaInternalName])
    .map((a) => ({
      association: a,
      targetSchema: schemasByName[a.targetSchemaInternalName],
    }));

  const searchableFields = useMemo(
    () => (schema ? buildSearchableFields(schema.properties, forwardAssociationTargets) : []),
    // forwardAssociationTargets is rebuilt each render from stable query data; depend on its
    // length + schema identity rather than the array reference itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schema, forwardAssociationTargets.length, schemasByName]
  );

  const enumTypeNames = useMemo(
    () => enumTypeInternalNamesOf(searchableFields.map((f) => f.property)),
    [searchableFields]
  );
  const { loading: enumLoading, valuesByType } = useEnumValuesByType(enumTypeNames);

  const [root, dispatch] = useReducer(searchReducer, undefined, () => newGroup("AND"));
  const [errors, setErrors] = useState<string[]>([]);
  const [sort, setSort] = useState<InstanceSort | null>(null);
  const [page, setPage] = useState(0);
  const [activeSearch, setActiveSearch] = useState<SearchCriteriaInput | null>(null);

  const { data: resultsData, loading: resultsLoading } = useQuery(SearchInstancesByCriteriaDocument, {
    variables: {
      schemaInternalName,
      criteria: activeSearch as SearchCriteriaInput,
      sort: sort ? [sort] : undefined,
      page,
      size: PAGE_SIZE,
    },
    skip: !activeSearch,
  });

  const metadataLoading = schemaLoading || associationLoading || targetSchemasLoading || enumLoading;

  function handleSearch() {
    const validationErrors = [...new Set(validateCriteria(root))];
    setErrors(validationErrors);
    if (validationErrors.length > 0) return;
    setPage(0);
    setActiveSearch(criteriaToRequest(root));
  }

  function handleReset() {
    dispatch({ type: "reset" });
    setErrors([]);
    setActiveSearch(null);
    setPage(0);
  }

  if (metadataLoading || !schema) return <LoadingSpinner label="Loading search..." />;

  const sortableFields = searchableFields.filter((f) => f.sortable);
  const resultPage = resultsData?.searchInstancesByCriteria;

  return (
    <div className="space-y-5">
      <div>
        <Link
          href={`/data/${schemaInternalName}`}
          className="text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          &larr; Back to {schema.displayName}
        </Link>
        <div className="mt-2">
          <h1 className="text-xl font-semibold text-slate-900">Search {schema.displayName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Build any combination of AND/OR/NOT conditions, including one-hop conditions across a
            related record.
          </p>
        </div>
      </div>

      {root.kind === "group" && (
        <SearchGroupBlock
          node={root}
          removable={false}
          fields={searchableFields}
          enumValuesByType={valuesByType}
          dispatch={dispatch}
        />
      )}

      {errors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <ul className="list-inside list-disc space-y-1 text-sm text-red-700">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        {sortableFields.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Sort by
            <select
              value={sort?.property ?? ""}
              onChange={(e) =>
                setSort(
                  e.target.value
                    ? { property: e.target.value, direction: sort?.direction ?? "ASC" }
                    : null
                )
              }
              className="rounded-md border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">&mdash; None &mdash;</option>
              {sortableFields.map((f) => (
                <option key={f.path} value={f.path}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {sort && (
          <select
            value={sort.direction}
            onChange={(e) => setSort({ ...sort, direction: e.target.value as "ASC" | "DESC" })}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="ASC">Ascending</option>
            <option value="DESC">Descending</option>
          </select>
        )}

        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleSearch}
            disabled={resultsLoading}
            className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Search
          </button>
        </div>
      </div>

      {activeSearch && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {resultsLoading ? (
            <LoadingSpinner label="Searching..." />
          ) : (
            <>
              <InstanceTable
                properties={schema.properties}
                instances={resultPage?.content ?? []}
                onRowClick={(instance) => router.push(`/data/${schemaInternalName}/${instance.id}`)}
                emptyMessage="No matching records."
              />
              {resultPage && (
                <Paginator
                  page={resultPage.number}
                  size={resultPage.size}
                  totalElements={resultPage.totalElements}
                  totalPages={resultPage.totalPages}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
