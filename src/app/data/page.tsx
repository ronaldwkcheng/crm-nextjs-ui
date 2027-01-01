"use client";

import Link from "next/link";
import { useQuery } from "@apollo/client/react";
import { SchemaListDocument } from "@/graphql/operations/schema";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function DataHomePage() {
  const { data, loading } = useQuery(SchemaListDocument, {
    variables: { page: 0, size: 100 },
  });

  const schemas = data?.schemas.content ?? [];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">All Objects</h1>
      <p className="mt-1 text-sm text-slate-500">
        Pick an object to browse its records.
      </p>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {schemas.map((schema) => (
            <Link
              key={schema.internalName}
              href={`/data/${schema.internalName}`}
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md"
            >
              <h2 className="font-semibold text-slate-900">{schema.displayName}</h2>
              {schema.summary && (
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{schema.summary}</p>
              )}
              <p className="mt-3 text-xs font-medium text-slate-400">
                {schema.properties.length} field{schema.properties.length === 1 ? "" : "s"}
              </p>
            </Link>
          ))}
          {schemas.length === 0 && (
            <p className="text-sm text-slate-500">
              No objects yet. Create one under Setup &rarr; Object Manager.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
